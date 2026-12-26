import { describe, expect, it } from "vitest";
import { buildSpatialLinks, isSpatialPhysicsStable, SPATIAL_PHYSICS, stepSpatialPhysics, translateClusterMembers, type SpatialBody } from "./spatial-physics";

const body = (id: string, x: number, isAnchor = false): SpatialBody => ({
  id, x, y: 100, vx: 0, vy: 0, isAnchor, width: 150, height: 62,
});

describe("spatial physics", () => {


  it("preserves anchored members during Cluster group translation", () => {
    const next = translateClusterMembers({
      fixed: { x: 10, y: 20, isAnchor: true, revision: 3 },
      movable: { x: 30, y: 40, isAnchor: false, revision: 2 },
    }, ["fixed", "movable", "new"], { x: 15, y: -5 }, new Map([["new", { x: 50, y: 60 }]]));
    expect(next.fixed).toEqual({ x: 10, y: 20, isAnchor: true, revision: 3 });
    expect(next.movable).toEqual({ x: 45, y: 35, isAnchor: false, revision: 3 });
    expect(next.new).toEqual({ x: 65, y: 55, isAnchor: false, revision: 1 });
  });

  it("keeps Antonym display-only and includes only visible Similarity endpoints", () => {
    const links = buildSpatialLinks([
      { type: "ANTONYM", senseNodeAId: "a", senseNodeBId: "b", strength: 0 },
      { type: "SIMILARITY", senseNodeAId: "a", senseNodeBId: "b", strength: 80 },
      { type: "SIMILARITY", senseNodeAId: "a", senseNodeBId: "hidden", strength: 90 },
    ], [], new Set(["a", "b"]), new Map(), true);
    expect(links).toEqual([{ sourceId: "a", targetId: "b", kind: "similarity", strength: 80 }]);
  });

  it("uses Similarity Strength to scale attraction", () => {
    const low = stepSpatialPhysics([body("a", 100, true), body("b", 500)], [
      { sourceId: "a", targetId: "b", kind: "similarity", strength: 10 },
    ], 16);
    const high = stepSpatialPhysics([body("a", 100, true), body("b", 500)], [
      { sourceId: "a", targetId: "b", kind: "similarity", strength: 90 },
    ], 16);
    expect(500 - high[1].x).toBeGreaterThan(500 - low[1].x);
  });

  it("moves a related body continuously when the dragged anchor changes position", () => {
    const links = [{ sourceId: "a", targetId: "b", kind: "similarity" as const, strength: 90 }];
    const initial = stepSpatialPhysics([body("a", 100, true), body("b", 500)], links, 16);
    const afterPointerMove = stepSpatialPhysics([
      { ...body("a", 220, true) },
      initial[1],
    ], links, 16);
    expect(afterPointerMove[1].x).toBeLessThan(initial[1].x);
    expect(afterPointerMove[0].x).toBe(220);
  });

  it("keeps Wordform attraction weaker than Similarity attraction", () => {
    const similarity = stepSpatialPhysics([body("a", 100, true), body("b", 500)], [
      { sourceId: "a", targetId: "b", kind: "similarity", strength: 50 },
    ], 16);
    const wordform = stepSpatialPhysics([body("a", 100, true), body("b", 500)], [
      { sourceId: "a", targetId: "b", kind: "wordform" },
    ], 16);
    expect(500 - similarity[1].x).toBeGreaterThan(500 - wordform[1].x);
    expect(SPATIAL_PHYSICS.wordformSpring).toBeLessThan(SPATIAL_PHYSICS.similaritySpring);
  });

  it("never moves anchored objects, including when two anchors overlap", () => {
    const result = stepSpatialPhysics([body("a", 100, true), body("b", 110, true), body("c", 115)], [], 16);
    expect(result[0].x).toBe(100);
    expect(result[1].x).toBe(110);
    expect(Math.hypot(result[2].x - 115, result[2].y - 100)).toBeGreaterThan(0);
  });

  it("moves an unanchored body away from an anchored collision", () => {
    const result = stepSpatialPhysics([body("anchor", 100, true), body("free", 110)], [], 16);
    expect(Math.hypot(result[1].x - 110, result[1].y - 100)).toBeGreaterThan(0);
  });

  it("ignores missing endpoints and remains stable for empty graphs", () => {
    expect(stepSpatialPhysics([], [{ sourceId: "missing", targetId: "other", kind: "similarity" }], 16)).toEqual([]);
    expect(isSpatialPhysicsStable([])).toBe(true);
  });

  it("caps elapsed time and velocity", () => {
    const result = stepSpatialPhysics([{ ...body("free", 500), vx: 100000 }], [], 500);
    expect(Math.abs(result[0].vx)).toBeLessThanOrEqual(SPATIAL_PHYSICS.maxSpeed);
    expect(result[0].x).toBeLessThan(500 + SPATIAL_PHYSICS.maxSpeed);
  });
});
