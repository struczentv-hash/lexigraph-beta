import { describe, expect, it } from "vitest";
import { getRuntimeRecoveryDelay, isRuntimeAvailabilityFailure, RUNTIME_RECOVERY_RETRY_DELAYS_MS, RUNTIME_RECOVERY_STEADY_DELAY_MS } from "./runtime-recovery";

describe("runtime availability classification", () => {
  it("signals transport failures for API requests", () => {
    expect(isRuntimeAvailabilityFailure("https://lexigraph-beta.onrender.com/api/workspaces", undefined, new TypeError("Failed to fetch"))).toBe(true);
  });

  it("signals gateway and service availability statuses only", () => {
    for (const status of [502, 503, 504]) expect(isRuntimeAvailabilityFailure("/api/workspaces", status)).toBe(true);
    for (const status of [400, 401, 403, 404, 409, 422, 500]) expect(isRuntimeAvailabilityFailure("/api/workspaces", status)).toBe(false);
  });

  it("does not classify non-API or readiness probes as runtime request failures", () => {
    expect(isRuntimeAvailabilityFailure("/assets/app.js", 503)).toBe(false);
    expect(isRuntimeAvailabilityFailure("/api/health/ready", 503)).toBe(false);
  });

  it("uses the approved 3s, 6s, 12s, then steady 12s cadence", () => {
    expect(getRuntimeRecoveryDelay(0)).toBe(3_000);
    expect(getRuntimeRecoveryDelay(1)).toBe(6_000);
    expect(getRuntimeRecoveryDelay(2)).toBe(12_000);
    expect(getRuntimeRecoveryDelay(3)).toBe(RUNTIME_RECOVERY_STEADY_DELAY_MS);
    expect(RUNTIME_RECOVERY_RETRY_DELAYS_MS).toEqual([3_000, 6_000, 12_000]);
  });
});
