type MediaAssetVersion = { id: string; version: number };
type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;

const objectUrls = new Map<string, { url: string; budgetWarning: boolean }>();
const pending = new Map<string, Promise<string>>();
let cacheGeneration = 0;

export async function getMediaObjectUrl(
  apiRequest: ApiRequest,
  asset: MediaAssetVersion,
  onBudgetWarning?: () => void,
): Promise<string> {
  const key = `${asset.id}:${asset.version}`;
  const cached = objectUrls.get(key);
  if (cached) {
    objectUrls.delete(key);
    objectUrls.set(key, cached);
    if (cached.budgetWarning) onBudgetWarning?.();
    return cached.url;
  }
  const existing = pending.get(key);
  if (existing) return existing;

  const generation = cacheGeneration;
  const request = (async () => {
    const signed = await apiRequest<{ url: string; budgetWarning?: boolean }>(`/media/assets/${asset.id}/read-url`);
    const budgetWarning = Boolean(signed.budgetWarning);
    if (budgetWarning) onBudgetWarning?.();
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
    objectUrls.set(key, { url, budgetWarning });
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
  for (const entry of objectUrls.values()) URL.revokeObjectURL(entry.url);
  objectUrls.clear();
  pending.clear();
}


export async function getMediaObjectUrls(
  apiRequest: ApiRequest,
  assets: Array<MediaAssetVersion | null>,
  onBudgetWarning?: () => void,
): Promise<Array<PromiseSettledResult<string | null>>> {
  // Each background layer is independent: one failed image must not prevent
  // the other selected layers from becoming available.
  return Promise.allSettled(assets.map((asset) =>
    asset ? getMediaObjectUrl(apiRequest, asset, onBudgetWarning) : Promise.resolve(null),
  ));
}
