import type { SupportedImageContentType, PresignedUpload } from "./r2-presigned-url.service.js";

export const MEDIA_OBJECT_STORAGE = Symbol("MEDIA_OBJECT_STORAGE");

export interface MediaObjectStorage {
  isConfigured(): boolean;
  createUploadUrl(objectKey: string, contentType: SupportedImageContentType, contentLength: number, expiresInSeconds?: number, now?: Date): PresignedUpload;
  createDownloadUrl(objectKey: string, expiresInSeconds?: number, now?: Date, responseCacheControl?: "private, max-age=60" | "private, no-store" | "public, max-age=300"): string;
  createDeleteUrl(objectKey: string, expiresInSeconds?: number, now?: Date): string;
  createListObjectsUrl(prefix: "users/" | "system/", continuationToken?: string, maxKeys?: number, expiresInSeconds?: number, now?: Date): string;
}
