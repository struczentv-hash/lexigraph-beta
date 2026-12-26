import { BadRequestException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { SpatialLayoutService } from "./spatial-layout.service.js";

const actor = { id: "11111111-1111-4111-8111-111111111111", username: "learner", role: "USER" as const, sessionId: "session-1" };
const workspaceId = "22222222-2222-4222-8222-222222222222";
const senseId = "33333333-3333-4333-8333-333333333333";
const clusterId = "44444444-4444-4444-8444-444444444444";
const profileId = "55555555-5555-4555-8555-555555555555";

function harness() {
  const tx = { $executeRaw: vi.fn().mockResolvedValue(1) };
  const prisma = {
    workspace: { findFirst: vi.fn().mockResolvedValue({ id: workspaceId }) },
    workspaceWordProfile: { findMany: vi.fn().mockResolvedValue([{
      inclusionMode: "CUSTOM", selectedSenses: [{ senseNodeId: senseId }], wordProfile: { senses: [{ id: senseId }, { id: "excluded-sense" }] },
    }]) },
    cluster: {
      findMany: vi.fn().mockResolvedValue([{ id: clusterId }]),
    },
    workspaceNodePosition: { findMany: vi.fn().mockResolvedValue([]) },
    workspaceClusterPosition: { findMany: vi.fn().mockResolvedValue([]) },
    senseNode: { findMany: vi.fn().mockResolvedValue([{ id: senseId, wordProfileId: profileId }]) },
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
  } as unknown as PrismaService;
  return { service: new SpatialLayoutService(prisma), prisma, tx };
}

describe("SpatialLayoutService", () => {
  it("loads only the active Workspace's included Node and visible Cluster positions", async () => {
    const { service, prisma } = harness();
    await service.get(actor, workspaceId);
    expect(prisma.workspaceNodePosition.findMany).toHaveBeenCalledWith({
      where: { workspaceId, userId: actor.id, senseNodeId: { in: [senseId] } },
    });
    expect(prisma.workspaceClusterPosition.findMany).toHaveBeenCalledWith({
      where: { workspaceId, userId: actor.id, clusterId: { in: [clusterId] } },
    });
  });

  it("hides a Workspace owned by another User", async () => {
    const { service, prisma } = harness();
    (prisma.workspace.findFirst as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.get(actor, workspaceId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects a canonical SenseNode excluded from the Workspace projection", async () => {
    const { service } = harness();
    await expect(service.save(actor, workspaceId, {
      nodes: [{ id: "66666666-6666-4666-8666-666666666666", x: 12, y: 24, isAnchor: true, revision: 1 }],
      clusters: [],
    })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("persists layout metadata transactionally without invoking semantic mutation delegates", async () => {
    const { service, prisma, tx } = harness();
    await service.save(actor, workspaceId, {
      nodes: [{ id: senseId, x: 120, y: 240, isAnchor: true, revision: 1 }],
      clusters: [{ id: clusterId, x: 300, y: 400, isAnchor: true, revision: 2 }],
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.$executeRaw).toHaveBeenCalledTimes(2);
    expect(String(tx.$executeRaw.mock.calls[0][0])).toContain('WorkspaceNodePosition');
    expect(String(tx.$executeRaw.mock.calls[1][0])).toContain('WorkspaceClusterPosition');
    expect(prisma).not.toHaveProperty("meaningBond.update");
    expect(prisma).not.toHaveProperty("clusterMembership.update");
  });
});
