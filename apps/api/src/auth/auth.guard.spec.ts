import { UnauthorizedException } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import type { AccessTokenService } from "./access-token.service.js";
import { AuthGuard } from "./auth.guard.js";

function createHarness(deletionRequestedAt: Date | null) {
  const accessTokens = { verify: vi.fn().mockReturnValue({ sid: "session-1", sub: "user-1" }) } as unknown as AccessTokenService;
  const prisma = {
    authSession: {
      findFirst: vi.fn().mockResolvedValue({
        id: "session-1",
        user: { id: "user-1", username: "learner", role: "USER", deletionRequestedAt },
      }),
    },
  } as unknown as PrismaService;
  const guard = new AuthGuard(accessTokens, prisma);
  const request = { headers: { authorization: "Bearer valid-access-token" } };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { guard, context, request, prisma };
}

describe("AuthGuard account deletion gate", () => {
  it("rejects access tokens immediately after deletion is requested", async () => {
    const { guard, context } = createHarness(new Date());
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("continues to accept an active account with a valid session", async () => {
    const { guard, context, request } = createHarness(null);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request).toHaveProperty("user.id", "user-1");
  });
});
