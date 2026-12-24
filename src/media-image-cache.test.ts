import { afterEach, describe, expect, it, vi } from "vitest";
import { clearMediaObjectUrlCache, getMediaObjectUrl } from "./media-image-cache";

describe("media object URL cache", () => {
  afterEach(() => {
    clearMediaObjectUrlCache();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fetches a signed image once and shares the blob URL for concurrent and later consumers", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);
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
    now.mockReturnValue(62_000);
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
    const fetchMock = vi.fn(async () => new Response(new Blob(["image"]), { status: 200 }));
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
  it("does not return a partial background layer set when one selected image fails", async () => {
    const apiRequest = vi.fn()
      .mockResolvedValueOnce({ url: "https://storage.invalid/workspace" })
      .mockResolvedValueOnce({ url: "https://storage.invalid/panel" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(new Blob(["workspace"]), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("URL", { ...URL, createObjectURL: vi.fn(() => "blob:workspace"), revokeObjectURL: vi.fn() });

    const { getMediaObjectUrls } = await import("./media-image-cache");
    const results = await getMediaObjectUrls(apiRequest, [
      { id: "workspace", version: 1 },
      { id: "panel", version: 1 },
      null,
    ]);
    expect(results[0]).toMatchObject({ status: "fulfilled", value: "blob:workspace" });
    expect(results[1]).toMatchObject({ status: "rejected" });
    expect(results[2]).toMatchObject({ status: "fulfilled", value: null });
    expect(apiRequest).toHaveBeenCalledTimes(2);
  });
  it("does not expose a background URL until the replacement image has decoded", async () => {
    const apiRequest = vi.fn().mockResolvedValue({ url: "https://storage.invalid/background" });
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Blob(["background"]), { status: 200 }));
    const create = vi.fn(() => "blob:decoded-background");
    const decode = vi.fn(async () => {
      expect(create).not.toHaveBeenCalled();
      return { close: vi.fn() };
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("createImageBitmap", decode);
    vi.stubGlobal("URL", { ...URL, createObjectURL: create, revokeObjectURL: vi.fn() });

    const url = await getMediaObjectUrl(apiRequest, { id: "background", version: 4 });

    expect(decode).toHaveBeenCalledOnce();
    expect(create).toHaveBeenCalledOnce();
    expect(url).toBe("blob:decoded-background");
  });

});
