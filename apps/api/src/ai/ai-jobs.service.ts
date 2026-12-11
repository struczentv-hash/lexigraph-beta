import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
const MAX_ATTEMPTS = 5;
const INITIAL_RETRY_DELAY_MS = 30_000;
const MAX_RETRY_DELAY_MS = 30 * 60_000;
export interface EnqueueAIJobInput { jobType: string; payload: Record<string, unknown>; idempotencyKey: string; }

@Injectable()
export class AIJobsService {
  constructor(private readonly prisma: PrismaService) {}

  async enqueue(actor: AuthenticatedUser, input: EnqueueAIJobInput) {
    this.validateInput(input);
    const unique = { userId_idempotencyKey: { userId: actor.id, idempotencyKey: input.idempotencyKey } };
    const existing = await this.prisma.aIJob.findUnique({ where: unique });
    if (existing) return this.assertSameRequest(existing, input);
    try {
      return await this.prisma.aIJob.create({ data: {
        userId: actor.id, jobType: input.jobType,
        payload: input.payload as Prisma.InputJsonValue,
        idempotencyKey: input.idempotencyKey,
      } });
    } catch (error) {
      const raced = await this.prisma.aIJob.findUnique({ where: unique });
      if (raced) return this.assertSameRequest(raced, input);
      throw error;
    }
  }

  async list(actor: AuthenticatedUser, requestedUserId?: string) {
    if (requestedUserId && actor.role !== "ADMIN" && requestedUserId !== actor.id) {
      throw new ForbiddenException("You do not have access to this user's AIJobs.");
    }
    const userId = actor.role === "ADMIN" ? requestedUserId : actor.id;
    return this.prisma.aIJob.findMany({
      where: userId ? { userId } : {},
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
  }

  async get(actor: AuthenticatedUser, id: string) {
    const job = await this.prisma.aIJob.findUnique({ where: { id } });
    if (!job) throw new NotFoundException("AIJob not found.");
    this.assertAccess(actor, job.userId);
    return job;
  }

  /** Atomically claims one due job. Replacing its lease token fences off any old worker. */
  async claimNext() {
    return this.prisma.$transaction(async (tx) => {
      const staleBefore = new Date(Date.now() - 5 * 60_000);
      await tx.aIJob.updateMany({
        where: { status: "PROCESSING", startedAt: { lte: staleBefore }, attemptCount: { gte: MAX_ATTEMPTS } },
        data: {
          status: "FAILED", startedAt: null, completedAt: new Date(), leaseToken: null,
          lastError: "Processing lease expired after the maximum number of attempts.",
        },
      });
      const candidates = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id"
        FROM "AIJob"
        WHERE (
          ("status" = 'PENDING'::"AIJobStatus" AND "availableAt" <= NOW())
          OR
          ("status" = 'PROCESSING'::"AIJobStatus"
            AND "startedAt" IS NOT NULL
            AND "startedAt" <= NOW() - INTERVAL '5 minutes'
            AND "attemptCount" < 5)
        )
        ORDER BY "availableAt" ASC, "createdAt" ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      `;
      if (candidates.length === 0) return null;
      return tx.aIJob.update({ where: { id: candidates[0].id }, data: {
        status: "PROCESSING", attemptCount: { increment: 1 },
        startedAt: new Date(), completedAt: null, leaseToken: randomUUID(), lastError: null,
      } });
    });
  }

  async complete(jobId: string, leaseToken: string) {
    const now = new Date();
    const result = await this.prisma.aIJob.updateMany({
      where: { id: jobId, status: "PROCESSING", leaseToken },
      data: { status: "COMPLETED", startedAt: null, completedAt: now, leaseToken: null },
    });
    if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
    return this.prisma.aIJob.findUniqueOrThrow({ where: { id: jobId } });
  }

  async renewLease(jobId: string, leaseToken: string) {
    const result = await this.prisma.aIJob.updateMany({
      where: { id: jobId, status: "PROCESSING", leaseToken },
      data: { startedAt: new Date() },
    });
    if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
    return this.prisma.aIJob.findUniqueOrThrow({ where: { id: jobId } });
  }

  async retryOrFail(jobId: string, leaseToken: string, errorMessage: string) {
    const current = await this.prisma.aIJob.findFirst({ where: { id: jobId, status: "PROCESSING", leaseToken } });
    if (!current) throw new ConflictException("AIJob lease is no longer valid.");
    const terminal = current.attemptCount >= MAX_ATTEMPTS;
    const delay = Math.min(INITIAL_RETRY_DELAY_MS * 2 ** Math.max(0, current.attemptCount - 1), MAX_RETRY_DELAY_MS);
    const now = new Date();
    const result = await this.prisma.aIJob.updateMany({
      where: { id: jobId, status: "PROCESSING", leaseToken },
      data: {
        status: terminal ? "FAILED" : "PENDING",
        availableAt: terminal ? current.availableAt : new Date(now.getTime() + delay),
        startedAt: null, completedAt: terminal ? now : null, leaseToken: null,
        lastError: errorMessage.trim().slice(0, 2_000) || "AIJob processing failed.",
      },
    });
    if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
    return this.prisma.aIJob.findUniqueOrThrow({ where: { id: jobId } });
  }

  private assertSameRequest(existing: { jobType: string; payload: unknown }, input: EnqueueAIJobInput) {
    if (existing.jobType !== input.jobType || !isDeepStrictEqual(existing.payload, input.payload)) {
      throw new ConflictException("This idempotencyKey has already been used for a different AIJob request.");
    }
    return existing;
  }
  private assertAccess(actor: AuthenticatedUser, ownerId: string): void {
    if (actor.role !== "ADMIN" && actor.id !== ownerId) throw new ForbiddenException("You do not have access to this AIJob.");
  }
  private validateInput(input: EnqueueAIJobInput): void {
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(input.jobType)) throw new BadRequestException("jobType must be an uppercase identifier of 2–64 characters.");
    if (!input.idempotencyKey.trim() || input.idempotencyKey.length > 128) throw new BadRequestException("idempotencyKey must contain 1–128 characters.");
    if (typeof input.payload !== "object" || input.payload === null || Array.isArray(input.payload)) throw new BadRequestException("payload must be a JSON object.");
  }
}
