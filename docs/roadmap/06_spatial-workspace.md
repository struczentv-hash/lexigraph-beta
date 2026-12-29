# Lexigraph 2.0.2 — Spatial Workspace Roadmap

**Status:** Phases A–F, Graph hotfixes #147–#155 and Graph Navigation PR #158 merged; release-bounce tuning follow-up in progress  
**Version:** 2.0.2  
**Date:** 26 December 2026  
**Documented by:** The Grand Prophet

## 1. Purpose and product vision

Lexigraph 2.0.2 introduces a spatial interaction model for the existing Workspace-filtered vocabulary Graph. Users can position Meaning Nodes and Clusters on a two-dimensional canvas. Related elements respond through a hybrid relationship-aware and physics-based layout engine, while unrelated elements remain stable unless collision avoidance requires movement.

The canvas should feel responsive and physical without becoming unpredictable: dragging is direct, movement settles smoothly, manually placed objects become fixed anchors, and physics sleeps when the layout is stable. Each Workspace owns an independent saved layout that is restored when the user returns to that Workspace.

Spatial Workspace is a presentation and interaction layer over the canonical vocabulary graph. It does not create a second vocabulary database.

## 2. Version boundary

### Included in 2.0.2

- Workspace-scoped positions for Meaning Nodes and Clusters.
- Free drag positioning on a two-dimensional spatial canvas.
- Workspace-specific restore and initial placement for newly visible objects.
- Hybrid relationship-based and physics-based automatic repositioning.
- Hybrid Cluster group movement with controlled internal adjustment.
- Collision avoidance while preserving unrelated Nodes where possible.
- Fixed manual anchors after drop.
- Smooth settling animation, damping, and a restrained bounce/overshoot feel.
- Physics activity only during interaction and settling, followed by sleep.
- Periodic, debounced persistence during simulation and a final save.
- Integration and regression coverage proving canonical semantic data is unchanged by layout operations.

### Explicitly excluded unless separately approved

- Shared layouts across different users.
- Real-time collaborative editing.
- A general-purpose layout-template marketplace or multiple named layouts per Workspace.
- Automatic rewriting or optimization of canonical semantic relationships.
- AI-generated spatial layouts.
- Undo/redo history for every physics frame.
- New paid services, payment-required services, or paid dependencies.
- Production migration, data backfill, or deployment authorization.

## 3. Owner-approved behavior principles

These six decisions are binding inputs to the architecture:

| Area | Approved choice | Required behavior |
|---|---|---|
| Automatic repositioning | C — Hybrid | Combine semantic relationship signals and physical constraints. |
| Cluster dragging | C — Hybrid | Move a Cluster as a group while allowing controlled internal adjustment. |
| Unrelated Nodes | Option 2 | Keep them fixed unless collision risk requires movement. |
| Physics lifecycle | C — Active then sleep | Run during dragging/settling; stop when stable. |
| Persistence | C — Periodic + final | Debounced periodic saves plus final-state save and safe flushes. |
| Dragged position | A — Fixed anchor | A manually dropped object becomes a fixed anchor. |

## 4. Delivery phases

The owner approved the specific Phase B + C architecture choices on 26 December 2026. PR #144 is authorized to implement those phases together. Later phases remain separately scoped.

### Phase A — Architecture and documentation

**This documentation PR**

- Audit the current Graph renderer, data projection, Workspace lifecycle, and existing graph interactions.
- Define the coordinate-space model and the boundary between screen coordinates and world coordinates.
- Specify Node, Cluster, physics, animation, and persistence responsibilities.
- Compare persistence schema options without silently selecting an unapproved database design.
- Define data ownership, deletion lifecycle, concurrency, failure handling, performance, accessibility, and acceptance tests.
- Record the six owner decisions and identify unresolved design choices.

**Exit criteria:** Owner reviews and approves the architecture baseline. No implementation is included in Phase A.

### Phase B — Workspace Layout Persistence

- Implement a durable layout representation scoped to one User and one Workspace.
- Persist Meaning Node and Cluster positions independently.
- Persist manual-anchor state so a user-positioned object remains anchored after reload.
- Restore a Workspace's saved layout when it is opened.
- Give new visible objects a deterministic initial position without overwriting existing positions.
- Clean up layout records when the owning Workspace or canonical entity is deleted.
- Enforce authenticated ownership and Workspace isolation in the backend and database.
- Make writes idempotent and resilient to out-of-order or repeated saves.

**Exit criteria:** Persistence, restore, ownership, deletion lifecycle, and Workspace-isolation tests pass. Production rollout remains separately gated.

### Phase C — Spatial Canvas

- Introduce a two-dimensional world coordinate system.
- Support pan, zoom, pointer/touch dragging, and keyboard-accessible alternatives where practical.
- Render Meaning Nodes and Cluster spatial representations from Workspace-filtered graph data.
- Keep screen-space transforms separate from stored world coordinates.
- Support initial placement for newly included Nodes and Clusters.
- Preserve existing Graph filters, Workspace selection, bonds, and Cluster management behavior.

**Exit criteria:** Users can position and navigate the graph spatially, and saved coordinates remain stable across viewport sizes and zoom levels.

### Phase D — Relationship and Physics Engine

**Status:** Implemented and merged in PR #145 at `2de0d3acfdc3effdc4ce5b5112c38266efb03e28`; exact-head CI passed.

- Combine relationship-aware attraction with physical constraints.
- Add collision detection and collision avoidance.
- Keep unrelated Nodes stationary unless collision risk requires movement.
- Implement hybrid Cluster movement, preserving group intent while allowing controlled internal spacing.
- Treat manually dropped objects as fixed anchors.
- Ensure physics changes positions only; it must never create, delete, or edit semantic relationships.

**Exit criteria:** Deterministic unit/integration coverage for attraction, collisions, anchors, Cluster movement, and unrelated-Node stability.

### Phase E — Animation and Performance

**Status:** Implemented and merged in PR #145 at `2de0d3acfdc3effdc4ce5b5112c38266efb03e28`; exact-head CI passed.

- Animate movement smoothly with damping and restrained bounce/settling.
- Keep the engine active during drag and settling only.
- Sleep the engine after stability and resume it on relevant interactions.
- Avoid unnecessary React renders and persistence writes for every animation frame.
- Coalesce layout updates and persist at controlled intervals.
- Handle large graphs through profiling and measured optimization rather than arbitrary early thresholds.
- Provide a Graph Settings Animation toggle, on by default and remembered per browser; the explicit toggle controls Graph physics regardless of the OS reduced-motion preference. Maintain usable touch/keyboard interactions.

**Exit criteria:** Motion is smooth and predictable; the engine sleeps when idle; Animation on/off behavior passes on agreed test graph sizes/devices and is independent of the OS reduced-motion preference.

### Phase F — Integration and Acceptance

**Status:** Implemented and merged in PR #146 at `de5c39e64a3e9298d9e47cda5672ee64a578f844`; exact-head CI passed on `7ec7857415d1fc8c2f2dd84fa8a39a86ac236a17`.

- Integrate the Spatial Canvas and engines into the existing Map từ vựng page.
- Verify Workspace switching and independent layout restoration.
- Verify new Node/Cluster placement and deletion cleanup.
- Verify save interruption, retry, stale responses, and final-save behavior.
- Verify that canonical WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, and ClusterMemberships are unchanged by layout operations.
- Run frontend/backend tests, typechecks, builds, database tests, and exact-head CI.
- Perform desktop, tablet, mobile/touch, keyboard, accessibility, Light/Navy theme, and explicit Graph Animation on/off checks.

**Exit criteria:** All acceptance gates pass; owner reviews the result before merge and separately approves any production rollout.

## 5. Core data and behavior invariants

1. One canonical personal Word Database remains authoritative.
2. A Workspace layout is scoped to that Workspace and its owner.
3. Layout coordinates are presentation metadata, not lexical or semantic data.
4. A Meaning Node represents the existing graph projection of a SenseNode; layout must not duplicate or re-identify the SenseNode.
5. A Cluster's spatial representation does not change its canonical membership or hierarchy.
6. A Workspace-filtered graph may display only its included records; layout operations cannot bypass Workspace filtering.
7. A manually positioned anchor is not moved by automatic physics. If two fixed anchors overlap, the engine must not silently violate either anchor; it should resolve surrounding movable objects or expose a non-destructive overlap state.
8. Physics may move unanchored objects to resolve collision risk, including unrelated Nodes only when necessary.
9. Saving or restoring layout must never create, update, or delete MeaningBonds, WordformBonds, or ClusterMemberships.
10. Deleting a Workspace removes only that Workspace's layout metadata and existing Workspace-scoped data; canonical vocabulary remains governed by existing lifecycle rules.

## 6. Persistence and reliability requirements

- Store world coordinates, not viewport-relative pixel positions.
- Store layout independently for each Workspace.
- Preserve manual-anchor state across reloads.
- Use debounced periodic writes while the simulation is active and a final save after settling or user interaction.
- Do not rely only on browser unload events for durability; periodic persistence is the primary protection against abrupt closure.
- Use a monotonic revision/version or equivalent concurrency guard so late responses cannot overwrite a newer layout.
- Make retries safe and idempotent.
- Keep a local in-memory/current-session state responsive while saving; surface recoverable save errors without discarding the visible layout.
- Define exact cleanup behavior for deleted SenseNodes, Clusters, Workspaces, and Users in the approved schema design.

## 7. Security, cost, and platform constraints

- Backend authorization must validate the authenticated User and Workspace ownership for every read/write.
- Database constraints should enforce ownership wherever practical; frontend filtering is not a security boundary.
- Preserve the Modular Monolith architecture, React/TypeScript frontend, NestJS API, Prisma/PostgreSQL persistence, and Cloudflare Workers Static Assets production hosting.
- Do not move production hosting to Cloudflare Pages.
- Prefer existing dependencies and free-tier-compatible approaches. No mandatory payment card, automatic billing, pay-as-you-go, paid upgrade, or paid fallback.
- Do not enable Gemini or change AI provider settings as part of Spatial Workspace.
- Production migration, backfill, resource provisioning, credential changes, and deployment require separate explicit owner approval.

## 8. Testing and acceptance matrix

| Area | Required evidence |
|---|---|
| Workspace isolation | Two Workspaces retain different positions for the same canonical Node. |
| Restore | Reopening a Workspace restores its own positions and anchors. |
| Initial placement | Newly visible Nodes receive positions without moving existing anchors. |
| Manual anchor | A dropped Node/Cluster remains fixed during later physics settling. |
| Relationships | Related Nodes respond according to the approved hybrid model. |
| Unrelated Nodes | Remain fixed except when collision risk requires movement. |
| Collision | Movable objects resolve overlaps without silently moving fixed anchors. |
| Cluster | Group dragging preserves canonical membership and supports controlled internal adjustment. |
| Physics lifecycle | Engine runs during interaction/settling and sleeps after stability. |
| Persistence | Periodic/final saves survive reload; retry and stale-save protections work. |
| Deletion | Removed Workspace/entity layout metadata is cleaned without deleting unrelated canonical data. |
| Semantic safety | Before/after canonical relationship snapshots are identical for pure layout operations. |
| Security | Cross-user and cross-Workspace layout access is rejected. |
| Accessibility | Touch, keyboard alternatives and visible focus are checked; Graph motion is controlled by its explicit Animation setting. |
| Performance | Profiling is performed on owner-agreed graph sizes and representative devices. |

## 9. Remaining architecture decisions — later phases

The architecture proposal identifies, but does not silently decide, the following:

- Cluster visual representation and behavior for nested or overlapping Cluster memberships.
- Whether anchor release/reset interaction is included in a later phase.
- Exact Cluster visual representation and behavior for nested or overlapping Cluster memberships.
- Relationship force weighting and how different Bond types influence attraction.
- Collision bounds, damping, settling thresholds, and bounce parameters.
- Conflict behavior when the same Workspace layout is edited in multiple tabs/devices.
- Agreed performance test sizes and measurable frame/save budgets.
- Exact interaction/accessibility details and performance budgets after the canvas baseline is implemented.

The owner has resolved the PR #144 choices listed below. Remaining items are deferred to their corresponding later phases and must be resolved before those phases implement them.

## 10. Proposed PR sequence

| PR | Proposed scope | Gate |
|---|---|---|
| #143 | Documentation: 2.0.2 roadmap and architecture proposal | Owner architecture review |
| #144 | Phase B + C: Workspace Layout Persistence + Spatial Canvas | Owner-approved schema/renderer/camera decisions and exact-head CI |
| #145 | Phase D + E: Relationship/Physics Engine + Animation/Performance | Deterministic physics, anchor safety and frame lifecycle; the Graph-specific reduced-motion behavior was later superseded by PR #152 |
| #146 | Phase F: Integration and Acceptance | PostgreSQL-backed HTTP acceptance, semantic non-mutation, regression matrix and owner review |

Numbers after #143 are planning placeholders and must be checked against GitHub before creating each PR. Work remains one PR at a time.

## 11. Current implementation status

- Phase A documentation baseline: PR #143 merged.
- Phase B + C: PR #144 merged at `835e41e844260d381484b35b49af3a6f92b4553d`; exact-head CI passed.
- Phase D + E: PR #145 merged at `2de0d3acfdc3effdc4ce5b5112c38266efb03e28`; exact-head CI passed on `42838c4b01b9298bfb16dcca2835bf1ae9cf8697`.
- Phase F: PR #146 merged at de5c39e64a3e9298d9e47cda5672ee64a578f844; exact-head CI passed before merge.

- Version 2.0.2 and the six core behavior decisions are owner-approved.
- PR #144 is authorized to implement Phase B + C using the approved two-table schema, existing inline SVG renderer, and transient camera Pan/Zoom.
- A migration may be included in the PR but must not be applied to production without separate explicit approval.
- No merge, deployment, production data operation, paid service, billing change, or Gemini activation is authorized.


### Phase D+E implementation decisions — owner approved for PR #145

The owner approved a combined Phase D + E implementation in PR #145 with these rules:

- SIMILARITY MeaningBonds attract visible endpoints, scaled by the existing 0–100 Strength value. ANTONYM Bonds are display-only and never contribute physics forces.
- Visible WordformBonds provide a weaker secondary attraction than SIMILARITY Bonds.
- Collision avoidance operates on visible Node bounds. Only unanchored objects may be displaced; fixed anchors remain authoritative even when two anchors overlap.
- Cluster group intent is preserved; already-anchored members do not move. Nested Clusters remain distinct and overlapping memberships remain valid.
- The simulation uses bounded requestAnimationFrame steps, damping and velocity limits, and sleeps after stable frames. It wakes only for relevant interaction or graph changes.
- React state is not updated for every physics frame. Visual transforms are updated imperatively during animation, then committed/coalesced for layout persistence. Existing batch layout API remains the only persistence path.
- The Graph Animation setting controls bounce/animated settling and overrides the OS prefers-reduced-motion preference; when disabled, the simulation still computes the final spatial result without animated settling.

Initial physical constants must be centralized, documented as tunable implementation defaults, and covered by deterministic tests; they must not be scattered through the renderer. This approval does not include Phase F full integration/acceptance, production migration/deployment, or production rollout.


## 8. Post-Phase-F hotfix — Graph interaction and background (#147)

**Status:** PR #147 merged at c50934f857fcf609dff4e61fb07755ce13b01590; exact-head CI passed. Owner-reported regressions are being corrected in PR #148.

### 8.1 Canvas navigation
- Provide a reliable, explicit background-pan gesture independent of Node/Cluster dragging.
- Camera movement remains ephemeral and must never rewrite Workspace world coordinates.
- Keep the complete graph reachable after objects move beyond the initial viewport; use pan/zoom rather than silently clipping or resetting saved Node positions.
- Preserve pointer capture, touch support, keyboard alternatives, and Focus Mode behavior.

### 8.2 Live relationship movement during Node drag
- Start/wake the physics simulation when a Sense Node drag begins, not only after pointer release.
- The dragged Node follows the pointer as a direct fixed target for the duration of the gesture.
- Visible SIMILARITY-connected Nodes respond continuously while the pointer moves. Wordform attraction remains weaker and follows the existing engine rules.
- ANTONYM remains display-only. Unrelated Nodes remain stationary unless collision risk requires movement.
- Animate Node and edge movement through the existing bounded requestAnimationFrame lifecycle; do not run an unbounded loop or persist every frame.
- On pointer release, preserve the dragged Node as an anchor, allow connected unanchored Nodes to settle, then perform periodic/final Workspace layout saves. The Graph Animation setting controls whether settling is animated.

### 8.3 Graph Background
- Add a Graph Background section in the existing Graph Settings overlay.
- Reuse the existing Media System's published BACKGROUND library and personal uploads; retain JPEG/PNG/WebP validation, 4 MB per-image limit, account quota, signed read delivery and transfer-budget protections.
- Scope key GRAPH_CANVAS is the shared default for all Workspaces. A Workspace-specific `GRAPH_CANVAS:<workspaceId>` preference is an override for one owned Workspace.
- Resolve the selected Workspace override first, then fall back to shared GRAPH_CANVAS. Removing the Workspace override restores inheritance.
- Apply the image only to the Graph canvas surface; do not alter vocabulary page/panel backgrounds.
- No new MediaAsset table, storage provider, paid service, or production migration is intended. Validate Workspace ownership server-side when reading/writing a Workspace-specific preference.

### 8.4 Acceptance
- Pan can be initiated reliably from empty canvas space without accidentally dragging a Node/Cluster; Nodes can be brought back into view after being moved far away.
- While dragging Node A, a visible movable Node B connected by SIMILARITY visibly begins moving before A is released; B settles smoothly afterward.
- Existing fixed anchors remain fixed; unrelated Nodes remain fixed except collision handling; ANTONYM does not drive motion.
- Shared Graph background appears in every Workspace unless that Workspace has its own override; removing the override falls back to shared background.
- Library selection and personal upload both work; unauthorized Workspace IDs and foreign media assets are rejected.
- Layout and background changes preserve canonical lexical records and relationships.
- Exact-head CI must pass before owner review. Merge and production deployment remain owner-controlled and separately gated.


## 9. Corrective hotfix #148 — Custom Background visibility and pointer drag reliability

**Merged in PR #148** at e3e5df344f461164b49529c7e5a1a9ac309da06f; exact-head PR and push CI passed.

- Present **Custom Background** as a distinct, explicit section in Graph Settings, separate from the system Background Library. The upload control must be immediately visible and clearly named.
- Make library and personal-upload loading states/errors visible rather than leaving an empty/ambiguous gallery.
- Track active pointer gestures at the window level (with pointer identity checks) so moving outside the SVG or browser touch-capture changes cannot silently stop a drag.
- Convert client coordinates through the SVG screen transformation matrix, with a safe fallback, to preserve accurate movement under mobile scaling and scrolling.
- Preserve live relationship physics, fixed anchors, collision rules, unrelated-node stability, the explicit Graph Animation setting and Workspace-scoped layout persistence.
- No new schema, API contract, storage provider, paid service or canonical vocabulary mutation.
- Acceptance: desktop mouse and mobile touch can drag each Node and Cluster; pan only begins on empty canvas; Custom Background upload is visibly separate from the system library; both all-Workspace and selected-Workspace scopes remain available.


## 10. Graph layout reliability hotfix #149

**Status:** Merged in PR #149 at 7b89035a48998141524cd103402845191f3947cd; final head ba756c3c9cc7a93b54a1f5bf87d1d1d9ac0fe9f3; exact-head PR/push CI passed (54 files / 369 tests). Preview success was reported; production deployment was not established.

### 10.1 Correctness and lifecycle
- Ignore click-only pointer gestures. Do not create a Node/Cluster layout entry unless a real drag produced finite `x` and `y`.
- Filter outgoing layout payloads against current Workspace-visible Node and Cluster identities so deleted or filtered entities cannot invalidate the entire batch.
- On Workspace changes, flush only the previously loaded Workspace, cancel its animation frame and pointer listeners, clear its layout state, and reject stale callbacks. A failed layout load must leave saving and physics disabled until a successful load/retry.
- Register wheel zoom with a native `{ passive: false }` listener and clean it up on unmount.
- Keep status/error messages visible above Settings content when the overlay is open.

### 10.2 Refresh and anchor controls
- Coalesce `focus` and `visibilitychange` events into one silent refresh.
- Preserve the current canvas while refreshing. Replace graph data only when its content differs; restart physics only after an actual graph-data change.
- Provide an explicit Unpin action for an anchored Node and a Reset layout action that clears manual anchors and restores deterministic initial positions.
- A click alone never sets `isAnchor`; only a completed drag does.

### 10.3 Persistence performance
- Compare current layout with the last acknowledged layout and submit only changed, currently visible entries.
- Batch Node upserts and Cluster upserts into at most one SQL statement per entity type inside the existing transaction, preserving revision guards and ownership/projection validation.
- Keep the API's 1000-entry validation limit and the existing Workspace-scoped layout contract.

### 10.4 Required regression coverage
- Click-only Node/Cluster gestures do not persist or anchor; real drags always produce finite coordinates.
- Deleted/filtered Node and Cluster IDs are omitted from payloads.
- Workspace-switch cancellation prevents stale RAF writes; failed layout loads cannot trigger autosave.
- Native wheel listener is non-passive and removed during cleanup.
- Equal graph snapshots do not restart physics; refresh event bursts result in one refresh.
- Unpin clears anchor state; Reset layout restores initial positions and clears anchors.
- Changed-only payload generation omits unchanged entries.
- API tests prove multiple Node/Cluster rows are written using bounded batch statements while stale revision protection remains.


## PR #149 owner review follow-up — 27 December 2026

PR #149 merged these lifecycle and safety corrections; final-head component regression tests and exact-head CI passed:

- The SVG's native non-passive wheel listener is attached and removed by the SVG callback-ref lifecycle. It must survive initial conditional mount, same-height graphs, graph refresh, Bond creation, and CEFR filter remount.
- A Workspace switch and component unmount capture the departing Workspace's own visible Node/Cluster IDs and latest layout. A final flush arriving during an in-flight request is queued and eventually sent for the correct Workspace.
- Stale-revision responses reconcile local coordinates, anchor state, and revision from the server. An unchanged rejected payload must not trigger an immediate retry loop or continue retrying after leaving Graph.
- Reset layout requires an explicit confirmation step before clearing manual positions.

Component-level tests cover SVG listener lifecycle, queued Workspace flushes, unmount flush, stale-revision reconciliation/no retry, and Reset confirmation. Final head ba756c3c9cc7a93b54a1f5bf87d1d1d9ac0fe9f3; PR workflow #52045582980 and push workflow #52045581804 passed. Vitest: 54 files / 369 tests, including 5 GraphWorkspace component tests. PR is merged; preview success does not establish production deployment.


## 11. Graph Background database constraint corrective hotfix

**Status:** Merged in PR #150 at f7b3602c142d03262513955ea9a0cf6127e6e516; exact-head push and pull-request CI passed.

- Preserve the existing application contract: shared Graph background key `GRAPH_CANVAS` and Workspace override key `GRAPH_CANVAS:<workspace UUID>`, both under `BackgroundScope.WORKSPACE`.
- Add a new forward-only migration widening `BackgroundPreference_scope_key_check`. Do not modify the historical migration that introduced the narrower check.
- Real PostgreSQL verification must prove both supported keys can be inserted and malformed Graph Canvas keys are rejected; Prisma-mocked unit tests alone are not sufficient.
- If a Graph background upload completes but saving its preference fails, clean up the uploaded asset using the authenticated media deletion lifecycle. Surface the asset ID and an explicit cleanup warning if deletion cannot be confirmed. Never delete the asset after preference save has succeeded merely because a later refresh failed.
- Keep all existing Workspace ownership checks, Media System safeguards and semantic-data boundaries unchanged.


### PR #150 implementation record

- New additive migration allows shared `GRAPH_CANVAS` and valid `GRAPH_CANVAS:<uuid>` keys under WORKSPACE scope; historical migrations remain unchanged.
- PostgreSQL constraint verification now proves both valid forms are accepted and malformed UUID keys are rejected; temporary fixture rows are cleaned up.
- Failed preference persistence after completed upload queues asset deletion through the existing Media API. The UI reports cleanup outcome and asset ID if cleanup is unconfirmed; post-save refresh errors do not delete the asset.
- Focused helper tests cover success and both cleanup outcomes. Final implementation head e65db4ca92d69360b20dea337530e9327f191587; exact-head push workflow #52050437972 and PR workflow #52050442205 passed. Merge is complete; production migration/deployment remain separately approval-gated.

## 12. PR #151 — drag transform and nearby spring correction

**Status:** Merged at 05cfc14c845cc660e6422e932ee48404a60f3f8d (implementation head 8b03ec128d47ff2ab3e7ec1a3e3e8e3ca43ada72).

- Reapply live physics transforms before paint after React renders, preventing autosave/render jumps.
- Preserve the pointer grab offset for both Nodes and Cluster labels.
- Strengthen and average link springs; limit drag influence to the two-hop neighbourhood.
- Use the current arrangement as the drag-time rest length.
- Verification boundary: the PR description reports 14 local spatial-physics tests using a minimal Vitest stand-in; it explicitly says component tests, typecheck, build and browser testing were not run locally.

## 13. PR #152 — explicit Graph Animation preference

**Status:** Merged at e85ce2c63add15ba4fc269a270c51110a0ad64ad (implementation head 41a6a906a30bd51ef9bc77a64277c94442cf633a); exact-head PR workflow #52085016823 passed.

- Graph Animation is on by default, even when the OS requests reduced motion.
- The Graph Settings Animation checkbox turns animation off; with animation disabled, physics computes final positions without animated settling.
- The preference is stored per browser in localStorage key lexigraph.graph.animation, values on and off.
- This supersedes earlier Graph-specific reduced-motion requirements. It does not waive accessibility requirements elsewhere in the application.
- The PR description states it was not tried in a browser.

## 14. PR #153 — related Nodes follow the drag direction

**Status:** Merged at eaeb7fe2bce7e82e442c2b5b967fddc2ddc86cf6 (implementation head f09abcb7effd08ddfe93fddd20e344905e03ed50); exact-head PR workflow #52087127373 passed.

- Drag start stores each body's home position and each link's relative offset.
- Linked movable Nodes follow the dragged Node's direction while a weak home spring limits displacement.
- Similarity strength controls following strength; Wordform is weaker; unrelated and pinned Nodes remain still.
- Chromium production-build measurements used a mocked API and are not production browser acceptance.

## 15. Mobile Graph Interaction — implementation scope (27 December 2026)

**Requested scope:** implement the Mobile Interaction portion of the owner's 27 December report.

### Approved interaction contract
- Two-finger pinch zoom, anchored to the moving midpoint of the two touch pointers.
- One-finger pan on empty canvas; one-finger Node/Cluster drag remains distinct. Starting a second touch transitions the current gesture into pinch and must not accidentally persist a partial drag as a new anchor.
- Camera controls use touch targets at least 44 × 44 CSS px and remain available in Focus Mode, outside the Graph Legend.
- Preserve desktop non-passive wheel zoom and current desktop interaction behavior.
- Camera transforms remain ephemeral; do not add camera persistence or alter Workspace layout APIs.

### Acceptance
- Test pinch scale limits, midpoint anchoring, pointer cancellation/release, and one-finger gesture separation.
- Test that camera controls remain rendered in Focus Mode and have adequate touch target sizing.
- Verify on a real mobile browser/device when available. Automated CI and desktop browser emulation are not equivalent to physical-device acceptance.
- No API, schema, migration, canonical vocabulary, semantic relationship, or physics changes.


### PR #155 implementation and CI status

PR #155 merged at `4bebe8308817d592ee2b6bd5af2ccf882be78154`. Exact-head push workflow #52102712654 passed on `3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc`: 56 test files / 383 tests, 2 additional acceptance files / 5 tests, frontend/backend typechecks and builds, PostgreSQL/HTTP acceptance and dependency audit. Real physical-device testing remains pending.


## 16. PR #156 — Graph Drag Propagation and temporary anchor disablement

**Status:** PR #156 is open; exact-head CI passed on `ee3ac7e7f30315cb027d549b1db01f5684a98751`. It is not merged or deployed; implementation is based on main `4bebe8308817d592ee2b6bd5af2ccf882be78154`.

### 16.1 Propagation graph
- Propagation is unlimited across the full connected component of the dragged SenseNode; no hop cap.
- Eligible edges are visible SIMILARITY MeaningBonds, their SPECIFICITY directional attributes, and visible Wordform Bonds. ANTONYM Bonds and Cluster membership never transmit drag force.
- A SPECIFICITY attribute is metadata on a MeaningBond, not a standalone database relationship. To preserve the Antonym display-only rule, directional SPECIFICITY weighting is applied only to SIMILARITY MeaningBonds.
- For a bond whose A endpoint is more specific than B, A→B is the stronger direction and B→A the weaker direction. A_LESS_THAN_B reverses that orientation; equality or missing Specificity metadata is symmetric.
- Each path multiplies its per-edge relationship weight by a distance attenuation factor. The attenuation constant is a centralized, tunable implementation default, not a new immutable product rule.
- Cycles and multiple routes are deduplicated by retaining the strongest cumulative path weight per reachable SenseNode. Each target receives one effective drag-follow spring.

### 16.2 Wordform expansion
- Every visible SenseNode of WordProfile A is connected to every visible SenseNode of WordProfile B for a Wordform Bond between those profiles.
- The graph projection remains Workspace-scoped; hidden/excluded senses are not introduced by propagation.

### 16.3 Temporary anchor disablement
- Disable Node and Cluster pin/anchor behavior across the Graph while this experiment is active.
- Ignore persisted `isAnchor` flags in runtime physics and collision handling.
- Do not create anchors when a Node or Cluster is dragged or when a Node is repositioned by keyboard.
- Preserve previously persisted anchor flags unchanged while coordinates are updated; this permits restoring pin behavior later without losing historical flags.
- The actively dragged Node is a temporary kinematic target during the pointer gesture only; it is not persisted as an anchor.

### 16.4 Acceptance
- Propagation reaches Nodes beyond two hops and across cycles without duplicate force accumulation.
- Distance attenuation is monotonic; farther path targets receive weaker effective force.
- Specificity direction changes force magnitude correctly in both orientations.
- Wordform connects every visible sense pair across the linked WordProfiles.
- Antonym and Cluster membership never create propagation paths.
- Existing anchor flags do not constrain runtime movement and remain unchanged after saving; no new anchor flags are created.
- Animation on/off paths produce equivalent final spatial behavior; Workspace persistence, pointer tracking, collision handling, and canonical semantic data invariants remain intact.
- No API/schema/migration, production data operation, or deployment.


## 17. Graph Navigation and Focus Mode follow-up — owner-approved (28 December 2026)

This section supersedes earlier transient-camera and mobile-only interaction contracts where they conflict.

### 17.1 Navigation
- Desktop: left-button drag on empty canvas pans; mouse wheel zooms.
- Mobile: one-finger drag on empty canvas pans; two-finger pinch simultaneously zooms and pans.
- Node and Cluster dragging remain independent. Pointer-count transitions must rebase gesture state without camera jumps or accidental object-drag commits.
- Pan is unbounded on X/Y. No graph-bound clamping, auto-recenter or automatic fit after Pan. Zoom remains 0.45–3.

### 17.2 Camera lifecycle
- Persist camera X/Y/scale independently per Workspace; restore on open and save the departing Workspace on switch/leave.
- Full Reset Camera sets { x: 0, y: 0, scale: 1 } and persists for the active Workspace. It is distinct from destructive Reset layout and cannot change Node/Cluster world coordinates.
- Fit to Graph is a separate explicit command only.
- Camera persistence is new beyond Node/Cluster layout persistence. A future design must define Workspace-owned storage/API and migration impact; this update does not preselect schema or endpoint shape.

### 17.3 Focus Mode
- Fill the browser content viewport (100vw × 100vh), excluding browser chrome and OS UI.
- Remove ordinary page-container constraints and page-level blank space/scrolling beneath the canvas.
- Keep floating Zoom In, Zoom Out, Reset Camera and Exit Focus Mode controls accessible.
- Entering Focus Mode must not reposition Nodes/Clusters or implicitly fit/reset the camera.

### 17.4 Observed defects and acceptance
- Desktop empty-canvas left-drag currently fails to pan in the reported environment.
- Mobile camera pan/zoom/navigation currently fails in the reported environment despite PR #155 being merged; physical-device acceptance is not established.
- Focus Mode canvas is shorter than the browser viewport and leaves a large blank region below.
- These are symptoms only; root causes remain unverified.
- Acceptance: desktop Pan/Zoom; mobile one-finger Pan and two-finger Pinch+Pan including pointer transitions; Workspace camera save/restore isolation; Full Reset persistence; explicit-only Fit to Graph; full-height Focus Mode; regression proof that camera operations do not mutate Node/Cluster world positions or semantic data.


### 17.5 Implementation design gate

The owner has requested implementation. Before adding camera persistence, approve a Workspace-owned representation, API validation, concurrency/revision semantics, and client save/restore lifecycle. The documentation-only options analysis and recommendation are in [Graph Navigation and Workspace Camera Design](../technical/13_graph-navigation-camera-design.md). No schema, API or storage option is approved by this roadmap update. After approval, deliver one implementation PR with desktop/mobile gesture regression tests, camera isolation tests, Focus Mode viewport tests, and camera-vs-layout non-mutation assertions.


## Graph Navigation — Workspace camera persistence (28 December 2026)

**Architecture approved:** Option B — a separate `WorkspaceGraphCamera` record keyed by `workspaceId`, with composite ownership relation to `Workspace(id,userId)` and cascade deletion. The camera record stores X/Y/scale, independent revision and timestamps. `GET /workspaces/:id/camera` returns a default `{x:0,y:0,scale:1,revision:0}` when no row exists. `PUT` uses atomic compare-and-swap; successful writes increment revision and stale writes return the authoritative camera in a conflict response.

The client restores camera on Workspace activation and saves camera changes independently from spatial layout. Full Reset and explicit Fit to Graph persist only camera values. Pan remains unbounded; zoom remains 0.45–3. Mobile one↔two pointer transitions rebase without jumps and Node/Cluster gestures remain exclusive. Focus Mode fills the browser content viewport. Camera changes must not alter Node/Cluster positions, anchor flags, layout revisions, or canonical lexical/semantic data.

PR #158 merged at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`; exact-head CI passed on `9ba1cbaab0f59d6cf3940ad795a980e15fc11609`. Focus Mode full-viewport sizing is implemented. Physical-device/browser acceptance, production migration/data operations and deployment remain separately gated.


## Graph physics release-bounce follow-up (28 December 2026)

The owner requested a conservative reduction of the excessive bounce/overshoot after releasing a dragged Node or Cluster. Tune post-release spring/collision response and residual momentum without changing the approved hybrid layout model, fixed-anchor behavior, Workspace persistence, or semantic data. Add deterministic regression coverage for the reduced settling response. This is an implementation request for a PR; production migration, deployment and merge remain separately approval-gated.


### Post-release bounce tuning — PR follow-up (29 December 2026)

After pointer release, apply a separate spring-force scale of 0.35 during settling to reduce the restoring/bounce response. Do not change live drag propagation, edge/path weights or the existing per-hop distance attenuation. Linked bodies respond through the existing spring equations. Residual velocity damping remains a separate control. Regression tests must prove that post-release force is reduced and live propagation weights remain unchanged.
