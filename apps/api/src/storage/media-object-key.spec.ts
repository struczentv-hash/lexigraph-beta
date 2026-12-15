import { describe, expect, it } from "vitest";
import {
  assertManagedMediaObjectKey,
  createSystemMediaObjectKey,
  createUserMediaObjectKey,
} from "./media-object-key.js";

const userId = "11111111-1111-4111-8111-111111111111";
const assetId = "22222222-2222-4222-8222-222222222222";

describe("media object keys", () => {
  it("creates owner-scoped avatar and background keys", () => {
    expect(createUserMediaObjectKey(userId, "avatars", assetId)).toBe(
      `users/${userId}/avatars/${assetId}`,
    );
    expect(createUserMediaObjectKey(userId, "backgrounds", assetId)).toBe(
      `users/${userId}/backgrounds/${assetId}`,
    );
  });

  it("creates system-library keys", () => {
    expect(createSystemMediaObjectKey("backgrounds", assetId)).toBe(
      `system/backgrounds/${assetId}`,
    );
  });

  it("rejects client filenames, traversal, unknown prefixes, and invalid IDs", () => {
    expect(() =>
      createUserMediaObjectKey("../other-user", "avatars", assetId),
    ).toThrow(/valid UUID/);
    expect(() =>
      createUserMediaObjectKey(userId, "avatars", "../../private"),
    ).toThrow(/valid UUID/);
    expect(() =>
      assertManagedMediaObjectKey(`users/${userId}/avatars/../../secret`),
    ).toThrow(/managed media namespaces/);
    expect(() =>
      assertManagedMediaObjectKey("arbitrary/path/file.png"),
    ).toThrow(/managed media namespaces/);
  });
});
