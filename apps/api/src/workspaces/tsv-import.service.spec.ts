import { BadRequestException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import { TsvImportService } from "./tsv-import.service.js";

const actor = { id: "user-1", username: "learner", role: "USER" as const, sessionId: "session-1" };

function harness() {
  const tx = {
    $queryRaw: vi.fn(),
    importBatch: { findFirst: vi.fn(), update: vi.fn() },
    workspace: { findFirst: vi.fn() },
    wordProfile: { findUnique: vi.fn(), create: vi.fn() },
    workspaceWordProfile: { findUnique: vi.fn(), create: vi.fn() },
    senseNode: { findFirst: vi.fn(), create: vi.fn() },
    senseExample: { create: vi.fn() },
    importBatchRow: { update: vi.fn() },
    changeHistory: { create: vi.fn() },
  };
  const prisma = {
    workspace: { findFirst: vi.fn() },
    importBatch: { findUnique: vi.fn(), findFirst: vi.fn() },
    wordProfile: { findMany: vi.fn() },
    senseNode: { findMany: vi.fn() },
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
  } as unknown as PrismaService;
  return { service: new TsvImportService(prisma), prisma, tx };
}

describe("TsvImportService", () => {
  it("does not allow preview against a Workspace owned by another account", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.preview(actor, "foreign-workspace", {
      tsv: "word\tpos\tvietnameseMeaning\nbank\tNOUN\tngân hàng",
      mapping: { word: "word", pos: "pos", vietnameseMeaning: "vietnameseMeaning" },
      idempotencyKey: "preview-1",
    })).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.importBatch.findUnique).not.toHaveBeenCalled();
  });

  it("returns a client validation error for missing required mapping", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1" });
    await expect(service.preview(actor, "workspace-1", {
      tsv: "word\tpos\tmeaning\nbank\tNOUN\tngân hàng",
      mapping: { word: "word", pos: "pos" },
      idempotencyKey: "preview-2",
    })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("creates canonical records only during explicit commit and records provenance", async () => {
    const { service, prisma, tx } = harness();
    const profile = {
      id: "profile-1", userId: actor.id, headword: "bank", lexicalType: "WORD",
      pronunciation: null, cefrBand: null, createdAt: new Date(), updatedAt: new Date(),
    };
    const sense = {
      id: "sense-1", wordProfileId: profile.id, partOfSpeech: "NOUN",
      vietnameseMeaning: "ngân hàng", definition: null, context: null,
      register: null, connotation: null, intensity: null, createdAt: new Date(), updatedAt: new Date(),
    };
    (prisma.importBatch.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "batch-1" });
    tx.importBatch.findFirst.mockResolvedValue({
      id: "batch-1", userId: actor.id, workspaceId: "workspace-1", status: "PREVIEWED",
      rows: [{
        id: "row-1", rowNumber: 2, status: "READY",
        normalizedInput: {
          headword: "bank", lexicalType: "WORD", pronunciation: null, cefrBand: null,
          partOfSpeech: "NOUN", vietnameseMeaning: "ngân hàng", definition: null,
          example: null, translation: null, context: null, register: null, connotation: null, intensity: null,
        },
      }],
    });
    tx.workspace.findFirst.mockResolvedValue({ id: "workspace-1" });
    tx.wordProfile.findUnique.mockResolvedValue(null);
    tx.wordProfile.create.mockResolvedValue(profile);
    tx.workspaceWordProfile.findUnique.mockResolvedValue(null);
    tx.workspaceWordProfile.create.mockResolvedValue({ inclusionMode: "ALL" });
    tx.senseNode.findFirst.mockResolvedValue(null);
    tx.senseNode.create.mockResolvedValue(sense);
    tx.importBatchRow.update.mockResolvedValue({ id: "row-1", status: "CREATED" });
    tx.importBatch.update.mockResolvedValue({ id: "batch-1", status: "COMMITTED" });

    await expect(service.commit(actor, "batch-1")).resolves.toMatchObject({ status: "COMMITTED" });
    expect(tx.wordProfile.create).toHaveBeenCalledOnce();
    expect(tx.workspaceWordProfile.create).toHaveBeenCalledWith({ data: {
      workspaceId: "workspace-1", userId: actor.id, wordProfileId: "profile-1", inclusionMode: "ALL",
    } });
    expect(tx.senseNode.create).toHaveBeenCalledOnce();
    expect(tx.importBatchRow.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "row-1" }, data: expect.objectContaining({ status: "CREATED", wordProfileId: "profile-1", senseNodeId: "sense-1" }),
    }));
    expect(tx.changeHistory.create).toHaveBeenCalledTimes(2);
    expect(tx.importBatch.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "batch-1" }, data: expect.objectContaining({ status: "COMMITTED" }),
    }));
  });

  it("preserves an existing CUSTOM membership when importing a new sense", async () => {
    const { service, prisma, tx } = harness();
    const profile = {
      id: "profile-1", userId: actor.id, headword: "bank", lexicalType: "WORD",
      pronunciation: null, cefrBand: null, createdAt: new Date(), updatedAt: new Date(),
    };
    const sense = {
      id: "sense-2", wordProfileId: profile.id, partOfSpeech: "VERB",
      vietnameseMeaning: "bờ sông", definition: null, context: null,
      register: null, connotation: null, intensity: null, createdAt: new Date(), updatedAt: new Date(),
    };
    (prisma.importBatch.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "batch-2" });
    tx.importBatch.findFirst.mockResolvedValue({
      id: "batch-2", userId: actor.id, workspaceId: "workspace-1", status: "PREVIEWED",
      rows: [{
        id: "row-2", rowNumber: 3, status: "READY",
        normalizedInput: {
          headword: "bank", lexicalType: "WORD", pronunciation: null, cefrBand: null,
          partOfSpeech: "VERB", vietnameseMeaning: "bờ sông", definition: null,
          example: null, translation: null, context: null, register: null, connotation: null, intensity: null,
        },
      }],
    });
    tx.workspace.findFirst.mockResolvedValue({ id: "workspace-1" });
    tx.wordProfile.findUnique.mockResolvedValue(profile);
    tx.workspaceWordProfile.findUnique.mockResolvedValue({ inclusionMode: "CUSTOM" });
    tx.senseNode.findFirst.mockResolvedValue(null);
    tx.senseNode.create.mockResolvedValue(sense);
    tx.importBatchRow.update.mockResolvedValue({ id: "row-2", status: "CREATED" });
    tx.importBatch.update.mockResolvedValue({ id: "batch-2", status: "COMMITTED" });

    await service.commit(actor, "batch-2");
    expect(tx.workspaceWordProfile.create).not.toHaveBeenCalled();
    expect(tx.senseNode.create).toHaveBeenCalledOnce();
    expect(tx.importBatchRow.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ outcome: expect.objectContaining({ workspaceMembership: "CUSTOM" }) }),
    }));
  });

  it("returns a committed batch without running creation again", async () => {
    const { service, prisma, tx } = harness();
    (prisma.importBatch.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "batch-1" });
    tx.importBatch.findFirst.mockResolvedValue({ id: "batch-1", status: "COMMITTED", rows: [] });
    await expect(service.commit(actor, "batch-1")).resolves.toMatchObject({ status: "COMMITTED" });
    expect(tx.wordProfile.create).not.toHaveBeenCalled();
    expect(tx.senseNode.create).not.toHaveBeenCalled();
    expect(tx.importBatch.update).not.toHaveBeenCalled();
  });
});
