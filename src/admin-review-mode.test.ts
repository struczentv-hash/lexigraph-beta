import { describe, expect, it } from "vitest";
import {
  ADMIN_REVIEW_PLAYBACK_INTERVAL_MS,
  ADMIN_REVIEW_STEPS,
  getNextAdminReviewStep,
} from "./admin-review-mode";

describe("Admin Review Mode sequence", () => {
  it("contains the complete approved sequence in order", () => {
    expect(ADMIN_REVIEW_STEPS).toEqual(["START", "WAIT", "ERROR", "RECONNECT", "READY"]);
  });

  it("advances one step at a time and remains at READY", () => {
    let step = ADMIN_REVIEW_STEPS[0];
    const visited = [step];
    for (let index = 0; index < 6; index += 1) {
      step = getNextAdminReviewStep(step);
      visited.push(step);
    }
    expect(visited).toEqual([
      "START", "WAIT", "ERROR", "RECONNECT", "READY", "READY", "READY",
    ]);
  });

  it("uses the approved optional playback interval", () => {
    expect(ADMIN_REVIEW_PLAYBACK_INTERVAL_MS).toBe(2_600);
  });
});
