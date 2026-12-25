import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import {
  parseBatchAnalysisResult,
  type BatchAnalysisInput,
  type BatchAnalysisResult,
  type ExistingGraphContext,
  type ProfileReference,
  type SenseReference,
} from "./analysis.contracts.js";
import { resolveClusterSenseReference, validateClusterOperations, type ClusterOperation } from "./cluster-operations.js";
import { verifyWordformCandidate } from "./wordform-verifier.js";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";

class ProposalValidationError extends Error {
  constructor(message: string) { super(message); this.name = "ProposalValidationError"; }
}
function isPrismaCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}
type Tx = Prisma.TransactionClient;
type MeaningBondStatus = "CREATED" | "SKIPPED_ALREADY_EXISTS" | "SKIPPED_SELF_REFERENCE" | "SKIPPED_OMITTED_SUMMARY";
/** `index` points into the stored payload's result.meaningRelationships. */
type MeaningBondOutcome = { index: number; status: MeaningBondStatus };

@Injectable()
export class AIProposalsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(actor: AuthenticatedUser) {
    return this.prisma.aIProposal.findMany({
      where: actor.role === "ADMIN" ? {} : { userId: actor.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
  }

  async get(actor: AuthenticatedUser, id: string) {
    const proposal = await this.prisma.aIProposal.findFirst({
      where: actor.role === "ADMIN" ? { id } : { id, userId: actor.id },
    });
    if (!proposal) throw new NotFoundException("AIProposal not found.");
    return proposal;
  }

  /**
   * Persists one complete analysis batch as one proposal. The authenticated job owner
   * is supplied by the trusted worker; ownership is never accepted from model output.
   */
  async findForJob(jobId: string) {
    return this.prisma.aIProposal.findUnique({ where: { sourceJobId: jobId } });
  }

  async processBatchAnalysis(userId: string, jobId: string, leaseToken: string, input: BatchAnalysisInput, rawResult: unknown, modelGraph?: ExistingGraphContext) {
    const existing = await this.findForJob(jobId);
    if (existing?.status === "ACTIVATED" || existing?.status === "REJECTED") return existing;
    const storedResult = existing && typeof existing.payload === "object" && existing.payload !== null && "result" in existing.payload
      ? (existing.payload as { result?: unknown }).result
      : undefined;
    // The worker may sanitize a previously stored result (for example, by removing
    // cluster operations when its current graph context is partial). Prefer that
    // effective result over the stale payload and persist the sanitized version.
    const analysisResult = rawResult !== undefined ? rawResult : storedResult;
    const proposal = existing ?? await this.prisma.aIProposal.create({
      data: {
        userId, sourceJobId: jobId, type: "BATCH_ANALYSIS", status: "PENDING",
        payload: json({ schemaVersion: input.schemaVersion, input, result: rawResult ?? null }),
      },
    });

    const sanitizedPayload = existing && rawResult !== undefined
      ? {
          ...(typeof existing.payload === "object" && existing.payload !== null
            ? existing.payload as Record<string, unknown>
            : {}),
          result: rawResult,
        }
      : undefined;

    let result: BatchAnalysisResult;
    try {
      result = parseBatchAnalysisResult(analysisResult, input);
      this.validateBatchCompleteness(input, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Analysis validation failed.";
      return this.prisma.$transaction(async (tx) => {
        const leaseRows = await tx.$queryRawUnsafe<Array<{ id: string }>>(
          'SELECT "id" FROM "AIJob" WHERE "id" = $1::uuid AND "userId" = $2::uuid AND "status" = $4::"AIJobStatus" AND "leaseToken" = $3::uuid FOR UPDATE',
          jobId, userId, leaseToken, "PROCESSING",
        );
        if (leaseRows.length !== 1) throw new ConflictException("AIJob lease is no longer valid.");
        if (sanitizedPayload) {
          await tx.aIProposal.update({ where: { id: proposal.id }, data: { payload: json(sanitizedPayload) } });
        }
        return tx.aIProposal.update({
          where: { id: proposal.id },
          data: { status: "REJECTED", validationErrors: json([message]) },
        });
      });
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const leaseRows = await tx.$queryRawUnsafe<Array<{ id: string }>>(
          'SELECT "id" FROM "AIJob" WHERE "id" = $1::uuid AND "userId" = $2::uuid AND "status" = $4::"AIJobStatus" AND "leaseToken" = $3::uuid FOR UPDATE',
          jobId, userId, leaseToken, "PROCESSING",
        );
        if (leaseRows.length !== 1) throw new ConflictException("AIJob lease is no longer valid.");
        if (sanitizedPayload) {
          await tx.aIProposal.update({ where: { id: proposal.id }, data: { payload: json(sanitizedPayload) } });
        }
        await tx.aIProposal.update({ where: { id: proposal.id }, data: { status: "VALIDATED", validationErrors: Prisma.DbNull } });
        const profiles = await this.resolveIncomingProfiles(tx, userId, proposal.id, input);
        const senseIds = await this.activateSenses(tx, userId, proposal.id, result, profiles);
        const meaningBonds = await this.activateMeaningBonds(tx, userId, proposal.id, result, senseIds, modelGraph);
        await this.activateWordformBonds(tx, userId, proposal.id, result, profiles);
        await this.activateClusterOperations(tx, userId, proposal.id, result.clusterOperations ?? [], senseIds, input);
        return tx.aIProposal.update({
          where: { id: proposal.id },
          data: {
            status: "ACTIVATED", validationErrors: Prisma.DbNull,
            payload: json({
              ...((sanitizedPayload ?? proposal.payload ?? {}) as Record<string, unknown>),
              activation: { meaningBonds },
            }),
          },
        });
      });
    } catch (error) {
      if (error instanceof ProposalValidationError || isPrismaCode(error, "P2002") || isPrismaCode(error, "P2003") || isPrismaCode(error, "P2004")) {
        const message = error instanceof Error ? error.message : "The proposal violates a graph integrity rule.";
        return this.rejectWithActiveLease(userId, jobId, leaseToken, proposal.id, message);
      }
      throw error;
    }
  }

  private async rejectWithActiveLease(userId: string, jobId: string, leaseToken: string, proposalId: string, message: string) {
    return this.prisma.$transaction(async (tx) => {
      const leaseRows = await tx.$queryRawUnsafe<Array<{ id: string }>>(
        'SELECT "id" FROM "AIJob" WHERE "id" = $1::uuid AND "userId" = $2::uuid AND "status" = $4::"AIJobStatus" AND "leaseToken" = $3::uuid FOR UPDATE',
        jobId, userId, leaseToken, "PROCESSING",
      );
      if (leaseRows.length !== 1) throw new ConflictException("AIJob lease is no longer valid.");
      return tx.aIProposal.update({
        where: { id: proposalId },
        data: { status: "REJECTED", validationErrors: json([message]) },
      });
    });
  }

  private validateBatchCompleteness(input: BatchAnalysisInput, result: BatchAnalysisResult): void {
    const expected = input.incomingItems.reduce((count, item) => count + item.senses.length, 0);
    if (input.incomingItems.length === 0) throw new ProposalValidationError("An analysis batch must contain at least one lexical item.");
    if (input.incomingItems.some((item) => !item.headword.trim())) throw new ProposalValidationError("Every incoming lexical item must have a headword.");
    if (result.senseCandidates.length !== expected) {
      throw new ProposalValidationError("Every incoming sense must have exactly one analysis candidate.");
    }
    const keys = new Set(input.incomingItems.map((item) => item.itemKey));
    if (keys.size !== input.incomingItems.length || input.incomingItems.some((item) => !item.itemKey.trim())) {
      throw new ProposalValidationError("Incoming item keys must be non-empty and unique.");
    }
    if (input.incomingItems.some((item) => item.senses.length === 0)) {
      throw new ProposalValidationError("Every incoming lexical item must contain at least one sense.");
    }
    for (const relationship of result.meaningRelationships) {
      if (relationship.relationship === "ANTONYM" && !relationship.antonymMode) {
        throw new ProposalValidationError("Every ANTONYM proposal must specify an antonym subtype.");
      }
    }
  }

  private async resolveIncomingProfiles(tx: Tx, userId: string, proposalId: string, input: BatchAnalysisInput) {
    const incomingProfiles = new Map<string, string>();
    for (const item of input.incomingItems) {
      const unique = { userId_headword_lexicalType: { userId, headword: item.headword.trim(), lexicalType: item.lexicalType } };
      let profile = await tx.wordProfile.findUnique({ where: unique });
      if (!profile) {
        profile = await tx.wordProfile.create({
          data: {
            userId,
            headword: item.headword.trim(),
            lexicalType: item.lexicalType,
            pronunciation: item.pronunciation ?? null,
          },
        });
        await this.history(tx, userId, "WORD_PROFILE", profile.id, "CREATED", profile, "AI batch analysis", proposalId);
      }
      incomingProfiles.set(item.itemKey, profile.id);
    }

    const existingIds = [...new Set(input.existingGraph.profiles.map((profile) => profile.id))];
    if (existingIds.length) {
      const owned = await tx.wordProfile.findMany({ where: { id: { in: existingIds }, userId }, include: { senses: true } });
      const profileIds = new Set(owned.map((profile) => profile.id));
      if (existingIds.some((id) => !profileIds.has(id))) {
        throw new ProposalValidationError("Existing graph context contains a WordProfile outside the authenticated user's graph.");
      }
      const senseIds = new Set(owned.flatMap((profile) => profile.senses.map((sense) => sense.id)));
      const requestedSenseIds = input.existingGraph.profiles.flatMap((profile) => profile.senses.map((sense) => sense.id));
      if (requestedSenseIds.some((id) => !senseIds.has(id))) {
        throw new ProposalValidationError("Existing graph context contains a SenseNode outside the authenticated user's graph.");
      }
    }
    return { incomingProfiles };
  }

  private async activateSenses(
    tx: Tx, userId: string, proposalId: string,
    result: BatchAnalysisResult, profiles: { incomingProfiles: Map<string, string> },
  ) {
    const senseIds = new Map<string, string>();
    const existingIds = [...new Set(result.senseCandidates
      .filter((candidate) => candidate.resolution === "DUPLICATE_EXISTING")
      .map((candidate) => candidate.canonicalSenseId!))];
    if (existingIds.length) {
      const canonical = await tx.senseNode.findMany({
        where: { id: { in: existingIds }, wordProfile: { is: { userId } } },
        select: { id: true },
      });
      const found = new Set(canonical.map((sense) => sense.id));
      if (existingIds.some((id) => !found.has(id))) {
        throw new ProposalValidationError("A canonical duplicate SenseNode is no longer owned by this user.");
      }
    }

    for (const candidate of result.senseCandidates) {
      const key = candidate.sourceItemKey + ":" + candidate.sourceSenseIndex;
      if (candidate.resolution === "DUPLICATE_EXISTING") {
        senseIds.set(key, candidate.canonicalSenseId!);
        continue;
      }
      const profileId = profiles.incomingProfiles.get(candidate.sourceItemKey);
      if (!profileId) throw new ProposalValidationError("A sense candidate references an unresolved incoming profile.");
      const sense = await tx.senseNode.create({
        data: {
          wordProfileId: profileId,
          partOfSpeech: candidate.sense.partOfSpeech,
          vietnameseMeaning: candidate.sense.vietnameseMeaning,
          definition: candidate.sense.definition ?? null,
          context: candidate.sense.context ?? null,
          register: candidate.sense.register ?? null,
          connotation: candidate.sense.connotation ?? null,
          intensity: candidate.sense.intensity ?? null,
        },
      });
      senseIds.set(key, sense.id);
      await this.history(tx, userId, "SENSE_NODE", sense.id, "CREATED", sense, candidate.rationale, proposalId);
      for (const example of candidate.sense.examples ?? []) {
        const created = await tx.senseExample.create({
          data: { senseNodeId: sense.id, sentence: example.sentence, translation: example.translation ?? null },
        });
        await this.history(tx, userId, "SENSE_EXAMPLE", created.id, "CREATED", created, "AI-generated example", proposalId);
      }
    }
    return senseIds;
  }

  private resolveSense(ref: SenseReference, senseIds: Map<string, string>): string {
    if (ref.kind === "EXISTING_SENSE") return ref.senseNodeId;
    const id = senseIds.get(ref.itemKey + ":" + ref.senseIndex);
    if (!id) throw new ProposalValidationError("A relationship references an incoming sense that was not activated.");
    return id;
  }

  private async activateMeaningBonds(
    tx: Tx, userId: string, proposalId: string,
    result: BatchAnalysisResult, senseIds: Map<string, string>, modelGraph?: ExistingGraphContext,
  ): Promise<MeaningBondOutcome[]> {
    // On a partial graph the model saw only summaries of some senses, and none of their Bonds.
    const detailedSenseIds = modelGraph?.isPartial
      ? new Set(modelGraph.profiles.flatMap((profile) => profile.senses.map((sense) => sense.id)))
      : undefined;
    const outcomes: MeaningBondOutcome[] = [];
    for (const [index, candidate] of result.meaningRelationships.entries()) {
      const { left, right } = candidate;
      if (detailedSenseIds && left.kind === "EXISTING_SENSE" && right.kind === "EXISTING_SENSE"
        && !(detailedSenseIds.has(left.senseNodeId) && detailedSenseIds.has(right.senseNodeId))) {
        outcomes.push({ index, status: "SKIPPED_OMITTED_SUMMARY" });
        continue;
      }
      const senseNodeAId = this.resolveSense(candidate.left, senseIds);
      const senseNodeBId = this.resolveSense(candidate.right, senseIds);
      const [a, b] = await Promise.all([
        tx.senseNode.findFirst({ where: { id: senseNodeAId, wordProfile: { is: { userId } } }, select: { id: true } }),
        tx.senseNode.findFirst({ where: { id: senseNodeBId, wordProfile: { is: { userId } } }, select: { id: true } }),
      ]);
      if (!a || !b) throw new ProposalValidationError("A MeaningBond endpoint is no longer owned by this user.");
      // Two incoming senses may resolve to one canonical SenseNode, which cannot bond to itself.
      if (senseNodeAId === senseNodeBId) {
        outcomes.push({ index, status: "SKIPPED_SELF_REFERENCE" });
        continue;
      }
      // A pair holds at most one MeaningBond. ON CONFLICT DO NOTHING keeps the existing one,
      // also when it is created concurrently, instead of rejecting the whole batch.
      const [bond] = await tx.meaningBond.createManyAndReturn({
        data: [{
          senseNodeAId, senseNodeBId,
          type: candidate.relationship,
          strength: candidate.relationship === "ANTONYM" ? 0 : candidate.strength!,
          antonymMode: candidate.relationship === "ANTONYM" ? candidate.antonymMode! : null,
        }],
        skipDuplicates: true,
      });
      if (!bond) {
        outcomes.push({ index, status: "SKIPPED_ALREADY_EXISTS" });
        continue;
      }
      await this.history(tx, userId, "MEANING_BOND", bond.id, "CREATED", bond, candidate.rationale, proposalId);
      outcomes.push({ index, status: "CREATED" });
    }
    return outcomes;
  }

  private resolveProfile(ref: ProfileReference, profiles: { incomingProfiles: Map<string, string> }): string {
    if (ref.kind === "EXISTING_PROFILE") return ref.wordProfileId;
    const id = profiles.incomingProfiles.get(ref.itemKey);
    if (!id) throw new ProposalValidationError("A WordformBond references an unresolved incoming profile.");
    return id;
  }

  private async activateWordformBonds(
    tx: Tx, userId: string, proposalId: string,
    result: BatchAnalysisResult, profiles: { incomingProfiles: Map<string, string> },
  ) {
    for (const candidate of result.wordformRelationships) {
      const wordProfileAId = this.resolveProfile(candidate.left, profiles);
      const wordProfileBId = this.resolveProfile(candidate.right, profiles);
      const endpoints = await tx.wordProfile.findMany({
        where: { id: { in: [wordProfileAId, wordProfileBId] }, userId },
        select: { id: true, headword: true, lexicalType: true },
      });
      if (endpoints.length !== 2) {
        throw new ProposalValidationError("WordformBond endpoints must be existing profiles owned by this user.");
      }
      const left = endpoints.find((profile) => profile.id === wordProfileAId);
      const right = endpoints.find((profile) => profile.id === wordProfileBId);
      if (!left || !right) throw new ProposalValidationError("A WordformBond endpoint could not be resolved.");
      const verification = verifyWordformCandidate({
        leftLexicalType: left.lexicalType,
        rightLexicalType: right.lexicalType,
        leftHeadword: left.headword,
        rightHeadword: right.headword,
        assessments: candidate.assessments,
      });
      if (verification.decision !== "PERSIST") continue;
      const bond = await tx.wordformBond.create({
        data: { wordProfileAId, wordProfileBId, level: verification.level, evidence: verification.evidence },
      });
      await this.history(tx, userId, "WORDFORM_BOND", bond.id, "CREATED", bond, verification.evidence, proposalId);
    }
  }

  private async activateClusterOperations(

    tx: Tx, userId: string, proposalId: string, operations: ClusterOperation[], senseIds: Map<string, string>, input: BatchAnalysisInput,

  ): Promise<void> {

    if (operations.length === 0) return;

    const current = await tx.cluster.findMany({

      where: { userId }, include: { memberships: { select: { senseNodeId: true } } },

    });

    const currentInput: BatchAnalysisInput = {

      ...input,

      existingGraph: {

        ...input.existingGraph,

        clusters: current.map(cluster => ({

          id: cluster.id, name: cluster.name, description: cluster.description,

          parentClusterId: cluster.parentClusterId,

          senseNodeIds: cluster.memberships.map(membership => membership.senseNodeId),

        })),

      },

    };

    try { validateClusterOperations(operations, currentInput); }

    catch (error) { throw new ProposalValidationError(error instanceof Error ? error.message : "Invalid Cluster operation plan."); }


    const resolve = (refs: SenseReference[]) => refs.map(ref => resolveClusterSenseReference(ref, senseIds));
    const assertOwnedSenseIds = async (ids: string[]) => {
      const uniqueIds = [...new Set(ids)];
      if (uniqueIds.length !== ids.length) throw new ProposalValidationError("Cluster operation resolves multiple references to the same canonical SenseNode.");
      const owned = await tx.senseNode.findMany({
        where: { id: { in: uniqueIds }, wordProfile: { is: { userId } } },
        select: { id: true },
      });
      if (owned.length !== uniqueIds.length) throw new ProposalValidationError("Cluster operation references a SenseNode that is no longer owned by this user.");
    };

    const writeHistory = async (

      entityType: "CLUSTER" | "CLUSTER_MEMBERSHIP", entityId: string,

      action: "CREATED" | "UPDATED" | "DELETED" | "MERGED" | "SPLIT" | "MOVED",

      beforeData: unknown, afterData: unknown, reason: string,

    ) => tx.changeHistory.create({ data: {

      userId, entityType, entityId, action,

      beforeData: beforeData === null ? Prisma.DbNull : json(beforeData),

      afterData: afterData === null ? Prisma.DbNull : json(afterData),

      reason, aiProposalId: proposalId,

    } });


    for (const operation of operations) {

      if (operation.kind === "CREATE") {

        const senseNodeIds = resolve(operation.senseRefs);
        if (senseNodeIds.length < 4) throw new ProposalValidationError("CREATE requires at least four distinct canonical SenseNodes.");
        await assertOwnedSenseIds(senseNodeIds);
        const cluster = await tx.cluster.create({ data: {

          userId, name: operation.name, description: operation.description ?? null,

          parentClusterId: operation.parentClusterId,

        } });

        await writeHistory("CLUSTER", cluster.id, "CREATED", null, cluster, operation.rationale);

        for (const senseNodeId of senseNodeIds) {

          const membership = await tx.clusterMembership.create({ data: { clusterId: cluster.id, senseNodeId } });

          await writeHistory("CLUSTER_MEMBERSHIP", membership.id, "CREATED", null, membership, operation.rationale);

        }

      } else if (operation.kind === "REPARENT") {

        const before = await tx.cluster.findFirst({ where: { id: operation.clusterId, userId } });

        if (!before) throw new ProposalValidationError("REPARENT Cluster is no longer owned by this user.");

        const after = await tx.cluster.update({ where: { id: before.id }, data: { parentClusterId: operation.parentClusterId } });

        await writeHistory("CLUSTER", after.id, "UPDATED", before, after, operation.rationale);

      } else if (operation.kind === "MOVE") {

        const ids = [operation.sourceClusterId, operation.targetClusterId];

        const clusters = await tx.cluster.findMany({ where: { id: { in: ids }, userId } });

        if (clusters.length !== 2) throw new ProposalValidationError("MOVE source or target Cluster is no longer owned by this user.");

        const senseNodeIds = resolve(operation.senseRefs);
        await assertOwnedSenseIds(senseNodeIds);

        const sourceRows = await tx.clusterMembership.findMany({ where: { clusterId: operation.sourceClusterId, senseNodeId: { in: senseNodeIds } } });

        if (sourceRows.length !== senseNodeIds.length) throw new ProposalValidationError("MOVE source memberships changed after analysis.");

        const targetRows = await tx.clusterMembership.findMany({ where: { clusterId: operation.targetClusterId, senseNodeId: { in: senseNodeIds } } });

        const targetSet = new Set(targetRows.map(row => row.senseNodeId));

        for (const row of sourceRows) {

          await tx.clusterMembership.delete({ where: { id: row.id } });

          await writeHistory("CLUSTER_MEMBERSHIP", row.id, "MOVED", row, null, operation.rationale);

          if (!targetSet.has(row.senseNodeId)) {

            const created = await tx.clusterMembership.create({ data: { clusterId: operation.targetClusterId, senseNodeId: row.senseNodeId } });

            await writeHistory("CLUSTER_MEMBERSHIP", created.id, "MOVED", null, created, operation.rationale);

          }

        }

      } else if (operation.kind === "MERGE") {

        const allIds = [operation.targetClusterId, ...operation.sourceClusterIds];

        const clusters = await tx.cluster.findMany({ where: { id: { in: allIds }, userId } });

        if (clusters.length !== allIds.length) throw new ProposalValidationError("MERGE references a Cluster that is no longer owned by this user.");

        const target = clusters.find(cluster => cluster.id === operation.targetClusterId)!;

        const targetRows = await tx.clusterMembership.findMany({ where: { clusterId: target.id } });

        const targetSenseIds = new Set(targetRows.map(row => row.senseNodeId));

        for (const sourceId of operation.sourceClusterIds) {

          const source = clusters.find(cluster => cluster.id === sourceId)!;

          const sourceRows = await tx.clusterMembership.findMany({ where: { clusterId: source.id } });

          for (const row of sourceRows) {

            if (!targetSenseIds.has(row.senseNodeId)) {

              const created = await tx.clusterMembership.create({ data: { clusterId: target.id, senseNodeId: row.senseNodeId } });

              targetSenseIds.add(row.senseNodeId);

              await writeHistory("CLUSTER_MEMBERSHIP", created.id, "MOVED", null, created, operation.rationale);

            }

            await tx.clusterMembership.delete({ where: { id: row.id } });

            await writeHistory("CLUSTER_MEMBERSHIP", row.id, "MOVED", row, null, operation.rationale);

          }

          const children = await tx.cluster.findMany({ where: { userId, parentClusterId: source.id } });

          for (const child of children) {

            const updated = await tx.cluster.update({ where: { id: child.id }, data: { parentClusterId: target.id } });

            await writeHistory("CLUSTER", child.id, "UPDATED", child, updated, operation.rationale);

          }

          await tx.cluster.delete({ where: { id: source.id } });

          await writeHistory("CLUSTER", source.id, "MERGED", source, null, operation.rationale);

        }

      } else if (operation.kind === "SPLIT") {

        const source = await tx.cluster.findFirst({ where: { id: operation.sourceClusterId, userId } });

        if (!source) throw new ProposalValidationError("SPLIT source Cluster is no longer owned by this user.");

        const senseNodeIds = resolve(operation.senseRefs);
        if (senseNodeIds.length < 4) throw new ProposalValidationError("SPLIT requires at least four distinct canonical SenseNodes.");
        await assertOwnedSenseIds(senseNodeIds);

        const sourceRows = await tx.clusterMembership.findMany({ where: { clusterId: source.id, senseNodeId: { in: senseNodeIds } } });

        if (sourceRows.length !== senseNodeIds.length) throw new ProposalValidationError("SPLIT memberships changed after analysis.");

        const createdCluster = await tx.cluster.create({ data: {

          userId, name: operation.newName, description: operation.newDescription ?? null,

          parentClusterId: operation.newParentClusterId,

        } });

        await writeHistory("CLUSTER", createdCluster.id, "SPLIT", null, createdCluster, operation.rationale);

        for (const row of sourceRows) {

          await tx.clusterMembership.delete({ where: { id: row.id } });

          await writeHistory("CLUSTER_MEMBERSHIP", row.id, "MOVED", row, null, operation.rationale);

          const membership = await tx.clusterMembership.create({ data: { clusterId: createdCluster.id, senseNodeId: row.senseNodeId } });

          await writeHistory("CLUSTER_MEMBERSHIP", membership.id, "MOVED", null, membership, operation.rationale);

        }

      }

    }

  }

  private async history(
    tx: Tx, userId: string, entityType: "WORD_PROFILE" | "SENSE_NODE" | "SENSE_EXAMPLE" | "MEANING_BOND" | "WORDFORM_BOND",
    entityId: string, action: "CREATED", afterData: unknown,
    reason: string, aiProposalId: string,
  ) {
    await tx.changeHistory.create({
      data: {
        userId, entityType, entityId, action,
        afterData: json(afterData), reason,
        aiProposalId,
      },
    });
  }
}
