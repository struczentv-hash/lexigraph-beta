import { describe, expect, it } from "vitest";
import { startPinchCamera, updatePinchCamera } from "./graph-camera-gesture";

describe("Graph pinch camera", () => {
  it("zooms around the initial midpoint and follows the moving midpoint", () => {
    const camera = { x: 20, y: -10, scale: 1 };
    const start = startPinchCamera(camera, { x: 100, y: 100 }, { x: 200, y: 100 });
    const next = updatePinchCamera(start, { x: 80, y: 90 }, { x: 280, y: 90 });
    expect(next.scale).toBe(2);
    expect(next.x).toBe(-60);
    expect(next.y).toBe(-110);
  });

  it("clamps zoom to the supported camera range", () => {
    const start = startPinchCamera({ x: 0, y: 0, scale: 1 }, { x: 0, y: 0 }, { x: 100, y: 0 });
    expect(updatePinchCamera(start, { x: 0, y: 0 }, { x: 1000, y: 0 }).scale).toBe(3);
    expect(updatePinchCamera(start, { x: 0, y: 0 }, { x: 1, y: 0 }).scale).toBe(0.45);
  });

  it("does not move the anchored world point when the midpoint stays fixed", () => {
    const start = startPinchCamera({ x: 30, y: 40, scale: 1.5 }, { x: 200, y: 150 }, { x: 300, y: 150 });
    const next = updatePinchCamera(start, { x: 175, y: 125 }, { x: 325, y: 175 });
    expect(next.scale).toBeCloseTo(1.5);
    expect(next.x).toBeCloseTo(30);
    expect(next.y).toBeCloseTo(40);
  });
});
