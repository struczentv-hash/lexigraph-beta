# UI Building Module Roadmap

Status: Historical baseline — unimplemented scope indefinitely deferred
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

**Status:** Owner-authorized on 30 December 2026; depends on the component model from Phase C. Draft persistence and Preview contracts must be resolved before implementation.


**Scope**
- Draft autosave and recovery.
- Save status and failure recovery.
- Live Preview and Full Preview.
- Responsive preview.
- Component/Page validation feedback.

**Exit criteria**
- Draft survives reload/recovery according to the approved persistence contract.
- Draft changes never alter Published content.
- Full Preview uses the latest saved Draft.
- Unsafe actions are simulated or blocked in Preview.
- Serious validation errors block Publish.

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

### D0 — Draft persistence and Preview contracts
- Define the Page/Draft persistence model, one current recoverable Draft per Page, revision/concurrency handling and ownership constraints.
- Implement the owner-approved 800 ms autosave/recovery contract, offline editing with revision checks, and Live/Full Preview source-of-truth recorded in technical document 09.
- Define failure behavior so the last confirmed server Draft is never silently lost.
- Define safe Preview behavior for actions that could mutate user data.

### D1 — Draft & Preview implementation
- Implement authenticated ADMIN Draft APIs and durable storage.
- Implement 800 ms debounced autosave with explicit status, bounded retry/backoff, offline recovery and conflict-safe preservation.
- Implement Live Preview from current editor state and Full Preview from the latest server-confirmed Draft.
- Implement responsive preview and actionable validation feedback.
- Verify Draft changes never mutate active Published content.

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

## Phase C — PR #178 completion scope

PR #177 merged the A/B Property and Unified State implementation. PR #178 completes the remaining Canvas & Selection and Action Registry & Data Binding scope. Exit requires schema-aware batch Property editing, compatible multi-selection structural moves, atomic undo/redo, typed size/transform and keyboard controls, backend validation of typed Action/Data Binding references and published targets, safe Preview/Published runtime behavior, regression tests and Chromium acceptance. The registry remains allowlisted: no arbitrary JavaScript, SQL, URLs or unrestricted HTTP. No production deployment or data operation.

## 13. Future Existing Page Edit Mode — clarified product direction (30 December 2026)

The owner clarified the intended Edit Mode experience. This is a future child-version direction only; it does not expand Lexigraph 2.1 or authorize implementation.

- An eligible existing Page exposes an Admin-only **Edit Page** button/control; ordinary visitors do not see it.
- Activating the control opens the existing Draft belonging to that same Page in the shared Building Module editor. It does not create a new Page or directly mutate Published UI.
- The original assistant/system-created Page UI must be preserved as structured editable assets/Components, not only as a flattened render. The Admin can then visually reposition, resize, restyle, add/remove Components, change layout and configure supported interactions.
- Building Module remains the single shared visual editor. Edit Mode is an entry flow into the existing Page Draft.
- Saving changes the Draft only. Existing Publish and immutable Published Version rules determine when visitors receive the changes.

The owner's earlier phrase “hidden UI” refers to the Admin-only Edit Page control, not a hidden content Component that is toggled visible inside the Page.

This direction does not authorize arbitrary hard-coded React/System Page conversion or mutation. Legacy UI adaptation, protected/locked System Page regions, eligibility/access policy and behavior when no existing Draft is available require separate design and owner review. The Phase B Edit mode placeholder remains non-functional until a future child-version implementation is explicitly authorized.

## 14. Draft Component Editing Foundation — owner-requested Phase 1

**Status:** Implemented and merged in PR #186 at `c67c978890432d9de177a49ac949a2f8a6a28072`. Exact-head Push CI #52861493302 and PR CI #52861495947 passed, including Chromium Building Mode acceptance. No production deployment or production test is claimed.

### Phase 1 scope
- Canvas selection, including modifier-key multi-selection, with selected state synchronized to Layers and Properties.
- Direct Canvas drag for selected Component roots, with movement represented as Draft property changes and preserved through the existing Draft save/recovery lifecycle.
- Resize handles for supported Components, committing typed width/height values through the existing property schema constraints.
- Double-click inline editing for Text and Heading, with Enter/blur commit and Escape cancel. Data-bound text remains read-only in the Canvas.
- Visible hover/selection/drag/resize feedback and regression coverage.

### Phase 1 boundaries
- Preserve existing Layers drag/drop, keyboard nudge, Undo/Redo, Canvas zoom, property schema validation and Draft revision/concurrency behavior.
- Do not add new component types, arbitrary script execution, new persistence semantics or a second editor.
- Phase 2 advanced layout and Component management, Phase 3 reliability/responsive expansion, and Phase 5–7 Existing Page Edit Mode remain out of scope.
- No merge or production deployment without separate owner approval.


## 15. Advanced Component Editing — owner-requested Phase 2

**Status:** Implemented and merged in PR #187 at `b6796865197d487ea891f3fe97c120cf9af343a1`. Exact-head Push CI #52884341928 and PR CI #52884346446 both passed on head `8a1dfa0db77c8ed7927f26d773cd634c29ebeb41`, including Chromium Building Mode acceptance.

**Scope:** Extend the shared Draft Editor using the existing V1 component/property schema and Draft transaction model. No new component types, backend persistence contract, or Published Page mutation.

### Property and layout editing
- Expose schema-supported Layout and Appearance properties in the Properties Panel with correct control types, bounds, units, enum choices and read-only/system-managed restrictions.
- Layout controls include width, height, padding, offsets, rotation, container gap, Row alignment and Grid column count.
- Appearance controls include background, text color, typography fields and existing component-specific appearance values.
- Canvas rendering must reflect the supported gap/alignment/appearance values instead of fixed defaults.
- Mixed multi-selection values remain visibly mixed until explicitly changed; only properties supported by every selected Component are editable as a batch.

### Component and hierarchy management
- Duplicate and delete single or multiple selected Components as one undoable transaction; preserve source hierarchy and regenerate unique IDs recursively.
- Copy and paste selected hierarchy roots within the current Draft; paste creates new IDs and preserves safe Component content, registered Action/Data Binding references and State configuration.
- Group compatible sibling selections by wrapping them in an existing Container; ungroup a selected non-root Container by lifting its children into the same parent. Preserve child IDs/order and reject invalid cross-parent/cycle/root operations.
- Keep Layer reorder and valid move/nesting behavior synchronized with Canvas and Properties selection.
- Implement hidden-state editing and visibility feedback: hidden Components remain selectable/editable in Layers and Properties, while hidden content is omitted from Preview/Published rendering. Do not conflate hidden with deletion.
- Preserve OPEN-041 independent Layers/Components browsing state and OPEN-043 effective selection-root rules.

### Phase 2 acceptance
- Browser acceptance verifies schema-driven Layout/Appearance controls and Canvas rendering, multi-selection duplicate/delete, copy/paste identity regeneration, group/ungroup structure preservation, Layer ordering, hidden-state behavior, Draft save/reopen and Undo/Redo.
- Unit tests cover safe tree operations, cross-parent rejection, root protection and ID regeneration.
- No Existing Page Edit Mode, arbitrary code execution, new component types, production deployment or production data operations.

**Exit gate:** all Phase 2 acceptance and exact-head CI pass. Phase 3 reliability/responsive work remains separate.


## 16. Editing Reliability & Responsive — owner-requested Phase 3

**Status:** Implemented in Draft PR #188, based on Phase 2 merge commit `b6796865197d487ea891f3fe97c120cf9af343a1`. Exact-head Push CI #52895869334 and PR CI #52895872898 both passed on `3c5924116b246676f58aef2fb2bbc808758e43e2`, including Chromium Building Mode acceptance. PR #188 remains unmerged pending owner approval.

**Goal:** Harden the existing Draft Editor interaction and persistence paths, then verify the same Page remains usable across Desktop, Tablet and Mobile viewports. This phase extends the existing editor; it does not create a second editor or a new Page model.

### 16.1 Undo/Redo reliability

- Keep the PowerPoint-style history model: `Ctrl/Cmd + Z` = Undo; `Ctrl/Cmd + Y` and `Ctrl/Cmd + Shift + Z` = Redo.
- Ensure every supported user-visible design mutation is represented in history: add/delete, move/resize, inline text edit, property/style changes, layout changes, group/ungroup, duplicate/copy-paste and Layer ordering/reparenting.
- Each single edit or intentional batch operation is one atomic history transaction. Undo/Redo restores exact Draft content and the corresponding valid selection state.
- A rejected or failed operation must not create a partial history entry or partially mutate a multi-selection.
- Shortcuts must not intercept typing, editable property controls, browser-native text editing, or other controls that own the keystroke.
- Preserve existing history across ordinary property/selection interactions; selection-only changes must not create design-content history entries unless required to restore the selection associated with a design transaction.

### 16.2 Responsive authoring and preview reliability

- Preserve one Page definition across Desktop, Tablet and Mobile. Do not create device-specific Page copies.
- Preserve the existing Hybrid responsive contract: automatic/inherited behavior by default and only already-supported explicit breakpoint overrides. Keep the Desktop → Tablet → Mobile cascade and component-specific responsive rules intact.
- Switching or resizing the preview viewport must not silently mutate Component properties, breakpoint overrides, Draft revision or Published content.
- Verify layout at representative Desktop, Tablet and Mobile viewport sizes, including intermediate resizing. Detect horizontal overflow, clipped or inaccessible controls, broken container sizing and unintended overlap.
- Reuse the existing Canvas zoom implementation and contract from PR #183 (25%–200%, pointer-anchored zoom, Fit Page and 100% Reset). Camera/zoom state remains editor presentation state, not Draft content.
- Do not invent new breakpoint names, values or overrideable properties in this phase. Existing unresolved breakpoint-policy questions remain open until separately resolved.

### 16.3 Draft persistence and failure safety

- Preserve the complete component tree and its IDs, parent/child order, properties, visibility, registered Actions/Data Bindings, State configuration and responsive values across save, reload and recovery.
- Show accurate save states: Unsaved, Saving, Saved, Offline, Save Failed and Conflict. Never show Saved until the server confirms persistence.
- Retain the approved 800 ms autosave debounce and existing bounded retry/backoff contract. This phase does not introduce a new autosave policy.
- Keep revision-checked saves. A stale client must never overwrite a newer server Draft; revision mismatch remains an explicit Conflict.
- On save failure or conflict, preserve the last confirmed server Draft and local recovery work. Do not delete local recovery content until the server confirms equivalent content has been saved.
- Recovery must offer explicit, non-destructive choices consistent with the existing contract; never silently discard local work or overwrite the server Draft.
- Save errors must be visible and actionable, and retry must not duplicate or corrupt a previously confirmed edit.

### Phase 3 boundaries

- Use the existing V1 Component inventory, property schema, Draft API and persistence/revision model.
- No new Component types, schema/migration or backend persistence contract.
- No direct Published Version mutation; only the existing Publish lifecycle can activate content.
- No arbitrary JavaScript, SQL, HTTP or unrestricted external actions.
- No Existing Page Edit Mode, hard-coded React/System Page conversion, or protected-region editing.
- No production data operations, production configuration changes or deployment.

### Phase 3 acceptance and exit gate

1. Unit/integration tests prove atomic Undo/Redo for every supported mutation category, exact content restoration, valid selection restoration and no partial mutation on rejected operations.
2. Keyboard acceptance verifies Ctrl/Cmd+Z, Ctrl/Cmd+Y and Ctrl/Cmd+Shift+Z without stealing input/control keystrokes.
3. Chromium acceptance verifies Draft editing at Desktop, Tablet and Mobile sizes and during viewport resizing, with no horizontal overflow or inaccessible editor controls.
4. Responsive acceptance verifies existing component rules and breakpoint inheritance remain unchanged when switching viewports; viewport changes alone do not mutate Draft content.
5. Persistence acceptance verifies save/reload round-trips the complete component structure and metadata, and verifies Save Failed, Offline, Conflict, retry and recovery paths without data loss or stale overwrite.
6. Exact-head Push CI and PR CI both pass on the same final commit, including Chromium Building Mode acceptance.

**Exit gate:** Phase 3 is complete only after all six acceptance groups and both exact-head CI workflows pass. Phase 4 Draft Editor Acceptance remains separate; Existing Page Edit Mode remains outside the current 2.1 workstream.


## 17. Phase 4 — Draft Editor Acceptance

**Status:** Owner-approved Phase 4 acceptance-only scope (31 December 2026). Implementation is in progress in Draft PR #190. This is not a new feature or product-policy phase.

### 17.1 Scope

Verify the existing implementation end to end against the approved Building Module contracts and existing V1 Component/property/Draft models:

1. **Authorization and ownership:** ADMIN-only Building Mode/Draft operations are enforced by the backend; authenticated USER access is denied.
2. **Draft lifecycle:** create/open an existing Draft, edit, autosave, reload and reopen without losing the complete component tree, IDs, ordering, properties, visibility, registered Actions/Data Bindings, State configuration and responsive values.
3. **Editing integration:** verify Canvas selection, drag/resize, inline text editing, property/layout changes, duplicate/delete, copy/paste, group/ungroup, Layers reorder/reparent, hidden-state editing, and atomic Undo/Redo using existing behavior.
4. **Responsive behavior:** verify the same Page at Desktop, Tablet and Mobile, including resize, panel adaptation, breakpoint inheritance and no inaccessible controls or horizontal overflow.
5. **Persistence and recovery:** verify Unsaved/Saving/Saved/Offline/Save Failed/Conflict states, 800 ms debounce, bounded retry, revision checks, concurrent edits, server reload and non-destructive local recovery. Never accept stale overwrite or silent local-data loss.
6. **Preview:** verify Live Preview uses current editor state including unsaved edits; Full Preview uses the latest server-confirmed Draft; both remain visibly Preview and do not mutate Published content or Production data.
7. **Validation:** verify inline errors and consolidated validation list identify the affected Component/configuration and navigate to the relevant editor control; serious errors block Publish according to existing validation policy.
8. **Regression and isolation:** verify failed save/Preview/validation paths preserve the last confirmed Draft and active Published Version; registered Actions/Data Bindings remain allowlisted and safely simulated/blocked in Preview.

### 17.2 Test strategy

- Add or complete API/database-backed integration coverage using isolated test records and the existing test database infrastructure.
- Add Chromium end-to-end acceptance for the full Admin authoring journey; verify USER denial through the API/database acceptance test.
- Exercise deterministic network conditions for offline, delayed save, transient failure and revision conflict. Assert both server state and local recovery state.
- Assert Draft/Published isolation with before/after snapshots; do not use Production data.
- Run the complete existing frontend/backend/unit/integration/database/security checks and browser acceptance.

### 17.3 Boundaries

- No new user-facing features, Component types, schema/migrations, Draft persistence semantics, autosave policy, breakpoints or Action/Data Binding permissions.
- No arbitrary JavaScript, SQL, URL or unrestricted HTTP execution.
- No Existing Page Edit Mode, hard-coded React/System Page conversion or protected-region editing.
- No production data operation, production configuration change or deployment.
- Documentation/acceptance criteria do not authorize merge or deployment; those remain separately gated.

### 17.4 Exit criteria

- Every acceptance group above passes with deterministic regression coverage.
- API authorization and ownership are enforced server-side.
- Draft structure and metadata round-trip without loss; stale writes are rejected; local recovery and last confirmed server Draft are both preserved on conflict.
- Live/Full Preview and all Preview actions remain isolated from Published content and Production data.
- Chromium end-to-end acceptance passes at Desktop, Tablet and Mobile viewports.
- Push CI and PR CI both pass on the exact same final PR HEAD.

**Completion is not inferred from CI alone:** report implementation, CI, merge and production status separately. No production deployment is included in Phase 4.

## 18. Owner decision — Roadmap 08 scope disposition (31 December 2026)

This decision preserves the historical implementation record and does not undo, rewrite or downgrade work already performed.

- All completed or implemented portions remain unchanged, with their existing PR references, CI evidence and status distinctions preserved.
- For every phase or sub-scope in Roadmap 08 that has not yet been implemented, the remaining scope is **Indefinitely Deferred**. The likelihood of resuming that deferred scope is very low; there is no active delivery date or implementation commitment.
- For partially implemented phases, retain the implemented portion and its evidence exactly as recorded. Only the not-yet-implemented remainder is indefinitely deferred. A partial phase must not be relabeled fully complete.
- This disposition applies to Roadmap 08's lettered Phases A–G and their remaining unimplemented scope. It does not cancel, replace or retroactively redefine completed work.
- Reopening any deferred Roadmap 08 scope requires a new explicit owner request. Do not infer authorization from work on another roadmap.
- Roadmap 10 — Building Module Enhancement Roadmap (CLA) is the current focus and remains a distinct roadmap. Its numbered CLA phases are not equivalent to Roadmap 08's lettered A–G phases.
- This is a documentation/product-scope decision only. It authorizes no code change, migration, production operation, merge or deployment.

## Historical note — Existing Page Edit Mode interpretation superseded (31 December 2026)

The earlier section 13 interpretation of hidden UI as a single Admin-only Edit Page control is superseded by the owner's later global-toggle clarification, now governed by Roadmap 10 (CLA) Phase 6. The current model is one Admin-only global Show hidden UI toggle revealing Page-specific hidden edit entry points across supported Pages; clicking an entry point opens that Page's exact existing editable asset/Draft. Navigation Triggers are not required. Hard-coded React/System Pages are not automatically editable without a verified structured asset mapping.

This correction does not reopen Roadmap 08 A–G, whose unimplemented remainder remains indefinitely deferred. See Roadmap 10 Phase 6.
