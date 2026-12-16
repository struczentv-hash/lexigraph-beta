import { ForbiddenException, BadRequestException, ConflictException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import type { R2PresignedUrlService } from "../storage/r2-presigned-url.service.js";
import { MediaService } from "./media.service.js";
import { MEDIA_LIMITS } from "./media-policy.js";

const user = { id: "user-a", username: "user-a", role: "USER" as const, sessionId: "session-a" };
const otherUserId = "user-b";
const quotaUser = { ...user, id: "11111111-1111-4111-8111-111111111111" };

function createService(overrides: {
  prisma?: Record<string, unknown>;
  storage?: Record<string, unknown>;
} = {}) {
  const prisma = {
    user: { findUnique: vi.fn() },
    mediaAsset: { findUnique: vi.fn() },
    ...overrides.prisma,
  } as unknown as PrismaService;
  const storage = {
    isConfigured: vi.fn(() => true),
    ...overrides.storage,
  } as unknown as R2PresignedUrlService;
  return { service: new MediaService(prisma, storage), prisma, storage };
}


function createQuotaService(options: {
  activeBytes?: number;
  activeBackgrounds?: number;
  replacement?: Record<string, unknown> | null;
} = {}) {
  const tx = {
    mediaUsageMeter: {
      upsert: vi.fn(),
      update: vi.fn(),
    },
    $queryRaw: vi.fn()
      .mockResolvedValueOnce([{ classAOperations: 0, classBOperations: 0 }])
      .mockResolvedValue([]),
    mediaAsset: {
      aggregate: vi.fn()
        .mockResolvedValueOnce({ _sum: { byteSize: 0 } })
        .mockResolvedValueOnce({ _sum: { byteSize: options.activeBytes ?? 0 } }),
      count: vi.fn().mockResolvedValue(options.activeBackgrounds ?? 0),
      findUnique: vi.fn().mockResolvedValue(options.replacement ?? null),
      create: vi.fn().mockImplementation(({ data }) => ({ ...data, createdAt: new Date() })),
    },
    user: { findUnique: vi.fn().mockImplementation((args: { where: { id: string } }) => ({ id: args.where.id, role: "USER" })) },
    mediaUploadReservation: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    mediaUsageMeter: { findUnique: vi.fn().mockResolvedValue({ classAOperations: 1, classBOperations: 0 }) },
  } as unknown as PrismaService;
  const storage = {
    isConfigured: vi.fn(() => true),
    createUploadUrl: vi.fn(() => ({
      url: "https://storage.invalid/presigned",
      method: "PUT" as const,
      headers: { "Content-Type": "image/png" },
      expiresInSeconds: 300,
    })),
  } as unknown as R2PresignedUrlService;
  return { service: new MediaService(prisma, storage), prisma, storage, tx };
}

describe("MediaService authorization and input guards", () => {
  it("rejects zero-byte and over-limit upload intents before database access", async () => {
    const { service, prisma } = createService();
    const base = { category: "AVATAR" as const, contentType: "image/png" as const };
    await expect(service.createUploadIntent(user, { ...base, byteSize: 0 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.createUploadIntent(user, { ...base, byteSize: 4 * 1024 * 1024 + 1 })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("prevents a USER from creating an upload for another account", async () => {
    const { service, prisma } = createService();
    await expect(service.createUploadIntent(user, {
      category: "AVATAR",
      contentType: "image/png",
      byteSize: 1024,
      targetUserId: otherUserId,
    })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.mediaAsset.findUnique).not.toHaveBeenCalled();
  });

  it("prevents a USER from completing another user's pending upload", async () => {
    const asset = {
      id: "asset-a",
      ownerUserId: otherUserId,
      category: "AVATAR",
      source: "USER_UPLOAD",
      status: "PENDING_UPLOAD",
    };
    const { service, prisma, storage } = createService({
      prisma: { mediaAsset: { findUnique: vi.fn().mockResolvedValue(asset) } },
    });
    await expect(service.completeUpload(user, "asset-a")).rejects.toBeInstanceOf(ForbiddenException);
    expect(storage.isConfigured).not.toHaveBeenCalled();
    expect(prisma.mediaAsset.findUnique).toHaveBeenCalledOnce();
  });

  it("rejects unregistered panel keys before reading the selected asset", async () => {
    const { service, prisma } = createService({
      prisma: { user: { findUnique: vi.fn().mockResolvedValue({ id: user.id, role: "USER" }) } },
    });
    await expect(service.upsertBackgroundPreference(user, user.id, {
      scope: "PANEL",
      scopeKey: "custom-panel",
      mediaAssetId: "asset-a",
    })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.mediaAsset.findUnique).not.toHaveBeenCalled();
  });

  it("prevents an ADMIN from changing another ADMIN's background preferences", async () => {
    const admin = { id: "admin-a", username: "admin-a", role: "ADMIN" as const, sessionId: "session-admin" };
    const { service, prisma } = createService({
      prisma: { user: { findUnique: vi.fn().mockResolvedValue({ id: "admin-b", role: "ADMIN" }) } },
    });
    await expect(service.upsertBackgroundPreference(admin, "admin-b", {
      scope: "APPLICATION",
      mediaAssetId: "asset-a",
    })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.mediaAsset.findUnique).not.toHaveBeenCalled();
  });
});
describe("MediaService upload lifecycle guards", () => {
  it("rejects an expired upload reservation and queues the pending object for cleanup", async () => {
    const expiredAsset = {
      id: "expired-asset",
      ownerUserId: user.id,
      category: "AVATAR",
      source: "USER_UPLOAD",
      status: "PENDING_UPLOAD",
      contentType: "image/png",
      uploadReservation: { expiresAt: new Date(0) },
    };
    const tx = {
      mediaAsset: {
        findUnique: vi.fn().mockResolvedValue(expiredAsset),
        update: vi.fn(),
      },
      mediaUploadReservation: { updateMany: vi.fn() },
      mediaDeletionJob: { upsert: vi.fn() },
    };
    const { service } = createService({
      prisma: {
        mediaAsset: { findUnique: vi.fn().mockResolvedValue(expiredAsset) },
        $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
      },
    });

    await expect(service.completeUpload(user, expiredAsset.id)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.mediaAsset.update).toHaveBeenCalledWith({
      where: { id: expiredAsset.id },
      data: { status: "REJECTED" },
    });
    expect(tx.mediaUploadReservation.updateMany).toHaveBeenCalledOnce();
    expect(tx.mediaDeletionJob.upsert).toHaveBeenCalledOnce();
  });

  it("returns a safe public asset for idempotent completion of an active upload", async () => {
    const activeAsset = {
      id: "active-asset",
      ownerUserId: user.id,
      category: "AVATAR",
      source: "USER_UPLOAD",
      status: "ACTIVE",
      visibility: "AUTHENTICATED",
      contentType: "image/png",
      byteSize: 1234,
      width: 12,
      height: 8,
      version: 2,
      publishedAt: null,
      createdAt: new Date("2026-12-16T00:00:00.000Z"),
      objectKey: "user/private/avatar/active-asset",
      sha256: "internal-hash",
      uploadReservation: { id: "internal-reservation" },
    };
    const { service, storage } = createService({
      prisma: { mediaAsset: { findUnique: vi.fn().mockResolvedValue(activeAsset) } },
    });

    const result = await service.completeUpload(user, activeAsset.id);
    expect(result).toMatchObject({ id: activeAsset.id, status: "ACTIVE", version: 2 });
    expect(result).not.toHaveProperty("objectKey");
    expect(result).not.toHaveProperty("sha256");
    expect(result).not.toHaveProperty("uploadReservation");
    expect(storage.createDownloadUrl).toBeUndefined();
  });

  it("rejects selecting an unpublished system avatar", async () => {
    const unpublished = {
      id: "system-avatar",
      ownerUserId: null,
      category: "AVATAR",
      source: "SYSTEM",
      status: "ACTIVE",
      visibility: "PRIVATE",
      publishedAt: null,
    };
    const { service } = createService({
      prisma: {
        user: { findUnique: vi.fn().mockResolvedValue({ id: user.id, role: "USER" }) },
        mediaAsset: { findUnique: vi.fn().mockResolvedValue(unpublished) },
      },
    });

    await expect(service.setAvatar(user, user.id, unpublished.id)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe("MediaService upload quota guards", () => {
  const base = { contentType: "image/png" as const, byteSize: 1024 };

  it("accepts an upload that lands exactly on the 150 MiB account limit", async () => {
    const { service } = createQuotaService({ activeBytes: MEDIA_LIMITS.accountBytes - base.byteSize });
    await expect(service.createUploadIntent(quotaUser, { ...base, category: "AVATAR" }))
      .resolves.toMatchObject({ method: "PUT", assetId: expect.any(String) });
  });

  it("rejects an upload that exceeds the 150 MiB account limit by one byte", async () => {
    const { service } = createQuotaService({ activeBytes: MEDIA_LIMITS.accountBytes - base.byteSize + 1 });
    await expect(service.createUploadIntent(quotaUser, { ...base, category: "AVATAR" }))
      .rejects.toThrow(/150 MB media quota/);
  });

  it("allows the fifth uploaded background but rejects a sixth", async () => {
    const fifth = createQuotaService({ activeBackgrounds: MEDIA_LIMITS.maxBackgrounds - 1 });
    await expect(fifth.service.createUploadIntent(quotaUser, { ...base, category: "BACKGROUND" }))
      .resolves.toMatchObject({ method: "PUT" });

    const sixth = createQuotaService({ activeBackgrounds: MEDIA_LIMITS.maxBackgrounds });
    await expect(sixth.service.createUploadIntent(quotaUser, { ...base, category: "BACKGROUND" }))
      .rejects.toThrow(/up to five uploaded backgrounds/);
  });

  it("credits the replaced image size at quota without deleting the old asset", async () => {
    const replacement = {
      id: "old-background", ownerUserId: quotaUser.id, category: "BACKGROUND",
      status: "ACTIVE", source: "USER_UPLOAD", byteSize: base.byteSize,
    };
    const { service, tx } = createQuotaService({
      activeBytes: MEDIA_LIMITS.accountBytes,
      activeBackgrounds: MEDIA_LIMITS.maxBackgrounds,
      replacement,
    });
    await expect(service.createUploadIntent(quotaUser, {
      ...base, category: "BACKGROUND", replacesAssetId: replacement.id,
    })).resolves.toMatchObject({ method: "PUT" });
    expect(tx.mediaAsset.create).toHaveBeenCalledOnce();
  });
});
