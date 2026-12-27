import { describe, expect, it } from "vitest";
import { buildSpatialLinks, isSpatialPhysicsStable, SPATIAL_PHYSICS, stepSpatialPhysics, neighborhoodLinks, translateClusterMembers, startFollowing, type SpatialBody } from "./spatial-physics";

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

  const run = (bodies: SpatialBody[], links: Parameters<typeof stepSpatialPhysics>[1], frames: number) => {
    for (let frame = 0; frame < frames; frame++) bodies = stepSpatialPhysics(bodies, links, 1000 / 60);
    return bodies;
  };

  it.each([
    ["strong Similarity", { kind: "similarity" as const, strength: 100 }, 200],
    ["medium Similarity", { kind: "similarity" as const, strength: 50 }, 180],
    ["Wordform", { kind: "wordform" as const }, 150],
  ])("moves a %s neighbour along with a 300px sideways drag", (_name, kind, minimum) => {
    const start = [body("a", 0, true), body("b", 400)];
    const { links, bodies } = startFollowing([{ sourceId: "a", targetId: "b", ...kind }], start);
    const after = run([{ ...bodies[0], y: 400 }, bodies[1]], links, 60);
    expect(after[1].y - 100).toBeGreaterThan(minimum);
    expect(run(after, links, 120)[1].y - 100).toBeLessThan(300);
  });

  it("does not move a linked pair until something is dragged", () => {
    const { links, bodies } = startFollowing([{ sourceId: "a", targetId: "b", kind: "similarity", strength: 100 }], [body("a", 0), body("b", 600)]);
    expect(run(bodies, links, 30).map(item => item.x)).toEqual([0, 600]);
  });

  it("limits springs to two hops around the dragged Node", () => {
    const link = (sourceId: string, targetId: string) => ({ sourceId, targetId, kind: "similarity" as const });
    const links = [link("a", "b"), link("c", "b"), link("c", "d"), link("x", "y")];
    expect(neighborhoodLinks(links, ["a"])).toEqual([links[0], links[1]]);
  });
});
