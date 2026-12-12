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
      create: vi.fn().mockResolvedValue({ id: "sense-1" }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    senseExample: { create: vi.fn() },
    meaningBond: { create: vi.fn() },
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

import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { AIProposalsService } from "./ai-proposals.service.js";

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
