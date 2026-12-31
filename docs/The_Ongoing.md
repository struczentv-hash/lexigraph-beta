# The Ongoing

**Updated at:** 31 December 2026  
**Documented by:** The Grand Prophet

## Current product stage

**Lexigraph 2.1 — UI Building Module: Page-building foundation.**

2.1 focuses on the controlled mechanism for Admin-authored Pages: Component Library, reusable Definitions/Variations, Draft and Preview, approved Data Binding/Actions, Publishing, Version History/Rollback, Navigation integration and acceptance.

**Existing UI editing is excluded from 2.1.** The Phase B Edit mode placeholder is not a functional editing system. Editing existing hard-coded Lexigraph/System Pages will be scoped as a future child version only when the owner requests it. Do not begin its survey, migration design or implementation under 2.1.

**Future Edit Mode intent clarified (documentation only):** an Admin-only Edit Page button on an eligible existing Page opens that same Page's existing Draft in the shared Building Module editor. Its original structured assets remain editable (reposition, resize, restyle, add/remove Components and adjust layout). The control is hidden from visitors; it is not a hidden content Component. Save changes the Draft, while the existing Publish process controls visitor-facing activation. This remains future child-version direction: no arbitrary hard-coded/System UI conversion or implementation is authorized.

## Verified implementation baseline

- PR #183 merged at `73ccf2347afd1c0bf2a93482b2912dba6ab53c5e`; it implements the existing OPEN-042 Draft Canvas zoom controls. Exact-head Push/PR CI passed; no production deployment or production test is claimed.

- Phase B Editor Shell merged in PR #171; exact-head CI passed.
- Initial Component/Draft/Publishing implementation slice merged in PR #172; full C–E acceptance remains incomplete.
- Phase F Version History/Rollback and Phase G Navigation Trigger implementation merged in PR #173; full integration acceptance remains incomplete.
- PR #174 is merged at `b1caf33b05076706240d940a2dc212e2ffe7ae78`; exact-head push/PR CI passed. Its separate production-rollout workflow failed, and no production deployment occurred.
- No production deployment or production acceptance is claimed by these merge/CI records.

## Phase C — Component System

Owner-approved contracts:
- 19 V1 component types; nested component tree and editing operations.
- Reusable Definitions are saved parent templates. Instances are independent snapshots; parent edits affect future Instances only.
- Custom Variations are linked to a parent, independently editable, and available as sources for future Instances.
- Deleting a parent permanently deletes its Variations but preserves existing Instance snapshots.
- No Sync to Children and no Archive/Restore.
- Unified State System: built-in and Admin-defined custom States.
- Typed, system-managed Action Registry; Admin does not author JavaScript.

Property and State contracts are design-resolved: OPEN-037 and OPEN-039. Sidebar and editor interaction contracts are also resolved: OPEN-041 by Owner Option A; OPEN-040 and OPEN-042–044 by documented engineering defaults. Implementation and acceptance remain outstanding. Exact data/action allowlists remain engineering work within the approved security boundaries.

## Property, State and editor interaction decision baseline

- OPEN-037: all ten Property Schema decisions are recorded in Owner Decisions and technical document 06.
- OPEN-039: one active State per Component; five built-in States; Hybrid shared/Component-specific Custom State Definitions; Page-scoped runtime State; configured State data stored in Draft/Published snapshots while active runtime State remains transient; active sessions use their loaded Published Version until reload.
- OPEN-041: Layers and Components preserve independent tab-local state, with one shared selected Page Component for Canvas/Properties.
- OPEN-040 and OPEN-042–044: responsive editor layout, Canvas navigation, nested multi-select, and selection lifecycle contracts are in technical document 08.

These are design contracts, not evidence of full implementation. No existing Page or production behavior is changed by this documentation update.

## Phase D — Draft & Preview

Owner-approved contracts:
- Offline editing with local recovery and revision-checked synchronization.
- Conflict preserves both server Draft and local work; no silent overwrite/discard.
- 800 ms autosave debounce, explicit save states, bounded retry/backoff.
- Live Preview uses current editor state including unsaved changes.
- Full Preview uses latest server-confirmed Draft.
- Preview must not mutate Production data.
- Validation is inline and consolidated, with navigation to the affected Component.

## Phase E — Global Publishing

- ADMIN-only server authorization and complete validation.
- Immutable Published Version snapshots and atomic global activation.
- Failed Publish leaves the active version unchanged.
- Component-specific, asset integrity, concurrency and full runtime acceptance remain part of the outstanding work.

## Phase F — Version History & Rollback

- Initial history/detail APIs and Admin UI exist.
- Rollback uses a guarded transaction and preserves historical snapshots and current Draft.
- Building-specific browser/API acceptance and deeper failure/concurrency tests remain.

## Phase G — Integration & Acceptance

- Navigation Triggers target only already-published Pages and open them in the Lexigraph app shell.
- Page Link remains separate from Navigation Trigger.
- Remaining work includes navigation refresh/placement integration, access-policy decisions for authored Pages, security checks and the complete C→G end-to-end acceptance path.
- Do not expand this phase into editing existing hard-coded UI.

## Delivery gates

- One PR at a time; documentation before implementation.
- Exact-head CI must pass.
- No merge, production migration/data operation, configuration change or deployment without separate explicit owner approval.
- Preserve existing user data and backend authorization.
- No paid/card-required services or paid fallback; Gemini remains disabled unless separately approved.

## Sources of truth

- [UI Building Module Roadmap](roadmap/08_ui-building-module.md)
- [UI Building Module Technical README](technical/UI%20Building%20Module/README.md)
- [Owner Decisions](Owner_Decisions.md)
- [Unresolved questions](The_Opened.md)


## Phase C–D implementation update — PR preparation (30 December 2026)

The current implementation branch `feat/building-phase-cd-completion` is based on main commit `c3a3f88a565879533f2c8f2069f1dc64bb93d5c2`.

Implemented in this branch:
- Reusable Definitions now support parent-linked Custom Variations. Variation creation and rename automatically select the next numeric suffix when a sibling name is already used.
- Parent Definition deletion cascades to linked Variations at the database level. Existing Page/Draft/Published component snapshots remain independent JSON content and are not rewritten by Definition deletion or editing.
- Removed the reusable Definition Archive/Restore lifecycle from the Prisma model and Admin API.
- Draft writes use revision-checked serializable transactions.
- Offline/local recovery no longer deletes a backup merely because its revision differs from the server. The editor exposes explicit reload-server or recover-as-separate-Page-copy actions, and autosave uses bounded retry/backoff with Offline/Conflict states.

This is a partial C–D implementation increment, not phase completion. Remaining C work includes the complete Unified Property Schema/runtime validation and responsive property cascade, Unified State runtime, full editor hierarchy/drag-drop/resize/multi-select/undo transaction acceptance, and typed Action/Data Binding implementation. Remaining D work includes structured component/property validation feedback, broader failure/concurrency browser acceptance and verification of every recovery path. Exact-head CI and phase acceptance must pass before C or D can be marked complete.## 11. Phase C–D implementation increment — branch `feat/building-phase-cd-completion`

The branch includes the initial reusable-definition and Draft recovery increment plus additional C implementation foundations:

- Parent-linked Custom Variations, numeric duplicate-name suffixing, Definition edit/delete and parent-to-Variation cascade deletion. Existing embedded snapshots remain independent.
- Serializable revision-checked Draft writes. Prisma serialization conflicts are surfaced as explicit revision conflicts; initial Draft creation distinguishes unique conflicts from unrelated database failures.
- Local recovery preservation, explicit reload-server/recover-as-copy choices, offline state and bounded autosave retries.
- Typed Property Schema Registry for the V1 Component inventory, with shared/component-specific property definitions and server validation for supported types, colors, units and numeric constraints.
- Responsive Property cascade helper for Desktop → Tablet → Mobile and typed structured Property-condition evaluation.
- Deterministic Unified State resolver implementing the approved built-in precedence and ambiguous-custom-State diagnostics; State configuration is validated in Page content.
- Layers multi-select, batch deletion and safe drag/drop nesting/reordering foundations.
- Initial typed Action Registry (A001: navigation to a published Page) and approved Page-context Data Bindings (D001: title, D002: slug), with backend content validation and published renderer support.

**Status: still partial, not Phase C or D completion.** The current registry is deliberately narrow: component-specific schema coverage, configurable defaults, reference ownership validation, dependency/conditional-property editing, complete shared State Definition version lifecycle, full hierarchy operations (including resize, robust multi-select structural transactions and keyboard/layout behavior), expanded approved Data Binding/Action inventory, and complete structured validation UI remain to be implemented and accepted. Draft concurrency, offline recovery, Preview isolation and end-to-end browser acceptance also remain to be verified.

Every commit requires exact-head Push CI and PR CI. Production rollout workflow failures are not treated as deployment; no production deployment is authorized or claimed.


## Phase C completion work — PR #177 (in progress)

PR #176 is merged at `f7f2b5285df760e1ce7845a89ba1a1d3e2b257a2`. Its implementation increment provides initial reusable variations, a first backend Property Schema/Responsive resolver, a first State resolver, and narrow A001/D001/D002 registries. These are foundations, not full Phase C acceptance.

PR #177 is scoped to complete Phase C against the existing owner-approved contracts. Remaining acceptance includes complete per-component property contracts and schema lifecycle; typed reference ownership; defaults, declared dependencies and conflict handling; responsive overrides in editor/rendering; shared and component-specific State Definition snapshots and runtime application; full hierarchy manipulation, multi-select, drag/drop, resize, keyboard operations and atomic undo/redo; and usable typed Action/Data Binding composition with server authorization. Existing Pages, Draft snapshots and Published Versions must remain compatible and immutable. No existing hard-coded UI editing, new component types, arbitrary JavaScript/SQL/HTTP, production data operation or deployment is in scope.

Status: **implementation in progress; Phase C is not complete until all acceptance tests pass.**


## Phase C focused implementation — Property System and Unified State (PR #177)

- Persisted Admin Property Defaults by Component type with typed partial validation and optimistic revision checks; effective values compose system, Admin and Reusable values in the approved order.
- Persisted Shared and Component-specific Custom State Definition sources with stable IDs and version checks; explicit adoption copies immutable versioned snapshots into Draft content using revision-checked saves.
- Source edits/deletion do not mutate existing snapshots. Target Component compatibility is validated on adoption.
- Added pure runtime application of resolved State overrides without mutating base properties and focused regression tests.

The Admin editor now exposes the defaults and State Definition workflows: new Components inherit Admin defaults, selected Properties can be saved/cleared as defaults, and State Definitions can be created, edited, adopted and deleted. Live/Full Preview applies State overrides, and published rendering uses the same contract. This completes the focused A/B implementation increment. Full Phase C remains open for reference ownership, remaining Canvas/hierarchy, Action/Data Binding and end-to-end acceptance requirements. No production migration rollout or deployment is included.

## Phase C — PR #178 current implementation

PR #177 is merged at `913bc60933c5782123ac37ef46732d6c04b731d2` and completed the focused A/B Property and State implementation. PR #178 targets the remaining C — Canvas & Selection and D — Action Registry & Data Binding acceptance.

Current PR #178 implementation includes typed width/height/translation/rotation properties, editor and Published renderer support, schema-aware batch Property updates through one undo snapshot, keyboard nudge, multi-selection sibling drag/drop, typed Data Binding output compatibility, and server validation that A001 targets an already-published Page. Exact-head Push/PR CI and expanded browser acceptance remain required before completion. No production deployment or data operation is included.



## PR #178 pre-merge correction pass — five owner-reported defects

- Keyboard shortcuts now remain available when a Layers row button owns focus, while native text/select controls retain their own key behavior; Version History modal suppresses editor shortcuts.
- Published component transforms are applied to the same outer wrapper layer as editor Preview, including inline and form controls.
- A001 target selection uses only already-published Pages instead of a free-text slug.
- Property unit validation requires a numeric value followed by a declared unit, or `auto`; suffix-only strings are rejected.
- Added focused regressions for Layer Arrow/Delete/Undo, dialog shortcut isolation, Published wrapper transforms, A001 published-target selection, and malformed units. Exact-head CI is required before considering this correction pass verified.
- PR remains open and unmerged; no production operation or deployment.
- Git attribution: The Grand Prophet.


## Building Mode hotfix — PDF-reported HF items (2026-12-30)

The owner directed that the five issues documented in the uploaded `Lỗi.pdf` be fixed before continuing the 2.1 workstream. This hotfix is limited to the Admin Building Mode authoring experience and must not expand the deferred Existing UI Editing scope.

| ID | Reported issue | Required acceptance |
|---|---|---|
| HF-01 | Global Background Image does not cover the Custom Configuration / Building Mode areas; Appearance background/color surfaces remain visible as dark regions. | Global Background Image is the default across the Admin Custom Configuration and Building Mode surfaces. A Page/area override wins locally; without an override the global image is used. Background sizing/positioning covers the intended viewport without uncovered dark gaps, and Appearance color/mode must not paint over the image. |
| HF-02 | Create new draft, Draft and Edit mode are presented as small cards/tabs rather than taskbar-like rows. | Present the three destinations as clear horizontal taskbar rows, matching the supplied PDF reference, with visible labels and active/hover/focus states. Preserve their distinct destinations and existing scope boundaries. |
| HF-03 | Selecting a Building Mode destination replaces content in-place instead of opening a separate Page. | Each destination opens its own routed Page within the existing Lexigraph application. Browser back/forward and direct route refresh work; the Building Mode landing page is not retained behind an in-place content swap. Edit mode remains a placeholder and must not implement Existing UI Editing. |
| HF-04 | The authoring editor occupies only a constrained portion of the application and leaves the main Navigation Bar visible. | The editor route uses the full browser viewport, including the area otherwise occupied by the application Navigation Bar. No inherited max-width/container/padding constrains the editor. Internal editor toolbar and responsive panels remain usable. |
| HF-05 | Components cannot be dragged/repositioned directly on the Draft Canvas. | Pointer drag on a Component moves it directly on Canvas and updates its persisted Draft position. Dragging empty Canvas remains available for Canvas navigation where supported; interactive controls inside Components must not initiate a move. Pointer cancellation, bounds/coordinates, selection and autosave must be handled safely. |

### Scope and non-goals

- Background behavior follows the approved Hybrid decision: Global Background by default, with Page/area-level overrides taking precedence. Do not introduce a second competing background system.
- HF-02 and HF-03 apply to the existing three Building Mode destinations. They do not authorize functional Existing UI Editing.
- HF-04 is a full-viewport authoring shell, not a new domain, microsite, or separate application.
- HF-05 changes only Draft Component layout metadata; it must not mutate canonical vocabulary data or Published Versions. Use the existing Draft persistence/revision safeguards.
- Input and Select runtime functionality is not part of this hotfix; keep their current scope unchanged.
- No production data operation, production configuration change, migration, merge or deployment is authorized by this hotfix instruction.

### Regression gate

Add browser-level coverage for global/local background precedence and coverage; taskbar presentation; distinct routed destinations and browser navigation; full-viewport editor geometry with app navigation hidden; and pointer drag repositioning with saved Draft coordinates. Retain existing API, frontend, database, accessibility/keyboard and Chromium acceptance checks. A fix is not complete merely because unit CI passes.

**Status at documentation time:** Reported issues are recorded as required fixes, not yet marked implemented or verified.


## Building Mode PDF hotfix — implementation status (2026-12-30)

- PR #180: https://github.com/struczentv-hash/lexigraph-beta/pull/180
- HF-01–HF-05 implementation and Chromium regression coverage are present on the PR branch.
- Exact-head commit at verification: `50fbd01f115edd426c69d3e1da9d77baeafcf67f`.
- Push CI run #3395 and PR CI run #3396 passed all required frontend, backend, database and Chromium jobs.
- PR #180 was merged into main at `71b0f28c9c45d9b198c1b4c3e1738599400f232f`. Production deployment and production verification are not claimed. The production-rollout workflow failed before creating any jobs.
- Phase D and later 2.1 work remain paused until this hotfix is reviewed and accepted.
- Git attribution: The Grand Prophet.


## Building Mode follow-up — HF#A (2026-12-30)

| ID | Reported issue | Required behavior | Implementation status |
|---|---|---|---|
| HF#A-1 | Navigation Bar is hidden on the Building Mode landing page. | Keep the application Navigation Bar visible on `/admin/custom-configuration/building-mode`; hide it only while an existing/new Draft is open in the Draft Editor. | Implemented and merged in PR #182; exact-head PR CI #3451 passed. Production deployment/acceptance is not claimed. |
| HF#A-2 | Draft Editor does not occupy the full viewport and has no dedicated Exit control. | An opened Draft Editor occupies the full viewport (100vw × 100dvh), independent of the application shell, and exposes an Exit control returning to the Building Mode landing page without losing the Draft. | Implemented and merged in PR #182; exact-head PR CI #3451 passed. Production deployment/acceptance is not claimed. |

The accidental note “Thêm nội dung văn bản” from the source document is excluded. The Building Mode landing page remains within the normal application shell; only the active Draft Editor receives the fullscreen overlay. Exit returns to the landing route without deleting the Draft. PR #182 is merged; no production rollout is included.


## 2026-12-30 — HF#A-1 corrective follow-up

- Owner confirmed that the primary Navigation Bar remains hidden on the Building Mode landing page after PR #181 was merged.
- Root cause found in the HF-01 CSS: `.building-mode-page` still receives unconditional fixed positioning and `z-index: 1200`, so it overlays the normal `.admin-shell` sidebar despite the removal of the route-wide fullscreen return in `App.tsx`.
- Proposed correction: keep `.building-mode-page` in normal workspace flow; reserve fixed fullscreen positioning for `.building-editor-fullscreen` while an actual Draft Editor is open.
- Implementation is in branch `fix/building-mode-landing-navigation-layer`; CI and browser acceptance are not yet verified.
- Git attribution: The Grand Prophet.


### HF#A regression correction — PR #182

The first PR #182 CI run exposed a stale Chromium assertion: the shared HF-04 test still required the Building Mode landing page itself to occupy the full viewport. That assertion conflicts with HF#A-1. The test now separates the states and checks: (1) landing page is in normal layout and the Navigation Bar is visible and hit-testable; (2) opening a Draft applies the dedicated fullscreen class and covers the Navigation Bar; (3) Exit restores the Navigation Bar; and (4) reopening the Draft preserves saved content. Exact-head CI must pass before HF#A can be called verified.


Latest CI follow-up: PR #182 run #3439 passed all frontend/backend/database checks and availability browser checks, but the Building Mode Chromium test failed at the Draft-reopen persistence assertion because `.building-layer-tree` matched four nested elements (Playwright strict-mode violation). The assertion now targets the first/root layer tree explicitly. A new exact-head CI run is pending; do not mark HF#A complete until it passes.


Latest CI run #3446 (head `3e1c947`): frontend/backend/database checks passed. Chromium reached the end of the Building Mode acceptance flow, then timed out trying to click `Custom Configuration` after the second Draft Exit. Root cause: the test assumed the Admin navigation child remains expanded, but `building-mode` is intentionally not part of the Admin navigation group's active-page list, so the Admin group is collapsed when returning to the Building Mode landing route. The Navigation Bar itself was restored; the test omitted the required Admin expansion step. Updated the browser test to click `Admin` first, then `Custom Configuration`. This is a browser-test navigation-precondition correction, not a product navigation-button restoration. Exact-head CI must be rerun; HF#A remains unverified until it passes.

## 2026-12-30 — Building Mode Canvas Zoom follow-up

- Owner requested Zoom In/Zoom Out for the Canvas while authoring a Draft.
- The approved OPEN-042 contract already defines Canvas zoom at 25%–200%, pointer-anchored desktop/trackpad zoom, Zoom In/Out, 100% Reset, Fit Page, and the + / - / 0 / Shift+1 shortcuts. No new product decision is required.
- Main inspection found that BuildingModeWorkspaceV2 had no Canvas zoom state, controls, wheel/pinch handling or keyboard zoom shortcuts despite the documented contract.
- Implementation is being delivered in PR for feat/building-canvas-zoom: editor-only zoom state, bounded scale, pointer-anchored Ctrl/Meta-wheel zoom, toolbar controls and keyboard shortcuts. Zoom is not written to Draft content.
- Browser acceptance covers Zoom In, Zoom Out, Fit Page and 100% Reset. Exact-head CI is required before calling this implemented/verified. No merge or production deployment is authorized by this update.
- PR #182 merged at e1218b51178e27e9f83f44b85937dbeebfd165d8; exact-head PR CI run #3451 passed. No production deployment or production test is claimed.
- Git attribution: The Grand Prophet.

## Building Module — Phase 1 and Phase 2 completion; Phase 3 active

- Phase 1 Draft Component Editing Foundation merged in PR #186 at `c67c978890432d9de177a49ac949a2f8a6a28072`; exact-head Push CI #52861493302 and PR CI #52861495947 passed.
- Phase 2 Advanced Component Editing merged in PR #187 at `b6796865197d487ea891f3fe97c120cf9af343a1`. Exact-head Push CI #52884341928 and PR CI #52884346446 both passed on implementation head `8a1dfa0db77c8ed7927f26d773cd634c29ebeb41`, including Chromium Building Mode acceptance.
- Phase 3 — Editing Reliability & Responsive was implemented in PR #188 and merged into `main` at `bf27dc69da85bd7204156192042f15c8042ec82c`.
- Exact-head Push CI #52896192968 and PR CI #52896197755 both **PASS** on `b4951f92511943dadedde6945290a019b98cab28`, including Chromium Building Mode acceptance.
- Implementation includes atomic Undo/Redo selection snapshots and Ctrl/Cmd+Y; responsive compact/narrow editor panels; Desktop/Tablet/Mobile viewport isolation; serialized Draft saves; in-flight edit protection; Save Failed recovery; and stale-revision conflict protection.
- Preserved the approved 800 ms autosave baseline and existing Draft recovery contract; no new autosave policy. Reused merged Canvas zoom behavior from PR #183.
- Phase 3 did not add Component types, change persistence schema/contract, mutate Published content, introduce arbitrary code execution, or implement Existing Page Edit Mode.
- PR #188 is merged. No production data operation, production deployment or production test was performed.
- Git attribution: The Grand Prophet.

## Building Module — Phase 4 Draft Editor Acceptance

**Status:** Owner requested Phase 4 after the Phase 3 merge. A proposed acceptance plan is documented in the roadmap and Draft/Preview technical specification; its scope awaits owner review and implementation has not started.

**Proposed execution boundary:** acceptance and integration verification of the existing Draft Editor against already-approved contracts. Do not introduce new user-facing behavior, product policy, Component types, schema/migrations or persistence semantics under this phase. Cover ADMIN authorization and ownership, Draft create/open/edit/save/reload, existing component and hierarchy operations, Undo/Redo, responsive Desktop/Tablet/Mobile behavior, save/offline/failure/conflict/recovery states, Live/Full Preview separation, Preview mutation isolation and structured validation navigation. Use isolated test data only.

**Exit gate:** API/database-backed integration tests and Chromium end-to-end acceptance pass, existing regression suites pass, and Push CI + PR CI both pass on the exact same final PR head. No production data operation or deployment.
