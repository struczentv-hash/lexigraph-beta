import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "../auth/password-hasher.service.js";
import { assertValidPassword, normalizeUsername } from "../auth/password-policy.js";

const USER_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
  updatedAt: true,
  // ADMIN-only account directory responses may use this versioned reference
  // to request an authenticated avatar read through the media API.
  avatarMediaAsset: { select: { id: true, version: true } },
} as const;

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null &&
    "code" in error && error.code === "P2002";
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async createUser(username: string, password: string) {
    const normalizedUsername = normalizeUsername(username);
    assertValidPassword(password);
    const passwordHash = await this.passwordHasher.hash(password);

    try {
      const userId = randomUUID();
      const workspaceId = randomUUID();
      return await this.prisma.$transaction(async tx => {
        const created = await tx.user.create({
          data: {
            id: userId,
            username: normalizedUsername,
            passwordHash,
            role: "USER",
            defaultWorkspaceId: workspaceId,
          },
          select: USER_SELECT,
        });
        await tx.workspace.create({
          data: { id: workspaceId, userId, name: "My Workspace" },
        });
        return created;
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException("That username is already in use.");
      }
      throw error;
    }
  }

  async listUsers(limit: number, cursor?: string) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException("limit must be an integer between 1 and 100.");
    }
    if (cursor) {
      const cursorUser = await this.prisma.user.findUnique({
        where: { id: cursor },
        select: { id: true },
      });
      if (!cursorUser) throw new BadRequestException("cursor is invalid.");
    }

    const rows = await this.prisma.user.findMany({
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: USER_SELECT,
    });
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    return {
      items,
      nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
    };
  }

  async getUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException("User not found.");
    return user;
  }

  async resetUserPassword(userId: string, newPassword: string): Promise<{ success: true }> {
    assertValidPassword(newPassword);
    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!target) throw new NotFoundException("User not found.");
    if (target.role !== "USER") {
      throw new ForbiddenException("The ADMIN account cannot be reset through this endpoint.");
    }

    const passwordHash = await this.passwordHasher.hash(newPassword);
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: userId, role: "USER" },
        data: { passwordHash },
      });
      if (updated.count !== 1) {
        throw new ConflictException("The account changed while its password was being reset.");
      }
      await tx.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
    return { success: true };
  }
}
