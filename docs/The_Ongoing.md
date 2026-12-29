# The Ongoing

**Updated at:** 29 December 2026  
**Version:** 2.0.2 — Graph Navigation PR #158 merged; Focus Mode viewport correction included; post-release spring-force tuning implemented in PR  
**Documented by:** The Grand Prophet

## Current major phase
**Backend Availability & Admin Diagnostics — A–H IMPLEMENTED AND MERGED. PR #166 merged at `3af5fc519c637c97b4bcdb4158d32aa782c9d0c8`; post-merge CI #2750 passed. Automated integration/security acceptance and Chromium desktop/mobile-viewport acceptance passed. Physical-device and additional-browser acceptance remain pending. Hotfix #167 merged into `main` at `07f23e1a67a137ad7f38eb587373ad9372a2bf06`. Hotfix #168 merged into main at `2fe5e37a24c19b94e9aed9a3e2a6eab9fae085ba`; it implements the separate Preview Button and PIN child page, image-first setup, and explicit PIN-secret readiness. Exact-head push workflow #2833 and PR workflow #2834 passed, including PostgreSQL-backed Admin Diagnostic E2E and Chromium acceptance. Hotfix #169 merged at `1cd15e8772e88c91174a5ea430caaa72a72d033f`; exact-head Lexigraph CI push run #2847 and PR run #2848 passed. Production migration, Render secret configuration and deployment remain separately approval-gated.

**Lexigraph 2.0 core — IMPLEMENTATION COMPLETE (A–G).** Multi-Workspace, TSV import, Vocabulary Packs and integration/acceptance are implemented and merged. Production migration/backfill and deployment remain separately approval-gated.

**UI Rework 2.0.1 — COMPLETE.** Phases A–F and Hotfixes #137–#142 are merged. PR #142 merged at 7cac9cb304eea6fedee92ce6a23d304a072ec7b7, closing the approved UI Rework scope. No further UI Rework work is active.

## Current sub-phase
**Lexigraph 2.0.2 — Spatial Workspace.** Graph Navigation PR #158 is merged into `main` at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`. Exact-head CI passed on implementation head `9ba1cbaab0f59d6cf3940ad795a980e15fc11609`. Per-Workspace camera persistence, gesture transitions, Reset/Fit controls, and Focus Mode full-viewport sizing are implemented. Physical mobile-device acceptance, browser-level Focus Mode acceptance, production migration/deployment and production testing remain pending.

The product direction is a Workspace-scoped spatial canvas where Meaning Nodes and Clusters can be freely positioned, related elements respond through a hybrid relationship/physics system, motion settles and sleeps when stable, and each Workspace restores its own saved layout.

Six owner-approved behavior decisions are binding:
1. Hybrid relationship-based + physics-based automatic repositioning.
2. Hybrid Cluster dragging.
3. Unrelated Nodes remain fixed unless collision risk requires movement.
4. Physics runs during interaction/settling and sleeps after stability.
5. Persist periodically during simulation and save the final state, with debouncing and safe flushes.
6. A manually dragged object becomes a fixed anchor after drop.

The authoritative 2.0.2 documents are the [Spatial Workspace roadmap](roadmap/06_spatial-workspace.md) and [Spatial Workspace architecture](technical/12_spatial-workspace-architecture.md). On 26 December 2026, the owner approved the PR #144 implementation decisions for typed per-Workspace position tables, extension of the existing inline SVG renderer, and non-persistent camera Pan/Zoom. PR #144 combines Phase B (Workspace Layout Persistence) and Phase C (Spatial Canvas).

## Next approved milestone — UI Building Module\n\n**Phase A — Architecture & Documentation is in progress as a docs-only workstream** on branch `docs/ui-building-module-phase-a`. The product direction and major design decisions have been recorded in `docs/Technical/UI Building Module/` and `docs/roadmap/08_ui-building-module.md`. The documentation PR is pending review. No UI Building Module runtime code, API, schema, migration, production operation or deployment is authorized.\n\n## Scope and binding decisions
- One canonical personal Word Database per User; WordProfiles and SenseNodes are never cloned per Workspace.
- Every User has exactly one Default Workspace. It is created automatically as part of account creation or a safe compatibility/backfill path for existing accounts.
- Users may create additional Workspaces and rename Workspaces they own. Workspace ownership is immutable.
- A User must always retain a Default Workspace; deleting the current Default Workspace is not allowed.
- One WordProfile represents one lexical item across all POS-specific SenseNodes.
- Workspace membership Option C: adding a WordProfile defaults to ALL senses; users may customize to CUSTOM selected senses. ALL includes future senses; CUSTOM does not silently include them.
- Removing Workspace membership or deleting a non-default Workspace never deletes canonical vocabulary.
- Bulk import uses TSV, one row per SenseNode. Unknown valid words are created as canonical WordProfiles/SenseNodes on explicit commit (Option A), after preview and validation.
- Strict mapping must work without Gemini; ambiguous mappings require review. Do not fabricate missing required Vietnamese meanings or overwrite user-authored data silently.
- Curated Vocabulary Pack Option 1: Add to Workspace is the primary workflow, reusing canonical records.
- Gemini remains disabled. No API key, Render setting, production deployment, paid provider, or billing setting may be changed by this work.
- No production migration, data backfill, destructive operation, or deployment without separate explicit owner approval.

## Current Graph status — PRs #147–#155

All Graph interaction, layout, background, drag-physics, mobile-camera hotfixes #147–#155 and Graph Navigation PR #158 are merged.

- **PR #147 — Graph interaction and background:** canvas pan, live relationship response during Node drag, shared and Workspace-specific Graph backgrounds, system-library selection and personal uploads.
- **PR #148 — pointer/background correction:** explicit Custom Background section and reliable Node/Cluster pointer tracking with SVG coordinate conversion.
- **PR #149 — layout reliability:** click-vs-drag correctness, Workspace projection filtering and isolation, wheel listener lifecycle, refresh stability, Unpin/Reset controls, changed-only saves, batched API upserts, queued final flushes and stale-revision reconciliation.
- **PR #150 — background persistence:** additive PostgreSQL constraint migration for GRAPH_CANVAS and GRAPH_CANVAS:<UUID>; real PostgreSQL checks; cleanup through the authenticated Media API when preference persistence fails after upload.
- **PR #151 — drag stability:** fixes autosave/render transform jumps and pointer grab-offset jumps; stiffens/averages springs and limits drag influence to the nearby two-hop neighbourhood.
- **PR #152 — Animation preference:** Graph animation is on by default even when the OS requests reduced motion. The Graph Settings Animation checkbox turns it off and persists the choice per browser.
- **PR #153 — directional related-Node following:** while a Node is dragged, linked movable Nodes follow its movement direction through relative-position springs and a weak return-to-home spring. Similarity strength controls following strength; Wordform follows more weakly. Unrelated and pinned Nodes remain still.
- **PR #155 — Mobile Graph Interaction:** adds two-finger pinch zoom, reliable one-finger empty-canvas pan, distinct Node/Cluster drag handling, and larger camera controls visible in Focus Mode. Camera state remains ephemeral. Exact-head CI passed; physical-device verification remains pending.

The Graph Animation preference is stored in browser localStorage under lexigraph.graph.animation (on/off). This is a browser-local presentation preference, not a server or Workspace setting.

All spatial positions, anchors, simulation state, and Graph backgrounds remain presentation metadata. They must never mutate canonical WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, or ClusterMemberships. Production migrations, data operations, and deployments remain separately approval-gated.
- **PR #158 — Graph Navigation and Workspace camera:** merged at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`; adds per-Workspace camera persistence, seamless mobile pointer transitions, Reset/Fit controls, and full Browser Viewport Focus Mode. Exact-head CI passed; physical-device and production acceptance remain pending.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [Lexigraph 2.0.2 Spatial Workspace Roadmap](roadmap/06_spatial-workspace.md)
- [Spatial Workspace Architecture Proposal](technical/12_spatial-workspace-architecture.md)
- [UI Rework 2.0.1 Roadmap](roadmap/03_ui-rework.md)
- [2.0-B Schema and Migration Design](technical/03_lexigraph-2.0-b_schema-design.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **PR #169 — Availability gear motion policy (29 December 2026):** merged at `1cd15e8772e88c91174a5ea430caaa72a72d033f`; exact-head Lexigraph CI push run #2847 and PR run #2848 passed. Gear rotation continues under `prefers-reduced-motion` in every non-READY state; READY remains static and ERROR rotates faster. Decorative smoke still respects reduced-motion. No production deployment is claimed.\n- **PR #158 — Graph Navigation and Workspace camera (28 December 2026):** merged at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`; exact-head CI passed on `9ba1cbaab0f59d6cf3940ad795a980e15fc11609` (56 files / 395 tests). Includes Workspace camera persistence, gesture transition fixes, Reset/Fit controls and full-viewport Focus Mode sizing. No production migration or deployment; physical-device acceptance remains pending.
- **PR #149 — Graph layout reliability (27 December 2026):** Merged at `7b89035a48998141524cd103402845191f3947cd`; final implementation head `ba756c3c9cc7a93b54a1f5bf87d1d1d9ac0fe9f3`. Exact-head PR workflow #52045582980 and push workflow #52045581804 passed. Vitest: 54 files / 369 tests, including 5 GraphWorkspace component tests; frontend/backend typechecks and builds, Prisma migration checks, PostgreSQL/HTTP acceptance and dependency audit passed. Preview success was reported; production deployment was not established.
- **PR #148 — Graph custom-background and pointer-drag corrective hotfix (27 December 2026):** Merged at e3e5df344f461164b49529c7e5a1a9ac309da06f; exact-head CI passed on 0a71547ff2e958490222d53e16a8bbd3e5e9aa45. Preview was deployed; production deployment was not verified.
- **PR #147 — Graph interaction and background (26 December 2026):** Merged at c50934f857fcf609dff4e61fb07755ce13b01590; exact-head CI passed on 8508e4147012f3cfbaf390a6e3d2dfcef5c62365. PR comment confirms Cloudflare Preview deployment only; production deployment not verified.
- **Hotfix #147 — Graph interaction and background (26 December 2026):** Owner authorized implementation of reliable canvas pan, live relationship movement during Node drag with animation, and Graph background selection/upload with all-Workspace and selected-Workspace scopes. PR #147 is merged. Its Cloudflare PR comment confirms a preview deployment, not a production deployment. PR #148 is the current corrective hotfix; no production deployment is authorized by this work.
- **PR #144 — Phase B + C implementation authorized (26 December 2026):** Owner approved separate `WorkspaceNodePosition` and `WorkspaceClusterPosition` tables, extension of the existing inline SVG renderer, and ephemeral (non-persisted) camera Pan/Zoom. Authorization covers implementation and a migration file in the PR only; it does not authorize production migration, deployment, or merge.
- **PR #142 — Graph Focus Mode takeover:** Merged at 7cac9cb304eea6fedee92ce6a23d304a072ec7b7. Focus Mode takes over the full viewport; only Exit Focus Mode remains visible; Selected Meaning / Same Word Connection and graph-selection Cluster creation controls are temporarily removed. Existing Cluster records and membership management remain.
- **Lexigraph 2.0.2 opened — 26 December 2026:** Owner approved the Spatial Workspace milestone and its six core behavior decisions. PR #143 is documentation-only: roadmap, architecture proposal, owner decision index, ongoing status, and UI Rework closure reconciliation.


- **Hotfix #141 — Sense editorial layout:** Vietnamese meaning stands alone in a larger editorial typeface, separated from right-aligned POS/Pronunciation/CEFR metadata; strengthen the WordProfile/Sense divider and Sense card border. Implemented on branch `hotfix/sense-editorial-layout-pr141`; implementation commit `112e483e520072a253dcd975559b43b33af81666`; exact-head CI pending.
- **Hotfix #140 — WordProfile spacing and Sense alignment:** Reduce excessive vertical whitespace above/between WordProfile sections; align Sense index, POS and Vietnamese meaning into one balanced row; strengthen supporting Sense details and expanded content so they are readable and visually anchored. Implemented on branch `hotfix/vocabulary-workspace-spacing-sense-alignment-pr140`; implementation commit `80aa1eaa0f470d65077140d8e95940e22cdb7a0a`; exact-head CI pending.
- **Hotfix #139 — WordProfile header and Sense hierarchy refinement:** Implemented on branch `hotfix/vocabulary-profile-header-senses-pr139`; bottom Profile Information panel removed, pronunciation/CEFR moved into the top header, POS retained per Sense, Vietnamese meaning promoted above English definition with larger/highlighted styling. Implementation commit `883f139d3c8516299fab1dbe8a050c04bfe2c085`; exact-head CI pending.
- **Hotfix #137 — Vocabulary Workspace visual refinement:** Merged at `a25453aa44bef701e022ec9cee0b8a5b986cbd85`; exact-head CI run #51814633574 passed. This first visual refinement was superseded by the owner's more precise structural requirements in Hotfix #138.
- **PR #136 — UI Rework 2.0.1 Phase D+E+F:** Merged by owner on 25 December 2026. Delivered Word Workspace, Graph Settings overlay, Focus Mode integration, and “Map từ vựng” navigation label. Hotfix #137 is a follow-up visual refinement, not a replacement.
- **PR #134 — UI Rework 2.0.1 Phase A+B+C:** Source audit, Light-first semantic theme foundation, and six-destination primary navigation implemented; merged to `main` at `38bf25696bac83d16a58c3b9609ac2ee3685cc83`. Exact-head CI run #51771735546 passed on implementation commit `b94a7d589dc47c89d661e131c6c141dc24b41aff`. No schema/migration or production changes.
- **PR #136 — UI Rework 2.0.1 Phase D+E+F:** Merged by the owner on 25 December 2026. Delivered the Word Workspace, Graph Settings overlay, Focus Mode integration, and navigation label “Map từ vựng”.
- **UI Rework 2.0.1 planning — 25 December 2026:** Recorded the approved six-item left Navigation Bar, compact Word List + selected WordProfile workspace, single Workspace-selected Graph, Graph Settings Overlay with Quit, Focus Mode, and Light-first Hybrid visual direction. Documentation/planning only; implementation has not started.
- **PR #132 merge reconciliation — 25 December 2026:** PR #132 merged at `0354beeb76ba99a9e6ee2e6564155f09ba40876c`; exact-head CI passed on `454cd15fc123b36a21308b91ef86cda5979cd24a`. Corrected the earlier pending-review status.
- **2.0-F + 2.0-G — 25 December 2026:** PR #131 merged at `8078ff192c005d01076797262fd05c32c360051c`. Added versioned Vocabulary Packs, explicit preview/commit into a selected Workspace, and integration/acceptance coverage.
- **2.0-D + 2.0-E — 25 December 2026:** PR #130 merged at `a70c55004f3f973b41a94407fcb435191c1e144a`. Delivered the Workspace selector/management/membership UI, filtered graph projection, and strict TSV mapping/preview/commit with durable row provenance and idempotency.
- **2.0-C — 25 December 2026:** PR #129 merged. Added Prisma models, compatibility migration/backfill, atomic Default Workspace provisioning, owner-scoped Workspace APIs, ALL/CUSTOM database invariants, and induced graph projection. Production migration/deployment remain separately gated.
- **2.0-B — 25 December 2026:** Added the Workspace schema and migration design, including the composite Default Workspace pointer, ownership constraints, ALL/CUSTOM concurrency rules, account lifecycle, and backfill strategy. Subsequently approved as the implementation baseline for 2.0-C.
- **2.0 — 24 December 2026:** PR #124 merged; architecture baseline accepted. PR #125 finalized the automatically provisioned Default Workspace lifecycle. Started 2.0-B planning; no schema, code, migration, Gemini, or production changes.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.


**Hotfix #139 visual follow-up:** Refined light Appearance canvas to be slightly darker than the white Word List/WordProfile surfaces; brightened the inner Search, Word List and WordProfile surfaces in Navy mode. Pronunciation and CEFR metadata now render only when values exist; empty metadata is omitted instead of showing “Not added” / “Not assigned”.

- **PR #144 — Phase B + C merged (26 December 2026):** merge commit 835e41e844260d381484b35b49af3a6f92b4553d; exact-head CI passed on 25ad9dc24e7c120325f6628c5bbd30ec4dd3ef2e. Production migration/deployment remain unperformed.
- **PR #145 — Phase D + E merged (26 December 2026):** merge commit `2de0d3acfdc3effdc4ce5b5112c38266efb03e28`; exact-head CI passed on `42838c4b01b9298bfb16dcca2835bf1ae9cf8697` (run #51958433599). Relationship physics, Cluster anchor-preserving movement, bounded animation lifecycle are now in `main`; PR #152 later superseded the OS reduced-motion behavior for Graph physics with an explicit Animation toggle. No production migration or deployment is implied.

- **Phase F — Integration and Acceptance (26 December 2026):** PR #146 merged at `de5c39e64a3e9298d9e47cda5672ee64a578f844`. PostgreSQL-backed HTTP acceptance covers independent Workspace layouts, ALL/CUSTOM projection, ownership, stale revisions, deletion cascades and canonical semantic non-mutation. Exact-head CI passed on `7ec7857415d1fc8c2f2dd84fa8a39a86ac236a17`. No production migration, data operation or deployment.


## PR #149 review follow-up — owner-approved corrections (27 December 2026)

**Final status:** Merged as PR #149 at `7b89035a48998141524cd103402845191f3947cd`. Final-head PR and push CI passed; 54 test files / 369 tests passed, including 5 GraphWorkspace component tests.

The owner requested four corrections before merge:

1. Attach the non-passive wheel listener to the actual SVG element through a callback ref, so listener installation follows SVG mount/unmount even when canvas height is unchanged or graph filters remount the SVG.
2. Make final Workspace flush independent of stale React closures. Capture visible Node/Cluster IDs and layout snapshots for the exact Workspace being flushed; queue flush snapshots while another layout request is in flight instead of dropping them.
3. Treat the server's returned positions and revisions as authoritative for stale submissions. Reconcile rejected records so the client does not immediately resubmit the same obsolete revision indefinitely; preserve newer local edits made while a request was in flight.
4. Require explicit confirmation before Reset layout clears manually arranged positions.

Component-level tests are required for wheel listener lifecycle, Workspace-switch/unmount flush with in-flight request queueing, and stale-revision response reconciliation. Helper-only tests are insufficient for these regressions.

No production deployment, production migration/data operation, canonical vocabulary mutation, or semantic relationship mutation occurred as part of PR #149.


## 2026-12-27 — Graph Background constraint hotfix implemented (PR #150)

- Owner identified that PR #147's Graph Background preferences use `GRAPH_CANVAS` and `GRAPH_CANVAS:<workspace UUID>` under `WORKSPACE` scope, while the existing database CHECK constraint only accepts `VOCABULARY`, `GRAPH`, and `IMPORT`. The application-level key validator already accepts the Graph Canvas keys, so PostgreSQL rejects preference persistence after upload.
- Approved scope for the corrective PR: add a new forward-only migration (do not edit historical migrations), extend the real-PostgreSQL constraint verification script to cover shared and UUID-scoped Graph Canvas keys plus invalid keys, and clean up a completed uploaded asset if preference persistence fails.
- Upload cleanup uses the existing authenticated `DELETE /media/assets/:assetId` lifecycle, which removes references and queues deletion; if cleanup itself fails, surface that the uploaded asset may remain and report its asset ID. No direct object-storage deletion from the browser.
- Implemented in PR #150. Final implementation head `e65db4ca92d69360b20dea337530e9327f191587`; merged at `f7b3602c142d03262513955ea9a0cf6127e6e516`. Exact-head push workflow #52050437972 and pull-request workflow #52050442205 passed. PostgreSQL constraint verification, migration synchronization, unit tests, typechecks, builds, PostgreSQL/HTTP acceptance, runtime readiness/CORS checks and dependency audit passed. Merge does not imply production migration or deployment.


## PR #150 — Graph Background constraint fix implemented

- **PR:** https://github.com/struczentv-hash/lexigraph-beta/pull/150
- Added forward-only migration `20261227000000_allow_graph_canvas_background_keys`; historical migration files remain unchanged.
- Added real PostgreSQL checks for shared `GRAPH_CANVAS`, UUID-scoped `GRAPH_CANVAS:<uuid>`, and rejection of malformed UUID keys (SQLSTATE `23514`). Test fixtures are cleaned up inside the verification transaction.
- Added a focused upload/persistence helper: when preference persistence fails after upload completion, the client calls the existing media asset DELETE endpoint. The UI distinguishes successful deletion queueing from unconfirmed cleanup and includes the asset ID in the latter case. A later gallery refresh failure does not trigger asset deletion.
- Added three unit tests for preference-save success, cleanup success, and cleanup failure. Exact-head PR and push CI passed; PR #150 is merged. No production migration or deployment is implied.


## 2026-12-27 — Graph drag and animation follow-ups merged

- **PR #151:** merged at `05cfc14c845cc660e6422e932ee48404a60f3f8d`; fixed drag-start and autosave/render jumps, preserved pointer grab offsets, strengthened nearby springs, and limited movement to the two-hop neighbourhood. The PR description explicitly notes that it was not tried in a browser.
- **PR #152:** merged at `e85ce2c63add15ba4fc269a270c51110a0ad64ad`; Graph Animation is on by default regardless of OS reduced-motion preference, with a browser-persisted Graph Settings toggle. Exact-head PR workflow #52085016823 passed. The PR description says it was not tried in a browser.
- **PR #153:** merged at `eaeb7fe2bce7e82e442c2b5b967fddc2ddc86cf6`; related Nodes follow the dragged Node's direction using relative offsets and a weak home spring. Similarity strength affects following; Wordform is weaker; unrelated and pinned Nodes remain still. Exact-head PR workflow #52087127373 passed. Chromium measurements used a production build with a mocked API; they are not production browser acceptance.


## PR #155 — Mobile Graph Interaction (merged)

Merged at `4bebe8308817d592ee2b6bd5af2ccf882be78154`. Exact-head push CI passed on `3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc` (56 test files / 383 tests, 2 acceptance files / 5 tests, typechecks/builds, PostgreSQL/HTTP acceptance and dependency audit). Physical-device verification remains pending.

## Current follow-up — Graph Drag Propagation (PR #156)

Owner-approved scope: unlimited propagation through Similarity MeaningBonds, directional SPECIFICITY attributes on eligible Similarity Bonds, and Wordform Bonds; distance attenuation; all visible senses of connected WordProfiles; deduplicated best-path force; Antonym and Cluster membership excluded. Temporarily disable all Graph pin/anchor behavior while preserving previously persisted anchor flags for later restoration. No API/schema/migration changes are intended. **PR #156 is merged** at `624dded2a17a86456d5b3b21e4663b6db8f02269`; exact-head CI passed on `ee3ac7e7f30315cb027d549b1db01f5684a98751`. No production deployment is implied.


## Graph Navigation and Focus Mode — owner-approved follow-up (28 December 2026)

- **Navigation:** HYBRID. Desktop: left-drag empty canvas to Pan; wheel to Zoom. Mobile: one-finger empty-canvas Pan; two-finger Pinch + Pan. Node/Cluster dragging remains distinct; one↔two-pointer transitions must not jump the camera.
- **Canvas:** Unlimited X/Y Pan; no graph bounds, automatic recenter or automatic fit. Existing zoom range remains 0.45–3.
- **Camera:** persistent Per-Workspace camera X/Y/zoom; restore on return and save when leaving/switching Workspace.
- **Reset Camera:** Full Reset to { x: 0, y: 0, scale: 1 }, persisted for the active Workspace; must not change Node/Cluster coordinates.
- **Fit to Graph:** explicit user action only.
- **Focus Mode:** full browser content viewport (100vw × 100vh), excluding browser chrome and OS UI.
- **Observed defects:** desktop empty-canvas drag does not Pan; mobile Pan/Zoom/navigation remains unusable in the reported environment; Focus Mode does not fill viewport height and leaves a large blank area. Symptoms are observed; root causes are unverified.


### Graph Navigation implementation gate

The owner has requested Graph Navigation implementation. Source audit confirms that the current client camera is reset to `{ x: 0, y: 0, scale: 1 }` on Workspace changes and is not persisted. The existing spatial layout API persists Node/Cluster positions only; those records must not be repurposed for camera state. The current Focus Mode stylesheet constrains the canvas height using viewport-minus-fixed-offset sizing. A separate documentation-first architecture proposal is recorded in [Graph Navigation and Workspace Camera Design](technical/13_graph-navigation-camera-design.md). Gesture and Focus Mode implementation may proceed only after the camera persistence design and API contract are approved; no production migration or deployment is included.


## Current Graph Navigation implementation — PR #158

Owner-approved architecture: Option B, a separate `WorkspaceGraphCamera` row per Workspace. PR #158 now contains the additive Prisma migration, authenticated camera read/write API with revision compare-and-swap, frontend Workspace camera restore/save, camera Reset/Fit controls, mobile pinch-to-pan pointer rebasing, and Focus Mode viewport sizing corrections. Implementation is complete in PR #158. Exact-head CI passed on `5b6fd6d005a778246e9c9b8fb1a1e7b5be5f9c0d` (56 test files / 395 tests, frontend and backend typechecks/builds, Prisma migration sync/apply, DB constraints, and Workspace camera HTTP acceptance). No production migration, merge, deployment, or physical-device acceptance is implied. Node/Cluster world-coordinate layout remains isolated from camera state.


## 2026-12-29 — Post-release Graph spring-force tuning (PR in review)

The owner clarified that the requested adjustment is specifically to reduce restoring/bounce force after a Node is released. The live drag-propagation force and its distance attenuation must remain unchanged. The implementation applies a separate post-release spring-force scale (0.35) to the active physics session only after pointer release, alongside the existing residual-velocity attenuation. This affects the linked bodies naturally through the existing spring equations; it does not rewrite propagation weights, edge construction, hop decay, or live drag response. Automated regression coverage compares live and post-release spring response and verifies propagation weights remain unchanged. No production operation or deployment.

## 2026-12-29 — Backend Availability and Admin Diagnostic Mode

**Documentation baseline opened — implementation not started.** Owner-approved Cold Start, WAITING, ERROR, Runtime Recovery, availability gear animation, and Admin Review Mode behavior are documented in [Backend Availability, Cold Start and Admin Diagnostics](technical/14_backend-availability.md).

The design extends the existing liveness/readiness architecture; it does not claim the structured readiness response contract is already implemented. Admin PIN security/lifecycle details, the exact runtime outage classifier, and hidden-entry visibility after READY remain pending design decisions. No runtime code, schema/migration, Render configuration, production operation, or deployment is included or authorized by this documentation milestone.


## Backend Availability & Admin Diagnostics — PR #161

The owner-approved behavior specification is recorded in [Backend Availability, Cold Start and Admin Diagnostics](technical/14_backend-availability.md). The phased delivery plan is [Lexigraph 2.0.2 — Backend Availability & Admin Diagnostics Roadmap](roadmap/07_backend-availability-admin-diagnostics.md). PR #161 is documentation-only; implementation has not started. Phases A–H are proposed delivery gates, not implementation authorization. The readiness schema, backend lifecycle, runtime outage classifier and Admin PIN security design remain pending; PIN implementation requires explicit owner approval of its security design. No production operation or deployment is authorized.


## Lexigraph 2.0.2 — Backend Availability (PR #162)

PR #162 implemented Phases A + B + C: structured readiness contract, backend initialization/readiness lifecycle, and frontend Cold Start. Exact-head GitHub Actions push run #2608 and pull-request run #2609 both passed on `d3f697a9faf70711d91dac768615c1586765ecf5`. The frontend enters the app only on valid HTTP 200 READY; transient failures remain WAITING and fatal ERROR requires the explicit structured backend code. Runtime Recovery (D), gear animation/smoke (E), Admin PIN security (F), Review Mode (G), and integration (H) remain outside PR #162. No production Render configuration, migration, data operation or deployment was performed.


## Lexigraph 2.0.2 — Backend Availability follow-up (PR #163)

PR #162 is merged into main at 7b9651f5834572abaa62296467e39f1ce61b4a65, implementing Phases A–C: structured readiness, backend lifecycle classification and frontend Cold Start.

PR #163 is the current implementation branch for:
- **Phase D — Runtime Recovery:** preserve the mounted application and displayed data, show a non-blocking connection banner, and probe readiness at 3s → 6s → 12s → 12s after a classified API transport/gateway/service availability failure. Application requests and mutations are never automatically replayed.
- **Phase E — Availability Animation:** rotate the gear in INITIALIZING, WAITING, ERROR and RUNTIME RECOVERY; accelerate it and show decorative smoke in ERROR; honor prefers-reduced-motion.
- **Phase F — Security design only:** the Admin PIN proposal is documented in docs/technical/15_admin-pin-security-proposal.md. No PIN implementation is authorized until the owner explicitly approves the proposal.

No production migration, production data operation, Render configuration or secret change, Gemini activation, paid service, merge, or deployment is included in PR #163.


**PR #163 exact-head verification:** implementation head `6e17fdb0229a13aa8e06cf7f4ad77cc6f2eecf62` passed GitHub Actions push run #2635 and pull-request run #2636. The complete CI job succeeded, including domain tests, frontend/backend typechecks and builds, PostgreSQL migration/integration checks, readiness checks and dependency security audit. Netlify previews for `lexigraph-beta` and `netlify-frontend-ui` succeeded; the separate legacy `hjhjs` preview failed and is not the production frontend host. No production deployment or testing is claimed.


## 2026-12-29 — Owner approval: Admin PIN, Review Mode and integration (Phases F–H)

All remaining Phase F decisions are approved. The PIN is a four-digit secondary confirmation behind an authenticated ADMIN session; store only an Argon2id verifier with a server-held pepper. Five failed attempts within a rolling 15-minute window trigger a 15-minute lockout, escalating to one hour after repeated lockout cycles. In Account → Admin, the Admin may freely change or reset the PIN without the current PIN or password re-authentication. Keep authorization simple; no elaborate time-limited grant is required. Backend ADMIN authorization remains mandatory.

The owner authorizes implementation of Phases F, G and H. Review Mode must simulate START → WAIT → ERROR → RECONNECT → READY without changing real backend health, API state or user data. The warning entry is confined to the initial availability screen and is not shown after READY. Implementation details for manual step-through and optional timed playback may be selected by engineering. Integration testing must cover security, isolation, lifecycle, accessibility, responsive behavior and failure/recovery paths. Production secret changes, production migrations/data operations, merge and deployment remain separately gated.


## Backend Availability & Admin Diagnostic Mode — active implementation (PR #164)

PR #162 (A–C) and PR #163 (D–E) are merged. PR #164 is the active review branch for Phase F implementation, Phase G Admin Review Mode, and Phase H integration/acceptance. The owner-approved PIN-only entry decision (29 December 2026) supersedes the earlier authenticated-ADMIN-session requirement for opening the preview: the PIN unlocks only an isolated client-side simulation and grants no account/API/data privileges. The custom uploaded image is the bottom-left hidden-entry icon. PIN setup/reset and icon upload remain available only to the authenticated ADMIN in Account → Admin. Wrong PIN immediately returns to the main availability screen while incrementing server-side failed-attempt state. No production pepper secret configuration, production migration, deployment or merge is authorized by this implementation task.


G UI clarification: the custom hidden-entry image must also appear above `Alyosha Exclusive!!!` in the PIN-entry menu. Both locations use the same uploaded asset; the Accept button is not customized.


## 2026-12-29 — Hotfix #169: force availability gear rotation

Owner-approved correction: the availability gear now ignores `prefers-reduced-motion` and always rotates in INITIALIZING, WAITING, ERROR, RUNTIME RECOVERY, and Admin Review Mode START/WAIT/ERROR/RECONNECT. READY remains the only stopped state. ERROR retains faster rotation. Decorative ERROR smoke continues to honor reduced-motion preferences. Implementation and CI status are pending; no merge or deployment is authorized.
