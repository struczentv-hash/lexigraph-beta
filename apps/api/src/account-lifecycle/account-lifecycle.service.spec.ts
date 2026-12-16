import { ForbiddenException, Logger } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import type { R2PresignedUrlService } from "../storage/r2-presigned-url.service.js";
import { AccountLifecycleService } from "./account-lifecycle.service.js";

const user = { id: "user-1", username: "learner", role: "USER" as const, sessionId: "session-1" };
const admin = { id: "admin-1", username: "admin", role: "ADMIN" as const, sessionId: "admin-session" };

describe("AccountLifecycleService", () => {
  it("schedules a seven-day retention period and immediately revokes sessions", async () => {
    const tx = {
      $queryRaw: vi.fn(),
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
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn(({ data }) => ({ id: "request-1", ...data })),
      },
    };
    const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)) } as unknown as PrismaService;
    const storage = { isConfigured: vi.fn(() => false) } as unknown as R2PresignedUrlService;
    const service = new AccountLifecycleService(prisma, storage);
    const result = await service.createRecoveryRequest(admin, user.id, "User contacted ADMIN to request recovery.");
    expect(tx.accountRecoveryRequest.updateMany).toHaveBeenCalledWith({
      where: { userId: user.id, status: "PENDING", expiresAt: { lte: expect.any(Date) } },
      data: { status: "EXPIRED", decidedAt: expect.any(Date) },
    });
    expect(result.expiresAt.getTime()).toBe(scheduledAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: user.id }, data: { deletionPausedUntil: result.expiresAt },
    });
  });

  it("approves recovery only before purge and keeps old sessions revoked", async () => {
    const recovery = { id: "request-approve", userId: user.id, status: "PENDING", expiresAt: new Date(Date.now() + 60_000) };
    const tx = {
      $queryRaw: vi.fn(),
      accountRecoveryRequest: { findUnique: vi.fn().mockResolvedValue(recovery), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: user.id, role: "USER", deletionRequestedAt: new Date(), deletionScheduledAt: new Date(Date.now() + 60_000), deletionStartedAt: null }),
        update: vi.fn().mockResolvedValue({}),
      },
      accountDeletionJob: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)) } as unknown as PrismaService;
    const service = new AccountLifecycleService(prisma, { isConfigured: () => false } as unknown as R2PresignedUrlService);
    await expect(service.decideRecoveryRequest(admin, recovery.id, "APPROVED")).resolves.toMatchObject({ success: true, decision: "APPROVED" });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: user.id },
      data: { deletionRequestedAt: null, deletionScheduledAt: null, deletionPausedUntil: null },
    });
    expect(tx.accountDeletionJob.deleteMany).toHaveBeenCalledWith({ where: { userId: user.id } });
  });

  it("rejects recovery and resumes the original deletion schedule", async () => {
    const scheduledAt = new Date(Date.now() + 60_000);
    const recovery = { id: "request-reject", userId: user.id, status: "PENDING", expiresAt: new Date(Date.now() + 120_000) };
    const tx = {
      $queryRaw: vi.fn(),
      accountRecoveryRequest: { findUnique: vi.fn().mockResolvedValue(recovery), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: user.id, role: "USER", deletionRequestedAt: new Date(), deletionScheduledAt: scheduledAt, deletionStartedAt: null }),
        update: vi.fn().mockResolvedValue({}),
      },
      accountDeletionJob: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)) } as unknown as PrismaService;
    const service = new AccountLifecycleService(prisma, { isConfigured: () => false } as unknown as R2PresignedUrlService);
    await expect(service.decideRecoveryRequest(admin, recovery.id, "REJECTED")).resolves.toMatchObject({ success: true, decision: "REJECTED" });
    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: user.id }, data: { deletionPausedUntil: null } });
    expect(tx.accountDeletionJob.updateMany).toHaveBeenCalledWith({
      where: { userId: user.id },
      data: { status: "PENDING", availableAt: scheduledAt },
    });
  });


  it("does not count media-wait cycles as failed attempts and backs off from the first real failure", async () => {
    const leaseUpdatedAt = new Date("2026-12-16T12:00:00.000Z");
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: "job-wait", userId: user.id }]),
      accountDeletionJob: { update: vi.fn().mockResolvedValue({ id: "job-wait", userId: user.id, attemptCount: 0, updatedAt: leaseUpdatedAt }) },
    };
    const prisma = {
      $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)),
      user: { findUnique: vi.fn().mockResolvedValue({
        id: user.id, role: "USER", deletionRequestedAt: new Date("2026-12-01T00:00:00.000Z"),
        deletionScheduledAt: new Date("2026-12-08T00:00:00.000Z"), deletionPausedUntil: null,
        deletionStartedAt: new Date("2026-12-08T00:00:00.000Z"),
      }), update: vi.fn().mockResolvedValue({}) },
      authSession: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      backgroundPreference: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      mediaAsset: { findMany: vi.fn().mockResolvedValue([{ id: "asset-pending", status: "ACTIVE" }]) },
      mediaUploadReservation: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      mediaDeletionJob: { updateMany: vi.fn().mockResolvedValue({ count: 0 }), createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      accountDeletionJob: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    } as unknown as PrismaService;
    const service = new AccountLifecycleService(prisma, { isConfigured: () => true } as unknown as R2PresignedUrlService);
    for (let cycle = 0; cycle < 5; cycle++) {
      await (service as unknown as { processDeletion: () => Promise<void> }).processDeletion();
    }
    expect(prisma.accountDeletionJob.updateMany).toHaveBeenCalledTimes(5);
    for (const call of vi.mocked(prisma.accountDeletionJob.updateMany).mock.calls) {
      expect(call[0].data).toMatchObject({ status: "PENDING" });
      expect(call[0].data).not.toHaveProperty("attemptCount");
    }
    vi.mocked(prisma.mediaAsset.findMany).mockRejectedValueOnce(new Error("real database failure"));
    await (service as unknown as { processDeletion: () => Promise<void> }).processDeletion();
    const failureUpdate = vi.mocked(prisma.accountDeletionJob.updateMany).mock.calls.at(-1)?.[0];
    expect(failureUpdate?.data).toMatchObject({ status: "FAILED", attemptCount: { increment: 1 } });
    expect(failureUpdate?.data.availableAt.getTime()).toBeGreaterThanOrEqual(Date.now() + 2 * 60 * 60 * 1000 - 1000);
    expect(failureUpdate?.data.availableAt.getTime()).toBeLessThanOrEqual(Date.now() + 2 * 60 * 60 * 1000 + 1000);
  });

  it("stops automatic purge retries and logs an error after the failure limit", async () => {
    const leaseUpdatedAt = new Date("2026-12-16T12:00:00.000Z");
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: "job-exhausted", userId: user.id }]),
      accountDeletionJob: { update: vi.fn().mockResolvedValue({ id: "job-exhausted", userId: user.id, attemptCount: 7, updatedAt: leaseUpdatedAt }) },
    };
    const prisma = {
      $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)),
      user: { findUnique: vi.fn().mockResolvedValue({
        id: user.id, role: "USER", deletionRequestedAt: new Date("2026-12-01T00:00:00.000Z"),
        deletionScheduledAt: new Date("2026-12-08T00:00:00.000Z"), deletionPausedUntil: null,
        deletionStartedAt: new Date("2026-12-08T00:00:00.000Z"),
      }), update: vi.fn().mockResolvedValue({}) },
      authSession: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      backgroundPreference: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      mediaAsset: { findMany: vi.fn().mockRejectedValue(new Error("persistent failure")) },
      accountDeletionJob: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    } as unknown as PrismaService;
    const errorLog = vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
    const service = new AccountLifecycleService(prisma, { isConfigured: () => true } as unknown as R2PresignedUrlService);
    await (service as unknown as { processDeletion: () => Promise<void> }).processDeletion();
    const failureUpdate = vi.mocked(prisma.accountDeletionJob.updateMany).mock.calls[0]?.[0];
    expect(failureUpdate?.data).toMatchObject({ status: "FAILED", attemptCount: { increment: 1 } });
    expect(failureUpdate?.data).not.toHaveProperty("availableAt");
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("manual intervention is required."));
    errorLog.mockRestore();
  });

  it("fences account-deletion retries so a stale worker cannot overwrite a reclaimed lease", async () => {
    const leaseUpdatedAt = new Date("2026-12-16T12:00:00.000Z");
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: "job-1", userId: user.id }]),
      accountDeletionJob: {
        update: vi.fn().mockResolvedValue({
          id: "job-1", userId: user.id, attemptCount: 2, updatedAt: leaseUpdatedAt,
        }),
      },
    };
    const prisma = {
      $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)),
      user: { findUnique: vi.fn().mockResolvedValue({
        id: user.id, role: "USER", deletionRequestedAt: new Date("2026-12-01T00:00:00.000Z"),
        deletionScheduledAt: new Date("2026-12-08T00:00:00.000Z"), deletionPausedUntil: null,
        deletionStartedAt: new Date("2026-12-08T00:00:00.000Z"),
      }), update: vi.fn().mockResolvedValue({}) },
      authSession: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      backgroundPreference: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      mediaAsset: { findMany: vi.fn().mockRejectedValue(new Error("simulated metadata failure")) },
      accountDeletionJob: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    } as unknown as PrismaService;
    const service = new AccountLifecycleService(prisma, { isConfigured: () => true } as unknown as R2PresignedUrlService);
    await (service as unknown as { processDeletion: () => Promise<void> }).processDeletion();
    expect(prisma.accountDeletionJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "job-1", status: "PROCESSING", updatedAt: leaseUpdatedAt },
      data: expect.objectContaining({ status: "FAILED" }),
    }));
  });

});
