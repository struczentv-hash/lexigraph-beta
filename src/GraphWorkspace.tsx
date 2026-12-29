import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { CEFRBand, PartOfSpeech, SenseNode, WordProfile } from "./domain/types";
import { findWorkspaceCluster } from "./domain/workspace-cluster";
import { buildSpatialLinks, buildDragPropagationLinks, isSpatialPhysicsStable, SPATIAL_PHYSICS, stepSpatialPhysics, translateClusterMembers, startFollowing, dampenSpatialReleaseVelocity, attenuateSpatialReleaseForces, type SpatialBody, type SpatialLink } from "./domain/spatial-physics";
import { getMediaObjectUrl } from "./media-image-cache";
import { GraphBackgroundPreferenceSaveError, saveGraphBackgroundPreferenceWithCleanup } from "./graph-background-upload";
import { clientToSvgPoint, isMatchingPointerId } from "./domain/graph-pointer-gesture";
import { startPinchCamera, updatePinchCamera, type PinchCameraStart, type PinchPoint } from "./domain/graph-camera-gesture";
import { addNonPassiveWheelListener, canPersistWorkspaceLayout, collectChangedLayout, createCoalescedTask, graphPhysicsInputsChanged, hasPointerMoved, isCurrentWorkspaceEpoch, reconcileSavedLayout, resetLayoutMap, sameGraphSnapshot, type LayoutMaps } from "./domain/graph-layout-persistence";

type ApiRequest = <T,>(path: string, init?: RequestInit) => Promise<T>;
type WorkspaceGraphCamera = { x: number; y: number; scale: number; revision: number };
type Profile = WordProfile & { senses: SenseNode[] };
type DirectionalDimension = "INTENSITY" | "FORMALITY" | "SPECIFICITY";
type DirectionalRelation = "A_LESS_THAN_B" | "A_GREATER_THAN_B" | "A_EQUAL_TO_B";
type DirectionalAttribute = { dimension: DirectionalDimension; relation: DirectionalRelation };
const DIRECTIONAL_DIMENSIONS: DirectionalDimension[] = ["INTENSITY", "FORMALITY", "SPECIFICITY"];
const DIRECTIONAL_RELATIONS: DirectionalRelation[] = ["A_LESS_THAN_B", "A_GREATER_THAN_B", "A_EQUAL_TO_B"];
const ANTONYM_CLASSIFICATION_LABEL: Record<NonNullable<MeaningBondRecord["antonymMode"]>, string> = {
  GRADABLE: "Gradable", COMPLEMENTARY: "Complementary", CONVERSE: "Converse",
};
const RELATION_LABEL: Record<DirectionalRelation, string> = {
  A_LESS_THAN_B: "A is less than B", A_GREATER_THAN_B: "A is greater than B", A_EQUAL_TO_B: "A equals B",
};
function reverseAttributes(attributes: DirectionalAttribute[]): DirectionalAttribute[] {
  return attributes.map(attribute => ({
    ...attribute,
    relation: attribute.relation === "A_LESS_THAN_B" ? "A_GREATER_THAN_B"
      : attribute.relation === "A_GREATER_THAN_B" ? "A_LESS_THAN_B" : "A_EQUAL_TO_B",
  }));
}
type MeaningBondRecord = {
  id: string; senseNodeAId: string; senseNodeBId: string; type: "SIMILARITY" | "ANTONYM";
  strength: number; antonymMode: "GRADABLE" | "COMPLEMENTARY" | "CONVERSE" | null;
  directionalAttributes?: DirectionalAttribute[] | null;
  senseNodeA: SenseNode & { wordProfile: WordProfile };
  senseNodeB: SenseNode & { wordProfile: WordProfile };
};
type WordformBondRecord = {
  id: string; wordProfileAId: string; wordProfileBId: string; level: number; evidence: string;
  wordProfileA: WordProfile; wordProfileB: WordProfile;
};
type Membership = { id: string; senseNodeId: string; senseNode: SenseNode & { wordProfile: WordProfile } };
type ClusterRecord = {
  id: string; name: string; description: string | null; parentClusterId: string | null;
  _count?: { memberships: number; children: number };
  memberships?: Membership[];
};
type ClusterDetail = ClusterRecord & { memberships: Membership[]; children: ClusterRecord[] };
type GraphNode = { sense: SenseNode; profile: Profile; x: number; y: number };
type SpatialPosition = { x: number; y: number; isAnchor: boolean; revision: number };
type SpatialLayoutResponse = { nodes: Array<{ senseNodeId: string; x: number; y: number; isAnchor: boolean; revision: number }>; clusters: Array<{ clusterId: string; x: number; y: number; isAnchor: boolean; revision: number }> };
type WorkspaceLayoutSnapshot = { layout: LayoutMaps; visibleNodeIds: string[]; visibleClusterIds: string[] };
type CanvasDrag = { kind: "pan" | "node" | "cluster"; id?: string; pointerId: number; lastX: number; lastY: number; startClientX: number; startClientY: number; moved: boolean; grabX?: number; grabY?: number; memberIds?: string[] };
type PinchGesture = { pointerIds: [number, number]; start: PinchCameraStart };
type GraphMediaAsset = { id: string; category: "AVATAR" | "BACKGROUND"; source: "USER_UPLOAD" | "SYSTEM"; version: number; width: number | null; height: number | null; byteSize: number | null };
type GraphBackgroundPreference = {
  scope: "WORKSPACE";
  scopeKey: string;
  mediaAsset: GraphMediaAsset;
  settings: { fit?: "cover" | "contain"; opacity?: number; blur?: number } | null;
};
type GraphMediaSnapshot = { assets: GraphMediaAsset[]; preferences: GraphBackgroundPreference[] };
type GraphPhysicsSession = {
  bodies: SpatialBody[];
  links: SpatialLink[];
  dragActive: boolean;
  draggedNodeId?: string;
};
type GraphUploadIntent = { assetId: string; url: string; method: "PUT"; headers: Record<string, string> };

const CEFR_BANDS: CEFRBand[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const POS_LABEL: Record<PartOfSpeech, string> = {
  NOUN: "Noun", VERB: "Verb", ADJECTIVE: "Adjective", ADVERB: "Adverb", PRONOUN: "Pronoun",
  DETERMINER: "Determiner", PREPOSITION: "Preposition", CONJUNCTION: "Conjunction", INTERJECTION: "Interjection",
};

export default function GraphWorkspace({ apiRequest, workspaceId }: { apiRequest: ApiRequest; workspaceId?: string }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [meaningBonds, setMeaningBonds] = useState<MeaningBondRecord[]>([]);
  const [wordformBonds, setWordformBonds] = useState<WordformBondRecord[]>([]);
  const [clusters, setClusters] = useState<ClusterRecord[]>([]);
  const [nodeLayout, setNodeLayout] = useState<Record<string, SpatialPosition>>({});
  const [clusterLayout, setClusterLayout] = useState<Record<string, SpatialPosition>>({});
  const [layoutLoaded, setLayoutLoaded] = useState(false);
  const [layoutDragging, setLayoutDragging] = useState(false);
  const [camera, setCamera] = useState({ x: 0, y: 0, scale: 1 });
  const cameraRef = useRef(camera);
  const cameraWorkspaceRef = useRef<string | undefined>(workspaceId);
  const cameraLoadedRef = useRef(false);
  const cameraEpochRef = useRef(0);
  const cameraRevisionByWorkspaceRef = useRef(new Map<string, number>());
  const cameraLastSavedByWorkspaceRef = useRef(new Map<string, string>());
  const cameraSaveChainsRef = useRef(new Map<string, Promise<void>>());
  const touchClientPointsRef = useRef(new Map<number, PinchPoint>());
  const [cameraError, setCameraError] = useState("");
  const [canvasPanning, setCanvasPanning] = useState(false);
  const canvasDragRef = useRef<CanvasDrag | null>(null);
  const canvasSvgElementRef = useRef<SVGSVGElement | null>(null);
  const canvasHeightRef = useRef(420);
  const pointerCleanupRef = useRef<(() => void) | null>(null);
  const touchPointsRef = useRef(new Map<number, PinchPoint>());
  const pinchGestureRef = useRef<PinchGesture | null>(null);
  const pinchCleanupRef = useRef<(() => void) | null>(null);
  const physicsFrameRef = useRef<number | null>(null);
  const physicsSessionRef = useRef<GraphPhysicsSession | null>(null);
  const graphInitializedRef = useRef(false);
  const layoutRef = useRef({ nodes: nodeLayout, clusters: clusterLayout });
  const persistedLayoutRef = useRef<LayoutMaps>({ nodes: {}, clusters: {} });
  const persistedLayoutsByWorkspaceRef = useRef(new Map<string, LayoutMaps>());
  const visibleLayoutIdsByWorkspaceRef = useRef(new Map<string, { nodes: string[]; clusters: string[] }>());
  const pendingLayoutSavesRef = useRef(new Map<string, WorkspaceLayoutSnapshot>());
  const layoutSaveInFlightRef = useRef(false);
  const componentMountedRef = useRef(true);
  const layoutWorkspaceIdRef = useRef<string | undefined>(workspaceId);
  const layoutLoadFailedRef = useRef(false);
  const workspaceEpochRef = useRef(0);
  const graphPhysicsSnapshotRef = useRef({ profiles, meaningBonds, wordformBonds });
  const graphPhysicsWorkspaceRef = useRef<string | undefined>(workspaceId);
  const pendingGraphPhysicsRef = useRef(false);
  const apiRequestRef = useRef(apiRequest);
  const layoutLoadedRef = useRef(layoutLoaded);
  const saveWorkspaceCamera = useCallback((targetWorkspaceId: string, snapshot: { x: number; y: number; scale: number }) => {
    const snapshotKey = JSON.stringify(snapshot);
    const previous = cameraSaveChainsRef.current.get(targetWorkspaceId) ?? Promise.resolve();
    const task = previous.catch(() => undefined).then(async () => {
      if (cameraLastSavedByWorkspaceRef.current.get(targetWorkspaceId) === snapshotKey) return;
      const expectedRevision = cameraRevisionByWorkspaceRef.current.get(targetWorkspaceId) ?? 0;
      try {
        const saved = await apiRequestRef.current<WorkspaceGraphCamera>("/workspaces/" + targetWorkspaceId + "/camera", {
          method: "PUT",
          body: JSON.stringify({ ...snapshot, expectedRevision }),
        });
        cameraRevisionByWorkspaceRef.current.set(targetWorkspaceId, saved.revision);
        cameraLastSavedByWorkspaceRef.current.set(targetWorkspaceId, JSON.stringify({ x: saved.x, y: saved.y, scale: saved.scale }));
        if (cameraWorkspaceRef.current === targetWorkspaceId && componentMountedRef.current) setCameraError("");
      } catch (writeError) {
        try {
          const authoritative = await apiRequestRef.current<WorkspaceGraphCamera>("/workspaces/" + targetWorkspaceId + "/camera");
          cameraRevisionByWorkspaceRef.current.set(targetWorkspaceId, authoritative.revision);
          const authoritativeSnapshot = { x: authoritative.x, y: authoritative.y, scale: authoritative.scale };
          cameraLastSavedByWorkspaceRef.current.set(targetWorkspaceId, JSON.stringify(authoritativeSnapshot));
          if (cameraWorkspaceRef.current === targetWorkspaceId && componentMountedRef.current) {
            const latest = cameraRef.current;
            const latestKey = JSON.stringify({ x: latest.x, y: latest.y, scale: latest.scale });
            if (latestKey !== snapshotKey) {
              const retried = await apiRequestRef.current<WorkspaceGraphCamera>("/workspaces/" + targetWorkspaceId + "/camera", {
                method: "PUT",
                body: JSON.stringify({ ...latest, expectedRevision: authoritative.revision }),
              });
              cameraRevisionByWorkspaceRef.current.set(targetWorkspaceId, retried.revision);
              cameraLastSavedByWorkspaceRef.current.set(targetWorkspaceId, JSON.stringify({ x: retried.x, y: retried.y, scale: retried.scale }));
              setCameraError("");
              return;
            }
            if (JSON.stringify(authoritativeSnapshot) !== snapshotKey) {
              cameraRef.current = authoritativeSnapshot;
              setCamera(authoritativeSnapshot);
            }
          }
          if (authoritative.revision === expectedRevision) throw writeError;
        } catch (reconcileError) {
          if (cameraWorkspaceRef.current === targetWorkspaceId && componentMountedRef.current) {
            setCameraError(reconcileError instanceof Error ? reconcileError.message : "Unable to save this Workspace camera.");
          }
        }
      }
    });
    let settled: Promise<void>;
    settled = task.finally(() => {
      if (cameraSaveChainsRef.current.get(targetWorkspaceId) === settled) cameraSaveChainsRef.current.delete(targetWorkspaceId);
    });
    cameraSaveChainsRef.current.set(targetWorkspaceId, settled);
    return settled;
  }, []);
  const [selectedClusterId, setSelectedClusterId] = useState("");
  const [clusterDetail, setClusterDetail] = useState<ClusterDetail | null>(null);
  const [showAntonyms, setShowAntonyms] = useState(false);
  const [showWordforms, setShowWordforms] = useState(true);
  // On by default, even when the device asks for reduced motion (owner decision); the checkbox turns it off.
  const [animationEnabled, setAnimationEnabled] = useState(() => {
    try { return window.localStorage.getItem("lexigraph.graph.animation") !== "off"; } catch { return true; }
  });
  const [bandFilterMode, setBandFilterMode] = useState<"OFF" | "STANDARD" | "CUSTOM">("OFF");
  const [selectedBands, setSelectedBands] = useState<CEFRBand[]>(["A1"]);
  const [primaryBand, setPrimaryBand] = useState<CEFRBand>("A1");
  const [customAllowedBands, setCustomAllowedBands] = useState<CEFRBand[]>(["A2", "B1"]);
  const [meaningA, setMeaningA] = useState("");
  const [meaningB, setMeaningB] = useState("");
  const [strength, setStrength] = useState(50);
  const [wordformA, setWordformA] = useState("");
  const [wordformB, setWordformB] = useState("");
  const [wordformLevel, setWordformLevel] = useState(2);
  const [wordformEvidence, setWordformEvidence] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [graphMediaAssets, setGraphMediaAssets] = useState<GraphMediaAsset[]>([]);
  const [systemBackgroundAssets, setSystemBackgroundAssets] = useState<GraphMediaAsset[]>([]);
  const [backgroundPreferences, setBackgroundPreferences] = useState<GraphBackgroundPreference[]>([]);
  const [graphBackgroundUrl, setGraphBackgroundUrl] = useState("");
  const [backgroundScope, setBackgroundScope] = useState<"ALL" | "WORKSPACE">("ALL");
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [backgroundLoading, setBackgroundLoading] = useState(true);
  const [backgroundLoadError, setBackgroundLoadError] = useState("");
  const settingsCloseRef = useRef<HTMLButtonElement>(null);
  type BondTab = "meaning" | "wordform" | "directional";
  const [activeBondTab, setActiveBondTab] = useState<BondTab>("meaning");
  const bondTabRefs = {
    meaning: useRef<HTMLButtonElement>(null),
    wordform: useRef<HTMLButtonElement>(null),
    directional: useRef<HTMLButtonElement>(null),
  };
  const [meaningBondSearch, setMeaningBondSearch] = useState("");
  const [wordformBondSearch, setWordformBondSearch] = useState("");
  const [directionalSearch, setDirectionalSearch] = useState("");

  const refresh = useCallback(async ({ silent = false }: { silent?: boolean } = {}): Promise<ClusterRecord[] | null> => {
    const requestedWorkspaceId = workspaceId;
    if (!silent) { setLoading(true); setError(""); }
    try {
      let nextProfiles: Profile[];
      let nextMeaning: MeaningBondRecord[];
      let nextWordforms: WordformBondRecord[];
      let nextClusters: ClusterRecord[];
      if (workspaceId) {
        const projection = await apiRequest<{
          wordProfiles: Profile[]; meaningBonds: MeaningBondRecord[];
          wordformBonds: WordformBondRecord[]; clusters: ClusterRecord[];
        }>(`/workspaces/${workspaceId}/graph`);
        nextProfiles = projection.wordProfiles; nextMeaning = projection.meaningBonds;
        nextWordforms = projection.wordformBonds; nextClusters = projection.clusters;
      } else {
        [nextProfiles, nextMeaning, nextWordforms, nextClusters] = await Promise.all([
          apiRequest<Profile[]>("/word-profiles"),
          apiRequest<MeaningBondRecord[]>("/meaning-bonds"),
          apiRequest<WordformBondRecord[]>("/wordform-bonds"),
          apiRequest<ClusterRecord[]>("/clusters"),
        ]);
      }
      if (layoutWorkspaceIdRef.current !== requestedWorkspaceId) return null;
      if (requestedWorkspaceId) {
        const visibleNodeIds = nextProfiles.flatMap(profile => profile.senses.map(sense => sense.id));
        const visibleNodeIdSet = new Set(visibleNodeIds);
        const visibleClusterIds = nextClusters
          .filter(cluster => (cluster.memberships ?? []).some(member => visibleNodeIdSet.has(member.senseNodeId)))
          .map(cluster => cluster.id);
        visibleLayoutIdsByWorkspaceRef.current.set(requestedWorkspaceId, {
          nodes: visibleNodeIds,
          clusters: visibleClusterIds,
        });
      }
      const nextPhysicsInputs = { profiles: nextProfiles, meaningBonds: nextMeaning, wordformBonds: nextWordforms };
      const physicsInputsChanged = graphPhysicsInputsChanged(graphPhysicsSnapshotRef.current, nextPhysicsInputs);
      if (graphPhysicsWorkspaceRef.current !== requestedWorkspaceId) {
        pendingGraphPhysicsRef.current = physicsInputsChanged;
        graphPhysicsWorkspaceRef.current = requestedWorkspaceId;
      } else if (physicsInputsChanged) {
        pendingGraphPhysicsRef.current = true;
      }
      graphPhysicsSnapshotRef.current = nextPhysicsInputs;
      setProfiles(current => sameGraphSnapshot(current, nextProfiles) ? current : nextProfiles);
      setMeaningBonds(current => sameGraphSnapshot(current, nextMeaning) ? current : nextMeaning);
      setWordformBonds(current => sameGraphSnapshot(current, nextWordforms) ? current : nextWordforms);
      setClusters(current => sameGraphSnapshot(current, nextClusters) ? current : nextClusters);
      setSelectedClusterId(current => nextClusters.some(cluster => cluster.id === current) ? current : "");

      setClusterDetail(current => {
        if (!current) return null;
        const projected = nextClusters.find(cluster => cluster.id === current.id);
        return projected?.memberships ? { ...current, ...projected, memberships: projected.memberships, children: [] } : null;
      });
      return nextClusters;
    } catch (e) {
      if (layoutWorkspaceIdRef.current === requestedWorkspaceId) setError(e instanceof Error ? e.message : "Unable to load the graph.");
      return null;
    } finally {
      if (!silent && layoutWorkspaceIdRef.current === requestedWorkspaceId) setLoading(false);
    }
  }, [apiRequest, workspaceId]);

  useEffect(() => {
    if (!settingsOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    settingsCloseRef.current?.focus();
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setSettingsOpen(false); return; }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(".graph-settings-overlay");
      if (!dialog) return;
      const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'));
      if (!controls.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => { document.removeEventListener("keydown", handleKeyDown); previousFocus?.focus(); };
  }, [settingsOpen]);

  useEffect(() => { void refresh(); }, [refresh]);

  const refreshGraphBackgrounds = useCallback(async () => {
    setBackgroundLoading(true);
    setBackgroundLoadError("");
    try {
      const [mine, system] = await Promise.all([
        apiRequest<GraphMediaSnapshot>("/media/me"),
        apiRequest<GraphMediaAsset[]>("/media/system?category=BACKGROUND"),
      ]);
      setGraphMediaAssets(mine.assets.filter(asset => asset.category === "BACKGROUND"));
      setBackgroundPreferences(mine.preferences);
      setSystemBackgroundAssets(system.filter(asset => asset.category === "BACKGROUND"));
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to load Graph backgrounds.";
      setBackgroundLoadError(message);
      throw e;
    } finally {
      setBackgroundLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    let active = true;
    void refreshGraphBackgrounds().catch(e => {
      if (active) setError(e instanceof Error ? e.message : "Unable to load Graph backgrounds.");
    });
    return () => { active = false; };
  }, [refreshGraphBackgrounds]);

  useEffect(() => {
    setBackgroundScope(workspaceId ? "WORKSPACE" : "ALL");
  }, [workspaceId]);

  const workspaceBackgroundKey = workspaceId ? `GRAPH_CANVAS:${workspaceId}` : "";
  const workspaceBackgroundPreference = backgroundPreferences.find(item =>
    item.scopeKey === workspaceBackgroundKey && Boolean(workspaceBackgroundKey),
  );
  const sharedGraphBackgroundPreference = backgroundPreferences.find(item => item.scopeKey === "GRAPH_CANVAS");
  const graphBackgroundPreference = workspaceBackgroundPreference ?? sharedGraphBackgroundPreference;
  const selectedScopeBackgroundPreference = backgroundScope === "WORKSPACE"
    ? workspaceBackgroundPreference
    : sharedGraphBackgroundPreference;

  useEffect(() => {
    let active = true;
    if (!graphBackgroundPreference) {
      setGraphBackgroundUrl("");
      return () => { active = false; };
    }
    setGraphBackgroundUrl("");
    void getMediaObjectUrl(apiRequest, graphBackgroundPreference.mediaAsset)
      .then(url => { if (active) setGraphBackgroundUrl(url); })
      .catch(() => { if (active) setGraphBackgroundUrl(""); });
    return () => { active = false; };
  }, [apiRequest, graphBackgroundPreference?.mediaAsset.id, graphBackgroundPreference?.mediaAsset.version]);

  useEffect(() => {
    let active = true;
    workspaceEpochRef.current += 1;
    layoutWorkspaceIdRef.current = workspaceId;
    layoutLoadedRef.current = false;
    layoutLoadFailedRef.current = false;
    if (workspaceId) visibleLayoutIdsByWorkspaceRef.current.delete(workspaceId);
    setLayoutLoaded(false);
    setNodeLayout({});
    setClusterLayout({});
    layoutRef.current = { nodes: {}, clusters: {} };
    persistedLayoutRef.current = { nodes: {}, clusters: {} };
    setLayoutDragging(false);
    setCanvasPanning(false);

    if (!workspaceId) {
      layoutLoadedRef.current = true;
      setLayoutLoaded(true);
    } else {
      void apiRequest<SpatialLayoutResponse>(`/workspaces/${workspaceId}/layout`).then(layout => {
        if (!active || layoutWorkspaceIdRef.current !== workspaceId) return;
        const nodes = Object.fromEntries(layout.nodes.map(item => [item.senseNodeId, {
          x: item.x, y: item.y, isAnchor: item.isAnchor, revision: item.revision,
        }]));
        const clusters = Object.fromEntries(layout.clusters.map(item => [item.clusterId, {
          x: item.x, y: item.y, isAnchor: item.isAnchor, revision: item.revision,
        }]));
        layoutRef.current = { nodes, clusters };
        persistedLayoutRef.current = { nodes, clusters };
        persistedLayoutsByWorkspaceRef.current.set(workspaceId, { nodes, clusters });
        layoutLoadFailedRef.current = false;
        layoutLoadedRef.current = true;
        setNodeLayout(nodes);
        setClusterLayout(clusters);
        setLayoutLoaded(true);
      }).catch(e => {
        if (!active || layoutWorkspaceIdRef.current !== workspaceId) return;
        layoutLoadFailedRef.current = true;
        layoutLoadedRef.current = false;
        setLayoutLoaded(false);
        setError(e instanceof Error ? e.message : "Unable to restore this Workspace layout.");
      });
    }
    return () => {
      active = false;
      if (workspaceId) flushWorkspaceLayout(workspaceId);
      if (physicsFrameRef.current !== null) cancelAnimationFrame(physicsFrameRef.current);
      physicsFrameRef.current = null;
      pointerCleanupRef.current?.();
      pointerCleanupRef.current = null;
      pinchCleanupRef.current?.();
      pinchCleanupRef.current = null;
      pinchGestureRef.current = null;
      touchPointsRef.current.clear();
      touchClientPointsRef.current.clear();
      canvasDragRef.current = null;
      physicsSessionRef.current = null;
      setLayoutDragging(false);
      setCanvasPanning(false);
    };
  }, [apiRequest, workspaceId]);

  useLayoutEffect(() => { cameraRef.current = camera; });
  useEffect(() => { apiRequestRef.current = apiRequest; }, [apiRequest]);

  useEffect(() => {
    const targetWorkspaceId = workspaceId;
    const epoch = ++cameraEpochRef.current;
    cameraWorkspaceRef.current = targetWorkspaceId;
    cameraLoadedRef.current = false;
    setCameraError("");
    const fallback = { x: 0, y: 0, scale: 1 };
    cameraRef.current = fallback;
    setCamera(fallback);
    if (!targetWorkspaceId) {
      cameraLoadedRef.current = true;
      return;
    }
    let active = true;
    const pendingSave = cameraSaveChainsRef.current.get(targetWorkspaceId);
    void (async () => {
      if (pendingSave) await pendingSave.catch(() => undefined);
      return apiRequest<WorkspaceGraphCamera>("/workspaces/" + targetWorkspaceId + "/camera");
    })().then(saved => {
      if (!active || epoch !== cameraEpochRef.current || cameraWorkspaceRef.current !== targetWorkspaceId) return;
      const restored = { x: saved.x, y: saved.y, scale: saved.scale };
      cameraRevisionByWorkspaceRef.current.set(targetWorkspaceId, saved.revision);
      cameraLastSavedByWorkspaceRef.current.set(targetWorkspaceId, JSON.stringify(restored));
      cameraRef.current = restored;
      setCamera(restored);
      cameraLoadedRef.current = true;
    }).catch(error => {
      if (!active || epoch !== cameraEpochRef.current) return;
      cameraLoadedRef.current = false;
      setCameraError(error instanceof Error ? error.message : "Unable to restore this Workspace camera.");
    });
    return () => {
      active = false;
      if (cameraLoadedRef.current && cameraWorkspaceRef.current === targetWorkspaceId) {
        void saveWorkspaceCamera(targetWorkspaceId, cameraRef.current);
      }
    };
  }, [apiRequest, workspaceId, saveWorkspaceCamera]);

  useEffect(() => {
    if (!workspaceId || !cameraLoadedRef.current || cameraWorkspaceRef.current !== workspaceId) return;
    const snapshot = { x: camera.x, y: camera.y, scale: camera.scale };
    if (cameraLastSavedByWorkspaceRef.current.get(workspaceId) === JSON.stringify(snapshot)) return;
    const timer = window.setTimeout(() => { void saveWorkspaceCamera(workspaceId, snapshot); }, 450);
    return () => window.clearTimeout(timer);
  }, [camera, workspaceId, saveWorkspaceCamera]);
  useEffect(() => {
    componentMountedRef.current = true;
    return () => { componentMountedRef.current = false; };
  }, []);

  function flushWorkspaceLayout(targetWorkspaceId: string) {
    saveChangedWorkspaceLayout(targetWorkspaceId);
  }

  useEffect(() => {
    if (!workspaceId || !layoutLoaded || !layoutDragging || layoutLoadFailedRef.current) return;
    const timer = window.setInterval(() => saveChangedWorkspaceLayout(workspaceId), 1500);
    return () => window.clearInterval(timer);
  }, [workspaceId, layoutLoaded, layoutDragging]);

  useEffect(() => {
    if (!workspaceId || !layoutLoaded || layoutLoadFailedRef.current) return;
    const timer = window.setTimeout(() => saveChangedWorkspaceLayout(workspaceId), 700);
    return () => window.clearTimeout(timer);
  }, [workspaceId, layoutLoaded, nodeLayout, clusterLayout]);

  useEffect(() => {
    const refreshCoalescer = createCoalescedTask(
      (task, delayMs) => window.setTimeout(task, delayMs),
      handle => window.clearTimeout(handle),
      () => { void refresh({ silent: true }); },
    );
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshCoalescer.schedule();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      refreshCoalescer.cancel();
    };
  }, [refresh]);

  const allNodeList = useMemo(() => {
    const senses = profiles.flatMap(profile => profile.senses.map(sense => ({ sense, profile })));
    const columns = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(senses.length * 1.45))));
    const rows = Math.max(1, Math.ceil(senses.length / columns));
    const width = 900, height = Math.max(420, rows * 128 + 60);
    return senses.map(({ sense, profile }, index): GraphNode => {
      const fallback = {
        x: 115 + (index % columns) * ((width - 230) / Math.max(1, columns - 1)),
        y: 65 + Math.floor(index / columns) * ((height - 130) / Math.max(1, rows - 1)),
      };
      const saved = nodeLayout[sense.id];
      return { sense, profile, x: saved?.x ?? fallback.x, y: saved?.y ?? fallback.y };
    });
  }, [profiles, nodeLayout]);
  const activeMeaningType = showAntonyms ? "ANTONYM" : "SIMILARITY";
  const visibleProfileIds = useMemo(() => {
    if (bandFilterMode === "OFF") return new Set(profiles.map(profile => profile.id));
    if (bandFilterMode === "STANDARD") {
      return new Set(profiles.filter(profile => profile.cefrBand && selectedBands.includes(profile.cefrBand)).map(profile => profile.id));
    }

    const primaryIds = new Set(profiles.filter(profile => profile.cefrBand === primaryBand).map(profile => profile.id));
    const neighbors = new Set<string>();
    const addNeighbor = (candidateId: string, primaryId: string) => {
      const candidate = profiles.find(profile => profile.id === candidateId);
      if (primaryIds.has(primaryId) && candidate?.cefrBand && customAllowedBands.includes(candidate.cefrBand)) neighbors.add(candidateId);
    };

    for (const bond of meaningBonds) {
      if (bond.type !== activeMeaningType) continue;
      const a = allNodeList.find(node => node.sense.id === bond.senseNodeAId)?.profile.id;
      const b = allNodeList.find(node => node.sense.id === bond.senseNodeBId)?.profile.id;
      if (a && b) { addNeighbor(a, b); addNeighbor(b, a); }
    }
    if (showWordforms) {
      for (const bond of wordformBonds) {
        addNeighbor(bond.wordProfileAId, bond.wordProfileBId);
        addNeighbor(bond.wordProfileBId, bond.wordProfileAId);
      }
    }
    return new Set([...primaryIds, ...neighbors]);
  }, [bandFilterMode, profiles, selectedBands, primaryBand, customAllowedBands, meaningBonds, activeMeaningType, allNodeList, showWordforms, wordformBonds]);

  const nodeList = useMemo(
    () => allNodeList.filter(node => visibleProfileIds.has(node.profile.id)),
    [allNodeList, visibleProfileIds],
  );
  const nodeById = useMemo(() => new Map(nodeList.map(node => [node.sense.id, node])), [nodeList]);
  const visibleMeaningBonds = useMemo(
    () => meaningBonds.filter(bond => bond.type === activeMeaningType && nodeById.has(bond.senseNodeAId) && nodeById.has(bond.senseNodeBId)),
    [meaningBonds, activeMeaningType, nodeById],
  );
  const visibleWordformBonds = useMemo(
    () => showWordforms ? wordformBonds.filter(bond => visibleProfileIds.has(bond.wordProfileAId) && visibleProfileIds.has(bond.wordProfileBId)) : [],
    [wordformBonds, showWordforms, visibleProfileIds],
  );
  const selectedCluster = clusterDetail;
  const canvasHeight = Math.max(420, Math.ceil(allNodeList.length / Math.max(1, Math.min(4, Math.ceil(Math.sqrt(allNodeList.length * 1.45))))) * 128 + 60);
  const clusterCanvasItems = useMemo(() => clusters.flatMap(cluster => {
    const members = (cluster.memberships ?? []).map(item => nodeList.find(node => node.sense.id === item.senseNodeId)).filter((node): node is GraphNode => Boolean(node));
    if (!members.length) return [];
    const fallback = { x: members.reduce((sum, node) => sum + node.x, 0) / members.length, y: members.reduce((sum, node) => sum + node.y, 0) / members.length };
    const saved = clusterLayout[cluster.id];
    return [{ cluster, members, x: saved?.x ?? fallback.x, y: saved?.y ?? fallback.y }];
  }), [clusters, nodeList, clusterLayout]);

  canvasHeightRef.current = canvasHeight;
  const canvasSvgRef = useCallback((svg: SVGSVGElement | null) => {
    canvasSvgElementRef.current = svg;
    if (!svg) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const point = clientToSvgPoint(svg, event.clientX, event.clientY, canvasHeightRef.current);
      setCamera(current => {
        const scale = Math.min(3, Math.max(0.45, current.scale * (event.deltaY < 0 ? 1.12 : 0.89)));
        const next = { scale, x: point.x - ((point.x - current.x) / current.scale) * scale, y: point.y - ((point.y - current.y) / current.scale) * scale };
        cameraRef.current = next;
        return next;
      });
    };
    const removeWheelListener = addNonPassiveWheelListener(svg, handleWheel);
    return () => {
      removeWheelListener();
      if (canvasSvgElementRef.current === svg) canvasSvgElementRef.current = null;
    };
  }, []);

  function captureWorkspaceLayoutSnapshot(targetWorkspaceId: string): WorkspaceLayoutSnapshot | null {
    if (!canPersistWorkspaceLayout(layoutWorkspaceIdRef.current, targetWorkspaceId, layoutLoadedRef.current, layoutLoadFailedRef.current)) return null;
    const visible = visibleLayoutIdsByWorkspaceRef.current.get(targetWorkspaceId);
    if (!visible) return null;
    const current: LayoutMaps = {
      nodes: { ...layoutRef.current.nodes },
      clusters: { ...layoutRef.current.clusters },
    };
    const session = physicsSessionRef.current;
    if (session && layoutWorkspaceIdRef.current === targetWorkspaceId) {
      for (const body of session.bodies) {
        const previous = current.nodes[body.id];
        if (!previous || previous.x !== body.x || previous.y !== body.y) {
          current.nodes[body.id] = {
            x: body.x, y: body.y, isAnchor: previous?.isAnchor ?? false,
            revision: (previous?.revision ?? 0) + 1,
          };
        }
      }
      layoutRef.current = current;
    }
    return {
      layout: current,
      visibleNodeIds: [...visible.nodes],
      visibleClusterIds: [...visible.clusters],
    };
  }

  function drainPendingWorkspaceLayoutSaves() {
    if (layoutSaveInFlightRef.current) return;
    const nextPending = pendingLayoutSavesRef.current.entries().next();
    if (nextPending.done) return;
    const [nextWorkspaceId, nextSnapshot] = nextPending.value;
    pendingLayoutSavesRef.current.delete(nextWorkspaceId);
    sendWorkspaceLayoutSnapshot(nextWorkspaceId, nextSnapshot);
  }

  function sendWorkspaceLayoutSnapshot(targetWorkspaceId: string, snapshot: WorkspaceLayoutSnapshot) {
    const persisted = persistedLayoutsByWorkspaceRef.current.get(targetWorkspaceId) ??
      (layoutWorkspaceIdRef.current === targetWorkspaceId ? persistedLayoutRef.current : { nodes: {}, clusters: {} });
    const visibleNodeIds = new Set(snapshot.visibleNodeIds);
    const visibleClusterIds = new Set(snapshot.visibleClusterIds);
    const changes = collectChangedLayout(snapshot.layout, persisted, visibleNodeIds, visibleClusterIds);
    if (!changes.nodes.length && !changes.clusters.length) { drainPendingWorkspaceLayoutSaves(); return; }

    layoutSaveInFlightRef.current = true;
    void apiRequestRef.current<SpatialLayoutResponse>(`/workspaces/${targetWorkspaceId}/layout`, {
      method: "PUT",
      body: JSON.stringify({ nodes: changes.nodes, clusters: changes.clusters }),
    }).then(saved => {
      const serverLayout: LayoutMaps = {
        nodes: Object.fromEntries(saved.nodes.map(item => [item.senseNodeId, {
          x: item.x, y: item.y, isAnchor: item.isAnchor, revision: item.revision,
        }])),
        clusters: Object.fromEntries(saved.clusters.map(item => [item.clusterId, {
          x: item.x, y: item.y, isAnchor: item.isAnchor, revision: item.revision,
        }])),
      };
      persistedLayoutsByWorkspaceRef.current.set(targetWorkspaceId, serverLayout);

      const queuedSnapshot = pendingLayoutSavesRef.current.get(targetWorkspaceId);
      if (queuedSnapshot) {
        queuedSnapshot.layout = reconcileSavedLayout(queuedSnapshot.layout, changes, serverLayout);
      }

      if (layoutWorkspaceIdRef.current === targetWorkspaceId) {
        const reconciled = reconcileSavedLayout(layoutRef.current, changes, serverLayout);
        layoutRef.current = reconciled;
        persistedLayoutRef.current = serverLayout;
        if (componentMountedRef.current) {
          setNodeLayout(reconciled.nodes);
          setClusterLayout(reconciled.clusters);
        }
      }
    }).catch(e => {
      if (layoutWorkspaceIdRef.current === targetWorkspaceId && componentMountedRef.current) {
        setError(e instanceof Error ? e.message : "Unable to save this Workspace layout.");
      }
    }).finally(() => {
      layoutSaveInFlightRef.current = false;
      drainPendingWorkspaceLayoutSaves();
    });
  }

  function saveChangedWorkspaceLayout(targetWorkspaceId: string) {
    const snapshot = captureWorkspaceLayoutSnapshot(targetWorkspaceId);
    if (!snapshot) return;
    if (layoutSaveInFlightRef.current) {
      pendingLayoutSavesRef.current.set(targetWorkspaceId, snapshot);
      return;
    }
    sendWorkspaceLayoutSnapshot(targetWorkspaceId, snapshot);
  }

  function resetCamera() {
    const reset = { x: 0, y: 0, scale: 1 };
    cameraRef.current = reset;
    setCamera(reset);
    setNotice("Camera reset for this Workspace. Node and Cluster positions were not changed.");
  }

  function fitCameraToGraph() {
    if (!nodeList.length) return;
    const points = [
      ...nodeList.map(node => ({ x: node.x, y: node.y, halfWidth: 75, halfHeight: 31 })),
      ...clusterCanvasItems.map(item => ({ x: item.x, y: item.y, halfWidth: 70, halfHeight: 20 })),
    ];
    const minX = Math.min(...points.map(point => point.x - point.halfWidth));
    const maxX = Math.max(...points.map(point => point.x + point.halfWidth));
    const minY = Math.min(...points.map(point => point.y - point.halfHeight));
    const maxY = Math.max(...points.map(point => point.y + point.halfHeight));
    const boundsWidth = Math.max(1, maxX - minX);
    const boundsHeight = Math.max(1, maxY - minY);
    const scale = Math.min(3, Math.max(0.45, Math.min((900 - 100) / boundsWidth, (canvasHeight - 100) / boundsHeight)));
    const next = {
      scale,
      x: (900 - boundsWidth * scale) / 2 - minX * scale,
      y: (canvasHeight - boundsHeight * scale) / 2 - minY * scale,
    };
    cameraRef.current = next;
    setCamera(next);
    setNotice("Graph fitted to view. This camera change is saved only for the active Workspace.");
  }

  function resetWorkspaceLayout() {
    const confirmed = window.confirm(
      "Reset this Workspace's entire Graph layout? All manually arranged Node and Cluster positions will be replaced with the default layout.",
    );
    if (!confirmed) return;
    pointerCleanupRef.current?.();
    pointerCleanupRef.current = null;
    canvasDragRef.current = null;
    if (physicsFrameRef.current !== null) cancelAnimationFrame(physicsFrameRef.current);
    physicsFrameRef.current = null;
    physicsSessionRef.current = null;
    setLayoutDragging(false);
    setCanvasPanning(false);
    const columns = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(allNodeList.length * 1.45))));
    const rows = Math.max(1, Math.ceil(allNodeList.length / columns));
    const height = Math.max(420, rows * 128 + 60);
    const fallback = new Map(allNodeList.map((node, index) => [node.sense.id, {
      x: 115 + (index % columns) * (670 / Math.max(1, columns - 1)),
      y: 65 + Math.floor(index / columns) * ((height - 130) / Math.max(1, rows - 1)),
    }]));
    const nodePositions = allNodeList.map(node => ({
      id: node.sense.id, ...(fallback.get(node.sense.id) ?? { x: node.x, y: node.y }),
    }));
    const nextNodes = resetLayoutMap(nodePositions, layoutRef.current.nodes);
    const visibleNodeIds = new Set(allNodeList.map(node => node.sense.id));
    const clusterPositions = clusters.flatMap(cluster => {
      const memberPositions = (cluster.memberships ?? [])
        .filter(member => visibleNodeIds.has(member.senseNodeId))
        .map(member => fallback.get(member.senseNodeId))
        .filter((value): value is { x: number; y: number } => Boolean(value));
      if (!memberPositions.length) return [];
      return [{
        id: cluster.id,
        x: memberPositions.reduce((sum, point) => sum + point.x, 0) / memberPositions.length,
        y: memberPositions.reduce((sum, point) => sum + point.y, 0) / memberPositions.length,
      }];
    });
    const nextClusters = resetLayoutMap(clusterPositions, layoutRef.current.clusters);
    layoutRef.current = { nodes: nextNodes, clusters: nextClusters };
    setNodeLayout(nextNodes);
    setClusterLayout(nextClusters);

    setNotice("Workspace positions reset. Previously saved anchor metadata is preserved.");
  }

  function canvasPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
    return clientToSvgPoint(svg, clientX, clientY, canvasHeight);
  }
  function zoomCamera(direction: "in" | "out") {
    const svg = canvasSvgElementRef.current;
    const rect = svg?.getBoundingClientRect();
    const center = svg && rect
      ? canvasPoint(svg, rect.left + rect.width / 2, rect.top + rect.height / 2)
      : { x: 450, y: canvasHeight / 2 };
    setCamera(current => {
      const scale = Math.min(3, Math.max(0.45, current.scale * (direction === "in" ? 1.2 : 1 / 1.2)));
      const next = { scale, x: center.x - ((center.x - current.x) / current.scale) * scale, y: center.y - ((center.y - current.y) / current.scale) * scale };
      cameraRef.current = next;
      return next;
    });
  }
  function startPointerTracking(pointerId: number) {
    pointerCleanupRef.current?.();
    const handleMove = (event: PointerEvent) => {
      if (!isMatchingPointerId(pointerId, event.pointerId)) return;
      const svg = canvasSvgElementRef.current;
      if (!svg) return;
      event.preventDefault();
      if (event.pointerType === "touch") {
        touchPointsRef.current.set(pointerId, canvasPoint(svg, event.clientX, event.clientY));
        touchClientPointsRef.current.set(pointerId, { x: event.clientX, y: event.clientY });
      }
      if (!pinchGestureRef.current) moveCanvasAt(svg, event.clientX, event.clientY, pointerId);
    };
    const handleEnd = (event: PointerEvent) => {
      if (!isMatchingPointerId(pointerId, event.pointerId)) return;
      touchPointsRef.current.delete(pointerId);
      touchClientPointsRef.current.delete(pointerId);
      finishCanvasDrag(pointerId);
    };
    window.addEventListener("pointermove", handleMove, { passive: false });
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
    window.addEventListener("lostpointercapture", handleEnd);
    pointerCleanupRef.current = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
      window.removeEventListener("lostpointercapture", handleEnd);
    };
  }
  function captureTouchPointer(event: React.PointerEvent<SVGSVGElement>) {
    if (event.pointerType !== "touch") return;
    const svg = event.currentTarget;
    touchPointsRef.current.set(event.pointerId, canvasPoint(svg, event.clientX, event.clientY));
    touchClientPointsRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinchGestureRef.current) {
      if (!pinchGestureRef.current.pointerIds.includes(event.pointerId)) {
        touchPointsRef.current.delete(event.pointerId);
        touchClientPointsRef.current.delete(event.pointerId);
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (touchPointsRef.current.size < 2) return;
    const target = event.target as Element;
    if (target !== svg && !target.classList.contains("graph-canvas-hit-area")) {
      touchPointsRef.current.delete(event.pointerId);
      touchClientPointsRef.current.delete(event.pointerId);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const active = Array.from(touchPointsRef.current.entries()).slice(0, 2);
    const [first, second] = active;
    if (!first || !second) return;
    const activeDrag = canvasDragRef.current;
    // Pinch starts from empty-canvas pan only; an active Node/Cluster drag remains a one-finger object gesture.
    if (activeDrag && activeDrag.kind !== "pan") {
      touchPointsRef.current.delete(event.pointerId);
      touchClientPointsRef.current.delete(event.pointerId);
      return;
    }
    if (activeDrag) finishCanvasDrag(activeDrag.pointerId);
    pointerCleanupRef.current?.();
    pointerCleanupRef.current = null;
    canvasDragRef.current = null;
    setCanvasPanning(false);
    setLayoutDragging(false);
    try { svg.setPointerCapture(first[0]); } catch { /* Window listeners remain the fallback. */ }
    try { svg.setPointerCapture(second[0]); } catch { /* Window listeners remain the fallback. */ }
    pinchGestureRef.current = { pointerIds: [first[0], second[0]], start: startPinchCamera(cameraRef.current, first[1], second[1]) };
    const update = (pointerId: number, clientX: number, clientY: number) => {
      const gesture = pinchGestureRef.current;
      const currentSvg = canvasSvgElementRef.current;
      if (!gesture || !currentSvg || !gesture.pointerIds.includes(pointerId)) return;
      touchPointsRef.current.set(pointerId, canvasPoint(currentSvg, clientX, clientY));
      touchClientPointsRef.current.set(pointerId, { x: clientX, y: clientY });
      const a = touchPointsRef.current.get(gesture.pointerIds[0]);
      const b = touchPointsRef.current.get(gesture.pointerIds[1]);
      if (a && b) {
        const next = updatePinchCamera(gesture.start, a, b);
        cameraRef.current = next;
        setCamera(next);
      }
    };
    const handleMove = (pointerEvent: PointerEvent) => {
      if (!pinchGestureRef.current?.pointerIds.includes(pointerEvent.pointerId)) return;
      pointerEvent.preventDefault();
      update(pointerEvent.pointerId, pointerEvent.clientX, pointerEvent.clientY);
    };
    const handleEnd = (pointerEvent: PointerEvent) => {
      if (!pinchGestureRef.current?.pointerIds.includes(pointerEvent.pointerId)) return;
      touchPointsRef.current.delete(pointerEvent.pointerId);
      touchClientPointsRef.current.delete(pointerEvent.pointerId);
      pinchGestureRef.current = null;
      pinchCleanupRef.current?.();
      pinchCleanupRef.current = null;
      const remaining = Array.from(touchPointsRef.current.entries())[0];
      if (remaining) {
        const client = touchClientPointsRef.current.get(remaining[0]);
        if (client) {
          canvasDragRef.current = {
            kind: "pan", pointerId: remaining[0], lastX: remaining[1].x, lastY: remaining[1].y,
            startClientX: client.x, startClientY: client.y, moved: false,
          };
          setCanvasPanning(true);
          startPointerTracking(remaining[0]);
          return;
        }
      }
      touchPointsRef.current.clear();
      touchClientPointsRef.current.clear();
      setCanvasPanning(false);
    };
    window.addEventListener("pointermove", handleMove, { passive: false });
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
    window.addEventListener("lostpointercapture", handleEnd);
    pinchCleanupRef.current = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
      window.removeEventListener("lostpointercapture", handleEnd);
    };
  }
  function beginCanvasPan(event: React.PointerEvent<SVGSVGElement>) {
    if (pinchGestureRef.current) return;
    const target = event.target as Element;
    if (canvasDragRef.current) return;
    if (target !== event.currentTarget && !target.classList.contains("graph-canvas-hit-area")) return;
    event.preventDefault();
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Window listeners remain the fallback. */ }
    const point = canvasPoint(event.currentTarget, event.clientX, event.clientY);
    canvasDragRef.current = { kind: "pan", pointerId: event.pointerId, lastX: point.x, lastY: point.y, startClientX: event.clientX, startClientY: event.clientY, moved: false };
    setCanvasPanning(true);
    startPointerTracking(event.pointerId);
  }
  function beginNodeDrag(event: React.PointerEvent<SVGGElement>, node: GraphNode) {
    event.stopPropagation(); event.preventDefault();
    if (pinchGestureRef.current) return;
    if (workspaceId && (!layoutLoadedRef.current || layoutLoadFailedRef.current)) return;
    if (canvasDragRef.current) return;

    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    try { svg.setPointerCapture(event.pointerId); } catch { /* Window listeners remain the fallback. */ }
    const point = canvasPoint(svg, event.clientX, event.clientY);
    const world = { x: (point.x - camera.x) / camera.scale, y: (point.y - camera.y) / camera.scale };
    // A settling node is drawn at its physics position, which can be ahead of React state.
    const visible = physicsSessionRef.current?.bodies.find(body => body.id === node.sense.id) ?? node;
    canvasDragRef.current = {
      kind: "node", id: node.sense.id, pointerId: event.pointerId,
      lastX: world.x, lastY: world.y, grabX: world.x - visible.x, grabY: world.y - visible.y,
      startClientX: event.clientX, startClientY: event.clientY, moved: false,
    };
    startPointerTracking(event.pointerId);
  }
  function beginClusterDrag(event: React.PointerEvent<SVGGElement>, item: (typeof clusterCanvasItems)[number]) {
    event.stopPropagation(); event.preventDefault();
    if (pinchGestureRef.current) return;
    if (workspaceId && (!layoutLoadedRef.current || layoutLoadFailedRef.current)) return;
    if (canvasDragRef.current) return;
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    try { svg.setPointerCapture(event.pointerId); } catch { /* Window listeners remain the fallback. */ }
    const point = canvasPoint(svg, event.clientX, event.clientY);
    canvasDragRef.current = {
      kind: "cluster", id: item.cluster.id, pointerId: event.pointerId,
      lastX: (point.x - camera.x) / camera.scale, lastY: (point.y - camera.y) / camera.scale,
      grabX: (point.x - camera.x) / camera.scale - item.x, grabY: (point.y - camera.y) / camera.scale - item.y,
      startClientX: event.clientX, startClientY: event.clientY, moved: false,
      memberIds: item.members.map(node => node.sense.id),
    };
    startPointerTracking(event.pointerId);
  }
  function moveCanvasAt(svg: SVGSVGElement, clientX: number, clientY: number, pointerId: number) {
    const drag = canvasDragRef.current;
    if (pinchGestureRef.current || !drag || !isMatchingPointerId(drag.pointerId, pointerId)) return;
    const point = canvasPoint(svg, clientX, clientY);
    if (!drag.moved) {
      if (!hasPointerMoved(drag.startClientX, drag.startClientY, clientX, clientY)) return;
      drag.moved = true;
      if (drag.kind !== "pan") {
        setLayoutDragging(true);
        if (drag.kind === "node" && drag.id) startSpatialPhysics(drag.id);
      }
    }
    if (drag.kind === "pan") {
      setCamera(current => {
        const next = { ...current, x: current.x + point.x - drag.lastX, y: current.y + point.y - drag.lastY };
        cameraRef.current = next;
        return next;
      });
      drag.lastX = point.x; drag.lastY = point.y;
      return;
    }
    const world = { x: (point.x - camera.x) / camera.scale, y: (point.y - camera.y) / camera.scale };
    const dx = world.x - drag.lastX, dy = world.y - drag.lastY;
    if (dx === 0 && dy === 0) return;
    const target = { x: world.x - (drag.grabX ?? 0), y: world.y - (drag.grabY ?? 0) };
    if (drag.kind === "node" && drag.id) {
      const session = physicsSessionRef.current;
      const activeBody = session?.draggedNodeId === drag.id
        ? session.bodies.find(body => body.id === drag.id)
        : undefined;
      if (activeBody) {
        activeBody.x = target.x; activeBody.y = target.y;
        activeBody.vx = 0; activeBody.vy = 0;
        if (!animationEnabled) {
          for (let step = 0; step < 4; step++) session!.bodies = stepSpatialPhysics(session!.bodies, session!.links, 16);
        }
        applyPhysicsFrame(session!.bodies);
      } else if (!animationEnabled) {
        const visibleIds = new Set(nodeList.map(node => node.sense.id));
        const nodesByProfile = new Map<string, string[]>();
        for (const node of nodeList) nodesByProfile.set(node.profile.id, [...(nodesByProfile.get(node.profile.id) ?? []), node.sense.id]);
        const baseLinks = buildSpatialLinks(showAntonyms ? [] : meaningBonds, wordformBonds, visibleIds, nodesByProfile, showWordforms);
        let links = buildDragPropagationLinks(baseLinks, [drag.id]);
        setNodeLayout(current => {
          let bodies: SpatialBody[] = nodeList.map(node => {
            const saved = current[node.sense.id] ?? layoutRef.current.nodes[node.sense.id];
            return {
              id: node.sense.id,
              x: node.sense.id === drag.id ? target.x : saved?.x ?? node.x,
              y: node.sense.id === drag.id ? target.y : saved?.y ?? node.y,
              vx: 0, vy: 0, isAnchor: false, isKinematic: node.sense.id === drag.id,
              width: 150, height: 62,
            };
          });
          ({ bodies, links } = startFollowing(links, bodies));
          for (let step = 0; step < 4; step++) bodies = stepSpatialPhysics(bodies, links, 16);
          const next = { ...current };
          for (const body of bodies) {
            const previous = next[body.id] ?? layoutRef.current.nodes[body.id];
            next[body.id] = { x: body.x, y: body.y, isAnchor: previous?.isAnchor ?? false, revision: (previous?.revision ?? 0) + 1 };
          }
          layoutRef.current = { ...layoutRef.current, nodes: next };
          return next;
        });
      } else {
        setNodeLayout(current => {
          const next = {
            ...current,
            [drag.id!]: { x: target.x, y: target.y, isAnchor: current[drag.id!]?.isAnchor ?? layoutRef.current.nodes[drag.id!]?.isAnchor ?? false, revision: (current[drag.id!]?.revision ?? 0) + 1 },
          };
          layoutRef.current = { ...layoutRef.current, nodes: next };
          return next;
        });
      }
    } else if (drag.kind === "cluster" && drag.id) {
      setClusterLayout(current => {
        const next = { ...current, [drag.id!]: { x: target.x, y: target.y, isAnchor: current[drag.id!]?.isAnchor ?? layoutRef.current.clusters[drag.id!]?.isAnchor ?? false, revision: (current[drag.id!]?.revision ?? 0) + 1 } };
        layoutRef.current = { ...layoutRef.current, clusters: next };
        return next;
      });
      setNodeLayout(current => {
        const fallback = new Map(allNodeList.map(node => [node.sense.id, { x: node.x, y: node.y }]));
        const next = translateClusterMembers(current, drag.memberIds ?? [], { x: dx, y: dy }, fallback);
        layoutRef.current = { ...layoutRef.current, nodes: next };
        return next;
      });
    }
    drag.lastX = world.x; drag.lastY = world.y;
  }
  // Each node element carries the position React last rendered it at, so the transform stays
  // correct when a re-render (autosave response, periodic commit) happens during a session.
  function applyPhysicsFrame(bodies: SpatialBody[]) {
    const svg = canvasSvgElementRef.current;
    if (!svg) return;
    const positions = new Map(bodies.map(body => [body.id, body]));
    for (const element of Array.from(svg.querySelectorAll<SVGGElement>("[data-spatial-node-id]"))) {
      const position = positions.get(element.dataset.spatialNodeId ?? "");
      if (!position) continue;
      element.setAttribute("transform", `translate(${position.x - Number(element.dataset.baseX)} ${position.y - Number(element.dataset.baseY)})`);
    }
    for (const edge of Array.from(svg.querySelectorAll<SVGLineElement>("[data-spatial-source][data-spatial-target]"))) {
      const a = positions.get(edge.dataset.spatialSource ?? "");
      const b = positions.get(edge.dataset.spatialTarget ?? "");
      if (a && b) {
        edge.setAttribute("x1", String(a.x)); edge.setAttribute("y1", String(a.y));
        edge.setAttribute("x2", String(b.x)); edge.setAttribute("y2", String(b.y));
      }
    }
  }

  // Runs before paint after every render: re-align a live session, or drop leftover transforms.
  useLayoutEffect(() => {
    const session = physicsSessionRef.current;
    if (session) { applyPhysicsFrame(session.bodies); return; }
    for (const element of Array.from(canvasSvgElementRef.current?.querySelectorAll<SVGGElement>("[data-spatial-node-id]") ?? [])) element.removeAttribute("transform");
  });

  function commitPhysicsPositions(bodies: SpatialBody[]) {
    const next = { ...layoutRef.current.nodes };
    for (const body of bodies) {
      const previous = next[body.id];
      const changed = !previous || previous.x !== body.x || previous.y !== body.y;
      next[body.id] = {
        x: body.x, y: body.y, isAnchor: previous?.isAnchor ?? false,
        revision: changed ? (previous?.revision ?? 0) + 1 : previous.revision,
      };
    }
    layoutRef.current = { ...layoutRef.current, nodes: next };
    setNodeLayout(next);
  }

  function buildVisibleLinks() {
    const visibleIds = new Set(nodeList.map(node => node.sense.id));
    const nodesByProfile = new Map<string, string[]>();
    for (const node of nodeList) nodesByProfile.set(node.profile.id, [...(nodesByProfile.get(node.profile.id) ?? []), node.sense.id]);
    return buildSpatialLinks(showAntonyms ? [] : meaningBonds, wordformBonds, visibleIds, nodesByProfile, showWordforms);
  }

  /** Builds the full connected drag component; influence is attenuated per relationship hop. */
  function startSpatialPhysics(activeDragNodeId?: string, seedIds?: string[]) {
    const existingSession = physicsSessionRef.current;
    if (existingSession && activeDragNodeId) {
      const activeBody = existingSession.bodies.find(body => body.id === activeDragNodeId);
      if (activeBody) {
        activeBody.isAnchor = false;
        activeBody.isKinematic = true;
        activeBody.vx = 0; activeBody.vy = 0;
        existingSession.dragActive = true;
        existingSession.draggedNodeId = activeDragNodeId;
        const following = startFollowing(buildDragPropagationLinks(buildVisibleLinks(), [activeDragNodeId]), existingSession.bodies);
        existingSession.bodies = following.bodies;
        existingSession.links = following.links;
        setLayoutDragging(true);
        return;
      }
    }
    if (existingSession) {
      if (physicsFrameRef.current !== null) cancelAnimationFrame(physicsFrameRef.current);
      commitPhysicsPositions(existingSession.bodies);
      physicsSessionRef.current = null;
    }
    let bodies: SpatialBody[] = nodeList.map(node => {
      const saved = layoutRef.current.nodes[node.sense.id];
      const x = saved?.x ?? node.x, y = saved?.y ?? node.y;
      return { id: node.sense.id, x, y, vx: 0, vy: 0, isAnchor: false,
        isKinematic: node.sense.id === activeDragNodeId, width: 150, height: 62 };
    });
    if (bodies.length < 2) { setLayoutDragging(false); return; }

    const seeds = activeDragNodeId ? [activeDragNodeId] : seedIds;
    let links = buildVisibleLinks();
    if (seeds?.length) {
      const following = startFollowing(buildDragPropagationLinks(links, seeds), bodies);
      bodies = following.bodies; links = following.links;
    }
    if (physicsFrameRef.current !== null) cancelAnimationFrame(physicsFrameRef.current);
    let previousTime = 0, elapsed = 0, lastCommit = 0, stableFrames = 0;
    const session: GraphPhysicsSession = { bodies, links, dragActive: Boolean(activeDragNodeId), draggedNodeId: activeDragNodeId };
    physicsSessionRef.current = session;
    const commit = () => commitPhysicsPositions(session.bodies);
    if (!animationEnabled && activeDragNodeId) {
      setLayoutDragging(true);
      return;
    }
    if (!animationEnabled) {
      for (let i = 0; i < Math.ceil(SPATIAL_PHYSICS.maxSimulationMs / 16); i++) {
        session.bodies = stepSpatialPhysics(session.bodies, session.links, 16);
        if (isSpatialPhysicsStable(session.bodies)) { stableFrames++; if (stableFrames >= SPATIAL_PHYSICS.stableFrames) break; }
        else stableFrames = 0;
      }
      applyPhysicsFrame(session.bodies);
      commit();
      physicsSessionRef.current = null;
      setLayoutDragging(false);
      return;
    }

    const tick = (time: number) => {
      if (physicsSessionRef.current !== session) return;
      const delta = previousTime ? Math.min(time - previousTime, SPATIAL_PHYSICS.maxStepMs) : 16;
      previousTime = time;
      if (!session.dragActive) elapsed += delta;
      session.bodies = stepSpatialPhysics(session.bodies, session.links, delta);
      applyPhysicsFrame(session.bodies);
      if (session.dragActive) stableFrames = 0;
      else if (isSpatialPhysicsStable(session.bodies)) stableFrames++;
      else stableFrames = 0;
      if (time - lastCommit >= 1400) { commit(); lastCommit = time; }
      if (!session.dragActive && (stableFrames >= SPATIAL_PHYSICS.stableFrames || elapsed >= SPATIAL_PHYSICS.maxSimulationMs)) {
        applyPhysicsFrame(session.bodies);
        commit();
        physicsFrameRef.current = null;
        physicsSessionRef.current = null;
        setLayoutDragging(false);
        return;
      }
      physicsFrameRef.current = requestAnimationFrame(tick);
    };
    physicsFrameRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => () => {
    pointerCleanupRef.current?.();
    pointerCleanupRef.current = null;
    pinchCleanupRef.current?.();
    pinchCleanupRef.current = null;
    pinchGestureRef.current = null;
    touchPointsRef.current.clear();
    touchClientPointsRef.current.clear();
    if (physicsFrameRef.current !== null) cancelAnimationFrame(physicsFrameRef.current);
    physicsSessionRef.current = null;
  }, []);

  function finishCanvasDrag(pointerId?: number) {
    const drag = canvasDragRef.current;
    if (drag && pointerId !== undefined && !isMatchingPointerId(drag.pointerId, pointerId)) return;
    canvasDragRef.current = null;
    pointerCleanupRef.current?.();
    pointerCleanupRef.current = null;
    setCanvasPanning(false);
    if (!drag || drag.kind === "pan") { setLayoutDragging(false); return; }
    if (!drag.moved) { setLayoutDragging(false); return; }

    if (drag.kind === "node" && drag.id) {
      const session = physicsSessionRef.current;
      if (session?.draggedNodeId === drag.id) {
        session.dragActive = false;
        const body = session.bodies.find(item => item.id === drag.id);
        if (body) {
          body.isKinematic = false;
          body.isAnchor = false;
          body.home = { x: body.x, y: body.y };
          const previous = layoutRef.current.nodes[drag.id];
          const next = {
            ...layoutRef.current.nodes,
            [drag.id]: { x: body.x, y: body.y, isAnchor: previous?.isAnchor ?? false, revision: (previous?.revision ?? 0) + 1 },
          };
          layoutRef.current = { ...layoutRef.current, nodes: next };
          setNodeLayout(next);
        }
        session.bodies = dampenSpatialReleaseVelocity(session.bodies);
        session.links = attenuateSpatialReleaseForces(session.links);
        if (!animationEnabled) {
          let stableFrames = 0;
          for (let step = 0; step < Math.ceil(SPATIAL_PHYSICS.maxSimulationMs / 16); step++) {
            session.bodies = stepSpatialPhysics(session.bodies, session.links, 16);
            if (isSpatialPhysicsStable(session.bodies)) stableFrames++; else stableFrames = 0;
            if (stableFrames >= SPATIAL_PHYSICS.stableFrames) break;
          }
          applyPhysicsFrame(session.bodies);
          commitPhysicsPositions(session.bodies);
          physicsSessionRef.current = null;
          setLayoutDragging(false);
        }
        return;
      }
      setNodeLayout(current => {
        const previous = current[drag.id!] ?? layoutRef.current.nodes[drag.id!];
        const nextPosition = {
          x: Number.isFinite(previous?.x) ? previous!.x : drag.lastX - (drag.grabX ?? 0),
          y: Number.isFinite(previous?.y) ? previous!.y : drag.lastY - (drag.grabY ?? 0),
          isAnchor: previous?.isAnchor ?? false,
          revision: (previous?.revision ?? 0) + 1,
        };
        if (!Number.isFinite(nextPosition.x) || !Number.isFinite(nextPosition.y)) return current;
        const next = { ...current, [drag.id!]: nextPosition };
        layoutRef.current = { ...layoutRef.current, nodes: next };
        return next;
      });
    }
    if (drag.kind === "cluster" && drag.id) {
      setClusterLayout(current => {
        const previous = current[drag.id!] ?? layoutRef.current.clusters[drag.id!];
        const nextPosition = {
          x: Number.isFinite(previous?.x) ? previous!.x : drag.lastX - (drag.grabX ?? 0),
          y: Number.isFinite(previous?.y) ? previous!.y : drag.lastY - (drag.grabY ?? 0),
          isAnchor: previous?.isAnchor ?? false,
          revision: (previous?.revision ?? 0) + 1,
        };
        if (!Number.isFinite(nextPosition.x) || !Number.isFinite(nextPosition.y)) return current;
        const next = { ...current, [drag.id!]: nextPosition };
        layoutRef.current = { ...layoutRef.current, clusters: next };
        return next;
      });
    }
    const epoch = workspaceEpochRef.current;
    physicsFrameRef.current = window.requestAnimationFrame(() => {
      physicsFrameRef.current = null;
      if (!isCurrentWorkspaceEpoch(epoch, workspaceEpochRef.current) || !layoutLoadedRef.current || layoutLoadFailedRef.current) return;
      startSpatialPhysics(undefined, drag.kind === "cluster" ? drag.memberIds : drag.id ? [drag.id] : undefined);
    });
  }

  useEffect(() => {
    if (!layoutLoaded || layoutLoadFailedRef.current || loading || !profiles.length || !pendingGraphPhysicsRef.current) return;
    if (!graphInitializedRef.current) {
      graphInitializedRef.current = true;
      pendingGraphPhysicsRef.current = false;
      return;
    }
    pendingGraphPhysicsRef.current = false;
    const epoch = workspaceEpochRef.current;
    setLayoutDragging(true);
    physicsFrameRef.current = window.requestAnimationFrame(() => {
      physicsFrameRef.current = null;
      if (!isCurrentWorkspaceEpoch(epoch, workspaceEpochRef.current) || !layoutLoadedRef.current || layoutLoadFailedRef.current) return;
      startSpatialPhysics();
    });
  }, [profiles, meaningBonds, wordformBonds, layoutLoaded, loading]);

  async function applyGraphBackground(assetId: string) {
    const scopeKey = backgroundScope === "WORKSPACE" && workspaceId
      ? `GRAPH_CANVAS:${workspaceId}`
      : "GRAPH_CANVAS";
    if (backgroundScope === "WORKSPACE" && !workspaceId) {
      setError("Select a Workspace before applying a Workspace-specific background.");
      return;
    }
    setBackgroundBusy(true); setError("");
    try {
      await apiRequest("/media/me/background-preferences", {
        method: "PUT",
        body: JSON.stringify({
          scope: "WORKSPACE", scopeKey, mediaAssetId: assetId,
          settings: { fit: "cover", position: "center", opacity: 0.58, blur: 0, overlayColor: null },
        }),
      });
      await refreshGraphBackgrounds();
      setNotice(backgroundScope === "WORKSPACE" ? "Graph background applied to this Workspace." : "Graph background applied to all Workspaces.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to apply this Graph background.");
    } finally { setBackgroundBusy(false); }
  }

  async function resetGraphBackground() {
    const scopeKey = backgroundScope === "WORKSPACE" && workspaceId
      ? `GRAPH_CANVAS:${workspaceId}`
      : "GRAPH_CANVAS";
    if (backgroundScope === "WORKSPACE" && !workspaceId) return;
    setBackgroundBusy(true); setError("");
    try {
      const params = new URLSearchParams({ scope: "WORKSPACE", scopeKey });
      await apiRequest(`/media/me/background-preferences?${params.toString()}`, { method: "DELETE" });
      await refreshGraphBackgrounds();
      setNotice(backgroundScope === "WORKSPACE"
        ? "Workspace override removed; the shared Graph background is inherited."
        : "Shared Graph background removed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to reset this Graph background.");
    } finally { setBackgroundBusy(false); }
  }

  async function uploadGraphBackground(file: File) {
    setBackgroundBusy(true); setError("");
    try {
      if (file.size < 1 || file.size > 4 * 1024 * 1024) throw new Error("Choose an image no larger than 4 MB.");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPEG, PNG, or WebP image.");
      if (backgroundScope === "WORKSPACE" && !workspaceId) {
        throw new Error("Select a Workspace before uploading a Workspace-specific background.");
      }
      const scopeKey = backgroundScope === "WORKSPACE" && workspaceId
        ? `GRAPH_CANVAS:${workspaceId}`
        : "GRAPH_CANVAS";
      const intent = await apiRequest<GraphUploadIntent>("/media/uploads", {
        method: "POST",
        body: JSON.stringify({ category: "BACKGROUND", contentType: file.type, byteSize: file.size }),
      });
      const response = await fetch(intent.url, { method: intent.method, headers: intent.headers, body: file });
      if (!response.ok) {
        await apiRequest(`/media/uploads/${intent.assetId}/cancel`, { method: "POST" }).catch(() => undefined);
        throw new Error(`Object storage rejected the upload (HTTP ${response.status}).`);
      }
      await apiRequest(`/media/uploads/${intent.assetId}/complete`, { method: "POST" });
      await saveGraphBackgroundPreferenceWithCleanup(
        intent.assetId,
        () => apiRequest("/media/me/background-preferences", {
          method: "PUT",
          body: JSON.stringify({
            scope: "WORKSPACE", scopeKey, mediaAssetId: intent.assetId,
            settings: { fit: "cover", position: "center", opacity: 0.58, blur: 0, overlayColor: null },
          }),
        }),
        () => apiRequest(`/media/assets/${intent.assetId}`, { method: "DELETE" }),
      );
      // A refresh failure after a successful preference save must not delete the
      // now-referenced asset; cleanup is limited to preference persistence failure.
      await refreshGraphBackgrounds();
      setNotice("Image uploaded, verified, and applied as the Graph background.");
    } catch (e) {
      if (e instanceof GraphBackgroundPreferenceSaveError) {
        const original = e.originalError instanceof Error ? e.originalError.message : "Unable to save the Graph background preference.";
        setError(e.cleanupSucceeded
          ? `${original} The uploaded image has been queued for deletion.`
          : `${original} Cleanup could not be confirmed; this image may still occupy a background slot. Asset ID: ${e.assetId}.`);
      } else {
        setError(e instanceof Error ? e.message : "Unable to upload this Graph background.");
      }
    } finally { setBackgroundBusy(false); }
  }

  async function createMeaningBond(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!meaningA || !meaningB || meaningA === meaningB) { setError("Choose two different meanings."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest("/meaning-bonds", { method: "POST", body: JSON.stringify({
        senseNodeAId: meaningA, senseNodeBId: meaningB, type: "SIMILARITY",
        strength, antonymMode: null,
      }) });
      setNotice("Meaning relationship created."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create the relationship."); }
    finally { setSaving(false); }
  }

  async function updateMeaningBond(bond: MeaningBondRecord, value: number) {
    setSaving(true); setError("");
    try {
      await apiRequest(`/meaning-bonds/${bond.id}`, { method: "PATCH", body: JSON.stringify({ strength: value }) });
      setNotice("Meaning relationship updated."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update the relationship."); }
    finally { setSaving(false); }
  }

  async function updateDirectionalAttributes(bond: MeaningBondRecord, attributes: DirectionalAttribute[]) {
    setSaving(true); setError("");
    try {
      await apiRequest(`/meaning-bonds/${bond.id}`, { method: "PATCH", body: JSON.stringify({ directionalAttributes: attributes }) });
      setNotice("Directional Attributes updated."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update Directional Attributes."); }
    finally { setSaving(false); }
  }

  async function reverseMeaningBond(bond: MeaningBondRecord, attributes: DirectionalAttribute[]) {
    setSaving(true); setError("");
    try {
      await apiRequest(`/meaning-bonds/${bond.id}`, { method: "PATCH", body: JSON.stringify({
        senseNodeAId: bond.senseNodeBId, senseNodeBId: bond.senseNodeAId,
        directionalAttributes: reverseAttributes(attributes),
      }) });
      setNotice("Bond endpoints reversed; directional comparisons were inverted."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to reverse this Bond."); }
    finally { setSaving(false); }
  }

  async function deleteMeaningBond(id: string) {
    if (!window.confirm("Delete this meaning relationship?")) return;
    setSaving(true); setError("");
    try { await apiRequest(`/meaning-bonds/${id}`, { method: "DELETE" }); setNotice("Meaning relationship deleted."); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to delete the relationship."); }
    finally { setSaving(false); }
  }

  async function createWordformBond(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!wordformA || !wordformB || wordformA === wordformB) { setError("Choose two different WORD entries."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      await apiRequest("/wordform-bonds", { method: "POST", body: JSON.stringify({
        wordProfileAId: wordformA, wordProfileBId: wordformB, level: wordformLevel, evidence: wordformEvidence.trim(),
      }) });
      setWordformEvidence(""); setNotice("Wordform relationship created."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create the wordform relationship."); }
    finally { setSaving(false); }
  }

  async function updateWordformBond(bond: WordformBondRecord, level: number, evidence: string) {
    setSaving(true); setError("");
    try {
      await apiRequest(`/wordform-bonds/${bond.id}`, { method: "PATCH", body: JSON.stringify({ level, evidence }) });
      setNotice("Wordform relationship updated."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update the relationship."); }
    finally { setSaving(false); }
  }

  async function deleteWordformBond(id: string) {
    if (!window.confirm("Delete this wordform relationship?")) return;
    setSaving(true); setError("");
    try { await apiRequest(`/wordform-bonds/${id}`, { method: "DELETE" }); setNotice("Wordform relationship deleted."); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to delete the relationship."); }
    finally { setSaving(false); }
  }

  async function openCluster(id: string, availableClusters: ClusterRecord[] = clusters) {
    setSelectedClusterId(id); setError("");
    if (workspaceId) {
      const cluster = findWorkspaceCluster(availableClusters, id);
      if (!cluster?.memberships) { setError("This Cluster has no visible members in the selected Workspace."); return; }
      setClusterDetail({ ...cluster, memberships: cluster.memberships, children: [] });
      return;
    }
    try { setClusterDetail(await apiRequest<ClusterDetail>(`/clusters/${id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to open this Cluster."); }
  }

  async function addToCluster(clusterId: string, senseNodeId: string) {
    setSaving(true); setError("");
    try {
      await apiRequest(`/clusters/${clusterId}/memberships`, { method: "POST", body: JSON.stringify({ senseNodeId }) });
      setNotice("Meaning added to Cluster.");
      const refreshedClusters = await refresh();
      if (refreshedClusters) await openCluster(clusterId, refreshedClusters);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to add this meaning."); }
    finally { setSaving(false); }
  }

  async function removeFromCluster(membershipId: string, clusterId: string) {
    if (workspaceId && !window.confirm("Remove this meaning from the canonical Cluster? It will disappear from this Cluster in every Workspace.")) return;
    setSaving(true); setError("");
    try {
      await apiRequest(`/cluster-memberships/${membershipId}`, { method: "DELETE" });
      setNotice("Meaning removed from Cluster.");
      const refreshedClusters = await refresh();
      if (refreshedClusters) await openCluster(clusterId, refreshedClusters);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to remove this meaning."); }
    finally { setSaving(false); }
  }

  async function deleteCluster(clusterId: string) {
    if (!window.confirm(workspaceId ? "Delete this canonical Cluster and all its membership links? It will disappear from every Workspace. Vocabulary meanings will remain." : "Delete this Cluster? Its meanings will remain in the vocabulary workspace.")) return;
    setSaving(true); setError("");
    try {
      await apiRequest(`/clusters/${clusterId}`, { method: "DELETE" });
      setClusterDetail(null); setSelectedClusterId(""); setNotice("Cluster deleted."); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete this Cluster."); }
    finally { setSaving(false); }
  }

  function handleBondTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: BondTab) {
    const tabs: BondTab[] = ["meaning", "wordform", "directional"];
    const currentIndex = tabs.indexOf(current);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = tabs[nextIndex];
      setActiveBondTab(nextTab);
      bondTabRefs[nextTab].current?.focus();
    }
  }

  return <div className={[focusMode ? "graph-workspace graph-focus-mode" : "graph-workspace", layoutDragging ? "spatial-simulating" : ""].filter(Boolean).join(" ")}>
    <div className="page-heading">
      <div><p className="eyebrow">PERSISTENT KNOWLEDGE GRAPH</p><h1>Map từ vựng</h1><p>Explore the meanings included in the active Workspace. Bonds are canonical records, so edits affect every Workspace that includes their endpoints.</p></div>
      <div className="graph-heading-actions">
        <button type="button" className="quiet-button graph-settings-toggle" onClick={() => { setFocusMode(false); setSettingsOpen(true); }} aria-haspopup="dialog" aria-expanded={settingsOpen}>⚙ Settings</button>
        <button type="button" className="primary-button graph-focus-toggle" onClick={() => { setSettingsOpen(false); setFocusMode(value => !value); }} aria-pressed={focusMode}>{focusMode ? "Exit Focus Mode" : "Focus graph"}</button>
      </div>
    </div>
    {!settingsOpen && notice && <p className="notice-banner" role="status">{notice}</p>}
    {!settingsOpen && error && <p className="form-error" role="alert">{error}</p>}
    <section className="content-card graph-card">
      <div className="card-title-row graph-toolbar">
        <div><p className="eyebrow">VISUAL EXPLORER</p><h2>Meaning network</h2></div>

      </div>
      {loading ? <p className="helper-text">Loading graph…</p> : nodeList.length === 0 ? <div className="graph-empty"><h3>{allNodeList.length === 0 ? "Your graph is ready for its first meaning." : "No words match the current CEFR filter."}</h3><p>{allNodeList.length === 0 ? "Create a vocabulary entry and add a meaning in Vocabulary workspace. It will appear here automatically." : "Try selecting another band, or turn the CEFR Filter off to show all entries."}</p></div> : <>
        <div className="graph-legend"><span><i className="legend-dot similarity" /> Similarity</span><span><i className="legend-dot antonym" /> Antonym</span><span><i className="legend-dot wordform" /> Wordform</span><span>Drag Nodes or Clusters · Drag empty canvas to pan · Pinch / wheel to zoom</span><button type="button" className="text-button" onClick={resetWorkspaceLayout} disabled={Boolean(workspaceId && !layoutLoaded)}>Reset layout</button></div>
        <div className="graph-canvas">
          <svg ref={canvasSvgRef} role="group" aria-label="Interactive semantic graph. Drag a Node or Cluster to reposition it; drag empty canvas space to pan; use the mouse wheel to zoom. Similarity Bonds guide live movement; Antonym Bonds are display-only." viewBox={`0 0 900 ${canvasHeight}`} preserveAspectRatio="xMidYMid meet" onPointerDownCapture={captureTouchPointer} onPointerDown={beginCanvasPan} style={{ touchAction: "none", cursor: canvasPanning ? "grabbing" : "grab" }}>
            <rect className="graph-canvas-hit-area" x="0" y="0" width="900" height={canvasHeight} fill="transparent" />
            {graphBackgroundUrl && <image className="graph-canvas-background-image" href={graphBackgroundUrl} x="0" y="0" width="900" height={canvasHeight} preserveAspectRatio="xMidYMid slice" opacity={graphBackgroundPreference?.settings?.opacity ?? 0.58} pointerEvents="none" />}
            <g transform={`translate(${camera.x} ${camera.y}) scale(${camera.scale})`}>
            {clusterCanvasItems.map(item => <g key={item.cluster.id} className="spatial-cluster" role="group" aria-label={`Cluster ${item.cluster.name}`} onPointerDown={event => beginClusterDrag(event, item)}>
              <rect x={item.x - 66} y={item.y - 18} width="132" height="36" rx="18" className="spatial-cluster-pill" />
              <text x={item.x} y={item.y + 4} textAnchor="middle" className="spatial-cluster-label">{item.cluster.name.length > 18 ? item.cluster.name.slice(0, 16) + "…" : item.cluster.name}</text>
            </g>)}
            {visibleMeaningBonds.map(bond => {
              const a = nodeById.get(bond.senseNodeAId), b = nodeById.get(bond.senseNodeBId);
              if (!a || !b) return null;
              return <line key={bond.id} data-spatial-source={bond.senseNodeAId} data-spatial-target={bond.senseNodeBId} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={bond.type === "ANTONYM" ? "graph-edge antonym-edge" : "graph-edge similarity-edge"} />;
            })}
            {visibleWordformBonds.map(bond => {
              const a = nodeList.find(node => node.profile.id === bond.wordProfileAId), b = nodeList.find(node => node.profile.id === bond.wordProfileBId);
              if (!a || !b) return null;
              return <line key={bond.id} data-spatial-source={a.sense.id} data-spatial-target={b.sense.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="graph-edge wordform-edge" />;
            })}
            {nodeList.map(node => <g key={node.sense.id} data-spatial-node-id={node.sense.id} data-base-x={node.x} data-base-y={node.y} className="graph-node spatial-draggable-node" role="img" tabIndex={0} aria-label={`${node.profile.headword}, ${POS_LABEL[node.sense.partOfSpeech]}, ${node.sense.vietnameseMeaning}. Draggable.`} onPointerDown={event => beginNodeDrag(event, node)} onKeyDown={event => { if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); const delta = event.shiftKey ? 20 : 5; const dx = event.key === "ArrowLeft" ? -delta : event.key === "ArrowRight" ? delta : 0; const dy = event.key === "ArrowUp" ? -delta : event.key === "ArrowDown" ? delta : 0; setNodeLayout(current => {
              const next = { ...current, [node.sense.id]: { x: node.x + dx, y: node.y + dy, isAnchor: current[node.sense.id]?.isAnchor ?? layoutRef.current.nodes[node.sense.id]?.isAnchor ?? false, revision: (current[node.sense.id]?.revision ?? 0) + 1 } };
              layoutRef.current = { ...layoutRef.current, nodes: next };
              return next;
            }); } }}>
              <rect x={node.x - 75} y={node.y - 31} width="150" height="62" rx="11" className="graph-node-box" />
              <text x={node.x} y={node.y - 5} className="graph-node-title" textAnchor="middle">{node.profile.headword.length > 19 ? node.profile.headword.slice(0, 17) + "…" : node.profile.headword}</text>
              <text x={node.x} y={node.y + 13} className="graph-node-subtitle" textAnchor="middle">{node.profile.cefrBand ? `${node.profile.cefrBand} · ` : ""}{POS_LABEL[node.sense.partOfSpeech]} · {node.sense.vietnameseMeaning.length > 17 ? node.sense.vietnameseMeaning.slice(0, 15) + "…" : node.sense.vietnameseMeaning}</text>
            </g>)}
            </g>
          </svg>
          <div className="graph-camera-controls" role="group" aria-label="Graph camera controls">
            <button type="button" className="graph-camera-button" onClick={() => zoomCamera("in")} aria-label="Zoom in" title="Zoom in">+</button>
            <button type="button" className="graph-camera-button" onClick={() => zoomCamera("out")} aria-label="Zoom out" title="Zoom out">−</button>
            <button type="button" className="graph-camera-button graph-camera-reset" onClick={resetCamera} aria-label="Reset camera" title="Reset camera">Reset</button>
            <button type="button" className="graph-camera-button graph-camera-fit" onClick={fitCameraToGraph} aria-label="Fit graph to view" title="Fit graph to view">Fit</button>
            {cameraError && <span className="graph-camera-status" role="status" title={cameraError}>Camera not saved · <button type="button" onClick={() => workspaceId && void saveWorkspaceCamera(workspaceId, cameraRef.current)}>Retry</button></span>}
          </div>
        </div>
      </>}
    </section>
    {settingsOpen && <div className="graph-settings-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false); }}>
      <section className="graph-settings-overlay" role="dialog" aria-modal="true" aria-labelledby="graph-settings-title">
        <header className="graph-settings-header">
          <div><p className="eyebrow">MAP TỪ VỰNG / SETTINGS</p><h2 id="graph-settings-title">Graph settings & management</h2><p>Manage display filters and canonical relationships for the active Workspace.</p></div>
          <div className="graph-settings-header-actions">
            <button type="button" className="quiet-button" onClick={() => void refresh()} disabled={loading || saving}>↻ Refresh graph</button>
            <button ref={settingsCloseRef} type="button" className="primary-button" onClick={() => setSettingsOpen(false)}>Quit settings ✕</button>
          </div>
        </header>
        {notice && <p className="notice-banner" role="status">{notice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      <div className="graph-settings-controls">
        <section className="graph-settings-section graph-background-settings" aria-labelledby="graph-background-title">
          <div><p className="eyebrow">CANVAS APPEARANCE</p><h3 id="graph-background-title">Graph Background</h3><p className="helper-text">Choose a background for every Workspace or override only the selected Workspace.</p></div>
          <label className="field graph-background-scope"><span>Apply to</span><select value={backgroundScope} onChange={event => setBackgroundScope(event.target.value as "ALL" | "WORKSPACE")}><option value="ALL">All Workspaces</option><option value="WORKSPACE" disabled={!workspaceId}>Selected Workspace</option></select></label>
          <div className="graph-background-subsection">
            <h4>Background Library</h4>
            {backgroundLoading ? <p className="helper-text" role="status">Loading available backgrounds…</p> : <>
              <div className="graph-background-gallery" aria-label="System background library">
                {systemBackgroundAssets.map(asset => <GraphBackgroundOption key={asset.id} asset={asset} apiRequest={apiRequest} selected={selectedScopeBackgroundPreference?.mediaAsset.id === asset.id} onSelect={() => void applyGraphBackground(asset.id)} />)}
                {systemBackgroundAssets.length === 0 && <p className="helper-text">No system backgrounds are published yet.</p>}
              </div>
              <h4>Your saved backgrounds</h4>
              <div className="graph-background-gallery" aria-label="Your uploaded backgrounds">
                {graphMediaAssets.map(asset => <GraphBackgroundOption key={asset.id} asset={asset} apiRequest={apiRequest} selected={selectedScopeBackgroundPreference?.mediaAsset.id === asset.id} onSelect={() => void applyGraphBackground(asset.id)} />)}
                {graphMediaAssets.length === 0 && <p className="helper-text">You have not uploaded a background yet.</p>}
              </div>
            </>}
            {backgroundLoadError && <p className="form-error" role="alert">{backgroundLoadError}</p>}
          </div>
          <div className="graph-background-subsection graph-custom-background">
            <h4>Custom Background</h4>
            <p className="helper-text">Upload your own JPEG, PNG or WebP image (maximum 4 MB).</p>
            <div className="graph-background-upload">
              <label className="field"><span>Choose custom background</span><input aria-label="Choose custom background image" type="file" accept="image/jpeg,image/png,image/webp" disabled={backgroundBusy || (backgroundScope === "WORKSPACE" && !workspaceId)} onChange={event => { const file = event.target.files?.[0] ?? null; event.currentTarget.value = ""; if (file) void uploadGraphBackground(file); }} /></label>
              <button type="button" className="quiet-button" onClick={() => void resetGraphBackground()} disabled={backgroundBusy || (backgroundScope === "WORKSPACE" && !workspaceId)}>Reset this scope</button>
            </div>
            {backgroundBusy && <p className="helper-text" role="status">Uploading and applying background…</p>}
          </div>
          <p className="helper-text">{backgroundScope === "WORKSPACE" ? "This Workspace's image overrides the shared Graph background. Resetting it restores the shared image." : "This image is the shared Graph background for all Workspaces that do not have their own override."}</p>
        </section>
        <div className="graph-settings-section">
          <div><p className="eyebrow">GRAPH DISPLAY</p><h3>Filters & visibility</h3></div>
          <div className="graph-toggles">
            <label><input type="checkbox" checked={showAntonyms} onChange={e => setShowAntonyms(e.target.checked)} /> Antonym Filter</label>
            <label><input type="checkbox" checked={showWordforms} onChange={e => setShowWordforms(e.target.checked)} /> Wordform Bonds</label>
            <label><input type="checkbox" checked={animationEnabled} onChange={e => {
              setAnimationEnabled(e.target.checked);
              try { window.localStorage.setItem("lexigraph.graph.animation", e.target.checked ? "on" : "off"); } catch { /* Keeps the choice for this visit only. */ }
            }} /> Animation</label>
          </div>
        </div>
      <div className="graph-band-filters">
        <label className="field"><span>CEFR Filter</span><select value={bandFilterMode} onChange={e => setBandFilterMode(e.target.value as "OFF" | "STANDARD" | "CUSTOM")}><option value="OFF">Off — show all bands</option><option value="STANDARD">Standard — selected bands</option><option value="CUSTOM">Custom — one-hop expansion</option></select></label>
        {bandFilterMode === "STANDARD" && <div className="graph-band-options"><span>Show bands:</span>{CEFR_BANDS.map(band => <label key={band}><input type="checkbox" checked={selectedBands.includes(band)} onChange={e => setSelectedBands(current => e.target.checked ? [...current, band] : current.filter(value => value !== band))} /> {band}</label>)}</div>}
        {bandFilterMode === "CUSTOM" && <>
          <label className="field"><span>Primary band</span><select value={primaryBand} onChange={e => setPrimaryBand(e.target.value as CEFRBand)}>{CEFR_BANDS.map(band => <option key={band} value={band}>{band}</option>)}</select></label>
          <div className="graph-band-options"><span>Allow direct neighbors from:</span>{CEFR_BANDS.filter(band => band !== primaryBand).map(band => <label key={band}><input type="checkbox" checked={customAllowedBands.includes(band)} onChange={e => setCustomAllowedBands(current => e.target.checked ? [...current, band] : current.filter(value => value !== band))} /> {band}</label>)}</div>
          <p className="helper-text graph-band-help">Shows every {primaryBand} word plus directly connected words from the allowed bands. Expansion stops after one Bond; it does not continue through neighboring words.</p>
        </>}
      </div>

      </div>
    <section className="bond-management" aria-labelledby="bond-management-title">
      <div className="bond-management-heading">
        <div><p className="eyebrow">STRUCTURED RELATIONSHIP RECORDS</p><h2 id="bond-management-title">Bond Management</h2><p>Manage saved relationships separately from graph exploration.</p></div>
      </div>
      <div className="bond-tabs" role="tablist" aria-label="Bond management categories">
        <button ref={bondTabRefs.meaning} type="button" role="tab" id="bond-tab-meaning" aria-controls="bond-panel-meaning" aria-selected={activeBondTab === "meaning"} tabIndex={activeBondTab === "meaning" ? 0 : -1} className={activeBondTab === "meaning" ? "bond-tab active" : "bond-tab"} onClick={() => setActiveBondTab("meaning")} onKeyDown={event => handleBondTabKeyDown(event, "meaning")}>Meaning Bonds <span>{meaningBonds.length}</span></button>
        <button ref={bondTabRefs.wordform} type="button" role="tab" id="bond-tab-wordform" aria-controls="bond-panel-wordform" aria-selected={activeBondTab === "wordform"} tabIndex={activeBondTab === "wordform" ? 0 : -1} className={activeBondTab === "wordform" ? "bond-tab active" : "bond-tab"} onClick={() => setActiveBondTab("wordform")} onKeyDown={event => handleBondTabKeyDown(event, "wordform")}>Wordform Bonds <span>{wordformBonds.length}</span></button>
        <button ref={bondTabRefs.directional} type="button" role="tab" id="bond-tab-directional" aria-controls="bond-panel-directional" aria-selected={activeBondTab === "directional"} tabIndex={activeBondTab === "directional" ? 0 : -1} className={activeBondTab === "directional" ? "bond-tab active" : "bond-tab"} onClick={() => setActiveBondTab("directional")} onKeyDown={event => handleBondTabKeyDown(event, "directional")}>Directional Attributes <span>{meaningBonds.filter(bond => (bond.directionalAttributes?.length ?? 0) > 0).length}</span></button>
      </div>
      {activeBondTab === "meaning" && <section id="bond-panel-meaning" role="tabpanel" aria-labelledby="bond-tab-meaning" className="content-card bond-tab-panel">
        <div className="card-title-row"><div><p className="eyebrow">SEMANTIC RELATIONSHIPS</p><h2>Meaning Bonds</h2><p className="helper-text">Create and maintain Similarity and Antonym records. Antonym subtype is retained from validated analysis.</p></div></div>
        <form className="stack-form bond-create-form" onSubmit={createMeaningBond}>
          <label className="field"><span>First meaning</span><select value={meaningA} onChange={e => setMeaningA(e.target.value)} required><option value="">Select a meaning</option>{allNodeList.map(n => <option key={n.sense.id} value={n.sense.id}>{n.profile.headword} — {n.sense.vietnameseMeaning}</option>)}</select></label>
          <label className="field"><span>Second meaning</span><select value={meaningB} onChange={e => setMeaningB(e.target.value)} required><option value="">Select a meaning</option>{allNodeList.map(n => <option key={n.sense.id} value={n.sense.id}>{n.profile.headword} — {n.sense.vietnameseMeaning}</option>)}</select></label>
          <label className="field"><span>Similarity Strength: {strength}</span><input type="range" min="0" max="100" value={strength} onChange={e => setStrength(Number(e.target.value))} /></label>
          <p className="helper-text">This form creates Similarity Bonds. Antonym subtype and Antonym Strength remain backend-validated.</p>
          <button className="primary-button" type="submit" disabled={saving || allNodeList.length < 2}>Create Similarity Bond</button>
        </form>
        <label className="field bond-filter"><span>Filter Meaning Bonds</span><input value={meaningBondSearch} onChange={e => setMeaningBondSearch(e.target.value)} placeholder="Search headwords or meanings" /></label>
        <div className="graph-record-list">
          {meaningBonds.filter(bond => [bond.senseNodeA.wordProfile.headword,bond.senseNodeB.wordProfile.headword,bond.senseNodeA.vietnameseMeaning,bond.senseNodeB.vietnameseMeaning].some(value => value.toLowerCase().includes(meaningBondSearch.trim().toLowerCase()))).map(bond => <MeaningRecord key={bond.id} bond={bond} disabled={saving} onSave={updateMeaningBond} onDelete={deleteMeaningBond} />)}
          {meaningBonds.length === 0 && <p className="helper-text">No Meaning Bonds yet.</p>}
          {meaningBonds.length > 0 && !meaningBonds.some(bond => [bond.senseNodeA.wordProfile.headword,bond.senseNodeB.wordProfile.headword,bond.senseNodeA.vietnameseMeaning,bond.senseNodeB.vietnameseMeaning].some(value => value.toLowerCase().includes(meaningBondSearch.trim().toLowerCase()))) && <p className="helper-text">No Meaning Bonds match this filter.</p>}
        </div>
      </section>}
      {activeBondTab === "wordform" && <section id="bond-panel-wordform" role="tabpanel" aria-labelledby="bond-tab-wordform" className="content-card bond-tab-panel">
        <div className="card-title-row"><div><p className="eyebrow">WORD-FORM RELATIONSHIPS</p><h2>Wordform Bonds</h2><p className="helper-text">Manage eligible WORD-to-WORD relationships, their level, and supporting evidence.</p></div></div>
        <form className="stack-form bond-create-form" onSubmit={createWordformBond}>
          <label className="field"><span>First WORD profile</span><select value={wordformA} onChange={e => setWordformA(e.target.value)} required><option value="">Select a word</option>{profiles.filter(p => p.lexicalType === "WORD").map(p => <option key={p.id} value={p.id}>{p.headword}</option>)}</select></label>
          <label className="field"><span>Second WORD profile</span><select value={wordformB} onChange={e => setWordformB(e.target.value)} required><option value="">Select a word</option>{profiles.filter(p => p.lexicalType === "WORD").map(p => <option key={p.id} value={p.id}>{p.headword}</option>)}</select></label>
          <label className="field"><span>Wordform level</span><select value={wordformLevel} onChange={e => setWordformLevel(Number(e.target.value))}><option value={1}>Level 1</option><option value={2}>Level 2</option><option value={3}>Level 3</option><option value={4}>Level 4</option></select></label>
          <label className="field"><span>Evidence</span><input value={wordformEvidence} onChange={e => setWordformEvidence(e.target.value)} required maxLength={10000} placeholder="Explain the morphological relationship" /></label>
          <button className="primary-button" type="submit" disabled={saving || profiles.filter(p => p.lexicalType === "WORD").length < 2}>Create Wordform Bond</button>
        </form>
        <label className="field bond-filter"><span>Filter Wordform Bonds</span><input value={wordformBondSearch} onChange={e => setWordformBondSearch(e.target.value)} placeholder="Search connected words or evidence" /></label>
        <div className="graph-record-list">
          {wordformBonds.filter(bond => [bond.wordProfileA.headword,bond.wordProfileB.headword,bond.evidence].some(value => value.toLowerCase().includes(wordformBondSearch.trim().toLowerCase()))).map(bond => <WordformRecord key={bond.id} bond={bond} disabled={saving} onSave={updateWordformBond} onDelete={deleteWordformBond} />)}
          {wordformBonds.length === 0 && <p className="helper-text">No Wordform Bonds yet.</p>}
          {wordformBonds.length > 0 && !wordformBonds.some(bond => [bond.wordProfileA.headword,bond.wordProfileB.headword,bond.evidence].some(value => value.toLowerCase().includes(wordformBondSearch.trim().toLowerCase()))) && <p className="helper-text">No Wordform Bonds match this filter.</p>}
        </div>
      </section>}
      {activeBondTab === "directional" && <section id="bond-panel-directional" role="tabpanel" aria-labelledby="bond-tab-directional" className="content-card bond-tab-panel">
        <div className="card-title-row"><div><p className="eyebrow">COMPARATIVE MEANING</p><h2>Directional Attributes</h2><p className="helper-text">Inspect and edit INTENSITY, FORMALITY, and SPECIFICITY on existing Meaning Bonds. Reversing endpoints also reverses less-than/greater-than relations.</p></div></div>
        <label className="field bond-filter"><span>Filter by connected headwords</span><input value={directionalSearch} onChange={e => setDirectionalSearch(e.target.value)} placeholder="Search headwords" /></label>
        <div className="graph-record-list">
          {meaningBonds.filter(bond => [bond.senseNodeA.wordProfile.headword,bond.senseNodeB.wordProfile.headword].some(value => value.toLowerCase().includes(directionalSearch.trim().toLowerCase()))).map(bond => <DirectionalAttributesRecord key={bond.id} bond={bond} disabled={saving} onSave={updateDirectionalAttributes} onReverse={reverseMeaningBond} />)}
          {meaningBonds.length === 0 && <p className="helper-text">No Meaning Bonds are available for Directional Attributes.</p>}
          {meaningBonds.length > 0 && !meaningBonds.some(bond => [bond.senseNodeA.wordProfile.headword,bond.senseNodeB.wordProfile.headword].some(value => value.toLowerCase().includes(directionalSearch.trim().toLowerCase()))) && <p className="helper-text">No relationships match this filter.</p>}
        </div>
      </section>}
    </section>
    <section className="content-card graph-clusters">
      <div className="card-title-row"><div><p className="eyebrow">CONCEPTUAL GROUPS</p><h2>Clusters</h2></div><span className="role-tag">{workspaceId ? "Filtered Workspace view" : "Canonical Cluster management"}</span></div>
      {workspaceId && <p className="helper-text">Only meanings included in this Workspace are listed below. Cluster membership is canonical: creating or editing a Cluster changes the shared Cluster and may affect its appearance in other Workspaces.</p>}
      <p className="helper-text">Creating a new Cluster from graph selections is temporarily unavailable while this panel is being redesigned. Existing Cluster management remains available below.</p>
      {clusters.length === 0 ? <p className="helper-text">No {workspaceId ? "Clusters with visible members in this Workspace" : "Clusters"} yet.</p> : <div className="cluster-list">{clusters.map(cluster => <button key={cluster.id} className={cluster.id === selectedClusterId ? "cluster-list-item active" : "cluster-list-item"} onClick={() => void openCluster(cluster.id)}><strong>{cluster.name}</strong><small>{cluster._count?.memberships ?? 0} {workspaceId ? "visible meanings" : "meanings"} · {cluster._count?.children ?? 0} {workspaceId ? "visible subclusters" : "subclusters"}</small></button>)}</div>}
      {selectedCluster && <div className="cluster-detail">
        <div className="card-title-row"><div><p className="eyebrow">SELECTED CLUSTER</p><h3>{selectedCluster.name}</h3></div><button className="text-button danger-text" onClick={() => void deleteCluster(selectedCluster.id)} disabled={saving}>Delete Cluster</button></div>
        {selectedCluster.description && <p className="helper-text">{selectedCluster.description}</p>}
        {workspaceId && <p className="helper-text">The member list below is filtered to this Workspace. Adding or removing a member changes the canonical Cluster membership for all Workspaces.</p>}
        <div className="cluster-members">
          {selectedCluster.memberships.map(m => <div className="graph-record" key={m.id}><div><strong>{m.senseNode.wordProfile.headword}</strong><small>{m.senseNode.vietnameseMeaning}</small></div><button className="text-button danger-text" onClick={() => void removeFromCluster(m.id, selectedCluster.id)} disabled={saving}>Remove</button></div>)}
        </div>
        <label className="field cluster-add-member"><span>Add an existing meaning</span><select defaultValue="" onChange={e => { if (e.target.value) void addToCluster(selectedCluster.id, e.target.value); }}><option value="">Choose a meaning</option>{allNodeList.filter(n => !selectedCluster.memberships.some(m => m.senseNodeId === n.sense.id)).map(n => <option key={n.sense.id} value={n.sense.id}>{n.profile.headword} — {n.sense.vietnameseMeaning}</option>)}</select></label>
      </div>}
    </section>
    </section></div>}
  </div>;
}

function GraphBackgroundOption({
  asset, apiRequest, selected, onSelect,
}: {
  asset: GraphMediaAsset;
  apiRequest: ApiRequest;
  selected: boolean;
  onSelect: () => void;
}) {
  const [element, setElement] = useState<HTMLButtonElement | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!element) return;
    let active = true;
    const load = () => {
      void getMediaObjectUrl(apiRequest, asset)
        .then(next => { if (active) setUrl(next); })
        .catch(() => { if (active) setUrl(""); });
    };
    if (typeof IntersectionObserver === "undefined") {
      load();
      return () => { active = false; };
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "120px" });
    observer.observe(element);
    return () => { active = false; observer.disconnect(); };
  }, [apiRequest, asset.id, asset.version, element]);
  return <button ref={setElement} type="button"
    className={selected ? "graph-background-choice selected" : "graph-background-choice"}
    onClick={onSelect} aria-pressed={selected}>
    {url ? <img src={url} alt="" loading="lazy" /> : <span className="graph-background-choice-placeholder">Preview</span>}
    <span className="graph-background-choice-caption">
      <strong>{asset.source === "SYSTEM" ? "Library" : "Your upload"}</strong>
      <small>{asset.width && asset.height ? `${asset.width} × ${asset.height}` : "Image"}{asset.byteSize ? ` · ${(asset.byteSize / 1024 / 1024).toFixed(1)} MB` : ""}</small>
    </span>
  </button>;
}

function MeaningRecord({ bond, disabled, onSave, onDelete }: {
  bond: MeaningBondRecord; disabled: boolean;
  onSave: (bond: MeaningBondRecord, value: number) => void;
  onDelete: (id: string) => void;
}) {
  const [strength, setStrength] = useState(bond.strength);
  useEffect(() => { setStrength(bond.strength); }, [bond.id, bond.strength]);
  return <div className="graph-record graph-record-edit">
    <div className="graph-record-main"><strong>{bond.senseNodeA.wordProfile.headword} ↔ {bond.senseNodeB.wordProfile.headword}</strong>
      {bond.type === "SIMILARITY"
        ? <label className="graph-inline-range"><span>Similarity Strength: {strength}</span><input type="range" min="0" max="100" value={strength} onChange={e => setStrength(Number(e.target.value))} /></label>
        : <small>Antonym · internal AI classification: {bond.antonymMode ? ANTONYM_CLASSIFICATION_LABEL[bond.antonymMode] : "Unavailable"} · Strength 0</small>}
    </div>
    <div className="graph-record-actions">{bond.type === "SIMILARITY" && <button className="text-button" onClick={() => onSave(bond, strength)} disabled={disabled}>Save Strength</button>}<button className="text-button danger-text" onClick={() => onDelete(bond.id)} disabled={disabled}>Delete</button></div>
  </div>;
}
function DirectionalAttributesRecord({ bond, disabled, onSave, onReverse }: {
  bond: MeaningBondRecord; disabled: boolean;
  onSave: (bond: MeaningBondRecord, attributes: DirectionalAttribute[]) => void;
  onReverse: (bond: MeaningBondRecord, attributes: DirectionalAttribute[]) => void;
}) {
  const [attributes, setAttributes] = useState<DirectionalAttribute[]>(bond.directionalAttributes ?? []);
  useEffect(() => { setAttributes(bond.directionalAttributes ?? []); }, [bond.id, JSON.stringify(bond.directionalAttributes ?? [])]);
  function setDimension(dimension: DirectionalDimension, relation: DirectionalRelation | "") {
    setAttributes(current => relation
      ? [...current.filter(item => item.dimension !== dimension), { dimension, relation }]
      : current.filter(item => item.dimension !== dimension));
  }
  return <div className="graph-record graph-record-edit directional-record">
    <div className="graph-record-main">
      <strong>{bond.senseNodeA.wordProfile.headword} ↔ {bond.senseNodeB.wordProfile.headword}</strong>
      <small>{bond.type === "ANTONYM" ? `Antonym · ${bond.antonymMode ? ANTONYM_CLASSIFICATION_LABEL[bond.antonymMode] : "classification unavailable"}` : "Similarity Bond"}</small>
      <div className="directional-attribute-editor"><strong>Directional Attributes</strong>
        {DIRECTIONAL_DIMENSIONS.map(dimension => <label key={dimension} className="field"><span>{dimension}</span>
          <select value={attributes.find(item => item.dimension === dimension)?.relation ?? ""} onChange={e => setDimension(dimension, e.target.value as DirectionalRelation | "")}>
            <option value="">Not specified</option>{DIRECTIONAL_RELATIONS.map(relation => <option key={relation} value={relation}>{RELATION_LABEL[relation]}</option>)}
          </select>
        </label>)}
        <div className="graph-record-actions">
          <button type="button" className="text-button" onClick={() => onSave(bond, attributes)} disabled={disabled}>Save attributes</button>
          <button type="button" className="text-button" onClick={() => { setAttributes([]); onSave(bond, []); }} disabled={disabled || attributes.length === 0}>Clear attributes</button>
          <button type="button" className="text-button" onClick={() => onReverse(bond, attributes)} disabled={disabled}>Reverse A/B</button>
        </div>
      </div>
    </div>
  </div>;
}
function WordformRecord({ bond, disabled, onSave, onDelete }: {
  bond: WordformBondRecord; disabled: boolean;
  onSave: (bond: WordformBondRecord, level: number, evidence: string) => void;
  onDelete: (id: string) => void;
}) {
  const [level, setLevel] = useState(bond.level);
  const [evidence, setEvidence] = useState(bond.evidence);
  return <div className="graph-record graph-record-edit">
    <div className="graph-record-main"><strong>{bond.wordProfileA.headword} ↔ {bond.wordProfileB.headword}</strong>
      <div className="graph-record-fields"><label><span>Level</span><select value={level} onChange={e => setLevel(Number(e.target.value))}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></label><label><span>Evidence</span><input value={evidence} onChange={e => setEvidence(e.target.value)} /></label></div>
    </div>
    <div className="graph-record-actions"><button className="text-button" onClick={() => onSave(bond, level, evidence)} disabled={disabled || !evidence.trim()}>Save</button><button className="text-button danger-text" onClick={() => onDelete(bond.id)} disabled={disabled}>Delete</button></div>
  </div>;
}
