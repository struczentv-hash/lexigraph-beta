import { ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { MEDIA_OBJECT_STORAGE, type MediaObjectStorage } from "../storage/media-object-storage.js";
import type { AuthenticatedUser } from "../auth/auth.guard.js";

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
const RETRY = 60 * 60 * 1000;
const MAX_PURGE_ATTEMPTS = 8;

@Injectable()
export class AccountLifecycleService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private running = false;
  private stopped = false;
  private readonly logger = new Logger(AccountLifecycleService.name);
  constructor(private readonly prisma: PrismaService, @Inject(MEDIA_OBJECT_STORAGE) private readonly storage: MediaObjectStorage) {}
  onModuleInit() { this.schedule(15_000); }
  onModuleDestroy() { this.stopped = true; if (this.timer) clearTimeout(this.timer); }
  private schedule(delay = 60_000) { if (!this.stopped) this.timer = setTimeout(() => void this.tick(), delay); }
  private async tick() {
    if (this.running) { this.schedule(); return; }
    this.running = true;
    try { await this.expireRecoveryRequests(); await this.processDeletion(); }
    catch { this.logger.warn("Account lifecycle worker failed; queued work will be retried."); }
    finally { this.running = false; this.schedule(); }
  }

  async requestOwnDeletion(actor: AuthenticatedUser) {
    if (actor.role !== "USER") throw new ForbiddenException("The ADMIN account is protected.");
    const now = new Date(), scheduled = new Date(now.getTime() + SEVEN_DAYS);
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1::int AS lock_acquired FROM (SELECT pg_advisory_xact_lock(hashtextextended(${actor.id}, 0))) AS advisory_lock`;
      const changed = await tx.user.updateMany({
        where: { id: actor.id, role: "USER", deletionRequestedAt: null },
        data: { deletionRequestedAt: now, deletionScheduledAt: scheduled, deletionPausedUntil: null, deletionStartedAt: null },
      });
      if (changed.count !== 1) {
        const exists = await tx.user.findUnique({ where: { id: actor.id }, select: { id: true } });
        if (!exists) throw new NotFoundException("Account not found.");
        throw new ConflictException("Account deletion has already been requested.");
      }
      await tx.authSession.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: now } });
      await tx.accountDeletionJob.upsert({
        where: { userId: actor.id }, create: { userId: actor.id, availableAt: scheduled },
        update: { status: "PENDING", availableAt: scheduled, attemptCount: 0, lastError: null },
      });
      return { success: true as const, deletionRequestedAt: now, deletionScheduledAt: scheduled, sessionsRevoked: true as const };
    });
  }

  async createRecoveryRequest(actor: AuthenticatedUser, userId: string, reason: string) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("ADMIN role is required.");
    const note = reason.trim();
    if (!note || note.length > 2000) throw new ConflictException("Recovery reason must contain 1–2000 characters.");
    const now = new Date();
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId}::uuid FOR UPDATE`;
      const user = await tx.user.findUnique({ where: { id: userId }, select: { id: true, role: true, deletionRequestedAt: true, deletionScheduledAt: true, deletionStartedAt: true } });
      if (!user || user.role !== "USER") throw new NotFoundException("USER account not found.");
      if (!user.deletionRequestedAt || !user.deletionScheduledAt || user.deletionStartedAt) throw new ConflictException("This account is not recoverable.");
      await tx.accountRecoveryRequest.updateMany({
        where: { userId, status: "PENDING", expiresAt: { lte: now } },
        data: { status: "EXPIRED", decidedAt: now },
      });
      const pending = await tx.accountRecoveryRequest.findFirst({ where: { userId, status: "PENDING", expiresAt: { gt: now } } });
      if (pending) throw new ConflictException("A recovery request is already pending.");
      const expiresAt = new Date(Math.max(now.getTime(), user.deletionScheduledAt.getTime()) + SEVEN_DAYS);
      const request = await tx.accountRecoveryRequest.create({ data: { userId, createdByAdminId: actor.id, reason: note, expiresAt } });
      await tx.user.update({ where: { id: userId }, data: { deletionPausedUntil: expiresAt } });
      return request;
    });
  }


  async listPendingRecoveryRequests(actor: AuthenticatedUser) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("ADMIN role is required.");
    const rows = await this.prisma.accountRecoveryRequest.findMany({
      where: { status: "PENDING", expiresAt: { gt: new Date() } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: 100,
    });
    const userIds = [...new Set(rows.map(row => row.userId))];
    const users = userIds.length
      ? await this.prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, username: true } })
      : [];
    const names = new Map(users.map(item => [item.id, item.username]));
    return rows.map(row => ({
      id: row.id,
      userId: row.userId,
      username: names.get(row.userId) ?? "(account unavailable)",
      reason: row.reason,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    }));
  }

  async decideRecoveryRequest(actor: AuthenticatedUser, requestId: string, decision: "APPROVED" | "REJECTED") {
    if (actor.role !== "ADMIN") throw new ForbiddenException("ADMIN role is required.");
    const now = new Date();
    return this.prisma.$transaction(async tx => {
      const req = await tx.accountRecoveryRequest.findUnique({ where: { id: requestId } });
      if (!req || req.status !== "PENDING" || req.expiresAt <= now) throw new ConflictException("Recovery request is no longer pending.");
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${req.userId}::uuid FOR UPDATE`;
      const user = await tx.user.findUnique({ where: { id: req.userId }, select: { id: true, role: true, deletionRequestedAt: true, deletionScheduledAt: true, deletionStartedAt: true } });
      if (!user || user.role !== "USER" || !user.deletionRequestedAt || user.deletionStartedAt) throw new ConflictException("Purge has started or the account is no longer recoverable.");
      const updated = await tx.accountRecoveryRequest.updateMany({
        where: { id: requestId, status: "PENDING", expiresAt: { gt: now } },
        data: { status: decision, decidedByAdminId: actor.id, decidedAt: now },
      });
      if (updated.count !== 1) throw new ConflictException("Recovery request was decided concurrently.");
      if (decision === "APPROVED") {
        await tx.user.update({ where: { id: user.id }, data: { deletionRequestedAt: null, deletionScheduledAt: null, deletionPausedUntil: null } });
        await tx.accountDeletionJob.deleteMany({ where: { userId: user.id } });
      } else {
        await tx.user.update({ where: { id: user.id }, data: { deletionPausedUntil: null } });
        await tx.accountDeletionJob.updateMany({ where: { userId: user.id }, data: { status: "PENDING", availableAt: user.deletionScheduledAt ?? now } });
      }
      return { success: true as const, decision, userId: user.id };
    });
  }

  private async expireRecoveryRequests() {
    const now = new Date();
    const rows = await this.prisma.accountRecoveryRequest.findMany({ where: { status: "PENDING", expiresAt: { lte: now } }, take: 50, select: { id: true, userId: true } });
    for (const row of rows) await this.prisma.$transaction(async tx => {
      await tx.accountRecoveryRequest.updateMany({ where: { id: row.id, status: "PENDING", expiresAt: { lte: now } }, data: { status: "EXPIRED", decidedAt: now } });
      await tx.user.updateMany({ where: { id: row.userId, deletionPausedUntil: { lte: now } }, data: { deletionPausedUntil: null } });
      await tx.accountDeletionJob.updateMany({ where: { userId: row.userId, status: { in: ["PENDING", "FAILED"] } }, data: { status: "PENDING", availableAt: now } });
    });
  }

  private async processDeletion() {
    const job = await this.prisma.$transaction(async tx => {
      const rows = await tx.$queryRaw<Array<{ id: string; userId: string }>>`
        SELECT j."id", j."userId" FROM "AccountDeletionJob" j
        WHERE j."availableAt" <= NOW() AND (
          j."status" IN ('PENDING'::"AccountDeletionJobStatus", 'FAILED'::"AccountDeletionJobStatus")
          OR (j."status" = 'PROCESSING'::"AccountDeletionJobStatus" AND j."updatedAt" < NOW() - INTERVAL '10 minutes')
        ) AND j."attemptCount" < ${MAX_PURGE_ATTEMPTS}
        ORDER BY j."availableAt" LIMIT 1 FOR UPDATE SKIP LOCKED`;
      if (!rows[0]) return null;
      const claimed = await tx.accountDeletionJob.update({
        where: { id: rows[0].id },
        data: { status: "PROCESSING" },
        select: { id: true, userId: true, attemptCount: true, updatedAt: true },
      });
      return { ...claimed, leaseUpdatedAt: claimed.updatedAt };
    });
    if (!job) return;
    try {
      const user = await this.prisma.user.findUnique({ where: { id: job.userId }, select: { id: true, role: true, deletionRequestedAt: true, deletionScheduledAt: true, deletionPausedUntil: true, deletionStartedAt: true } });
      if (!user || user.role !== "USER" || !user.deletionRequestedAt || !user.deletionScheduledAt) {
        await this.prisma.accountDeletionJob.deleteMany({ where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt } }); return;
      }
      const now = new Date(), dueAt = user.deletionPausedUntil && user.deletionPausedUntil > now ? user.deletionPausedUntil : user.deletionScheduledAt;
      if (dueAt > now) { await this.prisma.accountDeletionJob.updateMany({ where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt }, data: { status: "PENDING", availableAt: dueAt } }); return; }
      if (!user.deletionStartedAt) {
        const started = await this.prisma.user.updateMany({
          where: {
            id: user.id, role: "USER", deletionStartedAt: null,
            deletionRequestedAt: { not: null }, deletionScheduledAt: { lte: now },
            OR: [{ deletionPausedUntil: null }, { deletionPausedUntil: { lte: now } }],
          },
          data: { deletionStartedAt: now },
        });
        if (started.count !== 1) {
          const latest = await this.prisma.user.findUnique({
            where: { id: user.id },
            select: { deletionRequestedAt: true, deletionScheduledAt: true, deletionPausedUntil: true, deletionStartedAt: true },
          });
          if (!latest?.deletionRequestedAt || !latest.deletionScheduledAt) {
            await this.prisma.accountDeletionJob.deleteMany({ where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt } });
            return;
          }
          if (!latest.deletionStartedAt && latest.deletionPausedUntil && latest.deletionPausedUntil > now) {
            await this.prisma.accountDeletionJob.updateMany({ where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt }, data: { status: "PENDING", availableAt: latest.deletionPausedUntil } });
            return;
          }
          if (!latest.deletionStartedAt) throw new Error("Could not acquire purge start state.");
        }
      }
      await this.prisma.authSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } });
      await this.prisma.user.update({ where: { id: user.id }, data: { avatarMediaAssetId: null } });
      await this.prisma.backgroundPreference.deleteMany({ where: { userId: user.id } });
      const assets = await this.prisma.mediaAsset.findMany({ where: { ownerUserId: user.id, source: "USER_UPLOAD" }, select: { id: true, status: true } });
      const ids = assets.map(a => a.id);
      if (ids.length) {
        await this.prisma.mediaUploadReservation.deleteMany({ where: { OR: [{ userId: user.id }, { assetId: { in: ids } }, { replacesAssetId: { in: ids } }] } });
        const pending = assets.filter(a => a.status !== "DELETED");
        if (pending.length) {
          // A prior user selection may have cancelled a queued media deletion.
          // Account purge clears every reference, so cancelled jobs must be reactivated.
          await this.prisma.mediaDeletionJob.updateMany({
            where: { assetId: { in: pending.map(a => a.id) }, status: "CANCELLED" },
            data: { status: "PENDING", availableAt: now },
          });
          await this.prisma.mediaDeletionJob.createMany({ data: pending.map(a => ({ assetId: a.id, status: "PENDING", availableAt: now })), skipDuplicates: true });
          if (!this.storage.isConfigured()) throw new Error("Object storage is not configured; media is retained pending object deletion.");
          await this.prisma.accountDeletionJob.updateMany({ where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt }, data: { status: "PENDING", availableAt: new Date(now.getTime() + 60_000), lastError: null } });
          return;
        }
        await this.prisma.$transaction(async tx => {
          await tx.mediaUploadReservation.deleteMany({ where: { OR: [{ userId: user.id }, { assetId: { in: ids } }, { replacesAssetId: { in: ids } }] } });
          await tx.mediaAsset.deleteMany({ where: { id: { in: ids }, status: "DELETED" } });
          await tx.accountRecoveryRequest.updateMany({ where: { userId: user.id, status: "PENDING" }, data: { status: "EXPIRED", decidedAt: now } });
          await tx.user.delete({ where: { id: user.id } });
        });
      } else await this.prisma.$transaction(async tx => {
        await tx.accountRecoveryRequest.updateMany({ where: { userId: user.id, status: "PENDING" }, data: { status: "EXPIRED", decidedAt: now } });
        await tx.user.delete({ where: { id: user.id } });
      });
    } catch (error) {
      const failureAttempt = job.attemptCount + 1;
      const terminalFailure = failureAttempt >= MAX_PURGE_ATTEMPTS;
      const update = await this.prisma.accountDeletionJob.updateMany({
        where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt },
        data: {
          status: "FAILED",
          attemptCount: { increment: 1 },
          ...(terminalFailure ? {} : {
            availableAt: new Date(Date.now() + Math.min(2 ** Math.min(failureAttempt, 6), 24) * RETRY),
          }),
          lastError: error instanceof Error ? error.message.slice(0, 1000) : "Purge failed.",
        },
      }).catch(() => ({ count: 0 }));
      if (update.count === 1) {
        if (terminalFailure) {
          this.logger.error(`Account purge job ${job.id} reached ${MAX_PURGE_ATTEMPTS} failed attempts; manual intervention is required.`);
        } else {
          this.logger.warn(`Account purge job ${job.id} failed; retry ${failureAttempt}/${MAX_PURGE_ATTEMPTS} scheduled.`);
        }
      }
    }
  }
}
