import { ServiceUnavailableException } from "@nestjs/common";
import { createHash, createHmac } from "node:crypto";
import type { R2StorageConfig } from "./r2-storage.config.js";
import { assertManagedMediaObjectKey } from "./media-object-key.js";

export type SupportedImageContentType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface PresignedUpload {
  url: string;
  method: "PUT";
  headers: {
    "Content-Type": SupportedImageContentType;
  };
  expiresInSeconds: number;
}

const ALGORITHM = "AWS4-HMAC-SHA256";
const SERVICE = "s3";
const REGION = "auto";
const TERMINATOR = "aws4_request";
const UNSIGNED_PAYLOAD = "UNSIGNED-PAYLOAD";
const MAX_PRESIGN_EXPIRY_SECONDS = 900;

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac("sha256", key).update(value, "utf8").digest();
}

function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function canonicalPath(bucketName: string, objectKey: string): string {
  const encodedBucket = awsEncode(bucketName);
  const encodedKey = objectKey.split("/").map(awsEncode).join("/");
  return `/${encodedBucket}/${encodedKey}`;
}

function canonicalQuery(entries: Array<[string, string]>): string {
  return entries
    .map(([key, value]) => [awsEncode(key), awsEncode(value)] as const)
    .sort(([leftKey, leftValue], [rightKey, rightValue]) => {
      if (leftKey !== rightKey) return leftKey < rightKey ? -1 : 1;
      if (leftValue === rightValue) return 0;
      return leftValue < rightValue ? -1 : 1;
    })
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
}

function toAmzDate(date: Date): { dateStamp: string; amzDate: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return {
    dateStamp: iso.slice(0, 8),
    amzDate: iso,
  };
}

function signingKey(secret: string, dateStamp: string): Buffer {
  const dateKey = hmac(`AWS4${secret}`, dateStamp);
  const regionKey = hmac(dateKey, REGION);
  const serviceKey = hmac(regionKey, SERVICE);
  return hmac(serviceKey, TERMINATOR);
}

function assertExpiry(expiresInSeconds: number): void {
  if (
    !Number.isInteger(expiresInSeconds) ||
    expiresInSeconds < 1 ||
    expiresInSeconds > MAX_PRESIGN_EXPIRY_SECONDS
  ) {
    throw new Error(
      `Presigned URL expiry must be an integer between 1 and ${MAX_PRESIGN_EXPIRY_SECONDS} seconds.`,
    );
  }
}

/**
 * Minimal AWS Signature Version 4 presigner for Cloudflare R2.
 *
 * It signs only the HTTP method, managed object key, host, and (for PUT) the
 * allowlisted content type. It performs no network requests and never exposes
 * account credentials. Callers must authorize the user and verify uploaded
 * content independently before committing a MediaAsset reference.
 */
export class R2PresignedUrlService {
  constructor(private readonly config: R2StorageConfig | null) {}

  isConfigured(): boolean {
    return this.config !== null;
  }

  createUploadUrl(
    objectKey: string,
    contentType: SupportedImageContentType,
    contentLength: number,
    expiresInSeconds = this.config?.presignExpiresSeconds ?? 300,
    now = new Date(),
  ): PresignedUpload {
    if (!this.config) {
      throw new ServiceUnavailableException("Media storage is not configured.");
    }

    assertManagedMediaObjectKey(objectKey);
    if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      throw new Error("Unsupported media content type.");
    }
    if (!Number.isInteger(contentLength) || contentLength < 1 || contentLength > 4 * 1024 * 1024) {
      throw new Error("Upload content length must be between 1 byte and the 4 MB image limit.");
    }
    assertExpiry(expiresInSeconds);

    return {
      url: this.presign("PUT", objectKey, expiresInSeconds, now, contentType, contentLength),
      method: "PUT",
      headers: { "Content-Type": contentType },
      expiresInSeconds,
    };
  }

  createDownloadUrl(
    objectKey: string,
    expiresInSeconds = this.config?.presignExpiresSeconds ?? 300,
    now = new Date(),
    responseCacheControl?: "private, max-age=60" | "private, no-store" | "public, max-age=300",
  ): string {
    if (!this.config) {
      throw new ServiceUnavailableException("Media storage is not configured.");
    }

    assertManagedMediaObjectKey(objectKey);
    assertExpiry(expiresInSeconds);
    return this.presign("GET", objectKey, expiresInSeconds, now, undefined, undefined, responseCacheControl);
  }

  createDeleteUrl(
    objectKey: string,
    expiresInSeconds = this.config?.presignExpiresSeconds ?? 300,
    now = new Date(),
  ): string {
    if (!this.config) {
      throw new ServiceUnavailableException("Media storage is not configured.");
    }

    assertManagedMediaObjectKey(objectKey);
    assertExpiry(expiresInSeconds);
    return this.presign("DELETE", objectKey, expiresInSeconds, now);
  }

  createListObjectsUrl(
    prefix: "users/" | "system/",
    continuationToken?: string,
    maxKeys = 1000,
    expiresInSeconds = 180,
    now = new Date(),
  ): string {
    if (!this.config) {
      throw new ServiceUnavailableException("Media storage is not configured.");
    }
    if (prefix !== "users/" && prefix !== "system/") {
      throw new Error("Object listing is restricted to managed media prefixes.");
    }
    if (!Number.isInteger(maxKeys) || maxKeys < 1 || maxKeys > 1000) {
      throw new Error("Object listing page size must be between 1 and 1000.");
    }
    if (continuationToken !== undefined && (!continuationToken || continuationToken.length > 2048)) {
      throw new Error("Object listing continuation token is invalid.");
    }
    assertExpiry(expiresInSeconds);
    const query: Array<[string, string]> = [
      ["list-type", "2"],
      ["max-keys", String(maxKeys)],
      ["prefix", prefix],
    ];
    if (continuationToken) query.push(["continuation-token", continuationToken]);
    return this.presign("GET", "", expiresInSeconds, now, undefined, undefined, undefined, query);
  }

  private presign(
    method: "GET" | "PUT" | "DELETE",
    objectKey: string,
    expiresInSeconds: number,
    now: Date,
    contentType?: SupportedImageContentType,
    contentLength?: number,
    responseCacheControl?: string,
    additionalQuery: Array<[string, string]> = [],
  ): string {
    const config = this.config;
    if (!config) {
      throw new ServiceUnavailableException("Media storage is not configured.");
    }

    const { dateStamp, amzDate } = toAmzDate(now);
    const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/${TERMINATOR}`;
    const host = `${config.accountId}.r2.cloudflarestorage.com`;
    const uri = canonicalPath(config.bucketName, objectKey);
    const signedHeaders = contentType
      ? contentLength === undefined
        ? "content-type;host"
        : "content-length;content-type;host"
      : "host";

    const query: Array<[string, string]> = [
      ...additionalQuery,
      ["X-Amz-Algorithm", ALGORITHM],
      ["X-Amz-Credential", `${config.accessKeyId}/${credentialScope}`],
      ["X-Amz-Date", amzDate],
      ["X-Amz-Expires", String(expiresInSeconds)],
      ["X-Amz-SignedHeaders", signedHeaders],
    ];
    if (responseCacheControl) {
      query.push(["response-cache-control", responseCacheControl]);
    }

    const canonicalHeaders = contentType
      ? contentLength === undefined
        ? `content-type:${contentType}\nhost:${host}\n`
        : `content-length:${contentLength}\ncontent-type:${contentType}\nhost:${host}\n`
      : `host:${host}\n`;
    const canonicalRequest =
      `${method}\n${uri}\n${canonicalQuery(query)}\n` +
      `${canonicalHeaders}\n${signedHeaders}\n${UNSIGNED_PAYLOAD}`;

    const stringToSign = [
      ALGORITHM,
      amzDate,
      credentialScope,
      sha256(canonicalRequest),
    ].join("\n");

    const signature = hmac(
      signingKey(config.secretAccessKey, dateStamp),
      stringToSign,
    ).toString("hex");

    const finalQuery = canonicalQuery([
      ...query,
      ["X-Amz-Signature", signature],
    ]);

    return `${config.endpoint}${uri}?${finalQuery}`;
  }
}
