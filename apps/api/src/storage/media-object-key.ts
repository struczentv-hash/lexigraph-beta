export type MediaObjectCategory = "avatars" | "backgrounds";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUuid(value: string, label: string): string {
  if (!UUID_PATTERN.test(value)) {
    throw new Error(`${label} must be a valid UUID.`);
  }
  return value.toLowerCase();
}

function assertCategory(category: string): asserts category is MediaObjectCategory {
  if (category !== "avatars" && category !== "backgrounds") {
    throw new Error("Media category must be avatars or backgrounds.");
  }
}

/** Create a non-user-controlled key for a private account-owned media object. */
export function createUserMediaObjectKey(
  userId: string,
  category: MediaObjectCategory,
  assetId: string,
): string {
  const owner = normalizeUuid(userId, "userId");
  const asset = normalizeUuid(assetId, "assetId");
  assertCategory(category);
  return `users/${owner}/${category}/${asset}`;
}

/** Create a key for an asset that may later be explicitly published as a system asset. */
export function createSystemMediaObjectKey(
  category: MediaObjectCategory,
  assetId: string,
): string {
  const asset = normalizeUuid(assetId, "assetId");
  assertCategory(category);
  return `system/${category}/${asset}`;
}

/**
 * Signing is deliberately limited to the application's managed key namespaces.
 * Client-supplied paths, filenames, traversal segments, and arbitrary bucket keys
 * are rejected before a presigned capability can be created.
 */
export function assertManagedMediaObjectKey(objectKey: string): void {
  const uuid =
    "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
  const allowed = new RegExp(
    `^(?:system/(?:avatars|backgrounds)/${uuid}|users/${uuid}/(?:avatars|backgrounds)/${uuid})$`,
    "i",
  );

  if (!allowed.test(objectKey)) {
    throw new Error("Object key is outside the managed media namespaces.");
  }
}
