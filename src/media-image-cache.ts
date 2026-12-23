type MediaAssetVersion = { id: string; version: number };
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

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
    objectUrls.set(key, url);
    return url;
  })();
  pending.set(key, request);
  try {
    return await request;
  } finally {
    if (pending.get(key) === request) pending.delete(key);
  }
}

export function clearMediaObjectUrlCache(): void {
  cacheGeneration += 1;
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
  pending.clear();
}


export async function getMediaObjectUrls(
  apiRequest: ApiRequest,
  assets: Array<MediaAssetVersion | null>,
): Promise<Array<string | null>> {
  // Promise.all makes layer application atomic: callers receive no partial
  // replacement set if any selected image fails to download or decode.
  return Promise.all(assets.map((asset) =>
    asset ? getMediaObjectUrl(apiRequest, asset) : Promise.resolve(null),
  ));
}
