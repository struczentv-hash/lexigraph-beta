import { ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { WorkspacesService } from "./workspaces.service.js";

const actor = { id: "user-1", username: "learner", role: "USER" as const, sessionId: "session-1" };

function harness() {
  const tx = {
    $queryRaw: vi.fn(),
    workspaceWordProfile: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    backgroundPreference: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
    workspace: { delete: vi.fn() },
    workspaceGraphCamera: { findUnique: vi.fn() },
    senseNode: { findMany: vi.fn() },
    workspaceSenseNode: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prisma = {
    workspaceGraphCamera: { findUnique: vi.fn() },
    $queryRaw: vi.fn(),
    workspace: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    user: { findUnique: vi.fn() },
    wordProfile: { findFirst: vi.fn() },
    workspaceWordProfile: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    meaningBond: { findMany: vi.fn() },
    wordformBond: { findMany: vi.fn() },
    cluster: { findMany: vi.fn() },
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
  } as unknown as PrismaService;
  return { service: new WorkspacesService(prisma), prisma, tx };
}

describe("WorkspacesService", () => {
  it("returns a non-persisted default camera for a Workspace without a saved camera", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    (prisma.workspaceGraphCamera.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.getCamera(actor, "workspace-1")).resolves.toEqual({
      workspaceId: "workspace-1", userId: actor.id, x: 0, y: 0, scale: 1, revision: 0,
    });
  });

  it("rejects camera access to a Workspace owned by another account", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.getCamera(actor, "foreign-workspace")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.workspaceGraphCamera.findUnique).not.toHaveBeenCalled();
  });

  it("persists camera changes with compare-and-swap revision", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    (prisma.$queryRaw as ReturnType<typeof vi.fn>).mockResolvedValue([{
      workspaceId: "workspace-1", userId: actor.id, x: 120, y: -40, scale: 1.5, revision: 2,
    }]);
    await expect(service.saveCamera(actor, "workspace-1", {
      x: 120, y: -40, scale: 1.5, expectedRevision: 1,
    })).resolves.toMatchObject({ x: 120, y: -40, scale: 1.5, revision: 2 });
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
  });

  it("returns the authoritative camera on a stale revision", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    (prisma.$queryRaw as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    (prisma.workspaceGraphCamera.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      workspaceId: "workspace-1", userId: actor.id, x: 7, y: 9, scale: 1.2, revision: 4,
    });
    await expect(service.saveCamera(actor, "workspace-1", {
      x: 1, y: 2, scale: 1, expectedRevision: 2,
    })).rejects.toMatchObject({ response: { current: { revision: 4, x: 7, y: 9 } } });
  });

  it("never allows deletion of the account Default Workspace", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({ defaultWorkspaceId: "workspace-1" });
    await expect(service.remove(actor, "workspace-1")).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.workspace.delete).not.toHaveBeenCalled();
  });

  it("removes a Workspace-specific Graph background override atomically with Workspace deletion", async () => {
    const { service, prisma, tx } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-2", userId: actor.id });
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({ defaultWorkspaceId: "workspace-default" });
    await expect(service.remove(actor, "workspace-2")).resolves.toEqual({ success: true });
    expect(tx.backgroundPreference.deleteMany).toHaveBeenCalledWith({
      where: { userId: actor.id, scope: "WORKSPACE", scopeKey: "GRAPH_CANVAS:workspace-2" },
    });
    expect(tx.workspace.delete).toHaveBeenCalledWith({ where: { id: "workspace-2" } });
  });

  it("hides Workspaces owned by another account", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.rename(actor, "foreign-workspace", "Renamed")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.workspace.update).not.toHaveBeenCalled();
  });

  it("rejects adding another user's canonical WordProfile", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    (prisma.wordProfile.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.addWordProfile(actor, "workspace-1", "foreign-profile")).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.workspaceWordProfile.create).not.toHaveBeenCalled();
  });

  it("serializes ALL-to-CUSTOM and stores only selected senses", async () => {
    const { service, prisma, tx } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    tx.workspaceWordProfile.findFirst.mockResolvedValue({ id: "membership-1", inclusionMode: "ALL" });
    tx.senseNode.findMany.mockResolvedValue([{ id: "sense-1" }, { id: "sense-2" }]);
    await expect(service.setCustomSenses(actor, "workspace-1", "profile-1", ["sense-1", "sense-2"]))
      .resolves.toEqual({ inclusionMode: "CUSTOM", includedSenseIds: ["sense-1", "sense-2"] });
    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    expect(tx.workspaceWordProfile.update).toHaveBeenCalledWith({
      where: { id: "membership-1" }, data: { inclusionMode: "CUSTOM" },
    });
    expect(tx.workspaceSenseNode.createMany).toHaveBeenCalledWith({
      data: [
        { workspaceId: "workspace-1", userId: actor.id, wordProfileId: "profile-1", senseNodeId: "sense-1" },
        { workspaceId: "workspace-1", userId: actor.id, wordProfileId: "profile-1", senseNodeId: "sense-2" },
      ],
    });
  });

  it("rejects selected senses that do not belong to the requested WordProfile", async () => {
    const { service, prisma, tx } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    tx.workspaceWordProfile.findFirst.mockResolvedValue({ id: "membership-1" });
    tx.senseNode.findMany.mockResolvedValue([]);
    await expect(service.setCustomSenses(actor, "workspace-1", "profile-1", ["foreign-sense"]))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(tx.workspaceSenseNode.createMany).not.toHaveBeenCalled();
  });

  it("returns only included senses and filters Bonds to included endpoints", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    (prisma.workspaceWordProfile.findMany as ReturnType<typeof vi.fn>).mockResolvedValue([{
      id: "membership-1", inclusionMode: "CUSTOM", selectedSenses: [{ senseNodeId: "sense-included" }],
      wordProfile: {
        id: "profile-1", headword: "bank", lexicalType: "WORD",
        senses: [{ id: "sense-included", partOfSpeech: "NOUN" }, { id: "sense-excluded", partOfSpeech: "VERB" }],
      },
    }]);
    (prisma.meaningBond.findMany as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    (prisma.wordformBond.findMany as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    (prisma.cluster.findMany as ReturnType<typeof vi.fn>).mockResolvedValue([]);

    const graph = await service.graph(actor, "workspace-1");
    expect(graph.wordProfiles[0].senses.map(sense => sense.id)).toEqual(["sense-included"]);
    expect(graph.wordProfiles[0]).not.toHaveProperty("allSenses");
    expect(prisma.meaningBond.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { senseNodeAId: { in: ["sense-included"] }, senseNodeBId: { in: ["sense-included"] } },
    }));
    expect(prisma.cluster.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: actor.id, memberships: { some: { senseNodeId: { in: ["sense-included"] } } } },
    }));
  });

  it("removes explicit selections before restoring ALL mode", async () => {
    const { service, prisma, tx } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "workspace-1", userId: actor.id });
    tx.workspaceWordProfile.findFirst.mockResolvedValue({ id: "membership-1" });
    await expect(service.setAllSenses(actor, "workspace-1", "profile-1")).resolves.toEqual({ inclusionMode: "ALL" });
    expect(tx.workspaceSenseNode.deleteMany).toHaveBeenCalledOnce();
    expect(tx.workspaceWordProfile.update).toHaveBeenCalledWith({
      where: { id: "membership-1" }, data: { inclusionMode: "ALL" },
    });
  });
});
