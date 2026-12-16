import { UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "./password-hasher.service.js";
import { AccessTokenService } from "./access-token.service.js";
import { AuthService } from "./auth.service.js";

function createHarness() {
  const prisma = {
    user: { findUnique: vi.fn().mockResolvedValue(null) },
  } as unknown as PrismaService;
  const passwordHasher = { verify: vi.fn(), hash: vi.fn() } as unknown as PasswordHasher;
  const accessTokens = {
    sign: vi.fn().mockReturnValue({ token: "access-token", expiresIn: 900 }),
  } as unknown as AccessTokenService;
  return {
    service: new AuthService(prisma, passwordHasher, accessTokens),
    prisma,
    passwordHasher,
  };
}

describe("AuthService login session locking", () => {
  it("creates a session using a Prisma-compatible advisory-lock result", async () => {
    const { service, prisma, passwordHasher } = createHarness();
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ lock_acquired: 1 }]),
      user: { findUnique: vi.fn().mockResolvedValue({ deletionRequestedAt: null }) },
      authSession: {
        findMany: vi.fn().mockResolvedValue([]),
        create: vi.fn().mockResolvedValue({ id: "session-1" }),
      },
    };
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "user-1",
      passwordHash: "stored-hash",
    });
    (passwordHasher.verify as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    (prisma as unknown as { $transaction: unknown }).$transaction = vi.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    );

    await expect(service.login("Admin", "correct-password")).resolves.toMatchObject({
      accessToken: "access-token",
      tokenType: "Bearer",
      expiresIn: 900,
    });
    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    expect(tx.$queryRaw.mock.calls[0][0].join("?")).toContain("SELECT 1::int AS lock_acquired");
    expect(tx.authSession.create).toHaveBeenCalledOnce();
  });
});


  it("rechecks deletion state inside the per-account login lock", async () => {
    const { service, prisma, passwordHasher } = createHarness();
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ lock_acquired: 1 }]),
      user: { findUnique: vi.fn().mockResolvedValue({ deletionRequestedAt: new Date() }) },
      authSession: { findMany: vi.fn(), create: vi.fn() },
    };
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "user-1", passwordHash: "stored-hash", deletionRequestedAt: null,
    });
    (passwordHasher.verify as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    (prisma as unknown as { $transaction: unknown }).$transaction = vi.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    );
    await expect(service.login("learner", "correct-password")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.authSession.create).not.toHaveBeenCalled();
  });

describe("AuthService username normalization", () => {
  it("trims surrounding whitespace without changing username casing", async () => {
    const { service, prisma } = createHarness();
    await expect(service.login("  Admin  ", "password")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { username: "Admin" },
      select: { id: true, passwordHash: true, deletionRequestedAt: true },
    });
  });

  it("keeps differently cased usernames distinct", async () => {
    const { service, prisma } = createHarness();
    await expect(service.login("admin", "password")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { username: "admin" },
      select: { id: true, passwordHash: true, deletionRequestedAt: true },
    });
  });
});


  it("blocks login while account deletion is pending", async () => {
    const { service, prisma, passwordHasher } = createHarness();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "user-1", passwordHash: "stored-hash", deletionRequestedAt: new Date(),
    });
    (passwordHasher.verify as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    await expect(service.login("user-1", "correct-password")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(passwordHasher.verify).not.toHaveBeenCalled();
  });

describe("AuthService password change", () => {
  it("rejects an incorrect current password without changing the account", async () => {
    const { service, prisma, passwordHasher } = createHarness();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({ passwordHash: "stored-hash" });
    (passwordHasher.verify as ReturnType<typeof vi.fn>).mockResolvedValue(false);
    await expect(service.changeOwnPassword("user-1", "wrong-password", "new-password"))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("changes the password and revokes every active session atomically", async () => {
    const tx = {
      user: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      authSession: { updateMany: vi.fn().mockResolvedValue({ count: 2 }) },
    };
    const { service, prisma, passwordHasher } = createHarness();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({ passwordHash: "old-hash" });
    (passwordHasher.verify as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    (passwordHasher.hash as ReturnType<typeof vi.fn>).mockResolvedValue("new-hash");
    (prisma as unknown as { $transaction: unknown }).$transaction = vi.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    );
    await expect(service.changeOwnPassword("user-1", "current-password", "new-password"))
      .resolves.toEqual({ success: true });
    expect(tx.user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1", passwordHash: "old-hash" },
      data: { passwordHash: "new-hash" },
    });
    expect(tx.authSession.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: "user-1", revokedAt: null },
    }));
  });
});
