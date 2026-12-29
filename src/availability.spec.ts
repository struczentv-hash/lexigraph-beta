import { describe, expect, it } from "vitest";
import { classifyReadinessResponse, getInitializationProgress, INITIAL_POLL_INTERVAL_MS, WAITING_AFTER_MS, WAITING_POLL_INTERVAL_MS } from "./availability";
const ready = { status: "READY", service: "lexigraph-api", dependencies: { database: "READY" } };
const initializing = { status: "INITIALIZING", service: "lexigraph-api", dependencies: { database: "INITIALIZING" } };
const unavailable = { status: "TEMPORARILY_UNAVAILABLE", service: "lexigraph-api", dependencies: { database: "UNAVAILABLE" } };
const fatal = { status: "FATAL_ERROR", service: "lexigraph-api", dependencies: { database: "ERROR" }, error: { code: "INITIALIZATION_FAILED" } };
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
describe("Cold Start timing", () => {
  it("uses the approved 12s initial phase and 6s waiting cadence", () => {
    expect(WAITING_AFTER_MS).toBe(12_000);
    expect(INITIAL_POLL_INTERVAL_MS).toBe(12_000);
    expect(WAITING_POLL_INTERVAL_MS).toBe(6_000);
  });
  it("advances visual progress to 99.9% over 12 seconds and then holds", () => {
    expect(getInitializationProgress(0)).toBe(0);
    expect(getInitializationProgress(6_000)).toBeCloseTo(49.95);
    expect(getInitializationProgress(12_000)).toBe(99.9);
    expect(getInitializationProgress(20_000)).toBe(99.9);
  });
});
