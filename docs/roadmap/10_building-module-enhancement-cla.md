# Lexigraph — Building Module Enhancement Roadmap (CLA)

**Current owner clarification:** Section 9 is authoritative for Draft creation and Registry complexity. It supersedes earlier wording in Sections 8A–8D that requires an existing Draft or prohibits implicit Draft creation. Reopen an existing Draft; otherwise clone the active Published snapshot. Section 9 also replaces any earlier implication that historical renderer implementations must be retained in parallel.


**Roadmap ID:** `BUILDING-ENHANCEMENT-CLA`  
**Version label:** `CLA` = Clarification  
**Status:** Phase 1–5 complete and merged; PR #199 is a merged Phase 6 implementation baseline, but its manual Application Page binding/configuration UX does not satisfy the owner's 1 January 2027 Edit Mode clarification. Documentation correction is recorded; corrective implementation and acceptance remain required. Phase 7 not started.  
**Date:** 31 December 2026  
**Documented by:** The Grand Prophet

## 1. Purpose and version identity

This document records the owner's clarified, seven-phase roadmap for completing the visual Draft Component Editor and then extending it to eligible existing Pages.

The `CLA` label is an identity/version discriminator. It distinguishes this seven-phase clarification track from other Lexigraph phase systems, especially the lettered A–G phases in [UI Building Module Roadmap](08_ui-building-module.md). The two systems are separate and must not be mapped phase-for-phase.

The first four phases form the independent goal of a complete visual editor for Draft Components. Existing Page compatibility and editing are deliberately deferred until that foundation has passed acceptance.

## 2. Phase register

| ID | Phase | Recorded status | Main Git evidence |
|---|---|---|---|
| Phase 1 (CLA) | Draft Component Editing Foundation | Implemented and merged | PR #186 |
| Phase 2 (CLA) | Advanced Component Editing | Implemented and merged | PR #187 |
| Phase 3 (CLA) | Editing Reliability & Responsive | Implemented and merged | PR #188 |
| Phase 4 (CLA) | Draft Editor Acceptance | Complete — full acceptance matrix passed; PR #194 merged at `68cc768bb42ef33f892864fed4eeb2c546513021` | PR #189 (acceptance plan), PR #190 (implementation), PR #194 (acceptance follow-up and regression evidence) |
| Phase 5 (CLA) | Existing Page Compatibility | Complete and merged | PR #196 |
| Phase 6 (CLA) | Existing Page Edit Mode | PR #197 baseline merged; clarified global Hidden UI behavior pending correction | PR #197 / follow-up |
| Phase 7 (CLA) | Integration & Controlled Release | Not started | Future |

**Status semantics:** “Implemented and merged” records Git integration, not production deployment. “Implementation merged” does not by itself certify every acceptance criterion or production readiness. No production deployment or production test is claimed by this roadmap.

## 3. Phase 1 (CLA) — Draft Component Editing Foundation

**Goal:** Make direct Canvas interaction the primary way to edit Draft Components.

**Scope**
- Select a Component directly on Canvas.
- Support multi-selection and clear visual selection feedback.
- Drag and move selected Components on Canvas.
- Resize Components through direct Canvas handles.
- Edit Text and Heading content inline on Canvas.
- Keep Canvas, Layers and Properties selection/content synchronized.

**Recorded result:** PR #186 is merged. Its recorded scope includes modifier-key selection, synchronized multi-selection, dragging, resize handles and direct Text/Heading editing.

## 4. Phase 2 (CLA) — Advanced Component Editing

**Goal:** Complete the main visual editing operations and hierarchy management.

**Scope**
- Edit supported Component properties through Properties.
- Manipulate supported layouts, including freeform/container, row, column, grid and stack behavior where supported by the existing Component model.
- Support alignment, spacing, gap and snapping behaviors within approved schemas.
- Add, duplicate, delete, reorder, copy and paste Components.
- Group and ungroup compatible Components while preserving hierarchy and child identity.
- Keep Layers hierarchy and Canvas representation synchronized.

**Recorded result:** PR #187 is merged. Its recorded scope includes schema-driven properties, supported layout behavior, group/ungroup, duplicate/delete, Draft-scoped copy/paste and Layers visibility controls.

## 5. Phase 3 (CLA) — Editing Reliability & Responsive

**Goal:** Make editing predictable, recoverable and usable across viewport sizes.

**Scope**
- Provide atomic PowerPoint-style Undo/Redo for supported editing mutations.
- Support Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z and corresponding Command shortcuts on macOS.
- Restore valid selection together with the corresponding Draft state.
- Support Desktop, Tablet and Mobile preview/editing viewports without creating separate Page designs.
- Preserve Draft data during autosave, reload, network failure and revision conflict.
- Keep the last confirmed server Draft and local recovery work safe; reject stale overwrites.
- Provide Canvas zoom from 25% to 200%, pointer-anchored zoom, Fit Page, reset to 100%, and zoom in/out, reusing the existing Canvas zoom foundation from PR #183.

**Recorded result:** PR #188 is merged. Its PR record describes Undo/Redo, responsive workspace behavior, viewport acceptance and save/recovery protections. Canvas zoom foundation PR #183 is also merged.

## 6. Phase 4 (CLA) — Draft Editor Acceptance

**Goal:** Verify the complete Draft Editor journey before beginning Existing Page work.

**Acceptance journey**
1. Create/open a Draft and add Components.
2. Select, multi-select, drag, resize and edit content directly on Canvas.
3. Edit Properties and supported layout settings.
4. Reorder and manage hierarchy through Layers.
5. Exercise Undo/Redo and verify exact restoration.
6. Verify Desktop, Tablet and Mobile behavior.
7. Save, reload and reopen the Draft without losing structure or metadata.
8. Verify offline, failed-save, conflict and non-destructive recovery behavior.
9. Verify Live Preview and Full Preview remain distinct and isolated from Published/Production data.
10. Verify ADMIN authorization and authenticated USER denial at the backend.
11. Verify structured validation feedback and navigation to the affected Component.
12. Run deterministic API/database and Chromium end-to-end acceptance.

**Exit gate:** Phase 4 is complete only when the acceptance matrix is demonstrated with regression evidence and the required exact-head CI checks pass. A PR merge alone must not be used as a substitute for the acceptance record.

### 6.1 Phase 4 evidence matrix

The following automated checks are required. CI run numbers must be filled from the Push and PR workflows attached to the **same final PR HEAD**; a run from an earlier commit is not transferable.

| Acceptance criterion | Exact test/evidence name | Push CI run | PR CI run |
|---|---|---:|---:|
| ADMIN access and USER denial | `Building Controller authorization contract`; `verify-building-api.mjs — Building ADMIN/USER endpoint authorization` | See PR #194 | See PR #194 |
| Draft create, save, reopen and full metadata round-trip | `verify-building-api.mjs — Building Draft create/save/reopen full metadata round-trip` | See PR #194 | See PR #194 |
| Revision conflict preserves the confirmed server Draft | `verify-building-api.mjs — Building stale revision conflict preserves server Draft`; browser conflict/recovery assertions in `verify-building-browser.mjs` | See PR #194 | See PR #194 |
| Draft save does not mutate Published Version | `verify-building-api.mjs — Draft save leaves Published Version snapshot unchanged` | See PR #194 | See PR #194 |
| Canvas editing, selection, resize, hierarchy, grouping and Undo/Redo | Chromium assertions in `verify-building-browser.mjs` for Canvas drag/resize, multi-selection, group/ungroup, duplicate/delete and keyboard history | See PR #194 | See PR #194 |
| Layers drag/drop persists hierarchy order | `verify-building-browser.mjs — Layers drag/drop must persist the new sibling order` | See PR #194 | See PR #194 |
| Desktop, Tablet and Mobile responsive behavior | Chromium viewport/panel/frame assertions in `verify-building-browser.mjs` | See PR #194 | See PR #194 |
| Offline → online recovery | `verify-building-browser.mjs — Offline edit must be written to local recovery; Returning online must automatically synchronize` | See PR #194 | See PR #194 |
| Save failure and retry preserve local work | Existing Chromium Save Failed/retry assertions in `verify-building-browser.mjs` | See PR #194 | See PR #194 |
| Live Preview and Full Preview isolation | Existing Chromium Live/Full Preview snapshot assertions in `verify-building-browser.mjs` | See PR #194 | See PR #194 |
| Required-property and destination validation, exact control navigation and Publish gate | `verify-building-browser.mjs — missing Icon.name plus invalid Page Link and A001 destinations are listed, focus their exact controls, and block Publish` | See PR #194 | See PR #194 |
| State and responsive metadata round-trip | `verify-building-browser.mjs — seed stateConfig and responsiveProps in the server Draft before editor load; assert Normal/Hover State and Tablet/Mobile values after reload` | See PR #194 final-head evidence | See PR #194 final-head evidence |
| Exact Draft tree equality after real page reload | `verify-building-browser.mjs — clone pre-reload Draft; page.reload(); reopen Draft; edit one Button property; assert the entire new PUT body equals the snapshot except that property` | See PR #194 final-head evidence | See PR #194 final-head evidence |

**Acceptance result:** Phase 4's acceptance matrix is demonstrated by the browser/API tests in PR #194, including the required `Icon.name` validation regression, Page Link/A001 invalid-target checks, seeded State/responsive metadata round-trip, and real-reload/full-PUT Draft-tree comparison. Push CI and PR CI both passed on the same final PR HEAD; exact run numbers are recorded in the PR #194 description. PR #194 was then merged. No production deployment or production testing is claimed.

**Git record:** PR #189 records the Phase 4 acceptance plan and is merged. PR #190 records the implementation and is merged. The exact final acceptance outcome must remain tied to the final PR checks and evidence; this roadmap does not invent a production test or deployment.

## 7. Phase 5 (CLA) — Existing Page Compatibility

**Status: Phase 5 complete and merged in PR #196; PR #197 is a merged Phase 6 baseline, but the clarified global Hidden UI journey remains unimplemented.**

**Goal:** Establish which existing Pages can safely enter the shared visual editor before exposing an Edit Page action.

**Completed assessment:** [14 — Existing Page Compatibility](../technical/UI%20Building%20Module/14_Existing_Page_Compatibility.md) records the repository-backed inventory and final compatibility assessment.

**Confirmed findings**
- Structured BuildingPage/Draft/PublishedVersion is the only repository-evidenced existing Page lifecycle suitable for direct Shared Visual Editor reuse.
- The `isSystem` field appears in the Prisma schema and migration only; no inspected Building service or frontend/UI code reads, writes or enforces it. It currently has no runtime behavior.
- A Page may have no Draft; save supports creating one at expectedRevision zero, so Edit Page entry must explicitly avoid invoking that path implicitly.
- ImageReference validation currently checks a string/length only. BuildingPage/Draft has no MediaAsset relation or Page-image resolver/authorization contract.
- Reusable Definitions are independent structured snapshots and do not prove Page origin. Page schema has no Assistant/System provenance field.
- Existing Lexigraph application destinations are React-rendered and have no BuildingPage Draft identity; no mixed React/structured representation was established.

**Compatibility disposition**
- Candidate: every existing structured BuildingPage that has a valid current Draft and meets the same technical compatibility, reference-resolution, identity and preservation criteria, regardless of whether it was created by an Admin, Assistant or System process. Creator/origin is not an eligibility condition.
- Excluded: missing-Draft Pages, technically unsupported structures/references, hard-coded React/System UI that are not BuildingPages, and unclassified mixed structures. Image Components do not disqualify a Page; preserve their existing `src` unchanged. The `isSystem` field has no current runtime behavior and is not an origin-based exclusion.
- Reuse the exact Page/Draft identity. No automatic Draft creation, React/DOM/screenshot conversion, speculative adapter or Published Version mutation.
- Production Page census is explicitly unavailable; no production database query is part of this assessment.

**Exit gate:** Phase 5 assessment was completed and merged in PR #196. The owner subsequently authorized Phase 6 implementation on 31 December 2026. Phase 6 carries forward the technical eligibility and preservation rules above; this does not introduce guessed `isSystem` semantics or authorize production operations.
## 8. Phase 6 (CLA) — Existing Page Edit Mode

**Status:** PR #197 is merged as a Navigation-Trigger-only baseline and is superseded for entry behavior. The owner approved the Application Page Adapter direction on 31 December 2026; PR #199 implementation and acceptance are in progress.

**Goal:** Provide one global Admin-only Edit Mode toggle that reveals Page-specific hidden edit entry points across supported Pages. Clicking an entry point opens the exact existing editable asset/Draft for that Page in the Shared Visual Editor.

### 8.1 Normal UI and hidden entry points
- Every supported Page retains its ordinary UI and normal behavior.
- Each supported Page has Page-specific edit entry points that are hidden by default.
- The Edit Mode menu contains one Admin-only global **Show hidden UI** toggle.
- OFF hides all Page-specific edit entry points across the application. ON reveals them across all supported Pages, including while navigating between destinations.
- The toggle changes only edit-entry visibility; it does not mutate Page content, user data, publication state or authorization.

### 8.2 Existing Page edit journey
1. Admin opens the Edit Mode menu and enables **Show hidden UI**.
2. Admin navigates to the Page to edit, such as Từ vựng or Graph.
3. The Page-specific hidden edit entry point is visible.
4. Admin clicks it; the application resolves that exact Page and its existing editable asset/Draft.
5. The existing Shared Visual Editor opens the resolved asset/Draft.
6. Save/recovery/conflict/Preview/Publish continue through the existing lifecycle. Save updates Draft only; Published Versions remain unchanged until the existing Publish operation.

Navigation Triggers remain independent navigation features. They are not required to reveal or activate Edit Mode.

### 8.3 Compatibility and security gates
- Do not assume every hard-coded React route is already represented by a BuildingPage Draft.
- Before exposing a Page entry point, establish its stable Page identity, exact structured editable asset/Draft, binding between entry point and asset, and how the normal Page renderer uses that representation.
- A hidden button alone does not make a hard-coded Page editable. Do not create lossy React/DOM/screenshot conversion or silently flatten behavior.
- For supported BuildingPage assets, preserve exact Page/Draft identity, no implicit Draft creation, supported schema/Component/reference checks, revision conflict/recovery and Published Version isolation.
- Preserve Image `src` unchanged; media authorization/resolution remains outside the established Phase 5 boundary unless separately approved.
- Ordinary USER accounts cannot see/use the toggle or entry points. Backend ADMIN authorization remains mandatory.
- No new editor, arbitrary code execution, unapproved schema/migration, production data operation or deployment.

### 8.4 Required acceptance
- Toggle OFF hides entry points across all supported Pages without changing normal UI.
- Toggle ON reveals entry points across all supported Pages; cross-Page navigation preserves global visibility state.
- Non-ADMIN users cannot see or invoke the toggle or entry points; backend guards remain authoritative.
- No Navigation Trigger setup is required.
- Each entry point opens the exact Page asset/Draft; wrong identity, missing Draft or unsupported content fails closed without mutation and shows an actionable Admin diagnostic.
- Save updates Draft only; existing recovery, conflict, Preview, Publish and Published Version isolation remain intact.
- Desktop/mobile browser acceptance verifies toggle and entry-point behavior without UI overlap.
- Exact-head Push CI and PR CI pass on the same final commit, including cross-Page browser acceptance.

**Phase 6 exit gate:** global toggle, cross-Page hidden-entry visibility, exact Page-to-asset routing, editor reuse, security and preservation acceptance must all pass. The PR #197 Navigation Trigger journey alone is insufficient.

## 9. Phase 7 (CLA) — Integration & Controlled Release

**Goal:** Complete cross-system regression and release the Existing Page Edit Mode only through an owner-approved controlled process.

**Scope**
- Verify Save Draft, recovery, Preview, Publish and Version History interactions.
- Verify ADMIN authorization, ownership and cross-Page isolation.
- Verify structured Component preservation and approved protected-region enforcement; Image `src` values remain unchanged and media authorization is outside this phase.
- Run regression and recovery tests across supported viewport sizes.
- Verify Published/Production isolation before release.
- Prepare a release report separating implementation, CI, merge, deployment and production testing.
- Perform production deployment and production verification only after explicit owner approval.

**Exit gate:** Required acceptance evidence is complete, exact-head CI passes, release risks are documented, and the owner separately approves deployment.

## 10. Priority

- **P0:** Canvas select/drag & drop, resize, direct text editing, Canvas–Layers–Properties synchronization.
- **P1:** Layout manipulation, Component management, Undo/Redo, responsive behavior, Draft persistence and recovery.
- **P2:** Existing Page compatibility, Edit Page entry and Existing Page lifecycle.

## 11. Scope boundaries

- Phase 1–4 are the current visual Draft Editor track. Phase 5 assessment is merged in PR #196. PR #197 is merged as a prior Navigation-Trigger-only baseline; the clarified global Hidden UI behavior still requires corrective implementation and acceptance. Phase 7 remains gated.
- Do not start Phase 5–7 implementation without the required Phase 4 acceptance and owner authorization.
- Do not change existing Page compatibility, hard-coded/System UI conversion or protected-region behavior by assumption.
- Do not create a separate editor for Existing Page Edit Mode.
- Do not mutate Published content outside the approved Publish lifecycle.
- No production data operation, production configuration change or deployment without separate explicit owner approval.
- This CLA roadmap is distinct from the lettered A–G macro phases in roadmap 08.

## 12. Owner priority clarification — Roadmap 10 is current focus (31 December 2026)

Roadmap 08's remaining unimplemented scope is indefinitely deferred under the owner's 31 December 2026 decision. Previously implemented Roadmap 08 work and its evidence remain intact. This does not defer or alter the separate CLA roadmap.

**Roadmap 10 (CLA) is the current active focus.** Phase 4's acceptance gate is complete and PR #194 is merged. Phase 5 (CLA) — Existing Page Compatibility is complete and merged. The owner authorized Phase 6 implementation on 31 December 2026; PR #197 merged a Navigation-Trigger-only baseline, then the owner clarified a global Hidden UI toggle and Page-specific hidden entry points. Corrective implementation and acceptance remain required.

- Phase 1–3 remain recorded as implemented and merged.
- Phase 4 (CLA) acceptance passed and PR #194 is merged. The browser acceptance includes missing `Icon.name`, Page Link/A001 destination validation, State/responsive metadata round-trip, and full Draft-tree preservation after real reload; both required CI workflows passed on the same final PR HEAD.
- Phase 5 assessment is complete and merged in PR #196. PR #197 is a merged baseline but does not satisfy the clarified global Hidden UI journey; corrective implementation and acceptance remain required. Phase 7 has not started.
- The disposition of Roadmap 08 does not imply approval to merge, deploy, run production operations, or implement any CLA phase.

## 8A. Phase 6 (CLA) — Owner clarification and corrective direction (31 December 2026)

**Status:** PR #197 is merged as an earlier Navigation-Trigger-only baseline. The owner subsequently clarified the intended global Hidden UI model. PR #197 does not satisfy this journey; corrective implementation and acceptance are required before Phase 6 is complete against the current product direction.

### Global Hidden UI contract
- Every supported Page retains its ordinary UI and normal behavior.
- Each supported Page has Page-specific edit entry points that are hidden by default.
- The Edit Mode menu contains one Admin-only global **Show hidden UI** toggle.
- OFF hides all Page-specific edit entry points across the application.
- ON reveals hidden entry points across all supported Pages, including when the Admin navigates between destinations.
- Clicking a revealed entry point opens the exact existing editable asset/Draft for that Page in the Shared Visual Editor.
- Navigation Triggers remain independent navigation features and are not required for Edit Mode.
- Ordinary USER accounts cannot enable the toggle, see hidden entry points or invoke edit actions; backend ADMIN authorization remains authoritative.

### Exact Page-to-asset compatibility gate
- Do not assume hard-coded React routes such as Từ vựng or Graph are already represented by BuildingPage Drafts.
- Before enabling an entry point for a Page, establish its stable Page identity, exact structured editable asset/Draft, binding between the entry point and that asset, and how the normal Page renderer uses that same editable representation.
- A hidden button alone does not make a hard-coded Page editable. Do not create lossy React/DOM/screenshot conversion or silently flatten behavior.
- For supported BuildingPage assets, preserve exact Page/Draft identity, no implicit Draft creation, supported schema/reference checks, revision recovery and Published Version isolation.
- Preserve Image src unchanged; media authorization remains outside the established Phase 5 boundary unless separately approved.

### Acceptance required
- Toggle OFF hides all entry points across supported Pages without changing normal UI.
- Toggle ON reveals entry points across all supported Pages, not only the current Page; cross-Page navigation preserves global state.
- Non-ADMIN users cannot see or invoke the toggle or entry points; backend guards remain mandatory.
- No Navigation Trigger setup is required.
- Each entry point opens the exact Page asset/Draft; wrong identity, missing Draft or unsupported content fails closed without mutation.
- Save updates Draft only; existing recovery, conflict, Preview, Publish and Published Version isolation remain intact.
- Desktop/mobile browser acceptance verifies toggle and entry-point behavior without UI overlap.
- Exact-head Push CI and PR CI pass on the same final commit, including cross-Page browser acceptance.

**Phase 6 exit gate:** the global toggle, cross-Page hidden-entry visibility, exact Page-to-asset routing, editor reuse, security and preservation acceptance must all pass. The PR #197 Navigation Trigger journey alone is insufficient.

See technical specification 15 and the latest owner decision.


## 8B. Phase 6 (CLA) — Approved Application Page Adapter implementation (PR #199)

The owner approved the Application Page Adapter direction on 31 December 2026.

### Adapter contract

- Register each supported application Page using a stable code-owned key, not a display label or navigation position.
- Bind the key to one exact structured editable asset and its existing Draft. Never create a Draft implicitly or fall back to another Page.
- The normal Page renderer and Shared Visual Editor must use the same structured representation for editable regions.
- Preserve existing domain workflows and state. Explicitly identify protected runtime regions that are not represented by supported Components; do not flatten React/DOM/screenshot output or serialize arbitrary code.
- Reuse the existing Shared Visual Editor and Draft/Preview/Publish lifecycle. Save updates Draft only; Published Versions remain unchanged until Publish.
- The global Admin-only Show hidden UI toggle reveals Page-specific entry points across all supported Pages. Navigation Triggers are not required.
- USER accounts cannot see or invoke the toggle or entry points; backend ADMIN authorization is mandatory.
- A Page is supported only after registration, exact asset/Draft binding, renderer integration, compatibility checks and end-to-end acceptance. Vocabulary and Graph are target destinations and must independently pass this gate.

### Required implementation evidence

- Adapter registry and stable Page-key tests.
- Exact Page-to-asset/Draft resolution, ownership and ADMIN authorization tests.
- Renderer/editor round-trip proving both operate on the same editable representation.
- Protected domain behavior and unsupported-region fail-closed tests.
- Global toggle visibility across route changes and USER denial tests.
- Draft-only save, conflict/recovery, Preview/Publish and Published Version isolation tests.
- Desktop/mobile Chromium acceptance across supported Pages.
- Exact-head Push CI and PR CI both pass on the same final commit.

PR #199 is authorized for implementation and review. This does not authorize merge, production data operations, production configuration changes or deployment. Phase 6 remains incomplete until all exit gates pass.

### 8.1 PR #199 implementation increment — 1 January 2027

The current PR #199 source increment adds an Admin-only global Edit Mode menu and gates the existing Published Building Page edit entry point behind its **Show hidden UI** toggle. A code-owned adapter binds a Published Building Page to its immutable UUID, existing ADMIN edit resolver and exact editor route; mismatched identities fail closed. Unit tests cover adapter identity and hidden-entry visibility.

This increment is partial and does not pass the Phase 6 exit gate. It currently covers existing Published Building Pages only. Vocabulary and Graph remain hard-coded React workspaces without a proven editable BuildingPage/Draft representation. Existing custom Page navigation still uses Navigation Triggers, so direct Admin access independent of Triggers remains outstanding. Cross-Page desktop/mobile Chromium acceptance, broader adapter/renderer integration, and exact-final-head Push/PR CI remain required. No production deployment or production test is claimed.

### 8.2 Application destination binding and protected runtime region

PR #199 now introduces the first end-to-end implementation for the two approved application destinations:
- A nullable unique `BuildingPage.applicationPageKey` field binds an existing Page to the code-owned `VOCABULARY` or `GRAPH` key.
- The new `ApplicationRegion` Component is the explicit protected runtime boundary. The Draft and active Published Version must each contain exactly one region with the matching key; hidden or nested regions are rejected.
- The normal application renderer and Shared Visual Editor consume the same Building Component tree. The normal renderer mounts the existing Vocabulary/Graph React workspace inside the protected region; the editor renders a protected placeholder and edits only the surrounding structured tree.
- Admin binding and exact Edit Mode resolver routes are protected by ADMIN authorization. Authenticated USER accounts may read the Published application Page but cannot bind or edit it.
- Binding requires an existing Page, existing Draft and active Published Version. Save Draft, Publish and rollback validate region integrity. No implicit Draft creation or Published mutation is allowed.
- Application destinations are reached through their normal app navigation and do not depend on Navigation Triggers. If unbound, the original React workspace remains available and Admin can configure a binding through Drafts & Pages.

The implementation is still awaiting exact-head CI and Chromium acceptance. No production deployment or production test is claimed.


## 8C. Owner correction — Edit Mode UX contract after PR #199 (1 January 2027)

This section supersedes earlier Phase 6 descriptions wherever they make manual Application Page Adapter setup, ApplicationRegion authoring, or Navigation Trigger setup a prerequisite for Admins to edit a Page.

### Authoritative user journey

- Every Page has its own **Edit** button, hidden by default.
- The one global Admin-only Edit Mode switch lives at **/custom configuration/Edit mode**.
- OFF hides every Page Edit button. ON reveals the Edit buttons across all Pages.
- Admin navigates to the target Page and clicks its Edit button. The exact Page opens immediately in the existing Shared Visual Editor.
- No manual Graph Adapter, Vocabulary Adapter, ApplicationRegion, binding-panel, or Navigation Trigger setup is required from the Admin.
- Navigation Triggers remain independent navigation features.
- Adapter and protected runtime mechanisms may remain internal only when provisioned/resolved automatically and invisible as a manual prerequisite. They must not condition whether the Admin can reveal or click the Page Edit button.

### Existing implementation mismatch — PR #199

PR #199 is merged, but its implementation does not yet satisfy this clarified contract:

- The global Show hidden UI checkbox is rendered in the authenticated app top bar, not at the required Custom Configuration Edit Mode location.
- Vocabulary and Graph editing depend on manual bindings through BuildingPage.applicationPageKey.
- The bound Page must contain exactly one matching ApplicationRegion in both Draft and Published content.
- When Graph is unbound, the app displays **Graph adapter is not configured** and offers **Configure Application Page Adapter**. This is an Admin-facing setup gate explicitly rejected by the owner.
- The current binding-based implementation therefore does not provide an Edit button on every Page independently of manual Adapter setup.

### Corrective implementation direction

- Implement the requested per-Page Edit buttons and the global switch at the exact Custom Configuration location.
- Make ON/OFF visibility global across all Pages, not conditional on an Admin-created binding.
- Make each button resolve and open the exact Page being viewed immediately.
- Remove manual Adapter/Navigation Trigger configuration from the user journey. Do not require the owner to create or bind ApplicationRegion content to unlock Edit Mode.
- Retain necessary internal compatibility/security mechanisms automatically, without exposing their configuration as a prerequisite.
- Preserve ADMIN authorization, exact target identity, Shared Visual Editor reuse, Draft-only save, Preview, Publish/Rollback, revision checks and Published Version isolation.
- Add regression/browser acceptance for every Page Edit button hidden by default, global reveal across navigation, immediate exact-target editor opening, USER denial, Draft/Published isolation, and absence of Adapter/Trigger setup gates.

### Status and authorization

- **PR #199: Merged** on 1 January 2027. Its merge is not proof that the clarified Edit Mode contract is satisfied.
- **Documentation correction:** this hotfix records the authoritative owner contract and the verified mismatch.
- **Corrective source implementation:** not included in this documentation hotfix; requires its own implementation scope/authorization and verification.
- Do not claim CI Passed, Deployed, or Production Tested without corresponding evidence.
- Phase 6 remains incomplete against the clarified owner contract. Phase 7 remains not started.

**Git attribution:** The Grand Prophet.

## 8D. PR #201 — Universal Page Edit Mode correction (1 January 2027)

**Status:** Owner-approved integrated corrective implementation. The initial single-ApplicationRegion design is superseded by the functional-block pivot recorded below.

PR #201 remains one integrated PR. Its current delivery sequence is Vocabulary first, owner review, then Graph. The work must preserve the global Admin-only Edit Mode contract and all Shared Visual Editor security/lifecycle safeguards.

### Functional-block pivot (1 January 2027)

- Vocabulary blocks: Page title; Word List; Add/Edit Word form; Selected Word information; Sense list.
- Graph blocks: Page title/actions; Graph canvas including toolbar; Bond Management; Clusters. Graph is gated until Vocabulary has been presented and accepted by the owner.
- Each block appears by a clear name on Canvas and Layers, previews the real application UI, and is selectable for layout-only position/order/size/style/visibility changes. Desktop and Mobile layouts are independent.
- Functional blocks cannot be deleted or duplicated. Hidden blocks remain in Layers and can be restored. Ordinary Text/Image components may be added around them.
- Existing domain behavior and shared state remain intact. Layout persistence/token refresh must not lose transient form input. Graph full-screen and dialogs must continue to work after Graph is split.
- Edit opens immediately. The owner authorizes automatic Page, Draft and default Published version provisioning for Vocabulary and Graph. Default layout matches current UI on Desktop/Mobile and Light/Dark themes.
- Legacy single-ApplicationRegion pages must retain surrounding content and history; replace only the legacy block through transactional, idempotent conversion with failure atomicity.
- No merge, production migration, deployment or production testing. Development/CI migrations only in isolated environments.

### Vocabulary-first exit gate

On a clean test database, verify all five blocks on Canvas/Layers, faithful preview, layout manipulation, independent responsive layout, no delete/duplicate, hidden restoration, ordinary component insertion, shared selected-word state, add/edit workflows, transient input preservation across token refresh/layout save, legacy content preservation, and Draft/Publish behavior. Present the result to the owner and stop before Graph work.

**Git attribution:** The Grand Prophet.

**Status:** Owner-approved; initial frontend implementation and regression coverage are in the PR branch. Exact-head CI and Chromium acceptance remain pending.

PR #200 is merged. The owner approved one integrated PR #201 to correct the remaining mismatch in PR #199.

### Audited baseline

- `src/App.tsx` owns the global toggle but renders it in the top bar.
- `AdminCustomConfiguration` does not yet contain the required Edit Mode settings destination.
- `PublishedPage` only renders its Edit Page control when an eligible callback or diagnostic is passed.
- Vocabulary/Graph still require manual `applicationPageKey` bindings and matching `ApplicationRegion` content.
- Existing API edit resolvers are ADMIN-guarded and preserve exact Page/Draft identity; this security and lifecycle baseline must be retained.
- Other application routes are hard-coded React workspaces without a common structured BuildingPage/Draft identity.

### Integrated workstreams

1. **Settings location and global state:** move the sole ON/OFF control to Custom Configuration → Edit Mode; preserve one app-wide state across navigation.
2. **Universal Page entry points:** show one Edit button in every Page context only to authenticated ADMIN accounts while ON; hide all when OFF. USER must never see the control or buttons.
3. **Exact-target resolver:** custom Published Pages use immutable Page UUIDs. Internal application adapters must resolve automatically and invisibly; no manual binding/region/trigger setup may gate the button.
4. **Compatibility diagnostics:** if a Page has no safe structured editable asset or active Published snapshot to clone, clicking Edit explains the technical limitation. When an active Published snapshot exists but no Draft does, create the exact Page's Draft by cloning that snapshot. Never mutate Published content or open a different Page.
5. **Renderer/editor and lifecycle:** retain structured editable representation, protected runtime boundaries, Shared Visual Editor, ADMIN backend authorization, revision checks, Draft-only save, Preview, Publish/Rollback and Published Version isolation.
6. **Acceptance:** API/security tests, cross-Page navigation tests, missing-Draft/no-mutation tests, exact-target tests, Chromium desktop/mobile, exact-head Push CI and PR CI.

### Explicit exclusions

No React/DOM/screenshot serialization, no new parallel editor, no manual Adapter/ApplicationRegion configuration journey, no Navigation Trigger prerequisite, and no production data/configuration/deployment operation. Any schema change must be justified by the audit and separately covered by migration/compatibility tests.

### Delivery and exit

Keep the interdependent work in one PR #201. Do not split the resolver, entry point and renderer/lifecycle into separately mergeable slices that could leave an incomplete Edit Mode. PR #201 is not complete until all acceptance gates pass. Merge and deployment remain owner-controlled.

**Git attribution:** The Grand Prophet.


## 9. Owner-approved architecture decision — Hybrid (Option C), 1 January 2027

The owner selected Option C — Hybrid as the canonical architecture for Existing Page editing and the Vocabulary/Graph functional blocks.

### Architecture contract

- Draft owns an independent clone of the Page component tree and all mutable component-instance configuration.
- Functional asset type/implementation references resolve through a shared, code-owned Functional Asset Registry containing stable type identity, renderer contract, schema, capabilities, validation and compatibility metadata.
- Shared Registry definitions are not shared mutable Page instances/configuration. Draft and Published must never share mutable tree nodes, nested arrays or layout/style/responsive/visibility objects.
- The same registered implementation and renderer contract serve normal Published rendering and editor Canvas preview. Editor mode disables domain-mutating controls while preserving faithful UI and layout editing.
- Existing application/domain state remains external to Page layout persistence. Transient form/search/selection/graph state must not be serialized into the Page document.
- Existing Drafts reopen unchanged. A missing Draft is cloned from the active Published snapshot. Vocabulary/Graph Page, Draft and default Published provisioning remains the specifically owner-approved idempotent exception for those stable application identities.
- Save, Preview, Publish, Rollback, authorization and revision guarantees remain unchanged. Published versions are immutable snapshots.
- Use one current Functional Asset implementation/renderer contract. Do not retain parallel historical renderers. If persisted structure changes incompatibly, provide an explicit tested migration; no migration is needed for implementation-only changes.
- Legacy ApplicationRegion conversion must preserve surrounding content/history and be transactional, idempotent and failure-atomic.

### Updated delivery sequence

1. **Vocabulary architecture/implementation (next PR after PR #203):** implement the already-approved Hybrid Registry contract and structured instance representation in source; automatically provision Vocabulary assets; implement five functional blocks on the shared renderer; preserve shared domain state and transient form input. No additional standalone documentation PR is planned.
2. **Vocabulary acceptance and owner review:** verify Draft/Published isolation, renderer parity, responsive/theme fidelity, block editing constraints, legacy conversion, security and lifecycle. Stop for owner review.
4. **Graph implementation:** begin only after explicit owner acceptance of Vocabulary; implement the four approved Graph blocks using the same architecture.

This architecture approval does not mark implementation complete and does not authorize production migration, merge or deployment. Exact-head Push CI and PR CI plus the specified isolated acceptance tests remain required. No source implementation or CI result is claimed by this documentation decision.

**Git attribution:** The Grand Prophet.
