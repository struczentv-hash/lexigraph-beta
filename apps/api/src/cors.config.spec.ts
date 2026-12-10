import { describe, expect, it } from "vitest";
import { parseCorsAllowedOrigins } from "./cors.config.js";

describe("parseCorsAllowedOrigins", () => {
  it("returns an empty list when the setting is missing or blank", () => {
    expect(parseCorsAllowedOrigins(undefined)).toEqual([]);
    expect(parseCorsAllowedOrigins("  ")).toEqual([]);
  });

  it("parses comma-separated exact origins and removes duplicates", () => {
    expect(parseCorsAllowedOrigins(" https://lexigraph-beta.netlify.app, https://admin.example.com,https://lexigraph-beta.netlify.app "))
      .toEqual(["https://lexigraph-beta.netlify.app", "https://admin.example.com"]);
  });

  it("normalizes a trailing slash to the URL origin", () => {
    expect(parseCorsAllowedOrigins("https://lexigraph-beta.netlify.app/"))
      .toEqual(["https://lexigraph-beta.netlify.app"]);
  });

  it.each([
    "not-a-url",
    "https://example.com/path",
    "https://example.com?query=1",
    "https://user:pass@example.com",
    "https://*.netlify.app",
    "file:///tmp/site",
  ])("rejects invalid origin entry: %s", (value) => {
    expect(() => parseCorsAllowedOrigins(value)).toThrow(/Invalid CORS_ALLOWED_ORIGINS/);
  });
});
