import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import type { R2PresignedUrlService } from "../storage/r2-presigned-url.service.js";
import { AccountLifecycleService } from "./account-lifecycle.service.js";

const user = { id: "user-1", username: "learner", role: "USER" as const, sessionId: "session-1" };
const admin = { id: "admin-1", username: "admin", role: "ADMIN" as const, sessionId: "admin-session" };

describe("AccountLifecycleService", () => {
  it("schedules a seven-day retention period and immediately revokes sessions", async () => {
    const tx = {
      user: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      authSession: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      accountDeletionJob: { upsert: vi.fn().mockResolvedValue({}) },
    };
    const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)) } as unknown as PrismaService;
    const storage = { isConfigured: vi.fn(() => false) } as unknown as R2PresignedUrlService;
    const service = new AccountLifecycleService(prisma, storage);
    const before = Date.now();
    const result = await service.requestOwnDeletion(user);
    const after = Date.now();
    expect(result.success).toBe(true);
    expect(result.sessionsRevoked).toBe(true);
    expect(result.deletionScheduledAt.getTime()).toBeGreaterThanOrEqual(before + 7 * 24 * 60 * 60 * 1000);
    expect(result.deletionScheduledAt.getTime()).toBeLessThanOrEqual(after + 7 * 24 * 60 * 60 * 1000);
    expect(tx.authSession.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: user.id, revokedAt: null },
    }));
    expect(tx.accountDeletionJob.upsert).toHaveBeenCalledOnce();
  });

  it("never allows the ADMIN account to enter the deletion lifecycle", async () => {
    const prisma = {} as PrismaService;
    const storage = { isConfigured: vi.fn(() => false) } as unknown as R2PresignedUrlService;
    const service = new AccountLifecycleService(prisma, storage);
    await expect(service.requestOwnDeletion(admin)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("pauses purge for up to seven days after its scheduled deadline", async () => {
    const scheduledAt = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const tx = {
      $queryRaw: vi.fn(),
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: user.id, role: "USER", deletionRequestedAt: new Date(),
          deletionScheduledAt: scheduledAt, deletionStartedAt: null,
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      accountRecoveryRequest: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn(({ data }) => ({ id: "request-1", ...data })),
      },
    };
    const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)) } as unknown as PrismaService;
    const storage = { isConfigured: vi.fn(() => false) } as unknown as R2PresignedUrlService;
    const service = new AccountLifecycleService(prisma, storage);
    const result = await service.createRecoveryRequest(admin, user.id, "User contacted ADMIN to request recovery.");
    expect(result.expiresAt.getTime()).toBe(scheduledAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: user.id }, data: { deletionPausedUntil: result.expiresAt },
    });
  });
});
