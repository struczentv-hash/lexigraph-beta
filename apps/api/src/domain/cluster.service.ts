import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { writeChangeHistory } from "./change-history.writer.js";

function prismaCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
function mapWriteError(error: unknown): never {
  if (prismaCode(error, "P2002")) throw new ConflictException("A Cluster or membership with these values already exists.");
  if (prismaCode(error, "P2003") || prismaCode(error, "P2025")) throw new NotFoundException("A Cluster or SenseNode endpoint no longer exists.");
  if (prismaCode(error, "P2004")) throw new BadRequestException("The operation violates a Cluster integrity rule.");
  throw error;
}

@Injectable()
export class ClusterService {
  constructor(private readonly prisma: PrismaService) {}

  private assertOwnerAccess(actor: AuthenticatedUser, ownerId: string): void {
    if (actor.role !== "ADMIN" && actor.id !== ownerId) {
      throw new ForbiddenException("You do not have access to this user's data.");
    }
  }

  private async getCluster(actor: AuthenticatedUser, id: string) {
    const cluster = await this.prisma.cluster.findUnique({ where: { id } });
    if (!cluster) throw new NotFoundException("Cluster not found.");
    this.assertOwnerAccess(actor, cluster.userId);
    return cluster;
  }

  private async getSenseOwner(senseNodeId: string): Promise<string> {
    const sense = await this.prisma.senseNode.findUnique({
      where: { id: senseNodeId },
      include: { wordProfile: { select: { userId: true } } },
    });
    if (!sense) throw new NotFoundException("SenseNode not found.");
    return sense.wordProfile.userId;
  }

  private async assertParentAllowed(parentClusterId: string | null | undefined, ownerId: string, childId?: string): Promise<void> {
    if (!parentClusterId) return;
    const parent = await this.prisma.cluster.findUnique({ where: { id: parentClusterId } });
    if (!parent) throw new NotFoundException("Parent Cluster not found.");
    if (parent.userId !== ownerId) throw new BadRequestException("Parent and child Clusters must belong to the same User.");
    if (childId && parentClusterId === childId) throw new BadRequestException("A Cluster cannot be its own parent.");

    const visited = new Set<string>();
    let cursor: { id: string; parentClusterId: string | null } | null = parent;
    while (cursor) {
      if (cursor.id === childId) throw new BadRequestException("Reparenting would create a Cluster hierarchy cycle.");
      if (visited.has(cursor.id)) throw new BadRequestException("The existing Cluster hierarchy contains a cycle.");
      visited.add(cursor.id);
      if (!cursor.parentClusterId) break;
      cursor = await this.prisma.cluster.findUnique({
        where: { id: cursor.parentClusterId },
        select: { id: true, parentClusterId: true },
      });
    }
  }

  private async assertSenseNodesOwned(senseNodeIds: string[], ownerId: string): Promise<void> {
    const uniqueIds = [...new Set(senseNodeIds)];
    if (uniqueIds.length !== senseNodeIds.length) throw new BadRequestException("senseNodeIds must not contain duplicates.");
    const senses = await this.prisma.senseNode.findMany({
      where: { id: { in: uniqueIds } },
      include: { wordProfile: { select: { userId: true } } },
    });
    if (senses.length !== uniqueIds.length) throw new NotFoundException("One or more SenseNodes were not found.");
    if (senses.some((sense) => sense.wordProfile.userId !== ownerId)) {
      throw new BadRequestException("Every SenseNode must belong to the Cluster's User.");
    }
  }

  async createCluster(input: {
    userId: string; name: string; description?: string | null;
    parentClusterId?: string | null; senseNodeIds: string[];
  }) {
    if (input.senseNodeIds.length < 4) {
      throw new BadRequestException("A new Cluster must start with at least four SenseNodes.");
    }
    await this.assertParentAllowed(input.parentClusterId, input.userId);
    await this.assertSenseNodesOwned(input.senseNodeIds, input.userId);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const cluster = await tx.cluster.create({
          data: {
            userId: input.userId, name: input.name,
            description: input.description ?? null,
            parentClusterId: input.parentClusterId ?? null,
          },
        });
        await tx.clusterMembership.createMany({
          data: input.senseNodeIds.map((senseNodeId) => ({ clusterId: cluster.id, senseNodeId })),
        });
        const memberships = await tx.clusterMembership.findMany({ where: { clusterId: cluster.id } });
        await writeChangeHistory(tx, { userId: input.userId, entityType: "CLUSTER", entityId: cluster.id, action: "CREATED", afterData: cluster, reason: "Manual Cluster creation" });
        for (const membership of memberships) {
          await writeChangeHistory(tx, { userId: input.userId, entityType: "CLUSTER_MEMBERSHIP", entityId: membership.id, action: "CREATED", afterData: membership, reason: "Initial Cluster membership" });
        }
        return tx.cluster.findUnique({
          where: { id: cluster.id },
          include: {
            parent: true,
            memberships: { include: { senseNode: true }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
          },
        });
      });
    } catch (error) { mapWriteError(error); }
  }

  async listClusters(actor: AuthenticatedUser, requestedOwnerId?: string, parentClusterId?: string) {
    if (requestedOwnerId && actor.role !== "ADMIN" && requestedOwnerId !== actor.id) {
      throw new ForbiddenException("You cannot list another user's Clusters.");
    }
    const ownerId = actor.role === "ADMIN" ? requestedOwnerId : actor.id;
    return this.prisma.cluster.findMany({
      where: {
        ...(ownerId ? { userId: ownerId } : {}),
        ...(parentClusterId ? { parentClusterId } : {}),
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      include: {
        parent: true,
        _count: { select: { children: true, memberships: true } },
      },
    });
  }

  async getClusterById(actor: AuthenticatedUser, id: string) {
    const cluster = await this.getCluster(actor, id);
    return this.prisma.cluster.findUnique({
      where: { id: cluster.id },
      include: {
        parent: true,
        children: { orderBy: [{ name: "asc" }, { id: "asc" }] },
        memberships: {
          include: { senseNode: { include: { wordProfile: true, examples: true } } },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        },
      },
    });
  }

  async updateCluster(actor: AuthenticatedUser, id: string, data: {
    name?: string; description?: string | null; parentClusterId?: string | null;
  }) {
    const cluster = await this.getCluster(actor, id);
    if (data.parentClusterId !== undefined) {
      await this.assertParentAllowed(data.parentClusterId, cluster.userId, cluster.id);
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await tx.cluster.findUnique({ where: { id: cluster.id } });
        if (!before) throw new NotFoundException("Cluster not found.");
        const after = await tx.cluster.update({
          where: { id: cluster.id }, data,
          include: { parent: true, _count: { select: { children: true, memberships: true } } },
        });
        await writeChangeHistory(tx, { userId: cluster.userId, entityType: "CLUSTER", entityId: cluster.id, action: "UPDATED", beforeData: before, afterData: after, reason: "Manual Cluster edit" });
        return after;
      });
    } catch (error) { mapWriteError(error); }
  }

  async deleteCluster(actor: AuthenticatedUser, id: string) {
    const cluster = await this.getCluster(actor, id);
    try {
      await this.prisma.$transaction(async (tx) => {
        const before = await tx.cluster.findUnique({
          where: { id: cluster.id },
          include: { memberships: true, children: true },
        });
        if (!before) throw new NotFoundException("Cluster not found.");
        await tx.cluster.delete({ where: { id: cluster.id } });
        await writeChangeHistory(tx, { userId: cluster.userId, entityType: "CLUSTER", entityId: cluster.id, action: "DELETED", beforeData: before, reason: "Manual Cluster deletion; dependent records follow existing cascade rules" });
      });
      return { success: true };
    } catch (error) { mapWriteError(error); }
  }

  async listMemberships(actor: AuthenticatedUser, clusterId: string) {
    const cluster = await this.getCluster(actor, clusterId);
    return this.prisma.clusterMembership.findMany({
      where: { clusterId: cluster.id },
      include: { senseNode: { include: { wordProfile: true, examples: true } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  }

  async addMembership(actor: AuthenticatedUser, clusterId: string, senseNodeId: string) {
    const cluster = await this.getCluster(actor, clusterId);
    const senseOwnerId = await this.getSenseOwner(senseNodeId);
    if (senseOwnerId !== cluster.userId) {
      throw new BadRequestException("The SenseNode and Cluster must belong to the same User.");
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.clusterMembership.create({
          data: { clusterId: cluster.id, senseNodeId },
          include: { senseNode: { include: { wordProfile: true, examples: true } } },
        });
        await writeChangeHistory(tx, { userId: cluster.userId, entityType: "CLUSTER_MEMBERSHIP", entityId: created.id, action: "CREATED", afterData: created, reason: "Manual Cluster membership added" });
        return created;
      });
    } catch (error) { mapWriteError(error); }
  }

  async removeMembership(actor: AuthenticatedUser, membershipId: string) {
    const membership = await this.prisma.clusterMembership.findUnique({
      where: { id: membershipId },
      include: { cluster: true },
    });
    if (!membership) throw new NotFoundException("ClusterMembership not found.");
    this.assertOwnerAccess(actor, membership.cluster.userId);
    try {
      await this.prisma.$transaction(async (tx) => {
        const before = await tx.clusterMembership.findUnique({ where: { id: membership.id } });
        if (!before) throw new NotFoundException("ClusterMembership not found.");
        await tx.clusterMembership.delete({ where: { id: membership.id } });
        await writeChangeHistory(tx, { userId: membership.cluster.userId, entityType: "CLUSTER_MEMBERSHIP", entityId: membership.id, action: "DELETED", beforeData: before, reason: "Manual Cluster membership removed" });
      });
      return { success: true };
    } catch (error) { mapWriteError(error); }
  }
}
