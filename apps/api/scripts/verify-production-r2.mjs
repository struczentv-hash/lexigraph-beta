import { randomUUID } from "node:crypto";
import { parseR2StorageConfig } from "../dist/storage/r2-storage.config.js";
import { R2PresignedUrlService } from "../dist/storage/r2-presigned-url.service.js";
import { createUserMediaObjectKey } from "../dist/storage/media-object-key.js";
import { headerTokens } from "./r2-header-tokens.mjs";

const origin = "https://lexigraph-beta.struczentv.workers.dev";
const config = parseR2StorageConfig(process.env);
if (!config) throw new Error("Production R2 storage is not configured.");

const storage = new R2PresignedUrlService(config);
const probeKey = createUserMediaObjectKey(randomUUID(), "avatars", randomUUID());
const upload = storage.createUploadUrl(probeKey, "image/png", 1, 180);

const cors = await fetch(upload.url, {
  method: "OPTIONS",
  headers: {
    Origin: origin,
    "Access-Control-Request-Method": "PUT",
    "Access-Control-Request-Headers": "content-type",
  },
});
const allowedOrigin = cors.headers.get("access-control-allow-origin");
const allowedMethods = headerTokens(cors.headers.get("access-control-allow-methods")).map((token) => token.toUpperCase());
const allowedHeaders = headerTokens(cors.headers.get("access-control-allow-headers")).map((token) => token.toLowerCase());
if (!cors.ok || allowedOrigin !== origin || !allowedMethods.includes("PUT") || !allowedHeaders.includes("content-type")) {
  throw new Error("Production R2 CORS preflight failed for the exact Worker origin and signed PUT requirements.");
}

const listUrl = storage.createListObjectsUrl("users/", undefined, 1, 180);
const list = await fetch(listUrl, { method: "GET" });
if (!list.ok) {
  throw new Error(`Production R2 ListObjectsV2 permission check failed with HTTP ${list.status}.`);
}
const xml = await list.text();
if (!xml.includes("<ListBucketResult")) {
  throw new Error("Production R2 ListObjectsV2 returned an invalid response.");
}

console.log("Production R2 preflight passed: exact-origin PUT CORS and users/ ListObjectsV2 access verified. No object was uploaded or deleted.");
