# Spatial Graph Architecture

## 1. Purpose and ownership boundary

The Spatial Graph is a Workspace-scoped presentation layer over the canonical vocabulary graph. It lets Users position Meaning Nodes and Clusters, navigate a large canvas, and explore relationships without changing canonical vocabulary semantics.

Four kinds of state remain distinct:

1. Canonical domain data: WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, and ClusterMemberships.
2. Workspace graph projection: the records visible under the active Workspace's ALL/CUSTOM memberships.
3. Persisted presentation data: WorkspaceNodePosition, WorkspaceClusterPosition, and WorkspaceGraphCamera.
4. Runtime simulation state: transient velocity, force, collision, pointer, and animation state.

Spatial interaction must never mutate canonical Bonds, ClusterMemberships, WordProfiles, or SenseNodes merely because an object was moved.

## 2. Rendering and logical components

The graph is rendered by the existing React/TypeScript inline SVG implementation in GraphWorkspace. It is not rendered by Cytoscape.

The graph interaction model separates:
- Spatial Canvas: viewport coordinates, pan, zoom, hit testing, selection, and canvas gestures.
- Node interaction: direct SenseNode drag and visual positioning.
- Cluster interaction: group drag and visual bounds, independent from canonical membership editing.
- Relationship inputs: Workspace-visible Similarity MeaningBonds and WordformBonds.
- Physics: attraction, collision handling, damping, velocity limits, and settling.
- Persistence: Workspace-scoped position and camera records with independent revisions.

## 3. Persisted spatial data

### Node and Cluster positions

WorkspaceNodePosition stores a SenseNode's x/y position, anchor state, revision, Workspace ID, User ID, and WordProfile ID. WorkspaceClusterPosition stores the equivalent presentation state for a Cluster.

Each position belongs to one Workspace and its owner. Composite foreign keys verify the Workspace, User, and canonical entity ownership. Unique constraints permit one position per Workspace/SenseNode and one per Workspace/Cluster. Deleting a Workspace or canonical entity cleans up only the associated presentation records according to the foreign-key rules.

Node and Cluster positions are world-space coordinates. They are independent across Workspaces. They are not camera coordinates.

### Workspace camera

WorkspaceGraphCamera is a separate optional record with one camera state per Workspace. It stores x, y, scale, revision, and timestamps and references the Workspace through the composite ownership key.

The camera API is authenticated and owner-scoped:
- GET /workspaces/:id/camera returns the stored camera or the default x=0, y=0, scale=1, revision=0 when no row exists.
- PUT /workspaces/:id/camera validates finite bounded coordinates, scale from 0.45 through 3, and a non-negative expectedRevision.
- Writes use atomic compare-and-swap. A successful write advances the revision; a stale write returns a conflict with the authoritative current state.
- A Workspace camera never reads from or writes to Node/Cluster position records.

## 4. Camera and pointer behavior

- Desktop: primary left-drag on empty canvas pans; wheel zooms around the pointer.
- Mobile: one finger on empty canvas pans; two simultaneous fingers pinch-zoom and pan around their moving midpoint.
- One-to-two and two-to-one pointer transitions rebase from the current camera and pointer positions without a camera jump.
- A gesture that starts on a Node or Cluster remains an object drag; adding another pointer must not convert it into canvas navigation.
- Pan is unlimited. There is no automatic recentering, bounds clamp, or automatic Fit to Graph.
- Zoom is clamped to 0.45–3.
- Full Reset Camera sets the active Workspace camera to x=0, y=0, scale=1. It does not change Node/Cluster positions or anchors.
- Fit to Graph is an explicit user action only.
- Entering or leaving Focus Mode does not reset or fit the camera.

## 5. Focus Mode

Focus Mode fills the browser content viewport using 100vw by 100dvh, hides the normal application shell and graph-page chrome, and keeps a visible Exit Focus Mode control. The canvas remains interactive and fills the available area. Camera controls remain accessible without creating page-level scrolling.

Focus Mode is a viewport presentation mode, not a separate Workspace or graph. It must preserve the active Workspace camera, Node/Cluster positions, and graph background.

## 6. Relationship-aware physics

The physics layer uses the active Workspace's visible graph projection:
- SIMILARITY MeaningBonds can contribute relationship springs. ANTONYM MeaningBonds do not participate in drag-follow propagation.
- WordformBonds can contribute weaker relationships between visible senses belonging to the connected WordProfiles.
- A SPECIFICITY DirectionalAttribute changes propagation strength by direction on an eligible SIMILARITY edge. SPECIFICITY is not a separate persisted Bond type.
- Unrelated Nodes do not receive relationship-follow forces.
- Propagation is attenuated by relationship path and uses the strongest cumulative path per reachable Node so cycles or alternate paths do not multiply force.
- Cluster membership does not create a Similarity or Wordform relationship.
- Collision and layout constraints may make controlled presentation-only adjustments.

The current physics defaults include similarity spring 28, wordform spring 12, propagation decay 0.68, reverse-specificity weight 0.35, release velocity retention 0.55, and post-release spring-force scale 0.35. These are implementation tuning values, not semantic domain data.

The simulation is bounded by damping, maximum speed, maximum integration step, stable-frame detection, and a maximum settling duration. It sleeps after the graph becomes stable and wakes when relevant interaction or layout inputs change.

## 7. Layout persistence lifecycle

Position updates are Workspace-scoped and revision-aware. The client coalesces updates, flushes the correct departing Workspace on switch/unmount where possible, and reconciles stale server responses instead of blindly replaying old coordinates.

A failed layout load must not trigger an unsafe save. Layout reset is a destructive presentation action and remains separate from Reset Camera. Neither action deletes canonical vocabulary or semantic relationships.

## 8. Graph background scope

Graph backgrounds use the existing media background-preference system. A shared Graph Canvas preference and a Workspace-specific Graph Canvas override are distinct scope keys. A Workspace override takes precedence over the shared preference; removing it falls back to the shared preference.

The selected Workspace background is rendered directly on the graph canvas while preserving edge/label legibility and distinct Node/Cluster surfaces. Background preference changes are presentation metadata only.

## 9. Authorization and integrity

- Every camera and layout operation verifies that the authenticated User owns the Workspace.
- Node positions must reference a SenseNode included in that Workspace and owned through the referenced WordProfile.
- Cluster positions must reference a Cluster owned by the same User and visible in that Workspace.
- Workspace deletion cascades only to its presentation metadata.
- Camera and layout operations never modify canonical semantic data.

## 10. Related documents

- [Architecture](architecture.md)
- [Database Schema](database_schema.md)
- [Workspace](workspace.md)
- [UI](ui.md)
- [Spatial Workspace Roadmap](../roadmap/06_spatial-workspace.md)
