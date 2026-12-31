## 2026-12-31 — Owner-requested PR #197 review corrections

- Moved the Edit Page control out of fixed positioning and into the Page content flow to avoid overlapping the app's Workspace/user top bar; added desktop and mobile viewport acceptance.
- Replaced silent eligibility failure handling with an Admin-visible diagnostic carrying the backend reason and an **Open Drafts & Pages to fix** action.
- Recorded the supported entry limitation: the contextual control is available only after opening a Page via an in-app Navigation Trigger; direct `/p/:slug` visits do not expose it.
- Updated Phase 5/6 technical specifications, Roadmap 10 and current-status documentation to consistently say Phase 6 is implemented and awaiting owner review.
- Corrected implementation and tests are in PR #197; exact-head CI rerun is required before merge review.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Roadmap 10 Phase 6 Existing Page Edit Mode implemented; owner review pending (PR #197)

- Re-verified latest `main` at `a676cdfea23e2637d865647edbc638e752be22e4`, Phase 5 compatibility specification, Roadmap 10, The Ongoing, Owner Decisions and the Building controller/service, PublishedPage renderer and Shared Visual Editor.
- Implemented a protected ADMIN-only existing-Page edit resolver. It resolves the exact Page and its unique existing Draft, rejects missing Drafts and identity mismatches, validates the existing Component schema, Action references and published Page Link targets, and returns routing metadata only. It performs no writes.
- Added the contextual **Edit Page** control to the authenticated Admin view of a published Page opened through an in-app Navigation Trigger. Direct `/p/:slug` visits intentionally do not expose this control. Ordinary visitor views do not receive the callback/control.
- Added exact-Page-ID routing into the existing Shared Visual Editor. The editor rechecks eligibility before opening the existing Draft; no Draft is auto-created. Contextual editor exit returns to Drafts & Pages.
- Added service eligibility, PublishedPage control-visibility, PostgreSQL HTTP resolver/authorization/missing-Draft/invalid-reference tests, and a Chromium Admin Navigation Trigger → Edit Page → exact Draft → safe exit journey.
- Added `docs/technical/UI Building Module/15_Existing_Page_Edit_Mode.md` and synchronized Roadmap 10, The Ongoing and Phase 5 compatibility status.
- No schema/migration, production database query/data operation, Page conversion, media lifecycle change, deployment or merge.
- Initial implementation exact-head Push CI and PR CI passed before owner-requested corrections. Those corrections move the Edit Page control into normal document flow, add visible Admin diagnostics and a Drafts & Pages recovery action for ineligible Pages, add desktop/mobile Chromium coverage, and synchronize documentation. Exact-head CI must be rerun for the corrected HEAD. PR #197 remains open and unmerged for owner review.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Roadmap 10 Phase 5 repository compatibility assessment completed (PR #196)

- Continued the owner-requested Phase 5 work directly in PR #196; did not start Phase 6 or create a separate preliminary documentation PR.
- Re-verified `main` at `5b38ed474e3737b6b49d112a75245316f9531ecd` and audited Prisma Page/Draft/PublishedVersion/ReusableDefinition/MediaAsset models, Building controller/service, property validation, Media controller/service, Building editor and PublishedPage renderer.
- Confirmed the Page model has optional Draft and separate Published Version snapshots; the Building controller is ADMIN-only. `isSystem` exists in the Prisma schema/migration only and is not read, written or enforced by inspected service/UI code. No Assistant/System Page provenance relation was identified.
- Confirmed ImageReference is currently validated as a string/length only; Page/Draft has no MediaAsset foreign key or Page-image ownership/visibility resolver. Since the current editor already supports Drafts containing Image Components, the revised Phase 5 proposal allows them and preserves `src` unchanged; media authorization is outside Phase 6.
- Classified structured Building Pages with an existing valid Draft and supported Component tree as direct-reuse candidates. Missing-Draft Pages, unverified Assistant/System-origin content, hard-coded React/System UI and mixed structures remain excluded. No runtime System Page policy is inferred from `isSystem`.
- Defined exact Page/Draft identity, no-implicit-Draft creation and Published Version isolation requirements for Phase 6. Image `src` must be preserved unchanged; media authorization is outside Phase 6. Any System Page policy remains subject to owner approval.
- Recorded the production Page census as unavailable and explicitly excluded; no production database query or production operation was performed.
- Repository assessment is complete and awaits owner approval. Phase 6 must not start before explicit approval. No source code, schema, migration, Page conversion, Draft creation, configuration change or deployment.
- Git attribution: The Grand Prophet.

## 2026-12-31 — PR #195 merged; Roadmap 10 Phase 5 compatibility inventory started

- **PR #195:** documentation-only Phase 4 status synchronization merged into `main` at `5b38ed474e3737b6b49d112a75245316f9531ecd`; final PR HEAD `277cd301fd61ba880ba904d6d5a7a64234811400`.
- Exact-head Push CI #3702 and PR CI #3703 passed. Production Rollout workflow #579 reported failure; no production deployment was requested or performed.
- Started Roadmap 10 Phase 5 (CLA) after verifying the post-merge `main`, current roadmap, The Ongoing, Owner Decisions and Building Module technical documentation.
- Inspected the Prisma Page/Draft/PublishedVersion models, Building API/controller/service, application route/navigation registry and PublishedPage renderer.
- Added the repository-backed inventory and proposed compatibility/eligibility/protected-region/Draft-resolution policy in `docs/technical/UI Building Module/14_Existing_Page_Compatibility.md`.
- Updated Roadmap 10 Phase 5 and The Ongoing to record the work as inventory/specification in progress. Phase 5 exit gate remains pending owner review and explicit approval; Phase 6–7 remain gated.
- No source-code changes, schema/migrations, production database queries, Page conversion, Draft creation, configuration changes or deployment.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Building Module Enhancement Roadmap (CLA) recorded

- Added the separately identified seven-phase clarification track: Phase 1 (CLA) through Phase 7 (CLA).
- Explicitly distinguished the numeric CLA phases from the lettered A–G phases in the existing UI Building Module macro roadmap.
- Recorded Phase 1–3 implementation/merge evidence from PRs #186–#188 and Phase 4 documentation/implementation evidence from PRs #189–#190. Phase 5–7 remain not started.
- Clarified that PR #190 being merged does not by itself establish that every Phase 4 acceptance criterion or production test is complete.
- Updated The Ongoing to correct the previously stale PR #190 Draft status and link the CLA roadmap.
- Documentation-only. No source code, schema, migration, production data, credentials, service configuration or deployment changes.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Building Module Phase 1 Draft Component Editing Foundation

- Started the owner-requested Phase 1 implementation from main `44bd3c0eb0b7063dcce3700967f9e98a15b33309` after checking the roadmap, owner decisions, ongoing status, latest implementation and prior Canvas/selection PRs.
- Scope is limited to Canvas modifier-key selection, multi-selection dragging, resize handles and direct Text/Heading editing, with Layers and Properties synchronization retained.
- Added regression assertions for normalized multi-selection roots. Exact-head CI and browser acceptance are required; no merge or production deployment is included.
- Git attribution: The Grand Prophet.

## 2026-12-30 — PR #184 documentation-only Existing Page Edit Mode clarification

- Audited the current Building Module roadmap, Owner Decisions, The Ongoing, technical README, Architecture and Scope, Page Management, and Draft/Preview specifications.
- Reconciled the earlier “hidden UI” description: it means an Admin-only **Edit Page** control on an eligible existing Page, hidden from ordinary visitors; it is not a hidden content Component.
- Clarified that activating the control opens the existing Draft for that same Page in the shared Building Module editor. The original structured assistant/system-created assets remain editable, enabling direct visual repositioning, resizing, restyling, adding/removing Components and layout changes.
- Confirmed that Save changes the Draft only; the existing Publish process controls when changes become visitor-facing. The Edit Mode flow is not a separate editor and does not directly mutate Published UI.
- Preserved the 2.1 boundary: this is future child-version product direction only. Arbitrary hard-coded React/System Page conversion, protected regions, detailed access policy and the no-existing-Draft case remain separate design gates. No implementation was authorized.
- PR #183 merged at `73ccf2347afd1c0bf2a93482b2912dba6ab53c5e`; exact-head Push CI #52772176483 and PR CI #52772197430 passed, including frontend/backend/database and Chromium Building Mode acceptance.
- Documentation-only: no source code, schema, migration, production data, credentials, service configuration or deployment changes.
- Git attribution: The Grand Prophet.

## 2026-12-30 — UI Building Module OPEN-037/039/040–044 design consolidation

- Recorded the Owner-approved OPEN-037 Property Schema decisions: unified schemas and supported primitive/reference types, hybrid defaults, staged validation, responsive cascade, per-property constraints, structured conditional visibility/editability, declared dependencies, system-managed/read-only fields and schema compatibility.
- Closed OPEN-039 with the Owner's State scope and lifecycle decisions: one active State per Component, no configurable Priority, Page-scoped State, Published Version pinning per active session, and Hybrid shared/Component-specific Custom State Definitions. The technical persistence boundary stores configuration in Draft/Published snapshots and keeps active runtime State transient.
- Recorded OPEN-041 Owner Option A: preserve Layers and Components tab-local selection/browsing state independently.
- Specified engineering defaults for OPEN-040 and OPEN-042–044: responsive editor panels, Canvas zoom/pan and shortcuts, safe nested multi-select/group boundaries, and deterministic selection lifecycle.
- Updated The Opened, Owner Decisions, the Component/Properties/Building Workspace technical specifications, roadmap and ongoing status.
- Documentation-only change. No frontend/backend source, database schema, migration, production data, secrets, service configuration or deployment change.
- All implementation and acceptance gates remain separate; this entry does not claim these contracts are implemented.
- Git attribution: The Grand Prophet.

## 2026-12-30 — Lexigraph 2.1 UI Building Module scope clarification (PR #174 documentation update)

- Owner clarified that the current 2.1 stage focuses only on the foundation for building new official Admin-authored Pages.
- Existing hard-coded Lexigraph UI/System Page editing is explicitly excluded from 2.1.
- The Phase B Edit mode destination is a placeholder, not a functional existing-UI editor.
- Existing UI Editing, React Page migration, editable/locked System Page regions and Access/UI mutation are deferred to a future child version, only when requested by the owner.
- Reconciled the Roadmap, Technical README, Architecture and Page Management specifications, The Ongoing and Owner Decisions to remove conflicting implications that existing UI editing is part of current scope.
- The remaining Phase C–G roadmap describes the Page-building foundation and its acceptance, not existing UI customization.
- Documentation-only update; no source code, schema, migration, production data operation, configuration or deployment change.
- Git attribution: The Grand Prophet.

## 2026-12-30 — UI Building Module Phase F and Phase G Navigation Triggers (PR #173, merged)

- Added immutable Published Version history and version-detail endpoints guarded by the existing ADMIN controller guard.
- Added a publication activation audit model for Publish and Rollback events, recording the target version, previous active version, Admin actor and timestamp.
- Added serializable rollback with an expected-active-version guard. Rollback changes the Page active-version pointer only; it does not rewrite historical snapshots or the current Draft.
- Added Admin Version History UI with snapshot hash, timestamp, active-version indicator, rollback confirmation and activation audit.
- Added internal Page Link target selection for published PAGE_LINK Pages and safe /p/:slug rendering.
- Added rollback regression tests for success, stale active version, missing target version and already-active target.
- Migration is additive. No production migration, production data operation or deployment was run.
- Phase G remains partially gated: global Navigation behavior, Unlisted direct access, System Page protection and complete C–E integration require unresolved owner decisions/acceptance.
- **Merge:** PR #173 merged into `main` at `f02205489c5cea79742febf4de378014b01321b6`.
- Git attribution: The Grand Prophet.

## 2026-12-29 — Technical documentation consolidation (PR #170, in progress)

- Reorganizes docs/technical into one current source-of-truth set and consolidates Workspace, Spatial Graph, Availability/Admin, Media Storage, and UI specifications.
- Reconciles the database schema documentation against the current Prisma schema (33 models and 22 enums) and current implementation.
- Moves historical UI hotfix and Neon storage audit snapshots into docs/archive/ while retaining their effective decisions in current specifications.
- Centralizes unresolved Building Mode questions in The Opened, updates affected feature/roadmap/history/archive links, and reconciles stale merged-state records for the availability/Admin work.
- Documentation-only work on the existing open PR #170. No source code, Prisma schema, migration, production data operation, secret change, or deployment.

## 2026-12-29 — Hotfix #168: nested Custom Configuration and independent image/PIN setup

- **Owner request:** Custom Configuration is an extensible landing page of section bars. Clicking **Preview Button and PIN** opens a separate child page. The custom image and PIN must be independently configurable.
- **Repository diagnosis:** The current Admin Diagnostic configuration schema requires a non-null PIN hash, while icon attachment uses update and therefore cannot create an image-only configuration record. PIN creation also fails closed when ADMIN_DIAGNOSTIC_PIN_PEPPER is absent/too short; the variable was missing from apps/api/.env.example.
- **Current specification:** [Availability & Admin](technical/availability-admin.md).
- **Implementation:** Added a separate Custom Configuration child page and Back navigation; made the shared icon record creatable with a nullable PIN hash; added `pinAvailable` status and explicit UI feedback; added the PIN pepper to environment examples and production preflight; added image-first/PIN-readiness unit, HTTP and Chromium browser acceptance. Additive migration `20261229030000_allow_admin_diagnostic_icon_without_pin` only relaxes the PIN-hash NOT NULL constraint.
- **Final merged PR head:** `36df731b5cd4c2f4a289a6c8e0911e499036c70b`.
- **Exact-head CI:** Push workflow #2833 and PR workflow #2834 both completed successfully. Frontend/backend builds and typechecks, Prisma schema/migration synchronization, PostgreSQL-backed Admin Diagnostic HTTP E2E, and Chromium desktop/mobile-viewport acceptance passed.
- **Status:** PR #168 merged into main at `2fe5e37a24c19b94e9aed9a3e2a6eab9fae085ba`; exact-head push and pull-request workflows #2833 and #2834 passed. Production migration, Render secret change or deployment remains separately approval-gated.

## 2026-12-29 — Hotfix #167: Admin Custom Configuration, preview entry and gear correction

- **Scope:** Add the hidden preview entry to the normal Sign in screen; replace the Unicode availability glyph with a recognizable rotating SVG cog; move Admin PIN and shared-image settings into Admin → Custom Configuration → Preview Button and PIN.
- **Documentation-first commit:** `e6a0de0f45dde25f3b4881dec48d3af8cc95fbf8` adds the authoritative correction specification.
- **Implementation:** Completed on `hotfix/admin-custom-configuration-preview-gear-pr167`, final merged PR head `a173a2e742582d02c3e1b40e575b12e15e8fa5e0`.
- **Exact-head CI:** Push workflow #2789 and pull-request workflow #2790 both completed successfully. Frontend/backend/database checks and Chromium browser acceptance passed, including the sign-in entry, shared image, Admin Custom Configuration, SVG gear rotation and Runtime Recovery regression.
- **Status:** PR #167 merged into main at `07f23e1a67a137ad7f38eb587373ad9372a2bf06`; exact-head push and pull-request workflows #2789 and #2790 passed. No production configuration change or deployment is claimed.

## 2026-12-29 — PR #166: test(availability): complete Phase H integration and acceptance

- **Summary:** Adds PostgreSQL-backed HTTP acceptance for Admin Diagnostic PIN authorization, public boolean-only verification, session isolation, rolling lockout/reset/escalation and audit events. Adds Review Mode sequence tests and deterministic playback lifecycle. Fixes complete PIN failure-history reset and retries public Review Mode settings during Cold Start.
- **PR:** [#166](https://github.com/struczentv-hash/lexigraph-beta/pull/166).
- **Final merged PR head:** `d900d33cfeb38479bd99b109acf98041ff6e8f58`.
- **Exact-head CI:** Push workflow #2748 and pull-request workflow #2749 both passed. The quality job passed all 33 steps, including 429 unit tests, frontend/backend typechecks and builds, Prisma/PostgreSQL checks, HTTP E2E and dependency audit. The separate Chromium browser job also passed.
- **Browser acceptance:** Chromium desktop/mobile viewport tests passed for Cold Start, WAITING progress, public-settings retry/shared image, PIN entry, isolated Review Mode sequence and playback, fatal state/progress, reduced motion, Refresh Page, generic HTTP 500 classification and Runtime Recovery preserving the app.
- **Status:** PR #166 merged into main at `3af5fc519c637c97b4bcdb4158d32aa782c9d0c8`; exact-head push and pull-request workflows #2748 and #2749 passed.
- **Remaining acceptance:** Physical-device and additional-browser testing remain pending. No production migration, PIN pepper configuration, Render change or deployment.

## 2026-12-29 — PR #165: feat(admin-diagnostics): implement Admin PIN and Review Mode

- **Summary:** Implements Phase F and G on the latest availability UI. Adds backend Argon2id PIN verifier with server-held pepper, rolling five-failure/15-minute window, 15-minute lockout with one-hour escalation, supplementary IP throttle and non-sensitive audit events. Admin can create/change/reset the PIN and upload the shared system image from Account settings.
- **Review Mode:** Adds the hidden pre-READY entry, exact `Alyosha Exclusive!!!` PIN screen with shared image, unrestricted text input and silent return on failed verification. Correct PIN opens isolated START → WAIT → ERROR → RECONNECT → READY simulation with manual stepping, optional playback, pause, restart and exit.
- **Security boundary:** PIN verification returns only a boolean and grants no token, session, role or API permission. Production pepper configuration, migration rollout, Render changes and deployment remain separately approval-gated.
- **PR:** [#165](https://github.com/struczentv-hash/lexigraph-beta/pull/165).
- **CI:** Latest implementation head `d480db6ca354183246bbce7b7058245d67623c2b` passed GitHub push workflow #2705 and pull-request workflow #2706.
- **Merge:** `5bad406cf8b09e38e4f7d79c7c68cb0a9044c216`.
- **Post-merge `main` CI:** Run #2711 passed on the merge commit; all 28 quality, build, Prisma/PostgreSQL and readiness steps completed successfully.
- **Deployment:** Not deployed; production migration, PIN pepper configuration and Render changes remain separately approval-gated.

## 2026-12-27 — PR #153: fix(graph): make related Nodes visibly follow a drag

- **Summary:** Replaced distance-only drag springs with relative-position following and a weak spring toward each movable neighbour's drag-start position. Stronger Similarity links follow further; Wordform links follow more weakly; unrelated and pinned Nodes remain stationary.
- **PR:** [#153](https://github.com/struczentv-hash/lexigraph-beta/pull/153)
- **Merge:** eaeb7fe2bce7e82e442c2b5b967fddc2ddc86cf6.
- **Implementation head:** f09abcb7effd08ddfe93fddd20e344905e03ed50; exact-head PR workflow #52087127373 passed.
- **Measurement:** Chromium production build with mocked API, drag of +120/+240 px. Similarity strength 80 neighbour: (+32, -5) before vs (+90, +179) after; Wordform: (+75, -17) before vs (+72, +143) after. This is a controlled measurement, not production browser acceptance.

## 2026-12-27 — PR #152: feat(graph): keep drag animation on under reduced motion, with a toggle

- **Summary:** Added the Graph Settings Animation checkbox. Animation is enabled by default even when the OS requests reduced motion; the setting is remembered per browser using localStorage key lexigraph.graph.animation with on/off values.
- **PR:** [#152](https://github.com/struczentv-hash/lexigraph-beta/pull/152)
- **Merge:** e85ce2c63add15ba4fc269a270c51110a0ad64ad.
- **Implementation head:** 41a6a906a30bd51ef9bc77a64277c94442cf633a; exact-head PR workflow #52085016823 passed.
- **Verification boundary:** PR description states it was not tried in a browser.

## 2026-12-27 — PR #151: fix(graph): stop drag jumps and make related Nodes follow

- **Summary:** Re-applies live physics transforms before paint after React renders, preserves the pointer's grab offset for Nodes and Cluster labels, strengthens/averages springs, and limits drag influence to the two-hop neighbourhood. Existing spacing becomes the drag-time rest length.
- **PR:** [#151](https://github.com/struczentv-hash/lexigraph-beta/pull/151)
- **Merge:** 05cfc14c845cc660e6422e932ee48404a60f3f8d.
- **Implementation head:** 8b03ec128d47ff2ab3e7ec1a3e3e8e3ca43ada72.
- **Verification boundary:** The PR description reports 14 local spatial-physics tests passing with a minimal Vitest stand-in; component tests, typecheck, build, and browser testing were not run locally. Do not infer browser acceptance from merge status.

## 2026-12-27 — PR #150: fix(graph): restore Graph Canvas background preferences

- **Summary:** Added a forward-only migration allowing shared GRAPH_CANVAS and valid GRAPH_CANVAS:<UUID> Workspace keys; verified the CHECK constraint against PostgreSQL; and added authenticated Media API cleanup when preference persistence fails after upload.
- **PR:** [#150](https://github.com/struczentv-hash/lexigraph-beta/pull/150)
- **Merge:** f7b3602c142d03262513955ea9a0cf6127e6e516.
- **Implementation head:** e65db4ca92d69360b20dea337530e9327f191587.
- **Exact-head CI:** push workflow #52050437972 and pull-request workflow #52050442205 both passed. PostgreSQL constraint verification, Prisma migration synchronization, domain tests, typechecks/builds, PostgreSQL/HTTP acceptance, readiness/CORS checks and dependency audit passed.
- **Boundary:** No historical migration was edited; merge did not authorize production migration or deployment.

## 2026-12-27 — PR #149: fix(graph): harden Workspace layout persistence and interactions

- **Summary:** Completed click-vs-drag correctness, active-Workspace projection filtering, Workspace switch isolation, native non-passive wheel listener lifecycle, refresh coalescing, Unpin/Reset controls, changed-only payloads, transactional bulk upserts, queued final flushes, and stale-revision reconciliation.
- **PR:** [#149](https://github.com/struczentv-hash/lexigraph-beta/pull/149)
- **Merge:** 7b89035a48998141524cd103402845191f3947cd.
- **Final implementation head:** ba756c3c9cc7a93b54a1f5bf87d1d1d9ac0fe9f3.
- **Exact-head CI:** PR workflow #52045582980 and push workflow #52045581804 both passed. Vitest reported 54 files / 369 tests, including 5 GraphWorkspace component tests; frontend/backend typechecks and builds, Prisma migration checks, PostgreSQL/HTTP acceptance and dependency audit passed.
- **Deployment boundary:** PR Preview success was reported; production deployment was not established.


## 2026-12-27 — PR #148: fix(graph): restore Node dragging and expose Custom Background

- **Summary:** Made Custom Background explicit in Graph Settings and hardened Node/Cluster pointer tracking, pointer identity and SVG coordinate conversion.
- **PR:** [#148](https://github.com/struczentv-hash/lexigraph-beta/pull/148)
- **Merge:** e3e5df344f461164b49529c7e5a1a9ac309da06f.
- **Implementation head:** 0a71547ff2e958490222d53e16a8bbd3e5e9aa45; exact-head PR and push CI passed.
- **Deployment:** Cloudflare Worker PR Preview was confirmed; production deployment was not verified.

## 2026-12-26 — PR #147: fix(graph): improve live spatial interaction and Graph backgrounds

- **Summary:** Added Graph Canvas pan, live relationship physics during Sense Node drag, shared/Workspace-specific Graph backgrounds, system-library selection and user uploads using the existing Media System.
- **PR:** [#147](https://github.com/struczentv-hash/lexigraph-beta/pull/147)
- **Merge:** c50934f857fcf609dff4e61fb07755ce13b01590.
- **Implementation head:** 8508e4147012f3cfbaf390a6e3d2dfcef5c62365; exact-head PR and push CI passed.
- **Deployment:** Cloudflare PR preview was reported deployed. Production deployment was not established by that preview notification.


## 2026-12-26 — PR #146: test(spatial): complete Phase F integration and acceptance

- **Summary:** Added PostgreSQL-backed HTTP acceptance for Workspace layout isolation, ownership/projection validation, stale revisions, deletion cleanup, and canonical semantic non-mutation; added a best-effort layout flush on Workspace switch/unmount.
- **PR:** [#146](https://github.com/struczentv-hash/lexigraph-beta/pull/146)
- **Merge:** de5c39e64a3e9298d9e47cda5672ee64a578f844.
- **Implementation head:** 7ec7857415d1fc8c2f2dd84fa8a39a86ac236a17; exact-head PR and push CI passed.

## 2026-12-26 — PR #145: feat(spatial): implement relationship physics and animation performance

- **Summary:** Implemented the hybrid relationship/physics engine, anchor-safe collision response, bounded animation lifecycle, periodic/final persistence, and reduced-motion behavior.
- **PR:** [#145](https://github.com/struczentv-hash/lexigraph-beta/pull/145)
- **Merge:** 2de0d3acfdc3effdc4ce5b5112c38266efb03e28.

## 2026-12-26 — PR #144: feat(spatial): implement Workspace layout persistence and canvas

- **Summary:** Added Workspace-scoped Node/Cluster position persistence and the inline-SVG spatial canvas with drag, pan, zoom, and keyboard movement.
- **PR:** [#144](https://github.com/struczentv-hash/lexigraph-beta/pull/144)
- **Merge:** 835e41e844260d381484b35b49af3a6f92b4553d.

## 2026-12-26 — PR #143: docs(spatial): establish Lexigraph 2.0.2 roadmap and architecture

- **Summary:** Established the Spatial Workspace roadmap/architecture and recorded the six owner-approved behavior principles.
- **PR:** [#143](https://github.com/struczentv-hash/lexigraph-beta/pull/143)
- **Merge:** 97c42438e4f468378f360057fb9742a2b8691a2b.

## 2026-12-26 — PR #142: fix(graph): make Focus Mode full-screen and remove selection panel

- **Summary:** Delivered full-viewport Graph Focus Mode, retaining only the Exit Focus Mode control, and removed the Selected Meaning / Same Word Connection panel plus graph-selection-based Cluster creation controls temporarily. Existing Cluster records and membership management remain available.
- **PR:** [#142](https://github.com/struczentv-hash/lexigraph-beta/pull/142)
- **Merge:** 7cac9cb304eea6fedee92ce6a23d304a072ec7b7.
- **Scope:** Frontend/UI and presentation only. No canonical vocabulary, semantic relationship, API, schema, migration, or production configuration changes.

## 2026-12-25 — PR #134: feat(ui): implement UI Rework 2.0.1 phases A–C

- **Summary:** Completed source audit, converted the semantic theme foundation to Light-first with Indigo default while retaining saved appearance preferences, and implemented the six-item primary navigation with role-aware Admin and contextual sub-navigation.
- **Scope:** Frontend navigation/theme plus the existing API appearance fallback default; no schema/migration, domain, Workspace membership, media, or production changes.
- **Implementation commit:** `47bca82830b54e50a05b99312eb0202be88eda25` (the history update follows this commit).
- **Validation:** Initial CI run [#51771582895](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51771582895) exposed an outdated test expectation for the former Dark default. Updated the expectation and added explicit Light-default/Dark-preference regression coverage. Exact-head rerun [#51771735546](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51771735546) passed on implementation commit `b94a7d589dc47c89d661e131c6c141dc24b41aff`.

## 2026-12-25 — PR #132: fix(graph): restore Cluster management in Workspace view

- **Summary:** Restored Cluster create/delete and member add/remove controls in Workspace-filtered Graph, retained Workspace-filtered visibility, added warnings for canonical/shared Cluster edits, and fixed stale Cluster selection after create/add/remove.
- **PR:** [#132](https://github.com/struczentv-hash/lexigraph-beta/pull/132)
- **Branch head:** `454cd15fc123b36a21308b91ef86cda5979cd24a`.
- **Merge:** `0354beeb76ba99a9e6ee2e6564155f09ba40876c`.
- **Validation:** Exact-head CI run [#51756180813](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51756180813) passed. No API, schema, migration, or Workspace membership semantics changed.

## 2026-12-25 — PR #130: feat(2.0): implement Workspace UI and bulk TSV import

- **Summary:** Delivered 2.0-D Workspace switching/management, ALL/CUSTOM membership editing and filtered graph rendering; delivered 2.0-E strict TSV mapping, preview, explicit transactional commit, idempotency, and row-level provenance.
- **PR:** [#130](https://github.com/struczentv-hash/lexigraph-beta/pull/130)
- **Merge:** `a70c55004f3f973b41a94407fcb435191c1e144a`.

## 2026-12-25 — PR #129: feat(workspaces): implement Lexigraph 2.0-C Multi-Workspace backend

- **Summary:** Added Workspace schema and migration/backfill, atomic Default Workspace provisioning, owner-scoped Workspace APIs, ALL/CUSTOM database invariants, and induced graph projection.
- **PR:** [#129](https://github.com/struczentv-hash/lexigraph-beta/pull/129)
- **Merge:** `1d329b4bb180e298f6f0bc20f74c0fa1d58a28b2`.

## 2026-12-25 — PR #128: docs: define Lexigraph 2.0-B Workspace schema and migration design

- **Summary:** Defined Workspace and membership schema, composite ownership constraints, ALL/CUSTOM concurrency, account lifecycle, and legacy backfill strategy.
- **PR:** [#128](https://github.com/struczentv-hash/lexigraph-beta/pull/128)
- **Merge:** `10bf2b3327030694a939df19629d255189dca11f`.

## 2026-12-25 — PR #126: fix(ai): keep batches when a proposed MeaningBond already exists

- **Summary:** Preserved valid AI proposal batches when a proposed MeaningBond already exists, skipping duplicate/self-pairs while retaining the existing canonical Bond.
- **PR:** [#126](https://github.com/struczentv-hash/lexigraph-beta/pull/126)
- **Merge:** `035f3dbe6a4ffb8b5cfd046df1c9dba733183650`.

## 2026-12-25 — PR #125: docs: finalize Default Workspace lifecycle and Lexigraph 2.0 roadmap

- **Summary:** Finalized the Default Workspace lifecycle and updated the Lexigraph 2.0 roadmap after the architecture baseline.
- **PR:** [#125](https://github.com/struczentv-hash/lexigraph-beta/pull/125)
- **Merge:** `9b54ab1566a42d9e461ce37dc3df4351bbd31ace`.

## 2026-12-24 — PR #124: docs: establish Lexigraph 2.0 architecture and roadmap

- **Summary:** Established the Lexigraph 2.0 architecture baseline: one canonical personal Word Database, hybrid Workspace membership (ALL/CUSTOM), TSV import contract, curated Vocabulary Pack workflow, migration boundaries, and acceptance gates.
- **PR:** [#124](https://github.com/struczentv-hash/lexigraph-beta/pull/124)
- **Merge:** `b9696928fbf0a3a912f7c33b52e409168eb968cb`.

## 2026-12-17 — PR #117: docs: restructure project documentation

- **Summary:** Reorganized the Markdown documentation into the requested README, overview, feature, technical, roadmap, decision, history, ongoing, opened, and archive structure. Review follow-up restored omitted owner decisions and Media System specification details.
- **PR:** [#117](https://github.com/struczentv-hash/lexigraph-beta/pull/117)
- **Merge:** `9a381c8384605d7028ede2909e0777c53838acb2`.

## Historical production verification — 12–13 December 2026

The owner-provided Render build/deploy logs confirmed that the twelve Prisma migrations present at that deployment were applied to Neon production. This is a historical checkpoint only; it does not establish the state of later Media System or account-lifecycle migrations.

| Migration | Neon production at the 12–13 December 2026 checkpoint |
|---|---|
| `20261210000000_initial` | Owner-reported applied |
| `20261210010000_ownership_integrity` | Owner-reported applied |
| `20261210020000_auth_sessions` | Owner-reported applied |
| `20261210030000_refresh_token_reuse_detection` | Owner-reported applied |
| `20261210040000_single_admin_invariant` | Owner-reported applied |
| `20261210050000_preserve_single_admin` | Owner-reported applied |
| `20261211000000_global_calibration_examples` | Owner-reported applied |
| `20261211010000_ai_jobs_queue_leases` | Owner-reported applied |
| `20261211020000_ai_proposal_job_link` | Owner-reported applied |
| `20261211030000_word_profile_cefr_band` | Owner-reported applied |
| `20261212000000_restrict_directional_dimensions` | Owner-reported applied |
| `20261212010000_user_appearance_preferences` | Owner-reported applied |

**Contradiction resolved:** an older migration inventory marked migrations 7–10 as “Not confirmed,” while the accompanying Render-log summary and owner-reported deployment record confirmed all twelve migrations had been applied. The table above follows the explicit Render-log evidence and corrects those four stale row statuses. Current migration state remains a separate owner-side check in [The Opened](The_Opened.md).

## Owner-reported production acceptance records

- The owner confirmed first ADMIN creation and login, ADMIN-created USER account creation, USER login, and USER restriction from ADMIN privileges after deployment.
- The owner confirmed Dark/Light Appearance persistence after Save, Reload, and Logout → Login.
- The owner reported a general production UI smoke check with no visible errors. This does not establish responsive, accessibility, contrast, cross-account, or full USER/ADMIN scenario acceptance.
- Detailed remaining production account/session and UI-1.0 checks are tracked in [The Opened](The_Opened.md).

## 2026-12-08 — PR #1: feat: add initial Lexigraph application foundation

- **Summary:** add initial Lexigraph application foundation
- **PR:** [#1](https://github.com/struczentv-hash/lexigraph-beta/pull/1)

## 2026-12-08 — PR #2: docs: sync Project Guide with approved architecture

- **Summary:** sync Project Guide with approved architecture
- **PR:** [#2](https://github.com/struczentv-hash/lexigraph-beta/pull/2)

## 2026-12-08 — PR #3: docs: sync guide with approved architecture

- **Summary:** sync guide with approved architecture
- **PR:** [#3](https://github.com/struczentv-hash/lexigraph-beta/pull/3)

## 2026-12-08 — PR #4: chore: stabilize development environment

- **Summary:** stabilize development environment
- **PR:** [#4](https://github.com/struczentv-hash/lexigraph-beta/pull/4)

## 2026-12-08 — PR #5: feat: establish Lexigraph domain foundation

- **Summary:** establish Lexigraph domain foundation
- **PR:** [#5](https://github.com/struczentv-hash/lexigraph-beta/pull/5)

## 2026-12-09 — PR #6: feat: sync domain code with approved Lexigraph architecture

- **Summary:** sync domain code with approved Lexigraph architecture
- **PR:** [#6](https://github.com/struczentv-hash/lexigraph-beta/pull/6)

## 2026-12-09 — PR #7: fix: synchronize domain model with approved schema

- **Summary:** synchronize domain model with approved schema
- **PR:** [#7](https://github.com/struczentv-hash/lexigraph-beta/pull/7)

## 2026-12-09 — PR #8: feat: add basic vocabulary import prototype

- **Summary:** add basic vocabulary import prototype
- **PR:** [#8](https://github.com/struczentv-hash/lexigraph-beta/pull/8)

## 2026-12-09 — PR #9: fix: bring vocabulary import prototype into main

- **Summary:** bring vocabulary import prototype into main
- **PR:** [#9](https://github.com/struczentv-hash/lexigraph-beta/pull/9)

## 2026-12-09 — PR #10: feat: establish NestJS backend and Prisma schema foundation

- **Summary:** establish NestJS backend and Prisma schema foundation
- **PR:** [#10](https://github.com/struczentv-hash/lexigraph-beta/pull/10)

## 2026-12-09 — PR #11: docs: establish ongoing version plan for 1.2.5.1

- **Summary:** establish ongoing version plan for 1.2.5.1
- **PR:** [#11](https://github.com/struczentv-hash/lexigraph-beta/pull/11)

## 2026-12-10 — PR #12: docs: record 1.2.5 merge closeout

- **Summary:** record 1.2.5 merge closeout
- **PR:** [#12](https://github.com/struczentv-hash/lexigraph-beta/pull/12)

## 2026-12-10 — PR #13: fix: 1.2.5.6 domain and schema consistency hotfix

- **Summary:** 1.2.5.6 domain and schema consistency hotfix
- **PR:** [#13](https://github.com/struczentv-hash/lexigraph-beta/pull/13)

## 2026-12-10 — PR #14: docs: transition from 1.2.5 to 1.2.6

- **Summary:** transition from 1.2.5 to 1.2.6
- **PR:** [#14](https://github.com/struczentv-hash/lexigraph-beta/pull/14)

## 2026-12-10 — PR #15: feat: implement Prisma integration and database foundation (1.2.6.1–1.2.6.3)

- **Summary:** implement Prisma integration and database foundation (1.2.6.1–1.2.6.3)
- **PR:** [#15](https://github.com/struczentv-hash/lexigraph-beta/pull/15)

## 2026-12-10 — PR #16: feat: enforce ownership and database integrity (1.2.6.4–1.2.6.5)

- **Summary:** enforce ownership and database integrity (1.2.6.4–1.2.6.5)
- **PR:** [#16](https://github.com/struczentv-hash/lexigraph-beta/pull/16)

## 2026-12-10 — PR #17: feat: add resilient database readiness for Render (1.2.6.6)

- **Summary:** add resilient database readiness for Render (1.2.6.6)
- **PR:** [#17](https://github.com/struczentv-hash/lexigraph-beta/pull/17)

## 2026-12-10 — PR #18: chore: separate Neon pooled and direct database URLs (1.2.6.7)

- **Summary:** separate Neon pooled and direct database URLs (1.2.6.7)
- **PR:** [#18](https://github.com/struczentv-hash/lexigraph-beta/pull/18)

## 2026-12-10 — PR #19: hotfix: resolve repository consistency issues (1.2.6.8)

- **Summary:** hotfix: resolve repository consistency issues (1.2.6.8)
- **PR:** [#19](https://github.com/struczentv-hash/lexigraph-beta/pull/19)

## 2026-12-10 — PR #20: feat(auth): add persisted sessions and Argon2id foundation

- **Summary:** add persisted sessions and Argon2id foundation
- **PR:** [#20](https://github.com/struczentv-hash/lexigraph-beta/pull/20)

## 2026-12-10 — PR #21: feat(auth): implement login and refresh session API

- **Summary:** implement login and refresh session API
- **PR:** [#21](https://github.com/struczentv-hash/lexigraph-beta/pull/21)

## 2026-12-10 — PR #22: fix(auth): harden refresh replay and session lifecycle

- **Summary:** harden refresh replay and session lifecycle
- **PR:** [#22](https://github.com/struczentv-hash/lexigraph-beta/pull/22)

## 2026-12-10 — PR #23: fix(auth): bring session security hardening into main

- **Summary:** bring session security hardening into main
- **PR:** [#23](https://github.com/struczentv-hash/lexigraph-beta/pull/23)

## 2026-12-10 — PR #24: feat(auth): add one-time single-admin bootstrap

- **Summary:** add one-time single-admin bootstrap
- **PR:** [#24](https://github.com/struczentv-hash/lexigraph-beta/pull/24)

## 2026-12-10 — PR #25: feat(auth): add one-time single-admin bootstrap

- **Summary:** add one-time single-admin bootstrap
- **PR:** [#25](https://github.com/struczentv-hash/lexigraph-beta/pull/25)

## 2026-12-10 — PR #26: fix(auth): preserve the sole ADMIN and sync project docs

- **Summary:** preserve the sole ADMIN and sync project docs
- **PR:** [#26](https://github.com/struczentv-hash/lexigraph-beta/pull/26)

## 2026-12-10 — PR #27: feat(auth): complete Phase 1 account management and authorization

- **Summary:** complete Phase 1 account management and authorization
- **PR:** [#27](https://github.com/struczentv-hash/lexigraph-beta/pull/27)

## 2026-12-10 — PR #28: feat(ui): add login and ADMIN account console

- **Summary:** add login and ADMIN account console
- **PR:** [#28](https://github.com/struczentv-hash/lexigraph-beta/pull/28)

## 2026-12-10 — PR #29: feat(auth): add first-run ADMIN setup UI

- **Summary:** add first-run ADMIN setup UI
- **PR:** [#29](https://github.com/struczentv-hash/lexigraph-beta/pull/29)

## 2026-12-10 — PR #30: fix(api): exclude test files from production build

- **Summary:** exclude test files from production build
- **PR:** [#30](https://github.com/struczentv-hash/lexigraph-beta/pull/30)

## 2026-12-10 — PR #31: docs: add production rollout plan

- **Summary:** add production rollout plan
- **PR:** [#31](https://github.com/struczentv-hash/lexigraph-beta/pull/31)

## 2026-12-10 — PR #32: docs: record production progress and handover

- **Summary:** record production progress and handover
- **PR:** [#32](https://github.com/struczentv-hash/lexigraph-beta/pull/32)

## 2026-12-10 — PR #33: fix: validate CORS and improve API connection diagnostics

- **Summary:** validate CORS and improve API connection diagnostics
- **PR:** [#33](https://github.com/struczentv-hash/lexigraph-beta/pull/33)

## 2026-12-10 — PR #34: docs: reconcile rollout and bootstrap status across guides

- **Summary:** reconcile rollout and bootstrap status across guides
- **PR:** [#34](https://github.com/struczentv-hash/lexigraph-beta/pull/34)

## 2026-12-10 — PR #35: docs: reset ongoing tracker and define Phase 2 roadmap

- **Summary:** reset ongoing tracker and define Phase 2 roadmap
- **PR:** [#35](https://github.com/struczentv-hash/lexigraph-beta/pull/35)

## 2026-12-10 — PR #36: feat(api): implement Phase 2.1 core domain APIs

- **Summary:** implement Phase 2.1 core domain APIs
- **PR:** [#36](https://github.com/struczentv-hash/lexigraph-beta/pull/36)

## 2026-12-10 — PR #37: feat: implement Phase 2.1 core domain APIs

- **Summary:** implement Phase 2.1 core domain APIs
- **PR:** [#37](https://github.com/struczentv-hash/lexigraph-beta/pull/37)

## 2026-12-10 — PR #38: feat: close out Phase 2.1 and implement Phase 2.2 Bond APIs

- **Summary:** close out Phase 2.1 and implement Phase 2.2 Bond APIs
- **PR:** [#38](https://github.com/struczentv-hash/lexigraph-beta/pull/38)

## 2026-12-11 — PR #39: feat: implement Phase 2.3 Cluster APIs

- **Summary:** implement Phase 2.3 Cluster APIs
- **PR:** [#39](https://github.com/struczentv-hash/lexigraph-beta/pull/39)

## 2026-12-11 — PR #40: feat: add Phase 2.4 CalibrationExamples API

- **Summary:** add Phase 2.4 CalibrationExamples API
- **PR:** [#40](https://github.com/struczentv-hash/lexigraph-beta/pull/40)

## 2026-12-11 — PR #41: Phase 2.4.1 — Shared global CalibrationExamples

- **Summary:** Phase 2.4.1 — Shared global CalibrationExamples
- **PR:** [#41](https://github.com/struczentv-hash/lexigraph-beta/pull/41)

## 2026-12-11 — PR #42: Phase 2.4.2 — AIJobs Queue

- **Summary:** Phase 2.4.2 — AIJobs Queue
- **PR:** [#42](https://github.com/struczentv-hash/lexigraph-beta/pull/42)

## 2026-12-11 — PR #43: Phase 2.4.2 — AIJobs Queue (to main)

- **Summary:** Phase 2.4.2 — AIJobs Queue (to main)
- **PR:** [#43](https://github.com/struczentv-hash/lexigraph-beta/pull/43)

## 2026-12-11 — PR #44: Infrastructure — Add Wrangler config for Cloudflare frontend

- **Summary:** Infrastructure — Add Wrangler config for Cloudflare frontend
- **PR:** [#44](https://github.com/struczentv-hash/lexigraph-beta/pull/44)

## 2026-12-11 — PR #45: Infrastructure — Pin Wrangler CLI for Cloudflare deployment

- **Summary:** Infrastructure — Pin Wrangler CLI for Cloudflare deployment
- **PR:** [#45](https://github.com/struczentv-hash/lexigraph-beta/pull/45)

## 2026-12-11 — PR #46: Fix production API configuration for Cloudflare Static Assets

- **Summary:** Fix production API configuration for Cloudflare Static Assets
- **PR:** [#46](https://github.com/struczentv-hash/lexigraph-beta/pull/46)

## 2026-12-11 — PR #47: Fix ADMIN bootstrap Prisma advisory-lock query

- **Summary:** Fix ADMIN bootstrap Prisma advisory-lock query
- **PR:** [#47](https://github.com/struczentv-hash/lexigraph-beta/pull/47)

## 2026-12-11 — PR #48: Fix Prisma advisory-lock query during login

- **Summary:** Fix Prisma advisory-lock query during login
- **PR:** [#48](https://github.com/struczentv-hash/lexigraph-beta/pull/48)

## 2026-12-11 — PR #49: Docs — Record production authentication acceptance and refresh roadmap

- **Summary:** Docs — Record production authentication acceptance and refresh roadmap
- **PR:** [#49](https://github.com/struczentv-hash/lexigraph-beta/pull/49)

## 2026-12-11 — PR #50: Phase 2.4.3A — Add fail-closed Gemini provider

- **Summary:** Phase 2.4.3A — Add fail-closed Gemini provider
- **PR:** [#50](https://github.com/struczentv-hash/lexigraph-beta/pull/50)

## 2026-12-11 — PR #51: Phase 2.4.3B — Add typed batch analysis contracts

- **Summary:** Phase 2.4.3B — Add typed batch analysis contracts
- **PR:** [#51](https://github.com/struczentv-hash/lexigraph-beta/pull/51)

## 2026-12-11 — PR #52: Fix Phase 2.4.3B — Map sense candidates to source senses

- **Summary:** Fix Phase 2.4.3B — Map sense candidates to source senses
- **PR:** [#52](https://github.com/struczentv-hash/lexigraph-beta/pull/52)

## 2026-12-11 — PR #53: Phase 2.4.3C — Persist and activate validated AI proposals

- **Summary:** Phase 2.4.3C — Persist and activate validated AI proposals
- **PR:** [#53](https://github.com/struczentv-hash/lexigraph-beta/pull/53)

## 2026-12-11 — PR #54: Phase 2.4.3D — Integrate AIJobs worker with Gemini and proposals

- **Summary:** Phase 2.4.3D — Integrate AIJobs worker with Gemini and proposals
- **PR:** [#54](https://github.com/struczentv-hash/lexigraph-beta/pull/54)

## 2026-12-11 — PR #55: Hotfix — Fence invalid AIProposal rejection by active AIJob lease

- **Summary:** Hotfix — Fence invalid AIProposal rejection by active AIJob lease
- **PR:** [#55](https://github.com/struczentv-hash/lexigraph-beta/pull/55)

## 2026-12-11 — PR #56: Phase 2.5.1 — Build persistent vocabulary workspace

- **Summary:** Phase 2.5.1 — Build persistent vocabulary workspace
- **PR:** [#56](https://github.com/struczentv-hash/lexigraph-beta/pull/56)

## 2026-12-11 — PR #57: Phase 2.5.2 — Build graph visualization and relationship management

- **Summary:** Phase 2.5.2 — Build graph visualization and relationship management
- **PR:** [#57](https://github.com/struczentv-hash/lexigraph-beta/pull/57)

## 2026-12-11 — PR #58: Feature — Add CEFR band assignment and graph filters

- **Summary:** Feature — Add CEFR band assignment and graph filters
- **PR:** [#58](https://github.com/struczentv-hash/lexigraph-beta/pull/58)
- **Validation:** CEFR band assignment and filtering — COMPLETED** (PR #58); its production migration was successfully applied on Neon as migration #10 on 12 December 2026.

## 2026-12-11 — PR #59: Docs/CI — Synchronize main after CEFR merge

- **Summary:** Docs/CI — Synchronize main after CEFR merge
- **PR:** [#59](https://github.com/struczentv-hash/lexigraph-beta/pull/59)

## 2026-12-12 — PR #60: Fix main consistency audit: Directional Attributes, API types, and migration records

- **Summary:** Fix main consistency audit: Directional Attributes, API types, and migration records
- **PR:** [#60](https://github.com/struczentv-hash/lexigraph-beta/pull/60)

## 2026-12-12 — PR #61: Docs — Close out PR #60 and synchronize migration status

- **Summary:** Docs — Close out PR #60 and synchronize migration status
- **PR:** [#61](https://github.com/struczentv-hash/lexigraph-beta/pull/61)

## 2026-12-12 — PR #62: Phase 2.5.3 — Persistent import and AI proposal review workflow

- **Summary:** Phase 2.5.3 — Persistent import and AI proposal review workflow
- **PR:** [#62](https://github.com/struczentv-hash/lexigraph-beta/pull/62)

## 2026-12-12 — PR #63: Phase 2.5.4 — Account isolation and role authorization E2E

- **Summary:** Phase 2.5.4 — Account isolation and role authorization E2E
- **PR:** [#63](https://github.com/struczentv-hash/lexigraph-beta/pull/63)
- **Validation:** Phase 2.5.4: account isolation and role authorization E2E (PR #63). The script covers cross-user access/mutation, ADMIN/USER permissions, password operations, session revocation, logout, AIJobs/AIProposals, Bonds, and Clusters. CI passed on the for both push a

## 2026-12-12 — PR #64: docs(phase-2.6.0): publish implementation gap audit and roadmap

- **Summary:** publish implementation gap audit and roadmap
- **PR:** [#64](https://github.com/struczentv-hash/lexigraph-beta/pull/64)

## 2026-12-12 — PR #65: docs: add consolidated Development History

- **Summary:** add consolidated Development History
- **PR:** [#65](https://github.com/struczentv-hash/lexigraph-beta/pull/65)

## 2026-12-12 — PR #66: docs: define Phase 2.6.1 and 2.6.2 implementation scope

- **Summary:** define Phase 2.6.1 and 2.6.2 implementation scope
- **PR:** [#66](https://github.com/struczentv-hash/lexigraph-beta/pull/66)

## 2026-12-12 — PR #67: feat: complete Phase 2.6.1 relationship authoring

- **Summary:** complete Phase 2.6.1 relationship authoring
- **PR:** [#67](https://github.com/struczentv-hash/lexigraph-beta/pull/67)
- **Validation:** 2.6.1 implementation — 12 Dec 2026:** Added graph-level Same Word Connection navigation, Directional Attribute authoring, clearing, and endpoint reversal with direction inversion (PR #67); merged after CI passed.

## 2026-12-12 — PR #68: feat: verify Wordform Engine assessments before activation

- **Summary:** verify Wordform Engine assessments before activation
- **PR:** [#68](https://github.com/struczentv-hash/lexigraph-beta/pull/68)

## 2026-12-12 — PR #69: docs: close out Phases 2.6.1 and 2.6.2

- **Summary:** close out Phases 2.6.1 and 2.6.2
- **PR:** [#69](https://github.com/struczentv-hash/lexigraph-beta/pull/69)

## 2026-12-12 — PR #70: feat(ai): add repeatable Similarity calibration evaluation

- **Summary:** add repeatable Similarity calibration evaluation
- **PR:** [#70](https://github.com/struczentv-hash/lexigraph-beta/pull/70)
- **Validation:** 2.6.3 implementation — 12 Dec 2026:** Merged PR #70: deterministic calibration evaluator and offline CLI, coverage/data-quality diagnostics, error metrics, repeat-run consistency, separate Confidence reporting, and canonical-dedup regression coverage. CI pas

## 2026-12-12 — PR #71: docs: close out Phase 2.6.3 and advance roadmap

- **Summary:** close out Phase 2.6.3 and advance roadmap
- **PR:** [#71](https://github.com/struczentv-hash/lexigraph-beta/pull/71)

## 2026-12-12 — PR #72: feat: complete Phase 2.6.4 Antonym quality and review

- **Summary:** complete Phase 2.6.4 Antonym quality and review
- **PR:** [#72](https://github.com/struczentv-hash/lexigraph-beta/pull/72)

## 2026-12-12 — PR #73: feat(ai): implement Phase 2.6.5 AI Cluster Engine

- **Summary:** implement Phase 2.6.5 AI Cluster Engine
- **PR:** [#73](https://github.com/struczentv-hash/lexigraph-beta/pull/73)
- **Validation:** Phase 2.6.5: AI Cluster Engine (PR #73): user-scoped Cluster context; validated CREATE, REPARENT, MOVE, MERGE and SPLIT operations; atomic AIProposal activation; ownership/hierarchy/membership revalidation; ChangeHistory linkage. CI passed on the exact final P

## 2026-12-12 — PR #74: docs: publish roadmap after Phase 2.6.5

- **Summary:** publish roadmap after Phase 2.6.5
- **PR:** [#74](https://github.com/struczentv-hash/lexigraph-beta/pull/74)

## 2026-12-12 — PR #75: feat: complete Phase 2.6.6 batch import and proposal review

- **Summary:** complete Phase 2.6.6 batch import and proposal review
- **PR:** [#75](https://github.com/struczentv-hash/lexigraph-beta/pull/75)

## 2026-12-12 — PR #76: feat: complete batch import and proposal review UX

- **Summary:** complete batch import and proposal review UX
- **PR:** [#76](https://github.com/struczentv-hash/lexigraph-beta/pull/76)

## 2026-12-12 — PR #77: fix(ai): update Gemini default model to 3.5 Flash-Lite

- **Summary:** update Gemini default model to 3.5 Flash-Lite
- **PR:** [#77](https://github.com/struczentv-hash/lexigraph-beta/pull/77)

## 2026-12-12 — PR #78: docs: approve UI rework roadmap and prepare UI-1.0

- **Summary:** approve UI rework roadmap and prepare UI-1.0
- **PR:** [#78](https://github.com/struczentv-hash/lexigraph-beta/pull/78)

## 2026-12-12 — PR #79: docs: synchronize UI rework audit with PR #78 baseline

- **Summary:** synchronize UI rework audit with PR #78 baseline
- **PR:** [#79](https://github.com/struczentv-hash/lexigraph-beta/pull/79)
- **Validation:** merged successfully (); Lexigraph CI passed on . Netlify deploy preview succeeded. Cloudflare preview build reported failed/not deployed; the PR was documentation-only and did not change production.

## 2026-12-12 — PR #80: feat(ui): establish semantic design color tokens

- **Summary:** establish semantic design color tokens
- **PR:** [#80](https://github.com/struczentv-hash/lexigraph-beta/pull/80)
- **Validation:** merged as ; Lexigraph CI completed successfully on , and the Netlify deploy preview passed. The PR introduced 27 semantic CSS tokens while preserving the Dark Navy baseline.

## 2026-12-12 — PR #81: refactor(ui): tokenize shared shell color roles

- **Summary:** tokenize shared shell color roles
- **PR:** [#81](https://github.com/struczentv-hash/lexigraph-beta/pull/81)
- **Validation:** merged as ; Lexigraph CI passed on , and the Netlify deploy preview passed. It added 8 shared-shell tokens.

## 2026-12-12 — PR #82: refactor(ui): add form and feedback color tokens

- **Summary:** add form and feedback color tokens
- **PR:** [#82](https://github.com/struczentv-hash/lexigraph-beta/pull/82)
- **Validation:** merged at ; Lexigraph CI passed on ; added 11 form/feedback tokens.

## 2026-12-12 — PR #83: refactor(ui): tokenize graph and vocabulary colors

- **Summary:** tokenize graph and vocabulary colors
- **PR:** [#83](https://github.com/struczentv-hash/lexigraph-beta/pull/83)
- **Validation:** merged at ; Lexigraph CI passed on , and Netlify Deploy Preview passed; added Graph/Vocabulary-specific semantic roles.

## 2026-12-12 — PR #84: refactor(ui): tokenize import workspace colors

- **Summary:** tokenize import workspace colors
- **PR:** [#84](https://github.com/struczentv-hash/lexigraph-beta/pull/84)
- **Validation:** merged at ; Lexigraph CI passed on , and Netlify Deploy Preview passed; added Import workspace semantic roles.

## 2026-12-12 — PR #85: refactor(ui): complete shared and admin semantic color tokens

- **Summary:** complete shared and admin semantic color tokens
- **PR:** [#85](https://github.com/struczentv-hash/lexigraph-beta/pull/85)
- **Validation:** merged at  from head SHA . Lexigraph CI passed on the exact PR head and again on the main push. Netlify Deploy Preview passed. Cloudflare's PR preview reported Failed / Not deployed on the PR head; a successful production Cloudflare deployment after mer

## 2026-12-12 — PR #86: docs(ui): record PR 85 merge and theme audit

- **Summary:** record PR 85 merge and theme audit
- **PR:** [#86](https://github.com/struczentv-hash/lexigraph-beta/pull/86)

## 2026-12-12 — PR #87: fix(ui): improve UI-1.0 focus visibility and contrast

- **Summary:** improve UI-1.0 focus visibility and contrast
- **PR:** [#87](https://github.com/struczentv-hash/lexigraph-beta/pull/87)
- **Validation:** merged at ; exact-head Lexigraph CI and Netlify Deploy Preview passed.

## 2026-12-12 — PR #88: docs(ui): define UI-1.0 responsive and visual QA gate

- **Summary:** define UI-1.0 responsive and visual QA gate
- **PR:** [#88](https://github.com/struczentv-hash/lexigraph-beta/pull/88)

## 2026-12-12 — PR #89: fix(ui): add responsive overflow safeguards

- **Summary:** add responsive overflow safeguards
- **PR:** [#89](https://github.com/struczentv-hash/lexigraph-beta/pull/89)

## 2026-12-12 — PR #90: fix(cloudflare): align Wrangler Worker name with production

- **Summary:** align Wrangler Worker name with production
- **PR:** [#90](https://github.com/struczentv-hash/lexigraph-beta/pull/90)
- **Validation:** merged at  from exact head . Its Cloudflare bot reported the preview as `Deployed` for that exact head (`https://86cacbe6-lexigraph-beta.struczentv.workers.dev`); Netlify Deploy Preview and exact-head Lexigraph CI also succeeded. The fix adds the top-le

## 2026-12-12 — PR #91: docs(ui): record PR #90 Cloudflare preview verification

- **Summary:** record PR #90 Cloudflare preview verification
- **PR:** [#91](https://github.com/struczentv-hash/lexigraph-beta/pull/91)

## 2026-12-12 — PR #92: feat(ui): implement per-account appearance theme engine

- **Summary:** implement per-account appearance theme engine
- **PR:** [#92](https://github.com/struczentv-hash/lexigraph-beta/pull/92)
- **Validation:** 12 December 2026:** PR #92 merged at . The per-account Dark/Light Theme Engine and Appearance preferences are implemented. Main-push Lexigraph CI run #1012 passed, including migration checks against the CI test database. Neon production migration and Cloudfl

## 2026-12-12 — PR #93: docs: sync UI-1.0 status after PR 92

- **Summary:** sync UI-1.0 status after PR 92
- **PR:** [#93](https://github.com/struczentv-hash/lexigraph-beta/pull/93)
- **Validation:** merged to `main` at ; main-push Lexigraph CI run #1027 (run ID ) completed successfully. All frontend, backend, Prisma, migration-on-CI-database, domain, and HTTP E2E steps passed.

## 2026-12-12 — PR #94: docs: record UI-1.0 QA progress after PR 93

- **Summary:** record UI-1.0 QA progress after PR 93
- **PR:** [#94](https://github.com/struczentv-hash/lexigraph-beta/pull/94)
- **Validation:** merged to `main` at ; main-push Lexigraph CI run #1032 completed successfully, including frontend/backend builds, Prisma migration checks against the CI database, and Phase 2.5.4 HTTP E2E.

## 2026-12-12 — PR #95: fix(ui): apply custom HEX colors during live preview

- **Summary:** apply custom HEX colors during live preview
- **PR:** [#95](https://github.com/struczentv-hash/lexigraph-beta/pull/95)

## 2026-12-12 — PR #96: docs: sync UI-1.0 QA status after PR 95

- **Summary:** sync UI-1.0 QA status after PR 95
- **PR:** [#96](https://github.com/struczentv-hash/lexigraph-beta/pull/96)

## 2026-12-12 — PR #97: fix(ui): diagnose appearance preferences missing after sign-in

- **Summary:** diagnose appearance preferences missing after sign-in
- **PR:** [#97](https://github.com/struczentv-hash/lexigraph-beta/pull/97)

## 2026-12-12 — PR #98: docs: reconcile project status and UI-1.0 QA records

- **Summary:** reconcile project status and UI-1.0 QA records
- **PR:** [#98](https://github.com/struczentv-hash/lexigraph-beta/pull/98)

## 2026-12-13 — PR #99: feat: deliver Phase 2.6.7 ChangeHistory and 2.6.8 regression coverage

- **Summary:** deliver Phase 2.6.7 ChangeHistory and 2.6.8 regression coverage
- **PR:** [#99](https://github.com/struczentv-hash/lexigraph-beta/pull/99)
- **Validation:** Status:** PR #99 merged at ; main-push CI run #49044883809 passed. No schema/migration, production database, production deployment, Gemini/provider, or paid-service change was included.

## 2026-12-13 — PR #100: feat(ui): complete UI-1.1 navigation cleanup

- **Summary:** complete UI-1.1 navigation cleanup
- **PR:** [#100](https://github.com/struczentv-hash/lexigraph-beta/pull/100)

## 2026-12-13 — PR #101: feat(ui): redesign compact vocabulary library

- **Summary:** redesign compact vocabulary library
- **PR:** [#101](https://github.com/struczentv-hash/lexigraph-beta/pull/101)
- **Validation:** merged to `main` at ; exact-head CI run #49048560362 passed.

## 2026-12-13 — PR #102: feat(ui): unify vocabulary entry workflows

- **Summary:** unify vocabulary entry workflows
- **PR:** [#102](https://github.com/struczentv-hash/lexigraph-beta/pull/102)
- **Validation:** merged to `main` at ; exact-head CI run #49049173028 passed.

## 2026-12-13 — PR #103: feat(ui): add graph focus mode

- **Summary:** add graph focus mode
- **PR:** [#103](https://github.com/struczentv-hash/lexigraph-beta/pull/103)
- **Validation:** merged to `main` at ; exact-head Lexigraph CI run #49049599261 passed.

## 2026-12-13 — PR #104: feat(ui): separate Bond Management into category tabs

- **Summary:** separate Bond Management into category tabs
- **PR:** [#104](https://github.com/struczentv-hash/lexigraph-beta/pull/104)
- **Validation:** merged to `main` at ; exact-head CI run #49050262927 passed and main-push CI run #49052802649 passed.

## 2026-12-13 — PR #105: feat(ui): refresh Account & Admin experience

- **Summary:** refresh Account & Admin experience
- **PR:** [#105](https://github.com/struczentv-hash/lexigraph-beta/pull/105)
- **Validation:** merged to `main` at ; exact-head CI run #49053578228 passed and main-push CI run #49060160785 passed.

## 2026-12-13 — PR #106: docs(ui): reconcile UI rework status and final QA gates

- **Summary:** reconcile UI rework status and final QA gates
- **PR:** [#106](https://github.com/struczentv-hash/lexigraph-beta/pull/106)
- **Validation:** merged at ; main-push CI run #49071405897 passed.

## 2026-12-13 — PR #107: fix(ui): improve graph keyboard accessibility

- **Summary:** improve graph keyboard accessibility
- **PR:** [#107](https://github.com/struczentv-hash/lexigraph-beta/pull/107)
- **Validation:** merged at ; exact-head CI run #49071943262 and main-push CI run #49075218867 passed.

## 2026-12-13 — PR #108: docs(ui): reconcile UI-1.7 closeout status

- **Summary:** reconcile UI-1.7 closeout status
- **PR:** [#108](https://github.com/struczentv-hash/lexigraph-beta/pull/108)
- **Validation:** documentation reconciliation merged at ; merge-commit CI run #49086591835 completed successfully.

## 2026-12-15 — PR #109: docs(ui): record production smoke check and PR108 baseline

- **Summary:** record production smoke check and PR108 baseline
- **PR:** [#109](https://github.com/struczentv-hash/lexigraph-beta/pull/109)

## 2026-12-15 — PR #110: docs(media): define public library and private user media architecture

- **Summary:** define public library and private user media architecture
- **PR:** [#110](https://github.com/struczentv-hash/lexigraph-beta/pull/110)
- **Validation:** merged to `main` at . Main-push CI run #49440547216 was still in progress at the time of this update; do not record it as passed until it completes. R2 pricing/billing verification and explicit provisioning approval remain required.

## 2026-12-15 — PR #111: feat(media): complete M0 and add R2 storage foundation

- **Summary:** complete M0 and add R2 storage foundation
- **PR:** [#111](https://github.com/struczentv-hash/lexigraph-beta/pull/111)

## 2026-12-15 — PR #112: feat(media): add MediaAsset metadata schema and lifecycle constraints

- **Summary:** add MediaAsset metadata schema and lifecycle constraints
- **PR:** [#112](https://github.com/struczentv-hash/lexigraph-beta/pull/112)

## 2026-12-16 — PR #113: feat(media): implement M3–M6 Media System

- **Summary:** implement M3–M6 Media System
- **PR:** [#113](https://github.com/struczentv-hash/lexigraph-beta/pull/113)
- **Validation:** merged at ; main-push CI run  passed. Live R2 and rendered UI validation remain outstanding.

## 2026-12-17 — PR #115: feat(media): reconcile M7-M9 and prepare production rollout

- **Summary:** Consolidated M7 account lifecycle/recovery, M8 automated integration checks, and a protected manual M9 rollout workflow. The isolated live R2 test skipped because test-bucket secrets were absent; it was not a live R2 pass.
- **PR:** [#115](https://github.com/struczentv-hash/lexigraph-beta/pull/115)
- **Validation:** Exact final-head CI passed: 38 test files / 259 tests, frontend/backend typechecks and builds, Prisma validation/migration checks, PostgreSQL constraints/API checks, and HTTP lifecycle E2E. Isolated live R2 QA safely skipped because separate test-bucket secrets were absent; it was not a live R2 pass.

## 2026-12-17 — PR #116: docs(media): assess card-free storage providers

- **Summary:** Recorded the binding no-payment-method policy and owner-selected Neon Object Storage direction; no code, schema, migration, production configuration, or deployment changed.
- **PR:** [#116](https://github.com/struczentv-hash/lexigraph-beta/pull/116)

## 2026-12-18 — PR #118: docs(media): complete Neon storage N1 pre-implementation audit

- **Summary:** Merged the documentation-only N1 audit and recorded the provider migration constraints, storage operation inventory, and implementation phase boundaries.
- **PR:** [#118](https://github.com/struczentv-hash/lexigraph-beta/pull/118)

## 2026-12-20 — PR #119: feat(media): implement Neon Object Storage N2–N8

- **Summary:** Merged the provider-neutral storage boundary, Neon S3-compatible adapter, upload/verification/read/delete/list operations, durable monthly transfer reservations, isolated Neon QA workflow, migration-inventory workflow, and approval-gated production rollout workflow. The obsolete R2 production verification and live-QA workflows were removed.
- **PR:** [#119](https://github.com/struczentv-hash/lexigraph-beta/pull/119)
- **Merge:** `6b4cf7b6868510026cba1102d748081d56d0c2df`.
- **CI:** Exact-head PR checks passed on the PR head; post-merge run [#1609](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/50567652635) passed on the merge commit, including tests, frontend/backend typechecks and builds, Prisma validation/migration sync, PostgreSQL migration/constraint checks, integration API checks, and readiness checks.
- **External gates:** The isolated Neon live-QA workflow and rendered desktop/mobile media QA have not yet been recorded as passed. The read-only production ACTIVE MediaAsset inventory also remains unverified. Production rollout remains approval-gated.


## 2026-12-23 — PR #120: fix(media): harden transfer accounting and background/cache maintenance

- **Summary:** Merged media reliability hardening: durable orphan-sweep scheduling migration, migration-before-Render-deploy ordering in the guarded rollout workflow, viewport-triggered image loading, independent background-layer updates, and correct transfer reservation refunds on fetch and partial-stream failures.
- **PR:** [#120](https://github.com/struczentv-hash/lexigraph-beta/pull/120)
- **Merge:** `73d591a9fb4362df8de4c4b602b7d443a24f3fbd`.
- **CI:** Exact final-head run [#1654](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51491707096) passed: 40/40 test files, 268/268 tests, frontend/backend typechecks and builds, Prisma validation and PostgreSQL integration checks, and zero npm audit vulnerabilities.

## 2026-12-24 — PR #121: fix(media): show graph background and admin user avatars

- **Summary:** Rendered the selected Graph workspace image directly within the graph canvas and displayed selected USER avatars in ADMIN User Management using authenticated media reads, lazy loading, and the username-initial fallback.
- **PR:** [#121](https://github.com/struczentv-hash/lexigraph-beta/pull/121)
- **Merge:** `77b0f0aa7b5c133d70247cf3d205232e78919c60`.
- **CI:** Post-merge run [#1671](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51501167702) passed on the merge commit.
- **Production acceptance:** The owner reported that production website testing was complete and no further bugs were found. The supplied Render log confirms the same merge commit was deployed, the API started successfully, and Prisma reported no pending migrations.


## 2026-12-24 — PR #122: docs: close Media System phase and clarify AI activation

- **Summary:** Closed the owner-accepted Media System phase in the roadmap and clarified that AI import analysis is implemented behind explicit Gemini runtime gates; production Gemini remains disabled.
- **PR:** [#122](https://github.com/struczentv-hash/lexigraph-beta/pull/122)
- **Merge:** `f46b05af8973a33cfa1823a564d6d86b7949a259`.

## 2026-12-24 — PR #123: fix(ai): pause Gemini queue on quota and auth failures

- **Summary:** Added durable project-wide AI queue pause state, quota deferral that restores the claim-time attempt increment, Retry-After/Google RetryInfo parsing, escalating fallback cooldowns, and separate handling for per-request token-limit responses, HTTP 400, and HTTP 401/403.
- **Additional controls:** Added ADMIN-only cancellation of PENDING jobs and ADMIN-only queue resume after configuration correction. Import UI now displays “Đang chờ quota” and safe wait reasons.
- **Request-size guard:** Added countTokens preflight with a configurable internal ceiling (default 100,000), 20% headroom, and a schema-size estimate. countTokens is not treated as a hard upper bound; request-size HTTP 400 or explicitly identified per-request token-limit 429 responses are isolated to the affected job.
- **PR:** [#123](https://github.com/struczentv-hash/lexigraph-beta/pull/123).
- **Branch:** `fix/ai-queue-quota-governance`.
- **Validation:** Exact-head CI run [#1801](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51619296432) passed on final PR head `c607d245708a0d66484a2a7221a1745ea62bd2f2`: 298/298 unit tests across 42 files, TypeScript checks, production builds, Prisma/PostgreSQL integration, API readiness checks, and dependency security audit. PR merged at `b50a8320bfbc76545b69d2efee44e2f2b4091588`.
- **Safety:** Gemini remains disabled. No API key, Render configuration, production deployment, paid provider, or billing setting was changed.


## 2026-12-24 — PR #123 owner-review corrections

- **Configuration classification:** Queue-wide pause now includes HTTP 401/403, HTTP 400 carrying `API_KEY_INVALID` or `FAILED_PRECONDITION`, and HTTP 404 for an unavailable configured model. Ordinary HTTP 400 request validation failures remain isolated to the individual job. Provider response bodies are parsed in memory only and are not logged or persisted.
- **Graph context:** Gemini receives a bounded relevant graph slice selected by incoming lexical overlap plus direct one-hop Bond neighbors. Sense examples and text fields are compacted; unrelated profiles, dangling Bonds, and unrelated Clusters are omitted. The full graph remains available to backend proposal validation. The request-size error now says “estimated request size” and directs the user to reduce the incoming batch.
- **Daily quota:** Daily quota IDs such as `GenerateRequestsPerDayPerProjectPerModel-FreeTier` are recognized and deferred until at least the next midnight Pacific Time. Every 429 increments the shared backoff rung; the effective delay is the greater of provider guidance and the app's escalating 1m/5m/30m/6h backoff.
- **Configuration example:** Added `GEMINI_MAX_INPUT_TOKENS=100000` to `apps/api/.env.example`.
- **Tests added:** API_KEY_INVALID, FAILED_PRECONDITION, model 404, daily quota reset horizon, provider hint plus escalating backoff, bounded graph selection, and worker routing/retention of the full validation graph.
- **Validation:** The final implementation was merged as `b50a8320bfbc76545b69d2efee44e2f2b4091588` after exact-head CI run #1801 passed. Gemini remains disabled; no Render environment change or production deployment was performed by the merge.

## 2026-12-25 — PR #126: fix(ai): keep batches when a proposed MeaningBond already exists

- **Summary:** Activation now keeps an existing MeaningBond unchanged instead of rejecting the whole batch when a proposal repeats its SenseNode pair. Existing-to-existing relationships that rely on omitted sense summaries are discarded. The large graph-context test has a longer timeout, and the partial-graph visibility limit is documented.
- **PR:** [#126](https://github.com/struczentv-hash/lexigraph-beta/pull/126).
- **Branch:** `fix/ai-duplicate-bond-batch-rejection`.
- **Safety:** Gemini remains disabled. No production migration, deployment, configuration, or billing change.

## 2026-12-25 — PR #127: fix(ai): record MeaningBond activation status and close the duplicate race

- **Summary:** MeaningBonds are created with conflict skipping, closing the concurrent-activation race. The proposal payload and review screen show each Meaning relationship's activation status. The omitted-summary rule moved from the parser, where it did not run for worker jobs, to activation.
- **PR:** [#127](https://github.com/struczentv-hash/lexigraph-beta/pull/127).
- **Branch:** `fix/ai-bond-activation-status`.
- **Safety:** Gemini remains disabled. No production migration, deployment, configuration, or billing change.


## 2026-12-25 — PR #129 merged: Lexigraph 2.0-C Multi-Workspace backend

- **Summary:** Added the Workspace, WorkspaceWordProfile, and WorkspaceSenseNode schema foundation; safe legacy backfill; atomic Default Workspace provisioning for USER and ADMIN creation; owner-scoped Workspace CRUD and membership APIs; ALL/CUSTOM selection invariants; and filtered graph projection.
- **Merge:** `1d329b4bb180e298f6f0bc20f74c0fa1d58a28b2`.
- **Safety:** CI migration and PostgreSQL constraint checks used isolated test databases. No production migration, backfill, or deployment was performed.

## 2026-12-25 — PR #130 opened: combined Lexigraph 2.0-D Workspace UI and 2.0-E TSV import

- **Summary:** One PR implements the active Workspace switcher and management UI, WordProfile membership and ALL/CUSTOM SenseNode controls, Workspace-filtered graph rendering, and strict TSV column mapping, preview, row validation, canonical reuse/create, explicit commit, idempotency, and ImportBatch/ImportBatchRow provenance.
- **Data integrity:** Canonical vocabulary remains user-owned and shared across Workspaces. Preview does not create canonical records; invalid rows are retained as invalid and skipped at commit. Missing Vietnamese meanings are never fabricated, existing user data is not overwritten, and AI is not required.
- **Documentation:** Added `docs/technical/workspace.md` and updated the roadmap and ongoing status.
- **Validation:** Full exact-head CI run #51729815082 passed on consolidated head `d216161`, including unit tests, frontend/backend typechecks and builds, Prisma validation/migration synchronization, PostgreSQL migrations/constraints/integration, readiness checks, and security audit. PR #130 is Ready for Review; owner review and merge are pending. Vocabulary Packs (2.0-F) remain out of scope.
- **Safety:** Gemini remains disabled. No production migration, production backfill, deployment, provider configuration, payment, or billing changes.


## 2026-12-25 — Hotfix #138: restructure Vocabulary Workspace around WordProfile

- **PR:** [#138](https://github.com/struczentv-hash/lexigraph-beta/pull/138), branch `hotfix/vocabulary-workspace-structure-pr138`.
- **Documentation-first:** recorded the approved page hierarchy and responsive/accessibility acceptance in `docs/The_Ongoing.md`, `docs/Owner_Decisions.md`, `docs/roadmap/03_ui-rework.md`, and `docs/archive/07_vocabulary-workspace-structure-hotfix.md` before implementation.
- **Implementation:** global Search moved to the top row; Word List remains the left column with no duplicate search field; page heading, editor and dominant WordProfile occupy the right column; SenseNodes are accessible single-open accordions; WordProfile-level pronunciation, lexical type, CEFR and POS summary appear after the Sense list. Mobile preserves both columns.
- **Commits:** documentation baseline `9c17285b4c5c54975294d61adf4efaa5178179b6`; implementation commits `1faa7d871d703d85be34ef1b90a00264685b2f44` and `18d8b5857c17951fc6f13146559f1014ae2f6eb9`.
- **Preservation:** existing search matching, Workspace filtering, canonical records, API contracts and CRUD actions remain unchanged. No backend/schema/migration/production/Gemini/payment changes.
- **Validation:** implementation pushed; exact-head CI pending. No merge or deployment.


## 2026-12-25 — Hotfix #137 merged: Vocabulary Workspace visual refinement

- **Merge:** `a25453aa44bef701e022ec9cee0b8a5b986cbd85`.
- **Exact-head CI:** run #51814633574 passed on `a06897f41044d597cf8bd91fc8d65970cf1c440a`.
- **Scope:** visual refinement of Word List, WordProfile header/POS metadata and Meaning cards. No backend/API/schema/migration/domain changes.
- **Follow-up:** owner clarified the full page structure, leading to Hotfix #138.


## 2026-12-26 — PR #138 merged: fix(ui): restructure Vocabulary Workspace around WordProfile

- **Summary:** Moved Search to a global top row, retained the Word List on the left and made the selected WordProfile the dominant right-hand area. SenseNodes are displayed as accessible accordions; the mobile layout keeps both columns.
- **PR:** [#138](https://github.com/struczentv-hash/lexigraph-beta/pull/138)
- **Merge:** `3780af893f799f66e650363450c47c4e9b47d99a`.
- **Validation:** Exact-head CI on `9cb7b500fd3e80e37accab753f813c0358427354` passed; Workers build succeeded.
- **Follow-up:** Owner requested removal of the duplicate bottom Profile Information panel, moving pronunciation/CEFR to the WordProfile header, POS only per Sense, and stronger Vietnamese meaning typography. Tracked in Hotfix #139.


## 2026-12-26 — Hotfix #139 implementation: WordProfile header and Sense hierarchy

- **Branch:** `hotfix/vocabulary-profile-header-senses-pr139`.
- **Documentation-first commit:** `9d79fcb860dd070d4ae7a20fc192058284292120`.
- **Implementation commit:** `883f139d3c8516299fab1dbe8a050c04bfe2c085`.
- **Changes:** removed the duplicate bottom Profile Information panel; moved pronunciation and CEFR Band into the top WordProfile header; moved WordProfile edit/delete actions into that header; kept POS per Sense; reordered each Sense summary so Vietnamese meaning comes first and receives larger, heavier, highlighted styling, with English definition secondary.
- **Preservation:** no backend/API/schema/migration/domain changes; existing Search, Workspace filtering, canonical data, Sense accordions and CRUD actions retained.
- **Validation:** implementation committed; PR/CI status pending at time of this documentation update. No merge or deployment.


### Hotfix #139 visual follow-up — 26 December 2026

- Light Appearance: slightly darker outer canvas to increase separation from white Word List, Search and WordProfile surfaces.
- Navy Appearance: brighten Search, Word List and WordProfile interiors for clearer hierarchy against the dark canvas.
- Hide absent pronunciation and CEFR metadata entirely; do not render placeholder labels or “Not added” / “Not assigned”.


## 2026-12-26 — Hotfix #139 merged and Hotfix #140 scoped

- PR #139 merged by the owner after exact-head CI passed. The merged refinement removed duplicate Profile Information, moved optional pronunciation/CEFR into the header, retained POS per Sense, and emphasized Vietnamese meaning.
- Owner's next visual review identified excess whitespace above the WordProfile, asymmetrical Sense title alignment, and supporting Sense details (POS, examples, actions) appearing too small and visually detached.
- Hotfix #140 is scoped as a presentation-only refinement: compact vertical rhythm, balanced single-row Sense heading, and better scale/grouping for supporting content. No backend/API/schema/migration/domain changes.


### Hotfix #140 implementation — 26 December 2026

- **Branch:** `hotfix/vocabulary-workspace-spacing-sense-alignment-pr140`.
- **Documentation-first commit:** `2cf1646d4a6c9a23439bff782395b0c88fae385e`.
- **Implementation commit:** `80aa1eaa0f470d65077140d8e95940e22cdb7a0a`.
- **Changes:** tightened page-heading/profile spacing and internal WordProfile gaps; centered Sense index, POS, Vietnamese meaning and accordion control on one row; increased supporting text/action sizes; grouped the empty-example state and expanded content with the Sense.
- **Validation:** committed; exact-head CI pending. No merge/deployment.


## 2026-12-26 — Hotfix #140 merged; Hotfix #141 scoped

- PR #140 merged by the owner after exact-head CI passed. It tightened WordProfile spacing and balanced the Sense row.
- Owner's next direction: remove the pill/bubble treatment around Vietnamese meaning; present it as the standalone visual headline in a larger editorial/custom-feeling typeface. Arrange each Sense as number → meaning, with POS, Pronunciation and CEFR Band grouped at the far right, separate from meaning. Strengthen the divider between WordProfile title and Sense section and strengthen the Sense card border.
- Hotfix #141 is presentation-only. No API/schema/migration/domain changes. Wait for exact-head CI and owner review; no merge/deployment without approval.


### Hotfix #141 implementation — 26 December 2026

- **Branch:** `hotfix/sense-editorial-layout-pr141`.
- **Documentation-first commit:** `f042a2b4152d170f3a4d53c957f0d77a3cc8643c`.
- **Implementation commit:** `112e483e520072a253dcd975559b43b33af81666`.
- **Changes:** Vietnamese meaning is standalone, larger and editorially typeset; POS, pronunciation and CEFR form a separate right-aligned metadata group; strengthened WordProfile divider and Sense border; responsive mobile metadata placement.
- **Validation:** implementation committed; exact-head CI pending. No merge/deployment.


## 2026-12-26 — PR #141 merged; Graph Focus Mode refinement #142 scoped

- PR #141 (Sense editorial layout) was merged into main at `e21cfb48b00ee89d58f3b51e5321b6d55e936bb8`.
- Owner reviewed Graph Focus Mode and requested a true application takeover: graph overlays the navigation rail and topbar; only the Exit Focus Mode control remains visible.
- Owner also requested removal of the existing Selected Meaning / Same Word Connection panel. Its functionality is not to be redesigned in this change; the owner will provide a separate direction later.
- Hotfix #142 is presentation/UI-only. No data, API, schema, migration or graph relationship changes.


## 2026-12-26 — Hotfix #142 owner decisions applied

- Owner selected **Literata** for Vietnamese Sense meanings.
- Owner confirmed the Selected Meaning / Same Word Connection panel and `Include in new Cluster` checkbox should be temporarily removed. Creating Clusters from graph selections is temporarily unavailable; existing Cluster records and membership management remain.
- Full-viewport Focus Mode leaves only Exit Focus Mode visible. Exact-head CI and owner review required; no merge/deploy.


## 2026-12-26 — PR #144 merged; PR #145 Phase D+E approved

- PR #144 merged to main at 835e41e844260d381484b35b49af3a6f92b4553d. It delivered Workspace-scoped Node/Cluster layout persistence and the interactive inline-SVG Spatial Canvas. Exact-head CI passed on 25ad9dc24e7c120325f6628c5bbd30ec4dd3ef2e; production migration and deployment were not performed.
- Owner approved PR #145 combining Spatial Workspace Phase D (Relationship and Physics Engine) and Phase E (Animation and Performance). Approved behavior: Similarity-strength attraction; weaker WordformBond attraction; Antonym Bonds display-only; collision response may move only unanchored objects; anchored members stay fixed during Cluster movement; nested Clusters remain distinct; bounded/damped rAF simulation sleeps when stable; no per-frame React state updates; batched layout persistence; reduced-motion support.
- Phase F integration/acceptance remains separate. No merge, production migration, deployment, paid service/billing change or Gemini activation is authorized.


## 2026-12-26 — PR #145 Phase D+E implementation and CI

- Implemented the approved relationship/physics engine and animation/performance lifecycle on branch feat/spatial-relationship-physics-animation-pr145.
- Exact-head commit: bbe3ec7e6d709c689f6fc7a16c8ac133e94f9846. GitHub Actions run #51958193468 completed successfully.
- Domain tests, Vocabulary Pack acceptance tests, frontend TypeScript/build, backend TypeScript/build, Prisma/database verification, HTTP E2E, runtime readiness checks and dependency security audit passed.
- PR #145 subsequently merged at 2de0d3acfdc3effdc4ce5b5112c38266efb03e28; see its merged PR entry above. Phase F remains separate. No production migration, deployment, paid-service/billing change or Gemini activation occurred.


## 2026-12-26 — PR #145 merged; Phase F authorized

- PR #145 (combined Spatial Workspace Phase D + E) merged to `main` at `2de0d3acfdc3effdc4ce5b5112c38266efb03e28`.
- Exact-head GitHub Actions run #51958433599 passed on `42838c4b01b9298bfb16dcca2835bf1ae9cf8697`.
- Owner authorized Phase F Integration and Acceptance as PR #146.
- Phase F acceptance will exercise the real NestJS HTTP API and PostgreSQL for Workspace isolation, independent Workspace layouts, ALL/CUSTOM projection filtering, stale revision rejection, ownership checks, deletion cleanup, and canonical semantic non-mutation. CI will also run full typechecks, builds, tests, migration verification, and security audit.
- No production migration, backfill, deployment, paid service/billing change, or Gemini activation is authorized.


## 2026-12-26 — PR #146 Phase F implemented; exact-head CI passed

- Added PostgreSQL-backed HTTP acceptance at `apps/api/scripts/verify-spatial-layout.mjs` and wired it into the main CI workflow.
- Verified independent Node/Cluster positions across Workspaces, fixed-anchor persistence, ALL/CUSTOM projection, cross-User and foreign-ID rejection, stale revision protection, and layout cleanup after Workspace/SenseNode/Cluster deletion.
- Before/after snapshots confirmed layout-only API operations did not mutate WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters or ClusterMemberships.
- Added a best-effort layout flush when the Graph component unmounts or switches Workspace, preventing debounce cleanup from discarding the latest pending snapshot.
- Exact-head commit: `8eb001ca88250b34929eadbb2a88123cc533b88e`. Pull-request workflow run #51960732820 passed; push workflow run #51960725893 also passed.
- PR #146 subsequently merged at de5c39e64a3e9298d9e47cda5672ee64a578f844; see its merged PR entry above. No production migration, backfill, deployment, paid service/billing change or Gemini activation occurred.


## 2026-12-27 — PR #149 owner review follow-up

The owner reviewed PR #149 at head `2de6381` and requested four pre-merge corrections: SVG callback-ref wheel listener lifecycle; Workspace-correct queued final flushes; authoritative server revision/position reconciliation to stop stale retry loops; and confirmation before Reset layout. Component-level tests are explicitly required for the first three issues. Work is being applied to the existing PR branch; no merge or production rollout is authorized by this request.


## 2026-12-27 — PR #149 review corrections implemented

- Replaced the canvas-height-dependent wheel effect with a native non-passive wheel listener installed and removed by the mounted SVG callback ref.
- Workspace visibility IDs are now captured from the matching fetched graph projection and stored by Workspace. Final flush captures a layout snapshot, queues it when another save is in flight, and drains queued Workspace snapshots serially through the corresponding acknowledged baseline.
- Save responses reconcile submitted records against the server-returned coordinates, anchor state, and revision. A stale rejected position is replaced with the authoritative server value; newer local edits made after submission are preserved and rebased. Immediate retry-on-diff was removed.
- Reset layout now asks for explicit confirmation before clearing manual positions.
- Added GraphWorkspace component lifecycle regression tests for SVG callback-ref listener attach/detach/remount, Workspace switch with an in-flight save and queued final flush, component unmount flush, stale higher-revision response reconciliation/no retry, and reset confirmation. Existing domain tests cover the pure reconciliation rules.
- Exact-head PR workflow #52045328260 and push workflow #52045321260 both passed on `1db2f7b9c9e4025d3e0f319e41d3f6e5703c4cb1`. Vitest reported 54 test files and 369 passing tests, including 5 tests in `src/GraphWorkspace.component.test.tsx`. Frontend/backend typechecks and builds, Prisma migration verification, PostgreSQL/HTTP acceptance and security audit all passed. PR #149 subsequently merged at 7b89035a48998141524cd103402845191f3947cd; no production deployment or data operation is implied.


## 2026-12-27 — Graph Background constraint hotfix scoped

- Root cause confirmed: migration `20261216000000_restrict_panel_background_keys` defines `BackgroundPreference_scope_key_check` with WORKSPACE keys limited to `VOCABULARY`, `GRAPH`, and `IMPORT`. The Graph Background UI and service already use `GRAPH_CANVAS` and `GRAPH_CANVAS:<workspace UUID>`, so the database rejects the preference upsert after image upload completes.
- Owner requested a new additive migration only; historical migration files must remain unchanged.
- Required database verification: exercise real PostgreSQL inserts for both supported Graph Canvas keys and assert rejection of malformed Graph Canvas keys. Prisma-mocked unit tests do not replace this constraint test.
- Required upload failure handling: if the preference PUT fails after successful upload completion, request deletion through the existing media API. If cleanup fails, clearly tell the user the asset ID and that it may remain in their media quota. Do not delete the uploaded asset if preference persistence succeeded and only a later refresh failed.
- Documentation-first scope record. No implementation, merge, production migration or deployment recorded yet.


## 2026-12-27 — PR #150 Graph Background constraint fix implemented

- Created PR #150 from a documentation-first branch: https://github.com/struczentv-hash/lexigraph-beta/pull/150.
- Added the new migration `20261227000000_allow_graph_canvas_background_keys`; the original `20261216000000_restrict_panel_background_keys` migration is untouched.
- Extended the real PostgreSQL constraint verification script to insert shared and Workspace-specific Graph Canvas preferences and reject a malformed UUID key with SQLSTATE `23514`. Test MediaAsset and BackgroundPreference rows are removed before the verification transaction continues.
- Graph upload now validates Workspace selection before upload and queues deletion through `DELETE /media/assets/:assetId` if the post-upload preference write fails. Cleanup failure is reported with the asset ID. Successful preference persistence followed by a refresh failure does not delete the image.
- Added three focused helper tests. Exact-head push CI #52050243193 and pull-request CI #52050247777 both passed on `83ec425f80e66cadea337aee76b03fd100ccfb33`. PostgreSQL constraint verification, Prisma migration synchronization, domain tests, typechecks, builds, PostgreSQL/HTTP acceptance, runtime checks and security audit passed. PR #150 subsequently merged at f7b3602c142d03262513955ea9a0cf6127e6e516; no production migration, production data operation or deployment is implied.


## 2026-12-27 — PR #155: Mobile Graph Interaction

- **Scope:** owner-requested mobile pinch zoom, reliable empty-canvas one-finger pan, larger camera controls, and camera controls that remain visible in Focus Mode.
- **PR:** https://github.com/struczentv-hash/lexigraph-beta/pull/155
- **Branch:** feat/mobile-graph-interaction-pr155; base main at PR #154 merge commit 97b14b0f694983ab4620a8737da7799b420a44cf.
- **Implementation:** Pointer Events pinch gesture with midpoint-anchored camera math and the existing 0.45–3 scale bounds; camera controls are outside Graph Legend and have 48px mobile touch targets; canvas pan remains limited to empty surface while Node/Cluster dragging remains separate.
- **Tests added:** pinch camera math (midpoint anchoring and scale clamps), component-level pan/pinch behavior, and Focus Mode camera-control presence.
- **Verification:** exact-head push workflow #52102712654 passed on implementation head 3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc. Domain suite: 56 files / 383 tests passed; the separate acceptance suite: 2 files / 5 tests passed; frontend/backend typechecks and builds, Prisma/PostgreSQL checks, HTTP acceptance and dependency audit passed.
- **Status:** PR #155 merged at `4bebe8308817d592ee2b6bd5af2ccf882be78154`. Real physical-device testing has not been performed; CI and desktop emulation are not mobile-device acceptance.
- **Boundaries:** camera remains ephemeral. No API/schema/migration, Workspace layout persistence, physics, semantic relationship, canonical vocabulary, production data, or deployment changes.


## 2026-12-27 — PR #155: Mobile Graph Interaction merged

- **Summary:** Added two-finger pinch zoom around the moving midpoint, one-finger pan on empty canvas, distinct Node/Cluster drag handling, and accessible camera controls visible in Focus Mode. Camera remains ephemeral.
- **PR:** [#155](https://github.com/struczentv-hash/lexigraph-beta/pull/155)
- **Merge:** `4bebe8308817d592ee2b6bd5af2ccf882be78154`.
- **Implementation head:** `3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc`; exact-head push workflow #52102712654 passed (56 files / 383 tests, 2 acceptance files / 5 tests, typechecks/builds, PostgreSQL/HTTP acceptance and dependency audit).
- **Verification boundary:** physical mobile-device testing remains pending.

## 2026-12-27 — PR #156: Graph Drag Propagation (owner-approved)

- **Scope:** Replace the two-hop limit with unlimited propagation and distance attenuation; propagate through Similarity, directional SPECIFICITY on eligible Similarity Bonds, and Wordform; exclude Antonym and Cluster membership.
- **Specificity direction:** dragging the more-specific endpoint transmits stronger force toward the less-specific endpoint; dragging the less-specific endpoint transmits weaker force toward the more-specific endpoint. Directional effects compound with path-distance attenuation.
- **Wordform:** connect every visible SenseNode in one linked WordProfile to every visible SenseNode in the other linked WordProfile.
- **Duplicate/cycle control:** compute the strongest cumulative path weight for each reachable Node and generate one drag-follow force per target Node, preventing repeated accumulation through cycles or multiple paths.
- **Anchors:** temporarily disable the entire Graph pin/anchor mechanism for Node and Cluster interactions. Ignore historical anchor flags at runtime, do not create new anchors on drop or keyboard movement, and preserve stored anchor flags unchanged while saving coordinates. The actively dragged Node is only a temporary kinematic target.
- **Boundaries:** no canonical semantic-data mutation, API/schema/migration change, production data operation, or deployment. Physical constants remain centralized and tunable implementation defaults.
- **Status:** PR #156 merged at `624dded2a17a86456d5b3b21e4663b6db8f02269`; exact-head CI passed on `ee3ac7e7f30315cb027d549b1db01f5684a98751` (389 tests, acceptance tests, frontend/backend typechecks and builds, PostgreSQL/HTTP acceptance, and dependency audit). No production deployment is implied.


## 2026-12-28 — Graph Navigation and Focus Mode decisions (PR #157)

Recorded owner-approved HYBRID desktop/mobile navigation, Unlimited Canvas, persistent Per-Workspace Camera, Full Reset Camera to { x: 0, y: 0, scale: 1 }, explicit-only Fit to Graph, and Browser Viewport Focus Mode (100vw × 100vh). Node/Cluster world coordinates remain independent of camera state. One↔two-pointer transitions must not jump the camera.

User-observed defects: desktop empty-canvas drag does not Pan; mobile Pan/Zoom/navigation does not work as expected despite PR #155 being merged; Focus Mode canvas leaves substantial unused space below. These are symptoms, not verified root causes. PR #156 was merged at 624dded2a17a86456d5b3b21e4663b6db8f02269; earlier documentation describing it as open was stale and has been reconciled in The_Ongoing. Option B was subsequently approved by the owner, and implementation was explicitly authorized in PR #158. PR #157 itself remains documentation-only; no code/schema/API/migration/deployment changes were included in that PR.


## 2026-12-28 — Graph Navigation implementation requested; architecture gate resolved

- Re-inspected `main` at `1ad9a09aae3dafb2f248aa25c6498b8a9205202b`, including the Graph renderer, camera gesture helpers, Workspace ownership/API, Prisma Workspace and spatial-position models, and current Focus Mode CSS.
- Confirmed the current camera is client-only and resets to the default on Workspace changes. Existing `WorkspaceNodePosition` and `WorkspaceClusterPosition` are exclusively Node/Cluster layout records and must not be overloaded as camera storage.
- Confirmed current Focus Mode uses a fixed viewport wrapper but retains internal page padding and a canvas height calculated as `100dvh - 285px`; this is a source observation, not a claim that it is the only cause of the reported visual defect.
- Created the documentation-first architecture proposal comparing Workspace camera persistence options, API/concurrency behavior, gesture state transitions, Focus Mode layout, and acceptance tests. The owner approved Option B (separate `WorkspaceGraphCamera` model/table) and then authorized implementation in PR #158. Production migration, production data, merge and deployment remain separately gated.


## 2026-12-28 — PR #158: Graph Navigation and Workspace camera implementation

- **Owner decision:** Option B approved — separate `WorkspaceGraphCamera` model/table with one optional row per Workspace. Implementation explicitly authorized in PR #158.
- **Backend:** additive migration, composite Workspace ownership FK, authenticated `GET/PUT /workspaces/:id/camera`, finite coordinate/scale validation, and atomic revision compare-and-swap with conflict reconciliation.
- **Frontend:** Workspace camera load/save lifecycle, per-Workspace revision tracking, explicit Reset Camera and Fit to Graph controls, pointer-cancel cleanup and 2→1 touch rebase, plus Focus Mode viewport sizing.
- **Invariants:** camera is presentation-only and does not write Node/Cluster position rows or canonical semantic records. Production migration, production data operations, merge and deployment remain unauthorized.
- **Verification:** initial CI findings (Prisma P1012 and camera test fixtures) were corrected. Exact-head CI passed on `5b6fd6d005a778246e9c9b8fb1a1e7b5be5f9c0d`: 56 test files / 395 tests; frontend/backend typechecks and builds; Prisma validation, migration synchronization and PostgreSQL migration; DB ownership/CAS/bounds/cascade checks; and Workspace camera HTTP acceptance for default state, auth/ownership, revision conflict, independent Workspace cameras, Full Reset, spatial-layout isolation and deletion cascade. This is automated CI only; no physical-device or production acceptance claim is made.


## 2026-12-28 — PR #158 merge reconciliation and Graph physics follow-up

- **PR #158:** merged into `main` at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9` (28 December 2026). Exact-head CI passed on `9ba1cbaab0f59d6cf3940ad795a980e15fc11609`: 56 test files / 395 tests, frontend/backend typechecks and builds, Prisma/PostgreSQL migration checks, camera API acceptance, ownership, CAS, Workspace isolation and layout non-mutation.
- **Delivered:** separate `WorkspaceGraphCamera` persistence, desktop/mobile gesture navigation and pointer transition rebasing, Reset Camera, Fit to Graph, and Focus Mode sizing to the browser content viewport (`100vw × 100dvh`) with no page-level scrolling.
- **Not verified:** physical-device gesture acceptance, browser-level viewport acceptance on representative desktop/mobile devices, production migration, production deployment and production testing.
- **Follow-up requested by owner:** reduce excessive post-release Graph physics bounce during Node/Cluster drag and reposition. The change must preserve the hybrid relationship/physics model, Workspace layout persistence, anchor behavior and canonical semantic data. No exact force constants were pre-approved; use conservative tuning with regression tests.
- **Production boundary:** merge of PR #158 does not authorize applying its migration to production or deploying either service.


## 2026-12-29 — Post-release Graph spring-force adjustment

- Re-inspected current `main` at `f2400be950faeb2e19e00b5f5820f4d1a387332d`, the spatial physics implementation, Graph Node release lifecycle, regression tests and Spatial Workspace documentation.
- Owner clarified: adjust the bounce/restoring force after releasing a Node; do not change live drag propagation. The existing distance-based propagation attenuation remains as-is.
- Implementation adds a post-release-only spring-force scale of 0.35 to the active physics session after pointer release. It is separate from `propagationWeight`; live dragging keeps the existing force formula. Existing residual velocity damping remains in place.
- Regression test verifies post-release spring response is scaled while propagation weights and live force remain unchanged.
- PR status and CI results are tracked in the PR; no merge, production migration, deployment or production testing is implied.

## 2026-12-29 — Documentation: Backend Cold Start, Runtime Recovery and Admin Diagnostic Mode

- **Scope:** documentation-only baseline for owner-approved backend availability states and Admin UI Review Mode.
- **Behavior recorded:** immediate initial readiness request; 12-second initial visual/poll phase; WAITING at 99.9% with 6-second indefinite polling; explicit fatal ERROR with -3.67% visual state and Refresh Page; non-blocking Runtime Recovery with 3s → 6s → 12s → 12s retries; rotating gear state behavior; hidden initial-screen warning entry and four-digit Admin-created PIN; isolated START → WAIT → ERROR → RECONNECT → READY preview.
- **Safety/architecture boundary:** transient network/HTTP failures are not fatal by themselves; readiness must be explicit; uncertain writes must not be blindly replayed; Admin authorization remains backend-enforced; Review Mode must not affect real backend state or user data.
- **Open design items:** structured readiness response schema/status mapping; narrow Runtime Recovery error classifier; PIN hashing, rate-limit/lockout, reset/recovery and session-binding policy; warning-entry visibility after READY; detailed preview controls.
- **PR:** documentation-only; no runtime implementation, database migration, Render configuration, production operation, or deployment.
- **Author:** The Grand Prophet.


## 2026-12-29 — Backend Availability & Admin Diagnostics Roadmap

- Added `docs/roadmap/07_backend-availability-admin-diagnostics.md` to sequence the owner-approved behavior baseline in `docs/technical/availability-admin.md` into Phases A–H: Readiness Contract, Backend Lifecycle, Frontend Cold Start, Runtime Recovery, Availability Animation, Admin PIN Security Design, Admin Review Mode, and Integration & Acceptance.
- Defined phase dependencies, acceptance criteria, security and mutation-safety gates, and a proposed one-PR-at-a-time implementation sequence.
- Phase F is a hard approval gate: PIN implementation must not begin before the owner approves the security design. Post-READY warning-entry visibility and detailed Review Mode controls remain unresolved.
- Documentation only. No source code, API contract, database migration, Render configuration, production data operation, merge, or deployment is included or authorized.
- **Author:** The Grand Prophet.


## 2026-12-29 — PR #162: Backend Availability Phases A + B + C

- Implements the structured readiness API contract, backend startup/readiness lifecycle classification, and frontend Cold Start gate.
- Preserves the existing liveness endpoint separately from database/API readiness.
- Frontend only enters the application on an explicitly valid READY response; transient unavailability remains WAITING, and fatal ERROR requires an explicit structured backend classification.
- Adds coverage for response classification, polling cadence/state transitions and backend readiness response behavior.
- Scope excludes Runtime Recovery, availability animation polish, Admin PIN/Review Mode, production Render configuration, migrations, production data operations and deployment.
- **Exact-head GitHub Actions CI:** push run #2608 and pull-request run #2609 both passed on `d3f697a9faf70711d91dac768615c1586765ecf5`. Domain suite: 59 test files / 415 tests passed; frontend and backend TypeScript checks/builds and PostgreSQL-backed integration checks passed.
- **Author:** The Grand Prophet.


## 2026-12-29 — PR #163: Runtime Recovery, Availability Animation and Admin PIN design

- **Scope:** Implements Backend Availability Phase D (Runtime Recovery) and Phase E (Availability Animation). Adds the Phase F Admin Diagnostic PIN security proposal as documentation only.
- **Runtime Recovery:** API transport failures and HTTP 502/503/504 from API requests signal a global availability incident; readiness probes themselves are excluded. The current application remains mounted while readiness is checked at 3s → 6s → 12s → every 12s. The original failed request is never replayed.
- **Error separation:** 401/403, validation/business responses, 404 and ordinary 500 responses do not trigger global recovery.
- **Animation:** availability gear rotation, faster ERROR rotation, decorative smoke, and reduced-motion handling.
- **Security gate at the time:** The Admin PIN design was still a proposal. The later owner-approved and implemented security boundary is documented in [Availability & Admin](technical/availability-admin.md).
- **Verification:** Exact-head push run #2635 and pull-request run #2636 passed; no production operation or deployment.
- **Git attribution:** The Grand Prophet.


### PR #163 verification update
- **Implementation head:** `6e17fdb0229a13aa8e06cf7f4ad77cc6f2eecf62`.
- **GitHub Actions:** push run #2635 and pull-request run #2636 both completed successfully.
- **Coverage:** domain unit tests, frontend/backend TypeScript checks and builds, Prisma validation/migration synchronization, PostgreSQL integration checks, readiness tests and dependency security audit all passed.
- **Preview checks:** `netlify-frontend-ui` and `lexigraph-beta` succeeded; legacy `hjhjs` preview failed. This legacy preview is not the production frontend host.
- **Release boundary:** PR #163 merged into main at `5ffe1d200c192fc129bd072ca632ed5bcf115c59`. No Cloudflare production deployment, Render configuration change or production test is claimed.


## 2026-12-29 — Owner approval for Admin PIN, Review Mode and integration (Phases F–H)

Owner approved the complete Phase F security design: backend-only Argon2id verifier with server-held pepper; five failed attempts within 15 minutes cause a 15-minute lockout, escalating to one hour after repeated lockout cycles; Admin can freely change/reset PIN in Account → Admin without current PIN or password re-authentication; no elaborate time-limited diagnostic grant. PIN is secondary confirmation only and never replaces backend ADMIN authorization.

Owner authorized implementation of Phases F, G and H. Review Mode is an isolated simulation of START → WAIT → ERROR → RECONNECT → READY. The warning entry is only on the initial availability screen and disappears after READY. Engineering may choose practical manual-step and timed-playback controls. H must verify the complete lifecycle, authorization, PIN lockout/reset, simulation isolation, mutation safety, accessibility and responsive behavior. Production configuration, migrations, deployment and merge remain separately controlled.


## 2026-12-29 — Owner clarification for Admin Review Mode G–H

The owner authorized implementation of Phases G and H on existing PR #164. The owner clarified that the uploaded image customizes the hidden entry icon at the bottom-left, not the Accept button. The PIN screen title is `Alyosha Exclusive!!!`; the exact description/placeholder is `Ignore this ~ !`. Input is unrestricted in the browser and validated on Accept. Correct PIN opens isolated UI Preview; incorrect PIN immediately returns to the main availability screen while counting toward server-side lockout. The owner selected PIN-only preview entry, without Admin login. The PIN is not account authentication and must not grant admin/API/data access. Admin-only PIN setup/reset and hidden-icon customization remain in authenticated Account → Admin. Implementation, CI and merge status must be recorded separately after verification.


## 2026-12-29 — Hotfix #169: force availability gear rotation

- **Owner decision:** The availability gear must rotate regardless of the operating system/browser `prefers-reduced-motion` setting. READY remains static; ERROR rotates faster. The rule covers the live availability UI and all five Admin Review Mode states.
- **Accessibility boundary:** Only the gear rotation is forced. Decorative ERROR smoke continues to respect reduced-motion preferences, and no other application animation policy changes.
- **Implementation:** Merged in PR #169 at `1cd15e8772e88c91174a5ea430caaa72a72d033f`.
- **Verification:** Exact-head Lexigraph CI push run #2847 and PR run #2848 completed successfully on `82b54dcfd022615a8eae55fa8f262452b524c583`.
- **Release boundary:** No production deployment or production test is claimed.


## 2026-12-29 — UI Building Module Phase A documentation baseline

- Recorded the owner-approved direction for an ADMIN-only Building Mode at Admin → Custom Configuration → Building Mode. Admin-created Pages are official Lexigraph Pages; the initial existing-Pages-only restriction is superseded by the owner's clarification allowing new Pages.
- Added the Phase A documentation set under `docs/technical/UI Building Module/`, split by architecture/scope, Page Management, Component System, Component Library V1, Reusable Components, Properties/States, Responsive Layout, Building Workspace, Draft/Preview, Data Binding/Actions, Publishing/Rollback, and Security/Validation.
- Added `docs/roadmap/08_ui-building-module.md` with Phases A–G and exit criteria.
- Recorded the 19 selected V1 components, hybrid editor/properties/responsive/preview models, unlimited component nesting, central Reusable Components Library, shared-definition/instance-override behavior, archive/restore/delete lifecycle, explicit Sync to Children, Draft autosave/recovery, global Publish, immutable Published Versions and rollback.
- Marked unresolved policies explicitly, including Unlisted direct URL access, Page-level access rules, System Page customization matrix, exact responsive breakpoints, API/Action allowlists, concurrent Draft editing and atomic Publish activation.
- Documentation only. No frontend/backend implementation, API, schema, migration, production data operation, production configuration, merge or deployment is authorized by this record.

## 2026-12-30 — UI Building Module Phase B authorization and roadmap

- The owner authorized implementation of **Phase B — Building Workspace** after PR #170 merged into `main` at `68beac14827a2aab7ba49efb4c2c6e34412cfa82`.
- Phase B documentation sequence covers ADMIN-only Building Mode navigation, Editor Shell, Layers/Components sidebar, Canvas, Properties Panel, Desktop/Tablet/Mobile viewport controls, integration and acceptance.
- Owner-defined Building Mode subnavigation: **Create new draft** (authoring workspace), **Draft** (draft management), and **Edit mode** (mode for leaving the Builder flow to edit existing Access/UI).
- Phase B establishes the workspace shell and navigation. Draft persistence/management is Phase D; full component authoring/manipulation is Phase C. Actual Access/UI mutation behavior in Edit mode remains gated by unresolved authorization, access-policy and System Page protection contracts.
- No production migration, production data operation, paid service, Gemini activation, merge or deployment is authorized by this Phase B approval.
- **Status:** Documentation scope being recorded before implementation. CI/implementation/merge/deployment are not claimed.
- **Git attribution:** The Grand Prophet.


## 2026-12-30 — UI Building Module Phase B merged and verified

- PR #171 implemented the Phase B Building Workspace shell and was merged into main at `887a5e1af9ee49eaee7ee0c0219aa2cf85364428`.
- The implementation includes Building Mode navigation, the three owner-defined destinations, Editor Shell, Layers/Components, Canvas, Properties tabs and Desktop/Tablet/Mobile viewport controls.
- Exact-head GitHub Actions run #2915 completed successfully: Frontend/backend/database checks and Chromium availability browser acceptance both passed.
- Phase boundaries remain: component authoring in C, Draft persistence/Preview in D, actual Edit mode Access/UI mutation gated by unresolved policies.
- No production deployment or production test is claimed.
- Git attribution: The Grand Prophet.

## 2026-12-30 — Owner authorization for UI Building Module Phases C, D and E

- The owner authorized proceeding with Phase C (Component System), Phase D (Draft & Preview) and Phase E (Global Publishing).
- Delivery must remain documentation-first and one PR at a time, with C → D → E dependencies respected.
- Existing owner-approved product direction remains binding: 19 V1 component types, central reusable library, selective instance overrides, archive/restore/delete lifecycle, autosave/recovery, Live/Full Preview, global Publish and immutable Published Versions.
- OPEN-032–039 and OPEN-041–047 remain unresolved technical/product contracts. This authorization does not silently resolve them or authorize engineering to invent their behavior.
- Phase E requires an explicit technical design for atomic activation and failure isolation before code.
- Merge, production schema migration/data operation, configuration change and deployment remain separately gated.
- Git attribution: The Grand Prophet.


## 2026-12-30 — C–D–E implementation slice

PR #172 now contains additive Page/Draft/Published Version/Reusable Definition persistence, ADMIN APIs, 19-component document validation, basic component authoring, reusable snapshot insertion, autosave/local recovery, Live/Full Preview and transactional Publish. Exact-head GitHub Actions run #52675871436 passed both required jobs on dd9c8f15f0c271bafce8385f8b642fede4a0c896. Remaining acceptance gaps: reusable edit/Sync/override conflicts; multi-select/full drag-drop/resize; complete property/state contracts; typed Action Registry; public Navigation/Page Link integration and remaining access policies. No merge or production deployment.


## 2026-12-30 — Building Mode Navigation Trigger specification

- Corrected the Page model: Pages are internal Lexigraph application Pages, not separate websites or domains.
- Recorded the owner's decision that Page and Navigation Trigger are independent records. A Page is drafted and published first; only then may Admin create a Trigger targeting it.
- Admin controls the Trigger label and its position in the existing Main Navigation. Trigger activation opens the published Page within the existing application shell. Removing a Trigger does not delete or unpublish its Page.
- Page Link components remain separate from Navigation Triggers. Grouping, role visibility, nested navigation and additional Trigger locations remain out of scope pending further owner decisions.
- Documentation-first update on the existing PR #173 branch; implementation follows in the same PR. No merge or deployment is authorized.


## 2026-12-30 — UI Building Module C–D owner-decision documentation hotfix

- Reconciles Reusable Components with the owner-approved snapshot model: existing Instances remain independent; parent edits affect future Instances only; Custom Variations remain linked to the parent; parent deletion removes Variations but preserves existing Instances; Sync to Children and Archive/Restore are removed.
- Records Custom Variation rename/edit/delete and automatic numeric suffixes for duplicate names.
- Replaces separate Visual/Logic State categories with one Unified State System supporting built-in and Admin-defined custom States.
- Records the typed Action Registry direction and the owner's proposed identifier-based workflow for requesting new Actions without writing JavaScript.
- Defines Data Binding sources as Lexigraph system-approved data plus registered/approved external sources; arbitrary URL/API calls remain prohibited.
- Resolves Draft/Preview decisions: offline editing with revision-checked recovery, Live Preview from current editor state, Full Preview from the latest server-confirmed Draft, bounded autosave retry, recovery preservation and inline plus consolidated validation feedback.
- Removes resolved OPEN-032–036, OPEN-038 and OPEN-045–047. OPEN-037, OPEN-039 and OPEN-040–044 remain open.
- Documentation-only. No source code, Prisma schema, migration, production data operation, secret/configuration change, merge or deployment is included.
- Git attribution: The Grand Prophet.

## 2026-12-30 — PR #175 documentation correction after Owner review

- Added a system-managed built-in State precedence order: Loading → Error → Disabled → Hover → Normal. Admin cannot configure this order.
- Made Custom State resolution independent of prior runtime history: exactly one eligible Custom State activates; none or multiple eligible Custom States resolve to Normal (unless a higher-precedence built-in State applies), with diagnostics for ambiguity.
- Defined Shared State Definition snapshot lifecycle: editing/deleting the shared source does not mutate or invalidate adopted Draft, Instance or Published snapshots; existing Drafts adopt a newer version only through an explicit update.
- Clarified layout-aware Arrow shortcuts for free positioning, Row, Column and Grid.
- Removed obsolete Archive/Restore and Sync to Children behavior from Security/Validation §7 and its acceptance matrix; corrected the technical documentation index and resolved-status references.
- Documentation only. No source code, schema, migration, production data operation, configuration change or deployment.
- **Git attribution:** The Grand Prophet.


## 2026-12-30 — Phase C–D implementation increment

- Started branch `feat/building-phase-cd-completion` from main `c3a3f88a565879533f2c8f2069f1dc64bb93d5c2`.
- Added parent-linked Custom Variations to Reusable Definitions, automatic numeric suffixes for duplicate sibling names, edit/delete API operations and database cascade deletion of Variations when a parent Definition is deleted. Existing Page/Draft/Published snapshots remain independent.
- Removed obsolete Archive/Restore status and endpoints.
- Made Draft revision-checked writes transactional and serializable.
- Preserved local recovery data on revision mismatch; added explicit server reload and separate Page-copy recovery actions, offline status and bounded autosave retries.
- This is a partial C–D implementation increment. It does not claim full phase completion or acceptance. Remaining work includes complete Property/State runtime, editor manipulation/multi-select, Action/Data Binding, structured validation feedback and end-to-end browser/concurrency acceptance.
- No merge, production migration, production data operation or deployment.
- **Git attribution:** The Grand Prophet.


## 2026-12-30 — PR #176 continued Phase C–D implementation

On branch `feat/building-phase-cd-completion`, added a typed Property Schema registry and backend validation for V1 component properties; responsive property cascade and typed property-condition helpers; deterministic Unified State resolution and persisted State configuration validation; Layers multi-select, batch deletion and safe drag/drop nesting/reordering foundations; and a narrow typed Action/Data Binding registry with public Page renderer support. Improved Prisma serializable Draft conflict classification and added focused tests.

This remains a partial implementation increment. Full Property/State authoring UX and lifecycle, comprehensive component-specific contracts, resize and complete hierarchy operations, expanded approved Action/Data Binding inventory, structured validation navigation, and full Draft/offline/concurrency/Preview browser acceptance remain outstanding. No merge or production deployment was performed.


## 2026-12-30 — UI Building Module Phase C completion work (PR #177)

- Started a focused implementation increment from the verified `main` baseline after PR #176 merged.
- Scope is limited to the remaining Phase C Component System contracts already approved in OPEN-037, OPEN-039 and OPEN-041–044, plus the existing typed Action/Data Binding security boundary.
- Documentation-first baseline records the remaining acceptance areas: complete Property Schema and reference validation, responsive editing/rendering, State Definition snapshots/runtime application, hierarchy and multi-select operations, atomic undo/redo, and usable typed Action/Data Binding composition.
- Existing hard-coded UI editing, new V1 component types, arbitrary execution/network access, production data operations and deployment are excluded.
- Implementation and exact-head CI results will be recorded only after verification.
- Git attribution: The Grand Prophet.


## 2026-12-30 — PR #177 focused Property System and Unified State increment

- Added persisted Admin Component Defaults with partial typed validation and optimistic revision conflict handling.
- Added versioned Shared and Component-specific Custom State Definition sources, version-checked update/deletion and explicit adoption into Draft Components as source-versioned snapshots.
- Existing Draft/Reusable/Published snapshots are not rewritten by source edits or deletion.
- Added runtime State-value resolution as temporary overrides over base Component properties.
- Added focused regression tests for defaults, definition validation, snapshot metadata and non-mutating override application.
- Scope is limited to the focused Property System and Unified State backend increment. Remaining Phase C work is not marked complete.
- Git attribution: The Grand Prophet.


## 2026-12-30 — PR #177 Property and State editor integration

- Connected Admin Property Defaults to the Building Mode editor: new Component insertion inherits configured defaults, and Admin can save or clear the selected Component's defaults from the Properties Panel.
- Added Custom State Definition management to the Interactions tab: create/edit versioned Shared or Component-specific definitions, adopt snapshots into Draft Components and delete source definitions without mutating existing snapshots.
- Integrated State-value overrides into Live/Full editor Preview; PublishedPage already resolves built-in and custom State values from the same snapshot structure.
- Verified exact-head Push CI and PR CI after the editor integration; both workflow suites passed.
- Git attribution: The Grand Prophet.

## 2026-12-30 — PR #178: Phase C Canvas & Selection and Action/Data Binding

- Continues from PR #177's merged A/B implementation.
- Adds typed Canvas width/height, translation and rotation schema properties and applies them in editor and Published rendering.
- Adds batch common-property editing, one-snapshot undo transactions, keyboard nudge, and multi-selection sibling drag/drop with hierarchy validation.
- Adds typed Data Binding output/target compatibility validation and rejects Action A001 references to missing or unpublished Pages during Draft save and Publish.
- Adds regression coverage for transform constraints and incompatible Data Binding targets.
- Full Phase C completion requires exact-head Push/PR CI and Chromium acceptance; no production deployment or data operation.
- Git attribution: The Grand Prophet.



## 2026-12-30 — PR #178 pre-merge correction pass

- Fixed keyboard shortcut filtering so Layers row buttons no longer suppress Arrow/Delete/Undo, while text inputs, textareas, selects and contenteditable controls retain native keyboard behavior.
- Suppressed editor shortcuts while the Version History modal is open to prevent background Component mutation.
- Moved Published Page transforms to the outer Component wrapper to match editor Preview and correctly transform inline/form controls around their center.
- Replaced A001 free-text slug entry with a selector populated only by Pages that have an active Published Version.
- Tightened unit validation to require a numeric value followed by one of the Property's declared units, or `auto`; added malformed suffix regressions.
- Added targeted browser and unit tests for each reported defect. Exact-head CI verification remains the acceptance gate.
- No production migration, production data operation, configuration change, merge or deployment.
- Git attribution: The Grand Prophet.


## 2026-12-30 — Building Mode PDF hotfix scope recorded

- Recorded HF-01 through HF-05 from the owner's uploaded `Lỗi.pdf`: global/local Background Image coverage; taskbar-style Building Mode destinations; separate routed Pages; full-viewport authoring editor; and direct Canvas drag/reposition.
- Captured acceptance criteria, boundaries and browser regression requirements in `docs/technical/UI Building Module/13_Hotfix_Reported_Issues.md`.
- Background uses the previously approved Hybrid rule (global default, Page/area override); Input/Select runtime expansion and Existing UI Editing remain out of scope.
- This is a documentation baseline only. No implementation, merge, production configuration change or deployment is implied.
- Git attribution: The Grand Prophet.


## 2026-12-30 — Building Mode PDF hotfix implementation

- Implemented HF-01 through HF-05 on PR #180: global/application background with local panel override; taskbar-style destination rows; distinct internal routes with browser history; full-viewport authoring; direct Canvas pointer drag and persisted X/Y offsets.
- Added Chromium regression checks for Custom Configuration and Building Mode background layers, full viewport, taskbar destinations, route/back navigation, Canvas drag persistence and returning to Custom Configuration.
- Exact-head commit `50fbd01f115edd426c69d3e1da9d77baeafcf67f`: push CI and PR CI both passed frontend, backend, database and browser jobs.
- PR #180 was merged into main at `71b0f28c9c45d9b198c1b4c3e1738599400f232f`. No production deployment or production test is claimed.
- Input/Select runtime expansion and Existing UI Editing remain out of scope.
- Git attribution: The Grand Prophet.


## 2026-12-30 — PR: Building Mode HF#A navigation visibility and editor exit

- Recorded HF#A-1 and HF#A-2 in the hotfix requirements and ongoing status documents.
- Removed the route-wide fullscreen takeover that hid the primary Navigation Bar across all Building Mode routes.
- Limited fullscreen takeover to an opened Draft Editor; the Building Mode landing page now remains in the regular application shell with Navigation Bar visible.
- Added an explicit Exit control in the Draft Editor toolbar. Exit returns to the Building Mode landing route and does not delete the Draft.
- Updated editor viewport sizing to use the full browser viewport, with responsive toolbar/body sizing.
- Git attribution: The Grand Prophet.
- CI and browser acceptance are pending; no merge, production deployment or production test is claimed.


## 2026-12-30 — HF#A-1 root-cause correction

- Owner reported that the primary Navigation Bar remained hidden after PR #181 was merged.
- Inspection of `main` identified the missed cause: the HF-01 `.building-mode-page` CSS selector still applied fixed viewport positioning and `z-index: 1200` to the landing page, covering the application Navigation Bar.
- Corrected the CSS so the landing page remains in normal workspace flow; the active Draft Editor retains its dedicated `.building-editor-fullscreen` fixed layer.
- This is a corrective implementation proposal, not a verified fix. CI and browser acceptance remain pending.
- Git attribution: The Grand Prophet.


## 2026-12-30 — HF#A regression audit and test correction

- Audited PR #181 and found the HF-01 legacy CSS selector still applied fixed viewport positioning to `.building-mode-page`; PR #181 removed the route-wide React fullscreen return but did not remove this independent CSS overlay. This explains why HF#A-1 remained broken after merge.
- PR #182 changes the landing page to normal flow and retains fixed positioning on the dedicated editor class only.
- First PR #182 CI run #3426: frontend/backend/database job passed; Chromium job failed because the existing browser test still asserted that the landing page itself must be fullscreen (the old HF-04 expectation), contradicting HF#A-1. This was a test-contract conflict, not evidence that the CSS correction passed browser acceptance.
- Expanded Chromium regression coverage to assert landing Navigation Bar visibility/hit-testing, conditional Draft fullscreen and Navigation Bar coverage, Exit restoration, and saved Draft persistence after reopening.
- Exact-head CI and owner browser confirmation remain pending. No merge or production deployment is claimed.
- Git attribution: The Grand Prophet.


### PR #182 CI run #3439 follow-up

- Frontend/backend/database checks passed; availability browser acceptance passed.
- Building Mode Chromium acceptance reached the Draft reopen check and failed because `.building-layer-tree` matched four nested elements, causing a Playwright strict-mode violation at the persistence assertion. This is a test locator defect, not evidence of a product runtime failure.
- Updated the assertion to read the first/root layer tree explicitly. Exact-head CI for the corrective commit remains pending.


Latest CI run #3446 (head `3e1c947`): frontend/backend/database checks passed. Chromium reached the end of the Building Mode acceptance flow, then timed out trying to click `Custom Configuration` after the second Draft Exit. Root cause: the test assumed the Admin navigation child remains expanded, but `building-mode` is intentionally not part of the Admin navigation group's active-page list, so the Admin group is collapsed when returning to the Building Mode landing route. The Navigation Bar itself was restored; the test omitted the required Admin expansion step. Updated the browser test to click `Admin` first, then `Custom Configuration`. This is a browser-test navigation-precondition correction, not a product navigation-button restoration. Exact-head CI must be rerun; HF#A remains unverified until it passes.

Git attribution: The Grand Prophet.

## 2026-12-30 — Building Mode Canvas Zoom implementation

- Owner requested Canvas Zoom In/Zoom Out in the Draft Editor.
- Verified that OPEN-042 in docs/technical/UI Building Module/08_Building_Workspace.md already defines the complete viewport interaction contract: 25%–200%, pointer-anchored zoom, Zoom In/Out, 100% Reset, Fit Page and keyboard shortcuts. This work implements the existing approved contract; it does not introduce a new product decision.
- Added editor-local zoom state and toolbar controls; bounded scale to 25%–200%; added Fit Page calculation, pointer-anchored Ctrl/Meta-wheel zoom and keyboard shortcuts (+, -, 0, Shift+1).
- The scaled Canvas is presented through a viewport stage. Zoom state does not enter Draft content, undo history, autosave payloads or Published Version snapshots.
- Added Chromium acceptance for Zoom In, Zoom Out, Fit Page and 100% Reset.
- Branch: feat/building-canvas-zoom. Implementation and exact-head CI are pending; no merge or deployment is claimed.
- Git attribution: The Grand Prophet.

## 2026-12-31 — PR #186 Phase 1 exact-head verification

- Implemented Canvas modifier-key selection, synchronized multi-selection, multi-selection Canvas drag, eight directional resize handles, and direct Text/Heading editing with Enter/blur commit and Escape cancellation. Data-bound text remains read-only.
- Extended Chromium Building Mode acceptance to verify inline edit commit/cancel, typed resize persistence and multi-selection Canvas drag.
- Exact-head Push CI #52861098054: **PASS** — frontend/backend/database checks and Chromium Building Mode acceptance.
- Exact-head PR CI #52861103913: **PASS** — frontend/backend/database checks and Chromium Building Mode acceptance.
- PR #186 is open and ready for owner review; not merged. No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 1 merge and Phase 2 start

- Owner explicitly authorized merging Phase 1 PR #186.
- PR #186 squash-merged successfully into main at c67c978890432d9de177a49ac949a2f8a6a28072.
- Exact merged-head Push CI #52861493302 and PR CI #52861495947 passed; Chromium Building Mode acceptance and frontend/backend/database checks passed.
- Created Phase 2 branch feat/building-phase-2-advanced-component-editing from the merged main head.
- Added the Phase 2 scope and acceptance gates to the Building Module roadmap before implementation.
- No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 2 Draft PR #187

- Created Draft PR #187, feat(building): implement Phase 2 Advanced Component Editing, from merged main commit c67c978890432d9de177a49ac949a2f8a6a28072.
- Implemented schema-driven Layout/Appearance property controls, Container group/ungroup, recursive multi-selection duplicate and local-Draft copy/paste, multi-selection delete with fallback selection, and hidden Component handling in both Draft Preview and PublishedPage.
- Added unit tests for tree hierarchy operations and PublishedPage visibility/layout tests; extended Chromium acceptance for property editing, group/ungroup, duplicate, copy/paste, delete, visibility and Draft persistence.
- The initial browser acceptance exposed missing group metadata in its API fixture; updated the fixture to mirror the V1 property schema. The latest CI run is pending.
- PR #187 remains Draft and unmerged. No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 2 merge and Phase 3 start

- Verified PR #187 was merged into `main` at `b6796865197d487ea891f3fe97c120cf9af343a1`.
- Verified exact-head Push CI #52884341928 and PR CI #52884346446 both passed on `8a1dfa0db77c8ed7927f26d773cd634c29ebeb41`, including Chromium Building Mode acceptance.
- Inspected the new `main`, current Building Module roadmap, Owner Decisions, The Ongoing, Draft/Preview and Responsive Layout specifications, and the merged Phase 2 implementation.
- Created branch `feat/building-phase-3-editing-reliability-responsive` from the verified Phase 2 merge commit.
- Recorded the owner-approved Phase 3 scope before implementation: reliable atomic Undo/Redo and keyboard shortcuts; Desktop/Tablet/Mobile responsive and overflow/viewport-change acceptance; and safe Draft persistence/error/conflict handling without stale overwrite or local data loss.
- Preserved the existing 800 ms autosave and recovery contract; no new autosave policy, breakpoint policy, schema, migration or persistence contract is introduced.
- Phase 3 excludes Existing Page Edit Mode, new Component types, arbitrary code execution, Published content mutation, production data operations and deployment.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 3 implementation and exact-head CI

- Created Draft PR #188, `feat(building): Phase 3 Editing Reliability & Responsive`, from the verified Phase 2 merge commit.
- Implemented content-plus-selection history snapshots, safe selection normalization on Undo/Redo, Ctrl/Cmd+Y, and shared Ctrl/Cmd+Shift+Z redo behavior.
- Implemented responsive editor panel modes: both side panels on wide layouts, one docked panel at a time on compact layouts, and mutually exclusive overlays on narrow layouts.
- Added Chromium acceptance for Desktop/Tablet/Mobile editor widths, panel visibility, viewport isolation and page-level horizontal overflow.
- Hardened Draft save sequencing: serialize in-flight saves, submit immutable snapshots with expected revisions, retain newer local edits made during a save, preserve the last server-confirmed Draft on failure, and expose explicit Save Failed/Conflict states.
- Added Chromium acceptance for concurrent local edits during a delayed save, three transient save failures plus explicit retry, and stale-revision conflict protection with explicit server reload choice.
- The first exact-head browser run exposed an incorrect test expectation for redo after deletion; corrected the test to use Undo for reversal. The next run exposed that the acceptance script had left the Properties panel on Interactions; the script now selects Content before checking save recovery. These were test-harness corrections, not product behavior changes.
- Exact-head Push CI #52895869334: **PASS** — frontend/backend/database checks and Chromium acceptance.
- Exact-head PR CI #52895872898: **PASS** — frontend/backend/database checks and Chromium acceptance.
- Final exact-head commit: `3c5924116b246676f58aef2fb2bbc808758e43e2`.
- PR #188 remains Draft and unmerged pending owner authorization. No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 3 merged; Phase 4 Draft Editor Acceptance planned

- Verified PR #188 merged into `main` at `bf27dc69da85bd7204156192042f15c8042ec82c`.
- Verified Phase 3 exact-head Push CI #52896192968 and PR CI #52896197755 passed on `b4951f92511943dadedde6945290a019b98cab28`, including Chromium Building Mode acceptance.
- Reviewed the current Phase D Draft/Preview contracts, Building Module roadmap, The Ongoing, Owner Decisions, and current `main` state.
- Drafted a proposed Phase 4 acceptance/integration plan over the existing Draft Editor contracts: Admin authorization/ownership, Draft lifecycle and persistence, existing editing/hierarchy operations, Undo/Redo, responsive viewports, offline/save failure/conflict/recovery, Live/Full Preview isolation, and validation navigation.
- The proposal introduces no new product behavior and preserves the existing Component inventory, schema, migration and persistence contract. Existing Page Edit Mode, production data operations and deployment remain excluded.
- Phase 4 acceptance scope is pending owner review. Documentation-first plan only; implementation and exact-head CI are not yet claimed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 4 Draft Editor Acceptance approved; implementation started

- Owner approved the Phase 4 acceptance scope and explicitly instructed that the documentation PR be merged before creating the implementation PR.
- PR #189 merged into `main` at `7f1274153effabb38ae9c390377ddca2845914bd` after its Push CI #52897967556 and PR CI #52897978944 passed.
- Created implementation branch `feat/building-phase-4-draft-editor-acceptance` from the merged documentation commit.
- Implementation is in progress. No test, CI, merge or deployment result is claimed in this entry.
- Preserve the Phase 4 boundaries: existing V1 Components and persistence contract only; no Existing Page Edit Mode, schema/migrations, production data operations or deployment.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Building Module Phase 4 Draft Editor Acceptance (PR #189 merged; PR #190 in progress)

- Owner-approved Phase 4 acceptance scope was documented first in PR #189 and merged at `7f1274153effabb38ae9c390377ddca2845914bd`.
- The acceptance matrix covers ADMIN authorization/ownership; Draft lifecycle and full structure/metadata round-trip; existing editor operations and hierarchy; Undo/Redo; Desktop/Tablet/Mobile responsive behavior; save/offline/failure/conflict/recovery; Live/Full Preview isolation; structured validation; and regression/security acceptance.
- Implementation PR #190: https://github.com/struczentv-hash/lexigraph-beta/pull/190. Branch: `feat/building-phase-4-draft-editor-acceptance`.
- At the last verified checkpoint, PR #190 was open and Draft at head `65234f7a3f990b0dbd0eca96dffd0da594a5abd4`.
- Implemented in the current increment: controller guard/role metadata tests for ADMIN allowed, USER forbidden and unauthenticated denied; browser acceptance for Live Preview reflecting unsaved editor changes and Full Preview showing the latest server-confirmed saved Draft.
- The browser test verifies Data Binding persistence first, then removes the binding before checking fallback text because registered Data Binding intentionally overrides editable fallback text.
- Exact-head Push CI #3577 and PR CI #3578 both passed on the same head, including Chromium Building Mode acceptance and frontend/backend/database checks.
- Earlier browser-test failures were corrected: the Content tab is selected before editing Text/Label, and the Full Preview assertion respects registered Data Binding precedence. The passing exact-head runs above supersede those earlier failed attempts.
- **Phase 4 remains incomplete.** The full eight-group acceptance matrix has not yet been demonstrated. Continue on PR #190; do not open a parallel implementation PR.
- No merge of PR #190, production data operation, production configuration change or deployment is claimed or authorized.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Ongoing document consolidation

- Reduced `docs/The_Ongoing.md` to a concise current-state tracker with a hard limit of 100 lines.
- Historical implementation details and completed milestones are retained in `docs/Development_History.md`; owner decisions remain in `docs/Owner_Decisions.md`.
- The Ongoing now distinguishes merged/verified baseline from the incomplete Phase 4 work on PR #190.

## 2026-12-31 — Owner decision: Roadmap 08 deferred; Roadmap 10 current focus

- Recorded the owner's decision to preserve every already implemented/completed portion of Roadmap 08 without changing its historical status or evidence.
- All not-yet-implemented Roadmap 08 scope is indefinitely deferred, with very low likelihood of resumption. For partially implemented phases, only the unimplemented remainder is deferred; partial work is not relabeled complete.
- Roadmap 10 (Building Module Enhancement Roadmap — CLA) is the current focus and remains distinct from Roadmap 08's lettered A–G phases.
- The next CLA activity is an evidence-based Phase 4 acceptance audit. Phase 5–7 remain not started and gated pending Phase 4 acceptance evidence and explicit owner authorization.
- This is a documentation-only record. No implementation, merge, deployment or production operation is authorized by this entry.
- Git attribution: The Grand Prophet.



## 2026-12-31 — Phase 4 acceptance follow-up PR #194

- Opened PR #194 from `fix/building-phase-4-acceptance-evidence` against the supplied `main` snapshot `bbc89109cf5758f5d70481da49c904f706bf7717`.
- Added a consolidated client-side validation summary. Each listed issue identifies its Component and Property; selecting it opens the relevant Properties tab and focuses the corresponding control. Critical validation issues disable Publish.
- Added client validation for Page Link destinations and Action A001 targets that do not resolve to already-published Pages, with separate focusable controls for each destination.
- Added PostgreSQL-backed HTTP acceptance for ADMIN/USER authorization, Draft create/save/reopen, stale revision conflict and Published Version immutability.
- Corrected the Chromium persistence test: the PUT mock no longer inserts State/responsive values; those are seeded into the server Draft before the editor reloads. The test clones the pre-reload content, calls a real `page.reload()`, reopens the Draft, edits one property, and compares the complete subsequent PUT body against the snapshot with only that property changed.
- Extended Chromium acceptance for Layers drag/drop persistence, offline → online recovery, exact validation-control navigation and Publish blocking.
- Removed the foreign-owner acceptance criterion from Roadmap 08 and Roadmap 10. ADMIN/USER authorization remains required.
- Updated the Phase 4 criterion-to-test matrix in Roadmap 10. Exact-head Push and PR CI run numbers are recorded in the PR #194 description because recording run IDs inside the tested commit would itself change the HEAD.
- Earlier CI attempts exposed two test-harness navigation issues; both were corrected. Their run IDs are not final evidence.
- **Phase 4 remains unmarked complete** until the real-reload/full-PUT comparison and seeded State/responsive round-trip pass on the same final PR HEAD and both exact-head CI workflows pass. PR #194 is not merged; no production operation, deployment or production test is claimed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 4 (CLA) acceptance completed; final documentation CI pending

- Restored the required-field browser regression for a Draft Icon missing props.name; the test verifies the consolidated validation item, exact Icon.name control focus and correction.
- Retained the separate Page Link and Action A001 invalid-destination tests, exact target-control navigation and Publish blocking.
- Preserved the real page.reload() Draft-tree equality test and the server-seeded State/responsive metadata round-trip.
- Push CI #3682 and PR CI #3683 both passed on the same pre-documentation test commit; both workflow jobs passed, including Chromium Building Mode acceptance.
- Updated Roadmap 10 and The Ongoing to record the passed Phase 4 acceptance gate. PR #194 remains open while final documentation-head CI is checked; merge is not yet claimed.
- No production deployment or production test is claimed.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Global Hidden UI reorientation after PR #197 (PR #198)

- Owner corrected the Existing Page Edit Mode product interpretation: each supported Page has its normal UI plus Page-specific hidden edit entry points, hidden by default.
- The Edit Mode menu contains one Admin-only global toggle. ON reveals hidden entry points across all supported Pages; OFF hides them all.
- Clicking a revealed Page-specific entry point opens the exact Page's existing editable asset/Draft in the Shared Visual Editor. Navigation Triggers are independent and are not required.
- Audited and identified contradictory Navigation-Trigger-only statements in Owner Decisions, Roadmap 10, The Ongoing, technical README, Architecture and Scope, Page Management, Existing Page Compatibility, Existing Page Edit Mode, and the Roadmap 08 historical clarification.
- PR #197 remains merged as the prior implementation baseline, but its Navigation-Trigger-only journey does not satisfy the newly clarified global-toggle product behavior. Do not mark the clarified experience implemented until corrective implementation and acceptance pass.
- Preserved existing security, exact Page/Draft identity, no implicit Draft creation, compatibility, Image src, Draft/Published isolation and Publish lifecycle constraints.
- Explicitly recorded that the global toggle does not automatically convert hard-coded React/System Pages; exact Page-to-editable-asset mapping and supported Page inventory must be resolved before implementation.
- Documentation-only reorientation. No source code, schema, migration, production data operation, deployment or merge.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Owner-requested PR #197 review corrections

- Moved the Edit Page control out of fixed positioning and into the Page content flow to avoid overlapping the app's Workspace/user top bar; added desktop and mobile viewport acceptance.
- Replaced silent eligibility failure handling with an Admin-visible diagnostic carrying the backend reason and an **Open Drafts & Pages to fix** action.
- Recorded the supported entry limitation: the contextual control is available only after opening a Page via an in-app Navigation Trigger; direct `/p/:slug` visits do not expose it.
- Updated Phase 5/6 technical specifications, Roadmap 10 and current-status documentation to consistently say Phase 6 is implemented and awaiting owner review.
- Corrected implementation and tests are in PR #197; exact-head CI rerun is required before merge review.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Roadmap 10 Phase 6 Existing Page Edit Mode implemented; owner review pending (PR #197)

- Re-verified latest `main` at `a676cdfea23e2637d865647edbc638e752be22e4`, Phase 5 compatibility specification, Roadmap 10, The Ongoing, Owner Decisions and the Building controller/service, PublishedPage renderer and Shared Visual Editor.
- Implemented a protected ADMIN-only existing-Page edit resolver. It resolves the exact Page and its unique existing Draft, rejects missing Drafts and identity mismatches, validates the existing Component schema, Action references and published Page Link targets, and returns routing metadata only. It performs no writes.
- Added the contextual **Edit Page** control to the authenticated Admin view of a published Page opened through an in-app Navigation Trigger. Direct `/p/:slug` visits intentionally do not expose this control. Ordinary visitor views do not receive the callback/control.
- Added exact-Page-ID routing into the existing Shared Visual Editor. The editor rechecks eligibility before opening the existing Draft; no Draft is auto-created. Contextual editor exit returns to Drafts & Pages.
- Added service eligibility, PublishedPage control-visibility, PostgreSQL HTTP resolver/authorization/missing-Draft/invalid-reference tests, and a Chromium Admin Navigation Trigger → Edit Page → exact Draft → safe exit journey.
- Added `docs/technical/UI Building Module/15_Existing_Page_Edit_Mode.md` and synchronized Roadmap 10, The Ongoing and Phase 5 compatibility status.
- No schema/migration, production database query/data operation, Page conversion, media lifecycle change, deployment or merge.
- Initial implementation exact-head Push CI and PR CI passed before owner-requested corrections. Those corrections move the Edit Page control into normal document flow, add visible Admin diagnostics and a Drafts & Pages recovery action for ineligible Pages, add desktop/mobile Chromium coverage, and synchronize documentation. Exact-head CI must be rerun for the corrected HEAD. PR #197 remains open and unmerged for owner review.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Roadmap 10 Phase 5 repository compatibility assessment completed (PR #196)

- Continued the owner-requested Phase 5 work directly in PR #196; did not start Phase 6 or create a separate preliminary documentation PR.
- Re-verified `main` at `5b38ed474e3737b6b49d112a75245316f9531ecd` and audited Prisma Page/Draft/PublishedVersion/ReusableDefinition/MediaAsset models, Building controller/service, property validation, Media controller/service, Building editor and PublishedPage renderer.
- Confirmed the Page model has optional Draft and separate Published Version snapshots; the Building controller is ADMIN-only. `isSystem` exists in the Prisma schema/migration only and is not read, written or enforced by inspected service/UI code. No Assistant/System Page provenance relation was identified.
- Confirmed ImageReference is currently validated as a string/length only; Page/Draft has no MediaAsset foreign key or Page-image ownership/visibility resolver. Since the current editor already supports Drafts containing Image Components, the revised Phase 5 proposal allows them and preserves `src` unchanged; media authorization is outside Phase 6.
- Classified structured Building Pages with an existing valid Draft and supported Component tree as direct-reuse candidates. Missing-Draft Pages, unverified Assistant/System-origin content, hard-coded React/System UI and mixed structures remain excluded. No runtime System Page policy is inferred from `isSystem`.
- Defined exact Page/Draft identity, no-implicit-Draft creation and Published Version isolation requirements for Phase 6. Image `src` must be preserved unchanged; media authorization is outside Phase 6. Any System Page policy remains subject to owner approval.
- Recorded the production Page census as unavailable and explicitly excluded; no production database query or production operation was performed.
- Repository assessment is complete and awaits owner approval. Phase 6 must not start before explicit approval. No source code, schema, migration, Page conversion, Draft creation, configuration change or deployment.
- Git attribution: The Grand Prophet.

## 2026-12-31 — PR #195 merged; Roadmap 10 Phase 5 compatibility inventory started

- **PR #195:** documentation-only Phase 4 status synchronization merged into `main` at `5b38ed474e3737b6b49d112a75245316f9531ecd`; final PR HEAD `277cd301fd61ba880ba904d6d5a7a64234811400`.
- Exact-head Push CI #3702 and PR CI #3703 passed. Production Rollout workflow #579 reported failure; no production deployment was requested or performed.
- Started Roadmap 10 Phase 5 (CLA) after verifying the post-merge `main`, current roadmap, The Ongoing, Owner Decisions and Building Module technical documentation.
- Inspected the Prisma Page/Draft/PublishedVersion models, Building API/controller/service, application route/navigation registry and PublishedPage renderer.
- Added the repository-backed inventory and proposed compatibility/eligibility/protected-region/Draft-resolution policy in `docs/technical/UI Building Module/14_Existing_Page_Compatibility.md`.
- Updated Roadmap 10 Phase 5 and The Ongoing to record the work as inventory/specification in progress. Phase 5 exit gate remains pending owner review and explicit approval; Phase 6–7 remain gated.
- No source-code changes, schema/migrations, production database queries, Page conversion, Draft creation, configuration changes or deployment.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Building Module Enhancement Roadmap (CLA) recorded

- Added the separately identified seven-phase clarification track: Phase 1 (CLA) through Phase 7 (CLA).
- Explicitly distinguished the numeric CLA phases from the lettered A–G phases in the existing UI Building Module macro roadmap.
- Recorded Phase 1–3 implementation/merge evidence from PRs #186–#188 and Phase 4 documentation/implementation evidence from PRs #189–#190. Phase 5–7 remain not started.
- Clarified that PR #190 being merged does not by itself establish that every Phase 4 acceptance criterion or production test is complete.
- Updated The Ongoing to correct the previously stale PR #190 Draft status and link the CLA roadmap.
- Documentation-only. No source code, schema, migration, production data, credentials, service configuration or deployment changes.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Building Module Phase 1 Draft Component Editing Foundation

- Started the owner-requested Phase 1 implementation from main `44bd3c0eb0b7063dcce3700967f9e98a15b33309` after checking the roadmap, owner decisions, ongoing status, latest implementation and prior Canvas/selection PRs.
- Scope is limited to Canvas modifier-key selection, multi-selection dragging, resize handles and direct Text/Heading editing, with Layers and Properties synchronization retained.
- Added regression assertions for normalized multi-selection roots. Exact-head CI and browser acceptance are required; no merge or production deployment is included.
- Git attribution: The Grand Prophet.

## 2026-12-30 — PR #184 documentation-only Existing Page Edit Mode clarification

- Audited the current Building Module roadmap, Owner Decisions, The Ongoing, technical README, Architecture and Scope, Page Management, and Draft/Preview specifications.
- Reconciled the earlier “hidden UI” description: it means an Admin-only **Edit Page** control on an eligible existing Page, hidden from ordinary visitors; it is not a hidden content Component.
- Clarified that activating the control opens the existing Draft for that same Page in the shared Building Module editor. The original structured assistant/system-created assets remain editable, enabling direct visual repositioning, resizing, restyling, adding/removing Components and layout changes.
- Confirmed that Save changes the Draft only; the existing Publish process controls when changes become visitor-facing. The Edit Mode flow is not a separate editor and does not directly mutate Published UI.
- Preserved the 2.1 boundary: this is future child-version product direction only. Arbitrary hard-coded React/System Page conversion, protected regions, detailed access policy and the no-existing-Draft case remain separate design gates. No implementation was authorized.
- PR #183 merged at `73ccf2347afd1c0bf2a93482b2912dba6ab53c5e`; exact-head Push CI #52772176483 and PR CI #52772197430 passed, including frontend/backend/database and Chromium Building Mode acceptance.
- Documentation-only: no source code, schema, migration, production data, credentials, service configuration or deployment changes.
- Git attribution: The Grand Prophet.

## 2026-12-30 — UI Building Module OPEN-037/039/040–044 design consolidation

- Recorded the Owner-approved OPEN-037 Property Schema decisions: unified schemas and supported primitive/reference types, hybrid defaults, staged validation, responsive cascade, per-property constraints, structured conditional visibility/editability, declared dependencies, system-managed/read-only fields and schema compatibility.
- Closed OPEN-039 with the Owner's State scope and lifecycle decisions: one active State per Component, no configurable Priority, Page-scoped State, Published Version pinning per active session, and Hybrid shared/Component-specific Custom State Definitions. The technical persistence boundary stores configuration in Draft/Published snapshots and keeps active runtime State transient.
- Recorded OPEN-041 Owner Option A: preserve Layers and Components tab-local selection/browsing state independently.
- Specified engineering defaults for OPEN-040 and OPEN-042–044: responsive editor panels, Canvas zoom/pan and shortcuts, safe nested multi-select/group boundaries, and deterministic selection lifecycle.
- Updated The Opened, Owner Decisions, the Component/Properties/Building Workspace technical specifications, roadmap and ongoing status.
- Documentation-only change. No frontend/backend source, database schema, migration, production data, secrets, service configuration or deployment change.
- All implementation and acceptance gates remain separate; this entry does not claim these contracts are implemented.
- Git attribution: The Grand Prophet.

## 2026-12-30 — Lexigraph 2.1 UI Building Module scope clarification (PR #174 documentation update)

- Owner clarified that the current 2.1 stage focuses only on the foundation for building new official Admin-authored Pages.
- Existing hard-coded Lexigraph UI/System Page editing is explicitly excluded from 2.1.
- The Phase B Edit mode destination is a placeholder, not a functional existing-UI editor.
- Existing UI Editing, React Page migration, editable/locked System Page regions and Access/UI mutation are deferred to a future child version, only when requested by the owner.
- Reconciled the Roadmap, Technical README, Architecture and Page Management specifications, The Ongoing and Owner Decisions to remove conflicting implications that existing UI editing is part of current scope.
- The remaining Phase C–G roadmap describes the Page-building foundation and its acceptance, not existing UI customization.
- Documentation-only update; no source code, schema, migration, production data operation, configuration or deployment change.
- Git attribution: The Grand Prophet.

## 2026-12-30 — UI Building Module Phase F and Phase G Navigation Triggers (PR #173, merged)

- Added immutable Published Version history and version-detail endpoints guarded by the existing ADMIN controller guard.
- Added a publication activation audit model for Publish and Rollback events, recording the target version, previous active version, Admin actor and timestamp.
- Added serializable rollback with an expected-active-version guard. Rollback changes the Page active-version pointer only; it does not rewrite historical snapshots or the current Draft.
- Added Admin Version History UI with snapshot hash, timestamp, active-version indicator, rollback confirmation and activation audit.
- Added internal Page Link target selection for published PAGE_LINK Pages and safe /p/:slug rendering.
- Added rollback regression tests for success, stale active version, missing target version and already-active target.
- Migration is additive. No production migration, production data operation or deployment was run.
- Phase G remains partially gated: global Navigation behavior, Unlisted direct access, System Page protection and complete C–E integration require unresolved owner decisions/acceptance.
- **Merge:** PR #173 merged into `main` at `f02205489c5cea79742febf4de378014b01321b6`.
- Git attribution: The Grand Prophet.

## 2026-12-29 — Technical documentation consolidation (PR #170, in progress)

- Reorganizes docs/technical into one current source-of-truth set and consolidates Workspace, Spatial Graph, Availability/Admin, Media Storage, and UI specifications.
- Reconciles the database schema documentation against the current Prisma schema (33 models and 22 enums) and current implementation.
- Moves historical UI hotfix and Neon storage audit snapshots into docs/archive/ while retaining their effective decisions in current specifications.
- Centralizes unresolved Building Mode questions in The Opened, updates affected feature/roadmap/history/archive links, and reconciles stale merged-state records for the availability/Admin work.
- Documentation-only work on the existing open PR #170. No source code, Prisma schema, migration, production data operation, secret change, or deployment.

## 2026-12-29 — Hotfix #168: nested Custom Configuration and independent image/PIN setup

- **Owner request:** Custom Configuration is an extensible landing page of section bars. Clicking **Preview Button and PIN** opens a separate child page. The custom image and PIN must be independently configurable.
- **Repository diagnosis:** The current Admin Diagnostic configuration schema requires a non-null PIN hash, while icon attachment uses update and therefore cannot create an image-only configuration record. PIN creation also fails closed when ADMIN_DIAGNOSTIC_PIN_PEPPER is absent/too short; the variable was missing from apps/api/.env.example.
- **Current specification:** [Availability & Admin](technical/availability-admin.md).
- **Implementation:** Added a separate Custom Configuration child page and Back navigation; made the shared icon record creatable with a nullable PIN hash; added `pinAvailable` status and explicit UI feedback; added the PIN pepper to environment examples and production preflight; added image-first/PIN-readiness unit, HTTP and Chromium browser acceptance. Additive migration `20261229030000_allow_admin_diagnostic_icon_without_pin` only relaxes the PIN-hash NOT NULL constraint.
- **Final merged PR head:** `36df731b5cd4c2f4a289a6c8e0911e499036c70b`.
- **Exact-head CI:** Push workflow #2833 and PR workflow #2834 both completed successfully. Frontend/backend builds and typechecks, Prisma schema/migration synchronization, PostgreSQL-backed Admin Diagnostic HTTP E2E, and Chromium desktop/mobile-viewport acceptance passed.
- **Status:** PR #168 merged into main at `2fe5e37a24c19b94e9aed9a3e2a6eab9fae085ba`; exact-head push and pull-request workflows #2833 and #2834 passed. Production migration, Render secret change or deployment remains separately approval-gated.

## 2026-12-29 — Hotfix #167: Admin Custom Configuration, preview entry and gear correction

- **Scope:** Add the hidden preview entry to the normal Sign in screen; replace the Unicode availability glyph with a recognizable rotating SVG cog; move Admin PIN and shared-image settings into Admin → Custom Configuration → Preview Button and PIN.
- **Documentation-first commit:** `e6a0de0f45dde25f3b4881dec48d3af8cc95fbf8` adds the authoritative correction specification.
- **Implementation:** Completed on `hotfix/admin-custom-configuration-preview-gear-pr167`, final merged PR head `a173a2e742582d02c3e1b40e575b12e15e8fa5e0`.
- **Exact-head CI:** Push workflow #2789 and pull-request workflow #2790 both completed successfully. Frontend/backend/database checks and Chromium browser acceptance passed, including the sign-in entry, shared image, Admin Custom Configuration, SVG gear rotation and Runtime Recovery regression.
- **Status:** PR #167 merged into main at `07f23e1a67a137ad7f38eb587373ad9372a2bf06`; exact-head push and pull-request workflows #2789 and #2790 passed. No production configuration change or deployment is claimed.

## 2026-12-29 — PR #166: test(availability): complete Phase H integration and acceptance

- **Summary:** Adds PostgreSQL-backed HTTP acceptance for Admin Diagnostic PIN authorization, public boolean-only verification, session isolation, rolling lockout/reset/escalation and audit events. Adds Review Mode sequence tests and deterministic playback lifecycle. Fixes complete PIN failure-history reset and retries public Review Mode settings during Cold Start.
- **PR:** [#166](https://github.com/struczentv-hash/lexigraph-beta/pull/166).
- **Final merged PR head:** `d900d33cfeb38479bd99b109acf98041ff6e8f58`.
- **Exact-head CI:** Push workflow #2748 and pull-request workflow #2749 both passed. The quality job passed all 33 steps, including 429 unit tests, frontend/backend typechecks and builds, Prisma/PostgreSQL checks, HTTP E2E and dependency audit. The separate Chromium browser job also passed.
- **Browser acceptance:** Chromium desktop/mobile viewport tests passed for Cold Start, WAITING progress, public-settings retry/shared image, PIN entry, isolated Review Mode sequence and playback, fatal state/progress, reduced motion, Refresh Page, generic HTTP 500 classification and Runtime Recovery preserving the app.
- **Status:** PR #166 merged into main at `3af5fc519c637c97b4bcdb4158d32aa782c9d0c8`; exact-head push and pull-request workflows #2748 and #2749 passed.
- **Remaining acceptance:** Physical-device and additional-browser testing remain pending. No production migration, PIN pepper configuration, Render change or deployment.

## 2026-12-29 — PR #165: feat(admin-diagnostics): implement Admin PIN and Review Mode

- **Summary:** Implements Phase F and G on the latest availability UI. Adds backend Argon2id PIN verifier with server-held pepper, rolling five-failure/15-minute window, 15-minute lockout with one-hour escalation, supplementary IP throttle and non-sensitive audit events. Admin can create/change/reset the PIN and upload the shared system image from Account settings.
- **Review Mode:** Adds the hidden pre-READY entry, exact `Alyosha Exclusive!!!` PIN screen with shared image, unrestricted text input and silent return on failed verification. Correct PIN opens isolated START → WAIT → ERROR → RECONNECT → READY simulation with manual stepping, optional playback, pause, restart and exit.
- **Security boundary:** PIN verification returns only a boolean and grants no token, session, role or API permission. Production pepper configuration, migration rollout, Render changes and deployment remain separately approval-gated.
- **PR:** [#165](https://github.com/struczentv-hash/lexigraph-beta/pull/165).
- **CI:** Latest implementation head `d480db6ca354183246bbce7b7058245d67623c2b` passed GitHub push workflow #2705 and pull-request workflow #2706.
- **Merge:** `5bad406cf8b09e38e4f7d79c7c68cb0a9044c216`.
- **Post-merge `main` CI:** Run #2711 passed on the merge commit; all 28 quality, build, Prisma/PostgreSQL and readiness steps completed successfully.
- **Deployment:** Not deployed; production migration, PIN pepper configuration and Render changes remain separately approval-gated.

## 2026-12-27 — PR #153: fix(graph): make related Nodes visibly follow a drag

- **Summary:** Replaced distance-only drag springs with relative-position following and a weak spring toward each movable neighbour's drag-start position. Stronger Similarity links follow further; Wordform links follow more weakly; unrelated and pinned Nodes remain stationary.
- **PR:** [#153](https://github.com/struczentv-hash/lexigraph-beta/pull/153)
- **Merge:** eaeb7fe2bce7e82e442c2b5b967fddc2ddc86cf6.
- **Implementation head:** f09abcb7effd08ddfe93fddd20e344905e03ed50; exact-head PR workflow #52087127373 passed.
- **Measurement:** Chromium production build with mocked API, drag of +120/+240 px. Similarity strength 80 neighbour: (+32, -5) before vs (+90, +179) after; Wordform: (+75, -17) before vs (+72, +143) after. This is a controlled measurement, not production browser acceptance.

## 2026-12-27 — PR #152: feat(graph): keep drag animation on under reduced motion, with a toggle

- **Summary:** Added the Graph Settings Animation checkbox. Animation is enabled by default even when the OS requests reduced motion; the setting is remembered per browser using localStorage key lexigraph.graph.animation with on/off values.
- **PR:** [#152](https://github.com/struczentv-hash/lexigraph-beta/pull/152)
- **Merge:** e85ce2c63add15ba4fc269a270c51110a0ad64ad.
- **Implementation head:** 41a6a906a30bd51ef9bc77a64277c94442cf633a; exact-head PR workflow #52085016823 passed.
- **Verification boundary:** PR description states it was not tried in a browser.

## 2026-12-27 — PR #151: fix(graph): stop drag jumps and make related Nodes follow

- **Summary:** Re-applies live physics transforms before paint after React renders, preserves the pointer's grab offset for Nodes and Cluster labels, strengthens/averages springs, and limits drag influence to the two-hop neighbourhood. Existing spacing becomes the drag-time rest length.
- **PR:** [#151](https://github.com/struczentv-hash/lexigraph-beta/pull/151)
- **Merge:** 05cfc14c845cc660e6422e932ee48404a60f3f8d.
- **Implementation head:** 8b03ec128d47ff2ab3e7ec1a3e3e8e3ca43ada72.
- **Verification boundary:** The PR description reports 14 local spatial-physics tests passing with a minimal Vitest stand-in; component tests, typecheck, build, and browser testing were not run locally. Do not infer browser acceptance from merge status.

## 2026-12-27 — PR #150: fix(graph): restore Graph Canvas background preferences

- **Summary:** Added a forward-only migration allowing shared GRAPH_CANVAS and valid GRAPH_CANVAS:<UUID> Workspace keys; verified the CHECK constraint against PostgreSQL; and added authenticated Media API cleanup when preference persistence fails after upload.
- **PR:** [#150](https://github.com/struczentv-hash/lexigraph-beta/pull/150)
- **Merge:** f7b3602c142d03262513955ea9a0cf6127e6e516.
- **Implementation head:** e65db4ca92d69360b20dea337530e9327f191587.
- **Exact-head CI:** push workflow #52050437972 and pull-request workflow #52050442205 both passed. PostgreSQL constraint verification, Prisma migration synchronization, domain tests, typechecks/builds, PostgreSQL/HTTP acceptance, readiness/CORS checks and dependency audit passed.
- **Boundary:** No historical migration was edited; merge did not authorize production migration or deployment.

## 2026-12-27 — PR #149: fix(graph): harden Workspace layout persistence and interactions

- **Summary:** Completed click-vs-drag correctness, active-Workspace projection filtering, Workspace switch isolation, native non-passive wheel listener lifecycle, refresh coalescing, Unpin/Reset controls, changed-only payloads, transactional bulk upserts, queued final flushes, and stale-revision reconciliation.
- **PR:** [#149](https://github.com/struczentv-hash/lexigraph-beta/pull/149)
- **Merge:** 7b89035a48998141524cd103402845191f3947cd.
- **Final implementation head:** ba756c3c9cc7a93b54a1f5bf87d1d1d9ac0fe9f3.
- **Exact-head CI:** PR workflow #52045582980 and push workflow #52045581804 both passed. Vitest reported 54 files / 369 tests, including 5 GraphWorkspace component tests; frontend/backend typechecks and builds, Prisma migration checks, PostgreSQL/HTTP acceptance and dependency audit passed.
- **Deployment boundary:** PR Preview success was reported; production deployment was not established.


## 2026-12-27 — PR #148: fix(graph): restore Node dragging and expose Custom Background

- **Summary:** Made Custom Background explicit in Graph Settings and hardened Node/Cluster pointer tracking, pointer identity and SVG coordinate conversion.
- **PR:** [#148](https://github.com/struczentv-hash/lexigraph-beta/pull/148)
- **Merge:** e3e5df344f461164b49529c7e5a1a9ac309da06f.
- **Implementation head:** 0a71547ff2e958490222d53e16a8bbd3e5e9aa45; exact-head PR and push CI passed.
- **Deployment:** Cloudflare Worker PR Preview was confirmed; production deployment was not verified.

## 2026-12-26 — PR #147: fix(graph): improve live spatial interaction and Graph backgrounds

- **Summary:** Added Graph Canvas pan, live relationship physics during Sense Node drag, shared/Workspace-specific Graph backgrounds, system-library selection and user uploads using the existing Media System.
- **PR:** [#147](https://github.com/struczentv-hash/lexigraph-beta/pull/147)
- **Merge:** c50934f857fcf609dff4e61fb07755ce13b01590.
- **Implementation head:** 8508e4147012f3cfbaf390a6e3d2dfcef5c62365; exact-head PR and push CI passed.
- **Deployment:** Cloudflare PR preview was reported deployed. Production deployment was not established by that preview notification.


## 2026-12-26 — PR #146: test(spatial): complete Phase F integration and acceptance

- **Summary:** Added PostgreSQL-backed HTTP acceptance for Workspace layout isolation, ownership/projection validation, stale revisions, deletion cleanup, and canonical semantic non-mutation; added a best-effort layout flush on Workspace switch/unmount.
- **PR:** [#146](https://github.com/struczentv-hash/lexigraph-beta/pull/146)
- **Merge:** de5c39e64a3e9298d9e47cda5672ee64a578f844.
- **Implementation head:** 7ec7857415d1fc8c2f2dd84fa8a39a86ac236a17; exact-head PR and push CI passed.

## 2026-12-26 — PR #145: feat(spatial): implement relationship physics and animation performance

- **Summary:** Implemented the hybrid relationship/physics engine, anchor-safe collision response, bounded animation lifecycle, periodic/final persistence, and reduced-motion behavior.
- **PR:** [#145](https://github.com/struczentv-hash/lexigraph-beta/pull/145)
- **Merge:** 2de0d3acfdc3effdc4ce5b5112c38266efb03e28.

## 2026-12-26 — PR #144: feat(spatial): implement Workspace layout persistence and canvas

- **Summary:** Added Workspace-scoped Node/Cluster position persistence and the inline-SVG spatial canvas with drag, pan, zoom, and keyboard movement.
- **PR:** [#144](https://github.com/struczentv-hash/lexigraph-beta/pull/144)
- **Merge:** 835e41e844260d381484b35b49af3a6f92b4553d.

## 2026-12-26 — PR #143: docs(spatial): establish Lexigraph 2.0.2 roadmap and architecture

- **Summary:** Established the Spatial Workspace roadmap/architecture and recorded the six owner-approved behavior principles.
- **PR:** [#143](https://github.com/struczentv-hash/lexigraph-beta/pull/143)
- **Merge:** 97c42438e4f468378f360057fb9742a2b8691a2b.

## 2026-12-26 — PR #142: fix(graph): make Focus Mode full-screen and remove selection panel

- **Summary:** Delivered full-viewport Graph Focus Mode, retaining only the Exit Focus Mode control, and removed the Selected Meaning / Same Word Connection panel plus graph-selection-based Cluster creation controls temporarily. Existing Cluster records and membership management remain available.
- **PR:** [#142](https://github.com/struczentv-hash/lexigraph-beta/pull/142)
- **Merge:** 7cac9cb304eea6fedee92ce6a23d304a072ec7b7.
- **Scope:** Frontend/UI and presentation only. No canonical vocabulary, semantic relationship, API, schema, migration, or production configuration changes.

## 2026-12-25 — PR #134: feat(ui): implement UI Rework 2.0.1 phases A–C

- **Summary:** Completed source audit, converted the semantic theme foundation to Light-first with Indigo default while retaining saved appearance preferences, and implemented the six-item primary navigation with role-aware Admin and contextual sub-navigation.
- **Scope:** Frontend navigation/theme plus the existing API appearance fallback default; no schema/migration, domain, Workspace membership, media, or production changes.
- **Implementation commit:** `47bca82830b54e50a05b99312eb0202be88eda25` (the history update follows this commit).
- **Validation:** Initial CI run [#51771582895](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51771582895) exposed an outdated test expectation for the former Dark default. Updated the expectation and added explicit Light-default/Dark-preference regression coverage. Exact-head rerun [#51771735546](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51771735546) passed on implementation commit `b94a7d589dc47c89d661e131c6c141dc24b41aff`.

## 2026-12-25 — PR #132: fix(graph): restore Cluster management in Workspace view

- **Summary:** Restored Cluster create/delete and member add/remove controls in Workspace-filtered Graph, retained Workspace-filtered visibility, added warnings for canonical/shared Cluster edits, and fixed stale Cluster selection after create/add/remove.
- **PR:** [#132](https://github.com/struczentv-hash/lexigraph-beta/pull/132)
- **Branch head:** `454cd15fc123b36a21308b91ef86cda5979cd24a`.
- **Merge:** `0354beeb76ba99a9e6ee2e6564155f09ba40876c`.
- **Validation:** Exact-head CI run [#51756180813](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51756180813) passed. No API, schema, migration, or Workspace membership semantics changed.

## 2026-12-25 — PR #130: feat(2.0): implement Workspace UI and bulk TSV import

- **Summary:** Delivered 2.0-D Workspace switching/management, ALL/CUSTOM membership editing and filtered graph rendering; delivered 2.0-E strict TSV mapping, preview, explicit transactional commit, idempotency, and row-level provenance.
- **PR:** [#130](https://github.com/struczentv-hash/lexigraph-beta/pull/130)
- **Merge:** `a70c55004f3f973b41a94407fcb435191c1e144a`.

## 2026-12-25 — PR #129: feat(workspaces): implement Lexigraph 2.0-C Multi-Workspace backend

- **Summary:** Added Workspace schema and migration/backfill, atomic Default Workspace provisioning, owner-scoped Workspace APIs, ALL/CUSTOM database invariants, and induced graph projection.
- **PR:** [#129](https://github.com/struczentv-hash/lexigraph-beta/pull/129)
- **Merge:** `1d329b4bb180e298f6f0bc20f74c0fa1d58a28b2`.

## 2026-12-25 — PR #128: docs: define Lexigraph 2.0-B Workspace schema and migration design

- **Summary:** Defined Workspace and membership schema, composite ownership constraints, ALL/CUSTOM concurrency, account lifecycle, and legacy backfill strategy.
- **PR:** [#128](https://github.com/struczentv-hash/lexigraph-beta/pull/128)
- **Merge:** `10bf2b3327030694a939df19629d255189dca11f`.

## 2026-12-25 — PR #126: fix(ai): keep batches when a proposed MeaningBond already exists

- **Summary:** Preserved valid AI proposal batches when a proposed MeaningBond already exists, skipping duplicate/self-pairs while retaining the existing canonical Bond.
- **PR:** [#126](https://github.com/struczentv-hash/lexigraph-beta/pull/126)
- **Merge:** `035f3dbe6a4ffb8b5cfd046df1c9dba733183650`.

## 2026-12-25 — PR #125: docs: finalize Default Workspace lifecycle and Lexigraph 2.0 roadmap

- **Summary:** Finalized the Default Workspace lifecycle and updated the Lexigraph 2.0 roadmap after the architecture baseline.
- **PR:** [#125](https://github.com/struczentv-hash/lexigraph-beta/pull/125)
- **Merge:** `9b54ab1566a42d9e461ce37dc3df4351bbd31ace`.

## 2026-12-24 — PR #124: docs: establish Lexigraph 2.0 architecture and roadmap

- **Summary:** Established the Lexigraph 2.0 architecture baseline: one canonical personal Word Database, hybrid Workspace membership (ALL/CUSTOM), TSV import contract, curated Vocabulary Pack workflow, migration boundaries, and acceptance gates.
- **PR:** [#124](https://github.com/struczentv-hash/lexigraph-beta/pull/124)
- **Merge:** `b9696928fbf0a3a912f7c33b52e409168eb968cb`.

## 2026-12-17 — PR #117: docs: restructure project documentation

- **Summary:** Reorganized the Markdown documentation into the requested README, overview, feature, technical, roadmap, decision, history, ongoing, opened, and archive structure. Review follow-up restored omitted owner decisions and Media System specification details.
- **PR:** [#117](https://github.com/struczentv-hash/lexigraph-beta/pull/117)
- **Merge:** `9a381c8384605d7028ede2909e0777c53838acb2`.

## Historical production verification — 12–13 December 2026

The owner-provided Render build/deploy logs confirmed that the twelve Prisma migrations present at that deployment were applied to Neon production. This is a historical checkpoint only; it does not establish the state of later Media System or account-lifecycle migrations.

| Migration | Neon production at the 12–13 December 2026 checkpoint |
|---|---|
| `20261210000000_initial` | Owner-reported applied |
| `20261210010000_ownership_integrity` | Owner-reported applied |
| `20261210020000_auth_sessions` | Owner-reported applied |
| `20261210030000_refresh_token_reuse_detection` | Owner-reported applied |
| `20261210040000_single_admin_invariant` | Owner-reported applied |
| `20261210050000_preserve_single_admin` | Owner-reported applied |
| `20261211000000_global_calibration_examples` | Owner-reported applied |
| `20261211010000_ai_jobs_queue_leases` | Owner-reported applied |
| `20261211020000_ai_proposal_job_link` | Owner-reported applied |
| `20261211030000_word_profile_cefr_band` | Owner-reported applied |
| `20261212000000_restrict_directional_dimensions` | Owner-reported applied |
| `20261212010000_user_appearance_preferences` | Owner-reported applied |

**Contradiction resolved:** an older migration inventory marked migrations 7–10 as “Not confirmed,” while the accompanying Render-log summary and owner-reported deployment record confirmed all twelve migrations had been applied. The table above follows the explicit Render-log evidence and corrects those four stale row statuses. Current migration state remains a separate owner-side check in [The Opened](The_Opened.md).

## Owner-reported production acceptance records

- The owner confirmed first ADMIN creation and login, ADMIN-created USER account creation, USER login, and USER restriction from ADMIN privileges after deployment.
- The owner confirmed Dark/Light Appearance persistence after Save, Reload, and Logout → Login.
- The owner reported a general production UI smoke check with no visible errors. This does not establish responsive, accessibility, contrast, cross-account, or full USER/ADMIN scenario acceptance.
- Detailed remaining production account/session and UI-1.0 checks are tracked in [The Opened](The_Opened.md).

## 2026-12-08 — PR #1: feat: add initial Lexigraph application foundation

- **Summary:** add initial Lexigraph application foundation
- **PR:** [#1](https://github.com/struczentv-hash/lexigraph-beta/pull/1)

## 2026-12-08 — PR #2: docs: sync Project Guide with approved architecture

- **Summary:** sync Project Guide with approved architecture
- **PR:** [#2](https://github.com/struczentv-hash/lexigraph-beta/pull/2)

## 2026-12-08 — PR #3: docs: sync guide with approved architecture

- **Summary:** sync guide with approved architecture
- **PR:** [#3](https://github.com/struczentv-hash/lexigraph-beta/pull/3)

## 2026-12-08 — PR #4: chore: stabilize development environment

- **Summary:** stabilize development environment
- **PR:** [#4](https://github.com/struczentv-hash/lexigraph-beta/pull/4)

## 2026-12-08 — PR #5: feat: establish Lexigraph domain foundation

- **Summary:** establish Lexigraph domain foundation
- **PR:** [#5](https://github.com/struczentv-hash/lexigraph-beta/pull/5)

## 2026-12-09 — PR #6: feat: sync domain code with approved Lexigraph architecture

- **Summary:** sync domain code with approved Lexigraph architecture
- **PR:** [#6](https://github.com/struczentv-hash/lexigraph-beta/pull/6)

## 2026-12-09 — PR #7: fix: synchronize domain model with approved schema

- **Summary:** synchronize domain model with approved schema
- **PR:** [#7](https://github.com/struczentv-hash/lexigraph-beta/pull/7)

## 2026-12-09 — PR #8: feat: add basic vocabulary import prototype

- **Summary:** add basic vocabulary import prototype
- **PR:** [#8](https://github.com/struczentv-hash/lexigraph-beta/pull/8)

## 2026-12-09 — PR #9: fix: bring vocabulary import prototype into main

- **Summary:** bring vocabulary import prototype into main
- **PR:** [#9](https://github.com/struczentv-hash/lexigraph-beta/pull/9)

## 2026-12-09 — PR #10: feat: establish NestJS backend and Prisma schema foundation

- **Summary:** establish NestJS backend and Prisma schema foundation
- **PR:** [#10](https://github.com/struczentv-hash/lexigraph-beta/pull/10)

## 2026-12-09 — PR #11: docs: establish ongoing version plan for 1.2.5.1

- **Summary:** establish ongoing version plan for 1.2.5.1
- **PR:** [#11](https://github.com/struczentv-hash/lexigraph-beta/pull/11)

## 2026-12-10 — PR #12: docs: record 1.2.5 merge closeout

- **Summary:** record 1.2.5 merge closeout
- **PR:** [#12](https://github.com/struczentv-hash/lexigraph-beta/pull/12)

## 2026-12-10 — PR #13: fix: 1.2.5.6 domain and schema consistency hotfix

- **Summary:** 1.2.5.6 domain and schema consistency hotfix
- **PR:** [#13](https://github.com/struczentv-hash/lexigraph-beta/pull/13)

## 2026-12-10 — PR #14: docs: transition from 1.2.5 to 1.2.6

- **Summary:** transition from 1.2.5 to 1.2.6
- **PR:** [#14](https://github.com/struczentv-hash/lexigraph-beta/pull/14)

## 2026-12-10 — PR #15: feat: implement Prisma integration and database foundation (1.2.6.1–1.2.6.3)

- **Summary:** implement Prisma integration and database foundation (1.2.6.1–1.2.6.3)
- **PR:** [#15](https://github.com/struczentv-hash/lexigraph-beta/pull/15)

## 2026-12-10 — PR #16: feat: enforce ownership and database integrity (1.2.6.4–1.2.6.5)

- **Summary:** enforce ownership and database integrity (1.2.6.4–1.2.6.5)
- **PR:** [#16](https://github.com/struczentv-hash/lexigraph-beta/pull/16)

## 2026-12-10 — PR #17: feat: add resilient database readiness for Render (1.2.6.6)

- **Summary:** add resilient database readiness for Render (1.2.6.6)
- **PR:** [#17](https://github.com/struczentv-hash/lexigraph-beta/pull/17)

## 2026-12-10 — PR #18: chore: separate Neon pooled and direct database URLs (1.2.6.7)

- **Summary:** separate Neon pooled and direct database URLs (1.2.6.7)
- **PR:** [#18](https://github.com/struczentv-hash/lexigraph-beta/pull/18)

## 2026-12-10 — PR #19: hotfix: resolve repository consistency issues (1.2.6.8)

- **Summary:** hotfix: resolve repository consistency issues (1.2.6.8)
- **PR:** [#19](https://github.com/struczentv-hash/lexigraph-beta/pull/19)

## 2026-12-10 — PR #20: feat(auth): add persisted sessions and Argon2id foundation

- **Summary:** add persisted sessions and Argon2id foundation
- **PR:** [#20](https://github.com/struczentv-hash/lexigraph-beta/pull/20)

## 2026-12-10 — PR #21: feat(auth): implement login and refresh session API

- **Summary:** implement login and refresh session API
- **PR:** [#21](https://github.com/struczentv-hash/lexigraph-beta/pull/21)

## 2026-12-10 — PR #22: fix(auth): harden refresh replay and session lifecycle

- **Summary:** harden refresh replay and session lifecycle
- **PR:** [#22](https://github.com/struczentv-hash/lexigraph-beta/pull/22)

## 2026-12-10 — PR #23: fix(auth): bring session security hardening into main

- **Summary:** bring session security hardening into main
- **PR:** [#23](https://github.com/struczentv-hash/lexigraph-beta/pull/23)

## 2026-12-10 — PR #24: feat(auth): add one-time single-admin bootstrap

- **Summary:** add one-time single-admin bootstrap
- **PR:** [#24](https://github.com/struczentv-hash/lexigraph-beta/pull/24)

## 2026-12-10 — PR #25: feat(auth): add one-time single-admin bootstrap

- **Summary:** add one-time single-admin bootstrap
- **PR:** [#25](https://github.com/struczentv-hash/lexigraph-beta/pull/25)

## 2026-12-10 — PR #26: fix(auth): preserve the sole ADMIN and sync project docs

- **Summary:** preserve the sole ADMIN and sync project docs
- **PR:** [#26](https://github.com/struczentv-hash/lexigraph-beta/pull/26)

## 2026-12-10 — PR #27: feat(auth): complete Phase 1 account management and authorization

- **Summary:** complete Phase 1 account management and authorization
- **PR:** [#27](https://github.com/struczentv-hash/lexigraph-beta/pull/27)

## 2026-12-10 — PR #28: feat(ui): add login and ADMIN account console

- **Summary:** add login and ADMIN account console
- **PR:** [#28](https://github.com/struczentv-hash/lexigraph-beta/pull/28)

## 2026-12-10 — PR #29: feat(auth): add first-run ADMIN setup UI

- **Summary:** add first-run ADMIN setup UI
- **PR:** [#29](https://github.com/struczentv-hash/lexigraph-beta/pull/29)

## 2026-12-10 — PR #30: fix(api): exclude test files from production build

- **Summary:** exclude test files from production build
- **PR:** [#30](https://github.com/struczentv-hash/lexigraph-beta/pull/30)

## 2026-12-10 — PR #31: docs: add production rollout plan

- **Summary:** add production rollout plan
- **PR:** [#31](https://github.com/struczentv-hash/lexigraph-beta/pull/31)

## 2026-12-10 — PR #32: docs: record production progress and handover

- **Summary:** record production progress and handover
- **PR:** [#32](https://github.com/struczentv-hash/lexigraph-beta/pull/32)

## 2026-12-10 — PR #33: fix: validate CORS and improve API connection diagnostics

- **Summary:** validate CORS and improve API connection diagnostics
- **PR:** [#33](https://github.com/struczentv-hash/lexigraph-beta/pull/33)

## 2026-12-10 — PR #34: docs: reconcile rollout and bootstrap status across guides

- **Summary:** reconcile rollout and bootstrap status across guides
- **PR:** [#34](https://github.com/struczentv-hash/lexigraph-beta/pull/34)

## 2026-12-10 — PR #35: docs: reset ongoing tracker and define Phase 2 roadmap

- **Summary:** reset ongoing tracker and define Phase 2 roadmap
- **PR:** [#35](https://github.com/struczentv-hash/lexigraph-beta/pull/35)

## 2026-12-10 — PR #36: feat(api): implement Phase 2.1 core domain APIs

- **Summary:** implement Phase 2.1 core domain APIs
- **PR:** [#36](https://github.com/struczentv-hash/lexigraph-beta/pull/36)

## 2026-12-10 — PR #37: feat: implement Phase 2.1 core domain APIs

- **Summary:** implement Phase 2.1 core domain APIs
- **PR:** [#37](https://github.com/struczentv-hash/lexigraph-beta/pull/37)

## 2026-12-10 — PR #38: feat: close out Phase 2.1 and implement Phase 2.2 Bond APIs

- **Summary:** close out Phase 2.1 and implement Phase 2.2 Bond APIs
- **PR:** [#38](https://github.com/struczentv-hash/lexigraph-beta/pull/38)

## 2026-12-11 — PR #39: feat: implement Phase 2.3 Cluster APIs

- **Summary:** implement Phase 2.3 Cluster APIs
- **PR:** [#39](https://github.com/struczentv-hash/lexigraph-beta/pull/39)

## 2026-12-11 — PR #40: feat: add Phase 2.4 CalibrationExamples API

- **Summary:** add Phase 2.4 CalibrationExamples API
- **PR:** [#40](https://github.com/struczentv-hash/lexigraph-beta/pull/40)

## 2026-12-11 — PR #41: Phase 2.4.1 — Shared global CalibrationExamples

- **Summary:** Phase 2.4.1 — Shared global CalibrationExamples
- **PR:** [#41](https://github.com/struczentv-hash/lexigraph-beta/pull/41)

## 2026-12-11 — PR #42: Phase 2.4.2 — AIJobs Queue

- **Summary:** Phase 2.4.2 — AIJobs Queue
- **PR:** [#42](https://github.com/struczentv-hash/lexigraph-beta/pull/42)

## 2026-12-11 — PR #43: Phase 2.4.2 — AIJobs Queue (to main)

- **Summary:** Phase 2.4.2 — AIJobs Queue (to main)
- **PR:** [#43](https://github.com/struczentv-hash/lexigraph-beta/pull/43)

## 2026-12-11 — PR #44: Infrastructure — Add Wrangler config for Cloudflare frontend

- **Summary:** Infrastructure — Add Wrangler config for Cloudflare frontend
- **PR:** [#44](https://github.com/struczentv-hash/lexigraph-beta/pull/44)

## 2026-12-11 — PR #45: Infrastructure — Pin Wrangler CLI for Cloudflare deployment

- **Summary:** Infrastructure — Pin Wrangler CLI for Cloudflare deployment
- **PR:** [#45](https://github.com/struczentv-hash/lexigraph-beta/pull/45)

## 2026-12-11 — PR #46: Fix production API configuration for Cloudflare Static Assets

- **Summary:** Fix production API configuration for Cloudflare Static Assets
- **PR:** [#46](https://github.com/struczentv-hash/lexigraph-beta/pull/46)

## 2026-12-11 — PR #47: Fix ADMIN bootstrap Prisma advisory-lock query

- **Summary:** Fix ADMIN bootstrap Prisma advisory-lock query
- **PR:** [#47](https://github.com/struczentv-hash/lexigraph-beta/pull/47)

## 2026-12-11 — PR #48: Fix Prisma advisory-lock query during login

- **Summary:** Fix Prisma advisory-lock query during login
- **PR:** [#48](https://github.com/struczentv-hash/lexigraph-beta/pull/48)

## 2026-12-11 — PR #49: Docs — Record production authentication acceptance and refresh roadmap

- **Summary:** Docs — Record production authentication acceptance and refresh roadmap
- **PR:** [#49](https://github.com/struczentv-hash/lexigraph-beta/pull/49)

## 2026-12-11 — PR #50: Phase 2.4.3A — Add fail-closed Gemini provider

- **Summary:** Phase 2.4.3A — Add fail-closed Gemini provider
- **PR:** [#50](https://github.com/struczentv-hash/lexigraph-beta/pull/50)

## 2026-12-11 — PR #51: Phase 2.4.3B — Add typed batch analysis contracts

- **Summary:** Phase 2.4.3B — Add typed batch analysis contracts
- **PR:** [#51](https://github.com/struczentv-hash/lexigraph-beta/pull/51)

## 2026-12-11 — PR #52: Fix Phase 2.4.3B — Map sense candidates to source senses

- **Summary:** Fix Phase 2.4.3B — Map sense candidates to source senses
- **PR:** [#52](https://github.com/struczentv-hash/lexigraph-beta/pull/52)

## 2026-12-11 — PR #53: Phase 2.4.3C — Persist and activate validated AI proposals

- **Summary:** Phase 2.4.3C — Persist and activate validated AI proposals
- **PR:** [#53](https://github.com/struczentv-hash/lexigraph-beta/pull/53)

## 2026-12-11 — PR #54: Phase 2.4.3D — Integrate AIJobs worker with Gemini and proposals

- **Summary:** Phase 2.4.3D — Integrate AIJobs worker with Gemini and proposals
- **PR:** [#54](https://github.com/struczentv-hash/lexigraph-beta/pull/54)

## 2026-12-11 — PR #55: Hotfix — Fence invalid AIProposal rejection by active AIJob lease

- **Summary:** Hotfix — Fence invalid AIProposal rejection by active AIJob lease
- **PR:** [#55](https://github.com/struczentv-hash/lexigraph-beta/pull/55)

## 2026-12-11 — PR #56: Phase 2.5.1 — Build persistent vocabulary workspace

- **Summary:** Phase 2.5.1 — Build persistent vocabulary workspace
- **PR:** [#56](https://github.com/struczentv-hash/lexigraph-beta/pull/56)

## 2026-12-11 — PR #57: Phase 2.5.2 — Build graph visualization and relationship management

- **Summary:** Phase 2.5.2 — Build graph visualization and relationship management
- **PR:** [#57](https://github.com/struczentv-hash/lexigraph-beta/pull/57)

## 2026-12-11 — PR #58: Feature — Add CEFR band assignment and graph filters

- **Summary:** Feature — Add CEFR band assignment and graph filters
- **PR:** [#58](https://github.com/struczentv-hash/lexigraph-beta/pull/58)
- **Validation:** CEFR band assignment and filtering — COMPLETED** (PR #58); its production migration was successfully applied on Neon as migration #10 on 12 December 2026.

## 2026-12-11 — PR #59: Docs/CI — Synchronize main after CEFR merge

- **Summary:** Docs/CI — Synchronize main after CEFR merge
- **PR:** [#59](https://github.com/struczentv-hash/lexigraph-beta/pull/59)

## 2026-12-12 — PR #60: Fix main consistency audit: Directional Attributes, API types, and migration records

- **Summary:** Fix main consistency audit: Directional Attributes, API types, and migration records
- **PR:** [#60](https://github.com/struczentv-hash/lexigraph-beta/pull/60)

## 2026-12-12 — PR #61: Docs — Close out PR #60 and synchronize migration status

- **Summary:** Docs — Close out PR #60 and synchronize migration status
- **PR:** [#61](https://github.com/struczentv-hash/lexigraph-beta/pull/61)

## 2026-12-12 — PR #62: Phase 2.5.3 — Persistent import and AI proposal review workflow

- **Summary:** Phase 2.5.3 — Persistent import and AI proposal review workflow
- **PR:** [#62](https://github.com/struczentv-hash/lexigraph-beta/pull/62)

## 2026-12-12 — PR #63: Phase 2.5.4 — Account isolation and role authorization E2E

- **Summary:** Phase 2.5.4 — Account isolation and role authorization E2E
- **PR:** [#63](https://github.com/struczentv-hash/lexigraph-beta/pull/63)
- **Validation:** Phase 2.5.4: account isolation and role authorization E2E (PR #63). The script covers cross-user access/mutation, ADMIN/USER permissions, password operations, session revocation, logout, AIJobs/AIProposals, Bonds, and Clusters. CI passed on the for both push a

## 2026-12-12 — PR #64: docs(phase-2.6.0): publish implementation gap audit and roadmap

- **Summary:** publish implementation gap audit and roadmap
- **PR:** [#64](https://github.com/struczentv-hash/lexigraph-beta/pull/64)

## 2026-12-12 — PR #65: docs: add consolidated Development History

- **Summary:** add consolidated Development History
- **PR:** [#65](https://github.com/struczentv-hash/lexigraph-beta/pull/65)

## 2026-12-12 — PR #66: docs: define Phase 2.6.1 and 2.6.2 implementation scope

- **Summary:** define Phase 2.6.1 and 2.6.2 implementation scope
- **PR:** [#66](https://github.com/struczentv-hash/lexigraph-beta/pull/66)

## 2026-12-12 — PR #67: feat: complete Phase 2.6.1 relationship authoring

- **Summary:** complete Phase 2.6.1 relationship authoring
- **PR:** [#67](https://github.com/struczentv-hash/lexigraph-beta/pull/67)
- **Validation:** 2.6.1 implementation — 12 Dec 2026:** Added graph-level Same Word Connection navigation, Directional Attribute authoring, clearing, and endpoint reversal with direction inversion (PR #67); merged after CI passed.

## 2026-12-12 — PR #68: feat: verify Wordform Engine assessments before activation

- **Summary:** verify Wordform Engine assessments before activation
- **PR:** [#68](https://github.com/struczentv-hash/lexigraph-beta/pull/68)

## 2026-12-12 — PR #69: docs: close out Phases 2.6.1 and 2.6.2

- **Summary:** close out Phases 2.6.1 and 2.6.2
- **PR:** [#69](https://github.com/struczentv-hash/lexigraph-beta/pull/69)

## 2026-12-12 — PR #70: feat(ai): add repeatable Similarity calibration evaluation

- **Summary:** add repeatable Similarity calibration evaluation
- **PR:** [#70](https://github.com/struczentv-hash/lexigraph-beta/pull/70)
- **Validation:** 2.6.3 implementation — 12 Dec 2026:** Merged PR #70: deterministic calibration evaluator and offline CLI, coverage/data-quality diagnostics, error metrics, repeat-run consistency, separate Confidence reporting, and canonical-dedup regression coverage. CI pas

## 2026-12-12 — PR #71: docs: close out Phase 2.6.3 and advance roadmap

- **Summary:** close out Phase 2.6.3 and advance roadmap
- **PR:** [#71](https://github.com/struczentv-hash/lexigraph-beta/pull/71)

## 2026-12-12 — PR #72: feat: complete Phase 2.6.4 Antonym quality and review

- **Summary:** complete Phase 2.6.4 Antonym quality and review
- **PR:** [#72](https://github.com/struczentv-hash/lexigraph-beta/pull/72)

## 2026-12-12 — PR #73: feat(ai): implement Phase 2.6.5 AI Cluster Engine

- **Summary:** implement Phase 2.6.5 AI Cluster Engine
- **PR:** [#73](https://github.com/struczentv-hash/lexigraph-beta/pull/73)
- **Validation:** Phase 2.6.5: AI Cluster Engine (PR #73): user-scoped Cluster context; validated CREATE, REPARENT, MOVE, MERGE and SPLIT operations; atomic AIProposal activation; ownership/hierarchy/membership revalidation; ChangeHistory linkage. CI passed on the exact final P

## 2026-12-12 — PR #74: docs: publish roadmap after Phase 2.6.5

- **Summary:** publish roadmap after Phase 2.6.5
- **PR:** [#74](https://github.com/struczentv-hash/lexigraph-beta/pull/74)

## 2026-12-12 — PR #75: feat: complete Phase 2.6.6 batch import and proposal review

- **Summary:** complete Phase 2.6.6 batch import and proposal review
- **PR:** [#75](https://github.com/struczentv-hash/lexigraph-beta/pull/75)

## 2026-12-12 — PR #76: feat: complete batch import and proposal review UX

- **Summary:** complete batch import and proposal review UX
- **PR:** [#76](https://github.com/struczentv-hash/lexigraph-beta/pull/76)

## 2026-12-12 — PR #77: fix(ai): update Gemini default model to 3.5 Flash-Lite

- **Summary:** update Gemini default model to 3.5 Flash-Lite
- **PR:** [#77](https://github.com/struczentv-hash/lexigraph-beta/pull/77)

## 2026-12-12 — PR #78: docs: approve UI rework roadmap and prepare UI-1.0

- **Summary:** approve UI rework roadmap and prepare UI-1.0
- **PR:** [#78](https://github.com/struczentv-hash/lexigraph-beta/pull/78)

## 2026-12-12 — PR #79: docs: synchronize UI rework audit with PR #78 baseline

- **Summary:** synchronize UI rework audit with PR #78 baseline
- **PR:** [#79](https://github.com/struczentv-hash/lexigraph-beta/pull/79)
- **Validation:** merged successfully (); Lexigraph CI passed on . Netlify deploy preview succeeded. Cloudflare preview build reported failed/not deployed; the PR was documentation-only and did not change production.

## 2026-12-12 — PR #80: feat(ui): establish semantic design color tokens

- **Summary:** establish semantic design color tokens
- **PR:** [#80](https://github.com/struczentv-hash/lexigraph-beta/pull/80)
- **Validation:** merged as ; Lexigraph CI completed successfully on , and the Netlify deploy preview passed. The PR introduced 27 semantic CSS tokens while preserving the Dark Navy baseline.

## 2026-12-12 — PR #81: refactor(ui): tokenize shared shell color roles

- **Summary:** tokenize shared shell color roles
- **PR:** [#81](https://github.com/struczentv-hash/lexigraph-beta/pull/81)
- **Validation:** merged as ; Lexigraph CI passed on , and the Netlify deploy preview passed. It added 8 shared-shell tokens.

## 2026-12-12 — PR #82: refactor(ui): add form and feedback color tokens

- **Summary:** add form and feedback color tokens
- **PR:** [#82](https://github.com/struczentv-hash/lexigraph-beta/pull/82)
- **Validation:** merged at ; Lexigraph CI passed on ; added 11 form/feedback tokens.

## 2026-12-12 — PR #83: refactor(ui): tokenize graph and vocabulary colors

- **Summary:** tokenize graph and vocabulary colors
- **PR:** [#83](https://github.com/struczentv-hash/lexigraph-beta/pull/83)
- **Validation:** merged at ; Lexigraph CI passed on , and Netlify Deploy Preview passed; added Graph/Vocabulary-specific semantic roles.

## 2026-12-12 — PR #84: refactor(ui): tokenize import workspace colors

- **Summary:** tokenize import workspace colors
- **PR:** [#84](https://github.com/struczentv-hash/lexigraph-beta/pull/84)
- **Validation:** merged at ; Lexigraph CI passed on , and Netlify Deploy Preview passed; added Import workspace semantic roles.

## 2026-12-12 — PR #85: refactor(ui): complete shared and admin semantic color tokens

- **Summary:** complete shared and admin semantic color tokens
- **PR:** [#85](https://github.com/struczentv-hash/lexigraph-beta/pull/85)
- **Validation:** merged at  from head SHA . Lexigraph CI passed on the exact PR head and again on the main push. Netlify Deploy Preview passed. Cloudflare's PR preview reported Failed / Not deployed on the PR head; a successful production Cloudflare deployment after mer

## 2026-12-12 — PR #86: docs(ui): record PR 85 merge and theme audit

- **Summary:** record PR 85 merge and theme audit
- **PR:** [#86](https://github.com/struczentv-hash/lexigraph-beta/pull/86)

## 2026-12-12 — PR #87: fix(ui): improve UI-1.0 focus visibility and contrast

- **Summary:** improve UI-1.0 focus visibility and contrast
- **PR:** [#87](https://github.com/struczentv-hash/lexigraph-beta/pull/87)
- **Validation:** merged at ; exact-head Lexigraph CI and Netlify Deploy Preview passed.

## 2026-12-12 — PR #88: docs(ui): define UI-1.0 responsive and visual QA gate

- **Summary:** define UI-1.0 responsive and visual QA gate
- **PR:** [#88](https://github.com/struczentv-hash/lexigraph-beta/pull/88)

## 2026-12-12 — PR #89: fix(ui): add responsive overflow safeguards

- **Summary:** add responsive overflow safeguards
- **PR:** [#89](https://github.com/struczentv-hash/lexigraph-beta/pull/89)

## 2026-12-12 — PR #90: fix(cloudflare): align Wrangler Worker name with production

- **Summary:** align Wrangler Worker name with production
- **PR:** [#90](https://github.com/struczentv-hash/lexigraph-beta/pull/90)
- **Validation:** merged at  from exact head . Its Cloudflare bot reported the preview as `Deployed` for that exact head (`https://86cacbe6-lexigraph-beta.struczentv.workers.dev`); Netlify Deploy Preview and exact-head Lexigraph CI also succeeded. The fix adds the top-le

## 2026-12-12 — PR #91: docs(ui): record PR #90 Cloudflare preview verification

- **Summary:** record PR #90 Cloudflare preview verification
- **PR:** [#91](https://github.com/struczentv-hash/lexigraph-beta/pull/91)

## 2026-12-12 — PR #92: feat(ui): implement per-account appearance theme engine

- **Summary:** implement per-account appearance theme engine
- **PR:** [#92](https://github.com/struczentv-hash/lexigraph-beta/pull/92)
- **Validation:** 12 December 2026:** PR #92 merged at . The per-account Dark/Light Theme Engine and Appearance preferences are implemented. Main-push Lexigraph CI run #1012 passed, including migration checks against the CI test database. Neon production migration and Cloudfl

## 2026-12-12 — PR #93: docs: sync UI-1.0 status after PR 92

- **Summary:** sync UI-1.0 status after PR 92
- **PR:** [#93](https://github.com/struczentv-hash/lexigraph-beta/pull/93)
- **Validation:** merged to `main` at ; main-push Lexigraph CI run #1027 (run ID ) completed successfully. All frontend, backend, Prisma, migration-on-CI-database, domain, and HTTP E2E steps passed.

## 2026-12-12 — PR #94: docs: record UI-1.0 QA progress after PR 93

- **Summary:** record UI-1.0 QA progress after PR 93
- **PR:** [#94](https://github.com/struczentv-hash/lexigraph-beta/pull/94)
- **Validation:** merged to `main` at ; main-push Lexigraph CI run #1032 completed successfully, including frontend/backend builds, Prisma migration checks against the CI database, and Phase 2.5.4 HTTP E2E.

## 2026-12-12 — PR #95: fix(ui): apply custom HEX colors during live preview

- **Summary:** apply custom HEX colors during live preview
- **PR:** [#95](https://github.com/struczentv-hash/lexigraph-beta/pull/95)

## 2026-12-12 — PR #96: docs: sync UI-1.0 QA status after PR 95

- **Summary:** sync UI-1.0 QA status after PR 95
- **PR:** [#96](https://github.com/struczentv-hash/lexigraph-beta/pull/96)

## 2026-12-12 — PR #97: fix(ui): diagnose appearance preferences missing after sign-in

- **Summary:** diagnose appearance preferences missing after sign-in
- **PR:** [#97](https://github.com/struczentv-hash/lexigraph-beta/pull/97)

## 2026-12-12 — PR #98: docs: reconcile project status and UI-1.0 QA records

- **Summary:** reconcile project status and UI-1.0 QA records
- **PR:** [#98](https://github.com/struczentv-hash/lexigraph-beta/pull/98)

## 2026-12-13 — PR #99: feat: deliver Phase 2.6.7 ChangeHistory and 2.6.8 regression coverage

- **Summary:** deliver Phase 2.6.7 ChangeHistory and 2.6.8 regression coverage
- **PR:** [#99](https://github.com/struczentv-hash/lexigraph-beta/pull/99)
- **Validation:** Status:** PR #99 merged at ; main-push CI run #49044883809 passed. No schema/migration, production database, production deployment, Gemini/provider, or paid-service change was included.

## 2026-12-13 — PR #100: feat(ui): complete UI-1.1 navigation cleanup

- **Summary:** complete UI-1.1 navigation cleanup
- **PR:** [#100](https://github.com/struczentv-hash/lexigraph-beta/pull/100)

## 2026-12-13 — PR #101: feat(ui): redesign compact vocabulary library

- **Summary:** redesign compact vocabulary library
- **PR:** [#101](https://github.com/struczentv-hash/lexigraph-beta/pull/101)
- **Validation:** merged to `main` at ; exact-head CI run #49048560362 passed.

## 2026-12-13 — PR #102: feat(ui): unify vocabulary entry workflows

- **Summary:** unify vocabulary entry workflows
- **PR:** [#102](https://github.com/struczentv-hash/lexigraph-beta/pull/102)
- **Validation:** merged to `main` at ; exact-head CI run #49049173028 passed.

## 2026-12-13 — PR #103: feat(ui): add graph focus mode

- **Summary:** add graph focus mode
- **PR:** [#103](https://github.com/struczentv-hash/lexigraph-beta/pull/103)
- **Validation:** merged to `main` at ; exact-head Lexigraph CI run #49049599261 passed.

## 2026-12-13 — PR #104: feat(ui): separate Bond Management into category tabs

- **Summary:** separate Bond Management into category tabs
- **PR:** [#104](https://github.com/struczentv-hash/lexigraph-beta/pull/104)
- **Validation:** merged to `main` at ; exact-head CI run #49050262927 passed and main-push CI run #49052802649 passed.

## 2026-12-13 — PR #105: feat(ui): refresh Account & Admin experience

- **Summary:** refresh Account & Admin experience
- **PR:** [#105](https://github.com/struczentv-hash/lexigraph-beta/pull/105)
- **Validation:** merged to `main` at ; exact-head CI run #49053578228 passed and main-push CI run #49060160785 passed.

## 2026-12-13 — PR #106: docs(ui): reconcile UI rework status and final QA gates

- **Summary:** reconcile UI rework status and final QA gates
- **PR:** [#106](https://github.com/struczentv-hash/lexigraph-beta/pull/106)
- **Validation:** merged at ; main-push CI run #49071405897 passed.

## 2026-12-13 — PR #107: fix(ui): improve graph keyboard accessibility

- **Summary:** improve graph keyboard accessibility
- **PR:** [#107](https://github.com/struczentv-hash/lexigraph-beta/pull/107)
- **Validation:** merged at ; exact-head CI run #49071943262 and main-push CI run #49075218867 passed.

## 2026-12-13 — PR #108: docs(ui): reconcile UI-1.7 closeout status

- **Summary:** reconcile UI-1.7 closeout status
- **PR:** [#108](https://github.com/struczentv-hash/lexigraph-beta/pull/108)
- **Validation:** documentation reconciliation merged at ; merge-commit CI run #49086591835 completed successfully.

## 2026-12-15 — PR #109: docs(ui): record production smoke check and PR108 baseline

- **Summary:** record production smoke check and PR108 baseline
- **PR:** [#109](https://github.com/struczentv-hash/lexigraph-beta/pull/109)

## 2026-12-15 — PR #110: docs(media): define public library and private user media architecture

- **Summary:** define public library and private user media architecture
- **PR:** [#110](https://github.com/struczentv-hash/lexigraph-beta/pull/110)
- **Validation:** merged to `main` at . Main-push CI run #49440547216 was still in progress at the time of this update; do not record it as passed until it completes. R2 pricing/billing verification and explicit provisioning approval remain required.

## 2026-12-15 — PR #111: feat(media): complete M0 and add R2 storage foundation

- **Summary:** complete M0 and add R2 storage foundation
- **PR:** [#111](https://github.com/struczentv-hash/lexigraph-beta/pull/111)

## 2026-12-15 — PR #112: feat(media): add MediaAsset metadata schema and lifecycle constraints

- **Summary:** add MediaAsset metadata schema and lifecycle constraints
- **PR:** [#112](https://github.com/struczentv-hash/lexigraph-beta/pull/112)

## 2026-12-16 — PR #113: feat(media): implement M3–M6 Media System

- **Summary:** implement M3–M6 Media System
- **PR:** [#113](https://github.com/struczentv-hash/lexigraph-beta/pull/113)
- **Validation:** merged at ; main-push CI run  passed. Live R2 and rendered UI validation remain outstanding.

## 2026-12-17 — PR #115: feat(media): reconcile M7-M9 and prepare production rollout

- **Summary:** Consolidated M7 account lifecycle/recovery, M8 automated integration checks, and a protected manual M9 rollout workflow. The isolated live R2 test skipped because test-bucket secrets were absent; it was not a live R2 pass.
- **PR:** [#115](https://github.com/struczentv-hash/lexigraph-beta/pull/115)
- **Validation:** Exact final-head CI passed: 38 test files / 259 tests, frontend/backend typechecks and builds, Prisma validation/migration checks, PostgreSQL constraints/API checks, and HTTP lifecycle E2E. Isolated live R2 QA safely skipped because separate test-bucket secrets were absent; it was not a live R2 pass.

## 2026-12-17 — PR #116: docs(media): assess card-free storage providers

- **Summary:** Recorded the binding no-payment-method policy and owner-selected Neon Object Storage direction; no code, schema, migration, production configuration, or deployment changed.
- **PR:** [#116](https://github.com/struczentv-hash/lexigraph-beta/pull/116)

## 2026-12-18 — PR #118: docs(media): complete Neon storage N1 pre-implementation audit

- **Summary:** Merged the documentation-only N1 audit and recorded the provider migration constraints, storage operation inventory, and implementation phase boundaries.
- **PR:** [#118](https://github.com/struczentv-hash/lexigraph-beta/pull/118)

## 2026-12-20 — PR #119: feat(media): implement Neon Object Storage N2–N8

- **Summary:** Merged the provider-neutral storage boundary, Neon S3-compatible adapter, upload/verification/read/delete/list operations, durable monthly transfer reservations, isolated Neon QA workflow, migration-inventory workflow, and approval-gated production rollout workflow. The obsolete R2 production verification and live-QA workflows were removed.
- **PR:** [#119](https://github.com/struczentv-hash/lexigraph-beta/pull/119)
- **Merge:** `6b4cf7b6868510026cba1102d748081d56d0c2df`.
- **CI:** Exact-head PR checks passed on the PR head; post-merge run [#1609](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/50567652635) passed on the merge commit, including tests, frontend/backend typechecks and builds, Prisma validation/migration sync, PostgreSQL migration/constraint checks, integration API checks, and readiness checks.
- **External gates:** The isolated Neon live-QA workflow and rendered desktop/mobile media QA have not yet been recorded as passed. The read-only production ACTIVE MediaAsset inventory also remains unverified. Production rollout remains approval-gated.


## 2026-12-23 — PR #120: fix(media): harden transfer accounting and background/cache maintenance

- **Summary:** Merged media reliability hardening: durable orphan-sweep scheduling migration, migration-before-Render-deploy ordering in the guarded rollout workflow, viewport-triggered image loading, independent background-layer updates, and correct transfer reservation refunds on fetch and partial-stream failures.
- **PR:** [#120](https://github.com/struczentv-hash/lexigraph-beta/pull/120)
- **Merge:** `73d591a9fb4362df8de4c4b602b7d443a24f3fbd`.
- **CI:** Exact final-head run [#1654](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51491707096) passed: 40/40 test files, 268/268 tests, frontend/backend typechecks and builds, Prisma validation and PostgreSQL integration checks, and zero npm audit vulnerabilities.

## 2026-12-24 — PR #121: fix(media): show graph background and admin user avatars

- **Summary:** Rendered the selected Graph workspace image directly within the graph canvas and displayed selected USER avatars in ADMIN User Management using authenticated media reads, lazy loading, and the username-initial fallback.
- **PR:** [#121](https://github.com/struczentv-hash/lexigraph-beta/pull/121)
- **Merge:** `77b0f0aa7b5c133d70247cf3d205232e78919c60`.
- **CI:** Post-merge run [#1671](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51501167702) passed on the merge commit.
- **Production acceptance:** The owner reported that production website testing was complete and no further bugs were found. The supplied Render log confirms the same merge commit was deployed, the API started successfully, and Prisma reported no pending migrations.


## 2026-12-24 — PR #122: docs: close Media System phase and clarify AI activation

- **Summary:** Closed the owner-accepted Media System phase in the roadmap and clarified that AI import analysis is implemented behind explicit Gemini runtime gates; production Gemini remains disabled.
- **PR:** [#122](https://github.com/struczentv-hash/lexigraph-beta/pull/122)
- **Merge:** `f46b05af8973a33cfa1823a564d6d86b7949a259`.

## 2026-12-24 — PR #123: fix(ai): pause Gemini queue on quota and auth failures

- **Summary:** Added durable project-wide AI queue pause state, quota deferral that restores the claim-time attempt increment, Retry-After/Google RetryInfo parsing, escalating fallback cooldowns, and separate handling for per-request token-limit responses, HTTP 400, and HTTP 401/403.
- **Additional controls:** Added ADMIN-only cancellation of PENDING jobs and ADMIN-only queue resume after configuration correction. Import UI now displays “Đang chờ quota” and safe wait reasons.
- **Request-size guard:** Added countTokens preflight with a configurable internal ceiling (default 100,000), 20% headroom, and a schema-size estimate. countTokens is not treated as a hard upper bound; request-size HTTP 400 or explicitly identified per-request token-limit 429 responses are isolated to the affected job.
- **PR:** [#123](https://github.com/struczentv-hash/lexigraph-beta/pull/123).
- **Branch:** `fix/ai-queue-quota-governance`.
- **Validation:** Exact-head CI run [#1801](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51619296432) passed on final PR head `c607d245708a0d66484a2a7221a1745ea62bd2f2`: 298/298 unit tests across 42 files, TypeScript checks, production builds, Prisma/PostgreSQL integration, API readiness checks, and dependency security audit. PR merged at `b50a8320bfbc76545b69d2efee44e2f2b4091588`.
- **Safety:** Gemini remains disabled. No API key, Render configuration, production deployment, paid provider, or billing setting was changed.


## 2026-12-24 — PR #123 owner-review corrections

- **Configuration classification:** Queue-wide pause now includes HTTP 401/403, HTTP 400 carrying `API_KEY_INVALID` or `FAILED_PRECONDITION`, and HTTP 404 for an unavailable configured model. Ordinary HTTP 400 request validation failures remain isolated to the individual job. Provider response bodies are parsed in memory only and are not logged or persisted.
- **Graph context:** Gemini receives a bounded relevant graph slice selected by incoming lexical overlap plus direct one-hop Bond neighbors. Sense examples and text fields are compacted; unrelated profiles, dangling Bonds, and unrelated Clusters are omitted. The full graph remains available to backend proposal validation. The request-size error now says “estimated request size” and directs the user to reduce the incoming batch.
- **Daily quota:** Daily quota IDs such as `GenerateRequestsPerDayPerProjectPerModel-FreeTier` are recognized and deferred until at least the next midnight Pacific Time. Every 429 increments the shared backoff rung; the effective delay is the greater of provider guidance and the app's escalating 1m/5m/30m/6h backoff.
- **Configuration example:** Added `GEMINI_MAX_INPUT_TOKENS=100000` to `apps/api/.env.example`.
- **Tests added:** API_KEY_INVALID, FAILED_PRECONDITION, model 404, daily quota reset horizon, provider hint plus escalating backoff, bounded graph selection, and worker routing/retention of the full validation graph.
- **Validation:** The final implementation was merged as `b50a8320bfbc76545b69d2efee44e2f2b4091588` after exact-head CI run #1801 passed. Gemini remains disabled; no Render environment change or production deployment was performed by the merge.

## 2026-12-25 — PR #126: fix(ai): keep batches when a proposed MeaningBond already exists

- **Summary:** Activation now keeps an existing MeaningBond unchanged instead of rejecting the whole batch when a proposal repeats its SenseNode pair. Existing-to-existing relationships that rely on omitted sense summaries are discarded. The large graph-context test has a longer timeout, and the partial-graph visibility limit is documented.
- **PR:** [#126](https://github.com/struczentv-hash/lexigraph-beta/pull/126).
- **Branch:** `fix/ai-duplicate-bond-batch-rejection`.
- **Safety:** Gemini remains disabled. No production migration, deployment, configuration, or billing change.

## 2026-12-25 — PR #127: fix(ai): record MeaningBond activation status and close the duplicate race

- **Summary:** MeaningBonds are created with conflict skipping, closing the concurrent-activation race. The proposal payload and review screen show each Meaning relationship's activation status. The omitted-summary rule moved from the parser, where it did not run for worker jobs, to activation.
- **PR:** [#127](https://github.com/struczentv-hash/lexigraph-beta/pull/127).
- **Branch:** `fix/ai-bond-activation-status`.
- **Safety:** Gemini remains disabled. No production migration, deployment, configuration, or billing change.


## 2026-12-25 — PR #129 merged: Lexigraph 2.0-C Multi-Workspace backend

- **Summary:** Added the Workspace, WorkspaceWordProfile, and WorkspaceSenseNode schema foundation; safe legacy backfill; atomic Default Workspace provisioning for USER and ADMIN creation; owner-scoped Workspace CRUD and membership APIs; ALL/CUSTOM selection invariants; and filtered graph projection.
- **Merge:** `1d329b4bb180e298f6f0bc20f74c0fa1d58a28b2`.
- **Safety:** CI migration and PostgreSQL constraint checks used isolated test databases. No production migration, backfill, or deployment was performed.

## 2026-12-25 — PR #130 opened: combined Lexigraph 2.0-D Workspace UI and 2.0-E TSV import

- **Summary:** One PR implements the active Workspace switcher and management UI, WordProfile membership and ALL/CUSTOM SenseNode controls, Workspace-filtered graph rendering, and strict TSV column mapping, preview, row validation, canonical reuse/create, explicit commit, idempotency, and ImportBatch/ImportBatchRow provenance.
- **Data integrity:** Canonical vocabulary remains user-owned and shared across Workspaces. Preview does not create canonical records; invalid rows are retained as invalid and skipped at commit. Missing Vietnamese meanings are never fabricated, existing user data is not overwritten, and AI is not required.
- **Documentation:** Added `docs/technical/workspace.md` and updated the roadmap and ongoing status.
- **Validation:** Full exact-head CI run #51729815082 passed on consolidated head `d216161`, including unit tests, frontend/backend typechecks and builds, Prisma validation/migration synchronization, PostgreSQL migrations/constraints/integration, readiness checks, and security audit. PR #130 is Ready for Review; owner review and merge are pending. Vocabulary Packs (2.0-F) remain out of scope.
- **Safety:** Gemini remains disabled. No production migration, production backfill, deployment, provider configuration, payment, or billing changes.


## 2026-12-25 — Hotfix #138: restructure Vocabulary Workspace around WordProfile

- **PR:** [#138](https://github.com/struczentv-hash/lexigraph-beta/pull/138), branch `hotfix/vocabulary-workspace-structure-pr138`.
- **Documentation-first:** recorded the approved page hierarchy and responsive/accessibility acceptance in `docs/The_Ongoing.md`, `docs/Owner_Decisions.md`, `docs/roadmap/03_ui-rework.md`, and `docs/archive/07_vocabulary-workspace-structure-hotfix.md` before implementation.
- **Implementation:** global Search moved to the top row; Word List remains the left column with no duplicate search field; page heading, editor and dominant WordProfile occupy the right column; SenseNodes are accessible single-open accordions; WordProfile-level pronunciation, lexical type, CEFR and POS summary appear after the Sense list. Mobile preserves both columns.
- **Commits:** documentation baseline `9c17285b4c5c54975294d61adf4efaa5178179b6`; implementation commits `1faa7d871d703d85be34ef1b90a00264685b2f44` and `18d8b5857c17951fc6f13146559f1014ae2f6eb9`.
- **Preservation:** existing search matching, Workspace filtering, canonical records, API contracts and CRUD actions remain unchanged. No backend/schema/migration/production/Gemini/payment changes.
- **Validation:** implementation pushed; exact-head CI pending. No merge or deployment.


## 2026-12-25 — Hotfix #137 merged: Vocabulary Workspace visual refinement

- **Merge:** `a25453aa44bef701e022ec9cee0b8a5b986cbd85`.
- **Exact-head CI:** run #51814633574 passed on `a06897f41044d597cf8bd91fc8d65970cf1c440a`.
- **Scope:** visual refinement of Word List, WordProfile header/POS metadata and Meaning cards. No backend/API/schema/migration/domain changes.
- **Follow-up:** owner clarified the full page structure, leading to Hotfix #138.


## 2026-12-26 — PR #138 merged: fix(ui): restructure Vocabulary Workspace around WordProfile

- **Summary:** Moved Search to a global top row, retained the Word List on the left and made the selected WordProfile the dominant right-hand area. SenseNodes are displayed as accessible accordions; the mobile layout keeps both columns.
- **PR:** [#138](https://github.com/struczentv-hash/lexigraph-beta/pull/138)
- **Merge:** `3780af893f799f66e650363450c47c4e9b47d99a`.
- **Validation:** Exact-head CI on `9cb7b500fd3e80e37accab753f813c0358427354` passed; Workers build succeeded.
- **Follow-up:** Owner requested removal of the duplicate bottom Profile Information panel, moving pronunciation/CEFR to the WordProfile header, POS only per Sense, and stronger Vietnamese meaning typography. Tracked in Hotfix #139.


## 2026-12-26 — Hotfix #139 implementation: WordProfile header and Sense hierarchy

- **Branch:** `hotfix/vocabulary-profile-header-senses-pr139`.
- **Documentation-first commit:** `9d79fcb860dd070d4ae7a20fc192058284292120`.
- **Implementation commit:** `883f139d3c8516299fab1dbe8a050c04bfe2c085`.
- **Changes:** removed the duplicate bottom Profile Information panel; moved pronunciation and CEFR Band into the top WordProfile header; moved WordProfile edit/delete actions into that header; kept POS per Sense; reordered each Sense summary so Vietnamese meaning comes first and receives larger, heavier, highlighted styling, with English definition secondary.
- **Preservation:** no backend/API/schema/migration/domain changes; existing Search, Workspace filtering, canonical data, Sense accordions and CRUD actions retained.
- **Validation:** implementation committed; PR/CI status pending at time of this documentation update. No merge or deployment.


### Hotfix #139 visual follow-up — 26 December 2026

- Light Appearance: slightly darker outer canvas to increase separation from white Word List, Search and WordProfile surfaces.
- Navy Appearance: brighten Search, Word List and WordProfile interiors for clearer hierarchy against the dark canvas.
- Hide absent pronunciation and CEFR metadata entirely; do not render placeholder labels or “Not added” / “Not assigned”.


## 2026-12-26 — Hotfix #139 merged and Hotfix #140 scoped

- PR #139 merged by the owner after exact-head CI passed. The merged refinement removed duplicate Profile Information, moved optional pronunciation/CEFR into the header, retained POS per Sense, and emphasized Vietnamese meaning.
- Owner's next visual review identified excess whitespace above the WordProfile, asymmetrical Sense title alignment, and supporting Sense details (POS, examples, actions) appearing too small and visually detached.
- Hotfix #140 is scoped as a presentation-only refinement: compact vertical rhythm, balanced single-row Sense heading, and better scale/grouping for supporting content. No backend/API/schema/migration/domain changes.


### Hotfix #140 implementation — 26 December 2026

- **Branch:** `hotfix/vocabulary-workspace-spacing-sense-alignment-pr140`.
- **Documentation-first commit:** `2cf1646d4a6c9a23439bff782395b0c88fae385e`.
- **Implementation commit:** `80aa1eaa0f470d65077140d8e95940e22cdb7a0a`.
- **Changes:** tightened page-heading/profile spacing and internal WordProfile gaps; centered Sense index, POS, Vietnamese meaning and accordion control on one row; increased supporting text/action sizes; grouped the empty-example state and expanded content with the Sense.
- **Validation:** committed; exact-head CI pending. No merge/deployment.


## 2026-12-26 — Hotfix #140 merged; Hotfix #141 scoped

- PR #140 merged by the owner after exact-head CI passed. It tightened WordProfile spacing and balanced the Sense row.
- Owner's next direction: remove the pill/bubble treatment around Vietnamese meaning; present it as the standalone visual headline in a larger editorial/custom-feeling typeface. Arrange each Sense as number → meaning, with POS, Pronunciation and CEFR Band grouped at the far right, separate from meaning. Strengthen the divider between WordProfile title and Sense section and strengthen the Sense card border.
- Hotfix #141 is presentation-only. No API/schema/migration/domain changes. Wait for exact-head CI and owner review; no merge/deployment without approval.


### Hotfix #141 implementation — 26 December 2026

- **Branch:** `hotfix/sense-editorial-layout-pr141`.
- **Documentation-first commit:** `f042a2b4152d170f3a4d53c957f0d77a3cc8643c`.
- **Implementation commit:** `112e483e520072a253dcd975559b43b33af81666`.
- **Changes:** Vietnamese meaning is standalone, larger and editorially typeset; POS, pronunciation and CEFR form a separate right-aligned metadata group; strengthened WordProfile divider and Sense border; responsive mobile metadata placement.
- **Validation:** implementation committed; exact-head CI pending. No merge/deployment.


## 2026-12-26 — PR #141 merged; Graph Focus Mode refinement #142 scoped

- PR #141 (Sense editorial layout) was merged into main at `e21cfb48b00ee89d58f3b51e5321b6d55e936bb8`.
- Owner reviewed Graph Focus Mode and requested a true application takeover: graph overlays the navigation rail and topbar; only the Exit Focus Mode control remains visible.
- Owner also requested removal of the existing Selected Meaning / Same Word Connection panel. Its functionality is not to be redesigned in this change; the owner will provide a separate direction later.
- Hotfix #142 is presentation/UI-only. No data, API, schema, migration or graph relationship changes.


## 2026-12-26 — Hotfix #142 owner decisions applied

- Owner selected **Literata** for Vietnamese Sense meanings.
- Owner confirmed the Selected Meaning / Same Word Connection panel and `Include in new Cluster` checkbox should be temporarily removed. Creating Clusters from graph selections is temporarily unavailable; existing Cluster records and membership management remain.
- Full-viewport Focus Mode leaves only Exit Focus Mode visible. Exact-head CI and owner review required; no merge/deploy.


## 2026-12-26 — PR #144 merged; PR #145 Phase D+E approved

- PR #144 merged to main at 835e41e844260d381484b35b49af3a6f92b4553d. It delivered Workspace-scoped Node/Cluster layout persistence and the interactive inline-SVG Spatial Canvas. Exact-head CI passed on 25ad9dc24e7c120325f6628c5bbd30ec4dd3ef2e; production migration and deployment were not performed.
- Owner approved PR #145 combining Spatial Workspace Phase D (Relationship and Physics Engine) and Phase E (Animation and Performance). Approved behavior: Similarity-strength attraction; weaker WordformBond attraction; Antonym Bonds display-only; collision response may move only unanchored objects; anchored members stay fixed during Cluster movement; nested Clusters remain distinct; bounded/damped rAF simulation sleeps when stable; no per-frame React state updates; batched layout persistence; reduced-motion support.
- Phase F integration/acceptance remains separate. No merge, production migration, deployment, paid service/billing change or Gemini activation is authorized.


## 2026-12-26 — PR #145 Phase D+E implementation and CI

- Implemented the approved relationship/physics engine and animation/performance lifecycle on branch feat/spatial-relationship-physics-animation-pr145.
- Exact-head commit: bbe3ec7e6d709c689f6fc7a16c8ac133e94f9846. GitHub Actions run #51958193468 completed successfully.
- Domain tests, Vocabulary Pack acceptance tests, frontend TypeScript/build, backend TypeScript/build, Prisma/database verification, HTTP E2E, runtime readiness checks and dependency security audit passed.
- PR #145 subsequently merged at 2de0d3acfdc3effdc4ce5b5112c38266efb03e28; see its merged PR entry above. Phase F remains separate. No production migration, deployment, paid-service/billing change or Gemini activation occurred.


## 2026-12-26 — PR #145 merged; Phase F authorized

- PR #145 (combined Spatial Workspace Phase D + E) merged to `main` at `2de0d3acfdc3effdc4ce5b5112c38266efb03e28`.
- Exact-head GitHub Actions run #51958433599 passed on `42838c4b01b9298bfb16dcca2835bf1ae9cf8697`.
- Owner authorized Phase F Integration and Acceptance as PR #146.
- Phase F acceptance will exercise the real NestJS HTTP API and PostgreSQL for Workspace isolation, independent Workspace layouts, ALL/CUSTOM projection filtering, stale revision rejection, ownership checks, deletion cleanup, and canonical semantic non-mutation. CI will also run full typechecks, builds, tests, migration verification, and security audit.
- No production migration, backfill, deployment, paid service/billing change, or Gemini activation is authorized.


## 2026-12-26 — PR #146 Phase F implemented; exact-head CI passed

- Added PostgreSQL-backed HTTP acceptance at `apps/api/scripts/verify-spatial-layout.mjs` and wired it into the main CI workflow.
- Verified independent Node/Cluster positions across Workspaces, fixed-anchor persistence, ALL/CUSTOM projection, cross-User and foreign-ID rejection, stale revision protection, and layout cleanup after Workspace/SenseNode/Cluster deletion.
- Before/after snapshots confirmed layout-only API operations did not mutate WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters or ClusterMemberships.
- Added a best-effort layout flush when the Graph component unmounts or switches Workspace, preventing debounce cleanup from discarding the latest pending snapshot.
- Exact-head commit: `8eb001ca88250b34929eadbb2a88123cc533b88e`. Pull-request workflow run #51960732820 passed; push workflow run #51960725893 also passed.
- PR #146 subsequently merged at de5c39e64a3e9298d9e47cda5672ee64a578f844; see its merged PR entry above. No production migration, backfill, deployment, paid service/billing change or Gemini activation occurred.


## 2026-12-27 — PR #149 owner review follow-up

The owner reviewed PR #149 at head `2de6381` and requested four pre-merge corrections: SVG callback-ref wheel listener lifecycle; Workspace-correct queued final flushes; authoritative server revision/position reconciliation to stop stale retry loops; and confirmation before Reset layout. Component-level tests are explicitly required for the first three issues. Work is being applied to the existing PR branch; no merge or production rollout is authorized by this request.


## 2026-12-27 — PR #149 review corrections implemented

- Replaced the canvas-height-dependent wheel effect with a native non-passive wheel listener installed and removed by the mounted SVG callback ref.
- Workspace visibility IDs are now captured from the matching fetched graph projection and stored by Workspace. Final flush captures a layout snapshot, queues it when another save is in flight, and drains queued Workspace snapshots serially through the corresponding acknowledged baseline.
- Save responses reconcile submitted records against the server-returned coordinates, anchor state, and revision. A stale rejected position is replaced with the authoritative server value; newer local edits made after submission are preserved and rebased. Immediate retry-on-diff was removed.
- Reset layout now asks for explicit confirmation before clearing manual positions.
- Added GraphWorkspace component lifecycle regression tests for SVG callback-ref listener attach/detach/remount, Workspace switch with an in-flight save and queued final flush, component unmount flush, stale higher-revision response reconciliation/no retry, and reset confirmation. Existing domain tests cover the pure reconciliation rules.
- Exact-head PR workflow #52045328260 and push workflow #52045321260 both passed on `1db2f7b9c9e4025d3e0f319e41d3f6e5703c4cb1`. Vitest reported 54 test files and 369 passing tests, including 5 tests in `src/GraphWorkspace.component.test.tsx`. Frontend/backend typechecks and builds, Prisma migration verification, PostgreSQL/HTTP acceptance and security audit all passed. PR #149 subsequently merged at 7b89035a48998141524cd103402845191f3947cd; no production deployment or data operation is implied.


## 2026-12-27 — Graph Background constraint hotfix scoped

- Root cause confirmed: migration `20261216000000_restrict_panel_background_keys` defines `BackgroundPreference_scope_key_check` with WORKSPACE keys limited to `VOCABULARY`, `GRAPH`, and `IMPORT`. The Graph Background UI and service already use `GRAPH_CANVAS` and `GRAPH_CANVAS:<workspace UUID>`, so the database rejects the preference upsert after image upload completes.
- Owner requested a new additive migration only; historical migration files must remain unchanged.
- Required database verification: exercise real PostgreSQL inserts for both supported Graph Canvas keys and assert rejection of malformed Graph Canvas keys. Prisma-mocked unit tests do not replace this constraint test.
- Required upload failure handling: if the preference PUT fails after successful upload completion, request deletion through the existing media API. If cleanup fails, clearly tell the user the asset ID and that it may remain in their media quota. Do not delete the uploaded asset if preference persistence succeeded and only a later refresh failed.
- Documentation-first scope record. No implementation, merge, production migration or deployment recorded yet.


## 2026-12-27 — PR #150 Graph Background constraint fix implemented

- Created PR #150 from a documentation-first branch: https://github.com/struczentv-hash/lexigraph-beta/pull/150.
- Added the new migration `20261227000000_allow_graph_canvas_background_keys`; the original `20261216000000_restrict_panel_background_keys` migration is untouched.
- Extended the real PostgreSQL constraint verification script to insert shared and Workspace-specific Graph Canvas preferences and reject a malformed UUID key with SQLSTATE `23514`. Test MediaAsset and BackgroundPreference rows are removed before the verification transaction continues.
- Graph upload now validates Workspace selection before upload and queues deletion through `DELETE /media/assets/:assetId` if the post-upload preference write fails. Cleanup failure is reported with the asset ID. Successful preference persistence followed by a refresh failure does not delete the image.
- Added three focused helper tests. Exact-head push CI #52050243193 and pull-request CI #52050247777 both passed on `83ec425f80e66cadea337aee76b03fd100ccfb33`. PostgreSQL constraint verification, Prisma migration synchronization, domain tests, typechecks, builds, PostgreSQL/HTTP acceptance, runtime checks and security audit passed. PR #150 subsequently merged at f7b3602c142d03262513955ea9a0cf6127e6e516; no production migration, production data operation or deployment is implied.


## 2026-12-27 — PR #155: Mobile Graph Interaction

- **Scope:** owner-requested mobile pinch zoom, reliable empty-canvas one-finger pan, larger camera controls, and camera controls that remain visible in Focus Mode.
- **PR:** https://github.com/struczentv-hash/lexigraph-beta/pull/155
- **Branch:** feat/mobile-graph-interaction-pr155; base main at PR #154 merge commit 97b14b0f694983ab4620a8737da7799b420a44cf.
- **Implementation:** Pointer Events pinch gesture with midpoint-anchored camera math and the existing 0.45–3 scale bounds; camera controls are outside Graph Legend and have 48px mobile touch targets; canvas pan remains limited to empty surface while Node/Cluster dragging remains separate.
- **Tests added:** pinch camera math (midpoint anchoring and scale clamps), component-level pan/pinch behavior, and Focus Mode camera-control presence.
- **Verification:** exact-head push workflow #52102712654 passed on implementation head 3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc. Domain suite: 56 files / 383 tests passed; the separate acceptance suite: 2 files / 5 tests passed; frontend/backend typechecks and builds, Prisma/PostgreSQL checks, HTTP acceptance and dependency audit passed.
- **Status:** PR #155 merged at `4bebe8308817d592ee2b6bd5af2ccf882be78154`. Real physical-device testing has not been performed; CI and desktop emulation are not mobile-device acceptance.
- **Boundaries:** camera remains ephemeral. No API/schema/migration, Workspace layout persistence, physics, semantic relationship, canonical vocabulary, production data, or deployment changes.


## 2026-12-27 — PR #155: Mobile Graph Interaction merged

- **Summary:** Added two-finger pinch zoom around the moving midpoint, one-finger pan on empty canvas, distinct Node/Cluster drag handling, and accessible camera controls visible in Focus Mode. Camera remains ephemeral.
- **PR:** [#155](https://github.com/struczentv-hash/lexigraph-beta/pull/155)
- **Merge:** `4bebe8308817d592ee2b6bd5af2ccf882be78154`.
- **Implementation head:** `3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc`; exact-head push workflow #52102712654 passed (56 files / 383 tests, 2 acceptance files / 5 tests, typechecks/builds, PostgreSQL/HTTP acceptance and dependency audit).
- **Verification boundary:** physical mobile-device testing remains pending.

## 2026-12-27 — PR #156: Graph Drag Propagation (owner-approved)

- **Scope:** Replace the two-hop limit with unlimited propagation and distance attenuation; propagate through Similarity, directional SPECIFICITY on eligible Similarity Bonds, and Wordform; exclude Antonym and Cluster membership.
- **Specificity direction:** dragging the more-specific endpoint transmits stronger force toward the less-specific endpoint; dragging the less-specific endpoint transmits weaker force toward the more-specific endpoint. Directional effects compound with path-distance attenuation.
- **Wordform:** connect every visible SenseNode in one linked WordProfile to every visible SenseNode in the other linked WordProfile.
- **Duplicate/cycle control:** compute the strongest cumulative path weight for each reachable Node and generate one drag-follow force per target Node, preventing repeated accumulation through cycles or multiple paths.
- **Anchors:** temporarily disable the entire Graph pin/anchor mechanism for Node and Cluster interactions. Ignore historical anchor flags at runtime, do not create new anchors on drop or keyboard movement, and preserve stored anchor flags unchanged while saving coordinates. The actively dragged Node is only a temporary kinematic target.
- **Boundaries:** no canonical semantic-data mutation, API/schema/migration change, production data operation, or deployment. Physical constants remain centralized and tunable implementation defaults.
- **Status:** PR #156 merged at `624dded2a17a86456d5b3b21e4663b6db8f02269`; exact-head CI passed on `ee3ac7e7f30315cb027d549b1db01f5684a98751` (389 tests, acceptance tests, frontend/backend typechecks and builds, PostgreSQL/HTTP acceptance, and dependency audit). No production deployment is implied.


## 2026-12-28 — Graph Navigation and Focus Mode decisions (PR #157)

Recorded owner-approved HYBRID desktop/mobile navigation, Unlimited Canvas, persistent Per-Workspace Camera, Full Reset Camera to { x: 0, y: 0, scale: 1 }, explicit-only Fit to Graph, and Browser Viewport Focus Mode (100vw × 100vh). Node/Cluster world coordinates remain independent of camera state. One↔two-pointer transitions must not jump the camera.

User-observed defects: desktop empty-canvas drag does not Pan; mobile Pan/Zoom/navigation does not work as expected despite PR #155 being merged; Focus Mode canvas leaves substantial unused space below. These are symptoms, not verified root causes. PR #156 was merged at 624dded2a17a86456d5b3b21e4663b6db8f02269; earlier documentation describing it as open was stale and has been reconciled in The_Ongoing. Option B was subsequently approved by the owner, and implementation was explicitly authorized in PR #158. PR #157 itself remains documentation-only; no code/schema/API/migration/deployment changes were included in that PR.


## 2026-12-28 — Graph Navigation implementation requested; architecture gate resolved

- Re-inspected `main` at `1ad9a09aae3dafb2f248aa25c6498b8a9205202b`, including the Graph renderer, camera gesture helpers, Workspace ownership/API, Prisma Workspace and spatial-position models, and current Focus Mode CSS.
- Confirmed the current camera is client-only and resets to the default on Workspace changes. Existing `WorkspaceNodePosition` and `WorkspaceClusterPosition` are exclusively Node/Cluster layout records and must not be overloaded as camera storage.
- Confirmed current Focus Mode uses a fixed viewport wrapper but retains internal page padding and a canvas height calculated as `100dvh - 285px`; this is a source observation, not a claim that it is the only cause of the reported visual defect.
- Created the documentation-first architecture proposal comparing Workspace camera persistence options, API/concurrency behavior, gesture state transitions, Focus Mode layout, and acceptance tests. The owner approved Option B (separate `WorkspaceGraphCamera` model/table) and then authorized implementation in PR #158. Production migration, production data, merge and deployment remain separately gated.


## 2026-12-28 — PR #158: Graph Navigation and Workspace camera implementation

- **Owner decision:** Option B approved — separate `WorkspaceGraphCamera` model/table with one optional row per Workspace. Implementation explicitly authorized in PR #158.
- **Backend:** additive migration, composite Workspace ownership FK, authenticated `GET/PUT /workspaces/:id/camera`, finite coordinate/scale validation, and atomic revision compare-and-swap with conflict reconciliation.
- **Frontend:** Workspace camera load/save lifecycle, per-Workspace revision tracking, explicit Reset Camera and Fit to Graph controls, pointer-cancel cleanup and 2→1 touch rebase, plus Focus Mode viewport sizing.
- **Invariants:** camera is presentation-only and does not write Node/Cluster position rows or canonical semantic records. Production migration, production data operations, merge and deployment remain unauthorized.
- **Verification:** initial CI findings (Prisma P1012 and camera test fixtures) were corrected. Exact-head CI passed on `5b6fd6d005a778246e9c9b8fb1a1e7b5be5f9c0d`: 56 test files / 395 tests; frontend/backend typechecks and builds; Prisma validation, migration synchronization and PostgreSQL migration; DB ownership/CAS/bounds/cascade checks; and Workspace camera HTTP acceptance for default state, auth/ownership, revision conflict, independent Workspace cameras, Full Reset, spatial-layout isolation and deletion cascade. This is automated CI only; no physical-device or production acceptance claim is made.


## 2026-12-28 — PR #158 merge reconciliation and Graph physics follow-up

- **PR #158:** merged into `main` at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9` (28 December 2026). Exact-head CI passed on `9ba1cbaab0f59d6cf3940ad795a980e15fc11609`: 56 test files / 395 tests, frontend/backend typechecks and builds, Prisma/PostgreSQL migration checks, camera API acceptance, ownership, CAS, Workspace isolation and layout non-mutation.
- **Delivered:** separate `WorkspaceGraphCamera` persistence, desktop/mobile gesture navigation and pointer transition rebasing, Reset Camera, Fit to Graph, and Focus Mode sizing to the browser content viewport (`100vw × 100dvh`) with no page-level scrolling.
- **Not verified:** physical-device gesture acceptance, browser-level viewport acceptance on representative desktop/mobile devices, production migration, production deployment and production testing.
- **Follow-up requested by owner:** reduce excessive post-release Graph physics bounce during Node/Cluster drag and reposition. The change must preserve the hybrid relationship/physics model, Workspace layout persistence, anchor behavior and canonical semantic data. No exact force constants were pre-approved; use conservative tuning with regression tests.
- **Production boundary:** merge of PR #158 does not authorize applying its migration to production or deploying either service.


## 2026-12-29 — Post-release Graph spring-force adjustment

- Re-inspected current `main` at `f2400be950faeb2e19e00b5f5820f4d1a387332d`, the spatial physics implementation, Graph Node release lifecycle, regression tests and Spatial Workspace documentation.
- Owner clarified: adjust the bounce/restoring force after releasing a Node; do not change live drag propagation. The existing distance-based propagation attenuation remains as-is.
- Implementation adds a post-release-only spring-force scale of 0.35 to the active physics session after pointer release. It is separate from `propagationWeight`; live dragging keeps the existing force formula. Existing residual velocity damping remains in place.
- Regression test verifies post-release spring response is scaled while propagation weights and live force remain unchanged.
- PR status and CI results are tracked in the PR; no merge, production migration, deployment or production testing is implied.

## 2026-12-29 — Documentation: Backend Cold Start, Runtime Recovery and Admin Diagnostic Mode

- **Scope:** documentation-only baseline for owner-approved backend availability states and Admin UI Review Mode.
- **Behavior recorded:** immediate initial readiness request; 12-second initial visual/poll phase; WAITING at 99.9% with 6-second indefinite polling; explicit fatal ERROR with -3.67% visual state and Refresh Page; non-blocking Runtime Recovery with 3s → 6s → 12s → 12s retries; rotating gear state behavior; hidden initial-screen warning entry and four-digit Admin-created PIN; isolated START → WAIT → ERROR → RECONNECT → READY preview.
- **Safety/architecture boundary:** transient network/HTTP failures are not fatal by themselves; readiness must be explicit; uncertain writes must not be blindly replayed; Admin authorization remains backend-enforced; Review Mode must not affect real backend state or user data.
- **Open design items:** structured readiness response schema/status mapping; narrow Runtime Recovery error classifier; PIN hashing, rate-limit/lockout, reset/recovery and session-binding policy; warning-entry visibility after READY; detailed preview controls.
- **PR:** documentation-only; no runtime implementation, database migration, Render configuration, production operation, or deployment.
- **Author:** The Grand Prophet.


## 2026-12-29 — Backend Availability & Admin Diagnostics Roadmap

- Added `docs/roadmap/07_backend-availability-admin-diagnostics.md` to sequence the owner-approved behavior baseline in `docs/technical/availability-admin.md` into Phases A–H: Readiness Contract, Backend Lifecycle, Frontend Cold Start, Runtime Recovery, Availability Animation, Admin PIN Security Design, Admin Review Mode, and Integration & Acceptance.
- Defined phase dependencies, acceptance criteria, security and mutation-safety gates, and a proposed one-PR-at-a-time implementation sequence.
- Phase F is a hard approval gate: PIN implementation must not begin before the owner approves the security design. Post-READY warning-entry visibility and detailed Review Mode controls remain unresolved.
- Documentation only. No source code, API contract, database migration, Render configuration, production data operation, merge, or deployment is included or authorized.
- **Author:** The Grand Prophet.


## 2026-12-29 — PR #162: Backend Availability Phases A + B + C

- Implements the structured readiness API contract, backend startup/readiness lifecycle classification, and frontend Cold Start gate.
- Preserves the existing liveness endpoint separately from database/API readiness.
- Frontend only enters the application on an explicitly valid READY response; transient unavailability remains WAITING, and fatal ERROR requires an explicit structured backend classification.
- Adds coverage for response classification, polling cadence/state transitions and backend readiness response behavior.
- Scope excludes Runtime Recovery, availability animation polish, Admin PIN/Review Mode, production Render configuration, migrations, production data operations and deployment.
- **Exact-head GitHub Actions CI:** push run #2608 and pull-request run #2609 both passed on `d3f697a9faf70711d91dac768615c1586765ecf5`. Domain suite: 59 test files / 415 tests passed; frontend and backend TypeScript checks/builds and PostgreSQL-backed integration checks passed.
- **Author:** The Grand Prophet.


## 2026-12-29 — PR #163: Runtime Recovery, Availability Animation and Admin PIN design

- **Scope:** Implements Backend Availability Phase D (Runtime Recovery) and Phase E (Availability Animation). Adds the Phase F Admin Diagnostic PIN security proposal as documentation only.
- **Runtime Recovery:** API transport failures and HTTP 502/503/504 from API requests signal a global availability incident; readiness probes themselves are excluded. The current application remains mounted while readiness is checked at 3s → 6s → 12s → every 12s. The original failed request is never replayed.
- **Error separation:** 401/403, validation/business responses, 404 and ordinary 500 responses do not trigger global recovery.
- **Animation:** availability gear rotation, faster ERROR rotation, decorative smoke, and reduced-motion handling.
- **Security gate at the time:** The Admin PIN design was still a proposal. The later owner-approved and implemented security boundary is documented in [Availability & Admin](technical/availability-admin.md).
- **Verification:** Exact-head push run #2635 and pull-request run #2636 passed; no production operation or deployment.
- **Git attribution:** The Grand Prophet.


### PR #163 verification update
- **Implementation head:** `6e17fdb0229a13aa8e06cf7f4ad77cc6f2eecf62`.
- **GitHub Actions:** push run #2635 and pull-request run #2636 both completed successfully.
- **Coverage:** domain unit tests, frontend/backend TypeScript checks and builds, Prisma validation/migration synchronization, PostgreSQL integration checks, readiness tests and dependency security audit all passed.
- **Preview checks:** `netlify-frontend-ui` and `lexigraph-beta` succeeded; legacy `hjhjs` preview failed. This legacy preview is not the production frontend host.
- **Release boundary:** PR #163 merged into main at `5ffe1d200c192fc129bd072ca632ed5bcf115c59`. No Cloudflare production deployment, Render configuration change or production test is claimed.


## 2026-12-29 — Owner approval for Admin PIN, Review Mode and integration (Phases F–H)

Owner approved the complete Phase F security design: backend-only Argon2id verifier with server-held pepper; five failed attempts within 15 minutes cause a 15-minute lockout, escalating to one hour after repeated lockout cycles; Admin can freely change/reset PIN in Account → Admin without current PIN or password re-authentication; no elaborate time-limited diagnostic grant. PIN is secondary confirmation only and never replaces backend ADMIN authorization.

Owner authorized implementation of Phases F, G and H. Review Mode is an isolated simulation of START → WAIT → ERROR → RECONNECT → READY. The warning entry is only on the initial availability screen and disappears after READY. Engineering may choose practical manual-step and timed-playback controls. H must verify the complete lifecycle, authorization, PIN lockout/reset, simulation isolation, mutation safety, accessibility and responsive behavior. Production configuration, migrations, deployment and merge remain separately controlled.


## 2026-12-29 — Owner clarification for Admin Review Mode G–H

The owner authorized implementation of Phases G and H on existing PR #164. The owner clarified that the uploaded image customizes the hidden entry icon at the bottom-left, not the Accept button. The PIN screen title is `Alyosha Exclusive!!!`; the exact description/placeholder is `Ignore this ~ !`. Input is unrestricted in the browser and validated on Accept. Correct PIN opens isolated UI Preview; incorrect PIN immediately returns to the main availability screen while counting toward server-side lockout. The owner selected PIN-only preview entry, without Admin login. The PIN is not account authentication and must not grant admin/API/data access. Admin-only PIN setup/reset and hidden-icon customization remain in authenticated Account → Admin. Implementation, CI and merge status must be recorded separately after verification.


## 2026-12-29 — Hotfix #169: force availability gear rotation

- **Owner decision:** The availability gear must rotate regardless of the operating system/browser `prefers-reduced-motion` setting. READY remains static; ERROR rotates faster. The rule covers the live availability UI and all five Admin Review Mode states.
- **Accessibility boundary:** Only the gear rotation is forced. Decorative ERROR smoke continues to respect reduced-motion preferences, and no other application animation policy changes.
- **Implementation:** Merged in PR #169 at `1cd15e8772e88c91174a5ea430caaa72a72d033f`.
- **Verification:** Exact-head Lexigraph CI push run #2847 and PR run #2848 completed successfully on `82b54dcfd022615a8eae55fa8f262452b524c583`.
- **Release boundary:** No production deployment or production test is claimed.


## 2026-12-29 — UI Building Module Phase A documentation baseline

- Recorded the owner-approved direction for an ADMIN-only Building Mode at Admin → Custom Configuration → Building Mode. Admin-created Pages are official Lexigraph Pages; the initial existing-Pages-only restriction is superseded by the owner's clarification allowing new Pages.
- Added the Phase A documentation set under `docs/technical/UI Building Module/`, split by architecture/scope, Page Management, Component System, Component Library V1, Reusable Components, Properties/States, Responsive Layout, Building Workspace, Draft/Preview, Data Binding/Actions, Publishing/Rollback, and Security/Validation.
- Added `docs/roadmap/08_ui-building-module.md` with Phases A–G and exit criteria.
- Recorded the 19 selected V1 components, hybrid editor/properties/responsive/preview models, unlimited component nesting, central Reusable Components Library, shared-definition/instance-override behavior, archive/restore/delete lifecycle, explicit Sync to Children, Draft autosave/recovery, global Publish, immutable Published Versions and rollback.
- Marked unresolved policies explicitly, including Unlisted direct URL access, Page-level access rules, System Page customization matrix, exact responsive breakpoints, API/Action allowlists, concurrent Draft editing and atomic Publish activation.
- Documentation only. No frontend/backend implementation, API, schema, migration, production data operation, production configuration, merge or deployment is authorized by this record.

## 2026-12-30 — UI Building Module Phase B authorization and roadmap

- The owner authorized implementation of **Phase B — Building Workspace** after PR #170 merged into `main` at `68beac14827a2aab7ba49efb4c2c6e34412cfa82`.
- Phase B documentation sequence covers ADMIN-only Building Mode navigation, Editor Shell, Layers/Components sidebar, Canvas, Properties Panel, Desktop/Tablet/Mobile viewport controls, integration and acceptance.
- Owner-defined Building Mode subnavigation: **Create new draft** (authoring workspace), **Draft** (draft management), and **Edit mode** (mode for leaving the Builder flow to edit existing Access/UI).
- Phase B establishes the workspace shell and navigation. Draft persistence/management is Phase D; full component authoring/manipulation is Phase C. Actual Access/UI mutation behavior in Edit mode remains gated by unresolved authorization, access-policy and System Page protection contracts.
- No production migration, production data operation, paid service, Gemini activation, merge or deployment is authorized by this Phase B approval.
- **Status:** Documentation scope being recorded before implementation. CI/implementation/merge/deployment are not claimed.
- **Git attribution:** The Grand Prophet.


## 2026-12-30 — UI Building Module Phase B merged and verified

- PR #171 implemented the Phase B Building Workspace shell and was merged into main at `887a5e1af9ee49eaee7ee0c0219aa2cf85364428`.
- The implementation includes Building Mode navigation, the three owner-defined destinations, Editor Shell, Layers/Components, Canvas, Properties tabs and Desktop/Tablet/Mobile viewport controls.
- Exact-head GitHub Actions run #2915 completed successfully: Frontend/backend/database checks and Chromium availability browser acceptance both passed.
- Phase boundaries remain: component authoring in C, Draft persistence/Preview in D, actual Edit mode Access/UI mutation gated by unresolved policies.
- No production deployment or production test is claimed.
- Git attribution: The Grand Prophet.

## 2026-12-30 — Owner authorization for UI Building Module Phases C, D and E

- The owner authorized proceeding with Phase C (Component System), Phase D (Draft & Preview) and Phase E (Global Publishing).
- Delivery must remain documentation-first and one PR at a time, with C → D → E dependencies respected.
- Existing owner-approved product direction remains binding: 19 V1 component types, central reusable library, selective instance overrides, archive/restore/delete lifecycle, autosave/recovery, Live/Full Preview, global Publish and immutable Published Versions.
- OPEN-032–039 and OPEN-041–047 remain unresolved technical/product contracts. This authorization does not silently resolve them or authorize engineering to invent their behavior.
- Phase E requires an explicit technical design for atomic activation and failure isolation before code.
- Merge, production schema migration/data operation, configuration change and deployment remain separately gated.
- Git attribution: The Grand Prophet.


## 2026-12-30 — C–D–E implementation slice

PR #172 now contains additive Page/Draft/Published Version/Reusable Definition persistence, ADMIN APIs, 19-component document validation, basic component authoring, reusable snapshot insertion, autosave/local recovery, Live/Full Preview and transactional Publish. Exact-head GitHub Actions run #52675871436 passed both required jobs on dd9c8f15f0c271bafce8385f8b642fede4a0c896. Remaining acceptance gaps: reusable edit/Sync/override conflicts; multi-select/full drag-drop/resize; complete property/state contracts; typed Action Registry; public Navigation/Page Link integration and remaining access policies. No merge or production deployment.


## 2026-12-30 — Building Mode Navigation Trigger specification

- Corrected the Page model: Pages are internal Lexigraph application Pages, not separate websites or domains.
- Recorded the owner's decision that Page and Navigation Trigger are independent records. A Page is drafted and published first; only then may Admin create a Trigger targeting it.
- Admin controls the Trigger label and its position in the existing Main Navigation. Trigger activation opens the published Page within the existing application shell. Removing a Trigger does not delete or unpublish its Page.
- Page Link components remain separate from Navigation Triggers. Grouping, role visibility, nested navigation and additional Trigger locations remain out of scope pending further owner decisions.
- Documentation-first update on the existing PR #173 branch; implementation follows in the same PR. No merge or deployment is authorized.


## 2026-12-30 — UI Building Module C–D owner-decision documentation hotfix

- Reconciles Reusable Components with the owner-approved snapshot model: existing Instances remain independent; parent edits affect future Instances only; Custom Variations remain linked to the parent; parent deletion removes Variations but preserves existing Instances; Sync to Children and Archive/Restore are removed.
- Records Custom Variation rename/edit/delete and automatic numeric suffixes for duplicate names.
- Replaces separate Visual/Logic State categories with one Unified State System supporting built-in and Admin-defined custom States.
- Records the typed Action Registry direction and the owner's proposed identifier-based workflow for requesting new Actions without writing JavaScript.
- Defines Data Binding sources as Lexigraph system-approved data plus registered/approved external sources; arbitrary URL/API calls remain prohibited.
- Resolves Draft/Preview decisions: offline editing with revision-checked recovery, Live Preview from current editor state, Full Preview from the latest server-confirmed Draft, bounded autosave retry, recovery preservation and inline plus consolidated validation feedback.
- Removes resolved OPEN-032–036, OPEN-038 and OPEN-045–047. OPEN-037, OPEN-039 and OPEN-040–044 remain open.
- Documentation-only. No source code, Prisma schema, migration, production data operation, secret/configuration change, merge or deployment is included.
- Git attribution: The Grand Prophet.

## 2026-12-30 — PR #175 documentation correction after Owner review

- Added a system-managed built-in State precedence order: Loading → Error → Disabled → Hover → Normal. Admin cannot configure this order.
- Made Custom State resolution independent of prior runtime history: exactly one eligible Custom State activates; none or multiple eligible Custom States resolve to Normal (unless a higher-precedence built-in State applies), with diagnostics for ambiguity.
- Defined Shared State Definition snapshot lifecycle: editing/deleting the shared source does not mutate or invalidate adopted Draft, Instance or Published snapshots; existing Drafts adopt a newer version only through an explicit update.
- Clarified layout-aware Arrow shortcuts for free positioning, Row, Column and Grid.
- Removed obsolete Archive/Restore and Sync to Children behavior from Security/Validation §7 and its acceptance matrix; corrected the technical documentation index and resolved-status references.
- Documentation only. No source code, schema, migration, production data operation, configuration change or deployment.
- **Git attribution:** The Grand Prophet.


## 2026-12-30 — Phase C–D implementation increment

- Started branch `feat/building-phase-cd-completion` from main `c3a3f88a565879533f2c8f2069f1dc64bb93d5c2`.
- Added parent-linked Custom Variations to Reusable Definitions, automatic numeric suffixes for duplicate sibling names, edit/delete API operations and database cascade deletion of Variations when a parent Definition is deleted. Existing Page/Draft/Published snapshots remain independent.
- Removed obsolete Archive/Restore status and endpoints.
- Made Draft revision-checked writes transactional and serializable.
- Preserved local recovery data on revision mismatch; added explicit server reload and separate Page-copy recovery actions, offline status and bounded autosave retries.
- This is a partial C–D implementation increment. It does not claim full phase completion or acceptance. Remaining work includes complete Property/State runtime, editor manipulation/multi-select, Action/Data Binding, structured validation feedback and end-to-end browser/concurrency acceptance.
- No merge, production migration, production data operation or deployment.
- **Git attribution:** The Grand Prophet.


## 2026-12-30 — PR #176 continued Phase C–D implementation

On branch `feat/building-phase-cd-completion`, added a typed Property Schema registry and backend validation for V1 component properties; responsive property cascade and typed property-condition helpers; deterministic Unified State resolution and persisted State configuration validation; Layers multi-select, batch deletion and safe drag/drop nesting/reordering foundations; and a narrow typed Action/Data Binding registry with public Page renderer support. Improved Prisma serializable Draft conflict classification and added focused tests.

This remains a partial implementation increment. Full Property/State authoring UX and lifecycle, comprehensive component-specific contracts, resize and complete hierarchy operations, expanded approved Action/Data Binding inventory, structured validation navigation, and full Draft/offline/concurrency/Preview browser acceptance remain outstanding. No merge or production deployment was performed.


## 2026-12-30 — UI Building Module Phase C completion work (PR #177)

- Started a focused implementation increment from the verified `main` baseline after PR #176 merged.
- Scope is limited to the remaining Phase C Component System contracts already approved in OPEN-037, OPEN-039 and OPEN-041–044, plus the existing typed Action/Data Binding security boundary.
- Documentation-first baseline records the remaining acceptance areas: complete Property Schema and reference validation, responsive editing/rendering, State Definition snapshots/runtime application, hierarchy and multi-select operations, atomic undo/redo, and usable typed Action/Data Binding composition.
- Existing hard-coded UI editing, new V1 component types, arbitrary execution/network access, production data operations and deployment are excluded.
- Implementation and exact-head CI results will be recorded only after verification.
- Git attribution: The Grand Prophet.


## 2026-12-30 — PR #177 focused Property System and Unified State increment

- Added persisted Admin Component Defaults with partial typed validation and optimistic revision conflict handling.
- Added versioned Shared and Component-specific Custom State Definition sources, version-checked update/deletion and explicit adoption into Draft Components as source-versioned snapshots.
- Existing Draft/Reusable/Published snapshots are not rewritten by source edits or deletion.
- Added runtime State-value resolution as temporary overrides over base Component properties.
- Added focused regression tests for defaults, definition validation, snapshot metadata and non-mutating override application.
- Scope is limited to the focused Property System and Unified State backend increment. Remaining Phase C work is not marked complete.
- Git attribution: The Grand Prophet.


## 2026-12-30 — PR #177 Property and State editor integration

- Connected Admin Property Defaults to the Building Mode editor: new Component insertion inherits configured defaults, and Admin can save or clear the selected Component's defaults from the Properties Panel.
- Added Custom State Definition management to the Interactions tab: create/edit versioned Shared or Component-specific definitions, adopt snapshots into Draft Components and delete source definitions without mutating existing snapshots.
- Integrated State-value overrides into Live/Full editor Preview; PublishedPage already resolves built-in and custom State values from the same snapshot structure.
- Verified exact-head Push CI and PR CI after the editor integration; both workflow suites passed.
- Git attribution: The Grand Prophet.

## 2026-12-30 — PR #178: Phase C Canvas & Selection and Action/Data Binding

- Continues from PR #177's merged A/B implementation.
- Adds typed Canvas width/height, translation and rotation schema properties and applies them in editor and Published rendering.
- Adds batch common-property editing, one-snapshot undo transactions, keyboard nudge, and multi-selection sibling drag/drop with hierarchy validation.
- Adds typed Data Binding output/target compatibility validation and rejects Action A001 references to missing or unpublished Pages during Draft save and Publish.
- Adds regression coverage for transform constraints and incompatible Data Binding targets.
- Full Phase C completion requires exact-head Push/PR CI and Chromium acceptance; no production deployment or data operation.
- Git attribution: The Grand Prophet.



## 2026-12-30 — PR #178 pre-merge correction pass

- Fixed keyboard shortcut filtering so Layers row buttons no longer suppress Arrow/Delete/Undo, while text inputs, textareas, selects and contenteditable controls retain native keyboard behavior.
- Suppressed editor shortcuts while the Version History modal is open to prevent background Component mutation.
- Moved Published Page transforms to the outer Component wrapper to match editor Preview and correctly transform inline/form controls around their center.
- Replaced A001 free-text slug entry with a selector populated only by Pages that have an active Published Version.
- Tightened unit validation to require a numeric value followed by one of the Property's declared units, or `auto`; added malformed suffix regressions.
- Added targeted browser and unit tests for each reported defect. Exact-head CI verification remains the acceptance gate.
- No production migration, production data operation, configuration change, merge or deployment.
- Git attribution: The Grand Prophet.


## 2026-12-30 — Building Mode PDF hotfix scope recorded

- Recorded HF-01 through HF-05 from the owner's uploaded `Lỗi.pdf`: global/local Background Image coverage; taskbar-style Building Mode destinations; separate routed Pages; full-viewport authoring editor; and direct Canvas drag/reposition.
- Captured acceptance criteria, boundaries and browser regression requirements in `docs/technical/UI Building Module/13_Hotfix_Reported_Issues.md`.
- Background uses the previously approved Hybrid rule (global default, Page/area override); Input/Select runtime expansion and Existing UI Editing remain out of scope.
- This is a documentation baseline only. No implementation, merge, production configuration change or deployment is implied.
- Git attribution: The Grand Prophet.


## 2026-12-30 — Building Mode PDF hotfix implementation

- Implemented HF-01 through HF-05 on PR #180: global/application background with local panel override; taskbar-style destination rows; distinct internal routes with browser history; full-viewport authoring; direct Canvas pointer drag and persisted X/Y offsets.
- Added Chromium regression checks for Custom Configuration and Building Mode background layers, full viewport, taskbar destinations, route/back navigation, Canvas drag persistence and returning to Custom Configuration.
- Exact-head commit `50fbd01f115edd426c69d3e1da9d77baeafcf67f`: push CI and PR CI both passed frontend, backend, database and browser jobs.
- PR #180 was merged into main at `71b0f28c9c45d9b198c1b4c3e1738599400f232f`. No production deployment or production test is claimed.
- Input/Select runtime expansion and Existing UI Editing remain out of scope.
- Git attribution: The Grand Prophet.


## 2026-12-30 — PR: Building Mode HF#A navigation visibility and editor exit

- Recorded HF#A-1 and HF#A-2 in the hotfix requirements and ongoing status documents.
- Removed the route-wide fullscreen takeover that hid the primary Navigation Bar across all Building Mode routes.
- Limited fullscreen takeover to an opened Draft Editor; the Building Mode landing page now remains in the regular application shell with Navigation Bar visible.
- Added an explicit Exit control in the Draft Editor toolbar. Exit returns to the Building Mode landing route and does not delete the Draft.
- Updated editor viewport sizing to use the full browser viewport, with responsive toolbar/body sizing.
- Git attribution: The Grand Prophet.
- CI and browser acceptance are pending; no merge, production deployment or production test is claimed.


## 2026-12-30 — HF#A-1 root-cause correction

- Owner reported that the primary Navigation Bar remained hidden after PR #181 was merged.
- Inspection of `main` identified the missed cause: the HF-01 `.building-mode-page` CSS selector still applied fixed viewport positioning and `z-index: 1200` to the landing page, covering the application Navigation Bar.
- Corrected the CSS so the landing page remains in normal workspace flow; the active Draft Editor retains its dedicated `.building-editor-fullscreen` fixed layer.
- This is a corrective implementation proposal, not a verified fix. CI and browser acceptance remain pending.
- Git attribution: The Grand Prophet.


## 2026-12-30 — HF#A regression audit and test correction

- Audited PR #181 and found the HF-01 legacy CSS selector still applied fixed viewport positioning to `.building-mode-page`; PR #181 removed the route-wide React fullscreen return but did not remove this independent CSS overlay. This explains why HF#A-1 remained broken after merge.
- PR #182 changes the landing page to normal flow and retains fixed positioning on the dedicated editor class only.
- First PR #182 CI run #3426: frontend/backend/database job passed; Chromium job failed because the existing browser test still asserted that the landing page itself must be fullscreen (the old HF-04 expectation), contradicting HF#A-1. This was a test-contract conflict, not evidence that the CSS correction passed browser acceptance.
- Expanded Chromium regression coverage to assert landing Navigation Bar visibility/hit-testing, conditional Draft fullscreen and Navigation Bar coverage, Exit restoration, and saved Draft persistence after reopening.
- Exact-head CI and owner browser confirmation remain pending. No merge or production deployment is claimed.
- Git attribution: The Grand Prophet.


### PR #182 CI run #3439 follow-up

- Frontend/backend/database checks passed; availability browser acceptance passed.
- Building Mode Chromium acceptance reached the Draft reopen check and failed because `.building-layer-tree` matched four nested elements, causing a Playwright strict-mode violation at the persistence assertion. This is a test locator defect, not evidence of a product runtime failure.
- Updated the assertion to read the first/root layer tree explicitly. Exact-head CI for the corrective commit remains pending.


Latest CI run #3446 (head `3e1c947`): frontend/backend/database checks passed. Chromium reached the end of the Building Mode acceptance flow, then timed out trying to click `Custom Configuration` after the second Draft Exit. Root cause: the test assumed the Admin navigation child remains expanded, but `building-mode` is intentionally not part of the Admin navigation group's active-page list, so the Admin group is collapsed when returning to the Building Mode landing route. The Navigation Bar itself was restored; the test omitted the required Admin expansion step. Updated the browser test to click `Admin` first, then `Custom Configuration`. This is a browser-test navigation-precondition correction, not a product navigation-button restoration. Exact-head CI must be rerun; HF#A remains unverified until it passes.

Git attribution: The Grand Prophet.

## 2026-12-30 — Building Mode Canvas Zoom implementation

- Owner requested Canvas Zoom In/Zoom Out in the Draft Editor.
- Verified that OPEN-042 in docs/technical/UI Building Module/08_Building_Workspace.md already defines the complete viewport interaction contract: 25%–200%, pointer-anchored zoom, Zoom In/Out, 100% Reset, Fit Page and keyboard shortcuts. This work implements the existing approved contract; it does not introduce a new product decision.
- Added editor-local zoom state and toolbar controls; bounded scale to 25%–200%; added Fit Page calculation, pointer-anchored Ctrl/Meta-wheel zoom and keyboard shortcuts (+, -, 0, Shift+1).
- The scaled Canvas is presented through a viewport stage. Zoom state does not enter Draft content, undo history, autosave payloads or Published Version snapshots.
- Added Chromium acceptance for Zoom In, Zoom Out, Fit Page and 100% Reset.
- Branch: feat/building-canvas-zoom. Implementation and exact-head CI are pending; no merge or deployment is claimed.
- Git attribution: The Grand Prophet.

## 2026-12-31 — PR #186 Phase 1 exact-head verification

- Implemented Canvas modifier-key selection, synchronized multi-selection, multi-selection Canvas drag, eight directional resize handles, and direct Text/Heading editing with Enter/blur commit and Escape cancellation. Data-bound text remains read-only.
- Extended Chromium Building Mode acceptance to verify inline edit commit/cancel, typed resize persistence and multi-selection Canvas drag.
- Exact-head Push CI #52861098054: **PASS** — frontend/backend/database checks and Chromium Building Mode acceptance.
- Exact-head PR CI #52861103913: **PASS** — frontend/backend/database checks and Chromium Building Mode acceptance.
- PR #186 is open and ready for owner review; not merged. No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 1 merge and Phase 2 start

- Owner explicitly authorized merging Phase 1 PR #186.
- PR #186 squash-merged successfully into main at c67c978890432d9de177a49ac949a2f8a6a28072.
- Exact merged-head Push CI #52861493302 and PR CI #52861495947 passed; Chromium Building Mode acceptance and frontend/backend/database checks passed.
- Created Phase 2 branch feat/building-phase-2-advanced-component-editing from the merged main head.
- Added the Phase 2 scope and acceptance gates to the Building Module roadmap before implementation.
- No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 2 Draft PR #187

- Created Draft PR #187, feat(building): implement Phase 2 Advanced Component Editing, from merged main commit c67c978890432d9de177a49ac949a2f8a6a28072.
- Implemented schema-driven Layout/Appearance property controls, Container group/ungroup, recursive multi-selection duplicate and local-Draft copy/paste, multi-selection delete with fallback selection, and hidden Component handling in both Draft Preview and PublishedPage.
- Added unit tests for tree hierarchy operations and PublishedPage visibility/layout tests; extended Chromium acceptance for property editing, group/ungroup, duplicate, copy/paste, delete, visibility and Draft persistence.
- The initial browser acceptance exposed missing group metadata in its API fixture; updated the fixture to mirror the V1 property schema. The latest CI run is pending.
- PR #187 remains Draft and unmerged. No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 2 merge and Phase 3 start

- Verified PR #187 was merged into `main` at `b6796865197d487ea891f3fe97c120cf9af343a1`.
- Verified exact-head Push CI #52884341928 and PR CI #52884346446 both passed on `8a1dfa0db77c8ed7927f26d773cd634c29ebeb41`, including Chromium Building Mode acceptance.
- Inspected the new `main`, current Building Module roadmap, Owner Decisions, The Ongoing, Draft/Preview and Responsive Layout specifications, and the merged Phase 2 implementation.
- Created branch `feat/building-phase-3-editing-reliability-responsive` from the verified Phase 2 merge commit.
- Recorded the owner-approved Phase 3 scope before implementation: reliable atomic Undo/Redo and keyboard shortcuts; Desktop/Tablet/Mobile responsive and overflow/viewport-change acceptance; and safe Draft persistence/error/conflict handling without stale overwrite or local data loss.
- Preserved the existing 800 ms autosave and recovery contract; no new autosave policy, breakpoint policy, schema, migration or persistence contract is introduced.
- Phase 3 excludes Existing Page Edit Mode, new Component types, arbitrary code execution, Published content mutation, production data operations and deployment.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 3 implementation and exact-head CI

- Created Draft PR #188, `feat(building): Phase 3 Editing Reliability & Responsive`, from the verified Phase 2 merge commit.
- Implemented content-plus-selection history snapshots, safe selection normalization on Undo/Redo, Ctrl/Cmd+Y, and shared Ctrl/Cmd+Shift+Z redo behavior.
- Implemented responsive editor panel modes: both side panels on wide layouts, one docked panel at a time on compact layouts, and mutually exclusive overlays on narrow layouts.
- Added Chromium acceptance for Desktop/Tablet/Mobile editor widths, panel visibility, viewport isolation and page-level horizontal overflow.
- Hardened Draft save sequencing: serialize in-flight saves, submit immutable snapshots with expected revisions, retain newer local edits made during a save, preserve the last server-confirmed Draft on failure, and expose explicit Save Failed/Conflict states.
- Added Chromium acceptance for concurrent local edits during a delayed save, three transient save failures plus explicit retry, and stale-revision conflict protection with explicit server reload choice.
- The first exact-head browser run exposed an incorrect test expectation for redo after deletion; corrected the test to use Undo for reversal. The next run exposed that the acceptance script had left the Properties panel on Interactions; the script now selects Content before checking save recovery. These were test-harness corrections, not product behavior changes.
- Exact-head Push CI #52895869334: **PASS** — frontend/backend/database checks and Chromium acceptance.
- Exact-head PR CI #52895872898: **PASS** — frontend/backend/database checks and Chromium acceptance.
- Final exact-head commit: `3c5924116b246676f58aef2fb2bbc808758e43e2`.
- PR #188 remains Draft and unmerged pending owner authorization. No production deployment or production test was performed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 3 merged; Phase 4 Draft Editor Acceptance planned

- Verified PR #188 merged into `main` at `bf27dc69da85bd7204156192042f15c8042ec82c`.
- Verified Phase 3 exact-head Push CI #52896192968 and PR CI #52896197755 passed on `b4951f92511943dadedde6945290a019b98cab28`, including Chromium Building Mode acceptance.
- Reviewed the current Phase D Draft/Preview contracts, Building Module roadmap, The Ongoing, Owner Decisions, and current `main` state.
- Drafted a proposed Phase 4 acceptance/integration plan over the existing Draft Editor contracts: Admin authorization/ownership, Draft lifecycle and persistence, existing editing/hierarchy operations, Undo/Redo, responsive viewports, offline/save failure/conflict/recovery, Live/Full Preview isolation, and validation navigation.
- The proposal introduces no new product behavior and preserves the existing Component inventory, schema, migration and persistence contract. Existing Page Edit Mode, production data operations and deployment remain excluded.
- Phase 4 acceptance scope is pending owner review. Documentation-first plan only; implementation and exact-head CI are not yet claimed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 4 Draft Editor Acceptance approved; implementation started

- Owner approved the Phase 4 acceptance scope and explicitly instructed that the documentation PR be merged before creating the implementation PR.
- PR #189 merged into `main` at `7f1274153effabb38ae9c390377ddca2845914bd` after its Push CI #52897967556 and PR CI #52897978944 passed.
- Created implementation branch `feat/building-phase-4-draft-editor-acceptance` from the merged documentation commit.
- Implementation is in progress. No test, CI, merge or deployment result is claimed in this entry.
- Preserve the Phase 4 boundaries: existing V1 Components and persistence contract only; no Existing Page Edit Mode, schema/migrations, production data operations or deployment.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Building Module Phase 4 Draft Editor Acceptance (PR #189 merged; PR #190 in progress)

- Owner-approved Phase 4 acceptance scope was documented first in PR #189 and merged at `7f1274153effabb38ae9c390377ddca2845914bd`.
- The acceptance matrix covers ADMIN authorization/ownership; Draft lifecycle and full structure/metadata round-trip; existing editor operations and hierarchy; Undo/Redo; Desktop/Tablet/Mobile responsive behavior; save/offline/failure/conflict/recovery; Live/Full Preview isolation; structured validation; and regression/security acceptance.
- Implementation PR #190: https://github.com/struczentv-hash/lexigraph-beta/pull/190. Branch: `feat/building-phase-4-draft-editor-acceptance`.
- At the last verified checkpoint, PR #190 was open and Draft at head `65234f7a3f990b0dbd0eca96dffd0da594a5abd4`.
- Implemented in the current increment: controller guard/role metadata tests for ADMIN allowed, USER forbidden and unauthenticated denied; browser acceptance for Live Preview reflecting unsaved editor changes and Full Preview showing the latest server-confirmed saved Draft.
- The browser test verifies Data Binding persistence first, then removes the binding before checking fallback text because registered Data Binding intentionally overrides editable fallback text.
- Exact-head Push CI #3577 and PR CI #3578 both passed on the same head, including Chromium Building Mode acceptance and frontend/backend/database checks.
- Earlier browser-test failures were corrected: the Content tab is selected before editing Text/Label, and the Full Preview assertion respects registered Data Binding precedence. The passing exact-head runs above supersede those earlier failed attempts.
- **Phase 4 remains incomplete.** The full eight-group acceptance matrix has not yet been demonstrated. Continue on PR #190; do not open a parallel implementation PR.
- No merge of PR #190, production data operation, production configuration change or deployment is claimed or authorized.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Ongoing document consolidation

- Reduced `docs/The_Ongoing.md` to a concise current-state tracker with a hard limit of 100 lines.
- Historical implementation details and completed milestones are retained in `docs/Development_History.md`; owner decisions remain in `docs/Owner_Decisions.md`.
- The Ongoing now distinguishes merged/verified baseline from the incomplete Phase 4 work on PR #190.

## 2026-12-31 — Owner decision: Roadmap 08 deferred; Roadmap 10 current focus

- Recorded the owner's decision to preserve every already implemented/completed portion of Roadmap 08 without changing its historical status or evidence.
- All not-yet-implemented Roadmap 08 scope is indefinitely deferred, with very low likelihood of resumption. For partially implemented phases, only the unimplemented remainder is deferred; partial work is not relabeled complete.
- Roadmap 10 (Building Module Enhancement Roadmap — CLA) is the current focus and remains distinct from Roadmap 08's lettered A–G phases.
- The next CLA activity is an evidence-based Phase 4 acceptance audit. Phase 5–7 remain not started and gated pending Phase 4 acceptance evidence and explicit owner authorization.
- This is a documentation-only record. No implementation, merge, deployment or production operation is authorized by this entry.
- Git attribution: The Grand Prophet.



## 2026-12-31 — Phase 4 acceptance follow-up PR #194

- Opened PR #194 from `fix/building-phase-4-acceptance-evidence` against the supplied `main` snapshot `bbc89109cf5758f5d70481da49c904f706bf7717`.
- Added a consolidated client-side validation summary. Each listed issue identifies its Component and Property; selecting it opens the relevant Properties tab and focuses the corresponding control. Critical validation issues disable Publish.
- Added client validation for Page Link destinations and Action A001 targets that do not resolve to already-published Pages, with separate focusable controls for each destination.
- Added PostgreSQL-backed HTTP acceptance for ADMIN/USER authorization, Draft create/save/reopen, stale revision conflict and Published Version immutability.
- Corrected the Chromium persistence test: the PUT mock no longer inserts State/responsive values; those are seeded into the server Draft before the editor reloads. The test clones the pre-reload content, calls a real `page.reload()`, reopens the Draft, edits one property, and compares the complete subsequent PUT body against the snapshot with only that property changed.
- Extended Chromium acceptance for Layers drag/drop persistence, offline → online recovery, exact validation-control navigation and Publish blocking.
- Removed the foreign-owner acceptance criterion from Roadmap 08 and Roadmap 10. ADMIN/USER authorization remains required.
- Updated the Phase 4 criterion-to-test matrix in Roadmap 10. Exact-head Push and PR CI run numbers are recorded in the PR #194 description because recording run IDs inside the tested commit would itself change the HEAD.
- Earlier CI attempts exposed two test-harness navigation issues; both were corrected. Their run IDs are not final evidence.
- **Phase 4 remains unmarked complete** until the real-reload/full-PUT comparison and seeded State/responsive round-trip pass on the same final PR HEAD and both exact-head CI workflows pass. PR #194 is not merged; no production operation, deployment or production test is claimed.
- Git attribution: The Grand Prophet.


## 2026-12-31 — Phase 4 (CLA) acceptance completed; final documentation CI pending

- Restored the required-field browser regression for a Draft Icon missing props.name; the test verifies the consolidated validation item, exact Icon.name control focus and correction.
- Retained the separate Page Link and Action A001 invalid-destination tests, exact target-control navigation and Publish blocking.
- Preserved the real page.reload() Draft-tree equality test and the server-seeded State/responsive metadata round-trip.
- Push CI #3682 and PR CI #3683 both passed on the same pre-documentation test commit; both workflow jobs passed, including Chromium Building Mode acceptance.
- Updated Roadmap 10 and The Ongoing to record the passed Phase 4 acceptance gate. PR #194 remains open while final documentation-head CI is checked; merge is not yet claimed.
- No production deployment or production test is claimed.
- Git attribution: The Grand Prophet.
