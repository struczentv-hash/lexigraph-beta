export type SpatialBody = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isAnchor: boolean;
  /** Temporarily fixed to the pointer during an active drag; never persisted. */
  isKinematic?: boolean;
  width: number;
  height: number;
  /** Where the body was when a drag started; a weak spring keeps it from following all the way. */
  home?: { x: number; y: number };
};

export type SpatialLayoutPosition = { x: number; y: number; isAnchor: boolean; revision: number };

export function translateClusterMembers(
  current: Record<string, SpatialLayoutPosition>,
  memberIds: string[],
  delta: { x: number; y: number },
  fallback: Map<string, { x: number; y: number }>,
): Record<string, SpatialLayoutPosition> {
  const next = { ...current };
  for (const id of memberIds) {
    const origin = next[id] ?? fallback.get(id);
    if (!origin) continue;
    next[id] = {
      x: origin.x + delta.x, y: origin.y + delta.y,
      isAnchor: next[id]?.isAnchor ?? false, revision: (next[id]?.revision ?? 0) + 1,
    };
  }
  return next;
}

export type SpatialLink = {
  sourceId: string;
  targetId: string;
  kind: "similarity" | "wordform";
  strength?: number;
  specificityDirection?: "SOURCE_MORE" | "TARGET_MORE" | "EQUAL";
  /** Cumulative path influence when this is a synthetic root-to-target drag spring. */
  propagationWeight?: number;
  /** Target minus source position that the spring keeps; without it, only preferredDistance is kept. */
  restOffset?: { x: number; y: number };
  /** Applied only during post-release settling, never while the pointer drag is active. */
  releaseForceScale?: number;
};

export const SPATIAL_PHYSICS = {
  preferredDistance: 230,
  // Stiffness in 1/s². About 20 is critically damped with dampingPerFrame below.
  similaritySpring: 28,
  wordformSpring: 12,
  /** Initial tunable default for attenuation per relationship hop. */
  propagationDecay: 0.68,
  /** Reverse-direction influence when the dragged endpoint is less specific. */
  specificityReverseWeight: 0.35,
  homeSpring: 8,
  collisionStrength: 80,
  dampingPerFrame: 0.86,
  maxSpeed: 420,
  /** Retained velocity immediately after releasing a dragged Node. */
  releaseVelocityRetention: 0.55,
  /** Spring-force scale during post-release settling; live drag propagation is unchanged. */
  releaseSpringForceScale: 0.35,
  stableSpeed: 4,
  maxStepMs: 32,
  stableFrames: 12,
  maxSimulationMs: 8000,
} as const;

export function buildSpatialLinks(
  meaningBonds: Array<{
    type: "SIMILARITY" | "ANTONYM";
    senseNodeAId: string;
    senseNodeBId: string;
    strength: number;
    directionalAttributes?: Array<{
      dimension: "INTENSITY" | "FORMALITY" | "SPECIFICITY";
      relation: "A_LESS_THAN_B" | "A_GREATER_THAN_B" | "A_EQUAL_TO_B";
    }> | null;
  }>,
  wordformBonds: Array<{ wordProfileAId: string; wordProfileBId: string }>,
  visibleNodeIds: Set<string>,
  nodesByProfile: Map<string, string[]>,
  includeWordforms: boolean,
): SpatialLink[] {
  const links: SpatialLink[] = meaningBonds
    .filter(bond => bond.type === "SIMILARITY" && visibleNodeIds.has(bond.senseNodeAId) && visibleNodeIds.has(bond.senseNodeBId))
    .map(bond => {
      const specificity = bond.directionalAttributes?.find(attribute => attribute.dimension === "SPECIFICITY");
      const specificityDirection = specificity?.relation === "A_GREATER_THAN_B" ? "SOURCE_MORE"
        : specificity?.relation === "A_LESS_THAN_B" ? "TARGET_MORE"
          : specificity?.relation === "A_EQUAL_TO_B" ? "EQUAL" : undefined;
      return { sourceId: bond.senseNodeAId, targetId: bond.senseNodeBId, kind: "similarity" as const, strength: bond.strength, specificityDirection };
    });
  if (includeWordforms) {
    const seen = new Set<string>();
    for (const bond of wordformBonds) {
      const sourceIds = nodesByProfile.get(bond.wordProfileAId) ?? [];
      const targetIds = nodesByProfile.get(bond.wordProfileBId) ?? [];
      for (const sourceId of sourceIds) for (const targetId of targetIds) {
        if (!visibleNodeIds.has(sourceId) || !visibleNodeIds.has(targetId) || sourceId === targetId) continue;
        const key = [sourceId, targetId].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        links.push({ sourceId, targetId, kind: "wordform" });
      }
    }
  }
  return links;
}

/** One strongest cumulative path per reachable Node; cycles and alternate routes cannot multiply force. */
export function buildDragPropagationLinks(links: SpatialLink[], seedIds: string[]): SpatialLink[] {
  const seeds = [...new Set(seedIds)];
  if (!seeds.length) return [];
  const seedSet = new Set(seeds);
  const adjacency = new Map<string, Array<{ id: string; weight: number }>>();
  const add = (from: string, to: string, weight: number) => {
    const edges = adjacency.get(from) ?? [];
    edges.push({ id: to, weight });
    adjacency.set(from, edges);
  };
  for (const link of links) {
    const base = link.kind === "similarity"
      ? 0.25 + clamp(link.strength ?? 0, 0, 100) / 100 * 0.75
      : SPATIAL_PHYSICS.wordformSpring / SPATIAL_PHYSICS.similaritySpring;
    const sourceToTarget = link.specificityDirection === "TARGET_MORE" ? SPATIAL_PHYSICS.specificityReverseWeight : 1;
    const targetToSource = link.specificityDirection === "SOURCE_MORE" ? SPATIAL_PHYSICS.specificityReverseWeight : 1;
    const perHop = SPATIAL_PHYSICS.propagationDecay;
    add(link.sourceId, link.targetId, base * sourceToTarget * perHop);
    add(link.targetId, link.sourceId, base * targetToSource * perHop);
  }
  const best = new Map<string, { weight: number; originId: string }>();
  const queue: Array<{ id: string; weight: number; originId: string }> = [];
  for (const id of seeds) { best.set(id, { weight: 1, originId: id }); queue.push({ id, weight: 1, originId: id }); }
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const edge of adjacency.get(current.id) ?? []) {
      if (seedSet.has(edge.id)) continue;
      const weight = current.weight * edge.weight;
      const previous = best.get(edge.id);
      if (previous && previous.weight >= weight) continue;
      best.set(edge.id, { weight, originId: current.originId });
      queue.push({ id: edge.id, weight, originId: current.originId });
    }
  }
  return [...best.entries()].filter(([id]) => !seedSet.has(id)).map(([targetId, result]) => ({
    sourceId: result.originId, targetId, kind: "similarity" as const, strength: 100, propagationWeight: result.weight,
  }));
}

/** Prepares a drag: linked bodies follow by keeping their current relative position. */
export function startFollowing(links: SpatialLink[], bodies: SpatialBody[]): { links: SpatialLink[]; bodies: SpatialBody[] } {
  const byId = new Map(bodies.map(body => [body.id, body]));
  return {
    bodies: bodies.map(body => ({ ...body, home: { x: body.x, y: body.y } })),
    links: links.map(link => {
      const a = byId.get(link.sourceId), b = byId.get(link.targetId);
      return a && b ? { ...link, restOffset: { x: b.x - a.x, y: b.y - a.y } } : link;
    }),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** One deterministic, bounded physics step. It mutates no canonical graph data. */
export function stepSpatialPhysics(
  input: SpatialBody[],
  links: SpatialLink[],
  elapsedMs: number,
): SpatialBody[] {
  const dt = clamp(elapsedMs, 1, SPATIAL_PHYSICS.maxStepMs) / 1000;
  const bodies = input.map(body => ({ ...body }));
  const byId = new Map(bodies.map(body => [body.id, body]));
  const ax = new Map<string, number>();
  const ay = new Map<string, number>();
  const totalWeight = new Map<string, number>();
  for (const body of bodies) { ax.set(body.id, 0); ay.set(body.id, 0); }

  for (const link of links) {
    const a = byId.get(link.sourceId), b = byId.get(link.targetId);
    if (!a || !b || a.id === b.id) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const weight = (link.kind === "similarity"
      ? 0.25 + clamp(link.strength ?? 0, 0, 100) / 100 * 0.75
      : 1) * (link.propagationWeight ?? 1);
    const spring = link.kind === "similarity" ? SPATIAL_PHYSICS.similaritySpring : SPATIAL_PHYSICS.wordformSpring;
    const stretch = (distance - SPATIAL_PHYSICS.preferredDistance) / distance;
    const errorX = link.restOffset ? dx - link.restOffset.x : dx * stretch;
    const errorY = link.restOffset ? dy - link.restOffset.y : dy * stretch;
    totalWeight.set(a.id, (totalWeight.get(a.id) ?? 0) + weight);
    totalWeight.set(b.id, (totalWeight.get(b.id) ?? 0) + weight);
    const releaseScale = clamp(link.releaseForceScale ?? 1, 0, 1);
    const fx = errorX * spring * weight * releaseScale;
    const fy = errorY * spring * weight * releaseScale;
    if (!a.isAnchor && !a.isKinematic) { ax.set(a.id, ax.get(a.id)! + fx); ay.set(a.id, ay.get(a.id)! + fy); }
    if (!b.isAnchor && !b.isKinematic) { ax.set(b.id, ax.get(b.id)! - fx); ay.set(b.id, ay.get(b.id)! - fy); }
  }

  // Average over a body's links so that well-connected nodes do not become stiff and oscillate.
  for (const [id, weight] of totalWeight) {
    if (weight <= 1) continue;
    ax.set(id, ax.get(id)! / weight);
    ay.set(id, ay.get(id)! / weight);
  }

  for (const body of bodies) {
    if (body.isAnchor || body.isKinematic || !body.home) continue;
    ax.set(body.id, ax.get(body.id)! + (body.home.x - body.x) * SPATIAL_PHYSICS.homeSpring);
    ay.set(body.id, ay.get(body.id)! + (body.home.y - body.y) * SPATIAL_PHYSICS.homeSpring);
  }

  // Spatial hashing keeps collision checks near-linear for large canvases.
  const cellSize = 200;
  const grid = new Map<string, SpatialBody[]>();
  const cellKey = (x: number, y: number) => `${x}:${y}`;
  for (const body of bodies) {
    const cellX = Math.floor(body.x / cellSize), cellY = Math.floor(body.y / cellSize);
    const key = cellKey(cellX, cellY);
    const bucket = grid.get(key) ?? [];
    bucket.push(body); grid.set(key, bucket);
  }
  const checked = new Set<string>();
  for (const a of bodies) {
    const cellX = Math.floor(a.x / cellSize), cellY = Math.floor(a.y / cellSize);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      for (const b of grid.get(cellKey(cellX + ox, cellY + oy)) ?? []) {
        if (a.id === b.id) continue;
        const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
        if (checked.has(pairKey)) continue;
        checked.add(pairKey);
        const overlapX = (a.width + b.width) / 2 + 14 - Math.abs(b.x - a.x);
        const overlapY = (a.height + b.height) / 2 + 14 - Math.abs(b.y - a.y);
        if (overlapX <= 0 || overlapY <= 0) continue;
        const horizontal = overlapX < overlapY;
        const direction = horizontal ? Math.sign(b.x - a.x || 1) : Math.sign(b.y - a.y || 1);
        const amount = Math.min(horizontal ? overlapX : overlapY, 90) * SPATIAL_PHYSICS.collisionStrength;
        const component = horizontal ? ax : ay;
        const aFixed = a.isAnchor || a.isKinematic;
        const bFixed = b.isAnchor || b.isKinematic;
        if (!aFixed && !bFixed) {
          component.set(a.id, component.get(a.id)! - direction * amount * 0.5);
          component.set(b.id, component.get(b.id)! + direction * amount * 0.5);
        } else if (!aFixed) {
          component.set(a.id, component.get(a.id)! - direction * amount);
        } else if (!bFixed) {
          component.set(b.id, component.get(b.id)! + direction * amount);
        }
      }
    }
  }

  const damping = Math.pow(SPATIAL_PHYSICS.dampingPerFrame, dt * 60);
  return bodies.map(body => {
    if (body.isAnchor || body.isKinematic) return { ...body, vx: 0, vy: 0 };
    const vx = clamp((body.vx + ax.get(body.id)! * dt) * damping, -SPATIAL_PHYSICS.maxSpeed, SPATIAL_PHYSICS.maxSpeed);
    const vy = clamp((body.vy + ay.get(body.id)! * dt) * damping, -SPATIAL_PHYSICS.maxSpeed, SPATIAL_PHYSICS.maxSpeed);
    return { ...body, x: body.x + vx * dt, y: body.y + vy * dt, vx, vy };
  });
}

/** Reduces relationship spring force only during settling after pointer release. */
export function attenuateSpatialReleaseForces(links: SpatialLink[]): SpatialLink[] {
  return links.map(link => ({ ...link, releaseForceScale: SPATIAL_PHYSICS.releaseSpringForceScale }));
}

/** Attenuates residual motion once when a direct drag ends, reducing post-release overshoot. */
export function dampenSpatialReleaseVelocity(bodies: SpatialBody[]): SpatialBody[] {
  return bodies.map(body => body.isAnchor || body.isKinematic
    ? body
    : {
      ...body,
      vx: body.vx * SPATIAL_PHYSICS.releaseVelocityRetention,
      vy: body.vy * SPATIAL_PHYSICS.releaseVelocityRetention,
    });
}

export function isSpatialPhysicsStable(bodies: SpatialBody[]) {
  return bodies.every(body => body.isAnchor || body.isKinematic || Math.hypot(body.vx, body.vy) < SPATIAL_PHYSICS.stableSpeed);
}
