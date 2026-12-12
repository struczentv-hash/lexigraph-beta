export type AppearanceMode = "dark" | "light";
export type AppearancePreferences = { mode: AppearanceMode; accentColor: string };
export const DEFAULT_APPEARANCE: AppearancePreferences = { mode: "dark", accentColor: "#a5b4fc" };
export const ACCENT_PRESETS = [
  { name: "Indigo", value: "#a5b4fc" },
  { name: "Ocean", value: "#38bdf8" },
  { name: "Emerald", value: "#34d399" },
  { name: "Rose", value: "#fb7185" },
  { name: "Amber", value: "#fbbf24" },
] as const;
export function isHexColor(value: string): boolean { return /^#[0-9a-fA-F]{6}$/.test(value); }

export function getAppearancePreviewForAccent(
  current: AppearancePreferences,
  accentColor: string,
): AppearancePreferences | null {
  if (!isHexColor(accentColor)) return null;
  return { ...current, accentColor: accentColor.toLowerCase() };
}
export function normalizeAppearance(value: unknown): AppearancePreferences {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return DEFAULT_APPEARANCE;
  const candidate = value as Record<string, unknown>;
  return {
    mode: candidate.mode === "light" ? "light" : "dark",
    accentColor: typeof candidate.accentColor === "string" && isHexColor(candidate.accentColor)
      ? candidate.accentColor.toLowerCase() : DEFAULT_APPEARANCE.accentColor,
  };
}
function channel(hex: string, offset: number): number { return Number.parseInt(hex.slice(offset, offset + 2), 16) / 255; }
function linearize(value: number): number { return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4; }
export function relativeLuminance(hex: string): number {
  if (!isHexColor(hex)) return 0;
  return 0.2126 * linearize(channel(hex, 1)) + 0.7152 * linearize(channel(hex, 3)) + 0.0722 * linearize(channel(hex, 5));
}
export function contrastRatio(first: string, second: string): number {
  const values = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

export function contrastingTextColor(hex: string): string {
  return contrastRatio(hex, "#ffffff") >= contrastRatio(hex, "#11172b") ? "#ffffff" : "#11172b";
}
