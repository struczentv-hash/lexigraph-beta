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
    const queue = await this.prisma.aIQueueControl.upsert({
      where: { id: 1 }, create: { id: 1 }, update: {},
    });
    const queuePaused = queue.pauseReason === "configuration" || (queue.pauseReason === "quota" && queue.pausedUntil && queue.pausedUntil > new Date());
    try {
      return await this.prisma.aIJob.create({ data: {
        userId: actor.id, jobType: input.jobType,
        payload: input.payload as Prisma.InputJsonValue,
        idempotencyKey: input.idempotencyKey,
        ...(queue.pauseReason === "quota" && queue.pausedUntil
          ? { availableAt: queue.pausedUntil }
          : {}),
        ...(queuePaused ? { lastError: queue.pauseReason === "quota"
          ? "Waiting for Gemini project quota cooldown."
          : "Gemini queue is paused after an authentication/configuration error; an ADMIN must resume it after correction." } : {}),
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

  /** Atomically claims one due job only when the project-wide queue is not paused. */
  async claimNext() {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const control = await tx.aIQueueControl.upsert({
        where: { id: 1 }, create: { id: 1 }, update: {},
      });
      if (control.pauseReason === "configuration") return null;
      if (control.pauseReason === "quota" && control.pausedUntil && control.pausedUntil > now) return null;
      if (control.pauseReason === "quota" && control.pausedUntil && control.pausedUntil <= now) {
        await tx.aIQueueControl.update({
          where: { id: 1 }, data: { pauseReason: null, pausedUntil: null },
        });
        await tx.aIJob.updateMany({
          where: { status: "PENDING", lastError: { contains: "Waiting for Gemini project quota cooldown" } },
          data: { lastError: null },
        });
      }

      const staleBefore = new Date(now.getTime() - 5 * 60_000);
      await tx.aIJob.updateMany({
        where: { status: "PROCESSING", startedAt: { lte: staleBefore }, attemptCount: { gte: MAX_ATTEMPTS } },
        data: {
          status: "FAILED", startedAt: null, completedAt: now, leaseToken: null,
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
        startedAt: now, completedAt: null, leaseToken: randomUUID(), lastError: null,
      } });
    });
  }

  /** A quota deferral is not a failed attempt; undo claimNext's increment and pause every queued job. */
  async deferForQuota(jobId: string, leaseToken: string, retryAfterMs?: number) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.aIJob.findFirst({ where: { id: jobId, status: "PROCESSING", leaseToken } });
      if (!current) throw new ConflictException("AIJob lease is no longer valid.");
      const control = await tx.aIQueueControl.upsert({
        where: { id: 1 }, create: { id: 1 }, update: {},
      });
      // A configuration pause is stronger than a concurrent quota response and must never be downgraded.
      if (control.pauseReason === "configuration") {
        const reason = "Gemini queue is paused after an authentication/configuration error. An ADMIN must resume it after correcting the provider setup.";
        const result = await tx.aIJob.updateMany({
          where: { id: jobId, status: "PROCESSING", leaseToken },
          data: {
            status: "PENDING", attemptCount: { decrement: 1 }, startedAt: null,
            completedAt: null, leaseToken: null, lastError: reason,
          },
        });
        if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
        return tx.aIJob.findUniqueOrThrow({ where: { id: jobId } });
      }
      // Count every quota event, even when Google supplies a retry hint. A short provider hint
      // must never defeat the application's escalating project-wide backoff.
      const nextPauseCount = control.quotaPauseCount + 1;
      const fallbackDelays = [60_000, 5 * 60_000, 30 * 60_000, 6 * 60 * 60_000];
      const fallbackIndex = Math.max(0, Math.min(nextPauseCount - 1, fallbackDelays.length - 1));
      const fallbackDelay = fallbackDelays[fallbackIndex];
      const providerDelay = retryAfterMs && Number.isFinite(retryAfterMs) && retryAfterMs > 0
        ? Math.ceil(retryAfterMs)
        : 0;
      const delay = Math.max(providerDelay, fallbackDelay);
      const proposedPauseUntil = Date.now() + delay;
      const existingPauseUntil = control.pauseReason === "quota" && control.pausedUntil
        ? control.pausedUntil.getTime()
        : 0;
      const pausedUntil = new Date(Math.max(proposedPauseUntil, existingPauseUntil));
      const reason = "Waiting for Gemini project quota cooldown.";
      await tx.aIQueueControl.update({
        where: { id: 1 },
        data: { pausedUntil, pauseReason: "quota", quotaPauseCount: nextPauseCount },
      });
      await tx.aIJob.updateMany({
        where: { status: "PENDING" },
        data: { lastError: reason },
      });
      await tx.aIJob.updateMany({
        where: { status: "PENDING", availableAt: { lt: pausedUntil } },
        data: { availableAt: pausedUntil },
      });
      const result = await tx.aIJob.updateMany({
        where: { id: jobId, status: "PROCESSING", leaseToken },
        data: {
          status: "PENDING", attemptCount: { decrement: 1 }, availableAt: pausedUntil,
          startedAt: null, completedAt: null, leaseToken: null, lastError: reason,
        },
      });
      if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
      return tx.aIJob.findUniqueOrThrow({ where: { id: jobId } });
    });
  }

  /** Invalid credentials/permissions pause the project queue without consuming a job attempt. */
  async pauseForConfiguration(jobId: string, leaseToken: string, errorMessage: string) {
    return this.prisma.$transaction(async (tx) => {
      const detail = errorMessage.trim().slice(0, 1_800);
      const reason = `Gemini queue is paused after an authentication/configuration error. ${detail}`;
      const result = await tx.aIJob.updateMany({
        where: { id: jobId, status: "PROCESSING", leaseToken },
        data: {
          status: "PENDING", attemptCount: { decrement: 1 }, startedAt: null,
          completedAt: null, leaseToken: null, lastError: reason,
        },
      });
      if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
      await tx.aIQueueControl.upsert({
        where: { id: 1 },
        create: { id: 1, pauseReason: "configuration" },
        update: { pauseReason: "configuration", pausedUntil: null },
      });
      await tx.aIJob.updateMany({
        where: { status: "PENDING", id: { not: jobId } },
        data: { lastError: reason },
      });
      return tx.aIJob.findUniqueOrThrow({ where: { id: jobId } });
    });
  }

  async failPermanently(jobId: string, leaseToken: string, errorMessage: string) {
    const now = new Date();
    const result = await this.prisma.aIJob.updateMany({
      where: { id: jobId, status: "PROCESSING", leaseToken },
      data: {
        status: "FAILED", startedAt: null, completedAt: now, leaseToken: null,
        lastError: errorMessage.trim().slice(0, 2_000) || "AIJob failed permanently.",
      },
    });
    if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
    return this.prisma.aIJob.findUniqueOrThrow({ where: { id: jobId } });
  }

  async resumeQueue(actor: AuthenticatedUser) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("Only ADMIN can resume the AI queue.");
    await this.prisma.aIQueueControl.upsert({
      where: { id: 1 }, create: { id: 1 }, update: {},
    });
    await this.prisma.aIQueueControl.update({
      where: { id: 1 }, data: { pauseReason: null, pausedUntil: null, quotaPauseCount: 0 },
    });
    await this.prisma.aIJob.updateMany({
      where: {
        status: "PENDING",
        OR: [
          { lastError: { contains: "Waiting for Gemini project quota cooldown" } },
          { lastError: { contains: "Gemini queue is paused" } },
        ],
      },
      data: { availableAt: new Date(), lastError: null },
    });
    return { resumed: true };
  }

  async cancelPending(actor: AuthenticatedUser, jobId: string) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("Only ADMIN can cancel queued AIJobs.");
    const now = new Date();
    const result = await this.prisma.aIJob.updateMany({
      where: { id: jobId, status: "PENDING" },
      data: { status: "CANCELLED", startedAt: null, completedAt: now, leaseToken: null, lastError: "Cancelled by ADMIN." },
    });
    if (result.count !== 1) {
      const existing = await this.prisma.aIJob.findUnique({ where: { id: jobId } });
      if (!existing) throw new NotFoundException("AIJob not found.");
      throw new ConflictException("Only a PENDING AIJob can be cancelled.");
    }
    return this.prisma.aIJob.findUniqueOrThrow({ where: { id: jobId } });
  }

  async complete(jobId: string, leaseToken: string) {
    const now = new Date();
    const result = await this.prisma.aIJob.updateMany({
      where: { id: jobId, status: "PROCESSING", leaseToken },
      data: { status: "COMPLETED", startedAt: null, completedAt: now, leaseToken: null },
    });
    if (result.count !== 1) throw new ConflictException("AIJob lease is no longer valid.");
    await this.prisma.aIQueueControl.updateMany({
      where: {
        id: 1,
        OR: [
          { pauseReason: null },
          { pauseReason: "configuration" },
          { pausedUntil: { lte: now } },
        ],
      },
      data: { quotaPauseCount: 0 },
    });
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
