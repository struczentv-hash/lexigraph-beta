import { UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { AccessTokenService } from "./access-token.service.js";
import { AuthService } from "./auth.service.js";

function createHarness() {
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
  } as unknown as PrismaService;
  const passwordHasher = {
    verify: vi.fn(),
  } as unknown as PasswordHasher;
  const accessTokens = {} as AccessTokenService;

  return {
    service: new AuthService(prisma, passwordHasher, accessTokens),
    prisma,
  };
}

describe("AuthService username normalization", () => {
  it("trims surrounding whitespace without changing username casing", async () => {
    const { service, prisma } = createHarness();

    await expect(service.login("  Admin  ", "password"))
      .rejects.toBeInstanceOf(UnauthorizedException);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { username: "Admin" },
      select: { id: true, passwordHash: true },
    });
  });

  it("keeps differently cased usernames distinct", async () => {
    const { service, prisma } = createHarness();

    await expect(service.login("admin", "password"))
      .rejects.toBeInstanceOf(UnauthorizedException);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { username: "admin" },
      select: { id: true, passwordHash: true },
    });
  });
});
