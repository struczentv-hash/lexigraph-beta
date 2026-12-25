import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { AIProposalsService } from "./ai-proposals.service.js";
import { ANALYSIS_SCHEMA_VERSION, type BatchAnalysisInput, type BatchAnalysisResult } from "./analysis.contracts.js";

const input: BatchAnalysisInput = {
  schemaVersion: ANALYSIS_SCHEMA_VERSION,
  incomingItems: [{
    itemKey: "item-1", headword: "bright", lexicalType: "WORD",
    senses: [{ partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng" }],
  }],
  existingGraph: { profiles: [], meaningBonds: [], wordformBonds: [] },
  calibrationExamples: [],
};
const result: BatchAnalysisResult = {
  schemaVersion: ANALYSIS_SCHEMA_VERSION,
  summary: "One distinct sense.",
  senseCandidates: [{
    sourceItemKey: "item-1", sourceSenseIndex: 0,
    sense: { partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng" },
    resolution: "CREATE", confidence: 0.9, rationale: "A light-related meaning.",
  }],
  meaningRelationships: [],
  wordformRelationships: [],
};

function harness() {
  const proposal = { id: "proposal-1", userId: "user-1", status: "PENDING" };
  const tx = {
    wordProfile: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: "profile-1" }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    senseNode: {
      create: vi.fn().mockImplementation(({ data }: { data: { vietnameseMeaning?: string } }) => Promise.resolve({ id: `sense-${data.vietnameseMeaning ?? "created"}` })),
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockImplementation(({ where }) => Promise.resolve({ id: where.id })),
    },
    senseExample: { create: vi.fn() },
    meaningBond: { createManyAndReturn: vi.fn().mockResolvedValue([{ id: "bond-1" }]), update: vi.fn(), delete: vi.fn() },
    cluster: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    clusterMembership: { findMany: vi.fn().mockResolvedValue([]), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    wordformBond: { create: vi.fn() },
    changeHistory: { create: vi.fn().mockResolvedValue({ id: "history-1" }) },
    aIProposal: { update: vi.fn().mockImplementation(({ data }) => Promise.resolve({ ...proposal, ...data })) },
    $queryRawUnsafe: vi.fn().mockResolvedValue([{ id: "job-1" }]),
  };
  const prisma = {
    aIProposal: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(proposal),
      update: vi.fn().mockImplementation(({ data }) => Promise.resolve({ ...proposal, ...data })),
    },
    $transaction: vi.fn(async (callback: (client: unknown) => Promise<unknown>) => callback(tx)),
  };
  return { service: new AIProposalsService(prisma as never), prisma, tx };
}

describe("AIProposalsService", () => {
  it("persists an invalid analysis as REJECTED without touching the graph", async () => {
    const { service, prisma, tx } = harness();
    const invalid = { ...result, schemaVersion: "unsupported" };
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", input, invalid)).resolves.toMatchObject({ status: "REJECTED" });
    expect(prisma.aIProposal.create).toHaveBeenCalled();
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.$queryRawUnsafe).toHaveBeenCalledOnce();
    expect(tx.aIProposal.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "proposal-1" }, data: expect.objectContaining({ status: "REJECTED" }),
    }));
    expect(tx.wordProfile.create).not.toHaveBeenCalled();
  });


  it("rejects an under-sized AI Cluster proposal before any graph writes", async () => {
    const { service, tx } = harness();
    const threeSenses: BatchAnalysisInput = {
      ...input,
      incomingItems: [{ itemKey: "item-1", headword: "emotion", lexicalType: "WORD", senses: [
        { partOfSpeech: "NOUN", vietnameseMeaning: "one" },
        { partOfSpeech: "NOUN", vietnameseMeaning: "two" },
        { partOfSpeech: "NOUN", vietnameseMeaning: "three" },
      ] }],
    };
    const threeResult: BatchAnalysisResult = {
      ...result,
      senseCandidates: threeSenses.incomingItems[0].senses.map((sense, sourceSenseIndex) => ({
        sourceItemKey: "item-1", sourceSenseIndex, sense, resolution: "CREATE" as const, confidence: 0.9, rationale: "A distinct sense.",
      })),
      clusterOperations: [{
        kind: "CREATE", name: "Too small", parentClusterId: null,
        senseRefs: [0, 1, 2].map(senseIndex => ({ kind: "INCOMING_SENSE" as const, itemKey: "item-1", senseIndex })),
        rationale: "Three senses are not enough.",
      }],
    };
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", threeSenses, threeResult))
      .resolves.toMatchObject({ status: "REJECTED" });
    expect(tx.wordProfile.create).not.toHaveBeenCalled();
    expect(tx.senseNode.create).not.toHaveBeenCalled();
    expect(tx.cluster.create).not.toHaveBeenCalled();
  });
  it("activates an AI-created Cluster atomically after resolving four incoming SenseNodes", async () => {
    const { service, tx } = harness();
    const fourSenses: BatchAnalysisInput = {
      ...input,
      incomingItems: [{
        itemKey: "item-1", headword: "emotion", lexicalType: "WORD",
        senses: [
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning one" },
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning two" },
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning three" },
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning four" },
        ],
      }],
    };
    const fourResult: BatchAnalysisResult = {
      ...result,
      senseCandidates: fourSenses.incomingItems[0].senses.map((sense, sourceSenseIndex) => ({
        sourceItemKey: "item-1", sourceSenseIndex, sense, resolution: "CREATE" as const,
        confidence: 0.9, rationale: "A distinct sense.",
      })),
      clusterOperations: [{
        kind: "CREATE", name: "Emotional states", parentClusterId: null,
        senseRefs: [0, 1, 2, 3].map(senseIndex => ({ kind: "INCOMING_SENSE" as const, itemKey: "item-1", senseIndex })),
        rationale: "These four senses form a coherent conceptual group.",
      }],
    };
    tx.wordProfile.create.mockResolvedValue({ id: "profile-1" });
    tx.senseNode.create.mockImplementation(({ data }: { data: { vietnameseMeaning: string } }) => Promise.resolve({ id: `sense-${data.vietnameseMeaning}` }));
    tx.senseNode.findMany.mockImplementation(({ where }: { where: { id: { in: string[] } } }) => Promise.resolve(where.id.in.map(id => ({ id }))));
    tx.cluster.create.mockResolvedValue({ id: "cluster-new", userId: "user-1", name: "Emotional states", parentClusterId: null });
    tx.clusterMembership.create.mockImplementation(({ data }: { data: { senseNodeId: string } }) => Promise.resolve({ id: `membership-${data.senseNodeId}`, ...data }));

    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", fourSenses, fourResult))
      .resolves.toMatchObject({ status: "ACTIVATED" });
    expect(tx.cluster.create).toHaveBeenCalledWith({ data: {
      userId: "user-1", name: "Emotional states", description: null, parentClusterId: null,
    } });
    expect(tx.clusterMembership.create).toHaveBeenCalledTimes(4);
    expect(tx.changeHistory.create).toHaveBeenCalledTimes(10);
  });
  it.each(["GRADABLE", "COMPLEMENTARY", "CONVERSE"] as const)(
    "activates an Antonym with internal classification %s and fixed Strength zero",
    async (antonymMode) => {
      const { service, tx } = harness();
      const twoItems: BatchAnalysisInput = {
        ...input,
        incomingItems: [
          input.incomingItems[0],
          { itemKey: "item-2", headword: "dark", lexicalType: "WORD", senses: [{ partOfSpeech: "ADJECTIVE", vietnameseMeaning: "tối" }] },
        ],
      };
      const twoResult: BatchAnalysisResult = {
        ...result,
        senseCandidates: [
          result.senseCandidates[0],
          { sourceItemKey: "item-2", sourceSenseIndex: 0, sense: { partOfSpeech: "ADJECTIVE", vietnameseMeaning: "tối" }, resolution: "CREATE", confidence: 0.9, rationale: "A distinct opposite sense." },
        ],
        meaningRelationships: [{
          left: { kind: "INCOMING_SENSE", itemKey: "item-1", senseIndex: 0 },
          right: { kind: "INCOMING_SENSE", itemKey: "item-2", senseIndex: 0 },
          relationship: "ANTONYM", antonymMode, confidence: 0.93,
          rationale: "The exact senses express opposing meanings.",
        }],
      };
      tx.wordProfile.create.mockResolvedValueOnce({ id: "profile-a" }).mockResolvedValueOnce({ id: "profile-b" });
      tx.senseNode.create.mockResolvedValueOnce({ id: "sense-a" }).mockResolvedValueOnce({ id: "sense-b" });
      tx.meaningBond.createManyAndReturn.mockResolvedValue([{ id: "antonym-bond" }]);

      await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", twoItems, twoResult))
        .resolves.toMatchObject({ status: "ACTIVATED" });
      expect(tx.meaningBond.createManyAndReturn).toHaveBeenCalledWith(expect.objectContaining({
        data: [expect.objectContaining({
          senseNodeAId: "sense-a", senseNodeBId: "sense-b",
          type: "ANTONYM", strength: 0, antonymMode,
        })],
      }));
    },
  );

  it("rejects an Antonym proposal without a valid internal subtype before graph writes", async () => {
    const { service, tx } = harness();
    const invalid = {
      ...result,
      meaningRelationships: [{
        left: { kind: "INCOMING_SENSE", itemKey: "item-1", senseIndex: 0 },
        right: { kind: "EXISTING_SENSE", senseNodeId: "sense-existing" },
        relationship: "ANTONYM", confidence: 0.9, rationale: "Opposing meanings.",
      }],
    };
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", {
      ...input,
      existingGraph: {
        ...input.existingGraph,
        profiles: [{ id: "profile-existing", headword: "dark", lexicalType: "WORD", senses: [{ id: "sense-existing", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "tối" }] }],
      },
    }, invalid)).resolves.toMatchObject({ status: "REJECTED" });
    expect(tx.wordProfile.create).not.toHaveBeenCalled();
    expect(tx.senseNode.create).not.toHaveBeenCalled();
    expect(tx.meaningBond.createManyAndReturn).not.toHaveBeenCalled();
  });

  it("activates only the highest-precedence verified Wordform level", async () => {
    const { service, tx } = harness();
    const twoItems: BatchAnalysisInput = {
      ...input,
      incomingItems: [
        input.incomingItems[0],
        { itemKey: "item-2", headword: "creation", lexicalType: "WORD", senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "sự sáng tạo" }] },
      ],
    };
    const twoResult: BatchAnalysisResult = {
      ...result,
      senseCandidates: [
        result.senseCandidates[0],
        { sourceItemKey: "item-2", sourceSenseIndex: 0, sense: { partOfSpeech: "NOUN", vietnameseMeaning: "sự sáng tạo" }, resolution: "CREATE", confidence: 0.9, rationale: "Noun sense." },
      ],
      wordformRelationships: [{
        left: { kind: "INCOMING_PROFILE", itemKey: "item-1" },
        right: { kind: "INCOMING_PROFILE", itemKey: "item-2" },
        confidence: 0.91,
        assessments: [
          { level: 1, basis: "SHARED_ROOT", status: "SUPPORTED", evidence: "Both forms share a documented root." },
          { level: 3, basis: "ONE_DERIVATIONAL_AFFIX", status: "SUPPORTED", differingAffixCount: 1, evidence: "The noun is formed with one derivational suffix." },
        ],
      }],
    };
    tx.wordProfile.create.mockResolvedValueOnce({ id: "profile-a" }).mockResolvedValueOnce({ id: "profile-b" });
    tx.wordProfile.findMany.mockResolvedValue([
      { id: "profile-a", headword: "create", lexicalType: "WORD" },
      { id: "profile-b", headword: "creation", lexicalType: "WORD" },
    ]);
    tx.wordformBond.create.mockResolvedValue({ id: "wordform-1" });
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", twoItems, twoResult))
      .resolves.toMatchObject({ status: "ACTIVATED" });
    expect(tx.wordformBond.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ level: 3, evidence: "The noun is formed with one derivational suffix." }),
    }));
  });

  it("does not persist uncertain or unsupported Wordform assessments", async () => {
    const { service, tx } = harness();
    const twoItems: BatchAnalysisInput = {
      ...input,
      incomingItems: [
        input.incomingItems[0],
        { itemKey: "item-2", headword: "creative", lexicalType: "WORD", senses: [{ partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng tạo" }] },
      ],
    };
    const twoResult: BatchAnalysisResult = {
      ...result,
      senseCandidates: [
        result.senseCandidates[0],
        { sourceItemKey: "item-2", sourceSenseIndex: 0, sense: { partOfSpeech: "ADJECTIVE", vietnameseMeaning: "sáng tạo" }, resolution: "CREATE", confidence: 0.9, rationale: "Adjective sense." },
      ],
      wordformRelationships: [{
        left: { kind: "INCOMING_PROFILE", itemKey: "item-1" },
        right: { kind: "INCOMING_PROFILE", itemKey: "item-2" },
        confidence: 0.7,
        assessments: [
          { level: 3, basis: "ONE_DERIVATIONAL_AFFIX", status: "UNCERTAIN", differingAffixCount: 1, evidence: "" },
          { level: 1, basis: "SHARED_ROOT", status: "SUPPORTED", evidence: "They look similar." },
        ],
      }],
    };
    tx.wordProfile.create.mockResolvedValueOnce({ id: "profile-a" }).mockResolvedValueOnce({ id: "profile-b" });
    tx.wordProfile.findMany.mockResolvedValue([
      { id: "profile-a", headword: "create", lexicalType: "WORD" },
      { id: "profile-b", headword: "creative", lexicalType: "WORD" },
    ]);
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", twoItems, twoResult))
      .resolves.toMatchObject({ status: "ACTIVATED" });
    expect(tx.wordformBond.create).not.toHaveBeenCalled();
  });

  it("reuses a canonical duplicate SenseNode without replacing its identity or touching existing Bonds and memberships", async () => {
    const { service, tx } = harness();
    const twoItems: BatchAnalysisInput = {
      ...input,
      incomingItems: [
        { itemKey: "new-item", headword: "newword", lexicalType: "WORD", senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "từ mới" }] },
        { itemKey: "existing-item", headword: "existing", lexicalType: "WORD", senses: [{ partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa đã có" }] },
      ],
      existingGraph: {
        profiles: [{
          id: "profile-existing", headword: "existing", lexicalType: "WORD",
          senses: [
            { id: "canonical-sense", partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa đã có" },
            { id: "other-sense", partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa khác" },
          ],
        }],
        meaningBonds: [{
          id: "preserved-bond", senseNodeAId: "canonical-sense", senseNodeBId: "other-sense",
          type: "SIMILARITY", strength: 88,
        }],
        wordformBonds: [],
      },
    };
    const twoResult: BatchAnalysisResult = {
      ...result,
      senseCandidates: [
        {
          sourceItemKey: "new-item", sourceSenseIndex: 0,
          sense: { partOfSpeech: "NOUN", vietnameseMeaning: "từ mới" },
          resolution: "CREATE", confidence: 0.95, rationale: "A new sense.",
        },
        {
          sourceItemKey: "existing-item", sourceSenseIndex: 0,
          sense: { partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa đã có" },
          resolution: "DUPLICATE_EXISTING", canonicalSenseId: "canonical-sense",
          confidence: 0.99, rationale: "Same meaning as the canonical sense.",
        },
      ],
      meaningRelationships: [{
        left: { kind: "INCOMING_SENSE", itemKey: "new-item", senseIndex: 0 },
        right: { kind: "EXISTING_SENSE", senseNodeId: "canonical-sense" },
        relationship: "SIMILARITY", strength: 70, confidence: 0.88,
        rationale: "Direct semantic overlap.",
      }],
    };

    tx.wordProfile.findUnique.mockImplementation(({ where }) => Promise.resolve(
      where.userId_headword_lexicalType.headword === "existing" ? { id: "profile-existing" } : null,
    ));
    tx.wordProfile.create.mockResolvedValue({ id: "profile-new" });
    tx.wordProfile.findMany.mockResolvedValue([{
      id: "profile-existing",
      senses: [{ id: "canonical-sense" }, { id: "other-sense" }],
    }]);
    tx.senseNode.findMany.mockResolvedValue([{ id: "canonical-sense" }]);
    tx.senseNode.create.mockResolvedValue({ id: "new-sense" });

    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", twoItems, twoResult))
      .resolves.toMatchObject({ status: "ACTIVATED" });

    expect(tx.senseNode.create).toHaveBeenCalledOnce();
    expect(tx.meaningBond.createManyAndReturn).toHaveBeenCalledWith(expect.objectContaining({
      data: [expect.objectContaining({ senseNodeAId: "new-sense", senseNodeBId: "canonical-sense" })],
      skipDuplicates: true,
    }));
    expect(tx.meaningBond.update).not.toHaveBeenCalled();
    expect(tx.meaningBond.delete).not.toHaveBeenCalled();
    expect(tx.clusterMembership.findMany).not.toHaveBeenCalled();
    expect(tx.clusterMembership.update).not.toHaveBeenCalled();
    expect(tx.clusterMembership.delete).not.toHaveBeenCalled();
  });

  it("keeps the existing Bond and still activates the batch when a proposed pair is already bonded", async () => {
    const { service, tx } = harness();
    tx.meaningBond.createManyAndReturn.mockResolvedValue([]);
    tx.senseNode.create.mockResolvedValue({ id: "new-sense" });
    const bonded: BatchAnalysisInput = {
      ...input,
      existingGraph: {
        profiles: [{
          id: "profile-existing", headword: "dim", lexicalType: "WORD",
          senses: [{ id: "existing-sense", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "mờ" }],
        }],
        meaningBonds: [], wordformBonds: [],
      },
    };
    tx.wordProfile.findMany.mockResolvedValue([{ id: "profile-existing", senses: [{ id: "existing-sense" }] }]);
    const withBond: BatchAnalysisResult = {
      ...result,
      meaningRelationships: [{
        left: { kind: "INCOMING_SENSE", itemKey: "item-1", senseIndex: 0 },
        right: { kind: "EXISTING_SENSE", senseNodeId: "existing-sense" },
        relationship: "ANTONYM", antonymMode: "GRADABLE", confidence: 0.8, rationale: "Direct contrast.",
      }],
    };

    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", bonded, withBond))
      .resolves.toMatchObject({ status: "ACTIVATED" });
    expect(tx.senseNode.create).toHaveBeenCalledOnce();
    expect(tx.changeHistory.create).not.toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ entityType: "MEANING_BOND" }),
    }));
    expect(tx.aIProposal.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: "ACTIVATED",
        payload: { activation: { meaningBonds: [{ index: 0, status: "SKIPPED_ALREADY_EXISTS" }] } },
      }),
    }));
  });

  it("skips and records relationships between existing senses the model saw only as summaries", async () => {
    const { service, tx } = harness();
    const existingGraph: BatchAnalysisInput["existingGraph"] = {
      profiles: [{
        id: "profile-existing", headword: "dim", lexicalType: "WORD",
        senses: [
          { id: "sense-a", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "mờ" },
          { id: "sense-b", partOfSpeech: "ADJECTIVE", vietnameseMeaning: "nhạt" },
        ],
      }],
      meaningBonds: [], wordformBonds: [],
    };
    tx.wordProfile.findMany.mockResolvedValue([{ id: "profile-existing", senses: [{ id: "sense-a" }, { id: "sense-b" }] }]);
    const proposed: BatchAnalysisResult = {
      ...result,
      meaningRelationships: [{
        left: { kind: "EXISTING_SENSE", senseNodeId: "sense-a" },
        right: { kind: "EXISTING_SENSE", senseNodeId: "sense-b" },
        relationship: "SIMILARITY", strength: 50, confidence: 0.6, rationale: "Existing pair.",
      }],
    };

    await expect(service.processBatchAnalysis(
      "user-1", "job-1", "lease-1", { ...input, existingGraph }, proposed,
      { ...existingGraph, profiles: [], isPartial: true },
    )).resolves.toMatchObject({
      status: "ACTIVATED",
      payload: { activation: { meaningBonds: [{ index: 0, status: "SKIPPED_OMITTED_SUMMARY" }] } },
    });
    expect(tx.meaningBond.createManyAndReturn).not.toHaveBeenCalled();
  });

  it("does not reject an invalid analysis when the worker lease is stale", async () => {
    const { service, prisma, tx } = harness();
    tx.$queryRawUnsafe.mockResolvedValue([]);
    const invalid = { ...result, schemaVersion: "unsupported" };
    await expect(service.processBatchAnalysis("user-1", "job-1", "stale-lease", input, invalid))
      .rejects.toThrow("AIJob lease is no longer valid.");
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.aIProposal.update).not.toHaveBeenCalled();
    expect(prisma.aIProposal.update).not.toHaveBeenCalled();
  });

  it("uses and persists the worker-sanitized result when reusing an existing proposal", async () => {
    const { service, prisma, tx } = harness();
    const fourItems: BatchAnalysisInput = {
      ...input,
      incomingItems: [{
        itemKey: "item-1", headword: "emotion", lexicalType: "WORD",
        senses: [
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning one" },
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning two" },
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning three" },
          { partOfSpeech: "NOUN", vietnameseMeaning: "meaning four" },
        ],
      }],
    };
    const storedResult: BatchAnalysisResult = {
      ...result,
      senseCandidates: fourItems.incomingItems[0].senses.map((sense, sourceSenseIndex) => ({
        sourceItemKey: "item-1", sourceSenseIndex, sense, resolution: "CREATE" as const,
        confidence: 0.9, rationale: "A distinct sense.",
      })),
      clusterOperations: [{
        kind: "CREATE", name: "Stored cluster", parentClusterId: null,
        senseRefs: [0, 1, 2, 3].map(senseIndex => ({ kind: "INCOMING_SENSE" as const, itemKey: "item-1", senseIndex })),
        rationale: "Previously generated cluster operation.",
      }],
    };
    const sanitizedResult = { ...storedResult, clusterOperations: [] };
    const existingProposal = {
      id: "proposal-1", userId: "user-1", status: "PENDING",
      payload: { schemaVersion: ANALYSIS_SCHEMA_VERSION, input: fourItems, result: storedResult },
    };
    prisma.aIProposal.findUnique.mockResolvedValue(existingProposal);
    tx.wordProfile.create.mockResolvedValue({ id: "profile-1" });
    tx.senseNode.create.mockImplementation(({ data }: { data: { vietnameseMeaning: string } }) =>
      Promise.resolve({ id: `sense-${data.vietnameseMeaning}` }),
    );

    await expect(service.processBatchAnalysis(
      "user-1", "job-1", "lease-1", fourItems, sanitizedResult,
    )).resolves.toMatchObject({ status: "ACTIVATED" });

    expect(tx.cluster.create).not.toHaveBeenCalled();
    expect(tx.aIProposal.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "proposal-1" },
      data: { payload: expect.objectContaining({ result: sanitizedResult }) },
    }));
  });

  it("activates the whole batch atomically and links ChangeHistory to its proposal", async () => {
    const { service, prisma, tx } = harness();
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", input, result)).resolves.toMatchObject({ status: "ACTIVATED" });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.wordProfile.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: "user-1", headword: "bright", lexicalType: "WORD" }),
    }));
    expect(tx.senseNode.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ wordProfileId: "profile-1", vietnameseMeaning: "sáng" }),
    }));
    expect(tx.changeHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: "user-1", aiProposalId: "proposal-1" }),
    }));
    expect(tx.aIProposal.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "proposal-1" }, data: expect.objectContaining({ status: "ACTIVATED" }),
    }));
  });


  it("does not reject a graph-invalid proposal after its worker lease becomes stale", async () => {
    const { service, prisma, tx } = harness();
    tx.senseNode.create.mockRejectedValue({ code: "P2004" });
    tx.$queryRawUnsafe.mockResolvedValueOnce([{ id: "job-1" }]).mockResolvedValueOnce([]);
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", input, result))
      .rejects.toThrow("AIJob lease is no longer valid.");
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(tx.aIProposal.update).not.toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "REJECTED" }),
    }));
    expect(prisma.aIProposal.update).not.toHaveBeenCalled();
  });

  it("rolls back the batch and rejects it when a graph invariant fails", async () => {
    const { service, prisma, tx } = harness();
    tx.senseNode.create.mockRejectedValue({ code: "P2004" });
    await expect(service.processBatchAnalysis("user-1", "job-1", "lease-1", input, result)).resolves.toMatchObject({ status: "REJECTED" });
    expect(tx.aIProposal.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "proposal-1" }, data: expect.objectContaining({ status: "REJECTED" }),
    }));
  });
});



const userA = { id: "user-a", username: "A", role: "USER" as const, sessionId: "s-a" };
const userB = { id: "user-b", username: "B", role: "USER" as const, sessionId: "s-b" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "s-admin" };
function readHarness() {
  const prisma = { aIProposal: { findMany: vi.fn(), findFirst: vi.fn() } };
  return { service: new AIProposalsService(prisma as never), prisma };
}
describe("AIProposalsService read access", () => {
  it("lists only the authenticated USER's proposals", async () => {
    const { service, prisma } = readHarness();
    prisma.aIProposal.findMany.mockResolvedValue([{ id: "proposal-a", userId: userA.id }]);
    await expect(service.list(userA)).resolves.toHaveLength(1);
    expect(prisma.aIProposal.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: userA.id } }));
  });
  it("allows ADMIN to list proposals across users", async () => {
    const { service, prisma } = readHarness();
    prisma.aIProposal.findMany.mockResolvedValue([]);
    await service.list(admin);
    expect(prisma.aIProposal.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
  });
  it("prevents a USER from reading another user's proposal", async () => {
    const { service, prisma } = readHarness();
    prisma.aIProposal.findFirst.mockResolvedValue(null);
    await expect(service.get(userB, "proposal-a")).rejects.toBeInstanceOf(NotFoundException);
  });
  it("returns an owned proposal and permits ADMIN access", async () => {
    const { service, prisma } = readHarness();
    prisma.aIProposal.findFirst.mockResolvedValue({ id: "proposal-a", userId: userA.id });
    await expect(service.get(userA, "proposal-a")).resolves.toMatchObject({ id: "proposal-a" });
    prisma.aIProposal.findFirst.mockResolvedValue({ id: "proposal-a", userId: userA.id });
    await expect(service.get(admin, "proposal-a")).resolves.toMatchObject({ id: "proposal-a" });
  });
});
