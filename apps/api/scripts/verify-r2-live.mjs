import { randomUUID } from "node:crypto";
import { parseR2StorageConfig } from "../dist/storage/r2-storage.config.js";
import { R2PresignedUrlService } from "../dist/storage/r2-presigned-url.service.js";
import { createUserMediaObjectKey } from "../dist/storage/media-object-key.js";
import { headerTokens } from "./r2-header-tokens.mjs";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const config = parseR2StorageConfig(process.env);
if (!config) throw new Error("R2 credentials are not configured.");
if (process.env.R2_TEST_BUCKET_ISOLATED !== "true") {
  throw new Error("Refusing live R2 checks unless R2_TEST_BUCKET_ISOLATED=true.");
}
if (!/(?:^|-)(?:test|testing|sandbox|staging|nonprod|dev)(?:-|$)/i.test(config.bucketName)) {
  throw new Error("Refusing to run against a bucket name without an explicit test/dev/staging/nonprod marker.");
}
if (process.env.R2_TEST_BUCKET_CONFIRM?.trim() !== config.bucketName) {
  throw new Error("R2_TEST_BUCKET_CONFIRM must exactly match the isolated non-production R2_BUCKET_NAME.");
}
const origin = process.env.R2_TEST_CORS_ORIGIN?.trim();
if (!origin || !/^https:\/\//.test(origin)) {
  throw new Error("R2_TEST_CORS_ORIGIN must be the HTTPS frontend origin configured in the test bucket's CORS policy.");
}

const storage = new R2PresignedUrlService(config);
const userId = randomUUID();
const assetId = randomUUID();
const objectKey = createUserMediaObjectKey(userId, "avatars", assetId);
const image = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pZ8AAAAASUVORK5CYII=",
  "base64",
);
let uploaded = false;

async function requestCors(method, headers = "content-type") {
  const signedUrl = method === "PUT"
    ? storage.createUploadUrl(objectKey, "image/png", image.byteLength, 120).url
    : method === "GET"
      ? storage.createDownloadUrl(objectKey, 120)
      : storage.createDeleteUrl(objectKey, 120);
  const response = await fetch(signedUrl, {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": method,
      ...(headers ? { "Access-Control-Request-Headers": headers } : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  assert(response.ok, `CORS preflight for ${method} failed with HTTP ${response.status}.`);
  assert(response.headers.get("access-control-allow-origin") === origin, `CORS did not allow configured origin for ${method}.`);
  const methods = headerTokens(response.headers.get("access-control-allow-methods")).map((token) => token.toUpperCase());
  assert(methods.includes(method.toUpperCase()), `CORS response did not allow ${method}.`);
  const allowedHeaders = headerTokens(response.headers.get("access-control-allow-headers")).map((token) => token.toLowerCase());
  for (const requestedHeader of headerTokens(headers)) {
    assert(allowedHeaders.includes(requestedHeader.toLowerCase()), `CORS response did not allow header ${requestedHeader} for ${method}.`);
  }
}

try {
  await requestCors("PUT");
  const wrongTypeUrl = storage.createUploadUrl(objectKey, "image/png", image.byteLength, 120);
  const wrongType = await fetch(wrongTypeUrl.url, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg", "Content-Length": String(image.byteLength) },
    body: image,
    signal: AbortSignal.timeout(15_000),
  });
  if (wrongType.ok) uploaded = true;
  assert(wrongType.status === 403, `Signed Content-Type mismatch should be rejected; received HTTP ${wrongType.status}.`);

  const upload = storage.createUploadUrl(objectKey, "image/png", image.byteLength, 120);
  const put = await fetch(upload.url, {
    method: "PUT",
    headers: { "Content-Type": "image/png", "Content-Length": String(image.byteLength) },
    body: image,
    signal: AbortSignal.timeout(15_000),
  });
  assert(put.ok, `Signed PUT failed with HTTP ${put.status}.`);
  uploaded = true;

  await requestCors("GET");
  const getUrl = storage.createDownloadUrl(objectKey, 120);
  const get = await fetch(getUrl, { signal: AbortSignal.timeout(15_000) });
  assert(get.ok, `Signed GET failed with HTTP ${get.status}.`);
  const received = Buffer.from(await get.arrayBuffer());
  assert(received.equals(image), "Downloaded bytes did not match the uploaded test image.");

  const listUrl = storage.createListObjectsUrl("users/", undefined, 1000, 120);
  const list = await fetch(listUrl, { signal: AbortSignal.timeout(15_000) });
  assert(list.ok, `ListObjectsV2 failed with HTTP ${list.status}; check test-token ListBucket permission.`);
  const xml = await list.text();
  assert(xml.includes(objectKey), "ListObjectsV2 did not return the isolated test object.");

  const expiredUrl = storage.createDownloadUrl(objectKey, 60, new Date(Date.now() - 120_000));
  const expired = await fetch(expiredUrl, { signal: AbortSignal.timeout(15_000) });
  assert(expired.status === 403, `Expired signed URL should be rejected; received HTTP ${expired.status}.`);

  await requestCors("DELETE");
  const deleteUrl = storage.createDeleteUrl(objectKey, 120);
  const deleted = await fetch(deleteUrl, { method: "DELETE", signal: AbortSignal.timeout(15_000) });
  assert(deleted.ok || deleted.status === 404, `Signed DELETE failed with HTTP ${deleted.status}.`);
  uploaded = false;
  console.log("R2 isolated-bucket smoke test passed: CORS preflight, signed Content-Type/Length PUT, GET byte integrity, ListObjectsV2 visibility, URL expiry, and DELETE.");
} finally {
  if (uploaded && storage.isConfigured()) {
    try {
      const cleanupUrl = storage.createDeleteUrl(objectKey, 120);
      await fetch(cleanupUrl, { method: "DELETE", signal: AbortSignal.timeout(15_000) });
    } catch {
      console.error("WARNING: test object cleanup failed; remove the unique users/<test-user>/avatars/<test-asset> object from the isolated test bucket.");
    }
  }
}
