type MediaAssetVersion = { id: string; version: number };
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

const MAX_CACHED_MEDIA_OBJECTS = 256;
const objectUrls = new Map<string, string>();
const pending = new Map<string, Promise<string>>();
let cacheGeneration = 0;

export async function getMediaObjectUrl(
  apiRequest: ApiRequest,
  asset: MediaAssetVersion,
): Promise<string> {
  const key = `${asset.id}:${asset.version}`;
  const cached = objectUrls.get(key);
  if (cached) {
    objectUrls.delete(key);
    objectUrls.set(key, cached);
    return cached;
  }
  const existing = pending.get(key);
  if (existing) return existing;

  const generation = cacheGeneration;
  const request = (async () => {
    const signed = await apiRequest<{ url: string }>(`/media/assets/${asset.id}/read-url`);
    const response = await fetch(signed.url);
    if (!response.ok) throw new Error(`Media image request failed (HTTP ${response.status}).`);
    const blob = await response.blob();
    if (typeof createImageBitmap === "function") {
      const decoded = await createImageBitmap(blob);
      decoded.close();
    }
    const url = URL.createObjectURL(blob);
    if (generation !== cacheGeneration) {
      URL.revokeObjectURL(url);
      throw new Error("Media account changed while the image was loading.");
    }
    const previous = objectUrls.get(key);
    if (previous) URL.revokeObjectURL(previous);
    objectUrls.set(key, url);
    while (objectUrls.size > MAX_CACHED_MEDIA_OBJECTS) {
      const oldest = objectUrls.keys().next().value as string | undefined;
      if (!oldest) break;
      const oldUrl = objectUrls.get(oldest);
      objectUrls.delete(oldest);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
    }
    return url;
  })().finally(() => {
    if (pending.get(key) === request) pending.delete(key);
  });
  pending.set(key, request);
  return request;
}

export function clearMediaObjectUrlCache(): void {
  cacheGeneration += 1;
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
  pending.clear();
}
