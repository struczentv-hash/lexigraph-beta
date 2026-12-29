import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(new URL("./availability-motion.css", import.meta.url), "utf8");

describe("availability gear motion policy", () => {
  it("keeps the gear rotating even when reduced motion is requested", () => {
    expect(stylesheet).toMatch(/\.availability-gear\s*\{[^}]*animation:[^;]*infinite/s);
    const reducedMotionBlock = stylesheet.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([^}]*(?:\}[^}]*)?)\}/s)?.[1] ?? "";
    expect(reducedMotionBlock).not.toMatch(/\.availability-gear(?:\s|,|\.)/);
    expect(reducedMotionBlock).not.toMatch(/\.availability-recovery-gear/);
  });

  it("continues to suppress decorative smoke for reduced-motion users", () => {
    expect(stylesheet).toMatch(/prefers-reduced-motion:reduce\)[^{]*\{[^}]*availability-error \.availability-gear-wrap::before/s);
  });

  it("keeps the faster ERROR gear speed", () => {
    expect(stylesheet).toMatch(/\.availability-error \.availability-gear\s*\{animation-duration:\.65s\}/);
  });
});
