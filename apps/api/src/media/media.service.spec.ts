import { ForbiddenException, BadRequestException, ConflictException } from "@nestjs/common";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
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
  afterEach(() => vi.unstubAllGlobals());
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


describe("MediaService verified upload completion", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("verifies staging bytes and activates only a fresh immutable final object", async () => {
    const png = await sharp({
      create: { width: 8, height: 6, channels: 3, background: "#123456" },
    }).png().toBuffer();
    const assetId = "22222222-2222-4222-8222-222222222222";
    const stagingKey = `users/${quotaUser.id}/avatars/${assetId}`;
    const asset = {
      id: assetId,
      ownerUserId: quotaUser.id,
      category: "AVATAR",
      source: "USER_UPLOAD",
      status: "PENDING_UPLOAD",
      visibility: "AUTHENTICATED",
      objectKey: stagingKey,
      contentType: "image/png",
      byteSize: png.byteLength,
      version: 1,
      uploadReservation: {
        expiresAt: new Date(Date.now() + 60_000),
        replacesAssetId: null,
      },
    };
    const activeAsset = {
      ...asset,
      status: "ACTIVE",
      byteSize: png.byteLength,
      width: 8,
      height: 6,
      sha256: "a".repeat(64),
      verifiedAt: new Date(),
      version: 2,
      createdAt: new Date(),
    };
    const meterTx = {
      mediaUsageMeter: {
        upsert: vi.fn(),
        update: vi.fn().mockResolvedValue({ classAOperations: 1, classBOperations: 1 }),
      },
      $queryRaw: vi.fn().mockResolvedValue([{ classAOperations: 0, classBOperations: 1 }]),
      mediaAsset: { aggregate: vi.fn().mockResolvedValue({ _sum: { byteSize: 0 } }) },
    };
    const completionTx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      mediaAsset: {
        findUnique: vi.fn().mockResolvedValue(asset),
        update: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => ({ ...activeAsset, ...data, version: 2, createdAt: new Date() })),
      },
      mediaUploadReservation: { update: vi.fn() },
      user: {
        findUnique: vi.fn().mockResolvedValue({ avatarMediaAssetId: null }),
        update: vi.fn(),
      },
      backgroundPreference: { updateMany: vi.fn() },
      mediaDeletionJob: { upsert: vi.fn() },
    };
    let transactionIndex = 0;
    const prisma = {
      mediaAsset: { findUnique: vi.fn().mockResolvedValue(asset) },
      mediaUsageMeter: { upsert: vi.fn() },
      $queryRaw: vi.fn().mockResolvedValue([{ classBOperations: 1 }]),
      $transaction: vi.fn(async (callback: (client: unknown) => unknown) => {
        transactionIndex += 1;
        return callback(transactionIndex === 1 ? meterTx : completionTx);
      }),
    };
    const storage = {
      createDownloadUrl: vi.fn(() => "https://storage.invalid/staging"),
      createUploadUrl: vi.fn(() => ({
        url: "https://storage.invalid/final",
        method: "PUT" as const,
        headers: { "Content-Type": "image/png" },
        expiresInSeconds: 300,
      })),
      createDeleteUrl: vi.fn(() => "https://storage.invalid/delete"),
    };
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "PUT") return new Response(null, { status: 200 });
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return new Response(new Uint8Array(png).buffer, {
        status: 200,
        headers: { "content-length": String(png.byteLength) },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const service = new MediaService(
      prisma as unknown as PrismaService,
      storage as unknown as R2PresignedUrlService,
    );

    const result = await service.completeUpload(quotaUser, assetId);

    expect(result).toMatchObject({ id: assetId, status: "ACTIVE", version: 2 });
    expect(result).not.toHaveProperty("objectKey");
    expect(result).not.toHaveProperty("sha256");
    expect(storage.createDownloadUrl).toHaveBeenCalledWith(stagingKey, MEDIA_LIMITS.signedReadSeconds);
    const finalKey = storage.createUploadUrl.mock.calls[0]?.[0];
    expect(finalKey).toMatch(new RegExp(`^users/${quotaUser.id}/avatars/[0-9a-f-]{36}import { ForbiddenException, BadRequestException, ConflictException } from "@nestjs/common";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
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
  afterEach(() => vi.unstubAllGlobals());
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


describe("MediaService verified upload completion", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("verifies staging bytes and activates only a fresh immutable final object", async () => {
    const png = await sharp({
      create: { width: 8, height: 6, channels: 3, background: "#123456" },
    }).png().toBuffer();
    const assetId = "22222222-2222-4222-8222-222222222222";
    const stagingKey = `users/${quotaUser.id}/avatars/${assetId}`;
    const asset = {
      id: assetId,
      ownerUserId: quotaUser.id,
      category: "AVATAR",
      source: "USER_UPLOAD",
      status: "PENDING_UPLOAD",
      visibility: "AUTHENTICATED",
      objectKey: stagingKey,
      contentType: "image/png",
      byteSize: png.byteLength,
      version: 1,
      uploadReservation: {
        expiresAt: new Date(Date.now() + 60_000),
        replacesAssetId: null,
      },
    };
    const activeAsset = {
      ...asset,
      status: "ACTIVE",
      byteSize: png.byteLength,
      width: 8,
      height: 6,
      sha256: "a".repeat(64),
      verifiedAt: new Date(),
      version: 2,
      createdAt: new Date(),
    };
    const meterTx = {
      mediaUsageMeter: {
        upsert: vi.fn(),
        update: vi.fn().mockResolvedValue({ classAOperations: 1, classBOperations: 1 }),
      },
      $queryRaw: vi.fn().mockResolvedValue([{ classAOperations: 0, classBOperations: 1 }]),
      mediaAsset: { aggregate: vi.fn().mockResolvedValue({ _sum: { byteSize: 0 } }) },
    };
    const completionTx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      mediaAsset: {
        findUnique: vi.fn().mockResolvedValue(asset),
        update: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => ({ ...activeAsset, ...data, version: 2, createdAt: new Date() })),
      },
      mediaUploadReservation: { update: vi.fn() },
      user: {
        findUnique: vi.fn().mockResolvedValue({ avatarMediaAssetId: null }),
        update: vi.fn(),
      },
      backgroundPreference: { updateMany: vi.fn() },
      mediaDeletionJob: { upsert: vi.fn() },
    };
    let transactionIndex = 0;
    const prisma = {
      mediaAsset: { findUnique: vi.fn().mockResolvedValue(asset) },
      mediaUsageMeter: { upsert: vi.fn() },
      $queryRaw: vi.fn().mockResolvedValue([{ classBOperations: 1 }]),
      $transaction: vi.fn(async (callback: (client: unknown) => unknown) => {
        transactionIndex += 1;
        return callback(transactionIndex === 1 ? meterTx : completionTx);
      }),
    };
    const storage = {
      createDownloadUrl: vi.fn(() => "https://storage.invalid/staging"),
      createUploadUrl: vi.fn(() => ({
        url: "https://storage.invalid/final",
        method: "PUT" as const,
        headers: { "Content-Type": "image/png" },
        expiresInSeconds: 300,
      })),
      createDeleteUrl: vi.fn(() => "https://storage.invalid/delete"),
    };
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "PUT") return new Response(null, { status: 200 });
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return new Response(new Uint8Array(png).buffer, {
        status: 200,
        headers: { "content-length": String(png.byteLength) },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const service = new MediaService(
      prisma as unknown as PrismaService,
      storage as unknown as R2PresignedUrlService,
    );

    const result = await service.completeUpload(quotaUser, assetId);

    expect(result).toMatchObject({ id: assetId, status: "ACTIVE", version: 2 });
    expect(result).not.toHaveProperty("objectKey");
    expect(result).not.toHaveProperty("sha256");
    expect(storage.createDownloadUrl).toHaveBeenCalledWith(stagingKey, MEDIA_LIMITS.signedReadSeconds);
    const finalKey = storage.createUploadUrl.mock.calls[0]?.[0];
    expect(finalKey).toMatch(new RegExp("^users/" + quotaUser.id + "/avatars/[0-9a-f-]{36}$"));
    expect(storage.createUploadUrl).toHaveBeenCalledWith(finalKey, "image/png", png.byteLength);
    expect(completionTx.mediaUploadReservation.update).toHaveBeenCalledWith({
      where: { assetId },
      data: { status: "VERIFIED" },
    });
    expect(completionTx.mediaAsset.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: assetId },
      data: expect.objectContaining({ objectKey: finalKey, status: "ACTIVE" }),
    }));
    expect(storage.createDeleteUrl).toHaveBeenCalledWith(stagingKey, MEDIA_LIMITS.signedReadSeconds);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("rejects a staging object whose byte length differs from its reservation", async () => {
    const assetId = "22222222-2222-4222-8222-222222222222";
    const asset = {
      id: assetId,
      ownerUserId: quotaUser.id,
      category: "AVATAR",
      source: "USER_UPLOAD",
      status: "PENDING_UPLOAD",
      objectKey: `users/${quotaUser.id}/avatars/${assetId}`,
      contentType: "image/png",
      byteSize: 1024,
      uploadReservation: { expiresAt: new Date(Date.now() + 60_000) },
    };
    const rejectTx = {
      mediaAsset: {
        findUnique: vi.fn().mockResolvedValue(asset),
        update: vi.fn(),
      },
      mediaUploadReservation: { updateMany: vi.fn() },
      mediaDeletionJob: { upsert: vi.fn() },
    };
    const prisma = {
      mediaAsset: { findUnique: vi.fn().mockResolvedValue(asset) },
      mediaUsageMeter: { upsert: vi.fn() },
      $queryRaw: vi.fn().mockResolvedValue([{ classBOperations: 1 }]),
      $transaction: vi.fn(async (callback: (client: typeof rejectTx) => unknown) => callback(rejectTx)),
    };
    const storage = {
      createDownloadUrl: vi.fn(() => "https://storage.invalid/staging"),
      createUploadUrl: vi.fn(),
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]).buffer, {
      status: 200,
      headers: { "content-length": "3" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    const service = new MediaService(
      prisma as unknown as PrismaService,
      storage as unknown as R2PresignedUrlService,
    );

    await expect(service.completeUpload(quotaUser, assetId)).rejects.toBeInstanceOf(BadRequestException);

    expect(storage.createUploadUrl).not.toHaveBeenCalled();
    expect(rejectTx.mediaAsset.update).toHaveBeenCalledWith({
      where: { id: assetId },
      data: { status: "REJECTED" },
    });
    expect(rejectTx.mediaUploadReservation.updateMany).toHaveBeenCalledOnce();
    expect(rejectTx.mediaDeletionJob.upsert).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe("MediaService M3 maintenance hardening", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the claim updatedAt as a fencing token before completing a deletion job", async () => {
    const leaseUpdatedAt = new Date("2026-12-16T00:00:00.000Z");
    const asset = {
      id: "asset-delete",
      status: "DELETION_QUEUED",
      objectKey: "users/11111111-1111-4111-8111-111111111111/avatars/22222222-2222-4222-8222-222222222222",
    };
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{
        id: "job-delete", assetId: asset.id, attemptCount: 0,
      }]),
      mediaDeletionJob: {
        update: vi.fn().mockResolvedValue({
          id: "job-delete", assetId: asset.id, attemptCount: 1, updatedAt: leaseUpdatedAt,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      mediaAsset: { update: vi.fn() },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
      mediaAsset: { findUnique: vi.fn().mockResolvedValue(asset) },
      user: { findFirst: vi.fn().mockResolvedValue(null) },
      backgroundPreference: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    const storage = {
      isConfigured: vi.fn(() => true),
      createDeleteUrl: vi.fn(() => "https://storage.invalid/delete"),
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const service = new MediaService(prisma as unknown as PrismaService, storage as unknown as R2PresignedUrlService);

    await (service as unknown as { processDeletionQueue: () => Promise<void> }).processDeletionQueue();

    expect(tx.mediaDeletionJob.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "job-delete", status: "PROCESSING", updatedAt: leaseUpdatedAt },
      data: expect.objectContaining({ status: "COMPLETED", lastError: null, updatedAt: expect.any(Date) }),
    }));
    expect(tx.mediaAsset.update).toHaveBeenCalledWith({
      where: { id: asset.id },
      data: expect.objectContaining({ status: "DELETED", deletedAt: expect.any(Date) }),
    });
  });

  it("does not let a stale deletion worker finalize after its lease was reclaimed", async () => {
    const leaseUpdatedAt = new Date("2026-12-16T00:00:00.000Z");
    const asset = {
      id: "asset-delete",
      status: "DELETION_QUEUED",
      objectKey: "users/11111111-1111-4111-8111-111111111111/avatars/22222222-2222-4222-8222-222222222222",
    };
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{
        id: "job-delete", assetId: asset.id, attemptCount: 0,
      }]),
      mediaDeletionJob: {
        update: vi.fn().mockResolvedValue({
          id: "job-delete", assetId: asset.id, attemptCount: 1, updatedAt: leaseUpdatedAt,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      mediaAsset: { update: vi.fn() },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
      mediaAsset: { findUnique: vi.fn().mockResolvedValue(asset) },
      user: { findFirst: vi.fn().mockResolvedValue(null) },
      backgroundPreference: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    const storage = {
      isConfigured: vi.fn(() => true),
      createDeleteUrl: vi.fn(() => "https://storage.invalid/delete"),
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const service = new MediaService(prisma as unknown as PrismaService, storage as unknown as R2PresignedUrlService);

    await (service as unknown as { processDeletionQueue: () => Promise<void> }).processDeletionQueue();

    expect(tx.mediaDeletionJob.updateMany).toHaveBeenCalledOnce();
    expect(tx.mediaAsset.update).not.toHaveBeenCalled();
  });

  it("deletes only old, unreferenced objects from managed R2 prefixes", async () => {
    const referencedKey = "users/11111111-1111-4111-8111-111111111111/avatars/33333333-3333-4333-8333-333333333333";
    const orphanKey = "users/11111111-1111-4111-8111-111111111111/avatars/22222222-2222-4222-8222-222222222222";
    const recentKey = "users/11111111-1111-4111-8111-111111111111/backgrounds/44444444-4444-4444-8444-444444444444";
    const oldDate = new Date(Date.now() - (MEDIA_LIMITS.stagingOrphanGraceMinutes + 1) * 60_000).toISOString();
    const recentDate = new Date(Date.now() - (MEDIA_LIMITS.stagingOrphanGraceMinutes - 1) * 60_000).toISOString();
    const listXml = (contents: string) => `<?xml version="1.0"?><ListBucketResult><IsTruncated>false</IsTruncated>${contents}</ListBucketResult>`;
    const entry = (key: string, lastModified: string) => `<Contents><Key>${key}</Key><LastModified>${lastModified}</LastModified></Contents>`;
    const tx = {
      mediaUsageMeter: { upsert: vi.fn(), update: vi.fn().mockResolvedValue({ classAOperations: 1, classBOperations: 0 }) },
      $queryRaw: vi.fn().mockResolvedValue([{ classAOperations: 0, classBOperations: 0 }]),
      mediaAsset: { aggregate: vi.fn().mockResolvedValue({ _sum: { byteSize: 0 } }) },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
      mediaAsset: { findMany: vi.fn().mockResolvedValue([{ objectKey: referencedKey }]) },
    };
    const storage = {
      createListObjectsUrl: vi.fn((prefix: string) => `https://storage.invalid/list?prefix=${prefix}`),
      createDeleteUrl: vi.fn((key: string) => `https://storage.invalid/delete/${encodeURIComponent(key)}`),
    };
    const deletedUrls: string[] = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        deletedUrls.push(url);
        return new Response(null, { status: 204 });
      }
      if (url.includes("prefix=users/")) {
        return new Response(listXml(
          entry(orphanKey, oldDate) +
          entry(referencedKey, oldDate) +
          entry(recentKey, recentDate),
        ), { status: 200 });
      }
      return new Response(listXml(""), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const service = new MediaService(prisma as unknown as PrismaService, storage as unknown as R2PresignedUrlService);

    await (service as unknown as { sweepOrphanedStagingObjects: () => Promise<void> }).sweepOrphanedStagingObjects();

    expect(storage.createListObjectsUrl).toHaveBeenCalledWith("users/", undefined, 1000, 180);
    expect(storage.createListObjectsUrl).toHaveBeenCalledWith("system/", undefined, 1000, 180);
    expect(deletedUrls).toEqual([`https://storage.invalid/delete/${encodeURIComponent(orphanKey)}`]);

    // A second maintenance tick inside the interval does not issue more
    // ListObjects requests or consume additional Class A budget.
    await (service as unknown as { sweepOrphanedStagingObjects: () => Promise<void> }).sweepOrphanedStagingObjects();
    expect(storage.createListObjectsUrl).toHaveBeenCalledTimes(2);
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
