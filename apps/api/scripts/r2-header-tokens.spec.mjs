import { describe, expect, it } from "vitest";
import { headerTokens } from "./r2-header-tokens.mjs";

describe("R2 response header tokenization", () => {
  it("splits comma-separated methods when spaces follow commas", () => {
    expect(headerTokens("GET, PUT")).toEqual(["GET", "PUT"]);
    expect(headerTokens("GET, PUT")).toContain("PUT");
  });
  it("splits comma-separated allowed headers when spaces follow commas", () => {
    expect(headerTokens("authorization, content-type")).toEqual(["authorization", "content-type"]);
    expect(headerTokens("authorization, content-type")).toContain("content-type");
  });
  it("accepts whitespace-separated tokens and empty values", () => {
    expect(headerTokens("GET  PUT\tDELETE")).toEqual(["GET", "PUT", "DELETE"]);
    expect(headerTokens(null)).toEqual([]);
  });
});
