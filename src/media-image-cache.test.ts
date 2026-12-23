import { afterEach, describe, expect, it, vi } from "vitest";
import { clearMediaObjectUrlCache, getMediaObjectUrl } from "./media-image-cache";

describe("media object URL cache", () => {
  afterEach(() => {
    clearMediaObjectUrlCache();
    vi.unstubAllGlobals();
  });

  it("fetches a signed image once and shares the blob URL for concurrent and later consumers", async () => {
    const apiRequest = vi.fn().mockResolvedValue({ url: "https://storage.invalid/one-time" });
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Blob(["image"]), { status: 200 }));
    const create = vi.fn(() => "blob:cached-image");
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("URL", { ...URL, createObjectURL: create, revokeObjectURL: vi.fn() });

    const asset = { id: "asset-a", version: 3 };
    const [first, second] = await Promise.all([
      getMediaObjectUrl(apiRequest, asset),
      getMediaObjectUrl(apiRequest, asset),
    ]);
    const later = await getMediaObjectUrl(apiRequest, asset);

    expect(first).toBe("blob:cached-image");
    expect(second).toBe(first);
    expect(later).toBe(first);
    expect(apiRequest).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("uses a new object URL for a new asset version and revokes cached URLs on account change", async () => {
    const apiRequest = vi.fn()
      .mockResolvedValueOnce({ url: "https://storage.invalid/v1" })
      .mockResolvedValueOnce({ url: "https://storage.invalid/v2" });
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Blob(["image"]), { status: 200 }));
    const revoke = vi.fn();
    let index = 0;
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("URL", { ...URL, createObjectURL: vi.fn(() => `blob:image-${++index}`), revokeObjectURL: revoke });

    await getMediaObjectUrl(apiRequest, { id: "asset-a", version: 1 });
    await getMediaObjectUrl(apiRequest, { id: "asset-a", version: 2 });
    clearMediaObjectUrlCache();

    expect(apiRequest).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenCalledWith("blob:image-1");
    expect(revoke).toHaveBeenCalledWith("blob:image-2");
  });
});
