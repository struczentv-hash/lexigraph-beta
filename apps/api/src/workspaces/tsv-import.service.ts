import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { Prisma } from "../generated/prisma/client.js";
import type { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { writeChangeHistory } from "../domain/change-history.writer.js";
import { parseTsv, type ImportMapping, type NormalizedImportRow } from "./tsv-import.js";

@Injectable()
export class TsvImportService {
  constructor(private readonly prisma: PrismaService) {}

  async preview(user: AuthenticatedUser, workspaceId: string, input: {
    filename?: string; tsv: string; mapping: ImportMapping; idempotencyKey: string;
  }) {
    const workspace = await this.prisma.workspace.findFirst({ where: { id: workspaceId, userId: user.id }, select: { id: true } });
    if (!workspace) throw new NotFoundException("Workspace not found.");
    if (typeof input.tsv !== "string" || !input.tsv.trim()) throw new ConflictException("TSV content is required.");
    if (typeof input.idempotencyKey !== "string" || !input.idempotencyKey.trim() || input.idempotencyKey.length > 100) {
      throw new ConflictException("A valid idempotencyKey is required.");
    }
    let parsed;
    try { parsed = parseTsv(input.tsv, input.mapping); }
    catch (error) { throw new BadRequestException(error instanceof Error ? error.message : "Invalid TSV input."); }
    const fingerprint = createHash("sha256").update(input.tsv).update(JSON.stringify(input.mapping)).digest("hex");
    const existing = await this.prisma.importBatch.findUnique({
      where: { userId_idempotencyKey: { userId: user.id, idempotencyKey: input.idempotencyKey } },
      include: { rows: { orderBy: { rowNumber: "asc" } } },
    });
    if (existing) {
      if (existing.fingerprint !== fingerprint || existing.workspaceId !== workspaceId) {
        throw new ConflictException("This idempotency key was already used for a different import preview.");
      }
      return existing;
    }

    const validInputs = parsed.rows.filter(row => row.errors.length === 0);
    const profileKeyMap = new Map<string, { headword: string; lexicalType: NormalizedImportRow["lexicalType"] }>();
    for (const row of validInputs) {
      profileKeyMap.set(`${row.input.headword}\u0000${row.input.lexicalType}`, {
        headword: row.input.headword, lexicalType: row.input.lexicalType,
      });
    }
    const profileKeys = [...profileKeyMap.values()];
    const existingProfiles = profileKeys.length ? await this.prisma.wordProfile.findMany({
      where: { userId: user.id, OR: profileKeys },
      select: { id: true, headword: true, lexicalType: true },
    }) : [];
    const profileByKey = new Map<string, (typeof existingProfiles)[number]>();
    for (const profile of existingProfiles) {
      profileByKey.set(`${profile.headword}\u0000${profile.lexicalType}`, profile);
    }
    const senseCandidates = validInputs.flatMap(row => {
      const profile = profileByKey.get(`${row.input.headword}\u0000${row.input.lexicalType}`);
      return profile ? [{ wordProfileId: profile.id, partOfSpeech: row.input.partOfSpeech, vietnameseMeaning: row.input.vietnameseMeaning }] : [];
    });
    const existingSenses = senseCandidates.length ? await this.prisma.senseNode.findMany({
      where: { OR: senseCandidates },
      select: { wordProfileId: true, partOfSpeech: true, vietnameseMeaning: true },
    }) : [];
    const senseKeys = new Set(existingSenses.map(sense =>
      `${sense.wordProfileId}\u0000${sense.partOfSpeech}\u0000${sense.vietnameseMeaning}`,
    ));
    const rows = parsed.rows.map(row => {
      let status: "READY" | "INVALID" | "REUSED" = row.errors.length ? "INVALID" : "READY";
      const profile = profileByKey.get(`${row.input.headword}\u0000${row.input.lexicalType}`);
      const profileAction: "CREATE" | "REUSE" = profile ? "REUSE" : "CREATE";
      const senseAction: "CREATE" | "REUSE" = profile && senseKeys.has(
        `${profile.id}\u0000${row.input.partOfSpeech}\u0000${row.input.vietnameseMeaning}`,
      ) ? "REUSE" : "CREATE";
      if (status !== "INVALID" && senseAction === "REUSE") status = "REUSED";
      return { rowNumber: row.rowNumber, normalizedInput: row.input, status,
        error: row.errors.length ? row.errors.join(" ") : null, outcome: { profileAction, senseAction } };
    });
    const readyRows = rows.filter(row => row.status !== "INVALID").length;
    const invalidRows = rows.length - readyRows;
    try {
      const batch = await this.prisma.importBatch.create({
        data: {
          userId: user.id, workspaceId, sourceFilename: input.filename?.trim().slice(0, 255) || null,
          fingerprint, idempotencyKey: input.idempotencyKey, totalRows: rows.length, readyRows, invalidRows,
          rows: { create: rows.map(row => ({
            rowNumber: row.rowNumber, normalizedInput: row.normalizedInput as unknown as Prisma.InputJsonValue,
            status: row.status, error: row.error, outcome: row.outcome as unknown as Prisma.InputJsonValue,
          })) },
        },
        include: { rows: { orderBy: { rowNumber: "asc" } } },
      });
      return { ...batch, unknownHeaders: parsed.unknownHeaders, headers: parsed.headers };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        const raced = await this.prisma.importBatch.findUnique({
          where: { userId_idempotencyKey: { userId: user.id, idempotencyKey: input.idempotencyKey } },
          include: { rows: { orderBy: { rowNumber: "asc" } } },
        });
        if (raced?.fingerprint === fingerprint && raced.workspaceId === workspaceId) return raced;
      }
      throw error;
    }
  }

  async get(user: AuthenticatedUser, batchId: string) {
    const batch = await this.prisma.importBatch.findFirst({
      where: { id: batchId, userId: user.id },
      include: { rows: { orderBy: { rowNumber: "asc" } } },
    });
    if (!batch) throw new NotFoundException("Import batch not found.");
    return batch;
  }

  async commit(user: AuthenticatedUser, batchId: string) {
    const owned = await this.prisma.importBatch.findFirst({ where: { id: batchId, userId: user.id }, select: { id: true } });
    if (!owned) throw new NotFoundException("Import batch not found.");
    return this.prisma.$transaction(async tx => {
      // Serialize imports for one account so concurrent commits cannot create the same
      // canonical WordProfile twice. The unique key remains the final integrity guard.
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id}::uuid FOR UPDATE`;
      const batch = await tx.importBatch.findFirst({
        where: { id: batchId, userId: user.id },
        include: { rows: { orderBy: { rowNumber: "asc" } } },
      });
      if (!batch) throw new NotFoundException("Import batch not found.");
      if (batch.status === "COMMITTED") return batch;
      const workspace = await tx.workspace.findFirst({ where: { id: batch.workspaceId, userId: user.id }, select: { id: true } });
      if (!workspace) throw new NotFoundException("The selected Workspace no longer exists.");

      let createdProfiles = 0, reusedProfiles = 0, createdSenses = 0, reusedSenses = 0;
      for (const row of batch.rows) {
        if (row.status === "INVALID") continue;
        const input = row.normalizedInput as unknown as NormalizedImportRow;
        let profile = await tx.wordProfile.findUnique({
          where: { userId_headword_lexicalType: { userId: user.id, headword: input.headword, lexicalType: input.lexicalType } },
        });
        const profileWasMissing = !profile;
        if (!profile) {
          profile = await tx.wordProfile.create({ data: {
            userId: user.id, headword: input.headword, lexicalType: input.lexicalType,
            pronunciation: input.pronunciation, cefrBand: input.cefrBand,
          } });
          createdProfiles++;
          await writeChangeHistory(tx, { userId: user.id, entityType: "WORD_PROFILE", entityId: profile.id, action: "CREATED", afterData: profile, reason: `TSV import batch ${batch.id}` });
        } else {
          reusedProfiles++;
        }

        // New WordProfiles are auto-added to Default Workspace by the 2.0-C trigger.
        // Add the selected Workspace only when absent; never rewrite CUSTOM membership.
        const membership = await tx.workspaceWordProfile.findUnique({
          where: { workspaceId_wordProfileId: { workspaceId: batch.workspaceId, wordProfileId: profile.id } },
        });
        if (!membership) {
          await tx.workspaceWordProfile.create({ data: {
            workspaceId: batch.workspaceId, userId: user.id, wordProfileId: profile.id, inclusionMode: "ALL",
          } });
        }

        let sense = await tx.senseNode.findFirst({
          where: { wordProfileId: profile.id, partOfSpeech: input.partOfSpeech, vietnameseMeaning: input.vietnameseMeaning },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });
        const senseWasReused = Boolean(sense);
        if (!sense) {
          sense = await tx.senseNode.create({ data: {
            wordProfileId: profile.id, partOfSpeech: input.partOfSpeech, vietnameseMeaning: input.vietnameseMeaning,
            definition: input.definition, context: input.context, register: input.register,
            connotation: input.connotation, intensity: input.intensity,
          } });
          createdSenses++;
          await writeChangeHistory(tx, { userId: user.id, entityType: "SENSE_NODE", entityId: sense.id, action: "CREATED", afterData: sense, reason: `TSV import batch ${batch.id}` });
          if (input.example) {
            const example = await tx.senseExample.create({ data: { senseNodeId: sense.id, sentence: input.example, translation: input.translation } });
            await writeChangeHistory(tx, { userId: user.id, entityType: "SENSE_EXAMPLE", entityId: example.id, action: "CREATED", afterData: example, reason: `TSV import batch ${batch.id}` });
          }
        } else {
          reusedSenses++;
        }
        await tx.importBatchRow.update({
          where: { id: row.id },
          data: {
            status: senseWasReused ? "REUSED" : "CREATED",
            wordProfileId: profile.id, senseNodeId: sense.id,
            outcome: {
              profileAction: profileWasMissing ? "CREATED" : "REUSED",
              senseAction: senseWasReused ? "REUSED" : "CREATED",
              workspaceMembership: membership ? membership.inclusionMode : "ALL",
            } as Prisma.InputJsonValue,
          },
        });
      }
      return tx.importBatch.update({
        where: { id: batch.id },
        data: { status: "COMMITTED", committedAt: new Date(), createdProfiles, reusedProfiles, createdSenses, reusedSenses },
        include: { rows: { orderBy: { rowNumber: "asc" } } },
      });
    }, { maxWait: 10_000, timeout: 60_000 });
  }
}
