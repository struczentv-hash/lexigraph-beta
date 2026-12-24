import { ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { PasswordHasher } from "../auth/password-hasher.service.js";
import { UsersService } from "./users.service.js";

function harness() {
  const prisma = {
    user: { create: vi.fn(), findMany: vi.fn(), findUnique: vi.fn() },
    $transaction: vi.fn(),
  } as unknown as PrismaService;
  const hasher = { hash: vi.fn().mockResolvedValue("argon2-hash") } as unknown as PasswordHasher;
  return { service: new UsersService(prisma, hasher), prisma, hasher };
}

describe("UsersService", () => {
  it("always creates USER, trims username, preserves case, and never returns passwordHash", async () => {
    const { service, prisma } = harness();
    (prisma.user.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: "u1", username: "UserA", role: "USER", createdAt: new Date(), updatedAt: new Date(),
    });
    await service.createUser("  UserA  ", "password-123");
    expect(prisma.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { username: "UserA", passwordHash: "argon2-hash", role: "USER" },
      select: expect.not.objectContaining({ passwordHash: true }),
    }));
  });

  it("maps duplicate usernames to conflict", async () => {
    const { service, prisma } = harness();
    (prisma.user.create as ReturnType<typeof vi.fn>).mockRejectedValue({ code: "P2002" });
    await expect(service.createUser("UserA", "password-123")).rejects.toBeInstanceOf(ConflictException);
  });

  it("paginates account lists and excludes password hashes", async () => {
    const { service, prisma } = harness();
    (prisma.user.findMany as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    await expect(service.listUsers(25)).resolves.toEqual({ items: [], nextCursor: null });
    expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
      take: 26,
      select: expect.objectContaining({
        avatarMediaAsset: { select: { id: true, version: true } },
      }),
    }));
    expect(prisma.user.findMany).not.toHaveBeenCalledWith(expect.objectContaining({
      select: expect.objectContaining({ passwordHash: true }),
    }));
  });

  it("returns not found for unknown accounts", async () => {
    const { service, prisma } = harness();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    await expect(service.getUser("missing")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("does not allow administrative reset of the sole ADMIN", async () => {
    const { service, prisma } = harness();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "admin", role: "ADMIN" });
    await expect(service.resetUserPassword("admin", "password-123")).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("updates a USER password and revokes all active sessions in one transaction", async () => {
    const tx = {
      user: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      authSession: { updateMany: vi.fn().mockResolvedValue({ count: 3 }) },
    };
    const { service, prisma } = harness();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({ id: "u1", role: "USER" });
    (prisma as unknown as { $transaction: unknown }).$transaction = vi.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    );
    await expect(service.resetUserPassword("u1", "new-password-123")).resolves.toEqual({ success: true });
    expect(tx.authSession.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: "u1", revokedAt: null },
    }));
  });
});
