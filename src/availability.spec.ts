import { describe, expect, it } from "vitest";
import { classifyReadinessResponse } from "./availability";

const ready = {
  status: "READY",
  service: "lexigraph-api",
  dependencies: { database: "READY" },
};
const initializing = {
  status: "INITIALIZING",
  service: "lexigraph-api",
  dependencies: { database: "INITIALIZING" },
};
const unavailable = {
  status: "TEMPORARILY_UNAVAILABLE",
  service: "lexigraph-api",
  dependencies: { database: "UNAVAILABLE" },
};
const fatal = {
  status: "FATAL_ERROR",
  service: "lexigraph-api",
  dependencies: { database: "ERROR" },
  error: { code: "INITIALIZATION_FAILED" },
};

describe("classifyReadinessResponse", () => {
  it("accepts only a valid HTTP 200 READY response", () => {
    expect(classifyReadinessResponse(200, ready)).toBe("READY");
    expect(classifyReadinessResponse(503, ready)).toBe("WAITING");
    expect(classifyReadinessResponse(200, initializing)).toBe("WAITING");
  });

  it("accepts fatal state only with the exact structured code and HTTP status", () => {
    expect(classifyReadinessResponse(503, fatal)).toBe("FATAL_ERROR");
    expect(classifyReadinessResponse(200, fatal)).toBe("WAITING");
    expect(classifyReadinessResponse(503, { ...fatal, error: { code: "OTHER" } })).toBe("WAITING");
  });

  it("treats initialization and temporary unavailability as WAITING", () => {
    expect(classifyReadinessResponse(503, initializing)).toBe("WAITING");
    expect(classifyReadinessResponse(503, unavailable)).toBe("WAITING");
  });

  it("treats malformed, unknown and unrelated responses as WAITING", () => {
    expect(classifyReadinessResponse(500, { message: "error" })).toBe("WAITING");
    expect(classifyReadinessResponse(200, { status: "ok" })).toBe("WAITING");
    expect(classifyReadinessResponse(503, null)).toBe("WAITING");
    expect(classifyReadinessResponse(503, { ...fatal, service: "other" })).toBe("WAITING");
  });
});
