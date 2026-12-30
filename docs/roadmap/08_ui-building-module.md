# UI Building Module Roadmap

Status: ACTIVE
**Date:** 29 December 2026  
**Documented by:** The Grand Prophet

## 1. Product goal

Deliver an ADMIN-only foundation inside Lexigraph for creating, editing, previewing, publishing and managing official Admin-authored Pages using a controlled Component Library and approved application capabilities. Existing hard-coded UI editing is deferred to a future child version.

Building Mode entry: **Admin → Custom Configuration → Building Mode**.

## 2. Approved product baseline

- In Lexigraph 2.1, Admin may create and manage new official Pages. Editing existing hard-coded Lexigraph/System Pages is explicitly excluded and reserved for a future child version.
- Navigation entries are independent Admin-managed Triggers. A Trigger can target only an already-published Page and has an explicit persisted Main Navigation position. Page Link components remain separate. Unlisted direct-access policy remains open.
- The 2.1 Page-building foundation must not mutate existing hard-coded System Pages.
- Component Library V1 includes the 19 components specified in `docs/technical/UI Building Module/04_Component_Library_V1.md`.
- Components support unlimited nesting. Reusable Components are centrally shared across Lexigraph and prevent circular dependencies.
- Reusable Definitions are saved parent templates. Instances are independent snapshots; linked Custom Variations are deleted with the parent, while existing Instances survive parent deletion.
- Instance customization never writes back to the parent. Parent edits affect future Instances only. Sync to Children is not part of the model.
- Properties Panel uses a hybrid shared/component-specific model. Appearance and Behavior are separate.
- Responsive behavior is automatic by default, with selected breakpoint overrides. One Page design serves Desktop, Tablet and Mobile.
- Building Workspace uses Layers/Components tabs, central Canvas and Properties Panel.
- V1 editing baseline includes Undo/Redo, Copy/Paste, Duplicate, Delete, Drag & Drop, Move, Resize, Reorder, Multi-select and group operations.
- Draft autosaves and can be recovered. Live Preview reflects editing; Full Preview uses the latest saved Draft.
- Data Binding uses Lexigraph system-approved data and registered/approved external sources. Actions use a typed Action Registry; no arbitrary JavaScript or unrestricted API access.
- Publish immediately applies globally; every successful Publish creates an immutable Published Version. Publish failure preserves the active version. Rollback is supported.

## 3. Phases and exit criteria

### Phase A — Architecture & Documentation

**Scope**
- Inspect current repository architecture, Pages, navigation, authentication/authorization, rendering, media and existing APIs.
- Document Page Management, Component System, V1 inventory, Reusable Components, Properties/States, Responsive Layout, Building Workspace, Draft/Preview, Data Binding/Actions, Publishing/Rollback, Security/Validation.
- Record unresolved decisions without inventing answers.
- Reconcile project tracking documents.

**Exit criteria**
- Documentation has one clear owner per topic and no contradictory product rules.
- All owner-approved decisions are represented accurately.
- Open questions are explicit and assigned to later design/implementation gates.
- Docs-only PR is available for owner review.
- No source code, schema, migration, production configuration or deployment change.

### Phase B — Building Workspace

**Status:** Owner-authorized on 30 December 2026. Documentation first; implementation follows in a separate PR.

**B0 — Documentation and scope alignment**
- Reconcile the Phase A documentation baseline with the latest merged `main`.
- Record the owner-approved three-item Building Mode subnavigation.
- Make Phase B boundaries explicit against Phases C and D and the unresolved Edit mode security/access questions.

**B1 — Building Mode navigation and Editor Shell**
- Integrate Building Mode under Admin → Custom Configuration.
- Add three subnavigation destinations:
  - **Create new draft** — authoring workspace.
  - **Draft** — draft management area.
  - **Edit mode** — placeholder destination only. It is not a functional editor in 2.1; existing UI/Access editing is deferred to a future child version.
- Keep the three destinations distinct. Do not silently infer Draft persistence, publish behavior, or Access mutation rules.
- Build the Editor Shell with a 56px top toolbar, 300px left sidebar, flexible central Canvas and 320px Properties Panel.
- Preserve ADMIN-only frontend visibility and backend authorization.

**B2 — Layers / Components Sidebar**
- Add Layers and Components tabs.
- Layers provides the Page hierarchy/selection surface.
- Components provides the Component Library browsing surface.
- Establish shared selection state and clear selected/empty states.
- Full component insertion, nesting and manipulation remain Phase C.

**B3 — Central Canvas**
- Establish a grey editor workspace with a 1440×900 content-frame baseline.
- Default Page background is #FFFFFF.
- Provide a Canvas surface for the current authoring context and an informative empty state.
- Keep Canvas editing distinct from user-facing Full Preview.
- Do not mutate Published Pages.

**B4 — Properties Panel**
- Establish Content, Style, Advanced and Interactions tabs.
- Show Page-level guidance when no component is selected.
- Establish the selected-item context contract for later component-specific properties.
- Full property editing and component behavior remain in the relevant later phases.

**B5 — Responsive viewport controls**
- Provide Desktop, Tablet and Mobile preview modes.
- Switch the editor Canvas viewport without creating separate Page designs.
- Preserve a usable laptop-first editor and adapt the workspace for smaller screens.

**B6 — Integration and acceptance**
- Integrate navigation, sidebar, Canvas, Properties and viewport controls.
- Verify ADMIN authorization and USER denial.
- Verify navigation state, layout dimensions, keyboard-accessible controls, Light/Dark themes and responsive behavior.
- Add regression tests and run exact-head CI.

**Exit criteria**
- Editor shell works at laptop authoring sizes and adapts to smaller viewports.
- USER cannot access the editor or its protected APIs.
- Navigation exposes the three owner-defined destinations with distinct purposes.
- Layers/Components, Canvas and Properties surfaces render and maintain a coherent selection/empty state.
- Desktop/Tablet/Mobile controls update the preview viewport without creating separate Page designs.
- No Published Page or canonical vocabulary data is mutated by editor interactions.
- No Phase C component authoring, Phase D Draft persistence, Publishing or unresolved Access mutation behavior is pulled into Phase B.

### Phase C — Component System

**Status:** Owner-authorized on 30 December 2026. Technical contracts and unresolved decisions must be documented before affected implementation; see the Phase C–E delivery gates below.


**Scope**
- Implement the 19 V1 component types.
- Component instances, IDs and Notes.
- Editing operations and multi-select/group behavior.
- Unlimited nested components with resource safeguards.
- Reusable Definitions, independent snapshot Instances, linked Custom Variations and permanent parent deletion. No Archive/Restore or Sync to Children.
- One Unified State System with built-in and Admin-defined custom States; each State may contain visual properties, logical behavior, or both.
- Supported Action composition.

**Exit criteria**
- Component schemas and renderer are validated.
- Draft-scoped IDs remain unique.
- Circular reusable dependencies are rejected.
- Existing Instance snapshots remain functional after permanent parent Definition deletion; there is no Archive/Restore lifecycle.
- Shared changes preserve instance overrides.
- All editing operations are covered by interaction and regression tests.

### Phase D — Draft & Preview

**Status:** Owner-authorized. This is a large, independently gated workstream. PR #176 provides a partial implementation foundation; it does not close Phase D. This roadmap completes D without pulling Phase E Publishing into scope.

**Goal:** Make Draft editing durable, recoverable, conflict-safe and understandable, and make Preview faithful to its declared source while isolated from Production data.

#### D0 — Baseline audit and acceptance contract
- Inspect merged Phase B/C implementation and current Draft, Page, Preview, recovery and validation code before changing it.
- Map each approved requirement to existing code, missing behavior, automated tests and browser acceptance. Mark each item Existing, Partial, Missing or Verified; do not count a helper or UI label as a complete workflow.
- Preserve the approved model: one current recoverable Draft per Page; ADMIN ownership and backend authorization; 800 ms autosave debounce; revision-checked writes; bounded retry/backoff; local recovery; Live Preview from current editor state; Full Preview from latest server-confirmed Draft.
- Define stable Draft revision semantics, save acknowledgement semantics, retryable vs terminal failures, validation severity, and Preview isolation boundaries in the technical specification.
- Record genuinely product-impacting ambiguity as an OPEN item before implementation; do not invent multi-Draft or collaboration features.
**Deliverables:** traceable acceptance matrix, verified baseline report, updated Draft/Preview technical contract.

#### D1 — Durable Draft Save Lifecycle
- Complete the save-state lifecycle: Unsaved → Saving → Saved, with explicit Offline, Save Failed and Conflict branches.
- Keep the 800 ms debounce. Ensure repeated edits during an in-flight save are not lost and the UI only reports Saved when the exact corresponding content/revision is confirmed by the server.
- Keep bounded retry/backoff for transient failures; do not retry validation, authorization or revision conflicts as transport failures.
- Preserve the last server-confirmed Draft on all failed writes.
- Ensure navigation/reload/closing behavior does not falsely imply unsaved work was persisted. Use explicit status and recovery affordances.
- Validate Page ownership and ADMIN authorization on every write; never trust client revision or identity without server checks.
**Acceptance:** rapid consecutive edits, slow responses, duplicate acknowledgements, failed requests and retry exhaustion produce a correct status and never silently lose the latest local edit or corrupt the confirmed Draft.

#### D2 — Offline Editing and Local Recovery
- Continue editing offline and maintain a recoverable local copy associated with the correct Page and base server revision.
- On reconnect, compare the base revision with the current server Draft before attempting synchronization.
- If revisions match, synchronize safely and remove local recovery only after the server confirms equivalent content.
- If revisions differ, preserve both copies and enter Conflict. Offer explicit Reload server Draft and Recover local work as separate Page copy; never silently overwrite, merge, discard or replace either side.
- Handle browser reload, tab close/reopen, network loss during request, server commit with lost response, expired authentication, storage quota/unavailable local storage, malformed/stale recovery records and repeated recovery attempts.
- Make recovery idempotent: repeating the same recovery action must not create duplicate Pages or destroy the source recovery copy before confirmation.
- Clearly distinguish local recovery from a server-saved Draft.
**Acceptance:** each interruption point has a deterministic result; server Draft and local work remain recoverable; recovery actions are explicit, repeat-safe and ownership-safe.

#### D3 — Structured Validation and Error Navigation
- Apply the approved Unified Property Schema and component contracts at three distinct boundaries: editor Input feedback, Draft Save validation and Publish-readiness validation. Phase D implements Input and Draft Save feedback; Phase E owns the actual Publish operation.
- Validate Page structure and Component properties using the backend as final authority, including required values, typed references, units/constraints, responsive overrides, State configuration, declared dependencies and Action/Data Binding references available from approved registries.
- Present inline errors at the affected Component/Property and a consolidated validation list.
- Each issue identifies the Component, Property or Page-level source, explains the failure, and supports navigation/focus to the relevant editor control.
- Separate blocking errors from explicitly classified non-blocking warnings. Do not invent warning exemptions for serious errors.
- Preserve user input when validation fails; show server validation results without replacing the Draft with a partial or invalid payload.
- Revalidate affected content after a relevant edit and clear an issue only when its condition is actually resolved.
**Acceptance:** invalid values are rejected consistently by server validation; errors point to the correct editor location; consolidated and inline views agree; valid corrections clear only resolved issues; failed validation preserves prior confirmed Draft and current local edits.

#### D4 — Live Preview and Full Preview
- Live Preview renders current in-memory editor state, including unsaved changes, and updates as edits occur.
- Full Preview renders only the latest server-confirmed Draft revision. Show revision/source status so Admin can distinguish it from Live Preview and the Published Page.
- Prevent stale Full Preview responses from being presented as newer than the requested/current confirmed revision.
- Keep Preview responsive across Desktop, Tablet and Mobile using one Page definition and the approved responsive cascade; switching viewport must not mutate Page properties.
- Apply the same typed Component, State and Data Binding rendering contracts as editor and Published renderer where the contract permits.
- Keep Preview isolated from Production data. Actions with side effects must be simulated, disabled or run only in a separately approved isolated test context. No real user-data mutation, arbitrary JavaScript, SQL, URL or HTTP execution.
- Make Preview failures visible and recoverable without changing Draft or Published state.
**Acceptance:** unsaved edits appear in Live Preview but not Full Preview until server confirmation; Full Preview matches the exact saved revision; responsive switching is non-mutating; Preview actions cannot mutate Production data.

#### D5 — Concurrency, Transaction and Failure Resilience
- Verify simultaneous saves from multiple tabs/sessions and multiple Admin editing contexts against the one-Draft-per-Page model.
- Treat stale revisions and database serialization conflicts as explicit Conflict outcomes, not generic success or silent last-write-wins.
- Ensure the transaction boundary covers revision comparison and content update atomically.
- Handle ambiguous network outcomes where the server may have committed but the client did not receive the response; reconcile by reading authoritative server revision/content before retrying.
- Ensure retry is idempotent or guarded by revision/operation identity so duplicate requests cannot create inconsistent revision history.
- Verify failures during validation, transaction commit, response serialization and reconnect.
- Preserve auditability of revision transitions without expanding into Phase F audit/history features.
**Acceptance:** no lost update, silent overwrite, partial write, false Saved status or duplicate content mutation under tested concurrency/failure scenarios.

#### D6 — End-to-End Integration and Phase D Exit
- Run the full path: create Page → edit nested Components → save → reload → recover offline work → resolve conflict explicitly → validate → Live Preview → Full Preview.
- Verify ADMIN-only access and cross-owner isolation for Draft reads/writes and recovery actions.
- Verify Draft/Preview cannot mutate active Published content, existing hard-coded System Pages or canonical vocabulary data.
- Verify Desktop, Tablet and Mobile behavior, keyboard/focus accessibility, clear save status, error navigation and recovery affordances.
- Add unit, API/integration, database concurrency/failure and Chromium browser acceptance coverage.
- Run all required exact-head Push CI and PR CI to completion. Fix failures on the same PR and re-run against the final head.
- Update The_Ongoing, Development_History, Owner_Decisions only when a new owner decision exists, and relevant technical documentation with verified outcomes.

**Phase D exit criteria**
- Every D0–D6 acceptance item is Verified, with automated/browser evidence.
- Draft durability, offline recovery, conflict handling and concurrency preserve both server-confirmed and local work without silent loss.
- Save states accurately represent server persistence.
- Inline and consolidated validation are consistent and navigable.
- Live Preview and Full Preview use their exact approved sources and remain isolated from Production.
- No Draft/Preview operation changes Published content or unrelated application data.
- Exact-head CI passes. Phase D may then be reported complete; merge, Phase E work, production data operations and deployment remain separately gated by explicit owner approval.

**Explicit exclusions:** Global Publish/activation, Published Version lifecycle changes, rollback, Navigation Trigger policy changes, multi-user collaborative merge, multiple parallel Drafts per Page, arbitrary scripting/network access, existing hard-coded UI editing and new Component types.

### Phase E — Global Publishing

**Status:** Owner-authorized on 30 December 2026; depends on a validated Draft from Phase D. Atomic activation and immutable snapshot contracts require technical review before implementation.


**Scope**
- Server-side validation and authorization.
- Immutable Published Version creation.
- Immediate global activation.
- Atomic activation and failure handling.
- Protection of the active version.

**Exit criteria**
- Successful Publish activates the new version globally.
- Failed Publish leaves the previous active version intact.
- Every successful Publish has a formal immutable version record.
- USER cannot invoke Publish APIs.

### Phase F — Version History & Rollback

**Scope**
- Published Version history.
- Version inspection/metadata.
- Rollback to prior versions.
- Audit events and active-version reconciliation.

**Exit criteria**
- Historical versions remain immutable.
- Rollback restores the chosen historical content without rewriting it.
- Rollback is auditable.
- Draft content is not silently destroyed by rollback.

### Phase G — Integration & Acceptance

**Owner clarification — Navigation Trigger model (30 December 2026)**
- A newly created Page is a Draft and is not automatically added to Navigation.
- Admin may add a separate Main Navigation Trigger only after the target Page is published.
- Admin controls Trigger label, published Page target and order.
- Trigger activation opens the target Page inside the existing Lexigraph app shell and project domain.
- Deleting a Trigger does not delete/unpublish its Page. Page Link components remain distinct.
- Do not implement grouping, role visibility, nested navigation or other Trigger locations without further owner specification.


**Scope**
- Integrate the Page-building foundation with Admin-authored Pages and approved Navigation Trigger/Page Link behavior.
- Verify role authorization, API allowlists and ownership boundaries.
- Verify responsive rendering.
- Verify Draft, Preview, Publish, failure handling, version history and rollback.
- Verify that Building Mode does not mutate existing hard-coded System Pages or canonical user data.
- Existing UI editing/migration is not part of Phase G or Lexigraph 2.1.

**Exit criteria**
- Full end-to-end acceptance matrix passes.
- No canonical vocabulary or semantic relationship data is duplicated or mutated by UI authoring.
- Security and authorization tests pass.
- Desktop, Tablet and Mobile viewport acceptance passes.
- Owner reviews and explicitly approves release/merge/deployment separately.

## 4. Dependencies

- Phase A must precede implementation.
- Phase B establishes the authoring workspace used by Phase C.
- Phase C establishes the component model used by Phase D.
- Phase D establishes safe Draft/Preview and validation before Phase E.
- Phase E creates the Published Version lifecycle consumed by Phase F.
- Phase G validates the integrated Page-building foundation after preceding capabilities are available.
- Existing UI Editing is a future child version of the Building Module roadmap. It has no implementation scope or delivery date until the owner explicitly requests it.

## 5. Open decisions to resolve before affected implementation

The authoritative unresolved product and technical questions are tracked in [The Opened](../The_Opened.md). Resolve each question before the affected implementation phase; do not infer answers from the roadmap's phase descriptions.

## 6. Delivery and approval gates

- One PR at a time.
- Documentation first, implementation second.
- Every implementation phase requires explicit owner authorization.
- CI must complete and pass on the exact PR head before review is considered complete.
- No merge, production migration, production data operation or deployment without separate explicit owner approval.
- Free-tier/no-payment constraints remain binding. No new paid service, mandatory card, automatic billing or paid fallback.
- Gemini remains disabled unless explicitly approved.


## 7. C–D–E delivery gates (owner authorization: 30 December 2026)

The owner authorized the C–D–E workstream as part of the Page-building foundation. The current product stage is **Lexigraph 2.1**. Scope is limited to building new official Pages; existing hard-coded UI editing is deferred to a future child version. Phase authorization is not approval of unrecorded technical details.

### C0 — Contract and component schema baseline
- Inspect the merged Phase B implementation and preserve its editor shell.
- Specify the serializable component tree, the exact 19 V1 component definitions, shared and component-specific properties, defaults, validation, accessibility and allowed parent/child composition.
- Specify Draft-scoped instance IDs, Notes as inert text, reusable Definition identity, overrides, lifecycle and cycle detection.
- Specify editing transactions, undo/redo, clipboard behavior, multi-select and selection lifecycle.
- Specify the Unified State System: built-in and Admin-defined custom States with activation conditions. Persist configured State contracts in Draft/Published snapshots and keep active runtime State transient and Page-scoped, as defined in technical document 06.
- Specify typed Data Binding and Action Registry allowlists. No arbitrary scripts, raw SQL, arbitrary URLs or unrestricted HTTP.
- Resolved owner decisions are recorded in Owner Decisions and technical documents 05, 06 and 10. OPEN-037, OPEN-039 and OPEN-041 are resolved; the engineering contracts for OPEN-040 and OPEN-042–044 are specified in technical document 08. Treat these items as design-resolved, while implementation and acceptance remain gated by the applicable phase.

### C1 — Component runtime and editing
- Implement the component registry/schema validator and safe renderer for exactly the 19 V1 types.
- Implement hierarchy, add/remove, move/reorder, resize where applicable, duplicate, copy/paste, undo/redo and multi-select/group operations.
- Implement saved Definitions, independent snapshot Instances, Custom Variations, permanent parent deletion and preservation of existing snapshots. Do not implement Sync to Children or Archive/Restore.
- Add cycle, resource-limit, accessibility and property validation tests.

### D0–D6 — Large Phase D delivery
- D0: baseline audit and acceptance contract.
- D1: durable Draft Save Lifecycle.
- D2: Offline Editing and Local Recovery.
- D3: Structured Validation and Error Navigation.
- D4: Live Preview and Full Preview.
- D5: Concurrency, Transaction and Failure Resilience.
- D6: End-to-End Integration and Phase D Exit.
- PR #176 is a partial foundation only; implementation must close acceptance gaps and provide evidence for each D0–D6 workstream.
- Full scope and exit criteria are authoritative in the Phase D section above and technical document 09.
- Phase E Publish/activation remains excluded from Phase D.

### E0 — Publication architecture and validation contract
- Specify immutable Published Version representation and content/asset references.
- Specify validation completeness and error classification.
- Specify atomic global activation using the existing database stack, including concurrency, transaction failure and recovery behavior.
- Specify how runtime Page resolution obtains only the active Published Version.
- Keep history/rollback capabilities in Phase F except for the minimum immutable records and active-version pointer required by E.

### E1 — Global Publishing implementation
- Implement server-side ADMIN-only Publish authorization.
- Validate the complete candidate snapshot before activation.
- Create an immutable Published Version and atomically activate it.
- Guarantee a failed Publish cannot change the active version.
- Add concurrency, authorization, immutability, asset integrity and failure-injection tests.

### E2 — Integration and phase acceptance
- Verify C → D → E as a complete authoring-to-publication path.
- Verify USER denial, ADMIN ownership, System Page constraints and safe Page rendering.
- Verify Draft isolation, recovery, Preview isolation and atomic Publish.
- Run exact-head CI and report each phase status separately.
- Stop before merge/deployment pending explicit owner approval.

### Remaining gated product/engineering questions
- Page access and Unlisted direct-access policy for Admin-authored Pages remain governed by their separate specifications.
- Draft concurrency and exact Data Binding/Action allowlists remain engineering gates within the approved security boundaries.
- OPEN-037 and OPEN-039 are resolved by Owner decisions recorded in Owner Decisions and technical document 06; OPEN-041 is resolved by Owner Option A in technical document 08.
- OPEN-040 and OPEN-042–044 have implementation contracts in technical document 08; they are not additional Owner decision gates.
- System Page customization is deferred to a future child version.


## Implementation status — 30 December 2026

The initial C–D–E implementation slice is on PR #172 and exact-head CI passed on dd9c8f15f0c271bafce8385f8b642fede4a0c896. Remaining acceptance gaps: complete reusable-definition editing and snapshot/variation lifecycle acceptance; multi-select/full drag-drop/resize; complete Property/State runtime implementation; typed Action Registry; public Navigation/Page Link integration and remaining Page access policies. Do not label C, D or E fully complete until these are implemented and tested.


## 8. Phase F / G implementation status — 30 December 2026

PR #173 contains code and documentation for:
- Phase F: Published Version history/detail APIs, Admin history UI, activation audit events for Publish/Rollback, and serializable rollback guarded by the expected active version. Historical snapshots and current Draft are preserved.
- Phase G safe slice: internal Page Link target selection for published PAGE_LINK Pages, resolved by the existing public Page route.

Exact-head Lexigraph CI passed on `4a37242bfde33f5f52267bdbd80a6fe55c4f1dc6` (push run #3017 and PR run #3018). Phase F still requires Building-specific integrated browser/API acceptance. Phase G is not complete: global Navigation behavior, Unlisted direct-access policy, System Page protection, and full end-to-end integration remain gated by unresolved owner decisions and C–E acceptance gaps. PR #173 was merged into main at `f02205489c5cea79742febf4de378014b01321b6`. No production deployment or production testing is claimed.


## 9. Owner decisions recorded on 30 December 2026 — C and D

Phase C decisions: reusable Definitions are saved parent templates; each Instance is an independent snapshot; parent edits affect future Instances only; Custom Variations are linked to the parent, can be renamed/edited/deleted, and duplicate names receive automatic numeric suffixes; deleting a parent permanently deletes its Variations but preserves existing Instances; Sync to Children and Archive/Restore do not exist. States use one Unified State System with built-in and Admin-defined custom States. Actions use a typed registry, with no Admin-authored JavaScript. Data Binding is limited to Lexigraph system-approved data and registered/approved external sources.

Phase D decisions: offline editing is supported with revision-checked recovery; Live Preview reflects current editor state including unsaved changes; Full Preview uses the latest server-confirmed Draft; Preview is isolated from Production mutations; autosave uses the 800 ms debounce baseline, bounded retry/backoff, explicit save states and recovery preservation; validation appears inline and in a consolidated list with navigation to the affected Component.

These are design decisions, not evidence that the complete behavior has been implemented or accepted. Property/State and editor interaction contracts were subsequently completed in the 30 December 2026 OPEN-037/039/041–044 consolidation; implementation and acceptance remain outstanding.


## 10. Lexigraph 2.1 scope clarification — 30 December 2026

**Current stage: Page-building foundation only.** The 2.1 objective is to establish the complete controlled mechanism for Admin-authored Pages: component composition, reusable Definitions and Variations, Draft persistence and recovery, Preview, safe Data Binding and Actions, Publishing, Version History, Rollback, Navigation integration and acceptance.

The following are explicitly outside 2.1:
- Editing existing hard-coded Lexigraph UI or System Pages.
- Migrating existing React Pages into Building Components.
- Defining editable/locked regions or a System Page customization matrix for an Edit Mode.
- Implementing Access/UI mutation through the Phase B Edit mode placeholder.

Existing UI Editing will be introduced only as a **future child version** of the roadmap when the owner requests it. Do not start its architecture survey, migration design or implementation as part of 2.1. The existing Phase B Edit mode placeholder does not imply functional editing capability.

The remaining phases C–G above continue to describe the foundation work and its acceptance. They must not be interpreted as authorization to edit existing UI.


## 11. Phase C–D implementation increment — branch `feat/building-phase-cd-completion`

The implementation increment based on main `c3a3f88a565879533f2c8f2069f1dc64bb93d5c2` adds:
- Parent-linked Custom Variations, numeric duplicate-name suffixing, Definition edit/delete and parent-to-Variation cascade deletion. Existing embedded component snapshots remain independent.
- Removal of reusable Definition Archive/Restore.
- Serializable revision-checked Draft writes.
- Local recovery preservation across revision conflicts, explicit reload-server / recover-as-separate-Page-copy choices, offline status and bounded autosave retries.

**Status: Partial implementation only.** Do not mark Phase C or D complete. Full property/state schema/runtime, complete editor operations, typed Action/Data Binding, structured validation UI and end-to-end recovery/concurrency acceptance remain outstanding. Exact-head CI is required.


## 12. Phase C–D implementation status — PR #176

The current PR #176 branch has added an initial typed Property Schema registry and server validation, responsive cascade/condition helpers, deterministic State resolution and State-config validation, Layers multi-select and drag/drop foundations, and a narrow safe Action/Data Binding registry. These are implementation increments only. They do not satisfy the complete OPEN-037/039 contracts or all editor/Phase D acceptance criteria. Continue implementation and tests until all technical contracts and end-to-end acceptance gates are met; do not mark C or D complete prematurely.


## Phase C completion acceptance — PR #177

PR #176 merged the first implementation increment only. Phase C remains open until the following approved contracts are implemented and verified together:

1. **Property system:** complete schemas for all 19 V1 component types; shared/component-specific classification; system/Admin/reusable defaults; typed values and owning-subsystem reference validation; required/range/unit/step/enum constraints; declared conditional visibility/editability and dependencies; explicit conflict handling; read-only/system-managed fields; schema version compatibility without rewriting immutable Published snapshots.
2. **Responsive system:** Desktop → Tablet → Mobile inheritance and breakpoint overrides are represented in Draft content, editable in the Properties Panel, and applied by Canvas and published rendering. Reset removes an override and restores inheritance.
3. **Unified State:** exactly five built-in States and fixed precedence; compatible per-component State support; shared and component-specific Custom State Definitions; snapshot/version lifecycle; deterministic runtime resolution and diagnostics; state-specific visual/behavior configuration; transient Page-scoped active State; no runtime backend mutation or transition loop.
4. **Hierarchy editor:** Layers and Canvas multi-select; safe ancestor/descendant effective selection; drag/drop, nesting, reorder, move, duplicate, copy/paste, resize/transform and layout-aware keyboard behavior; OPEN-044 hide/delete/offscreen selection lifecycle; OPEN-041 independent tab-local browsing state.
5. **Undo/Redo:** each single or batch edit is one atomic transaction; undo/redo restores exact content and selection; failed validation cannot partially mutate a multi-selection operation.
6. **Actions and Data Binding:** typed, versioned, stable-ID registries; validated inputs/outputs and roles; approved source/field allowlists with backend authorization and ownership scoping; safe Preview behavior; no arbitrary JavaScript, SQL, URL or HTTP.

Phase C is complete only when API, editor and published renderer behavior agree, regression tests cover the contracts, and exact-head CI/browser acceptance passes. This is implementation scope, not permission to edit existing hard-coded UI or to deploy production.


### Focused Property System and Unified State increment — PR #177

The backend increment adds persisted, revision-checked Admin Component Defaults; versioned Shared and Component-specific Custom State Definition sources; explicit Draft adoption as immutable source-versioned snapshots; and deterministic transient State value application. This does not complete all Phase C acceptance. Editor authoring UX, owning-subsystem reference validation, full renderer/browser acceptance, Canvas/hierarchy and Action/Data Binding work remain outstanding.


### Property and State editor integration — PR #177

Admin can save/clear per-Component defaults and newly inserted Components inherit those defaults. The Interactions tab exposes versioned Shared and Component-specific State Definition creation/editing, explicit Draft adoption and source deletion. Live/Full Preview applies State overrides; published rendering resolves the same snapshot contract. Exact-head Push and PR CI passed for this integration.
