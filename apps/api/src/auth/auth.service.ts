import { createHash, randomBytes } from "node:crypto";
import {
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { AccessTokenService } from "./access-token.service.js";

const REFRESH_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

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
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !(await this.passwordHasher.verify(password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid username or password.");
    }

    const refreshToken = this.createRefreshToken();
    const expiresAt = new Date(Date.now() + REFRESH_SESSION_TTL_MS);
    const session = await this.prisma.authSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.hashRefreshToken(refreshToken),
        expiresAt,
      },
    });

    return this.buildTokens(user.id, session.id, refreshToken);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const oldHash = this.hashRefreshToken(refreshToken);
    const session = await this.prisma.authSession.findUnique({
      where: { refreshTokenHash: oldHash },
      include: { user: true },
    });
    const now = new Date();
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      throw new UnauthorizedException("Invalid or expired refresh token.");
    }

    const nextRefreshToken = this.createRefreshToken();
    const nextHash = this.hashRefreshToken(nextRefreshToken);
    const rotated = await this.prisma.authSession.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: oldHash,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        refreshTokenHash: nextHash,
        lastUsedAt: now,
      },
    });
    if (rotated.count !== 1) {
      throw new UnauthorizedException("Refresh token is no longer valid.");
    }

    return this.buildTokens(session.userId, session.id, nextRefreshToken);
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
