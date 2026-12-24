import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { AIJobsService } from "./ai-jobs.service.js";
const userA = { id: "user-a", username: "A", role: "USER" as const, sessionId: "s-a" };
const userB = { id: "user-b", username: "B", role: "USER" as const, sessionId: "s-b" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "s-admin" };
const input = { jobType: "ANALYZE_IMPORT", payload: { words: ["word"] }, idempotencyKey: "request-1" };
function harness() {
  const prisma = {
    aIJob: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    aIQueueControl: { upsert: vi.fn().mockResolvedValue({ pauseReason: null, pausedUntil: null, quotaPauseCount: 0 }), update: vi.fn(), updateMany: vi.fn() },
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),
  };
  return { service: new AIJobsService(prisma as never), prisma };
}
const job = (userId = userA.id) => ({ id: "job-1", userId, jobType: input.jobType, payload: input.payload, idempotencyKey: input.idempotencyKey, attemptCount: 1, status: "PROCESSING", leaseToken: "lease-1", availableAt: new Date(), createdAt: new Date() });
describe("AIJobsService", () => {
  it("enqueues a new job and returns the existing job for an identical idempotent request", async () => {
    const { service, prisma } = harness(); prisma.aIJob.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(job()); prisma.aIJob.create.mockResolvedValue(job());
    await expect(service.enqueue(userA, input)).resolves.toMatchObject({ id: "job-1" });
    prisma.aIJob.findUnique.mockResolvedValue(job());
    await expect(service.enqueue(userA, input)).resolves.toMatchObject({ id: "job-1" });
  });
  it("rejects reuse of an idempotency key with different content", async () => {
    const { service, prisma } = harness(); prisma.aIJob.findUnique.mockResolvedValue(job());
    await expect(service.enqueue(userA, { ...input, payload: { words: ["different"] } })).rejects.toBeInstanceOf(ConflictException);
  });
  it("validates the enqueue contract", async () => {
    const { service, prisma } = harness();
    await expect(service.enqueue(userA, { ...input, jobType: "bad type" })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.enqueue(userA, { ...input, payload: [] as never })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.aIJob.create).not.toHaveBeenCalled();
  });
  it("scopes USER visibility and permits ADMIN cross-user inspection", async () => {
    const { service, prisma } = harness(); prisma.aIJob.findMany.mockResolvedValue([job(userA.id)]);
    await expect(service.list(userA)).resolves.toHaveLength(1);
    await expect(service.list(userB, userA.id)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.list(admin)).resolves.toHaveLength(1);
  });
  it("rejects stale worker leases and completes only with the current lease", async () => {
    const { service, prisma } = harness(); prisma.aIJob.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.complete("job-1", "old-lease")).rejects.toBeInstanceOf(ConflictException);
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 }); prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "COMPLETED" });
    await expect(service.complete("job-1", "lease-1")).resolves.toMatchObject({ status: "COMPLETED" });
  });
  it("renews only the currently held processing lease", async () => {
    const { service, prisma } = harness();
    prisma.aIJob.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.renewLease("job-1", "old-lease")).rejects.toBeInstanceOf(ConflictException);
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue(job());
    await expect(service.renewLease("job-1", "lease-1")).resolves.toMatchObject({ id: "job-1" });
  });

  it("does not consume attempts across repeated quota deferrals", async () => {
    const { service, prisma } = harness();
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    prisma.aIJob.findFirst.mockResolvedValue(job());
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING", attemptCount: 0 });
    for (let index = 0; index < 7; index += 1) {
      await service.deferForQuota("job-1", "lease-1");
    }
    const jobUpdates = prisma.aIJob.updateMany.mock.calls
      .map(([args]) => args as { where: { id?: string }; data: Record<string, unknown> })
      .filter((args) => args.where.id === "job-1");
    expect(jobUpdates).toHaveLength(7);
    for (const update of jobUpdates) {
      expect(update.data.status).toBe("PENDING");
      expect(update.data.attemptCount).toEqual({ decrement: 1 });
    }
    expect(prisma.aIQueueControl.update).toHaveBeenCalledTimes(7);
  });




  it("increments the shared backoff even when Google supplies a short Retry-After", async () => {
    const { service, prisma } = harness();
    let pauseCount = 0;
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    prisma.aIQueueControl.upsert.mockImplementation(async () => ({
      pauseReason: null, pausedUntil: null, quotaPauseCount: pauseCount,
    }));
    prisma.aIQueueControl.update.mockImplementation(async (args: { data: { quotaPauseCount: number } }) => {
      pauseCount = args.data.quotaPauseCount;
      return {};
    });
    prisma.aIJob.findFirst.mockResolvedValue(job());
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING", attemptCount: 0 });
    const delays: number[] = [];
    for (let index = 0; index < 5; index += 1) {
      const before = Date.now();
      await service.deferForQuota("job-1", "lease-1", 1_000);
      const update = prisma.aIQueueControl.update.mock.calls[index][0] as { data: { pausedUntil: Date; quotaPauseCount: number } };
      delays.push(update.data.pausedUntil.getTime() - before);
      expect(update.data.quotaPauseCount).toBe(index + 1);
    }
    expect(delays[0]).toBeGreaterThanOrEqual(60_000);
    expect(delays[1]).toBeGreaterThanOrEqual(5 * 60_000);
    expect(delays[2]).toBeGreaterThanOrEqual(30 * 60_000);
    expect(delays[3]).toBeGreaterThanOrEqual(6 * 60 * 60_000);
    expect(delays[4]).toBeGreaterThanOrEqual(6 * 60 * 60_000);
  });

  it("never shortens an existing project cooldown when another in-flight request reports a shorter delay", async () => {
    const { service, prisma } = harness();
    const existingPause = new Date(Date.now() + 10 * 60_000);
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    prisma.aIQueueControl.upsert.mockResolvedValue({
      pauseReason: "quota", pausedUntil: existingPause, quotaPauseCount: 1,
    });
    prisma.aIJob.findFirst.mockResolvedValue(job());
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING", attemptCount: 0 });
    await service.deferForQuota("job-1", "lease-1", 1_000);
    const queueUpdate = prisma.aIQueueControl.update.mock.calls[0][0] as { data: { pausedUntil: Date } };
    expect(queueUpdate.data.pausedUntil.getTime()).toBeGreaterThanOrEqual(existingPause.getTime());
  });

  it("does not downgrade an existing configuration pause when another in-flight job receives 429", async () => {
    const { service, prisma } = harness();
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    prisma.aIQueueControl.upsert.mockResolvedValue({
      pauseReason: "configuration", pausedUntil: null, quotaPauseCount: 3,
    });
    prisma.aIJob.findFirst.mockResolvedValue(job());
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING", attemptCount: 0 });
    await service.deferForQuota("job-1", "lease-1", 30_000);
    expect(prisma.aIQueueControl.update).not.toHaveBeenCalled();
    expect(prisma.aIJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "PENDING", attemptCount: { decrement: 1 } }),
    }));
  });

  it("does not claim a second job or reach the provider during a shared quota cooldown", async () => {
    const { service, prisma } = harness();
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    prisma.aIQueueControl.upsert.mockResolvedValue({
      pauseReason: "quota", pausedUntil: new Date(Date.now() + 60_000), quotaPauseCount: 1,
    });
    await expect(service.claimNext()).resolves.toBeNull();
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it("pauses the whole queue on authentication errors without consuming an attempt", async () => {
    const { service, prisma } = harness();
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => callback(prisma));
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING", attemptCount: 0 });
    await service.pauseForConfiguration("job-1", "lease-1", "Gemini authentication failed (HTTP 403).");
    expect(prisma.aIJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "job-1", status: "PROCESSING", leaseToken: "lease-1" },
      data: expect.objectContaining({ status: "PENDING", attemptCount: { decrement: 1 }, leaseToken: null }),
    }));
    expect(prisma.aIQueueControl.upsert).toHaveBeenCalledWith(expect.objectContaining({
      update: { pauseReason: "configuration", pausedUntil: null },
    }));
  });

  it("allows only ADMIN to cancel a pending job", async () => {
    const { service, prisma } = harness();
    prisma.aIJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "CANCELLED" });
    await expect(service.cancelPending(userA, "job-1")).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.cancelPending(admin, "job-1")).resolves.toMatchObject({ status: "CANCELLED" });
    expect(prisma.aIJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "job-1", status: "PENDING" },
      data: expect.objectContaining({ status: "CANCELLED" }),
    }));
  });

  it("schedules retry and marks jobs terminal after the attempt limit", async () => {
    const { service, prisma } = harness(); prisma.aIJob.findFirst.mockResolvedValue(job()); prisma.aIJob.updateMany.mockResolvedValue({ count: 1 }); prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING" });
    await expect(service.retryOrFail("job-1", "lease-1", "temporary failure")).resolves.toMatchObject({ status: "PENDING" });
    expect(prisma.aIJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ leaseToken: null, startedAt: null, availableAt: expect.any(Date) }) }));
    prisma.aIJob.findFirst.mockResolvedValue({ ...job(), attemptCount: 5 }); prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), attemptCount: 5, status: "FAILED" });
    await expect(service.retryOrFail("job-1", "lease-1", "final failure")).resolves.toMatchObject({ status: "FAILED" });
  });
});
