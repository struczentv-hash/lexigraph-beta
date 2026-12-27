import { describe, expect, it, vi } from "vitest";
import {
  GraphBackgroundPreferenceSaveError,
  saveGraphBackgroundPreferenceWithCleanup,
} from "./graph-background-upload";

describe("Graph background preference upload cleanup", () => {
  it("does not delete an uploaded asset when preference persistence succeeds", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const cleanup = vi.fn().mockResolvedValue(undefined);

    await expect(saveGraphBackgroundPreferenceWithCleanup("asset-1", save, cleanup)).resolves.toBeUndefined();
    expect(save).toHaveBeenCalledOnce();
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("queues deletion when preference persistence fails", async () => {
    const saveError = new Error("database constraint rejected the preference");
    const save = vi.fn().mockRejectedValue(saveError);
    const cleanup = vi.fn().mockResolvedValue({ success: true });

    let thrown: unknown;
    try {
      await saveGraphBackgroundPreferenceWithCleanup("asset-2", save, cleanup);
    } catch (error) { thrown = error; }

    expect(thrown).toBeInstanceOf(GraphBackgroundPreferenceSaveError);
    expect(thrown).toMatchObject({ assetId: "asset-2", originalError: saveError, cleanupSucceeded: true });
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it("reports the asset ID when cleanup cannot be confirmed", async () => {
    const saveError = new Error("preference write failed");
    const cleanupError = new Error("delete endpoint unavailable");
    const cleanup = vi.fn().mockRejectedValue(cleanupError);

    let thrown: unknown;
    try {
      await saveGraphBackgroundPreferenceWithCleanup("asset-3", vi.fn().mockRejectedValue(saveError), cleanup);
    } catch (error) { thrown = error; }

    expect(thrown).toBeInstanceOf(GraphBackgroundPreferenceSaveError);
    expect(thrown).toMatchObject({ assetId: "asset-3", originalError: saveError, cleanupSucceeded: false });
    expect(cleanup).toHaveBeenCalledOnce();
  });
});
