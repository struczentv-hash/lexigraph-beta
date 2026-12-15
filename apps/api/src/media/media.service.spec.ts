import { ForbiddenException, BadRequestException, ConflictException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import type { R2PresignedUrlService } from "../storage/r2-presigned-url.service.js";
import { MediaService } from "./media.service.js";

const user = { id: "user-a", username: "user-a", role: "USER" as const, sessionId: "session-a" };
const otherUserId = "user-b";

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
    })).rejects.toThrow(/page-content or content-card/);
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
