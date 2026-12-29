import { describe, expect, it } from "vitest";
import { buildSpatialLinks, buildDragPropagationLinks, isSpatialPhysicsStable, SPATIAL_PHYSICS, stepSpatialPhysics, translateClusterMembers, startFollowing, dampenSpatialReleaseVelocity, attenuateSpatialReleaseForces, type SpatialBody } from "./spatial-physics";

const body = (id: string, x: number, isAnchor = false): SpatialBody => ({
  id, x, y: 100, vx: 0, vy: 0, isAnchor, width: 150, height: 62,
});

describe("spatial physics", () => {
  it("attenuates residual velocity when a drag is released without moving anchors or active kinematic bodies", () => {
    const input: SpatialBody[] = [
      { ...body("moving", 100), vx: 120, vy: -80 },
      { ...body("anchor", 200, true), vx: 50, vy: 40 },
      { ...body("kinematic", 300), isKinematic: true, vx: 30, vy: 20 },
    ];
    const result = dampenSpatialReleaseVelocity(input);
    expect(result[0].vx).toBeCloseTo(120 * SPATIAL_PHYSICS.releaseVelocityRetention);
    expect(result[0].vy).toBeCloseTo(-80 * SPATIAL_PHYSICS.releaseVelocityRetention);
    expect(result[1]).toBe(input[1]);
    expect(result[2]).toBe(input[2]);
    expect(input[0].vx).toBe(120);
  });

  it("reduces post-release velocity without weakening live relationship propagation", () => {
    expect(SPATIAL_PHYSICS.releaseVelocityRetention).toBe(0.55);
    expect(SPATIAL_PHYSICS.releaseSpringForceScale).toBe(0.35);
    expect(SPATIAL_PHYSICS.similaritySpring).toBe(28);
    expect(SPATIAL_PHYSICS.wordformSpring).toBe(12);
    expect(SPATIAL_PHYSICS.homeSpring).toBe(8);
    expect(SPATIAL_PHYSICS.collisionStrength).toBe(80);
    expect(SPATIAL_PHYSICS.dampingPerFrame).toBe(0.86);
    expect(SPATIAL_PHYSICS.maxSpeed).toBe(420);
  });



  it("reduces relationship spring response only after release, without changing propagation weights", () => {
    const liveLinks = [{ sourceId: "a", targetId: "b", kind: "similarity" as const, strength: 100, propagationWeight: 0.42, restOffset: { x: 400, y: 0 } }];
    const releasedLinks = attenuateSpatialReleaseForces(liveLinks);
    const start = [body("a", 100), body("b", 300)];
    const live = stepSpatialPhysics(start, liveLinks, 16);
    const released = stepSpatialPhysics(start, releasedLinks, 16);
    const liveMovement = Math.hypot(live[0].x - 100, live[1].x - 300);
    const releasedMovement = Math.hypot(released[0].x - 100, released[1].x - 300);
    expect(releasedMovement).toBeCloseTo(liveMovement * SPATIAL_PHYSICS.releaseSpringForceScale, 4);
    expect(releasedLinks[0].propagationWeight).toBe(liveLinks[0].propagationWeight);
    expect("releaseForceScale" in liveLinks[0]).toBe(false);
    expect(releasedLinks[0].releaseForceScale).toBe(0.35);
  });

  it("moves previously anchored members while preserving their stored flag during Cluster translation", () => {
    const next = translateClusterMembers({
      fixed: { x: 10, y: 20, isAnchor: true, revision: 3 },
      movable: { x: 30, y: 40, isAnchor: false, revision: 2 },
    }, ["fixed", "movable", "new"], { x: 15, y: -5 }, new Map([["new", { x: 50, y: 60 }]]));
    expect(next.fixed).toEqual({ x: 25, y: 15, isAnchor: true, revision: 4 });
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

  it("holds the active dragged Node kinematically without persisting an anchor", () => {
    const result = stepSpatialPhysics([
      { ...body("dragged", 200), isKinematic: true },
      body("following", 500),
    ], [{ sourceId: "dragged", targetId: "following", kind: "similarity", strength: 100, restOffset: { x: 400, y: 0 } }], 16);
    expect(result[0].x).toBe(200);
    expect(result[0].isAnchor).toBe(false);
    expect(result[1].x).toBeGreaterThan(500);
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


  it("uses directional Specificity weighting in both drag directions", () => {
    const link = { sourceId: "specific", targetId: "general", kind: "similarity" as const, strength: 100, specificityDirection: "SOURCE_MORE" as const };
    const fromSpecific = buildDragPropagationLinks([link], ["specific"])[0].propagationWeight!;
    const fromGeneral = buildDragPropagationLinks([link], ["general"])[0].propagationWeight!;
    expect(fromSpecific).toBeGreaterThan(fromGeneral);
    expect(fromGeneral).toBeCloseTo(fromSpecific * SPATIAL_PHYSICS.specificityReverseWeight);
  });

  it("deduplicates cycles and alternate paths by the strongest cumulative route", () => {
    const link = (sourceId: string, targetId: string, strength = 100) => ({ sourceId, targetId, kind: "similarity" as const, strength });
    const propagated = buildDragPropagationLinks([link("a", "b"), link("b", "c"), link("a", "c", 20), link("c", "a", 0)], ["a"]);
    expect(propagated.filter(item => item.targetId === "c")).toHaveLength(1);
    expect(propagated.find(item => item.targetId === "c")?.propagationWeight).toBeCloseTo(SPATIAL_PHYSICS.propagationDecay ** 2);
  });

  it("expands a Wordform Bond to every visible SenseNode pair", () => {
    const links = buildSpatialLinks([], [{ wordProfileAId: "pa", wordProfileBId: "pb" }],
      new Set(["a1", "a2", "b1", "b2"]), new Map([["pa", ["a1", "a2", "hidden-a"]], ["pb", ["b1", "b2", "hidden-b"]]]), true);
    expect(links).toHaveLength(4);
    expect(links.map(item => [item.sourceId, item.targetId])).toEqual([["a1", "b1"], ["a1", "b2"], ["a2", "b1"], ["a2", "b2"]]);
  });

  it("reads Specificity only from Similarity Bonds and keeps Antonym display-only", () => {
    const links = buildSpatialLinks([
      { type: "ANTONYM", senseNodeAId: "a", senseNodeBId: "b", strength: 100, directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_GREATER_THAN_B" }] },
      { type: "SIMILARITY", senseNodeAId: "a", senseNodeBId: "b", strength: 100, directionalAttributes: [{ dimension: "SPECIFICITY", relation: "A_GREATER_THAN_B" }] },
    ], [], new Set(["a", "b"]), new Map(), true);
    expect(links).toEqual([{ sourceId: "a", targetId: "b", kind: "similarity", strength: 100, specificityDirection: "SOURCE_MORE" }]);
  });

  it("does not move a linked pair until something is dragged", () => {
    const { links, bodies } = startFollowing([{ sourceId: "a", targetId: "b", kind: "similarity", strength: 100 }], [body("a", 0), body("b", 600)]);
    expect(run(bodies, links, 30).map(item => item.x)).toEqual([0, 600]);
  });

  it("propagates beyond two hops with monotonically attenuated influence", () => {
    const link = (sourceId: string, targetId: string) => ({ sourceId, targetId, kind: "similarity" as const, strength: 100 });
    const links = [link("a", "b"), link("b", "c"), link("c", "d"), link("d", "e")];
    const propagated = buildDragPropagationLinks(links, ["a"]);
    expect(propagated.map(item => item.targetId)).toEqual(["b", "c", "d", "e"]);
    expect(propagated[0].propagationWeight).toBeCloseTo(SPATIAL_PHYSICS.propagationDecay);
    expect(propagated[1].propagationWeight).toBeCloseTo(SPATIAL_PHYSICS.propagationDecay ** 2);
    expect(propagated[2].propagationWeight).toBeCloseTo(SPATIAL_PHYSICS.propagationDecay ** 3);
    expect(propagated[3].propagationWeight).toBeCloseTo(SPATIAL_PHYSICS.propagationDecay ** 4);
  });
});
