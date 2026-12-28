import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import type { AuthenticatedUser } from "../auth/auth.guard.js";

const NAME_MAX = 80;

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  private async owned(user: AuthenticatedUser, workspaceId: string) {
    const workspace = await this.prisma.workspace.findFirst({ where: { id: workspaceId, userId: user.id } });
    if (!workspace) throw new NotFoundException("Workspace not found.");
    return workspace;
  }

  async list(user: AuthenticatedUser) {
    return this.prisma.workspace.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: { _count: { select: { wordProfiles: true } } },
    }).then(async rows => {
      const account = await this.prisma.user.findUnique({ where: { id: user.id }, select: { defaultWorkspaceId: true } });
      return rows.map(row => ({ ...row, isDefault: row.id === account?.defaultWorkspaceId }));
    });
  }

  async create(user: AuthenticatedUser, name: string) {
    const normalized = this.validateName(name);
    return this.prisma.workspace.create({ data: { userId: user.id, name: normalized } });
  }

  async rename(user: AuthenticatedUser, workspaceId: string, name: string) {
    await this.owned(user, workspaceId);
    return this.prisma.workspace.update({ where: { id: workspaceId }, data: { name: this.validateName(name) } });
  }

  async remove(user: AuthenticatedUser, workspaceId: string) {
    const workspace = await this.owned(user, workspaceId);
    const account = await this.prisma.user.findUnique({ where: { id: user.id }, select: { defaultWorkspaceId: true } });
    if (account?.defaultWorkspaceId === workspace.id) {
      throw new ConflictException("The Default Workspace cannot be deleted.");
    }
    await this.prisma.$transaction(async tx => {
      await tx.backgroundPreference.deleteMany({
        where: { userId: user.id, scope: "WORKSPACE", scopeKey: `GRAPH_CANVAS:${workspace.id}` },
      });
      await tx.workspace.delete({ where: { id: workspace.id } });
    });
    return { success: true as const };
  }

  async listWordProfiles(user: AuthenticatedUser, workspaceId: string) {
    await this.owned(user, workspaceId);
    const memberships = await this.prisma.workspaceWordProfile.findMany({
      where: { workspaceId, userId: user.id },
      orderBy: [{ createdAt: "asc" }, { wordProfileId: "asc" }],
      include: { wordProfile: { include: { senses: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } }, }, selectedSenses: true },
    });
    return memberships.map(item => ({
      ...item.wordProfile,
      inclusionMode: item.inclusionMode,
      includedSenseIds: item.inclusionMode === "ALL"
        ? item.wordProfile.senses.map(sense => sense.id)
        : item.selectedSenses.map(sense => sense.senseNodeId),
    })).map(({ senses, ...profile }) => ({
      ...profile,
      allSenses: senses,
      senses: senses.filter(sense => profile.inclusionMode === "ALL" || profile.includedSenseIds.includes(sense.id)),
    }));
  }

  async addWordProfile(user: AuthenticatedUser, workspaceId: string, wordProfileId: string) {
    await this.owned(user, workspaceId);
    const profile = await this.prisma.wordProfile.findFirst({ where: { id: wordProfileId, userId: user.id }, select: { id: true } });
    if (!profile) throw new NotFoundException("WordProfile not found.");
    try {
      return await this.prisma.workspaceWordProfile.create({
        data: { workspaceId, userId: user.id, wordProfileId, inclusionMode: "ALL" },
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        throw new ConflictException("This WordProfile is already included in the Workspace.");
      }
      throw error;
    }
  }

  async removeWordProfile(user: AuthenticatedUser, workspaceId: string, wordProfileId: string) {
    await this.owned(user, workspaceId);
    const result = await this.prisma.workspaceWordProfile.deleteMany({ where: { workspaceId, userId: user.id, wordProfileId } });
    if (result.count !== 1) throw new NotFoundException("Workspace membership not found.");
    return { success: true as const };
  }

  async setCustomSenses(user: AuthenticatedUser, workspaceId: string, wordProfileId: string, senseNodeIds: string[]) {
    await this.owned(user, workspaceId);
    if (new Set(senseNodeIds).size !== senseNodeIds.length || senseNodeIds.length > 500) {
      throw new ConflictException("Sense selection must contain unique IDs and no more than 500 senses.");
    }
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "WordProfile" WHERE "id" = ${wordProfileId}::uuid AND "userId" = ${user.id}::uuid FOR UPDATE`;
      const membership = await tx.workspaceWordProfile.findFirst({ where: { workspaceId, userId: user.id, wordProfileId } });
      if (!membership) throw new NotFoundException("Workspace membership not found.");
      const senses = await tx.senseNode.findMany({ where: { wordProfileId, id: { in: senseNodeIds } }, select: { id: true } });
      if (senses.length !== senseNodeIds.length) throw new ForbiddenException("Every selected SenseNode must belong to this WordProfile.");
      await tx.workspaceWordProfile.update({ where: { id: membership.id }, data: { inclusionMode: "CUSTOM" } });
      await tx.workspaceSenseNode.deleteMany({ where: { workspaceId, userId: user.id, wordProfileId } });
      if (senseNodeIds.length) {
        await tx.workspaceSenseNode.createMany({
          data: senseNodeIds.map(senseNodeId => ({ workspaceId, userId: user.id, wordProfileId, senseNodeId })),
        });
      }
      return { inclusionMode: "CUSTOM" as const, includedSenseIds: senseNodeIds };
    });
  }

  async setAllSenses(user: AuthenticatedUser, workspaceId: string, wordProfileId: string) {
    await this.owned(user, workspaceId);
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "WordProfile" WHERE "id" = ${wordProfileId}::uuid AND "userId" = ${user.id}::uuid FOR UPDATE`;
      const membership = await tx.workspaceWordProfile.findFirst({ where: { workspaceId, userId: user.id, wordProfileId } });
      if (!membership) throw new NotFoundException("Workspace membership not found.");
      await tx.workspaceSenseNode.deleteMany({ where: { workspaceId, userId: user.id, wordProfileId } });
      await tx.workspaceWordProfile.update({ where: { id: membership.id }, data: { inclusionMode: "ALL" } });
      return { inclusionMode: "ALL" as const };
    });
  }

  async graph(user: AuthenticatedUser, workspaceId: string) {
    const profiles = await this.listWordProfiles(user, workspaceId);
    const profileIds = profiles.map(profile => profile.id);
    const senseIds = profiles.flatMap(profile => profile.senses.map((sense: { id: string }) => sense.id));
    const [meaningBonds, wordformBonds, clusters] = await Promise.all([
      this.prisma.meaningBond.findMany({
        where: { senseNodeAId: { in: senseIds }, senseNodeBId: { in: senseIds } },
        include: { senseNodeA: { include: { wordProfile: true } }, senseNodeB: { include: { wordProfile: true } } },
      }),
      this.prisma.wordformBond.findMany({
        where: { wordProfileAId: { in: profileIds }, wordProfileBId: { in: profileIds } },
        include: { wordProfileA: true, wordProfileB: true },
      }),
      this.prisma.cluster.findMany({
        where: { userId: user.id, memberships: { some: { senseNodeId: { in: senseIds } } } },
        include: {
          memberships: { where: { senseNodeId: { in: senseIds } }, include: { senseNode: { include: { wordProfile: true } } } },
          children: { where: { memberships: { some: { senseNodeId: { in: senseIds } } } }, select: { id: true } },
        },
      }),
    ]);
    const graphProfiles = profiles.map(profile => {
      const { allSenses, ...graphProfile } = profile;
      void allSenses;
      return graphProfile;
    });
    return {
      // Do not expose excluded canonical senses through the graph projection.
      wordProfiles: graphProfiles,
      meaningBonds,
      wordformBonds,
      clusters: clusters.map(cluster => ({
        ...cluster,
        _count: { memberships: cluster.memberships.length, children: cluster.children.length },
      })),
    };
  }

  async getCamera(user: AuthenticatedUser, workspaceId: string) {
    await this.owned(user, workspaceId);
    const camera = await this.prisma.workspaceGraphCamera.findUnique({ where: { workspaceId } });
    return camera ?? { workspaceId, userId: user.id, x: 0, y: 0, scale: 1, revision: 0 };
  }

  async saveCamera(
    user: AuthenticatedUser,
    workspaceId: string,
    input: { x: number; y: number; scale: number; expectedRevision: number },
  ) {
    await this.owned(user, workspaceId);
    const saved = await this.prisma.$queryRaw<Array<{
      workspaceId: string; userId: string; x: number; y: number; scale: number; revision: number;
      createdAt: Date; updatedAt: Date;
    }>>`
      INSERT INTO "WorkspaceGraphCamera"
        ("workspaceId", "userId", "x", "y", "scale", "revision", "createdAt", "updatedAt")
      SELECT ${workspaceId}::uuid, ${user.id}::uuid, ${input.x}, ${input.y}, ${input.scale}, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      WHERE ${input.expectedRevision} = 0 OR EXISTS (
        SELECT 1 FROM "WorkspaceGraphCamera"
        WHERE "workspaceId" = ${workspaceId}::uuid AND "revision" = ${input.expectedRevision}
      )
      ON CONFLICT ("workspaceId") DO UPDATE SET
        "x" = EXCLUDED."x",
        "y" = EXCLUDED."y",
        "scale" = EXCLUDED."scale",
        "revision" = "WorkspaceGraphCamera"."revision" + 1,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE "WorkspaceGraphCamera"."revision" = ${input.expectedRevision}
      RETURNING "workspaceId", "userId", "x", "y", "scale", "revision", "createdAt", "updatedAt"
    `;
    if (saved.length) return saved[0]!;
    const current = await this.getCamera(user, workspaceId);
    throw new ConflictException({ message: "Workspace camera revision conflict.", current });
  }
  private validateName(value: string): string {
    const name = value.trim().normalize("NFC");
    if (!name || name.length > NAME_MAX) throw new ConflictException(`Workspace name must contain 1–${NAME_MAX} characters.`);
    return name;
  }
}
