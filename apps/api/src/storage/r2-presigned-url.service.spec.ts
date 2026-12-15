import { describe, expect, it } from "vitest";
import { ServiceUnavailableException } from "@nestjs/common";
import { R2PresignedUrlService } from "./r2-presigned-url.service.js";
import type { R2StorageConfig } from "./r2-storage.config.js";

const config: R2StorageConfig = {
  accountId: "0123456789abcdef0123456789abcdef",
  accessKeyId: "test-access-key",
  secretAccessKey: "test-secret-key",
  bucketName: "lexigraph-media",
  presignExpiresSeconds: 300,
  endpoint: "https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com",
};
const assetKey =
  "users/11111111-1111-4111-8111-111111111111/avatars/22222222-2222-4222-8222-222222222222";
const fixedDate = new Date("2026-12-15T10:20:30.000Z");

describe("R2PresignedUrlService", () => {
  it("creates a short-lived PUT URL with an exact content-type header", () => {
    const result = new R2PresignedUrlService(config).createUploadUrl(
      assetKey,
      "image/webp",
      1234,
      300,
      fixedDate,
    );
    const url = new URL(result.url);

    expect(result.method).toBe("PUT");
    expect(result.headers).toEqual({ "Content-Type": "image/webp" });
    expect(url.hostname).toBe("0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com");
    expect(url.pathname).toBe(`/lexigraph-media/${assetKey}`);
    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(url.searchParams.get("X-Amz-Date")).toBe("20261215T102030Z");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects a presigned PUT larger than the image policy", () => {
    expect(() =>
      new R2PresignedUrlService(config).createUploadUrl(
        assetKey,
        "image/png",
        4 * 1024 * 1024 + 1,
      ),
    ).toThrow(/content length/);
  });

  it("creates a GET URL with host-only signed headers", () => {
    const url = new URL(
      new R2PresignedUrlService(config).createDownloadUrl(
        assetKey,
        180,
        fixedDate,
      ),
    );

    expect(url.searchParams.get("X-Amz-Expires")).toBe("180");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("binds cache policy into the signed GET URL", () => {
    const url = new URL(
      new R2PresignedUrlService(config).createDownloadUrl(
        assetKey,
        180,
        fixedDate,
        "private, no-store",
      ),
    );
    expect(url.searchParams.get("response-cache-control")).toBe("private, no-store");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("produces deterministic signatures for the same request and timestamp", () => {
    const service = new R2PresignedUrlService(config);
    expect(
      service.createDownloadUrl(assetKey, 300, fixedDate),
    ).toBe(service.createDownloadUrl(assetKey, 300, fixedDate));
  });

  it("rejects keys outside the managed media namespaces", () => {
    expect(() =>
      new R2PresignedUrlService(config).createDownloadUrl(
        "users/someone-else/secret.txt",
      ),
    ).toThrow(/managed media namespaces/);
  });

  it("rejects unsupported upload content types", () => {
    expect(() =>
      new R2PresignedUrlService(config).createUploadUrl(
        assetKey,
        "text/html" as "image/jpeg",
        100,
      ),
    ).toThrow(/Unsupported media content type/);
  });

  it("fails closed while R2 is not configured", () => {
    expect(() =>
      new R2PresignedUrlService(null).createDownloadUrl(assetKey),
    ).toThrow(ServiceUnavailableException);
  });

  it("creates a bounded DELETE URL for managed objects", () => {
    const service = new R2PresignedUrlService(config);
    expect(service.isConfigured()).toBe(true);
    const url = new URL(service.createDeleteUrl(assetKey, 180, fixedDate));
    expect(url.searchParams.get("X-Amz-Expires")).toBe("180");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });

  it("reports optional storage as disabled without credentials", () => {
    expect(new R2PresignedUrlService(null).isConfigured()).toBe(false);
  });

  it("rejects URL expiry longer than the media policy allows", () => {
    expect(() =>
      new R2PresignedUrlService(config).createDownloadUrl(
        assetKey,
        901,
        fixedDate,
      ),
    ).toThrow(/expiry/);
  });
});
