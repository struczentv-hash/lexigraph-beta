import { describe, expect, it, vi } from "vitest";
import {
  addNonPassiveWheelListener, canPersistWorkspaceLayout, collectChangedLayout, createCoalescedTask,
  filterLayoutForVisibleIds, hasFinitePosition, hasPointerMoved, sameGraphSnapshot,
  graphPhysicsInputsChanged, isCurrentWorkspaceEpoch, reconcileSavedLayout, resetLayoutMap, setPositionAnchor, type LayoutMaps,
} from "./graph-layout-persistence";

const pos = (x: number, y: number, isAnchor = false, revision = 1) => ({ x, y, isAnchor, revision });

describe("Graph layout persistence guards", () => {
  it("does not treat a click or sub-threshold pointer jitter as a drag", () => {
    expect(hasPointerMoved(10, 10, 11, 11)).toBe(false);
    expect(hasPointerMoved(10, 10, 13, 10)).toBe(true);
  });

  it("never accepts a position without finite x and y", () => {
    expect(hasFinitePosition({ isAnchor: true, revision: 1 } as never)).toBe(false);
    expect(hasFinitePosition({ x: Number.NaN, y: 2, isAnchor: true, revision: 1 })).toBe(false);
    expect(hasFinitePosition(pos(1, 2))).toBe(true);
  });

  it("filters deleted and no-longer-visible Node and Cluster IDs", () => {
    const layout: LayoutMaps = {
      nodes: { live: pos(1, 2), deleted: pos(3, 4) },
      clusters: { current: pos(5, 6), removed: pos(7, 8) },
    };
    expect(filterLayoutForVisibleIds(layout, new Set(["live"]), new Set(["current"]))).toEqual({
      nodes: { live: pos(1, 2) }, clusters: { current: pos(5, 6) },
    });
  });

  it("does not save across Workspace changes or after a failed layout load", () => {
    expect(canPersistWorkspaceLayout("workspace-a", "workspace-a", true, false)).toBe(true);
    expect(canPersistWorkspaceLayout("workspace-b", "workspace-a", true, false)).toBe(false);
    expect(canPersistWorkspaceLayout("workspace-a", "workspace-a", false, true)).toBe(false);
  });

  it("omits unchanged layout entries and returns only changed visible positions", () => {
    const current: LayoutMaps = {
      nodes: { same: pos(1, 2), changed: pos(9, 9, true, 2), stale: pos(0, 0) },
      clusters: { cluster: pos(6, 5, false, 2) },
    };
    const persisted: LayoutMaps = {
      nodes: { same: pos(1, 2), changed: pos(8, 8, false, 1) },
      clusters: { cluster: pos(5, 5, false, 1) },
    };
    expect(collectChangedLayout(current, persisted, new Set(["same", "changed"]), new Set(["cluster"]))).toEqual({
      nodes: [{ id: "changed", ...pos(9, 9, true, 2) }],
      clusters: [{ id: "cluster", ...pos(6, 5, false, 2) }],
    });
  });

  it("invalidates animation callbacks from an older Workspace epoch", () => {
    expect(isCurrentWorkspaceEpoch(4, 4)).toBe(true);
    expect(isCurrentWorkspaceEpoch(4, 5)).toBe(false);
  });

  it("coalesces focus and visibility events into one silent refresh", () => {
    let nextHandle = 0;
    const callbacks = new Map<number, () => void>();
    const schedule = vi.fn((task: () => void) => {
      const handle = ++nextHandle;
      callbacks.set(handle, task);
      return handle;
    });
    const cancel = vi.fn((handle: number) => { callbacks.delete(handle); });
    const refresh = vi.fn();
    const coalescer = createCoalescedTask(schedule, cancel, refresh, 250);
    coalescer.schedule();
    coalescer.schedule();
    expect(schedule).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenCalledWith(1);
    expect(callbacks.size).toBe(1);
    callbacks.get(2)?.();
    expect(refresh).toHaveBeenCalledOnce();
    coalescer.cancel();
  });

  it("restarts physics only when Node or Bond graph inputs actually change", () => {
    const previous = { profiles: [{ id: "p1" }], meaningBonds: [{ id: "b1" }], wordformBonds: [] };
    expect(graphPhysicsInputsChanged(previous, {
      profiles: [{ id: "p1" }], meaningBonds: [{ id: "b1" }], wordformBonds: [],
    })).toBe(false);
    expect(graphPhysicsInputsChanged(previous, {
      profiles: [{ id: "p1" }], meaningBonds: [{ id: "b2" }], wordformBonds: [],
    })).toBe(true);
  });

  it("preserves graph snapshot identity when fetched data is unchanged", () => {
    expect(sameGraphSnapshot([{ id: "a", name: "one" }], [{ id: "a", name: "one" }])).toBe(true);
    expect(sameGraphSnapshot([{ id: "a" }], [{ id: "b" }])).toBe(false);
  });

  it("adopts server coordinates and revision when a stale save is rejected", () => {
    const submitted = { nodes: [{ id: "n1", ...pos(20, 30, true, 6) }], clusters: [] };
    const reconciled = reconcileSavedLayout(
      { nodes: { n1: pos(20, 30, true, 6) }, clusters: {} },
      submitted,
      { nodes: { n1: pos(5, 8, false, 12) }, clusters: {} },
    );
    expect(reconciled.nodes.n1).toEqual(pos(5, 8, false, 12));
  });

  it("preserves a newer local edit while rebasing it above the acknowledged server revision", () => {
    const submitted = { nodes: [{ id: "n1", ...pos(20, 30, true, 6) }], clusters: [] };
    const reconciled = reconcileSavedLayout(
      { nodes: { n1: pos(25, 35, true, 7) }, clusters: {} },
      submitted,
      { nodes: { n1: pos(5, 8, false, 12) }, clusters: {} },
    );
    expect(reconciled.nodes.n1).toEqual(pos(25, 35, true, 13));
  });

  it("unpins only an existing finite position and increments its revision", () => {
    expect(setPositionAnchor(undefined, false)).toBeUndefined();
    expect(setPositionAnchor(pos(1, 2, true, 4), false)).toEqual(pos(1, 2, false, 5));
    expect(setPositionAnchor(pos(1, 2, false, 4), false)).toEqual(pos(1, 2, false, 4));
  });

  it("resets every visible object to its initial position and clears manual anchors", () => {
    expect(resetLayoutMap([
      { id: "a", x: 10, y: 20 },
      { id: "b", x: 30, y: 40 },
    ], { a: pos(99, 99, true, 5) })).toEqual({
      a: pos(10, 20, false, 6),
      b: pos(30, 40, false, 1),
    });
  });

  it("registers wheel handling as non-passive and removes the same listener", () => {
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    const target = { addEventListener, removeEventListener } as unknown as SVGSVGElement;
    const listener = vi.fn();
    const cleanup = addNonPassiveWheelListener(target, listener);
    expect(addEventListener).toHaveBeenCalledWith("wheel", listener, { passive: false });
    cleanup();
    expect(removeEventListener).toHaveBeenCalledWith("wheel", listener);
  });
});
