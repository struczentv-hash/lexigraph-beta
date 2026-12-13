import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { BondService } from "./bond.service.js";

const user = { id: "user-a", username: "A", role: "USER" as const, sessionId: "session-a" };
const other = { id: "user-b", username: "B", role: "USER" as const, sessionId: "session-b" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "admin-session" };

function harness() {
  const prisma = {
    wordProfile: { findUnique: vi.fn() },
    senseNode: { findUnique: vi.fn() },
    wordformBond: { create: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    meaningBond: { create: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    changeHistory: { create: vi.fn() },
    $transaction: vi.fn(async (operation: (tx: unknown) => unknown) => operation(prisma)),
  };
  return { service: new BondService(prisma as never), prisma };
}
const profile = (id: string, userId = user.id, lexicalType = "WORD") => ({ id, userId, lexicalType });
const sense = (id: string, userId = user.id) => ({ id, wordProfile: { userId } });
const wordformInput = { wordProfileAId: "a", wordProfileBId: "b", level: 3, evidence: "verified root" };

describe("BondService — WordformBond", () => {
  it("creates a WordformBond only between same-owner WORD profiles with valid evidence and level", async () => {
    const { service, prisma } = harness();
    prisma.wordProfile.findUnique.mockResolvedValueOnce(profile("a")).mockResolvedValueOnce(profile("b"));
    prisma.wordformBond.create.mockResolvedValue({ id: "wf1" });
    await expect(service.createWordformBond(user, wordformInput)).resolves.toEqual({ id: "wf1" });
    expect(prisma.wordformBond.create).toHaveBeenCalledWith(expect.objectContaining({ data: wordformInput }));
  });

  it("rejects self-links, phrases, cross-user endpoints, invalid levels, and empty evidence", async () => {
    const { service, prisma } = harness();
    await expect(service.createWordformBond(user, { ...wordformInput, wordProfileBId: "a" })).rejects.toBeInstanceOf(BadRequestException);

    prisma.wordProfile.findUnique.mockResolvedValueOnce(profile("a")).mockResolvedValueOnce(profile("b", user.id, "PHRASE"));
    await expect(service.createWordformBond(user, wordformInput)).rejects.toBeInstanceOf(BadRequestException);

    prisma.wordProfile.findUnique.mockResolvedValueOnce(profile("a")).mockResolvedValueOnce(profile("b", other.id));
    await expect(service.createWordformBond(user, wordformInput)).rejects.toBeInstanceOf(ForbiddenException);

    prisma.wordProfile.findUnique.mockResolvedValueOnce(profile("a")).mockResolvedValueOnce(profile("b"));
    await expect(service.createWordformBond(user, { ...wordformInput, level: 0 })).rejects.toBeInstanceOf(BadRequestException);

    prisma.wordProfile.findUnique.mockResolvedValueOnce(profile("a")).mockResolvedValueOnce(profile("b"));
    await expect(service.createWordformBond(user, { ...wordformInput, evidence: "  " })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("maps unordered-pair uniqueness conflicts to HTTP 409", async () => {
    const { service, prisma } = harness();
    prisma.wordProfile.findUnique.mockResolvedValueOnce(profile("a")).mockResolvedValueOnce(profile("b"));
    prisma.wordformBond.create.mockRejectedValue({ code: "P2002" });
    await expect(service.createWordformBond(user, wordformInput)).rejects.toBeInstanceOf(ConflictException);
  });

  it("scopes USER lists to the current owner and filters either endpoint", async () => {
    const { service, prisma } = harness();
    prisma.wordProfile.findUnique.mockResolvedValue(profile("a"));
    prisma.wordformBond.findMany.mockResolvedValue([]);
    await service.listWordformBonds(user, undefined, "a");
    expect(prisma.wordformBond.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { AND: [
        { OR: [{ wordProfileA: { is: { userId: user.id } } }, { wordProfileB: { is: { userId: user.id } } }] },
        { OR: [{ wordProfileAId: "a" }, { wordProfileBId: "a" }] },
      ] },
    }));
  });

  it("allows ADMIN to read a bond while checking both endpoints", async () => {
    const { service, prisma } = harness();
    prisma.wordformBond.findUnique.mockResolvedValue({ id: "wf1", wordProfileA: profile("a"), wordProfileB: profile("b") });
    await expect(service.getWordformBondById(admin, "wf1")).resolves.toMatchObject({ id: "wf1" });
  });
});

describe("BondService — MeaningBond", () => {
  it("creates Similarity with strength 0–100 and no antonymMode", async () => {
    const { service, prisma } = harness();
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("b"));
    prisma.meaningBond.create.mockResolvedValue({ id: "mb1" });
    await expect(service.createMeaningBond(user, {
      senseNodeAId: "a", senseNodeBId: "b", type: "SIMILARITY", strength: 72,
      antonymMode: null, directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_LESS_THAN_B" }],
    })).resolves.toEqual({ id: "mb1" });
    expect(prisma.meaningBond.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ type: "SIMILARITY", strength: 72, antonymMode: null }),
    }));
  });

  it("requires Antonym Strength zero and accepts each approved internal subtype", async () => {
    const { service, prisma } = harness();
    for (const antonymMode of ["GRADABLE", "COMPLEMENTARY", "CONVERSE"] as const) {
      prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("b"));
      prisma.meaningBond.create.mockResolvedValueOnce({ id: antonymMode });
      await expect(service.createMeaningBond(user, {
        senseNodeAId: "a", senseNodeBId: "b", type: "ANTONYM", strength: 0,
        antonymMode, directionalAttributes: null,
      })).resolves.toEqual({ id: antonymMode });
      expect(prisma.meaningBond.create).toHaveBeenLastCalledWith(expect.objectContaining({
        data: expect.objectContaining({ type: "ANTONYM", strength: 0, antonymMode }),
      }));
    }
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("b"));
    await expect(service.createMeaningBond(user, {
      senseNodeAId: "a", senseNodeBId: "b", type: "ANTONYM", strength: 5,
      antonymMode: "GRADABLE", directionalAttributes: null,
    })).rejects.toBeInstanceOf(BadRequestException);
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("b"));
    await expect(service.createMeaningBond(user, {
      senseNodeAId: "a", senseNodeBId: "b", type: "ANTONYM", strength: 0,
      antonymMode: "UNKNOWN" as never, directionalAttributes: null,
    })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("rejects self-links and cross-user SenseNodes", async () => {
    const { service, prisma } = harness();
    await expect(service.createMeaningBond(user, {
      senseNodeAId: "a", senseNodeBId: "a", type: "SIMILARITY", strength: 50,
      antonymMode: null, directionalAttributes: null,
    })).rejects.toBeInstanceOf(BadRequestException);
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("b", other.id));
    await expect(service.createMeaningBond(user, {
      senseNodeAId: "a", senseNodeBId: "b", type: "SIMILARITY", strength: 50,
      antonymMode: null, directionalAttributes: null,
    })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("prevents partial updates that would violate Antonym invariants", async () => {
    const { service, prisma } = harness();
    prisma.meaningBond.findUnique.mockResolvedValue({
      id: "mb1", type: "SIMILARITY", strength: 80, antonymMode: null,
      senseNodeA: sense("a"), senseNodeB: sense("b"),
    });
    await expect(service.updateMeaningBond(user, "mb1", { type: "ANTONYM" })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("requires a complete valid state when converting between Similarity and Antonym", async () => {
    const { service, prisma } = harness();
    prisma.meaningBond.findUnique.mockResolvedValue({
      id: "mb1", type: "SIMILARITY", strength: 80, antonymMode: null,
      senseNodeA: sense("a"), senseNodeB: sense("b"),
    });
    await expect(service.updateMeaningBond(user, "mb1", { type: "ANTONYM" })).rejects.toBeInstanceOf(BadRequestException);
    prisma.meaningBond.findUnique.mockResolvedValue({
      id: "ant1", type: "ANTONYM", strength: 0, antonymMode: "GRADABLE",
      senseNodeA: sense("a"), senseNodeB: sense("b"),
    });
    await expect(service.updateMeaningBond(user, "ant1", { antonymMode: null })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("reverses endpoints only after checking both replacement senses belong to the same owner", async () => {
    const { service, prisma } = harness();
    prisma.meaningBond.findUnique.mockResolvedValue({
      id: "mb1", type: "SIMILARITY", strength: 80, antonymMode: null,
      senseNodeA: sense("a"), senseNodeB: sense("b"),
    });
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("b")).mockResolvedValueOnce(sense("a"));
    prisma.meaningBond.update.mockResolvedValue({ id: "mb1", senseNodeAId: "b", senseNodeBId: "a" });
    await expect(service.updateMeaningBond(user, "mb1", {
      senseNodeAId: "b", senseNodeBId: "a",
      directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_GREATER_THAN_B" }],
    })).resolves.toMatchObject({ senseNodeAId: "b", senseNodeBId: "a" });
    expect(prisma.meaningBond.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ senseNodeAId: "b", senseNodeBId: "a" }),
    }));
  });

  it("rejects endpoint reversal to another user's SenseNode", async () => {
    const { service, prisma } = harness();
    prisma.meaningBond.findUnique.mockResolvedValue({
      id: "mb1", type: "SIMILARITY", strength: 80, antonymMode: null,
      senseNodeA: sense("a"), senseNodeB: sense("b"),
    });
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("foreign", other.id));
    await expect(service.updateMeaningBond(user, "mb1", {
      senseNodeAId: "a", senseNodeBId: "foreign",
    })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("maps reversed-pair conflicts to HTTP 409", async () => {
    const { service, prisma } = harness();
    prisma.senseNode.findUnique.mockResolvedValueOnce(sense("a")).mockResolvedValueOnce(sense("b"));
    prisma.meaningBond.create.mockRejectedValue({ code: "P2002" });
    await expect(service.createMeaningBond(user, {
      senseNodeAId: "a", senseNodeBId: "b", type: "SIMILARITY", strength: 50,
      antonymMode: null, directionalAttributes: null,
    })).rejects.toBeInstanceOf(ConflictException);
  });
});
