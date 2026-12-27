export type LayoutPosition = { x: number; y: number; isAnchor: boolean; revision: number };
export type LayoutMap = Record<string, LayoutPosition>;
export type LayoutMaps = { nodes: LayoutMap; clusters: LayoutMap };
export type LayoutChanges = { nodes: Array<{ id: string } & LayoutPosition>; clusters: Array<{ id: string } & LayoutPosition> };

export const POINTER_DRAG_THRESHOLD_PX = 3;

export function hasPointerMoved(startX: number, startY: number, currentX: number, currentY: number): boolean {
  return Math.hypot(currentX - startX, currentY - startY) >= POINTER_DRAG_THRESHOLD_PX;
}

export function hasFinitePosition(value: Partial<LayoutPosition> | undefined): value is LayoutPosition {
  return Boolean(value && Number.isFinite(value.x) && Number.isFinite(value.y) &&
    typeof value.isAnchor === "boolean" && typeof value.revision === "number" && Number.isSafeInteger(value.revision) && value.revision >= 0);
}

export function filterLayoutForVisibleIds(
  layout: LayoutMaps,
  visibleNodeIds: ReadonlySet<string>,
  visibleClusterIds: ReadonlySet<string>,
): LayoutMaps {
  return {
    nodes: Object.fromEntries(Object.entries(layout.nodes).filter(([id, position]) => visibleNodeIds.has(id) && hasFinitePosition(position))),
    clusters: Object.fromEntries(Object.entries(layout.clusters).filter(([id, position]) => visibleClusterIds.has(id) && hasFinitePosition(position))),
  };
}

export function collectChangedLayout(
  current: LayoutMaps,
  persisted: LayoutMaps,
  visibleNodeIds: ReadonlySet<string>,
  visibleClusterIds: ReadonlySet<string>,
): LayoutChanges {
  const filtered = filterLayoutForVisibleIds(current, visibleNodeIds, visibleClusterIds);
  const changed = (values: LayoutMap, saved: LayoutMap) => Object.entries(values)
    .filter(([id, value]) => {
      const previous = saved[id];
      return !previous || value.x !== previous.x || value.y !== previous.y ||
        value.isAnchor !== previous.isAnchor;
    })
    .map(([id, value]) => ({ id, ...value, revision: Math.max(1, value.revision) }));
  return {
    nodes: changed(filtered.nodes, persisted.nodes),
    clusters: changed(filtered.clusters, persisted.clusters),
  };
}

export function sameGraphSnapshot<T>(current: T, next: T): boolean {
  return JSON.stringify(current) === JSON.stringify(next);
}

export function canPersistWorkspaceLayout(
  activeWorkspaceId: string | undefined,
  targetWorkspaceId: string,
  layoutLoaded: boolean,
  layoutLoadFailed: boolean,
): boolean {
  return Boolean(layoutLoaded && !layoutLoadFailed && activeWorkspaceId === targetWorkspaceId);
}

export function setPositionAnchor(position: LayoutPosition | undefined, isAnchor: boolean): LayoutPosition | undefined {
  if (!position || !hasFinitePosition(position)) return undefined;
  if (position.isAnchor === isAnchor) return position;
  return { ...position, isAnchor, revision: position.revision + 1 };
}

export function addNonPassiveWheelListener(
  target: Pick<SVGSVGElement, "addEventListener" | "removeEventListener">,
  listener: (event: WheelEvent) => void,
): () => void {
  target.addEventListener("wheel", listener as EventListener, { passive: false });
  return () => target.removeEventListener("wheel", listener as EventListener);
}

export function resetLayoutMap(
  positions: Array<{ id: string; x: number; y: number }>,
  previous: LayoutMap,
): LayoutMap {
  return Object.fromEntries(positions.map(item => {
    const prior = previous[item.id];
    return [item.id, {
      x: item.x, y: item.y, isAnchor: false, revision: (prior?.revision ?? 0) + 1,
    }];
  }));
}

export function isCurrentWorkspaceEpoch(scheduledEpoch: number, currentEpoch: number): boolean {
  return scheduledEpoch === currentEpoch;
}

export function createCoalescedTask(
  schedule: (task: () => void, delayMs: number) => number,
  cancel: (handle: number) => void,
  task: () => void,
  delayMs = 250,
) {
  let timer: number | null = null;
  return {
    schedule() {
      if (timer !== null) cancel(timer);
      timer = schedule(() => {
        timer = null;
        task();
      }, delayMs);
    },
    cancel() {
      if (timer !== null) cancel(timer);
      timer = null;
    },
  };
}

export type GraphPhysicsInputs = { profiles: unknown; meaningBonds: unknown; wordformBonds: unknown };

export function graphPhysicsInputsChanged(previous: GraphPhysicsInputs, next: GraphPhysicsInputs): boolean {
  return !sameGraphSnapshot(previous.profiles, next.profiles) ||
    !sameGraphSnapshot(previous.meaningBonds, next.meaningBonds) ||
    !sameGraphSnapshot(previous.wordformBonds, next.wordformBonds);
}

export function reconcileSavedLayout(
  current: LayoutMaps,
  submitted: LayoutChanges,
  server: LayoutMaps,
): LayoutMaps {
  const reconcile = (
    currentValues: LayoutMap,
    submittedValues: Array<{ id: string } & LayoutPosition>,
    serverValues: LayoutMap,
  ): LayoutMap => {
    const next = { ...currentValues };
    for (const sent of submittedValues) {
      const authoritative = serverValues[sent.id];
      if (!authoritative) continue;
      const latest = next[sent.id];
      const unchangedSinceSubmission = !latest ||
        (latest.x === sent.x && latest.y === sent.y && latest.isAnchor === sent.isAnchor);
      next[sent.id] = unchangedSinceSubmission
        ? authoritative
        : { ...latest, revision: Math.max(latest.revision, authoritative.revision) + 1 };
    }
    return next;
  };
  return {
    nodes: reconcile(current.nodes, submitted.nodes, server.nodes),
    clusters: reconcile(current.clusters, submitted.clusters, server.clusters),
  };
}
