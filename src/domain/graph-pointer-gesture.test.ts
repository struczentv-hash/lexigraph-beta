import { describe, expect, it, vi } from "vitest";
import { clientToSvgPoint, isMatchingPointerId } from "./graph-pointer-gesture";

describe("graph pointer gestures", () => {
  it("accepts only the pointer that started the active gesture", () => {
    expect(isMatchingPointerId(7, 7)).toBe(true);
    expect(isMatchingPointerId(7, 8)).toBe(false);
    expect(isMatchingPointerId(null, 7)).toBe(false);
  });

  it("uses the inverse SVG screen transform for accurate viewport coordinates", () => {
    const matrix = { inverse: vi.fn(() => ({ marker: "inverse" })) };
    const point = {
      x: 0, y: 0,
      matrixTransform: vi.fn(() => ({ x: 321.5, y: 210.25 })),
    };
    const svg = {
      getScreenCTM: () => matrix,
      createSVGPoint: () => point,
      getBoundingClientRect: vi.fn(),
    } as unknown as SVGSVGElement;
    expect(clientToSvgPoint(svg, 160, 120, 420)).toEqual({ x: 321.5, y: 210.25 });
    expect(point.x).toBe(160);
    expect(point.y).toBe(120);
    expect(matrix.inverse).toHaveBeenCalledOnce();
  });

  it("falls back to viewBox scaling when the SVG screen matrix is unavailable", () => {
    const svg = {
      getScreenCTM: () => null,
      getBoundingClientRect: () => ({ left: 10, top: 20, width: 450, height: 210 }),
    } as unknown as SVGSVGElement;
    expect(clientToSvgPoint(svg, 235, 125, 420)).toEqual({ x: 450, y: 210 });
  });
});
