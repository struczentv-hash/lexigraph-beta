# Lexigraph 2.0.2 — Spatial Workspace Architecture Proposal

**Status:** Phases B–F and Graph hotfixes #147–#155 merged; PR #156 open with exact-head CI passed  
**Version:** 2.0.2  
**Date:** 26 December 2026  
**Documented by:** The Grand Prophet  
**Scope:** Approved implementation baseline for PR #144 Phase B + C. This approval does not authorize production migration, deployment, or merge.

## 1. Architectural objective

Introduce a Workspace-scoped spatial presentation layer over the existing canonical vocabulary graph. Users can move Meaning Nodes and Clusters freely, while a hybrid relationship/physics engine adjusts nearby movable elements and preserves user-defined anchors.

The architecture must separate four concerns:

1. **Canonical graph data:** WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, and ClusterMemberships.
2. **Workspace graph projection:** the existing Workspace-filtered view of canonical graph records.
3. **Spatial layout metadata:** positions, anchor state, and potentially viewport state, scoped to a Workspace.
4. **Runtime simulation state:** transient forces, velocities, collision calculations, animation frames, and settling state.

Only the third and fourth concerns are owned by the Spatial Workspace feature. Spatial operations must not mutate the first concern.

## 2. Existing platform and integration boundary

Preserve the current approved platform:

- Frontend: React + TypeScript + Vite.
- Backend: NestJS modular monolith.
- Persistence: PostgreSQL on Neon, managed through Prisma Migrate.
- Production frontend: Cloudflare Workers Static Assets.
- Renderer decision for PR #144: extend the existing React/TypeScript inline SVG implementation in `src/GraphWorkspace.tsx`. The root package declares Cytoscape, but the current graph does not use it; do not switch to Cytoscape or add dependencies in this PR.

Do not introduce microservices, paid infrastructure, a payment-required dependency, Cloudflare Pages, R2, or a paid AI fallback.

## 3. Logical architecture

### 3.1 Spatial Canvas

Responsibilities:
- Own the visible two-dimensional viewport.
- Convert pointer/touch positions from screen space into world coordinates.
- Handle pan, zoom, hit testing, selection, and drag gestures.
- Render the Workspace-filtered Nodes, Bonds, and Cluster representations.
- Read positions from the layout state and submit user intent to the interaction/controller layer.

The Canvas must not write canonical graph relationships.

### 3.2 Node Engine

Responsibilities:
- Map each visible Meaning Node to its canonical SenseNode identity.
- Maintain transient position, velocity, bounds, and anchor state for the active simulation.
- Apply user drag intent.
- Mark a manually dropped Node as a fixed anchor.
- Supply geometry and movement constraints to the physics layer.

A Node's spatial identity is its existing SenseNode ID within the active Workspace projection. Do not create a duplicate lexical record or a second semantic identity.

### 3.3 Cluster Engine

Responsibilities:
- Represent existing canonical Clusters in the spatial view.
- Resolve the currently visible members from the active Workspace projection.
- Support hybrid group dragging: preserve the user's group movement intent while allowing controlled internal adjustment to avoid collisions and maintain usable spacing.
- Keep nested Cluster and overlapping-membership handling explicit; do not infer that a SenseNode can belong to only one Cluster.
- Treat the Cluster's visual position/bounds as presentation state, not a replacement for canonical membership.

Cluster movement must never call canonical membership mutation endpoints merely because the user dragged a Cluster.

### 3.4 Relationship Engine

Responsibilities:
- Read existing visible MeaningBonds and WordformBonds from the Workspace graph projection.
- Produce relationship-aware layout signals for the Physics Engine.
- Respect the existing direction/type semantics; do not create or reinterpret Bonds.
- Ignore relationships whose endpoints are not both visible in the active Workspace projection.

The owner-approved hybrid model requires relationship-aware attraction combined with physical constraints. Exact force weights and Bond-type weighting remain open design decisions.

### 3.5 Physics Engine

Responsibilities:
- Calculate movement for unanchored objects.
- Combine relationship attraction with collision avoidance and other approved physical constraints.
- Keep unrelated Nodes stationary unless collision risk requires movement.
- Preserve fixed anchors after drag completion.
- Support controlled Cluster internal adjustment.
- Expose a stable/settled condition so the engine can sleep.

The Physics Engine operates only on a transient spatial state. It must not call canonical vocabulary or relationship mutation APIs.

### 3.6 Animation Engine

Responsibilities:
- Interpolate the transient simulation state into smooth visual movement.
- Apply damping and a restrained bounce/settling feel.
- Run only during active dragging and settling.
- Stop scheduling simulation work when stable; resume when a relevant interaction or graph change occurs.
- Use the explicit Graph Animation preference (on by default, remembered per browser); this Graph-specific setting overrides the OS reduced-motion preference.

The animation layer must not become the persistence authority and should not trigger a database write for every rendered frame.

### 3.7 Layout Persistence

Responsibilities:
- Load and save durable layout metadata for the active Workspace.
- Persist world coordinates and manual-anchor state.
- Coalesce periodic saves while the simulation is active.
- Save the final settled state.
- Reject stale/out-of-order updates.
- Clean up layout metadata when its Workspace or referenced canonical object is deleted.

Layout Persistence must validate authenticated User ownership and Workspace ownership on every operation.

## 4. Data ownership and isolation invariants

- Every layout belongs to exactly one Workspace and its owner.
- The same canonical SenseNode may have different coordinates in different Workspaces.
- A Cluster may have different spatial placement in different Workspaces.
- Switching Workspace loads a different layout namespace; it must not carry the previous Workspace's positions into the new one.
- Workspace filtering remains authoritative for which Nodes, Bonds, and Cluster members are visible.
- A Workspace layout is not a clone of WordProfiles, SenseNodes, Bonds, Clusters, or memberships.
- Deleting a Workspace removes only its layout metadata and Workspace-scoped records according to the existing Workspace lifecycle.
- Deleting a canonical SenseNode or Cluster cleans up only layout metadata that references that entity.
- Deleting a User cleans up that User's layout metadata through the account lifecycle.

## 5. Coordinate-space model

### Proposed model

Use persistent **world coordinates**, independent of viewport dimensions.

- Each spatial object has a world-space position, typically a two-dimensional (x, y) pair.
- The viewport has a transform that maps world coordinates to screen coordinates.
- Pan and zoom change the viewport transform, not the stored object positions.
- Dragging converts the pointer location from screen space into world space before updating the object's transient position.
- Resizing the browser or changing device orientation must not rewrite world coordinates.

This avoids layouts shifting merely because a user opens the same Workspace on a different screen size.

### Owner decision for PR #144

Camera Pan/Zoom is interactive but ephemeral client-side state. Do not persist viewport transform in the database in this PR. World coordinates remain independent of viewport size and camera transform.

## 6. Owner-approved movement and physics behavior

### 6.1 Hybrid automatic repositioning

The engine combines:
- Relationship-aware attraction for visible, semantically connected objects.
- Physical collision constraints to prevent unacceptable overlap.
- Controlled repulsion/spacing where needed to keep the canvas readable.
- Anchor constraints that preserve manual placements.

Exact force functions, weighting, damping, thresholds, and simulation constants must be chosen through an implementation proposal and tested against representative graphs. This document does not silently prescribe numerical constants.

### 6.2 Hybrid Cluster dragging

When a user drags a Cluster:
- The Cluster's visual group movement intent is preserved.
- Visible members initially follow the group movement as a coherent unit.
- The physics layer may make controlled internal adjustments to resolve collisions and maintain spacing.
- Existing Cluster hierarchy and membership remain unchanged.
- Any member that is already a fixed manual anchor must not be moved automatically; the exact visual feedback for a group drag constrained by fixed anchors requires a focused interaction design.

The handling of nested Clusters and members appearing in multiple Clusters requires explicit testing and final design before implementation.

### 6.3 Unrelated Nodes and collision handling

- Unrelated Nodes do not participate in relationship attraction.
- They remain stationary during ordinary movement.
- They may move only when necessary to resolve collision risk.
- Prefer moving unanchored objects over fixed anchors.
- If fixed anchors overlap, do not silently violate either anchor. Resolve surrounding movable objects where possible and otherwise preserve the overlap with a non-destructive warning/visual state.

### 6.4 Manual anchors

After a user completes a drag, the dragged Meaning Node or Cluster becomes a fixed anchor.

- Physics must not subsequently reposition that object automatically.
- Anchor state must persist across reload and Workspace switching.
- A future explicit user action may be designed to release/reset an anchor, but that interaction is not yet specified or approved.
- Group dragging must respect pre-existing anchors among the Cluster's members.

### 6.5 Physics lifecycle

- Physics becomes active during a drag and while the graph is settling.
- It may continue briefly after pointer release to resolve movement and collisions.
- Once the layout is stable, the simulation sleeps.
- No continuous idle animation or unnecessary frame loop should remain active.
- New Nodes, changed graph projections, or user interactions may wake the engine when necessary.

## 7. Persistence model — owner-approved Option A for PR #144

A normalized relational representation is recommended for strong ownership and cleanup guarantees, but the exact schema is intentionally left undecided pending owner review.

### Option A — Separate typed position tables (recommended for evaluation)

- WorkspaceNodePosition: Workspace/User/SenseNode identity, world coordinates, manual-anchor state, timestamps/revision.
- WorkspaceClusterPosition: Workspace/User/Cluster identity, world coordinates, manual-anchor state, timestamps/revision.
- Composite ownership constraints can prove the Workspace belongs to the same User as the referenced canonical entity.
- Foreign keys can provide explicit cleanup behavior.

Advantages: stronger referential integrity, typed constraints, clear indexes, and simpler cleanup.

Trade-offs: more tables and migration work; Cluster ownership and Workspace visibility constraints require careful composite-key design.

### Option B — One polymorphic layout-item table

- One WorkspaceLayoutItem table with an item type, canonical entity ID, coordinates, and anchor state.

Advantages: one common read/write path and a compact model.

Trade-offs: ordinary foreign keys cannot validate a polymorphic entity ID against both SenseNode and Cluster tables without additional constraints/triggers; deletion and ownership checks are more complex.

### Option C — Workspace-scoped JSON document

- Store a versioned layout document on a Workspace or related layout record.

Advantages: simple whole-layout load/save and easy document versioning.

Trade-offs: weaker per-item foreign keys, larger write units, more difficult concurrent partial updates, and more complicated cleanup when individual canonical entities are deleted.

**Owner decision (26 December 2026):** Option A is approved for PR #144. Implement two typed tables: `WorkspaceNodePosition` and `WorkspaceClusterPosition`. Each row belongs to one Workspace and its owner and stores world-space x/y coordinates, fixed-anchor state, and a monotonic revision/timestamp. Enforce owner/entity consistency through composite foreign keys where supported by the existing schema. A migration may be committed in the PR; production application remains separately gated.

## 8. Save lifecycle and concurrency

The approved persistence behavior is periodic saves during simulation plus a final save.

Proposed lifecycle:
1. Load the active Workspace layout and merge it with the current Workspace graph projection.
2. Compute deterministic initial positions only for visible objects without saved positions.
3. Keep user interactions and simulation updates in transient client state.
4. During active simulation, coalesce changed positions and send debounced periodic batches.
5. On drag completion and after settling, issue a final save for the latest revision.
6. Before an explicit Workspace switch or navigation transition, attempt to flush pending changes.
7. Do not rely solely on unload/page-close handlers; periodic saves reduce the amount of unsaved state.
8. Retry transient failures safely without allowing an older save to overwrite a newer revision.

A revision number, sequence token, or equivalent optimistic concurrency mechanism should guard against out-of-order saves and multiple tabs. Exact conflict policy is an open decision.

## 9. Initial placement and graph changes

- Existing saved positions always take precedence over automatic initial placement.
- A newly visible Meaning Node or Cluster receives a deterministic initial position.
- Prefer placing new objects near relevant visible neighbors while avoiding existing objects and respecting manual anchors.
- A new object must not trigger a full graph rearrangement.
- Removing a Node from a Workspace projection must not delete its canonical record.
- If an entity is deleted canonically, its layout record must be cleaned up safely.
- The exact placement algorithm for nodes with no visible relationships remains an implementation design choice.

## 10. API and authorization boundary

Approved API responsibilities for PR #144 (exact route names may follow existing project conventions):
- Read layout for the active Workspace.
- Upsert a batch of Node/Cluster positions and anchor states.
- Flush/save a final layout revision.
- Optionally read/write viewport transform if separately approved.

Every operation must:
- Derive User identity from the authenticated session, never trust a client-supplied owner ID.
- Verify the Workspace belongs to that User.
- Validate every referenced SenseNode/Cluster belongs to the same User and is valid for the intended Workspace projection.
- Reject foreign Workspace/entity references.
- Bound payload size and reject invalid/non-finite coordinates.
- Use transactional writes for batch consistency where appropriate.
- Never accept Bond, membership, WordProfile, or SenseNode mutations through layout endpoints.

The API contract must provide a Workspace-scoped layout read and batch upsert. Authenticated User identity is derived from the access token; client-supplied owner IDs are never trusted. Every submitted Node/Cluster ID must belong to that User and be valid for the active Workspace projection. Batch writes are transactional and guarded by monotonic per-item revisions so stale updates cannot overwrite newer state. No endpoint may mutate canonical graph records or relationships.

## 11. Performance and accessibility

- Keep physics computation separate from React rendering where practical.
- Avoid React state updates for every internal physics calculation if they cause unnecessary component rerenders.
- Batch/coalesce persistence; do not save every animation frame.
- Sleep the simulation when stable.
- Profile with representative graph sizes before setting performance thresholds.
- Test touch/pointer behavior, keyboard alternatives for moving/focusing objects, visible focus, zoom controls, and the Graph Animation toggle in both states.
- When Graph Animation is disabled, preserve spatial correctness while calculating final positions without animated settling. The Graph toggle, not the OS reduced-motion preference, controls this behavior.

Exact graph-size targets, frame budgets, and save intervals require measurement and owner review.

## 12. Testing strategy

### Unit tests
- Screen/world coordinate transforms.
- Deterministic initial placement.
- Relationship attraction inputs.
- Collision and anchor constraints.
- Cluster group translation and internal adjustment.
- Simulation sleeping and wake-up.
- Save coalescing, revision ordering, and retry idempotency.

### Integration tests
- Load and save positions for one Workspace.
- Same SenseNode has independent positions in two Workspaces.
- Workspace switching cannot leak prior layout state.
- Cluster movement does not mutate canonical membership.
- Cross-user and cross-Workspace access is rejected.
- Entity/Workspace deletion cleans up only its layout metadata.
- Failed or stale saves cannot replace newer persisted state.

### Semantic non-mutation tests
Take canonical snapshots before and after layout-only operations and prove no changes to:
- WordProfiles and SenseNodes.
- MeaningBonds and WordformBonds.
- Clusters and ClusterMemberships.

## 13. Decisions deferred to later phases

1. Anchor release/reset interaction.
2. Multiple-tab/device conflict policy beyond per-item stale-revision rejection.
3. Agreed performance test sizes and measurable frame/save budgets for Phase E/F.
4. Exact visual treatment and hit-testing policy for nested/overlapping Cluster labels.
5. Production rollout and migration timing, which remain separately approval-gated.

The owner-approved six movement/persistence principles remain binding. These unresolved decisions must be documented and approved before their corresponding implementation work begins.

## 14. Scope and release gates

This document authorizes the bounded Phase B + C implementation in PR #144, including frontend/backend code, Prisma schema changes, and a migration file on the feature branch. It does not authorize:
- Applying migrations to production or backfilling production data.
- Production migration/backfill, resource provisioning, or deployment.
- New paid services, payment methods, billing, or paid upgrades.
- Gemini activation or provider configuration changes.

The implementation sequence is tracked in [Lexigraph 2.0.2 Spatial Workspace Roadmap](../roadmap/06_spatial-workspace.md). Proceed one PR at a time, with documentation synchronized before implementation, exact-head CI, owner review, and separate production approval where applicable.


## 15. Owner-approved Phase D + E implementation baseline — PR #145

The owner approved the following combined Phase D (Relationship and Physics Engine) + Phase E (Animation and Performance) behavior for PR #145:

1. **Relationship inputs:** only visible SIMILARITY MeaningBonds attract endpoints; attraction weight derives from Strength (0–100). ANTONYM Bonds are rendered only and never exert force. Visible WordformBonds add a secondary, weaker attraction.
2. **Collision constraints:** use Node geometry to detect overlap. Move unanchored objects only; prefer moving non-anchor objects. Two overlapping anchors remain fixed; do not silently violate either anchor.
3. **Cluster movement:** preserve the group's translation intent while allowing controlled adjustment among movable members. Anchored members stay fixed. Nested Clusters remain distinct visual objects; overlapping memberships are supported and are not converted to exclusive membership.
4. **Simulation:** bounded time-step integration, velocity damping and speed caps; activate on interaction/settling; sleep after a deterministic stable-frame threshold; wake on relevant graph/layout changes.
5. **Animation:** use requestAnimationFrame, update SVG transforms without React state updates per frame, and commit the final/coalesced positions to React/layout state after settling.
6. **Persistence:** use the existing Workspace-scoped batch layout endpoint; no write per animation frame. Preserve revision guards and debounced/periodic/final save behavior from Phase B.
7. **Accessibility (superseded for Graph physics by PR #152):** the Graph Animation toggle controls animated settling and preserves final coordinates when disabled; it overrides the OS reduced-motion preference. Keyboard/touch access remains required.

Physical constants are centralized in the engine module as tunable defaults and covered by deterministic tests. They are implementation parameters, not new product-level semantics. The engine is presentation-only and must never mutate canonical lexical records, Bonds, Clusters or memberships.

**Scope boundary:** PR #145 combines only Phases D+E. Phase F full integration/acceptance remains separate. This approval does not authorize production migration application, production data operations, deployment, merge, paid services/billing changes or Gemini activation.


## 16. Phase F integration and acceptance — implemented in PR #146

Phase F integrates and validates the merged Phase B+C persistence/canvas baseline with the merged Phase D+E relationship/physics and animation engines. It is not authorization to introduce new product behavior or to roll out production data changes.

Acceptance work implemented in PR #146 (exact-head CI passed on `8eb001ca88250b34929eadbb2a88123cc533b88e`):

1. Run the authenticated NestJS HTTP API against the CI PostgreSQL database and prove the same canonical SenseNode and Cluster can retain independent layout coordinates/anchor state in separate Workspaces.
2. Verify cross-User Workspace access, foreign Node/Cluster IDs, and IDs excluded from CUSTOM Workspace projection are rejected.
3. Verify ALL/CUSTOM projection behavior, including newly included senses, and monotonic stale-revision protection.
4. Verify Workspace and canonical entity deletion clean only associated layout metadata through the existing FK cascade rules.
5. Snapshot WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters and ClusterMemberships before/after layout-only operations and assert byte-equivalent logical records.
6. Run all frontend/backend tests, typechecks, builds, Prisma validation/migration diff/deploy against ephemeral CI PostgreSQL, existing database/API E2E, and dependency audit.
7. Record any acceptance defect and fix only within the approved Phase F boundary. New product or architecture decisions require separate owner approval.

**Current gate:** PR #146 merged at de5c39e64a3e9298d9e47cda5672ee64a578f844 after exact-head CI passed. CI success does not imply browser/device production testing or deployment.

Production migration application, backfill, deployment, paid services/billing changes and Gemini activation remain separately approval-gated.


## 17. Owner-approved Graph interaction/background hotfix #147

**Status:** PR #147 merged at c50934f857fcf609dff4e61fb07755ce13b01590; exact-head CI passed before merge. A Cloudflare PR Preview was reported deployed; production deployment was not verified.

### 17.1 Canvas navigation

The Canvas exposes a dedicated empty-surface pan gesture. Pointer capture belongs to the SVG viewport, while Node and Cluster handlers stop propagation and own their independent drag gestures. Camera transform remains ephemeral. Panning must not change stored world coordinates, anchor flags, or revisions. The viewport must allow users to recover Nodes that are outside the currently visible region through pan/zoom; do not mutate Node coordinates merely to fit the viewport.

### 17.2 Live drag-coupled physics

The physics lifecycle begins when a Node drag begins. The actively dragged Node is represented as a kinematic/fixed target whose world position is updated from pointer movement. Each animation frame advances the remaining movable bodies using the existing stepSpatialPhysics rules and applies SVG transforms/edge endpoints without requiring a React render per frame. The dragged target must not be displaced by physics or collision response. Existing anchors remain fixed; visible SIMILARITY bonds drive the existing weighted attraction; WordformBonds remain weaker; ANTONYM remains display-only; unrelated Nodes remain still unless collision constraints require movement. PR #153 adds drag-follow behavior: each movable linked body stores its drag-start home position and its relative offset from the dragged Node; it follows the drag direction while a weak home spring limits displacement. Similarity strength controls follow strength, while Wordform follows more weakly.

On pointer release, the dragged Node becomes the persisted manual anchor and the same bounded simulation continues until stable or its configured maximum duration. Periodic/final saves continue through the existing Workspace layout API; no database write occurs per animation frame. The Graph Animation preference controls whether settling is animated; when disabled, the engine still computes the final layout without animated settling.

### 17.3 Graph background preference model

Reuse MediaAsset and BackgroundPreference; no schema migration or second storage system is required. Existing BackgroundScope.WORKSPACE accepts:
- scopeKey `GRAPH_CANVAS`: shared Graph background inherited by all Workspaces.
- scopeKey `GRAPH_CANVAS:<workspaceId>`: Workspace-specific Graph override.

The backend validates that a Workspace-specific key contains a valid Workspace ID owned by the target User for every write, delete, or shuffle operation. MediaAsset ownership/visibility validation remains unchanged. The Graph resolves the active preference by preferring its Workspace override and falling back to shared GRAPH_CANVAS.

The Graph background is rendered within the Graph canvas only. It must not modify the global application background or the existing Vocabulary/Import backgrounds. Use existing upload intent, direct object-storage upload, verification, private read-grant delivery, system-library listing, account quota and transfer-budget controls. The browser must not persist object-storage credentials or bypass the API's media authorization.

### 17.4 Data invariants and rollout

Node positions, anchor state, camera state and background preferences are presentation metadata. These operations must not mutate canonical WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, or ClusterMemberships. No production migration, backfill, deployment, paid service, billing change, R2 activation, or Gemini activation is authorized by this hotfix.


## 18. Corrective hotfix #148 — Custom Background and pointer gesture reliability

The owner reported two regressions after PR #147: the Custom Background option was not discoverable in Graph Settings, and Sense Nodes could not be moved. PR #148 implements the corrective UI and pointer-gesture changes; it merged at e3e5df344f461164b49529c7e5a1a9ac309da06f. Exact-head PR and push CI passed on 0a71547ff2e958490222d53e16a8bbd3e5e9aa45.

### 18.1 Explicit Custom Background control

- Split the settings UI into two named areas: **Background Library** (system-provided and existing personal assets) and **Custom Background** (upload a new personal image).
- Keep the upload input visible, clearly labeled and operable on narrow/mobile screens; do not hide it behind an empty library state.
- Surface background-list loading and failure states. Reuse existing Media System APIs and authorization; no direct object-store credentials in the browser.
- Selection scope remains shared GRAPH_CANVAS or selected-Workspace GRAPH_CANVAS:<workspaceId>, with Workspace override precedence and shared fallback.

### 18.2 Reliable pointer gestures

- Keep a single gesture state machine for pan, Node drag and Cluster drag, including the active pointer ID.
- Register pointermove, pointerup and pointercancel listeners at the window while a gesture is active, so pointer movement is not lost when the pointer leaves the SVG target or capture behavior varies by browser.
- Convert viewport coordinates through SVGSVGElement.getScreenCTM().inverse() (fallback to the viewBox calculation only when unavailable) before applying the camera transform.
- Keep pan restricted to empty canvas. Node/Cluster pointerdown must stop propagation and cannot be reclassified as pan.
- Preserve the dragged Node as the direct kinematic target while the existing bounded physics loop moves connected unanchored Nodes. On release, the dragged Node becomes a persisted anchor and related Nodes settle.
- Pointer tracking state must be independent of physics-running state: a graph with one Node, no eligible Bonds, all anchored Nodes, or Animation disabled must still allow the dragged Node to move.
- Avoid double-processing pointermove/up through both SVG and window handlers. Ignore unrelated pointer IDs.

### 18.3 Invariants and acceptance

- Desktop mouse and mobile touch can move Nodes and Cluster labels without requiring the pointer to remain inside the SVG.
- Canvas pan remains distinct and begins only from empty canvas space.
- Custom Background is explicitly visible, uploadable and separated from the system library; both scopes work.
- Existing per-Workspace position persistence, manual anchors, physics, the explicit Graph Animation preference, Media System safeguards and canonical semantic data invariants remain intact.
- No schema migration, production data operation, paid service, billing change, Gemini activation or production deployment.


## 19. Graph layout reliability hotfix #149

The owner requested a bounded correction of the current Graph interaction and layout persistence lifecycle. This section records the approved implementation constraints.

- Pointerdown is provisional. Only a gesture exceeding the movement threshold may update layout or create a manual anchor. Every save payload must contain finite coordinates.
- Save projection is derived from the active Workspace's current visible Node and Cluster identities. Stale layout entries are never sent.
- Workspace identity is part of the runtime simulation session. Switching Workspace invalidates prior pointer listeners, animation frames, queued callbacks and save timers. Old layout state must be cleared before the new Workspace can save. A failed layout read is a closed persistence gate, not an empty successful layout.
- Wheel handling is registered natively with `{ passive: false }`; its listener is cleaned up with the SVG lifecycle.
- Settings feedback is rendered within the modal stacking context while Settings is open.
- Focus and visibility refresh events are coalesced and silent. Existing graph data is retained during the request; referentially stable state is preserved when the fetched graph is unchanged, preventing needless physics restarts.
- Manual anchors remain the default after a real drag, as previously approved, but users can explicitly unpin an individual Node or reset the current Workspace layout to deterministic initial positions. Reset affects presentation metadata only.
- Persistence diffs current positions against the last acknowledged snapshot. Only changed, currently projected records are sent. The backend retains authenticated ownership, Workspace projection checks, revision guards and transactionality while using one bulk upsert statement per Node/Cluster table rather than per-row SQL.

No new schema, migration, dependency, storage provider or paid service is required. No operation may mutate canonical WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters or ClusterMemberships. Production data operations and deployment remain separately approval-gated.


## 19.1 PR #149 review follow-up — SVG lifecycle, queued flush, and revision conflict reconciliation

PR #149 merged the owner-approved corrections below. Final-head component regression tests and exact-head CI passed:

### SVG wheel listener lifecycle
- Register the native `wheel` listener with `{ passive: false }` from the SVG element's callback ref.
- Remove the exact listener when that SVG element detaches.
- Do not depend on `canvasHeight` or any other layout dimension to infer whether the conditional SVG exists.

### Workspace-scoped final flush
- Keep the current Workspace's visible Node IDs and visible Cluster IDs in a Workspace-keyed snapshot, not a closure captured by the first render.
- Capture an immutable layout/visibility snapshot when final flush is requested.
- Serialize requests without dropping flushes. If a request is already in flight, queue the latest flush snapshot for its Workspace and drain it after the in-flight request settles.
- A response for one Workspace must not overwrite the active Workspace's layout or persistence baseline.

### Revision conflict reconciliation
- For submitted records, reconcile server-returned coordinates, anchor state, and revision.
- If the server retained a higher revision and rejected the client position, adopt that authoritative server record rather than immediately diffing and retrying the rejected payload.
- Preserve edits made locally after the request snapshot; rebase their revision from the acknowledged server revision and leave them for a subsequent intentional/debounced save.
- Do not run a retry loop when the server response contains an unchanged higher-revision record.

### Destructive reset confirmation
- Reset layout is destructive to presentation metadata and requires an explicit confirmation step. It must remain separate from Reset camera.

Component-level regression tests exercise the GraphWorkspace lifecycle for listener attach/remount, queued Workspace flushes, unmount flush, and stale-revision response reconciliation. Exact-head PR and push CI passed on `1db2f7b9c9e4025d3e0f319e41d3f6e5703c4cb1`.


## 20. Graph Background scope-key database invariant

The application uses `BackgroundScope.WORKSPACE` with two Graph Canvas scope-key forms:

- `GRAPH_CANVAS` — shared Graph background inherited by all Workspaces.
- `GRAPH_CANVAS:<workspace UUID>` — Graph background override for one owned Workspace.

The PostgreSQL CHECK constraint `BackgroundPreference_scope_key_check` must accept both forms in addition to the existing `VOCABULARY`, `GRAPH` and `IMPORT` keys. The Workspace-specific suffix must be a valid UUID; service-level ownership validation remains mandatory. This must be delivered in a new additive migration. Historical migrations are immutable.

CI must test this invariant against PostgreSQL by inserting valid shared and Workspace-specific preferences and asserting a malformed Graph Canvas key fails with SQLSTATE `23514`. Prisma-mocked unit tests are supplemental only.

### 20.1 Upload-to-preference failure boundary

Graph background upload is a two-stage operation: upload and verify the MediaAsset, then persist the BackgroundPreference. If the second stage fails, the client must request deletion through the existing authenticated `DELETE /media/assets/:assetId` API. This queues the normal Media System deletion lifecycle and removes any references. If cleanup cannot be confirmed, show a clear warning including the asset ID. Do not clean up when the preference was saved successfully and only a subsequent UI refresh failed. No direct object-storage credentials or deletion calls are permitted in the browser.


### 20.2 PR #150 implementation and verification

Implemented in PR #150; merged at f7b3602c142d03262513955ea9a0cf6127e6e516. Final implementation head e65db4ca92d69360b20dea337530e9327f191587; exact-head push workflow #52050437972 and PR workflow #52050442205 passed. PostgreSQL constraint verification, Prisma migration synchronization, domain tests, frontend/backend typechecks and builds, PostgreSQL/HTTP acceptance, runtime readiness/CORS checks and dependency audit passed. Production migration/data operation and deployment remain separately approval-gated.

## 21. PR #151 — stable drag transforms and neighbourhood scope

Merged PR #151 (merge commit 05cfc14c845cc660e6422e932ee48404a60f3f8d, implementation head 8b03ec128d47ff2ab3e7ec1a3e3e8e3ca43ada72) addresses two visible drag discontinuities:

- The live physics transform is reapplied before paint after React renders, so autosave or other renders do not reset a node to an obsolete base transform.
- Pointer grab offsets are retained for Node and Cluster-label drags.
- Drag springs are stiffer/averaged, and the drag influence is restricted to the two-hop neighbourhood. The current layout spacing is used as the drag-time rest length.

The PR description explicitly records that browser testing and local component/typecheck/build validation were not performed; merge status must not be represented as browser acceptance.

## 22. PR #152 — Graph Animation preference and reduced-motion supersession

Merged PR #152 (merge commit e85ce2c63add15ba4fc269a270c51110a0ad64ad, implementation head 41a6a906a30bd51ef9bc77a64277c94442cf633a); exact-head PR workflow #52085016823 passed.

- Animation is enabled by default, including when the OS reports prefers-reduced-motion: reduce.
- The Graph Settings Animation checkbox disables animated settling while still computing the final spatial result.
- The browser-local preference uses localStorage key lexigraph.graph.animation, with on and off values.
- This supersedes the earlier Graph-specific requirement to disable animation automatically from the OS preference. Accessibility requirements outside Graph remain applicable.
- The PR description states it was not tried in a browser.

## 23. PR #153 — relative-offset drag following

Merged PR #153 (merge commit eaeb7fe2bce7e82e442c2b5b967fddc2ddc86cf6, implementation head f09abcb7effd08ddfe93fddd20e344905e03ed50); exact-head PR workflow #52087127373 passed.

At drag start, the engine snapshots each body's home position and each eligible link's relative offset. During drag, linked movable Nodes follow the dragged Node's direction while a weak spring toward their home position limits displacement. Similarity strength controls the amount of following; Wordform uses a weaker response. Unrelated and pinned Nodes remain still. ANTONYM remains display-only.

The PR's Chromium measurements used a production build with a mocked API. They demonstrate the intended algorithmic change but are not production browser acceptance.

## 24. Mobile camera interaction contract

The Mobile Interaction implementation adds two-finger pinch zoom while preserving the existing camera model:

- Pinch uses two touch Pointer Events and scales around the moving midpoint. The world-space point beneath the initial midpoint remains anchored while the midpoint moves.
- Scale is clamped to the existing camera range (0.45–3). Camera translation and scale remain ephemeral.
- One-finger pan begins only on empty canvas. A one-finger gesture beginning on a Meaning Node or Cluster remains an object drag; a second touch over a Node/Cluster does not reclassify that object gesture as pan or pinch.
- Camera controls live in a floating layer inside the canvas, outside Graph Legend, so Focus Mode does not hide them. Touch targets are at least 48 × 48 CSS px on mobile.
- The canvas handles touch gestures itself (touch-action: none, contained overflow) so browser scrolling does not compete with camera pan/pinch. Node/Cluster pointer tracking continues to use the existing pointer-capture/window-listener lifecycle.
- Desktop wheel zoom remains attached to the mounted SVG through its callback-ref lifecycle.

Acceptance requires helper and component tests plus real mobile-browser/device verification when available. Automated CI and desktop emulation do not prove physical-device behavior. Camera state must never be added to Workspace layout persistence or alter canonical semantic data.


### PR #155 implementation status

Mobile pinch/pan and camera controls are implemented in PR #155. Exact-head push workflow #52102712654 passed on 3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc. This is automated CI evidence only; physical mobile-device verification remains pending. No camera persistence, API/schema change, or semantic-data mutation was introduced.


## 20. Owner-approved Graph Drag Propagation — PR #156 (27 December 2026)

This section defines the approved follow-up to PR #153's two-hop related-Node following. The implementation is presentation-only. PR #156 is open; exact-head CI passed on `ee3ac7e7f30315cb027d549b1db01f5684a98751`; no merge or deployment has occurred.

### 20.1 Eligible graph edges

- Include visible SIMILARITY MeaningBonds.
- Read the SPECIFICITY DirectionalAttribute carried by an eligible SIMILARITY MeaningBond as direction metadata on that edge. SPECIFICITY is not a separate persisted edge type. A MeaningBond of type ANTONYM remains display-only even if it has directional metadata.
- Include visible Wordform Bonds. Expand each Wordform Bond into all visible SenseNode pairs across its two linked WordProfiles; never select only the first sense.
- Exclude ANTONYM and Cluster membership as propagation paths.

### 20.2 Unlimited, attenuated propagation

- Traverse the complete eligible connected component from the dragged SenseNode; there is no maximum hop count.
- Propagation weight decreases with each additional edge. A centralized decay factor in (0,1) is a tunable implementation default; it is not a newly fixed product-level numeric setting.
- For each reached SenseNode, retain only the strongest cumulative path weight. This max-product path rule prevents cycles and multiple paths from multiplying force or creating duplicate drag-follow springs.
- Build one effective drag-follow spring from the active drag source to each reached SenseNode using the cumulative path weight and a snapshot of the source-relative offset.
- Similarity strength and the existing weaker Wordform response remain inputs to each edge's base weight.

### 20.3 Directional Specificity

For a SIMILARITY MeaningBond with endpoints A and B:
- `A_GREATER_THAN_B` on SPECIFICITY means A is more specific. Propagation A→B receives the stronger directional factor; B→A receives the weaker factor.
- `A_LESS_THAN_B` reverses the direction.
- `A_EQUAL_TO_B`, or no SPECIFICITY attribute, leaves the edge symmetric.
- Directional edge factors multiply with path-distance attenuation. Consequently, the initial drag source's accumulated influence is preserved through later hops.

### 20.4 Temporarily disabled anchors

- All Graph Node and Cluster anchor behavior is disabled for this implementation period.
- Persisted anchor flags are ignored when constructing runtime physics bodies and collision constraints.
- Node/Cluster drop and keyboard movement do not create anchors. The actively dragged Node is held as a temporary kinematic body only while its pointer gesture is active.
- Coordinate saves preserve each record's pre-existing persisted anchor flag; the experiment must not clear historical flags as a side effect. New layout records use the existing unanchored default.
- Existing Unpin UI is hidden while the feature is disabled. A future owner-approved change may restore pin behavior using the preserved flags.

### 20.5 Invariants

No change to Prisma schema, API layout contract, canonical WordProfiles/SenseNodes, MeaningBonds, WordformBonds, Clusters, ClusterMemberships, media storage, or Workspace projection. No production migration, backfill, data operation, deployment, paid service, or Gemini activation.


## 25. Graph Navigation and persistent camera architecture — behavior approved, implementation design pending

This section records the approved behavior contract and does not prescribe the final persistence schema/API.

### 25.1 Coordinate and gesture model
- Node/Cluster world coordinates remain independent of camera translation and scale. Pan/Zoom changes only camera state, never WorkspaceNodePosition or WorkspaceClusterPosition coordinates, anchors or revisions.
- Desktop: left-button drag on empty canvas pans; wheel zooms. Node/Cluster handlers retain exclusive object-drag ownership.
- Mobile: one-pointer empty-canvas drag pans; two-pointer pinch simultaneously zooms and pans around the moving midpoint. One↔two pointer transitions must rebase gesture state without jumps. Node/Cluster drag cannot be reclassified as canvas navigation.
- Pan has no X/Y bounds; no automatic recenter or fit after Pan. Zoom clamp remains 0.45–3.

### 25.2 Workspace camera lifecycle
- Persist camera X/Y/scale independently per Workspace; restore on activation and flush the departing Workspace on switch/leave. Prevent stale async writes from overwriting another Workspace.
- Full Reset Camera writes { x: 0, y: 0, scale: 1 } for the active Workspace and must not call the Node/Cluster layout reset path.
- Fit to Graph is a distinct explicit command, not an automatic lifecycle effect.
- PR #144 originally approved ephemeral camera state. This new owner decision supersedes it. Existing Node/Cluster position rows are not a camera store and must not be overloaded. A future implementation proposal must decide Workspace-owned persistence representation, API authorization/validation, concurrency/revision strategy, migration impact and failure/retry behavior before coding.

### 25.3 Full-viewport Focus Mode
- Focus Mode sizes the canvas to the browser content viewport (100vw × 100vh), escaping normal page layout constraints.
- The page shell must not retain constrained height or create page-level blank space/scrolling beneath the canvas.
- Floating camera controls and Exit Focus Mode remain accessible and do not reduce canvas layout dimensions.
- Enter/exit preserves camera and Node/Cluster positions; it must not invoke Fit to Graph or Reset Camera.

### 25.4 Known defects and validation
- User-observed: desktop empty-canvas drag does not pan; mobile pan/zoom/navigation does not work as expected; Focus Mode canvas does not fill viewport height.
- These reports are not root-cause diagnoses. Reproduce and inspect event routing, pointer capture/transitions, SVG/container sizing and CSS overflow before selecting fixes.
- PR #155 merged and CI passed, but this does not establish physical-device acceptance; the subsequent user report requires reproduction and correction.
- Acceptance: desktop Pan/Zoom; mobile one-finger Pan and two-finger Pinch+Pan; smooth pointer transitions; per-Workspace camera persistence/isolation; Full Reset; explicit-only Fit to Graph; full viewport Focus Mode; regression tests proving camera operations leave Node/Cluster world coordinates and semantic data unchanged.

No implementation, schema, migration, API, deployment or production data operation is authorized by this documentation update alone.


## 26. Graph Navigation implementation design proposal (28 December 2026)

The owner has requested implementation of the approved Graph Navigation behavior. Before implementation, the separate Workspace camera persistence design must be approved. See [Graph Navigation and Workspace Camera Design](13_graph-navigation-camera-design.md) for the alternatives, recommended direction, API/concurrency contract, gesture transition model, Focus Mode layout requirements and acceptance matrix. This proposal is documentation only; it does not select or authorize a schema, API endpoint, migration or production operation.


## Workspace Graph Camera — approved architecture (28 December 2026)

Camera translation and zoom are Workspace-owned presentation metadata and are persisted in a separate `WorkspaceGraphCamera` record. `workspaceId` is the primary key; `(workspaceId,userId)` references the existing composite Workspace ownership key with cascade deletion. The record contains `x`, `y`, `scale`, `revision`, `createdAt`, and `updatedAt`. It must not be combined with `WorkspaceNodePosition` or `WorkspaceClusterPosition`.

The camera API is owner-authenticated. Missing camera rows read as `{x:0,y:0,scale:1,revision:0}`. Writes validate finite bounded coordinates and scale 0.45–3, and use atomic compare-and-swap against `expectedRevision`. A successful write increments revision; stale writes return a conflict with authoritative current state. Client writes are serialized per Workspace and reconcile stale responses without unbounded retry.

Camera reset and Fit to Graph update only the camera record. Pan/Zoom, Workspace switching and Focus Mode transitions never mutate Node/Cluster world coordinates, anchors, revisions, or canonical semantic data. Option B was approved by the owner and implementation authorized in PR #158; production migration, merge and deployment remain separately gated.


## Post-release spring-force control (29 December 2026)

The physics session applies a dedicated `releaseForceScale` to relationship springs only after the direct Node drag ends. The initial conservative tuning value is 0.35. It is not a propagation weight: `propagationWeight`, Similarity strength, Wordform weighting, directional Specificity and per-hop decay are unchanged. During active pointer dragging, the release scale is absent and the original spring force applies. On release, existing residual-velocity damping runs and the session links receive the release-only scale before settling. This reduces restoring force on the dragged Node and linked bodies through the existing equations without changing the live propagation model.
