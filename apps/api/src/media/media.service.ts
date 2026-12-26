import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  Inject,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from "@nestjs/common";
import { createHash, randomInt, randomUUID } from "node:crypto";
import { Prisma } from "../generated/prisma/client.js";
import type { AuthenticatedUser } from "../auth/auth.guard.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { MEDIA_OBJECT_STORAGE, type MediaObjectStorage } from "../storage/media-object-storage.js";
import {
  assertManagedMediaObjectKey,
  createSystemMediaObjectKey,
  createUserMediaObjectKey,
} from "../storage/media-object-key.js";
import { verifyImageBuffer } from "./image-validation.js";

import {
  assertCanManageMedia,
  canReadMedia,
  getBackgroundScopeKey,
  isImageContentType,
  MEDIA_LIMITS,
  parseBackgroundSettings,
  type BackgroundScope,
  type ImageContentType,
  type MediaCategory,
} from "./media-policy.js";

class TooManyRequestsException extends HttpException {
  constructor(message: string) {
    super(message, 429);
  }
}

type UploadInput = {
  category: MediaCategory;
  contentType: ImageContentType;
  byteSize: number;
  targetUserId?: string;
  replacesAssetId?: string;
  systemDefault?: boolean;
};

type MediaAssetRecord = {
  id: string;
  ownerUserId: string | null;
  category: MediaCategory;
  source: "USER_UPLOAD" | "SYSTEM";
  status: string;
  visibility: string;
  contentType: string | null;
  byteSize: number | null;
  width: number | null;
  height: number | null;
  version: number;
  publishedAt: Date | null;
  objectKey: string;
};

const SAFE_ASSET_SELECT = {
  id: true,
  ownerUserId: true,
  category: true,
  source: true,
  status: true,
  visibility: true,
  contentType: true,
  byteSize: true,
  width: true,
  height: true,
  version: true,
  publishedAt: true,
  createdAt: true,
} as const;

function publicAsset(asset: Record<string, unknown>) {
  return {
    id: asset.id,
    ownerUserId: asset.ownerUserId,
    category: asset.category,
    source: asset.source,
    status: asset.status,
    visibility: asset.visibility,
    contentType: asset.contentType,
    byteSize: asset.byteSize,
    width: asset.width,
    height: asset.height,
    version: asset.version,
    publishedAt: asset.publishedAt,
    createdAt: asset.createdAt,
  };
}

function utcMonthStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

type ListedMediaObject = { key: string; lastModified: Date };

type ListObjectsPage = {
  objects: ListedMediaObject[];
  isTruncated: boolean;
  nextContinuationToken: string | null;
};

function decodeXmlText(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function parseListObjectsPage(xml: string): ListObjectsPage {
  if (!xml.includes("<ListBucketResult")) {
    throw new Error("Object storage returned an invalid ListObjects response.");
  }
  const objects: ListedMediaObject[] = [];
  for (const match of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const block = match[1] ?? "";
    const keyMatch = block.match(/<Key>([\s\S]*?)<\/Key>/);
    const modifiedMatch = block.match(/<LastModified>([\s\S]*?)<\/LastModified>/);
    if (!keyMatch || !modifiedMatch) {
      throw new Error("Object storage returned an incomplete ListObjects entry.");
    }
    const key = decodeXmlText(keyMatch[1] ?? "");
    const lastModified = new Date(decodeXmlText(modifiedMatch[1] ?? ""));
    if (!key || Number.isNaN(lastModified.getTime())) {
      throw new Error("Object storage returned invalid object metadata.");
    }
    objects.push({ key, lastModified });
  }
  const isTruncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
  const tokenMatch = xml.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/);
  const nextContinuationToken = tokenMatch ? decodeXmlText(tokenMatch[1] ?? "") : null;
  if (isTruncated && !nextContinuationToken) {
    throw new Error("Object storage omitted the next ListObjects continuation token.");
  }
  return { objects, isTruncated, nextContinuationToken };
}

async function readResponseBounded(
  response: Response,
  maxBytes: number,
  onBytesRead?: (totalBytes: number) => void,
): Promise<Buffer> {
  if (!response.body) throw new Error("Object storage returned an empty response.");
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    await response.body.cancel();
    throw new Error("Stored image exceeds the 4 MB file limit.");
  }

  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      onBytesRead?.(total);
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Stored image exceeds the 4 MB file limit.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

@Injectable()
export class MediaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MediaService.name);
  private readonly publishedSystemMediaCache = new Map<string, {
    buffer: Buffer;
    contentType: string;
    etag: string;
    expiresAt: number;
  }>();
  private readonly privateReadGrantCache = new Map<string, {
    buffer: Buffer;
    contentType: string;
    expiresAt: number;
  }>();
  private readonly privateReadGrantInflight = new Map<string, Promise<{
    buffer: Buffer;
    contentType: string;
  }>>();
  private readonly publishedSystemMediaInflight = new Map<string, Promise<{
    buffer: Buffer;
    contentType: string;
    etag: string;
  }>>();
  private maintenanceTimer: ReturnType<typeof setInterval> | undefined;
  private maintenanceRunning = false;
  private orphanSweepPrefixIndex = 0;
  private orphanSweepContinuationToken: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MEDIA_OBJECT_STORAGE) private readonly storage: MediaObjectStorage,
  ) {}

  onModuleInit(): void {
    this.maintenanceTimer = setInterval(() => {
      void this.runMaintenance();
    }, 60_000);
    this.maintenanceTimer.unref?.();
    void this.runMaintenance();
  }

  onModuleDestroy(): void {
    if (this.maintenanceTimer) clearInterval(this.maintenanceTimer);
  }

  async createUploadIntent(actor: AuthenticatedUser, input: UploadInput) {
    if (!this.storage.isConfigured()) {
      throw new ServiceUnavailableException("Media storage is not configured.");
    }
    if (!input || !["AVATAR", "BACKGROUND"].includes(input.category)) {
      throw new BadRequestException("Media category must be AVATAR or BACKGROUND.");
    }
    if (!isImageContentType(input.contentType)) {
      throw new BadRequestException("Only JPEG, PNG, and WebP images are supported.");
    }
    if (!Number.isSafeInteger(input.byteSize) || input.byteSize < 1 || input.byteSize > MEDIA_LIMITS.maxFileBytes) {
      throw new BadRequestException("Image size must be between 1 byte and 4 MB.");
    }

    const systemDefault = input.systemDefault === true;
    if (systemDefault && actor.role !== "ADMIN") {
      throw new ForbiddenException("Only ADMIN can upload system media.");
    }
    if (systemDefault && input.targetUserId) {
      throw new BadRequestException("System media cannot target a user account.");
    }

    const ownerUserId = systemDefault
      ? null
      : input.targetUserId ?? actor.id;
    if (ownerUserId) assertCanManageMedia(actor, ownerUserId);

    const assetId = randomUUID();
    const objectKey = systemDefault
      ? createSystemMediaObjectKey(input.category === "AVATAR" ? "avatars" : "backgrounds", assetId)
      : createUserMediaObjectKey(ownerUserId!, input.category === "AVATAR" ? "avatars" : "backgrounds", assetId);
    const now = new Date();
    const monthStart = utcMonthStart(now);

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.mediaUsageMeter.upsert({
        where: { monthStart },
        create: { monthStart },
        update: {},
      });
      const meterRows = await tx.$queryRaw<Array<{ classAOperations: number; classBOperations: number }>>`
        SELECT "classAOperations", "classBOperations"
        FROM "MediaUsageMeter"
        WHERE "monthStart" = ${monthStart}
        FOR UPDATE
      `;
      const meter = meterRows[0];
      if (!meter || meter.classAOperations >= MEDIA_LIMITS.classAOperations) {
        throw new TooManyRequestsException("The monthly media upload-operation budget is exhausted. New uploads are paused.");
      }

      const globalUsage = await tx.mediaAsset.aggregate({
        where: { status: { not: "DELETED" } },
        _sum: { byteSize: true },
      });
      const storedBytes = globalUsage._sum.byteSize ?? 0;
      if (storedBytes + input.byteSize > MEDIA_LIMITS.globalStorageBytes) {
        throw new TooManyRequestsException("Media uploads are paused because the internal storage safety allocation is full.");
      }

      let quotaCreditBytes = 0;
      let replacement: { id: string; category: MediaCategory; byteSize: number | null } | null = null;
      if (!systemDefault) {
        await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${ownerUserId}::uuid FOR UPDATE`;
        const owner = await tx.user.findUnique({
          where: { id: ownerUserId! },
          select: { id: true, role: true },
        });
        if (!owner) throw new NotFoundException("Target account not found.");
        if (owner.id !== actor.id && owner.role !== "USER") {
          throw new ForbiddenException("ADMIN media operations may target regular USER accounts or the ADMIN's own account.");
        }

        if (input.replacesAssetId) {
          await tx.$queryRaw`SELECT "id" FROM "MediaAsset" WHERE "id" = ${input.replacesAssetId}::uuid FOR UPDATE`;
          const existing = await tx.mediaAsset.findUnique({
            where: { id: input.replacesAssetId },
            select: { id: true, ownerUserId: true, category: true, status: true, source: true, byteSize: true },
          });
          if (
            !existing ||
            existing.ownerUserId !== ownerUserId ||
            existing.source !== "USER_UPLOAD" ||
            existing.status !== "ACTIVE" ||
            existing.category !== input.category
          ) {
            throw new BadRequestException("Replacement target must be an active same-category image owned by the target account.");
          }
          const pendingReplacement = await tx.mediaUploadReservation.findFirst({
            where: {
              replacesAssetId: existing.id,
              status: { in: ["RESERVED", "UPLOADED"] },
              expiresAt: { gt: now },
            },
            select: { id: true },
          });
          if (pendingReplacement) {
            throw new ConflictException("A replacement for this media item is already in progress.");
          }
          replacement = existing;
          quotaCreditBytes = existing.byteSize ?? 0;
        }

        const activeUsage = await tx.mediaAsset.aggregate({
          where: { ownerUserId, source: "USER_UPLOAD", status: "ACTIVE" },
          _sum: { byteSize: true },
        });
        const activeBytes = activeUsage._sum.byteSize ?? 0;
        const reservations = await tx.mediaUploadReservation.findMany({
          where: {
            userId: ownerUserId!,
            status: { in: ["RESERVED", "UPLOADED"] },
            expiresAt: { gt: now },
          },
          select: {
            reservedBytes: true,
            quotaCreditBytes: true,
            asset: { select: { category: true } },
            replacesAsset: { select: { category: true } },
          },
        });
        const outstandingBytes = reservations.reduce(
          (sum, reservation) => sum + reservation.reservedBytes - reservation.quotaCreditBytes,
          0,
        );
        if (activeBytes + outstandingBytes + input.byteSize - quotaCreditBytes > MEDIA_LIMITS.accountBytes) {
          throw new TooManyRequestsException("This account would exceed its 150 MB media quota.");
        }

        const activeBackgrounds = await tx.mediaAsset.count({
          where: { ownerUserId, source: "USER_UPLOAD", category: "BACKGROUND", status: "ACTIVE" },
        });
        const outstandingBackgrounds = reservations.reduce(
          (sum, reservation) =>
            sum +
            (reservation.asset.category === "BACKGROUND" ? 1 : 0) -
            (reservation.replacesAsset?.category === "BACKGROUND" ? 1 : 0),
          0,
        );
        const requestedBackgroundDelta =
          (input.category === "BACKGROUND" ? 1 : 0) -
          (replacement?.category === "BACKGROUND" ? 1 : 0);
        if (activeBackgrounds + outstandingBackgrounds + requestedBackgroundDelta > MEDIA_LIMITS.maxBackgrounds) {
          throw new TooManyRequestsException("Each account may keep up to five uploaded backgrounds.");
        }
      }

      const asset = await tx.mediaAsset.create({
        data: {
          id: assetId,
          ownerUserId,
          category: input.category,
          source: systemDefault ? "SYSTEM" : "USER_UPLOAD",
          status: "PENDING_UPLOAD",
          visibility: systemDefault ? "PRIVATE" : input.category === "AVATAR" ? "AUTHENTICATED" : "PRIVATE",
          objectKey,
          contentType: input.contentType,
          byteSize: input.byteSize,
        },
      });

      if (!systemDefault) {
        await tx.mediaUploadReservation.create({
          data: {
            userId: ownerUserId!,
            assetId,
            replacesAssetId: replacement?.id ?? null,
            reservedBytes: input.byteSize,
            quotaCreditBytes,
            expiresAt: addMinutes(now, MEDIA_LIMITS.uploadReservationMinutes),
          },
        });
      }
      await tx.mediaUsageMeter.update({
        where: { monthStart },
        data: { classAOperations: { increment: 1 } },
      });
      return asset;
    });

    try {
      const signed = this.storage.createUploadUrl(
        created.objectKey,
        input.contentType,
        input.byteSize,
      );
      const currentMeter = await this.prisma.mediaUsageMeter.findUnique({
        where: { monthStart },
        select: { classAOperations: true, classBOperations: true },
      });
      return {
        assetId: created.id,
        url: signed.url,
        method: signed.method,
        headers: signed.headers,
        expiresInSeconds: signed.expiresInSeconds,
        reservationExpiresAt: systemDefault ? addMinutes(now, 30) : addMinutes(now, MEDIA_LIMITS.uploadReservationMinutes),
        budgetWarning:
          (currentMeter?.classAOperations ?? 0) >= MEDIA_LIMITS.classAOperations * MEDIA_LIMITS.warningRatio,
      };
    } catch (error) {
      await this.rejectPendingAsset(assetId, "Upload URL could not be issued.");
      throw error;
    }
  }

  async completeUpload(actor: AuthenticatedUser, assetId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: assetId },
      include: { uploadReservation: true },
    });
    if (!asset) throw new NotFoundException("Media upload not found.");
    if (asset.source === "SYSTEM") {
      if (actor.role !== "ADMIN") throw new ForbiddenException("Only ADMIN can complete system media uploads.");
    } else {
      assertCanManageMedia(actor, asset.ownerUserId!);
    }
    if (asset.status === "ACTIVE") return publicAsset(asset as unknown as Record<string, unknown>);
    if (asset.status !== "PENDING_UPLOAD") throw new ConflictException("This upload is no longer pending.");
    if (asset.source === "USER_UPLOAD" && (!asset.uploadReservation || asset.uploadReservation.expiresAt <= new Date())) {
      await this.rejectPendingAsset(asset.id, "Upload reservation expired.");
      throw new ConflictException("The upload reservation expired. Start a new upload.");
    }
    if (!asset.contentType || !isImageContentType(asset.contentType)) {
      await this.rejectPendingAsset(asset.id, "Upload has no supported declared content type.");
      throw new BadRequestException("The uploaded file type is invalid.");
    }

    let finalObjectKey: string | null = null;
    try {
      await this.consumeOperation("classB");
      const verificationReservation = MEDIA_LIMITS.maxFileBytes + 64 * 1024;
      const sourceUrl = this.storage.createDownloadUrl(asset.objectKey, MEDIA_LIMITS.signedReadSeconds);
      const verificationMonth = await this.reserveTransferBytes(verificationReservation);
      const sourceResponse = await this.fetchReservedResponse(
        sourceUrl,
        verificationReservation,
        verificationMonth,
        "Unable to verify the uploaded object.",
        "Uploaded object was not found.",
      );
      const sourceBuffer = await this.readReservedResponse(
        sourceResponse, MEDIA_LIMITS.maxFileBytes, verificationReservation, verificationMonth,
      );
      if (asset.byteSize !== sourceBuffer.byteLength) {
        throw new Error("Uploaded object size does not match the reserved file size.");
      }
      const verified = await verifyImageBuffer(sourceBuffer, asset.contentType);

      // Finalize to a fresh server-generated key. The browser's original
      // presigned PUT remains a bearer URL until expiry and can be replayed;
      // it must never point at the immutable ACTIVE object.
      const finalId = randomUUID();
      finalObjectKey = asset.source === "SYSTEM"
        ? createSystemMediaObjectKey(asset.category === "AVATAR" ? "avatars" : "backgrounds", finalId)
        : createUserMediaObjectKey(asset.ownerUserId!, asset.category === "AVATAR" ? "avatars" : "backgrounds", finalId);
      await this.consumeOperation("classA", verified.byteSize);
      const finalUpload = this.storage.createUploadUrl(finalObjectKey, verified.contentType, verified.byteSize);
      const finalResponse = await fetch(finalUpload.url, {
        method: finalUpload.method,
        headers: finalUpload.headers,
        body: new Uint8Array(verified.sanitizedBuffer).buffer,
        signal: AbortSignal.timeout(15_000),
      });
      if (!finalResponse.ok) throw new Error("The verified image could not be finalized in object storage.");

      const now = new Date();
      const completed = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "MediaAsset" WHERE "id" = ${asset.id}::uuid FOR UPDATE`;
        const current = await tx.mediaAsset.findUnique({
          where: { id: asset.id },
          include: { uploadReservation: true },
        });
        if (!current || current.status !== "PENDING_UPLOAD") {
          throw new ConflictException("Upload state changed while the image was being verified.");
        }
        if (current.source === "USER_UPLOAD") {
          if (!current.uploadReservation || current.uploadReservation.expiresAt <= now) {
            throw new ConflictException("Upload reservation expired during verification.");
          }
          await tx.mediaUploadReservation.update({
            where: { assetId: asset.id },
            data: { status: "VERIFIED" },
          });
        }

        const active = await tx.mediaAsset.update({
          where: { id: asset.id },
          data: {
            objectKey: finalObjectKey!,
            status: "ACTIVE",
            visibility:
              current.source === "SYSTEM"
                ? "PRIVATE"
                : current.category === "AVATAR"
                  ? "AUTHENTICATED"
                  : "PRIVATE",
            contentType: verified.contentType,
            byteSize: verified.byteSize,
            width: verified.width,
            height: verified.height,
            sha256: verified.sha256,
            verifiedAt: now,
            version: { increment: 1 },
          },
        });

        const assetsToDelete = new Set<string>();
        if (current.source === "USER_UPLOAD" && current.ownerUserId) {
          if (current.category === "AVATAR") {
            const owner = await tx.user.findUnique({
              where: { id: current.ownerUserId },
              select: { avatarMediaAssetId: true },
            });
            await tx.user.update({
              where: { id: current.ownerUserId },
              data: { avatarMediaAssetId: current.id },
            });
            const priorAvatarId = owner?.avatarMediaAssetId;
            if (priorAvatarId && priorAvatarId !== current.id) {
              const priorAvatar = await tx.mediaAsset.findUnique({
                where: { id: priorAvatarId },
                select: { id: true, ownerUserId: true, source: true, status: true },
              });
              if (priorAvatar?.source === "USER_UPLOAD" && priorAvatar.ownerUserId === current.ownerUserId && priorAvatar.status === "ACTIVE") {
                assetsToDelete.add(priorAvatar.id);
              }
            }
          }

          const replacementId = current.uploadReservation?.replacesAssetId;
          if (replacementId) {
            await tx.backgroundPreference.updateMany({
              where: { userId: current.ownerUserId, mediaAssetId: replacementId },
              data: { mediaAssetId: current.id },
            });
            assetsToDelete.add(replacementId);
          }
        }

        for (const oldAssetId of assetsToDelete) {
          await this.queueDeletion(tx, oldAssetId, addHours(now, MEDIA_LIMITS.deletionGraceHours));
        }
        return active;
      });

      // The old presigned URL can only recreate an unreferenced staging object.
      // Cleanup is best-effort; the scheduled ListObjects orphan sweep retries after the signed PUT window closes.
      await this.deleteObjectBestEffort(asset.objectKey);
      return publicAsset(completed as unknown as Record<string, unknown>);
    } catch (error) {
      if (finalObjectKey) await this.deleteObjectBestEffort(finalObjectKey);
      await this.rejectPendingAsset(asset.id, "Image verification/finalization failed.");
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(error instanceof Error ? error.message : "The uploaded image failed verification.");
    }
  }

  async cancelUpload(actor: AuthenticatedUser, assetId: string): Promise<{ success: true }> {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (!asset) return { success: true };
    if (asset.source === "SYSTEM") {
      if (actor.role !== "ADMIN") throw new ForbiddenException("Only ADMIN can cancel system media uploads.");
    } else {
      assertCanManageMedia(actor, asset.ownerUserId!);
    }
    if (asset.status === "PENDING_UPLOAD") await this.rejectPendingAsset(assetId, "Upload was cancelled.");
    return { success: true };
  }

  async getMyMedia(actor: AuthenticatedUser) {
    const [user, assets, preferences, quota] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: actor.id },
        select: {
          id: true,
          username: true,
          avatarMediaAsset: { select: SAFE_ASSET_SELECT },
        },
      }),
      this.prisma.mediaAsset.findMany({
        where: { ownerUserId: actor.id, source: "USER_UPLOAD", status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        select: SAFE_ASSET_SELECT,
      }),
      this.prisma.backgroundPreference.findMany({
        where: { userId: actor.id },
        orderBy: [{ scope: "asc" }, { scopeKey: "asc" }],
        include: { mediaAsset: { select: SAFE_ASSET_SELECT } },
      }),
      this.getQuota(actor.id),
    ]);
    return {
      username: user?.username ?? actor.username,
      avatar: user?.avatarMediaAsset ?? null,
      avatarInitial: (user?.username ?? actor.username).slice(0, 1).toUpperCase(),
      assets,
      preferences: preferences.map((item) => ({
        scope: item.scope,
        scopeKey: item.scopeKey,
        mediaAsset: item.mediaAsset,
        settings: item.settings,
      })),
      quota,
    };
  }

  async getAdminUserMedia(actor: AuthenticatedUser, targetUserId: string) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("ADMIN role is required.");
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        username: true,
        role: true,
        avatarMediaAsset: { select: SAFE_ASSET_SELECT },
      },
    });
    if (!target || target.role !== "USER") throw new NotFoundException("USER account not found.");
    const [assets, preferences, quota] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where: { ownerUserId: targetUserId, source: "USER_UPLOAD", status: { in: ["ACTIVE", "DELETION_QUEUED"] } },
        orderBy: { createdAt: "desc" },
        select: SAFE_ASSET_SELECT,
      }),
      this.prisma.backgroundPreference.findMany({
        where: { userId: targetUserId },
        include: { mediaAsset: { select: SAFE_ASSET_SELECT } },
      }),
      this.getQuota(targetUserId),
    ]);
    return {
      user: target,
      assets,
      preferences: preferences.map((item) => ({
        scope: item.scope,
        scopeKey: item.scopeKey,
        mediaAsset: item.mediaAsset,
        settings: item.settings,
      })),
      quota,
    };
  }

  async listPublishedSystem(category?: MediaCategory) {
    const assets = await this.prisma.mediaAsset.findMany({
      where: {
        source: "SYSTEM",
        status: "ACTIVE",
        visibility: "PUBLIC",
        publishedAt: { not: null },
        ...(category ? { category } : {}),
      },
      orderBy: [{ category: "asc" }, { createdAt: "desc" }],
      select: SAFE_ASSET_SELECT,
    });
    return assets;
  }

  async getAssetReadUrl(actor: AuthenticatedUser, assetId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (!asset || asset.status !== "ACTIVE") throw new NotFoundException("Active media asset not found.");
    if (!canReadMedia(actor, asset as unknown as Parameters<typeof canReadMedia>[1])) {
      throw new ForbiddenException("You cannot read this media asset.");
    }
    return this.signReadUrl(asset);
  }

  async getPublishedSystemReadUrl(assetId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (
      !asset ||
      asset.source !== "SYSTEM" ||
      asset.status !== "ACTIVE" ||
      asset.visibility !== "PUBLIC" ||
      !asset.publishedAt
    ) {
      throw new NotFoundException("Published system media not found.");
    }
    const rawBaseUrl = process.env.API_PUBLIC_BASE_URL?.trim();
    if (!rawBaseUrl) throw new ServiceUnavailableException("API_PUBLIC_BASE_URL is required for public media delivery.");
    let baseUrl: URL;
    try { baseUrl = new URL(rawBaseUrl); } catch { throw new ServiceUnavailableException("API_PUBLIC_BASE_URL is invalid."); }
    if ((baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost") ||
        baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash || !["", "/"].includes(baseUrl.pathname)) {
      throw new ServiceUnavailableException("API_PUBLIC_BASE_URL must be an HTTPS origin.");
    }
    return {
      url: `${baseUrl.origin}/api/media/system/${asset.id}/v${asset.version}`,
      expiresInSeconds: 300,
      version: asset.version,
      cacheControl: "public, max-age=300, must-revalidate",
    };
  }

  async readPublishedSystemAsset(assetId: string, version: number) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (!asset || asset.source !== "SYSTEM" || asset.status !== "ACTIVE" ||
        asset.visibility !== "PUBLIC" || !asset.publishedAt || asset.version !== version ||
        !asset.contentType || !isImageContentType(asset.contentType) ||
        !Number.isSafeInteger(asset.byteSize) || asset.byteSize === null ||
        asset.byteSize < 1 || asset.byteSize > MEDIA_LIMITS.maxFileBytes) {
      throw new NotFoundException("Published system media not found.");
    }
    const cacheKey = `${asset.id}:v${asset.version}`;
    const cached = this.publishedSystemMediaCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached;
    if (cached) this.publishedSystemMediaCache.delete(cacheKey);

    const inFlight = this.publishedSystemMediaInflight.get(cacheKey);
    if (inFlight) return inFlight;

    const pending = (async () => {
      const reservedMonth = await this.reserveTransferBytes(asset.byteSize as number);
      try {
        const sourceUrl = this.storage.createDownloadUrl(asset.objectKey, 60);
        const sourceResponse = await fetch(sourceUrl, { signal: AbortSignal.timeout(15_000) });
        if (!sourceResponse.ok) throw new ServiceUnavailableException("Media object could not be retrieved.");
        const buffer = await readResponseBounded(sourceResponse, asset.byteSize as number);
        if (buffer.byteLength !== asset.byteSize) {
          throw new ServiceUnavailableException("Media object size does not match its verified metadata.");
        }
        const etag = `"${createHash("sha256").update(buffer).digest("hex")}"`;
        const value = { buffer, contentType: asset.contentType as string, etag };
        this.publishedSystemMediaCache.set(cacheKey, { ...value, expiresAt: Date.now() + 5 * 60_000 });
        while (this.publishedSystemMediaCache.size > 32) {
          const oldest = this.publishedSystemMediaCache.keys().next().value;
          if (!oldest) break;
          this.publishedSystemMediaCache.delete(oldest);
        }
        return value;
      } catch (error) {
        await this.refundTransferBytes(reservedMonth, asset.byteSize as number);
        throw error;
      }
    })();
    this.publishedSystemMediaInflight.set(cacheKey, pending);
    try {
      return await pending;
    } finally {
      this.publishedSystemMediaInflight.delete(cacheKey);
    }
  }

  async readMediaGrant(token: string) {
    if (!/^[0-9a-f-]{36}$/i.test(token)) throw new NotFoundException("Media read grant not found or expired.");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const cached = this.privateReadGrantCache.get(tokenHash);
    if (cached && cached.expiresAt > Date.now()) return cached;
    if (cached) this.privateReadGrantCache.delete(tokenHash);

    const pending = this.privateReadGrantInflight.get(tokenHash);
    if (pending) return pending;

    const operation = (async () => {
      const grant = await this.prisma.mediaReadGrant.findUnique({
        where: { tokenHash },
        include: { asset: true },
      });
      if (!grant || grant.expiresAt <= new Date()) {
        throw new NotFoundException("Media read grant not found or expired.");
      }
      if (grant.consumedAt) {
        const replay = this.privateReadGrantCache.get(tokenHash);
        if (replay && replay.expiresAt > Date.now()) return replay;
        throw new NotFoundException("Media read grant not found or expired.");
      }

      const asset = grant.asset;
      if (asset.status !== "ACTIVE" || !asset.contentType || !isImageContentType(asset.contentType) ||
          !Number.isSafeInteger(asset.byteSize) || asset.byteSize === null || asset.byteSize < 1 ||
          asset.byteSize > MEDIA_LIMITS.maxFileBytes) {
        throw new NotFoundException("Media asset is no longer available.");
      }
      const sourceUrl = this.storage.createDownloadUrl(asset.objectKey, 60);
      const sourceResponse = await fetch(sourceUrl, { signal: AbortSignal.timeout(15_000) });
      if (!sourceResponse.ok) throw new ServiceUnavailableException("Media object could not be retrieved.");
      const buffer = await readResponseBounded(sourceResponse, asset.byteSize);
      if (buffer.byteLength !== asset.byteSize) {
        throw new ServiceUnavailableException("Media object size does not match its verified metadata.");
      }

      const claimed = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.mediaReadGrant.updateMany({
          where: { id: grant.id, consumedAt: null, expiresAt: { gt: new Date() } },
          data: { consumedAt: new Date(), fetchedAt: new Date(), actualBytes: buffer.byteLength },
        });
        if (updated.count === 1) {
          const refund = Math.max(0, grant.reservedBytes - buffer.byteLength);
          if (refund > 0) {
            await tx.mediaUsageMeter.updateMany({
              where: { monthStart: grant.monthStart },
              data: { monthlyTransferBytes: { decrement: refund } },
            });
          }
        }
        return updated;
      });
      if (claimed.count !== 1) throw new NotFoundException("Media read grant not found or expired.");

      const result = { buffer, contentType: asset.contentType };
      this.privateReadGrantCache.set(tokenHash, {
        ...result,
        expiresAt: grant.expiresAt.getTime(),
      });
      while (this.privateReadGrantCache.size > 16) {
        const oldest = this.privateReadGrantCache.keys().next().value;
        if (!oldest) break;
        this.privateReadGrantCache.delete(oldest);
      }
      return result;
    })();

    this.privateReadGrantInflight.set(tokenHash, operation);
    try {
      return await operation;
    } finally {
      this.privateReadGrantInflight.delete(tokenHash);
    }
  }

  private async signReadUrl(asset: MediaAssetRecord) {
    const usage = await this.consumeOperation("classB");
    const rawBaseUrl = process.env.API_PUBLIC_BASE_URL?.trim();
    if (!rawBaseUrl) throw new ServiceUnavailableException("API_PUBLIC_BASE_URL is required for metered media delivery.");
    let baseUrl: URL;
    try { baseUrl = new URL(rawBaseUrl); } catch { throw new ServiceUnavailableException("API_PUBLIC_BASE_URL is invalid."); }
    if ((baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost") ||
        baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash || !["", "/"].includes(baseUrl.pathname)) {
      throw new ServiceUnavailableException("API_PUBLIC_BASE_URL must be an HTTPS origin.");
    }
    if (!Number.isSafeInteger(asset.byteSize) || asset.byteSize === null || asset.byteSize < 1 || asset.byteSize > MEDIA_LIMITS.maxFileBytes) {
      throw new ServiceUnavailableException("Verified media byte size is invalid; refusing to issue an unmetered read grant.");
    }
    const readReservationBytes = asset.byteSize + 64 * 1024;
    const now = new Date();
    const token = randomUUID();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const monthStart = utcMonthStart(now);
    const rows = await this.prisma.$transaction(async (tx) => {
      await tx.mediaUsageMeter.upsert({ where: { monthStart }, create: { monthStart }, update: {} });
      const reserved = await tx.$queryRaw<Array<{ monthlyTransferBytes: number }>>`
        UPDATE "MediaUsageMeter"
        SET "monthlyTransferBytes" = "monthlyTransferBytes" + ${readReservationBytes}
        WHERE "monthStart" = ${monthStart}
          AND "monthlyTransferBytes" + ${readReservationBytes} <= ${MEDIA_LIMITS.monthlyTransferBytes}
        RETURNING "monthlyTransferBytes"
      `;
      if (!reserved[0]) throw new TooManyRequestsException("Monthly media transfer allowance is exhausted; media delivery is paused until the next UTC month.");
      await tx.mediaReadGrant.create({
        data: {
          assetId: asset.id,
          tokenHash,
          monthStart,
          reservedBytes: readReservationBytes,
          expiresAt: addMinutes(now, 1),
        },
      });
      return reserved[0];
    });
    return {
      url: `${baseUrl.origin}/api/media/read/${token}`,
      expiresInSeconds: 60,
      version: asset.version,
      cacheControl: "private, no-store",
      budgetWarning: rows.monthlyTransferBytes >= MEDIA_LIMITS.monthlyTransferBytes * MEDIA_LIMITS.warningRatio || usage.warning,
    };
  }

  private async fetchReservedResponse(
    url: string,
    reservedBytes: number,
    monthStart: Date,
    failureMessage: string,
    notFoundMessage?: string,
  ): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    } catch (error) {
      await this.refundTransferBytes(monthStart, reservedBytes);
      throw error;
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      await this.refundTransferBytes(monthStart, reservedBytes);
      throw new Error(response.status === 404 && notFoundMessage ? notFoundMessage : failureMessage);
    }
    return response;
  }

  private async readReservedResponse(
    response: Response,
    maxBytes: number,
    reservedBytes: number,
    monthStart: Date,
  ): Promise<Buffer> {
    let bytesRead = 0;
    try {
      return await readResponseBounded(response, maxBytes, (totalBytes) => {
        bytesRead = totalBytes;
      });
    } finally {
      await this.refundTransferBytes(monthStart, reservedBytes - bytesRead);
    }
  }

  private async reserveTransferBytes(byteCount: number): Promise<Date> {
    if (!Number.isSafeInteger(byteCount) || byteCount < 1 || byteCount > MEDIA_LIMITS.maxFileBytes + 64 * 1024) {
      throw new ServiceUnavailableException("Media transfer reservation is invalid.");
    }
    const monthStart = utcMonthStart(new Date());
    await this.prisma.$transaction(async (tx) => {
      await tx.mediaUsageMeter.upsert({ where: { monthStart }, create: { monthStart }, update: {} });
      const rows = await tx.$queryRaw<Array<{ monthlyTransferBytes: number }>>`
        UPDATE "MediaUsageMeter"
        SET "monthlyTransferBytes" = "monthlyTransferBytes" + ${byteCount}
        WHERE "monthStart" = ${monthStart}
          AND "monthlyTransferBytes" + ${byteCount} <= ${MEDIA_LIMITS.monthlyTransferBytes}
        RETURNING "monthlyTransferBytes"
      `;
      if (!rows[0]) throw new TooManyRequestsException("Monthly media transfer allowance is exhausted; media delivery is paused until the next UTC month.");
    });
    return monthStart;
  }

  private async refundTransferBytes(monthStart: Date, byteCount: number): Promise<void> {
    if (!Number.isSafeInteger(byteCount) || byteCount < 1) return;
    await this.prisma.mediaUsageMeter.updateMany({
      where: { monthStart },
      data: { monthlyTransferBytes: { decrement: byteCount } },
    });
  }

  async setAvatar(actor: AuthenticatedUser, targetUserId: string, mediaAssetId: string | null) {
    assertCanManageMedia(actor, targetUserId);
    const result = await this.setAvatarForOwner(actor, targetUserId, mediaAssetId);
    return result;
  }

  private async setAvatarForOwner(actor: AuthenticatedUser, targetUserId: string, mediaAssetId: string | null) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });
    if (!target) throw new NotFoundException("Target account not found.");
    if (target.role === "ADMIN" && target.id !== actor.id) {
      throw new ForbiddenException("The ADMIN account's media cannot be changed by another account.");
    }
    if (mediaAssetId === null) {
      await this.prisma.user.update({
        where: { id: targetUserId },
        data: { avatarMediaAssetId: null },
      });
      return { avatar: null };
    }
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: mediaAssetId } });
    if (!asset || asset.category !== "AVATAR" || asset.status !== "ACTIVE") {
      throw new BadRequestException("Select an active avatar image.");
    }
    const usable = asset.source === "SYSTEM"
      ? asset.visibility === "PUBLIC" && asset.publishedAt !== null
      : asset.ownerUserId === targetUserId;
    if (!usable) throw new ForbiddenException("This avatar is not available to the target account.");
    await this.prisma.user.update({
      where: { id: targetUserId },
      data: { avatarMediaAssetId: asset.id },
    });
    return { avatar: publicAsset(asset as unknown as Record<string, unknown>) };
  }

  private async resolveBackgroundScopeKey(
    targetUserId: string,
    scope: BackgroundScope,
    rawScopeKey?: string,
  ): Promise<string> {
    const scopeKey = await this.resolveBackgroundScopeKey(targetUserId, scope, rawScopeKey);
    const match = scopeKey.match(/^GRAPH_CANVAS:([0-9a-f-]{36})$/i);
    if (match) {
      const workspace = await this.prisma.workspace.findFirst({
        where: { id: match[1], userId: targetUserId },
        select: { id: true },
      });
      if (!workspace) {
        throw new BadRequestException("The selected Graph background Workspace is invalid or is not owned by this account.");
      }
    }
    return scopeKey;
  }

  async upsertBackgroundPreference(
    actor: AuthenticatedUser,
    targetUserId: string,
    input: {
      scope: BackgroundScope;
      scopeKey?: string;
      mediaAssetId: string;
      settings?: unknown;
    },
  ) {
    assertCanManageMedia(actor, targetUserId);
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });
    if (!target) throw new NotFoundException("Target account not found.");
    if (target.role === "ADMIN" && target.id !== actor.id) {
      throw new ForbiddenException("The ADMIN account's media cannot be changed by another account.");
    }
    const scopeKey = await this.resolveBackgroundScopeKey(targetUserId, input.scope, input.scopeKey);
    const settings = parseBackgroundSettings(input.settings);
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: input.mediaAssetId } });
    if (!asset || asset.category !== "BACKGROUND" || asset.status !== "ACTIVE") {
      throw new BadRequestException("Select an active background image.");
    }
    const usable = asset.source === "SYSTEM"
      ? asset.visibility === "PUBLIC" && asset.publishedAt !== null
      : asset.ownerUserId === targetUserId;
    if (!usable) throw new ForbiddenException("This background is not available to the target account.");
    const preference = await this.prisma.backgroundPreference.upsert({
      where: { userId_scope_scopeKey: { userId: targetUserId, scope: input.scope, scopeKey } },
      create: {
        userId: targetUserId,
        scope: input.scope,
        scopeKey,
        mediaAssetId: asset.id,
        settings: settings as Prisma.InputJsonValue,
      },
      update: {
        mediaAssetId: asset.id,
        settings: settings as Prisma.InputJsonValue,
      },
      include: { mediaAsset: { select: SAFE_ASSET_SELECT } },
    });
    return {
      scope: preference.scope,
      scopeKey: preference.scopeKey,
      mediaAsset: preference.mediaAsset,
      settings: preference.settings,
    };
  }

  async deleteBackgroundPreference(
    actor: AuthenticatedUser,
    targetUserId: string,
    scope: BackgroundScope,
    rawScopeKey?: string,
  ): Promise<{ success: true }> {
    assertCanManageMedia(actor, targetUserId);
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });
    if (!target) throw new NotFoundException("Target account not found.");
    if (target.role === "ADMIN" && target.id !== actor.id) {
      throw new ForbiddenException("The ADMIN account's media cannot be changed by another account.");
    }
    const scopeKey = getBackgroundScopeKey(scope, rawScopeKey);
    await this.prisma.backgroundPreference.deleteMany({
      where: { userId: targetUserId, scope, scopeKey },
    });
    return { success: true };
  }

  async shuffleBackground(
    actor: AuthenticatedUser,
    targetUserId: string,
    scope: BackgroundScope,
    rawScopeKey?: string,
  ) {
    assertCanManageMedia(actor, targetUserId);
    const scopeKey = await this.resolveBackgroundScopeKey(targetUserId, scope, rawScopeKey);
    const [owned, system] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where: { ownerUserId: targetUserId, source: "USER_UPLOAD", category: "BACKGROUND", status: "ACTIVE" },
        select: { id: true },
      }),
      this.prisma.mediaAsset.findMany({
        where: { source: "SYSTEM", category: "BACKGROUND", status: "ACTIVE", visibility: "PUBLIC", publishedAt: { not: null } },
        select: { id: true },
      }),
    ]);
    const candidates = [...owned, ...system];
    if (candidates.length === 0) throw new NotFoundException("No background images are available to shuffle.");
    const selected = candidates[randomInt(candidates.length)];
    return this.upsertBackgroundPreference(actor, targetUserId, {
      scope,
      scopeKey,
      mediaAssetId: selected.id,
    });
  }

  async deleteAsset(actor: AuthenticatedUser, assetId: string): Promise<{ success: true; deletionEligibleAt: Date | null }> {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (!asset) throw new NotFoundException("Media asset not found.");
    if (asset.source !== "USER_UPLOAD" || !asset.ownerUserId) {
      throw new ForbiddenException("System media is curated separately and cannot be deleted through a user media action.");
    }
    assertCanManageMedia(actor, asset.ownerUserId);
    if (asset.status === "DELETION_QUEUED") {
      return { success: true, deletionEligibleAt: asset.deletionEligibleAt };
    }
    if (asset.status !== "ACTIVE") throw new ConflictException("Only active media can be deleted.");
    const eligibleAt = addHours(new Date(), MEDIA_LIMITS.deletionGraceHours);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.updateMany({
        where: { id: asset.ownerUserId!, avatarMediaAssetId: asset.id },
        data: { avatarMediaAssetId: null },
      });
      await tx.backgroundPreference.deleteMany({
        where: { userId: asset.ownerUserId!, mediaAssetId: asset.id },
      });
      await this.queueDeletion(tx, asset.id, eligibleAt);
    });
    return { success: true, deletionEligibleAt: eligibleAt };
  }

  async promoteAdminUploadToSystem(actor: AuthenticatedUser, assetId: string) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("ADMIN role is required.");
    const source = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (
      !source ||
      source.source !== "USER_UPLOAD" ||
      source.ownerUserId !== actor.id ||
      source.status !== "ACTIVE" ||
      !source.contentType ||
      !isImageContentType(source.contentType)
    ) {
      throw new ForbiddenException("Only an active image uploaded by this ADMIN can be promoted to the system library.");
    }

    const id = randomUUID();
    const objectKey = createSystemMediaObjectKey(
      source.category === "AVATAR" ? "avatars" : "backgrounds",
      id,
    );
    let createdDraft = false;
    try {
      await this.consumeOperation("classB");
      const verificationReservation = MEDIA_LIMITS.maxFileBytes;
      const sourceUrl = this.storage.createDownloadUrl(source.objectKey, MEDIA_LIMITS.signedReadSeconds);
      const verificationMonth = await this.reserveTransferBytes(verificationReservation);
      const sourceResponse = await this.fetchReservedResponse(
        sourceUrl,
        verificationReservation,
        verificationMonth,
        "The source image could not be read for system publication.",
      );
      const sourceBuffer = await this.readReservedResponse(
        sourceResponse, MEDIA_LIMITS.maxFileBytes, verificationReservation, verificationMonth,
      );
      if (source.byteSize !== sourceBuffer.byteLength) {
        throw new Error("Source image size does not match its verified metadata.");
      }
      const verified = await verifyImageBuffer(sourceBuffer, source.contentType);

      await this.prisma.mediaAsset.create({
        data: {
          id,
          ownerUserId: null,
          category: source.category,
          source: "SYSTEM",
          status: "PENDING_UPLOAD",
          visibility: "PRIVATE",
          objectKey,
          contentType: verified.contentType,
          byteSize: verified.byteSize,
        },
      });
      createdDraft = true;

      await this.consumeOperation("classA", verified.byteSize);
      const upload = this.storage.createUploadUrl(objectKey, verified.contentType, verified.byteSize);
      const uploadResponse = await fetch(upload.url, {
        method: upload.method,
        headers: upload.headers,
        body: new Uint8Array(verified.sanitizedBuffer).buffer,
        signal: AbortSignal.timeout(15_000),
      });
      if (!uploadResponse.ok) throw new Error("The system-library copy could not be stored.");

      const active = await this.prisma.mediaAsset.update({
        where: { id },
        data: {
          status: "ACTIVE",
          contentType: verified.contentType,
          byteSize: verified.byteSize,
          width: verified.width,
          height: verified.height,
          sha256: verified.sha256,
          verifiedAt: new Date(),
          version: { increment: 1 },
        },
      });
      return publicAsset(active as unknown as Record<string, unknown>);
    } catch (error) {
      if (createdDraft) await this.rejectPendingAsset(id, "System media promotion failed.");
      else await this.deleteObjectBestEffort(objectKey);
      if (error instanceof HttpException) throw error;
      throw new BadRequestException(error instanceof Error ? error.message : "Unable to promote this media asset.");
    }
  }

  async publishSystemAsset(actor: AuthenticatedUser, assetId: string) {
    if (actor.role !== "ADMIN") throw new ForbiddenException("ADMIN role is required.");
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (!asset || asset.source !== "SYSTEM" || asset.status !== "ACTIVE") {
      throw new NotFoundException("Verified system media draft not found.");
    }
    const published = await this.prisma.mediaAsset.update({
      where: { id: asset.id },
      data: {
        visibility: "PUBLIC",
        publishedAt: new Date(),
        version: { increment: 1 },
      },
    });
    return publicAsset(published as unknown as Record<string, unknown>);
  }

  private async getQuota(userId: string) {
    const now = new Date();
    const [active, reservations, backgrounds] = await Promise.all([
      this.prisma.mediaAsset.aggregate({
        where: { ownerUserId: userId, source: "USER_UPLOAD", status: "ACTIVE" },
        _sum: { byteSize: true },
      }),
      this.prisma.mediaUploadReservation.findMany({
        where: { userId, status: { in: ["RESERVED", "UPLOADED"] }, expiresAt: { gt: now } },
        select: {
          reservedBytes: true,
          quotaCreditBytes: true,
          asset: { select: { category: true } },
          replacesAsset: { select: { category: true } },
        },
      }),
      this.prisma.mediaAsset.count({
        where: { ownerUserId: userId, source: "USER_UPLOAD", category: "BACKGROUND", status: "ACTIVE" },
      }),
    ]);
    const activeBytes = active._sum.byteSize ?? 0;
    const reservedBytes = reservations.reduce(
      (sum, reservation) => sum + reservation.reservedBytes - reservation.quotaCreditBytes,
      0,
    );
    const pendingBackgrounds = reservations.reduce(
      (sum, reservation) =>
        sum +
        (reservation.asset.category === "BACKGROUND" ? 1 : 0) -
        (reservation.replacesAsset?.category === "BACKGROUND" ? 1 : 0),
      0,
    );
    return {
      usedBytes: activeBytes,
      reservedBytes,
      projectedBytes: activeBytes + reservedBytes,
      limitBytes: MEDIA_LIMITS.accountBytes,
      remainingBytes: Math.max(0, MEDIA_LIMITS.accountBytes - activeBytes - reservedBytes),
      backgroundsUsed: backgrounds,
      backgroundsReserved: pendingBackgrounds,
      backgroundLimit: MEDIA_LIMITS.maxBackgrounds,
    };
  }

  private async consumeOperation(kind: "classA" | "classB", additionalStorageBytes = 0) {
    const now = new Date();
    const monthStart = utcMonthStart(now);
    if (kind === "classB" && additionalStorageBytes === 0) {
      await this.prisma.mediaUsageMeter.upsert({
        where: { monthStart },
        create: { monthStart },
        update: {},
      });
      const rows = await this.prisma.$queryRaw<Array<{ classBOperations: number }>>`
        UPDATE "MediaUsageMeter"
        SET "classBOperations" = "classBOperations" + 1
        WHERE "monthStart" = ${monthStart}
          AND "classBOperations" < ${MEDIA_LIMITS.classBOperations}
        RETURNING "classBOperations"
      `;
      const row = rows[0];
      if (!row) {
        throw new TooManyRequestsException("The monthly media read/upload-operation safety budget is exhausted.");
      }
      return {
        classAOperations: 0,
        classBOperations: row.classBOperations,
        warning: row.classBOperations >= MEDIA_LIMITS.classBOperations * MEDIA_LIMITS.warningRatio,
      };
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.mediaUsageMeter.upsert({
        where: { monthStart },
        create: { monthStart },
        update: {},
      });
      const rows = await tx.$queryRaw<Array<{ classAOperations: number; classBOperations: number }>>`
        SELECT "classAOperations", "classBOperations"
        FROM "MediaUsageMeter"
        WHERE "monthStart" = ${monthStart}
        FOR UPDATE
      `;
      const row = rows[0];
      if (!row) throw new ServiceUnavailableException("Media usage meter is unavailable.");
      if (additionalStorageBytes > 0) {
        const globalUsage = await tx.mediaAsset.aggregate({
          where: { status: { not: "DELETED" } },
          _sum: { byteSize: true },
        });
        const storedBytes = globalUsage._sum.byteSize ?? 0;
        if (storedBytes + additionalStorageBytes > MEDIA_LIMITS.globalStorageBytes) {
          throw new TooManyRequestsException("Media verification is paused because there is not enough temporary storage headroom to finalize the image safely.");
        }
      }
      const field = kind === "classA" ? "classAOperations" : "classBOperations";
      const limit = kind === "classA" ? MEDIA_LIMITS.classAOperations : MEDIA_LIMITS.classBOperations;
      const current = row[field];
      if (current >= limit) {
        throw new TooManyRequestsException("The monthly media read/upload-operation safety budget is exhausted.");
      }
      const updated = await tx.mediaUsageMeter.update({
        where: { monthStart },
        data: kind === "classA"
          ? { classAOperations: { increment: 1 } }
          : { classBOperations: { increment: 1 } },
      });
      return {
        classAOperations: updated.classAOperations,
        classBOperations: updated.classBOperations,
        warning:
          (kind === "classA" ? updated.classAOperations : updated.classBOperations) >= limit * MEDIA_LIMITS.warningRatio,
      };
    });
  }

  private async deleteObjectBestEffort(objectKey: string): Promise<void> {
    try {
      const url = this.storage.createDeleteUrl(objectKey, MEDIA_LIMITS.signedReadSeconds);
      const response = await fetch(url, {
        method: "DELETE",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok && response.status !== 404) {
        this.logger.warn("Media staging-object cleanup was deferred.");
      }
    } catch {
      this.logger.warn("Media staging-object cleanup was deferred.");
    }
  }

  private async rejectPendingAsset(assetId: string, safeReason: string) {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const asset = await tx.mediaAsset.findUnique({ where: { id: assetId } });
      if (!asset || asset.status !== "PENDING_UPLOAD") return;
      await tx.mediaAsset.update({
        where: { id: assetId },
        data: { status: "REJECTED" },
      });
      await tx.mediaUploadReservation.updateMany({
        where: { assetId, status: { in: ["RESERVED", "UPLOADED"] } },
        data: { status: "FAILED" },
      });
      await tx.mediaDeletionJob.upsert({
        where: { assetId },
        create: { assetId, status: "PENDING", availableAt: now, lastError: safeReason },
        update: { status: "PENDING", availableAt: now, attemptCount: 0, lastError: safeReason },
      });
    });
  }

  private async queueDeletion(tx: Prisma.TransactionClient, assetId: string, eligibleAt: Date) {
    await tx.mediaAsset.update({
      where: { id: assetId },
      data: { status: "DELETION_QUEUED", deletionEligibleAt: eligibleAt },
    });
    await tx.mediaDeletionJob.upsert({
      where: { assetId },
      create: { assetId, status: "PENDING", availableAt: eligibleAt },
      update: { status: "PENDING", availableAt: eligibleAt, attemptCount: 0, lastError: null },
    });
  }

  private async runMaintenance() {
    if (this.maintenanceRunning) return;
    this.maintenanceRunning = true;
    try {
      await this.expireUploadReservations();
      if (this.storage.isConfigured()) {
        await this.processDeletionQueue();
        await this.sweepOrphanedStagingObjects();
      }
    } catch {
      this.logger.warn("Media maintenance did not finish; pending work will be retried.");
    } finally {
      this.maintenanceRunning = false;
    }
  }

  private async expireUploadReservations() {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const expiredReadGrants = await tx.$queryRaw<Array<{ monthStart: Date; reservedBytes: number }>>`
        DELETE FROM "MediaReadGrant"
        WHERE "expiresAt" <= ${now}
          AND "consumedAt" IS NULL
        RETURNING "monthStart", "reservedBytes"
      `;
      const byMonth = new Map<number, { monthStart: Date; bytes: number }>();
      for (const grant of expiredReadGrants) {
        const key = grant.monthStart.getTime();
        const group = byMonth.get(key) ?? { monthStart: grant.monthStart, bytes: 0 };
        group.bytes += grant.reservedBytes;
        byMonth.set(key, group);
      }
      for (const group of byMonth.values()) {
        await tx.mediaUsageMeter.updateMany({
          where: { monthStart: group.monthStart },
          data: { monthlyTransferBytes: { decrement: group.bytes } },
        });
      }
    });
    await this.prisma.mediaReadGrant.deleteMany({ where: { consumedAt: { lt: addHours(now, -24) } } });
    const expired = await this.prisma.mediaUploadReservation.findMany({
      where: {
        status: { in: ["RESERVED", "UPLOADED"] },
        expiresAt: { lte: now },
      },
      take: 25,
      select: { assetId: true },
    });
    for (const reservation of expired) {
      await this.rejectPendingAsset(reservation.assetId, "Upload reservation expired.");
    }

    const staleSystemDrafts = await this.prisma.mediaAsset.findMany({
      where: {
        source: "SYSTEM",
        status: "PENDING_UPLOAD",
        createdAt: { lte: addMinutes(now, -30) },
      },
      take: 10,
      select: { id: true },
    });
    for (const draft of staleSystemDrafts) {
      await this.rejectPendingAsset(draft.id, "System media upload expired.");
    }
  }

  private async sweepOrphanedStagingObjects() {
    const now = new Date();
    const monthStart = utcMonthStart(now);
    await this.prisma.mediaUsageMeter.upsert({
      where: { monthStart },
      create: { monthStart },
      update: {},
    });
    // A conditional DB claim survives restarts and prevents multiple API
    // instances from launching the daily sweep concurrently. Failed attempts
    // are throttled too, avoiding repeated Class A requests on bad credentials.
    const claim = await this.prisma.$queryRaw<Array<{ id: string }>>`
      UPDATE "MediaUsageMeter"
      SET "lastOrphanSweepAt" = ${now}
      WHERE "monthStart" = ${monthStart}
        AND (
          "lastOrphanSweepAt" IS NULL
          OR "lastOrphanSweepAt" <= ${new Date(now.getTime() - MEDIA_LIMITS.stagingOrphanSweepIntervalMinutes * 60_000)}
        )
      RETURNING "id"
    `;
    if (!claim.length) return;
    const prefixes = ["users/", "system/"] as const;
    // DELETED rows are deliberately excluded: a still-valid staging PUT URL
    // can recreate an object after its deletion job has completed.
    const referencedRows = await this.prisma.mediaAsset.findMany({
      where: { status: { not: "DELETED" } },
      select: { objectKey: true },
    });
    const referencedKeys = new Set(referencedRows.map((row) => row.objectKey));
    const olderThan = Date.now() - MEDIA_LIMITS.stagingOrphanGraceMinutes * 60_000;
    let pagesProcessed = 0;

    while (pagesProcessed < MEDIA_LIMITS.orphanSweepMaxPagesPerRun) {
      const prefix = prefixes[this.orphanSweepPrefixIndex]!;
      await this.consumeOperation("classA");
      const listUrl = this.storage.createListObjectsUrl(
        prefix,
        this.orphanSweepContinuationToken ?? undefined,
        1000,
        180,
      );
      const listReservation = 512 * 1024;
      const listMonth = await this.reserveTransferBytes(listReservation);
      let listBytesAccounted = false;
      let page: ListObjectsPage;
      try {
        const response = await fetch(listUrl, { signal: AbortSignal.timeout(15_000) });
        if (!response.ok) throw new Error("Object storage orphan listing failed.");
        const body = await response.arrayBuffer();
        const actualBytes = body.byteLength;
        if (actualBytes > listReservation) {
          await this.reserveTransferBytes(actualBytes - listReservation);
        } else {
          await this.refundTransferBytes(listMonth, listReservation - actualBytes);
        }
        listBytesAccounted = true;
        page = parseListObjectsPage(new TextDecoder().decode(body));
      } finally {
        if (!listBytesAccounted) await this.refundTransferBytes(listMonth, listReservation);
      }

      for (const object of page.objects) {
        if (object.lastModified.getTime() > olderThan || referencedKeys.has(object.key)) continue;
        try {
          assertManagedMediaObjectKey(object.key);
          const deleteUrl = this.storage.createDeleteUrl(object.key, MEDIA_LIMITS.signedReadSeconds);
          const deleted = await fetch(deleteUrl, {
            method: "DELETE",
            signal: AbortSignal.timeout(15_000),
          });
          if (!deleted.ok && deleted.status !== 404) {
            this.logger.warn("An orphaned staging object could not be deleted; it will be retried.");
          }
        } catch {
          this.logger.warn("An orphaned staging object could not be deleted; it will be retried.");
        }
      }

      pagesProcessed += 1;
      if (page.isTruncated) {
        this.orphanSweepContinuationToken = page.nextContinuationToken;
      } else {
        this.orphanSweepContinuationToken = null;
        this.orphanSweepPrefixIndex = (this.orphanSweepPrefixIndex + 1) % prefixes.length;
        if (this.orphanSweepPrefixIndex === 0) break;
      }
    }
  }

  private async processDeletionQueue() {
    const claimed = await this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; assetId: string; attemptCount: number }>>`
        SELECT "id", "assetId", "attemptCount"
        FROM "MediaDeletionJob"
        WHERE (
            "status" IN ('PENDING'::"MediaDeletionJobStatus", 'FAILED'::"MediaDeletionJobStatus")
            AND "availableAt" <= NOW()
          )
          OR (
            "status" = 'PROCESSING'::"MediaDeletionJobStatus"
            AND "updatedAt" < NOW() - INTERVAL '10 minutes'
          )
        ORDER BY "availableAt" ASC
        LIMIT 5
        FOR UPDATE SKIP LOCKED
      `;
      const claims: Array<{ id: string; assetId: string; attemptCount: number; leaseUpdatedAt: Date }> = [];
      for (const row of rows) {
        const claimedJob = await tx.mediaDeletionJob.update({
          where: { id: row.id },
          data: { status: "PROCESSING", attemptCount: { increment: 1 } },
          select: { id: true, assetId: true, attemptCount: true, updatedAt: true },
        });
        claims.push({ ...claimedJob, leaseUpdatedAt: claimedJob.updatedAt });
      }
      return claims;
    });

    for (const job of claimed) {
      try {
        const asset = await this.prisma.mediaAsset.findUnique({ where: { id: job.assetId } });
        if (!asset || asset.status === "DELETED") {
          await this.prisma.mediaDeletionJob.updateMany({
            where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt },
            data: { status: "COMPLETED", lastError: null, updatedAt: new Date() },
          });
          continue;
        }
        const [avatarReference, backgroundReference] = await Promise.all([
          this.prisma.user.findFirst({ where: { avatarMediaAssetId: asset.id }, select: { id: true } }),
          this.prisma.backgroundPreference.findFirst({ where: { mediaAssetId: asset.id }, select: { id: true } }),
        ]);
        if (avatarReference || backgroundReference) {
          await this.prisma.mediaDeletionJob.updateMany({
            where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt },
            data: { status: "FAILED", availableAt: addHours(new Date(), 1), lastError: "Asset is still referenced; deletion was deferred.", updatedAt: new Date() },
          });
          continue;
        }
        const url = this.storage.createDeleteUrl(asset.objectKey, MEDIA_LIMITS.signedReadSeconds);
        const response = await fetch(url, { method: "DELETE", signal: AbortSignal.timeout(15_000) });
        if (!response.ok && response.status !== 404) {
          throw new Error("Object storage deletion failed.");
        }
        const now = new Date();
        await this.prisma.$transaction(async (tx) => {
          const fenced = await tx.mediaDeletionJob.updateMany({
            where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt },
            data: { status: "COMPLETED", lastError: null, updatedAt: new Date() },
          });
          if (fenced.count !== 1) return;
          await tx.mediaAsset.update({
            where: { id: asset.id },
            data: { status: "DELETED", deletedAt: now },
          });
        });
      } catch {
        const attempt = job.attemptCount + 1;
        const backoffHours = Math.min(2 ** Math.min(attempt, 5), 24);
        await this.prisma.mediaDeletionJob.updateMany({
          where: { id: job.id, status: "PROCESSING", updatedAt: job.leaseUpdatedAt },
          data: {
            status: "FAILED",
            availableAt: addHours(new Date(), backoffHours),
            lastError: "Object deletion failed; retry is scheduled.",
            updatedAt: new Date(),
          },
        }).catch(() => undefined);
      }
    }
  }
}
