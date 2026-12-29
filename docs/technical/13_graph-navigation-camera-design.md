# Graph Navigation and Workspace Camera Design

**Status:** PR #158 merged — Option B implemented; exact-head CI passed on 28 December 2026  
**Date:** 28 December 2026  
**Repository baseline:** `main` at merge commit `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`  
**Documented by:** The Grand Prophet

## 1. Purpose and approval boundary

This design records the Graph Navigation and Focus Mode implementation delivered by PR #158. The owner approved Option B: a separate `WorkspaceGraphCamera` record linked to the existing composite Workspace ownership key `(id,userId)`. PR #158 is merged; its production migration, production data operations and deployment remain separately approval-gated.

No production migration, production data operation, deployment, paid service, Gemini activation or hosting change is included.

## 2. Verified current implementation

Source audit on the repository baseline established:

- `src/GraphWorkspace.tsx` owns camera state as client state `{ x, y, scale }`.
- The Workspace lifecycle effect resets the camera to `{ x: 0, y: 0, scale: 1 }` when `workspaceId` changes; no camera read/write API exists.
- The current renderer applies camera translation and scale to the graph content group. Node and Cluster positions are held separately in world-coordinate layout maps.
- The existing `/workspaces/:id/layout` API persists only Node and Cluster position records, including anchor and revision fields. It is not a camera store and must not be overloaded.
- Workspace ownership is already represented by `Workspace(id,userId)`, with a composite unique key and owner-scoped API guards.
- The current Focus Mode wrapper uses fixed viewport positioning and flex sizing, but the graph card/canvas retain internal padding and sizing constraints. These are source observations, not a complete root-cause diagnosis of the reported visual defect.
- Existing camera gesture helpers provide midpoint-anchored pinch math, but the full gesture lifecycle must be verified and corrected for seamless one↔two-pointer transitions.

## 3. Binding behavior requirements

1. Desktop: left-button drag on empty canvas pans; mouse wheel zooms.
2. Mobile: one-finger drag on empty canvas pans; two fingers simultaneously pinch-zoom and pan around the moving midpoint.
3. A transition between one and two active pointers rebases the gesture baseline at the current camera/point positions. It must not jump the camera.
4. Node and Cluster drag ownership is exclusive. A gesture that begins on a Node/Cluster must never be reclassified as canvas navigation when another pointer arrives.
5. Pan is unlimited in X/Y. No graph-bound clamp, automatic recenter, or automatic fit.
6. Zoom remains clamped to 0.45–3.
7. Each Workspace has an independent persistent camera. Returning to a Workspace restores its camera; switching away flushes its latest camera state.
8. Full Reset sets and persists `{ x: 0, y: 0, scale: 1 }` for the active Workspace only. It must not call Reset layout or modify Node/Cluster positions.
9. Fit to Graph is an explicit user command only.
10. Focus Mode fills the browser content viewport (`100vw × 100dvh`), without page-level blank space or scrolling. Camera controls and Exit remain visible and do not reduce the canvas layout area.
11. Entering/exiting Focus Mode preserves camera and all Node/Cluster positions. It never triggers Fit or Reset.
12. Camera operations never mutate WorkspaceNodePosition, WorkspaceClusterPosition, anchor flags, revisions, canonical vocabulary or semantic relationships.

## 4. Camera persistence alternatives

### Option A — Add camera columns to Workspace

Add nullable/defaulted `cameraX`, `cameraY`, `cameraScale`, and a revision field directly to `Workspace`.

**Advantages:** one row already exists per Workspace; simple read/write and ownership is inherited.

**Trade-offs:** mixes camera presentation state into the core Workspace record; every camera update writes the Workspace row and updates its general `updatedAt`; future presentation metadata may further expand this model.

### Option B — Separate WorkspaceGraphCamera record (APPROVED)

Create one optional camera record per Workspace, linked through the existing composite Workspace ownership key `(id,userId)`. Store X, Y, scale, revision and timestamps. Unique Workspace ownership enforces one camera per Workspace; deleting a Workspace cascades its camera record.

**Advantages:** isolates presentation metadata from Workspace identity and membership; clear ownership and cascade lifecycle; allows camera-specific revision control; no reuse of Node/Cluster position records.

**Trade-offs:** requires a new Prisma model and additive migration; adds a small authenticated API surface and an extra read/write path.

### Option C — JSON camera value in a generic preferences/settings store

Store camera state as a JSON preference keyed by Workspace.

**Advantages:** flexible and may avoid a dedicated domain model if a suitable store already exists.

**Trade-offs:** the inspected schema does not expose a generic Workspace preference model; reusing user Appearance or media Background preferences would conflate unrelated domains. JSON validation and compare-and-swap concurrency would need additional custom logic. Do not create a generic settings framework solely for this feature without separate approval.

**Approved architecture:** Option B. Camera is Workspace-owned presentation state with an independent lifecycle and revision stream. Options A and C are not selected.

## 5. Approved data and API contract

Illustrative model shape:

```prisma
model WorkspaceGraphCamera {
  workspaceId String    @id @db.Uuid
  userId      String    @db.Uuid
  x           Float     @default(0)
  y           Float     @default(0)
  scale       Float     @default(1)
  revision    Int       @default(1)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  workspace   Workspace @relation(fields: [workspaceId, userId], references: [id, userId], onDelete: Cascade)
}
```

The approved implementation uses `workspaceId` as the primary key, a composite `(workspaceId,userId)` foreign key to Workspace, and camera-specific revision/timestamps. The additive migration is part of PR #158 only.

Approved API endpoints:

- `GET /workspaces/:id/camera` — authenticated owner-only read; return default camera `{x:0,y:0,scale:1,revision:0}` when no row exists.
- `PUT /workspaces/:id/camera` — authenticated owner-only compare-and-swap write. Accept finite X/Y within ±1,000,000,000, scale within 0.45–3, and a non-negative integer `expectedRevision`. First insert requires revision 0; each successful update increments revision atomically. Return the acknowledged camera and next revision.
- A stale expected revision returns HTTP 409 with the authoritative current camera. The client reads the current revision and reconciles once; it must not loop or blindly replay a stale payload.
- First-write races must be safe: one insert wins, the other receives/reconciles a conflict and reads the current value.
- Workspace ownership is checked server-side for every operation. A user must not read or write another user's camera.
- No camera API may call the spatial layout service or modify Node/Cluster records.

The implementation contract below is binding for PR #158. Any material change to this architecture requires renewed owner approval.

## 6. Client persistence lifecycle

- Keep camera state in memory for immediate interaction and keep a ref to the latest camera snapshot for asynchronous saves.
- On Workspace activation, load that Workspace's camera and guard the response with a Workspace identity/epoch so a late response cannot replace the active Workspace camera.
- Debounce writes during active camera movement. A periodic/settled write is the primary durability mechanism; `pagehide`/visibility flush is best-effort only.
- On Workspace switch/unmount, queue a final snapshot for the departing Workspace. Never label a snapshot with the newly active Workspace ID.
- Serialize or otherwise safely coordinate writes per Workspace and use server revisions to prevent stale responses from overwriting newer camera state.
- Keep camera save errors distinct from Node/Cluster layout errors. Preserve the current in-memory camera and expose a recoverable retry/status signal; do not reset the camera silently.
- Reset Camera writes only the active Workspace's camera. Fit to Graph updates camera state and persists through the same camera path.
- No camera state is stored in localStorage as a substitute for the required cross-session Workspace persistence.

## 7. Gesture implementation model

Use Pointer Events with a single explicit camera gesture state machine, separate from the existing Node/Cluster drag state.

- Empty-canvas pointer starts are eligible for navigation; object-target starts are exclusively Node/Cluster drags.
- Mouse: only the primary left button starts canvas pan. Wheel zoom remains non-passive and is attached to the mounted SVG lifecycle.
- Touch: track active pointer IDs and their current client coordinates. One active eligible pointer means Pan. Two eligible pointers mean Pinch + Pan using their midpoint and distance.
- On 1→2 pointers: snapshot current camera, current midpoint and distance; do not reuse the first pointer's old baseline.
- On 2→1 pointers: snapshot the remaining pointer's current position and current camera as the new pan baseline; do not apply a delta across the pointer-count transition.
- On pointercancel/lost capture: remove only that pointer and rebase from remaining eligible pointers; if none remain, end the gesture and flush the final camera snapshot.
- Prevent browser touch scrolling/zooming only within the graph canvas using `touch-action: none`; do not prevent unrelated page interactions.
- Preserve pointer capture and cleanup on Workspace switch, component unmount, Focus Mode entry/exit and cancellation.
- Node/Cluster pointer handlers must not be affected by canvas pointer-count transitions.

## 8. Focus Mode layout

- Use a fixed viewport root with `inset: 0`, width `100vw`, height `100dvh`, zero external margin and no page-level overflow.
- Make the graph workspace/card a min-height-zero flex/grid container filling the available viewport.
- Let the canvas consume the remaining height after only the floating control layer; avoid fixed subtraction constants tied to page headings/legends that are hidden or reflow at different sizes.
- Keep Zoom In, Zoom Out, Reset Camera, Fit to Graph and Exit Focus Mode in a floating overlay with accessible names and adequate touch targets.
- Preserve the existing Graph background, Node/Cluster layout and camera on entry/exit.
- On mobile, account for dynamic viewport changes and safe-area insets without introducing page scroll or hiding Exit.

## 9. Acceptance and regression tests

| Area | Required verification |
|---|---|
| Desktop Pan | Primary left-drag on empty canvas changes camera; Node/Cluster drags do not pan. |
| Desktop Zoom | Wheel zooms around the pointer; scale remains 0.45–3. |
| Mobile Pan | One finger on empty canvas pans; one finger on Node/Cluster moves only the object. |
| Mobile Pinch + Pan | Two fingers change scale and translation around the moving midpoint. |
| 1→2 transition | No camera jump; pinch baseline begins from the current camera. |
| 2→1 transition | Remaining pointer continues pan from its current location without a jump. |
| Cancellation | pointercancel/lost capture/unmount cleans up and leaves a valid camera. |
| Unlimited Canvas | Large positive/negative pan remains possible; no automatic recenter or fit. |
| Workspace isolation | Two Workspaces retain independent camera values across switch/reload. |
| Concurrency | Stale save conflicts reconcile to server state; stale response cannot replace newer local edits. |
| Reset Camera | Active Workspace becomes exactly (0,0,1); Node/Cluster positions and revisions remain unchanged. |
| Fit to Graph | Runs only after explicit action and persists camera only. |
| Focus Mode | Canvas fills browser viewport at desktop and mobile sizes; no page scrollbar or unused blank strip. |
| Focus lifecycle | Enter/exit preserves camera, Node/Cluster coordinates and background. |
| Authorization | Cross-user camera reads/writes are rejected. |
| Semantic safety | Before/after snapshots prove camera operations do not mutate canonical vocabulary, Bonds, Clusters or memberships. |

## 10. Implementation sequence

1. Add the separate Workspace camera model and additive migration, then implement and test the authenticated CAS API and persistence lifecycle.
2. Implement the unified desktop/mobile camera gesture state machine and transitions.
3. Implement explicit Reset Camera and Fit to Graph controls.
4. Correct Focus Mode viewport sizing and responsive layout.
5. Run full frontend/backend tests, typechecks, builds, migration verification and exact-head GitHub Actions CI.
6. Stop for owner review. Do not merge or deploy without explicit approval. Production migration and deployment remain separately gated.

## 11. Explicit non-goals

- No changes to canonical vocabulary or semantic relationships.
- No changes to Node/Cluster world positions as a side effect of camera navigation.
- No changes to Workspace membership, physics force rules or Cluster membership.
- No camera persistence through the existing Node/Cluster layout endpoint.
- No generic preference framework.
- No production migration/backfill, deployment, paid service, billing, Gemini or hosting changes.


## 12. Owner approval and implementation record — 28 December 2026

- **Architecture:** Option B approved — one separate `WorkspaceGraphCamera` row per Workspace.
- **Schema:** `workspaceId` primary key; composite ownership FK to `Workspace(id,userId)` with `ON DELETE CASCADE`; `x`, `y`, `scale`, `revision`, `createdAt`, `updatedAt`.
- **API:** authenticated `GET /workspaces/:id/camera` and `PUT /workspaces/:id/camera`; missing row returns default camera with revision 0; writes use atomic compare-and-swap; stale revision returns conflict and authoritative state.
- **Isolation:** camera state is never stored in Node/Cluster position tables and never changes Node/Cluster coordinates, anchors, revisions, or canonical semantic records.
- **Implementation status:** PR #158 merged at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`; exact-head CI passed. Production migration, data operation and deployment are not authorized by that merge.


## 13. Verification record — 28 December 2026

Exact-head CI passed on `5b6fd6d005a778246e9c9b8fb1a1e7b5be5f9c0d`. Coverage includes 395 automated tests across 56 files, frontend/backend typechecks and builds, Prisma schema/migration synchronization, PostgreSQL migration application, database ownership/CAS/bounds/cascade constraints, and HTTP camera acceptance (default read, authentication, ownership, first write, stale conflict, revision increment, validation, per-Workspace isolation, Full Reset, spatial-layout non-mutation, and Workspace deletion cascade). Automated CI does not replace real mobile-device interaction acceptance or production deployment testing.


## 14. Focus Mode and physics follow-up status — 28 December 2026

- Focus Mode full Browser Viewport sizing is implemented in PR #158: fixed viewport root, `100vw × 100dvh`, page overflow hidden, and graph card/canvas flex sizing. This is implementation evidence, not a substitute for physical browser acceptance.
- The owner separately requested a conservative reduction in post-release bounce/overshoot during Node/Cluster drag and reposition. The tuning must preserve the approved hybrid physics model, anchors, Workspace-scoped layout and semantic invariants. Regression tests are required.
- No production migration or deployment is included.
