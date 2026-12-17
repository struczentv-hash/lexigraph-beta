import { createHash, randomBytes } from "node:crypto";
import {
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { AccessTokenService } from "./access-token.service.js";
import { assertValidPassword } from "./password-policy.js";

const REFRESH_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ACTIVE_SESSIONS_PER_USER = 10;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly accessTokens: AccessTokenService,
  ) {}

  async login(username: string, password: string): Promise<AuthTokens> {
    // Normalize surrounding whitespace only. Username casing remains significant.
    const normalizedUsername = username.trim();
    const user = await this.prisma.user.findUnique({
      where: { username: normalizedUsername },
      select: { id: true, passwordHash: true, deletionRequestedAt: true },
    });
    if (!user || user.deletionRequestedAt || !(await this.passwordHasher.verify(password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid username or password.");
    }

    const refreshToken = this.createRefreshToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + REFRESH_SESSION_TTL_MS);
    const session = await this.prisma.$transaction(async (tx) => {
      // Serialize session creation per account so concurrent logins cannot exceed the cap.
      await tx.$queryRaw`SELECT 1::int AS lock_acquired FROM (SELECT pg_advisory_xact_lock(hashtextextended(${user.id}, 0))) AS advisory_lock`;
      const latestUser = await tx.user.findUnique({ where: { id: user.id }, select: { deletionRequestedAt: true } });
      if (!latestUser || latestUser.deletionRequestedAt) throw new UnauthorizedException("Invalid username or password.");

      const activeSessions = await tx.authSession.findMany({
        where: { userId: user.id, revokedAt: null, expiresAt: { gt: now } },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      });
      const sessionsToRevoke = activeSessions.slice(
        0,
        Math.max(0, activeSessions.length - MAX_ACTIVE_SESSIONS_PER_USER + 1),
      );
      if (sessionsToRevoke.length > 0) {
        await tx.authSession.updateMany({
          where: { id: { in: sessionsToRevoke.map((item) => item.id) }, revokedAt: null },
          data: { revokedAt: now },
        });
      }

      return tx.authSession.create({
        data: {
          userId: user.id,
          refreshTokenHash: this.hashRefreshToken(refreshToken),
          expiresAt,
        },
      });
    });

    return this.buildTokens(user.id, session.id, refreshToken);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const oldHash = this.hashRefreshToken(refreshToken);
    const now = new Date();
    const outcome = await this.prisma.$transaction(async (tx) => {
      const session = await tx.authSession.findUnique({
        where: { refreshTokenHash: oldHash },
        select: { id: true, userId: true, revokedAt: true, expiresAt: true, user: { select: { deletionRequestedAt: true } } },
      });

      if (!session) {
        const previouslyUsed = await tx.refreshTokenUse.findUnique({
          where: { tokenHash: oldHash },
          select: { sessionId: true },
        });
        if (previouslyUsed) {
          await tx.authSession.updateMany({
            where: { id: previouslyUsed.sessionId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: "reused" as const };
        }
        return { kind: "invalid" as const };
      }

      if (session.revokedAt || session.expiresAt <= now || session.user.deletionRequestedAt) {
        return { kind: "invalid" as const };
      }

      const nextRefreshToken = this.createRefreshToken();
      const rotated = await tx.authSession.updateMany({
        where: {
          id: session.id,
          refreshTokenHash: oldHash,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          refreshTokenHash: this.hashRefreshToken(nextRefreshToken),
          lastUsedAt: now,
        },
      });

      if (rotated.count !== 1) {
        const previouslyUsed = await tx.refreshTokenUse.findUnique({
          where: { tokenHash: oldHash },
          select: { sessionId: true },
        });
        if (previouslyUsed) {
          await tx.authSession.updateMany({
            where: { id: previouslyUsed.sessionId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: "reused" as const };
        }
        return { kind: "invalid" as const };
      }

      await tx.refreshTokenUse.create({
        data: { sessionId: session.id, tokenHash: oldHash, usedAt: now },
      });

      return {
        kind: "rotated" as const,
        userId: session.userId,
        sessionId: session.id,
        refreshToken: nextRefreshToken,
      };
    });

    if (outcome.kind !== "rotated") {
      throw new UnauthorizedException(
        outcome.kind === "reused"
          ? "Refresh token reuse detected; this session has been revoked."
          : "Invalid or expired refresh token.",
      );
    }

    return this.buildTokens(outcome.userId, outcome.sessionId, outcome.refreshToken);
  }

  async logout(refreshToken: string): Promise<{ success: true }> {
    const now = new Date();
    await this.prisma.authSession.updateMany({
      where: {
        refreshTokenHash: this.hashRefreshToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: now },
    });
    return { success: true };
  }

  async changeOwnPassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ success: true }> {
    assertValidPassword(newPassword);
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user || !(await this.passwordHasher.verify(currentPassword, user.passwordHash))) {
      throw new UnauthorizedException("Current password is incorrect.");
    }

    const nextPasswordHash = await this.passwordHasher.hash(newPassword);
    const changed = await this.prisma.$transaction(async (tx) => {
      // Compare the verified hash to prevent a concurrent reset/change from being overwritten.
      const result = await tx.user.updateMany({
        where: { id: userId, passwordHash: user.passwordHash },
        data: { passwordHash: nextPasswordHash },
      });
      if (result.count !== 1) return false;

      // Access tokens are checked against active AuthSession rows on every guarded request.
      await tx.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return true;
    });

    if (!changed) {
      throw new UnauthorizedException("The password changed during this request. Please sign in again.");
    }
    return { success: true };
  }

  private buildTokens(
    userId: string,
    sessionId: string,
    refreshToken: string,
  ): AuthTokens {
    const access = this.accessTokens.sign(userId, sessionId);
    return {
      accessToken: access.token,
      refreshToken,
      tokenType: "Bearer",
      expiresIn: access.expiresIn,
    };
  }

  private createRefreshToken(): string {
    return randomBytes(32).toString("base64url");
  }

  private hashRefreshToken(token: string): string {
    return createHash("sha256").update(token, "utf8").digest("hex");
  }
}
