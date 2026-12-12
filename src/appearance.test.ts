import { describe, expect, it } from "vitest";
import { contrastRatio, contrastingTextColor, DEFAULT_APPEARANCE, getAppearancePreviewForAccent, isHexColor, normalizeAppearance } from "./appearance";

describe("appearance preferences", () => {
  it("accepts only six-digit HEX colors", () => {
    expect(isHexColor("#a5b4fc")).toBe(true);
    expect(isHexColor("#ABCDEF")).toBe(true);
    expect(isHexColor("#abc")).toBe(false);
    expect(isHexColor("a5b4fc")).toBe(false);
  });

  it("returns an immediate normalized preview for valid custom HEX input", () => {
    expect(getAppearancePreviewForAccent(DEFAULT_APPEARANCE, "#38BDF8")).toEqual({
      mode: "dark", accentColor: "#38bdf8",
    });
  });

  it("does not apply incomplete or invalid custom HEX input to the preview", () => {
    expect(getAppearancePreviewForAccent(DEFAULT_APPEARANCE, "#38BD")).toBeNull();
    expect(getAppearancePreviewForAccent(DEFAULT_APPEARANCE, "red")).toBeNull();
  });

  it("normalizes invalid or missing preferences to the Dark Navy default", () => {
    expect(normalizeAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance({ mode: "sepia", accentColor: "red" })).toEqual(DEFAULT_APPEARANCE);
  });

  it("normalizes supported values and lowercases the accent", () => {
    expect(normalizeAppearance({ mode: "light", accentColor: "#38BDF8" })).toEqual({
      mode: "light", accentColor: "#38bdf8",
    });
  });

  it("calculates the WCAG contrast ratio for black and white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
  });

  it("chooses a readable black or white foreground for an accent", () => {
    for (const accent of ["#a5b4fc", "#38bdf8", "#34d399", "#fb7185", "#fbbf24", "#111111"]) {
      expect(contrastRatio(accent, contrastingTextColor(accent))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
