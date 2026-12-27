import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import type { AuthenticatedUser } from "../auth/auth.guard.js";

type PositionInput = { id: string; x: number; y: number; isAnchor: boolean; revision: number };
export type SpatialLayoutInput = { nodes: PositionInput[]; clusters: PositionInput[] };

@Injectable()
export class SpatialLayoutService {
  constructor(private readonly prisma: PrismaService) {}

  private async projection(user: AuthenticatedUser, workspaceId: string) {
    const workspace = await this.prisma.workspace.findFirst({ where: { id: workspaceId, userId: user.id }, select: { id: true } });
    if (!workspace) throw new NotFoundException("Workspace not found.");
    const memberships = await this.prisma.workspaceWordProfile.findMany({
      where: { workspaceId, userId: user.id },
      include: { selectedSenses: { select: { senseNodeId: true } }, wordProfile: { select: { senses: { select: { id: true } } } } },
    });
    const visibleSenseIds = new Set(memberships.flatMap(item =>
      item.inclusionMode === "ALL" ? item.wordProfile.senses.map(sense => sense.id) : item.selectedSenses.map(sense => sense.senseNodeId),
    ));
    const visibleClusters = await this.prisma.cluster.findMany({
      where: { userId: user.id, memberships: { some: { senseNodeId: { in: [...visibleSenseIds] } } } },
      select: { id: true },
    });
    return { visibleSenseIds, visibleClusterIds: new Set(visibleClusters.map(cluster => cluster.id)) };
  }

  async get(user: AuthenticatedUser, workspaceId: string) {
    const projection = await this.projection(user, workspaceId);
    const [nodes, clusters] = await Promise.all([
      this.prisma.workspaceNodePosition.findMany({ where: { workspaceId, userId: user.id, senseNodeId: { in: [...projection.visibleSenseIds] } } }),
      this.prisma.workspaceClusterPosition.findMany({ where: { workspaceId, userId: user.id, clusterId: { in: [...projection.visibleClusterIds] } } }),
    ]);
    return { nodes, clusters };
  }

  async save(user: AuthenticatedUser, workspaceId: string, input: SpatialLayoutInput) {
    if (new Set(input.nodes.map(item => item.id)).size !== input.nodes.length) {
      throw new BadRequestException("Node layout entries must have unique IDs.");
    }
    if (new Set(input.clusters.map(item => item.id)).size !== input.clusters.length) {
      throw new BadRequestException("Cluster layout entries must have unique IDs.");
    }
    const projection = await this.projection(user, workspaceId);
    if (input.nodes.some(item => !projection.visibleSenseIds.has(item.id))) {
      throw new BadRequestException("Every Node position must reference a SenseNode included in this Workspace.");
    }
    if (input.clusters.some(item => !projection.visibleClusterIds.has(item.id))) {
      throw new BadRequestException("Every Cluster position must reference a Cluster visible in this Workspace.");
    }
    const nodeProfiles = input.nodes.length ? await this.prisma.senseNode.findMany({
      where: { id: { in: input.nodes.map(item => item.id) }, wordProfile: { userId: user.id } },
      select: { id: true, wordProfileId: true },
    }) : [];
    if (nodeProfiles.length !== input.nodes.length) throw new BadRequestException("A Node does not belong to the authenticated User.");
    const profileBySense = new Map(nodeProfiles.map(item => [item.id, item.wordProfileId]));

    await this.prisma.$transaction(async tx => {
      if (input.nodes.length) {
        const rows = input.nodes.map(item => ({
          id: item.id, wordProfileId: profileBySense.get(item.id)!,
          x: item.x, y: item.y, isAnchor: item.isAnchor, revision: item.revision,
        }));
        await tx.$executeRaw`INSERT INTO "WorkspaceNodePosition"
          ("id", "workspaceId", "userId", "wordProfileId", "senseNodeId", "x", "y", "isAnchor", "revision", "createdAt", "updatedAt")
          SELECT gen_random_uuid(), ${workspaceId}::uuid, ${user.id}::uuid, batch."wordProfileId"::uuid, batch."id"::uuid,
            batch."x", batch."y", batch."isAnchor", batch."revision", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS batch(
            "id" text, "wordProfileId" text, "x" double precision, "y" double precision,
            "isAnchor" boolean, "revision" integer
          )
          ON CONFLICT ("workspaceId", "senseNodeId") DO UPDATE SET
            "x" = EXCLUDED."x", "y" = EXCLUDED."y", "isAnchor" = EXCLUDED."isAnchor",
            "revision" = EXCLUDED."revision", "updatedAt" = CURRENT_TIMESTAMP
          WHERE "WorkspaceNodePosition"."revision" < EXCLUDED."revision"`;
      }
      if (input.clusters.length) {
        const rows = input.clusters.map(item => ({
          id: item.id, x: item.x, y: item.y, isAnchor: item.isAnchor, revision: item.revision,
        }));
        await tx.$executeRaw`INSERT INTO "WorkspaceClusterPosition"
          ("id", "workspaceId", "userId", "clusterId", "x", "y", "isAnchor", "revision", "createdAt", "updatedAt")
          SELECT gen_random_uuid(), ${workspaceId}::uuid, ${user.id}::uuid, batch."id"::uuid,
            batch."x", batch."y", batch."isAnchor", batch."revision", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS batch(
            "id" text, "x" double precision, "y" double precision, "isAnchor" boolean, "revision" integer
          )
          ON CONFLICT ("workspaceId", "clusterId") DO UPDATE SET
            "x" = EXCLUDED."x", "y" = EXCLUDED."y", "isAnchor" = EXCLUDED."isAnchor",
            "revision" = EXCLUDED."revision", "updatedAt" = CURRENT_TIMESTAMP
          WHERE "WorkspaceClusterPosition"."revision" < EXCLUDED."revision"`;
      }
    });
    return this.get(user, workspaceId);
  }
}
