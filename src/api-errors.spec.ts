import { describe, expect, it } from "vitest";
import { getApiErrorMessage } from "./api-errors";

describe("getApiErrorMessage", () => {
  it("explains browser fetch failures as possible network or CORS issues", () => {
    expect(getApiErrorMessage(new TypeError("Failed to fetch"), "fallback"))
      .toContain("network, deployment, or CORS issue");
  });

  it("preserves actionable application errors", () => {
    expect(getApiErrorMessage(new Error("Backend API is not configured."), "fallback"))
      .toBe("Backend API is not configured.");
  });

  it("uses the supplied fallback for unknown errors", () => {
    expect(getApiErrorMessage(null, "Unable to check setup."))
      .toBe("Unable to check setup.");
  });
});
