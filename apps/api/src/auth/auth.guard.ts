import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { AccessTokenService } from "./access-token.service.js";

export interface AuthenticatedUser {
  id: string;
  username: string;
  role: "ADMIN" | "USER";
  sessionId: string;
}

interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly accessTokens: AccessTokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const bearerMatch = authorization?.match(/^Bearer\s+([^\s]+)$/i);
    if (!bearerMatch) {
      throw new UnauthorizedException("Bearer access token is required.");
    }

    const claims = this.accessTokens.verify(bearerMatch[1]);
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: claims.sid,
        userId: claims.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            username: true,
            role: true,
            deletionRequestedAt: true,
          },
        },
      },
    });
    if (!session || session.user.deletionRequestedAt) {
      throw new UnauthorizedException("Session is no longer active.");
    }

    request.user = {
      id: session.user.id,
      username: session.user.username,
      role: session.user.role,
      sessionId: session.id,
    };
    return true;
  }
}
