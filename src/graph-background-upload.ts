export class GraphBackgroundPreferenceSaveError extends Error {
  constructor(
    readonly assetId: string,
    readonly originalError: unknown,
    readonly cleanupSucceeded: boolean,
  ) {
    super("Unable to save the Graph background preference after upload.");
    this.name = "GraphBackgroundPreferenceSaveError";
  }
}

/** Save the preference and queue deletion of a completed upload if persistence fails. */
export async function saveGraphBackgroundPreferenceWithCleanup(
  assetId: string,
  savePreference: () => Promise<unknown>,
  deleteUploadedAsset: () => Promise<unknown>,
): Promise<void> {
  try {
    await savePreference();
  } catch (originalError) {
    let cleanupSucceeded = false;
    try {
      await deleteUploadedAsset();
      cleanupSucceeded = true;
    } catch {
      // The caller must surface the asset ID and the unconfirmed cleanup state.
    }
    throw new GraphBackgroundPreferenceSaveError(assetId, originalError, cleanupSucceeded);
  }
}
