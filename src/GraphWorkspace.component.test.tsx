import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => {
  type Slot = { value?: unknown; deps?: unknown[]; cleanup?: (() => void) | void; initialized?: boolean };
  const slots: Slot[] = [];
  const pending: Array<{ index: number; effect: () => void | (() => void) }> = [];
  let cursor = 0;
  const sameDeps = (a?: unknown[], b?: unknown[]) =>
    Boolean(a && b && a.length === b.length && a.every((value, index) => Object.is(value, b[index])));
  function begin() { cursor = 0; pending.length = 0; }
  function useState<T>(initial: T | (() => T)): [T, (value: T | ((current: T) => T)) => void] {
    const index = cursor++;
    if (!slots[index]?.initialized) slots[index] = { value: typeof initial === "function" ? (initial as () => T)() : initial, initialized: true };
    return [slots[index].value as T, value => {
      const current = slots[index].value as T;
      slots[index].value = typeof value === "function" ? (value as (current: T) => T)(current) : value;
    }];
  }
  function useRef<T>(initial: T): { current: T } {
    const index = cursor++;
    if (!slots[index]?.initialized) slots[index] = { value: { current: initial }, initialized: true };
    return slots[index].value as { current: T };
  }
  function useMemo<T>(factory: () => T, deps: unknown[]): T {
    const index = cursor++;
    const slot = slots[index];
    if (!slot?.initialized || !sameDeps(slot.deps, deps)) {
      slots[index] = { value: factory(), deps: [...deps], initialized: true };
    }
    return slots[index].value as T;
  }
  function useCallback<T extends (...args: never[]) => unknown>(callback: T, deps: unknown[]): T {
    return useMemo(() => callback, deps);
  }
  function useEffect(effect: () => void | (() => void), deps?: unknown[]) {
    const index = cursor++;
    const slot = slots[index];
    if (!slot?.initialized || !sameDeps(slot.deps, deps)) {
      slots[index] = { ...slot, deps: deps ? [...deps] : undefined, initialized: true };
      pending.push({ index, effect });
    }
  }
  function flushEffects() {
    while (pending.length) {
      const batch = pending.splice(0);
      for (const item of batch) {
        const slot = slots[item.index];
        if (typeof slot.cleanup === "function") slot.cleanup();
        slot.cleanup = item.effect();
      }
    }
  }
  function unmount() {
    for (const slot of [...slots].reverse()) if (typeof slot.cleanup === "function") slot.cleanup();
    slots.length = 0;
    pending.length = 0;
    cursor = 0;
  }
  function reset() { unmount(); }
  return { begin, useState, useRef, useMemo, useCallback, useEffect, flushEffects, unmount, reset };
});

vi.mock("react", () => ({
  useState: hooks.useState,
  useRef: hooks.useRef,
  useMemo: hooks.useMemo,
  useCallback: hooks.useCallback,
  useEffect: hooks.useEffect,
  useLayoutEffect: hooks.useEffect,
}));

import GraphWorkspace from "./GraphWorkspace";

type Request = { path: string; init?: RequestInit };
type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void };
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

const profile = {
  id: "profile-a", headword: "alpha", cefrBand: "A1",
  senses: [{ id: "sense-a", partOfSpeech: "NOUN", vietnameseMeaning: "nghĩa" }],
};
const initialLayout = {
  nodes: [{ senseNodeId: "sense-a", x: 100, y: 100, isAnchor: false, revision: 1 }],
  clusters: [],
};
function savedResponse(nodes: Array<{ x: number; y: number; isAnchor: boolean; revision: number }>) {
  return { nodes: nodes.map(item => ({ senseNodeId: "sense-a", ...item })), clusters: [] };
}

function findElement(tree: unknown, predicate: (element: any) => boolean): any {
  if (Array.isArray(tree)) {
    for (const child of tree) { const found = findElement(child, predicate); if (found) return found; }
    return null;
  }
  if (!tree || typeof tree !== "object") return null;
  const element = tree as any;
  if (element.props && predicate(element)) return element;
  return findElement(element.props?.children, predicate);
}
function textContent(value: unknown): string {
  if (Array.isArray(value)) return value.map(textContent).join("");
  if (value === null || value === undefined || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return textContent((value as any).props?.children);
}
function flushRender(props: { apiRequest: (path: string, init?: RequestInit) => Promise<any>; workspaceId?: string }) {
  hooks.begin();
  const tree = GraphWorkspace(props);
  hooks.flushEffects();
  return tree;
}
async function settle() {
  for (let index = 0; index < 12; index++) await Promise.resolve();
}
function nodeElement(tree: unknown) {
  return findElement(tree, element => element.type === "g" && element.props["data-spatial-node-id"] === "sense-a");
}
function layoutPutRequests(requests: Request[], workspaceId = "workspace-a") {
  return requests.filter(request => request.path === `/workspaces/${workspaceId}/layout` && request.init?.method === "PUT");
}

let timers: Map<number, { callback: () => void; delay: number }>;
let nextTimer: number;
let windowMock: any;
let documentMock: any;

beforeEach(() => {
  hooks.reset();
  vi.stubGlobal("HTMLElement", class HTMLElement {});
  timers = new Map();
  nextTimer = 0;
  windowMock = {
    setTimeout: vi.fn((callback: () => void, delay = 0) => {
      const id = ++nextTimer; timers.set(id, { callback, delay }); return id;
    }),
    clearTimeout: vi.fn((id: number) => { timers.delete(id); }),
    setInterval: vi.fn(() => ++nextTimer),
    clearInterval: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    requestAnimationFrame: vi.fn(() => ++nextTimer),
    cancelAnimationFrame: vi.fn(),
    matchMedia: vi.fn(() => ({ matches: false })),
    confirm: vi.fn(() => false),
  };
  documentMock = {
    visibilityState: "visible",
    activeElement: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    querySelector: vi.fn(() => null),
  };
  vi.stubGlobal("window", windowMock);
  vi.stubGlobal("document", documentMock);
  vi.stubGlobal("cancelAnimationFrame", windowMock.cancelAnimationFrame);
});
afterEach(() => {
  hooks.unmount();
  vi.unstubAllGlobals();
});

function runTimeouts(delay: number) {
  const ready = [...timers.entries()].filter(([, timer]) => timer.delay === delay);
  for (const [id, timer] of ready) {
    timers.delete(id);
    timer.callback();
  }
}

function createApi(onPut?: (request: Request) => Promise<any>, layout = initialLayout) {
  const requests: Request[] = [];
  const apiRequest = vi.fn((path: string, init?: RequestInit) => {
    requests.push({ path, init });
    if (path.endsWith("/camera")) {
      if (init?.method === "PUT") {
        const body = JSON.parse(String(init.body));
        return Promise.resolve({ x: body.x, y: body.y, scale: body.scale, revision: body.expectedRevision + 1 });
      }
      return Promise.resolve({ x: 0, y: 0, scale: 1, revision: 0 });
    }
    if (init?.method === "PUT") {
      return onPut ? onPut({ path, init }) : Promise.resolve(savedResponse(JSON.parse(String(init.body)).nodes));
    }
    if (path.endsWith("/graph")) return Promise.resolve({ wordProfiles: [profile], meaningBonds: [], wordformBonds: [], clusters: [] });
    if (path.endsWith("/layout")) return Promise.resolve(layout);
    if (path === "/media/me") return Promise.resolve({ assets: [], preferences: [] });
    if (path.startsWith("/media/system")) return Promise.resolve([]);
    return Promise.resolve([]);
  });
  return { apiRequest, requests };
}

async function renderLoaded(apiRequest: (path: string, init?: RequestInit) => Promise<any>, workspaceId = "workspace-a") {
  let tree = flushRender({ apiRequest, workspaceId });
  await settle();
  tree = flushRender({ apiRequest, workspaceId });
  await settle();
  tree = flushRender({ apiRequest, workspaceId });
  return tree;
}

describe("GraphWorkspace lifecycle regressions", () => {
  it("attaches non-passive wheel zoom when the conditional SVG mounts and detaches it on remount", async () => {
    const { apiRequest } = createApi();
    const tree = await renderLoaded(apiRequest);
    const svg = findElement(tree, element => element.type === "svg");
    expect(svg).toBeTruthy();

    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    const svgElement = {
      addEventListener, removeEventListener,
      getScreenCTM: () => null,
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 420 }),
    } as unknown as SVGSVGElement;
    const ref = svg.props.ref ?? svg.ref;
    const cleanup = ref(svgElement) as () => void;
    expect(addEventListener).toHaveBeenCalledWith("wheel", expect.any(Function), { passive: false });
    const listener = addEventListener.mock.calls[0][1] as (event: WheelEvent) => void;
    const preventDefault = vi.fn();
    listener({ preventDefault, clientX: 0, clientY: 0, deltaY: -1 } as unknown as WheelEvent);
    expect(preventDefault).toHaveBeenCalledOnce();
    const zoomedTree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const cameraGroup = findElement(zoomedTree, element =>
      element.type === "g" && typeof element.props.transform === "string" && element.props.transform.includes("scale("),
    );
    expect(cameraGroup.props.transform).toContain("scale(1.12)");

    cleanup();
    expect(removeEventListener).toHaveBeenCalledWith("wheel", listener);
    const reattachCleanup = ref(svgElement) as () => void;
    expect(addEventListener).toHaveBeenCalledTimes(2);
    reattachCleanup();
  });

  it("queues the departing Workspace flush while another save is in flight", async () => {
    const firstSave = deferred<any>();
    let putCount = 0;
    const { apiRequest, requests } = createApi(() => {
      putCount++;
      if (putCount === 1) return firstSave.promise;
      return Promise.resolve(savedResponse([{ x: 110, y: 100, isAnchor: true, revision: 4 }]));
    });
    let tree = await renderLoaded(apiRequest);
    let node = nodeElement(tree);
    node.props.onKeyDown({ key: "ArrowRight", shiftKey: false, preventDefault: vi.fn() });
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    runTimeouts(700);
    expect(layoutPutRequests(requests)).toHaveLength(1);

    node = nodeElement(tree);
    node.props.onKeyDown({ key: "ArrowRight", shiftKey: false, preventDefault: vi.fn() });
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });

    tree = flushRender({ apiRequest, workspaceId: "workspace-b" });
    await settle();
    firstSave.resolve(savedResponse([{ x: 105, y: 100, isAnchor: true, revision: 2 }]));
    await settle();

    const oldWorkspacePuts = layoutPutRequests(requests);
    expect(oldWorkspacePuts).toHaveLength(2);
    const queuedPayload = JSON.parse(String(oldWorkspacePuts[1].init?.body));
    expect(queuedPayload.nodes).toEqual([
      { id: "sense-a", x: 110, y: 100, isAnchor: false, revision: 4 },
    ]);
    expect(tree).toBeTruthy();
  });

  it("flushes the current Workspace layout when the Graph component unmounts", async () => {
    const { apiRequest, requests } = createApi();
    const tree = await renderLoaded(apiRequest);
    nodeElement(tree).props.onKeyDown({ key: "ArrowRight", shiftKey: false, preventDefault: vi.fn() });
    flushRender({ apiRequest, workspaceId: "workspace-a" });

    hooks.unmount();
    await settle();

    const puts = layoutPutRequests(requests);
    expect(puts).toHaveLength(1);
    expect(JSON.parse(String(puts[0].init?.body)).nodes).toEqual([
      { id: "sense-a", x: 105, y: 100, isAnchor: false, revision: 2 },
    ]);
  });

  it("adopts a higher server revision and does not retry the rejected position", async () => {
    const staleSave = deferred<any>();
    const { apiRequest, requests } = createApi(() => staleSave.promise);
    let tree = await renderLoaded(apiRequest);
    nodeElement(tree).props.onKeyDown({ key: "ArrowRight", shiftKey: false, preventDefault: vi.fn() });
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    runTimeouts(700);
    expect(layoutPutRequests(requests)).toHaveLength(1);

    staleSave.resolve(savedResponse([{ x: 40, y: 50, isAnchor: false, revision: 15 }]));
    await settle();
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    runTimeouts(700);
    await settle();

    const node = nodeElement(tree);
    expect(node.props.children[0].props.x).toBe(-35);
    expect(layoutPutRequests(requests)).toHaveLength(1);
  });

  it("preserves a historical anchor flag after keyboard repositioning while pinning is disabled", async () => {
    const anchoredLayout = { nodes: [{ senseNodeId: "sense-a", x: 100, y: 100, isAnchor: true, revision: 1 }], clusters: [] };
    const { apiRequest, requests } = createApi(undefined, anchoredLayout);
    const tree = await renderLoaded(apiRequest);
    const node = nodeElement(tree);
    node.props.onKeyDown({ key: "ArrowRight", shiftKey: false, preventDefault: vi.fn() });
    flushRender({ apiRequest, workspaceId: "workspace-a" });
    runTimeouts(700);
    const payload = JSON.parse(String(layoutPutRequests(requests)[0].init?.body));
    expect(payload.nodes[0].isAnchor).toBe(true);
    expect(findElement(tree, element => element.type === "button" && textContent(element) === "Unpin")).toBeNull();
  });

  it("asks for confirmation before resetting the layout", async () => {
    const { apiRequest } = createApi();
    const tree = await renderLoaded(apiRequest);
    const reset = findElement(tree, element => element.type === "button" && textContent(element) === "Reset layout");
    reset.props.onClick();
    expect(windowMock.confirm).toHaveBeenCalledOnce();
    expect(windowMock.confirm.mock.calls[0][0]).toContain("manually arranged");
  });
  it("renders camera controls outside the legend so Focus Mode does not hide them", async () => {
    const { apiRequest } = createApi();
    let tree = await renderLoaded(apiRequest);
    const focusButton = findElement(tree, element => element.type === "button" && element.props.className === "primary-button graph-focus-toggle");
    focusButton.props.onClick();
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const controls = findElement(tree, element => element.type === "div" && element.props.className === "graph-camera-controls");
    expect(controls).toBeTruthy();
    expect(findElement(controls, element => element.type === "button" && element.props["aria-label"] === "Zoom in")).toBeTruthy();
    expect(findElement(controls, element => element.type === "button" && element.props["aria-label"] === "Zoom out")).toBeTruthy();
    expect(findElement(controls, element => element.type === "button" && element.props["aria-label"] === "Reset camera")).toBeTruthy();
  });


  it("restores a different camera for each Workspace", async () => {
    const cameraByWorkspace: Record<string, { x: number; y: number; scale: number; revision: number }> = {
      "workspace-a": { x: 30, y: 40, scale: 1.5, revision: 7 },
      "workspace-b": { x: -20, y: 15, scale: 0.8, revision: 3 },
    };
    const apiRequest = vi.fn((path: string, init?: RequestInit) => {
      if (path.endsWith("/camera")) {
        if (init?.method === "PUT") {
          const body = JSON.parse(String(init.body));
          return Promise.resolve({ ...body, revision: body.expectedRevision + 1 });
        }
        const workspaceId = path.includes("workspace-b") ? "workspace-b" : "workspace-a";
        return Promise.resolve(cameraByWorkspace[workspaceId]);
      }
      if (path.endsWith("/graph")) return Promise.resolve({ wordProfiles: [profile], meaningBonds: [], wordformBonds: [], clusters: [] });
      if (path.endsWith("/layout")) return Promise.resolve(initialLayout);
      if (path === "/media/me") return Promise.resolve({ assets: [], preferences: [] });
      if (path.startsWith("/media/system")) return Promise.resolve([]);
      return Promise.resolve([]);
    });
    let tree = await renderLoaded(apiRequest, "workspace-a");
    let cameraGroup = findElement(tree, element =>
      element.type === "g" && typeof element.props.transform === "string" && element.props.transform.includes("scale("),
    );
    expect(cameraGroup.props.transform).toContain("translate(30 40) scale(1.5)");

    tree = flushRender({ apiRequest, workspaceId: "workspace-b" });
    await settle();
    tree = flushRender({ apiRequest, workspaceId: "workspace-b" });
    cameraGroup = findElement(tree, element =>
      element.type === "g" && typeof element.props.transform === "string" && element.props.transform.includes("scale("),
    );
    expect(cameraGroup.props.transform).toContain("translate(-20 15) scale(0.8)");
  });

  it("pans the camera with one touch pointer on empty canvas", async () => {
    const { apiRequest } = createApi();
    const tree = await renderLoaded(apiRequest);
    const svg = findElement(tree, element => element.type === "svg");
    const svgElement = {
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      getScreenCTM: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 420 }),
      querySelectorAll: () => [],
      setPointerCapture: vi.fn(),
    } as unknown as SVGSVGElement;
    const ref = svg.props.ref ?? svg.ref;
    ref(svgElement);
    const panEvent = {
      pointerType: "touch", pointerId: 9, clientX: 100, clientY: 100, currentTarget: svgElement,
      target: { classList: { contains: () => true } },
      preventDefault: vi.fn(), stopPropagation: vi.fn(),
    };
    svg.props.onPointerDownCapture(panEvent);
    svg.props.onPointerDown(panEvent);
    const move = windowMock.addEventListener.mock.calls
      .filter((call: any[]) => call[0] === "pointermove")
      .at(-1)?.[1] as ((event: any) => void) | undefined;
    move?.({ pointerId: 9, pointerType: "touch", clientX: 150, clientY: 125, preventDefault: vi.fn() });
    const panned = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const cameraGroup = findElement(panned, element =>
      element.type === "g" && typeof element.props.transform === "string" && element.props.transform.includes("scale("),
    );
    expect(cameraGroup.props.transform).toContain("translate(50 25) scale(1)");
  });

  it("rebases a two-finger pinch to one-finger pan without a camera jump", async () => {
    const { apiRequest } = createApi();
    const tree = await renderLoaded(apiRequest);
    const svg = findElement(tree, element => element.type === "svg");
    const svgElement = {
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      getScreenCTM: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 420 }),
      querySelectorAll: () => [],
      setPointerCapture: vi.fn(),
    } as unknown as SVGSVGElement;
    const ref = svg.props.ref ?? svg.ref;
    ref(svgElement);
    const event = (pointerId: number, clientX: number, clientY: number) => ({
      pointerType: "touch", pointerId, clientX, clientY, currentTarget: svgElement,
      target: { classList: { contains: () => true } },
      preventDefault: vi.fn(), stopPropagation: vi.fn(),
    });
    const first = event(1, 100, 100);
    svg.props.onPointerDownCapture(first);
    svg.props.onPointerDown(first);
    const second = event(2, 200, 100);
    svg.props.onPointerDownCapture(second);
    let move = windowMock.addEventListener.mock.calls
      .filter((call: any[]) => call[0] === "pointermove")
      .at(-1)?.[1] as ((event: any) => void) | undefined;
    move?.({ pointerId: 2, pointerType: "touch", clientX: 300, clientY: 100, preventDefault: vi.fn() });
    let end = windowMock.addEventListener.mock.calls
      .filter((call: any[]) => call[0] === "pointerup")
      .at(-1)?.[1] as ((event: any) => void) | undefined;
    end?.({ pointerId: 2 });
    move = windowMock.addEventListener.mock.calls
      .filter((call: any[]) => call[0] === "pointermove")
      .at(-1)?.[1] as ((event: any) => void) | undefined;
    move?.({ pointerId: 1, pointerType: "touch", clientX: 120, clientY: 110, preventDefault: vi.fn() });
    const rebased = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const cameraGroup = findElement(rebased, element =>
      element.type === "g" && typeof element.props.transform === "string" && element.props.transform.includes("scale("),
    );
    expect(cameraGroup.props.transform).toContain("translate(-80 -90) scale(2)");
  });

  it("transitions an empty-canvas one-finger pan into midpoint-anchored pinch zoom", async () => {
    const { apiRequest } = createApi();
    const tree = await renderLoaded(apiRequest);
    const svg = findElement(tree, element => element.type === "svg");
    const svgElement = {
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
      getScreenCTM: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 420 }),
      querySelectorAll: () => [],
      setPointerCapture: vi.fn(),
    } as unknown as SVGSVGElement;
    const ref = svg.props.ref ?? svg.ref;
    ref(svgElement);
    const event = (pointerId: number, clientX: number, clientY: number) => ({
      pointerType: "touch", pointerId, clientX, clientY, currentTarget: svgElement,
      target: { classList: { contains: () => true } },
      preventDefault: vi.fn(), stopPropagation: vi.fn(),
    });
    const first = event(1, 100, 100);
    svg.props.onPointerDownCapture(first);
    svg.props.onPointerDown(first);
    const second = event(2, 200, 100);
    svg.props.onPointerDownCapture(second);
    const move = windowMock.addEventListener.mock.calls
      .filter((call: any[]) => call[0] === "pointermove")
      .at(-1)?.[1] as ((event: any) => void) | undefined;
    expect(move).toBeTypeOf("function");
    move?.({ pointerId: 2, pointerType: "touch", clientX: 300, clientY: 100, preventDefault: vi.fn() });
    const zoomed = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const cameraGroup = findElement(zoomed, element =>
      element.type === "g" && typeof element.props.transform === "string" && element.props.transform.includes("scale("),
    );
    expect(cameraGroup.props.transform).toContain("translate(-100 -100) scale(2)");
  });


  it("keeps Graph fullscreen and settings controls operational in the bound workspace", async () => {
    const { apiRequest } = createApi();
    let tree = await renderLoaded(apiRequest);
    const focusToggle = findElement(tree, element => element.type === "button" && String(element.props.className).includes("graph-focus-toggle"));
    expect(focusToggle).toBeTruthy();
    focusToggle.props.onClick();
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const focusedGraph = findElement(tree, element => element.type === "div" && String(element.props.className).includes("graph-focus-mode"));
    expect(focusedGraph).toBeTruthy();
    const exitFocus = findElement(tree, element => element.type === "button" && String(element.props.className).includes("graph-focus-toggle"));
    expect(exitFocus.props["aria-pressed"]).toBe(true);
    exitFocus.props.onClick();
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    const settingsToggle = findElement(tree, element => element.type === "button" && String(element.props.className).includes("graph-settings-toggle"));
    settingsToggle.props.onClick();
    tree = flushRender({ apiRequest, workspaceId: "workspace-a" });
    expect(findElement(tree, element => element.type === "section" && element.props.role === "dialog" && element.props.className === "graph-settings-overlay")).toBeTruthy();
    expect(findElement(tree, element => element.type === "button" && textContent(element).includes("Quit settings"))).toBeTruthy();
  });


  it("preserves Graph focus and settings state when the authenticated API callback rotates", async () => {
    const first = createApi();
    let tree = await renderLoaded(first.apiRequest);
    const focusToggle = findElement(tree, element => element.type === "button" && String(element.props.className).includes("graph-focus-toggle"));
    focusToggle.props.onClick();
    tree = flushRender({ apiRequest: first.apiRequest, workspaceId: "workspace-a" });
    expect(findElement(tree, element => element.type === "div" && String(element.props.className).includes("graph-focus-mode"))).toBeTruthy();

    const second = createApi();
    tree = flushRender({ apiRequest: second.apiRequest, workspaceId: "workspace-a" });
    expect(findElement(tree, element => element.type === "div" && String(element.props.className).includes("graph-focus-mode"))).toBeTruthy();
    const settingsToggle = findElement(tree, element => element.type === "button" && String(element.props.className).includes("graph-settings-toggle"));
    settingsToggle.props.onClick();
    tree = flushRender({ apiRequest: second.apiRequest, workspaceId: "workspace-a" });
    expect(findElement(tree, element => element.type === "section" && element.props.role === "dialog" && element.props.className === "graph-settings-overlay")).toBeTruthy();
  });

});
