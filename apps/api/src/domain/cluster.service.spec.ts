import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { ClusterService } from "./cluster.service.js";

const user = { id: "user-a", username: "A", role: "USER" as const, sessionId: "session-a" };
const other = { id: "user-b", username: "B", role: "USER" as const, sessionId: "session-b" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "admin-session" };
const four = ["s1", "s2", "s3", "s4"];
function harness() {
  const prisma = {
    cluster: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    clusterMembership: { createMany: vi.fn(), findMany: vi.fn(), create: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
    senseNode: { findUnique: vi.fn(), findMany: vi.fn() },
    changeHistory: { create: vi.fn() },
    $transaction: vi.fn(async (operation: (tx: unknown) => unknown) => operation(prisma)),
  };
  return { service: new ClusterService(prisma as never), prisma };
}
const ownedSense = (id: string, userId = user.id) => ({ id, wordProfile: { userId } });
const cluster = (id: string, userId = user.id, parentClusterId: string | null = null) => ({ id, userId, parentClusterId });

describe("ClusterService", () => {
  it("requires at least four distinct SenseNodes when creating a Cluster", async () => {
    const { service, prisma } = harness();
    await expect(service.createCluster({ userId: user.id, name: "Small", senseNodeIds: ["s1", "s2", "s3"] })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.createCluster({ userId: user.id, name: "Duplicate", senseNodeIds: ["s1", "s2", "s3", "s1"] })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it("creates the Cluster and its initial memberships atomically after validating ownership", async () => {
    const { service, prisma } = harness();
    prisma.senseNode.findMany.mockResolvedValue(four.map((id) => ownedSense(id)));
    prisma.cluster.create.mockResolvedValue({ id: "c1" });
    prisma.clusterMembership.findMany.mockResolvedValue(four.map((senseNodeId) => ({ id: `m-${senseNodeId}`, clusterId: "c1", senseNodeId })));
    prisma.cluster.findUnique.mockResolvedValue({ id: "c1", memberships: four.map((id) => ({ senseNodeId: id })) });
    await expect(service.createCluster({ userId: user.id, name: "Core", senseNodeIds: four })).resolves.toMatchObject({ id: "c1" });
    expect(prisma.clusterMembership.createMany).toHaveBeenCalledWith({ data: four.map((senseNodeId) => ({ clusterId: "c1", senseNodeId })) });
  });
  it("rejects SenseNodes owned by another User", async () => {
    const { service, prisma } = harness();
    prisma.senseNode.findMany.mockResolvedValue([ownedSense("s1"), ownedSense("s2"), ownedSense("s3"), ownedSense("s4", other.id)]);
    await expect(service.createCluster({ userId: user.id, name: "Mixed", senseNodeIds: four })).rejects.toBeInstanceOf(BadRequestException);
  });
  it("requires parent and child Clusters to share an owner", async () => {
    const { service, prisma } = harness();
    prisma.cluster.findUnique.mockResolvedValue(cluster("parent", other.id));
    await expect(service.createCluster({ userId: user.id, name: "Child", parentClusterId: "parent", senseNodeIds: four })).rejects.toBeInstanceOf(BadRequestException);
  });
  it("rejects self-parenting and ancestor cycles during reparenting", async () => {
    const { service, prisma } = harness();
    prisma.cluster.findUnique.mockResolvedValueOnce(cluster("c1")).mockResolvedValueOnce(cluster("c1"));
    await expect(service.updateCluster(user, "c1", { parentClusterId: "c1" })).rejects.toBeInstanceOf(BadRequestException);
    prisma.cluster.findUnique.mockResolvedValueOnce(cluster("c1"))
      .mockResolvedValueOnce(cluster("ancestor", user.id, "root"))
      .mockResolvedValueOnce(cluster("root", user.id, "c1"))
      .mockResolvedValueOnce(cluster("c1"));
    await expect(service.updateCluster(user, "c1", { parentClusterId: "ancestor" })).rejects.toBeInstanceOf(BadRequestException);
  });
  it("allows ADMIN access but prevents USER access to another owner's Cluster", async () => {
    const { service, prisma } = harness();
    prisma.cluster.findUnique.mockResolvedValue(cluster("c1", other.id));
    await expect(service.getClusterById(user, "c1")).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.getClusterById(admin, "c1")).resolves.toBeDefined();
  });
  it("maps duplicate membership constraints to HTTP Conflict", async () => {
    const { service, prisma } = harness();
    prisma.cluster.findUnique.mockResolvedValue(cluster("c1"));
    prisma.senseNode.findUnique.mockResolvedValue(ownedSense("s1"));
    prisma.clusterMembership.create.mockRejectedValue({ code: "P2002" });
    await expect(service.addMembership(user, "c1", "s1")).rejects.toBeInstanceOf(ConflictException);
  });
});
