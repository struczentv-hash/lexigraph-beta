import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { AIJobsService } from "./ai-jobs.service.js";
const userA = { id: "user-a", username: "A", role: "USER" as const, sessionId: "s-a" };
const userB = { id: "user-b", username: "B", role: "USER" as const, sessionId: "s-b" };
const admin = { id: "admin", username: "Admin", role: "ADMIN" as const, sessionId: "s-admin" };
const input = { jobType: "ANALYZE_IMPORT", payload: { words: ["word"] }, idempotencyKey: "request-1" };
function harness() {
  const prisma = { aIJob: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() }, $transaction: vi.fn() };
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
  it("schedules retry and marks jobs terminal after the attempt limit", async () => {
    const { service, prisma } = harness(); prisma.aIJob.findFirst.mockResolvedValue(job()); prisma.aIJob.updateMany.mockResolvedValue({ count: 1 }); prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), status: "PENDING" });
    await expect(service.retryOrFail("job-1", "lease-1", "temporary failure")).resolves.toMatchObject({ status: "PENDING" });
    expect(prisma.aIJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ leaseToken: null, startedAt: null, availableAt: expect.any(Date) }) }));
    prisma.aIJob.findFirst.mockResolvedValue({ ...job(), attemptCount: 5 }); prisma.aIJob.findUniqueOrThrow.mockResolvedValue({ ...job(), attemptCount: 5, status: "FAILED" });
    await expect(service.retryOrFail("job-1", "lease-1", "final failure")).resolves.toMatchObject({ status: "FAILED" });
  });
});
