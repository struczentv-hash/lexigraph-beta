# The Ongoing

**Updated:** 31 December 2026  
**Documented by:** The Grand Prophet

## Current product stage

**Lexigraph 2.1 — UI Building Module: Page-building foundation.** The seven-phase clarification track is recorded as Phase 1 (CLA) through Phase 7 (CLA) in [Building Module Enhancement Roadmap (CLA)](roadmap/10_building-module-enhancement-cla.md). Phase 1–5 are complete and merged. PR #199 (CLA Phase 6 baseline) was merged on 1 January 2027, but its manual Application Page binding/configuration requirement does not satisfy the owner's clarified Edit Mode product contract. The current owner-approved contract is recorded in the 1 January 2027 correction below and is authoritative over earlier adapter-oriented UX descriptions. Phase 6 corrective implementation and acceptance remain outstanding; Phase 7 has not started.

## Verified baseline

- Building Mode HF-01–HF-05 and HF#A-1/HF#A-2 are implemented and merged; see Development History for PRs and exact CI records.
- Canvas zoom (PR #183) is merged.
- Phase 1 (CLA) Draft Component Editing Foundation (PR #186), Phase 2 (CLA) Advanced Component Editing (PR #187), and Phase 3 (CLA) Editing Reliability & Responsive (PR #188) are merged.
- Phase 4 (CLA) Draft Editor Acceptance is complete and merged: PR #189 records the plan, PR #190 the implementation baseline, and PR #194 the final acceptance corrections/evidence. Push CI #3697 and PR CI #3698 both passed on final PR HEAD `f071f8f8d25e29aca9cbbbb21484db9a21cc67fd`; all jobs succeeded.
- No production deployment or production test is claimed for this CLA roadmap.

## Phase 4 (CLA) — Draft Editor Acceptance

**Status: complete and merged.** Acceptance evidence covers required `Icon.name` validation and exact-control focus, invalid Page Link/A001 destinations and Publish blocking, State/responsive metadata round-trip, and full Draft-tree preservation after a real `page.reload()` and one-property edit. Exact-head Push CI #3697 and PR CI #3698 both passed on final PR HEAD `f071f8f8d25e29aca9cbbbb21484db9a21cc67fd`; all jobs succeeded. PR #194 was squash-merged at `68cc768bb42ef33f892864fed4eeb2c546513021`. No production deployment or production testing is claimed.

## Delivery boundaries

- One PR at a time; documentation before implementation.
- Preserve existing component inventory, schema, Draft persistence semantics, autosave policy, breakpoint policy and Action/Data Binding permissions.
- No hard-coded React/System application UI conversion, arbitrary code execution, production data operation, production configuration change or deployment.
- PR #190 is merged. Do not deploy or perform production operations without separate explicit owner approval.
- Preserve user data and backend authorization. Use isolated test data.
- No paid/card-required services, paid fallback or automatic billing; Gemini remains disabled unless separately approved.

## Sources of truth

- [UI Building Module Roadmap](roadmap/08_ui-building-module.md)
- [UI Building Module Technical README](technical/UI%20Building%20Module/README.md)
- [Owner Decisions](Owner_Decisions.md)
- [Unresolved questions](The_Opened.md)
- [Development History](Development_History.md)

## Owner priority update — 31 December 2026

- **Roadmap 08:** preserve all already completed/implemented work and its evidence. Any not-yet-implemented remainder is indefinitely deferred with very low likelihood of resumption. For partial phases, only the remaining unimplemented scope is deferred; do not relabel partial work as complete.
- **Roadmap 10 (CLA):** current focus. Phase 4 is complete and merged; Phase 5 is complete and merged in PR #196. PR #197 is merged as a Navigation-Trigger-only baseline; the clarified global Hidden UI experience requires corrective implementation and acceptance. Phase 7 remains gated.
- Roadmap 08 A–G and Roadmap 10 CLA Phases 1–7 are separate tracks. No merge, deployment or production operation is authorized by this priority update.

## Owner clarification — Global Existing Page Edit Mode (31 December 2026)

The current product model is a global Edit Mode toggle, not a Navigation Trigger-specific Edit Page button:
- Normal Page UI remains unchanged; each supported Page has Page-specific hidden edit entry points, hidden by default.
- One Admin-only toggle in the Edit Mode menu reveals the hidden entry points across all supported Pages.
- Clicking a revealed entry point opens the exact Page's existing editable asset/Draft in the Shared Visual Editor.
- Navigation Triggers remain independent navigation features and are not required for editing.
- PR #197 is merged but implements the superseded Navigation-Trigger-only entry path. Do not report the clarified Phase 6 experience as implemented until corrective implementation and acceptance pass.
- Hard-coded React/System Pages are not automatically made editable by adding an entry point. The exact Page-to-editable-asset mapping must be resolved first.
- See Owner Decisions and Roadmap 10 for the authoritative contract.


## Owner-approved Application Page Adapter — PR #199 (31 December 2026)

- The owner approved the adapter direction after confirming that existing Vocabulary and Graph destinations are hard-coded React workspaces rather than BuildingPage Draft-backed Pages.
- Stable application Page keys, exact asset/Draft bindings and shared renderer/editor representation are required.
- Existing domain behavior must remain intact; unsupported runtime regions cannot be flattened or falsely advertised as editable.
- The global Admin-only toggle controls Page-specific hidden entry points across supported Pages. Navigation Triggers are independent.
- Exact Page/Draft identity, no implicit Draft creation, backend ADMIN authorization, Draft/Published isolation and existing editor lifecycle remain mandatory.
- PR #199 implementation and acceptance are in progress. No merge, production data operation, configuration change or deployment is authorized.

## PR #199 implementation progress — 1 January 2027

PR #199 now contains an initial source implementation increment:
- Added an Admin-only global **Edit Mode → Show hidden UI** toggle in the authenticated application shell. Its state is global across in-app navigation and resets on sign-in/sign-out.
- Existing Published Building Pages now receive an edit-entry point only while the toggle is ON. The existing Admin-only resolver remains responsible for validating the exact Page and its existing Draft before opening the Shared Visual Editor.
- Added a Published Building Page adapter keyed by immutable BuildingPage UUID, with exact resolver/editor routing and fail-closed Page identity checks.
- Added unit coverage for adapter identity and hidden-entry visibility.

**This is not Phase 6 completion.** The current adapter applies only to already-published Building Pages rendered by `PublishedPage`; it does not yet adapt the hard-coded Vocabulary or Graph React workspaces. The existing route into custom Published Pages still uses the current Navigation Trigger flow, so the no-Trigger access requirement is not yet satisfied. Renderer/editor consistency is established only for the existing Building Component tree, not for Vocabulary/Graph. API/schema mapping, a direct non-Trigger Admin route, cross-Page browser acceptance, and exact-head CI are still pending. No production operation or deployment was performed.

## PR #199 — Application Page Adapter implementation update (1 January 2027)

The implementation now extends beyond the initial Published Building Page adapter:
- `BuildingPage.applicationPageKey` provides a unique, code-owned binding slot for `VOCABULARY` and `GRAPH`; a Prisma migration adds the nullable unique field.
- Added the `ApplicationRegion` Building Component. A bound Page must contain exactly one matching region in both its current Draft and active Published Version. The region cannot be hidden or contain child Components.
- Added ADMIN-only binding list/update and exact edit-mode resolver endpoints, plus an authenticated read endpoint for the normal application renderer.
- Added an Admin binding panel in Drafts & Pages. It only binds an existing Published Page with an existing matching Draft; no Page or Draft is created implicitly.
- Vocabulary and Graph now load their bound Published Page tree when configured. The shared `PublishedPage` renderer mounts the existing React workspace inside the protected ApplicationRegion; the Building editor shows the same region as a protected placeholder while editable surrounding Components remain in the same tree.
- The global Admin toggle reveals Edit Page entry points on bound Vocabulary/Graph destinations without Navigation Triggers. If unbound, the original React workspace remains active and the Admin can open adapter configuration while Hidden UI is ON.
- Draft saves, Publish and rollback validate the bound region; Published content remains separate from Draft content. The exact bound Page UUID is checked again before opening the editor.

Phase 6 remains in progress until the current exact-head Push/PR CI, Chromium acceptance, migration checks and full lifecycle/security acceptance pass. No production migration, configuration change, deployment or merge has been performed.


## Owner correction — simple global Edit Mode contract (1 January 2027)

This is the current authoritative product requirement and supersedes any earlier wording that makes Application Page Adapter configuration, ApplicationRegion authoring, or Navigation Trigger setup an Admin prerequisite for Edit Mode.

- Every Page has its own **Edit** button. It is hidden by default.
- The global control belongs in **/custom configuration/Edit mode**.
- The control is one Admin-only ON/OFF switch. OFF hides every Page Edit button; ON reveals the Edit buttons across all Pages.
- The Admin navigates to the Page to edit and clicks that Page's Edit button. The system immediately opens the editor for that exact Page.
- Admins must not be asked to configure a Graph Adapter, Vocabulary Adapter, ApplicationRegion, binding panel, or Navigation Trigger to make this ordinary Edit Mode journey work.
- Navigation Triggers remain independent navigation features and are not a prerequisite for Page editing.
- Internal adapters or protected runtime boundaries may remain as implementation details only if they are automatic and invisible to the Admin; they must not create a manual setup gate or replace the per-Page Edit button experience.
- Preserve Admin-only authorization, exact Page identity, existing Shared Visual Editor, Draft-only saves, Preview, Publish/Rollback lifecycle, revision checks, and Published Version isolation.
- If a technical Page compatibility issue exists, handle it as an implementation/system diagnostic. Do not send the Admin to configure adapter infrastructure as the normal route to edit a Page.

### Verified current mismatch

The merged PR #199 implementation currently places **Edit Mode → Show hidden UI** in the authenticated application top bar rather than at the requested Custom Configuration route. Its Vocabulary and Graph entry points depend on BuildingPage applicationPageKey bindings and matching ApplicationRegion nodes in both Draft and Published content. When a destination is unbound, the frontend exposes a **Configure Application Page Adapter** action. This directly conflicts with the no-manual-configuration contract above.

PR #199 is **Merged**. PR #200 has since merged the authoritative documentation correction. PR #201 is the owner-approved corrective implementation; source behavior remains pending implementation and verification.

**Git attribution:** The Grand Prophet.

## PR #201 — Universal Page Edit Mode correction (1 January 2027)

**Status:** Owner-approved integrated correction; the owner has superseded the initial single-region design with multiple functional blocks. Vocabulary is the first delivery and Graph is gated on owner review of Vocabulary.

### New approved direction

- Vocabulary is composed of Page title, Word List, Add/Edit Word form, Selected Word information and Sense list blocks.
- Graph is composed of Page title/actions, Graph canvas including toolbar, Bond Management and Clusters blocks. Graph implementation must not begin before Vocabulary is presented for owner review.
- Each functional block is named and selectable on Canvas and Layers, previewed using its real UI, and supports layout-only position/order/size/style/visibility changes with independent Desktop/Mobile layout. Blocks cannot be deleted or duplicated; hidden blocks remain restorable in Layers.
- Ordinary Text/Image Components may be placed around blocks. Existing domain state and interactions remain shared and intact.
- Layout persistence, token refresh and Publish must not discard transient in-progress form data. Graph full-screen and dialogs must be preserved when Graph work eventually starts.
- Clicking Edit opens the exact editor immediately. The owner explicitly authorizes automatic Page, Draft and default Published version provisioning for Vocabulary and Graph; this does not authorize production migration or deployment.
- Default layouts must match the current application UI on Desktop/Mobile and Light/Dark themes. Legacy single-ApplicationRegion Pages must preserve all surrounding content and history while replacing only the legacy block through a safe, transactional, idempotent conversion.

### Current delivery order and safeguards

1. Update Owner Decisions and technical specification 15 before source implementation.
2. Implement Vocabulary blocks only; verify clean-database provisioning, shared state, responsive layouts, editor constraints, data-entry preservation and Publish.
3. Present the Vocabulary implementation for owner review and stop. Do not start Graph until separately accepted.
4. Preserve ADMIN-only visibility and backend authorization, exact Page identity, revision safety, Draft/Preview/Publish/Rollback and Published Version isolation.
5. No merge, production migration, deployment or production testing. Any development/CI migration must be isolated from production.

The earlier single ApplicationRegion implementation is now a legacy compatibility baseline, not the target editing model.

**Git attribution:** The Grand Prophet.

### Prior initial corrective implementation record (historical)

The earlier PR #201 increment moved the global switch into Custom Configuration and added universal Page Edit entry points, but it was built around the now-superseded single-region approach. Preserve this history; do not treat that implementation as satisfying the new multi-block requirement.

**Status:** Owner-approved scope; initial frontend implementation and regression coverage are in the PR branch; exact-head CI and Chromium acceptance are pending.

PR #200 is now **Merged** at `1da4405507842b14a7c19f7827aeaf4fabdc9a69`. The PR #200 merge does not change source behavior. PR #201 is the single integrated corrective implementation for CLA Phase 6.

### Repository audit baseline

- `main` includes PR #200 and PR #199.
- `src/App.tsx` currently owns a global in-memory `showHiddenUi` state, but renders its switch in the top bar.
- `src/AdminCustomConfiguration.tsx` has no Edit Mode settings destination.
- `src/PublishedPage.tsx` renders Edit Page only when a caller supplies an eligible callback or diagnostic.
- Vocabulary and Graph currently depend on nullable `BuildingPage.applicationPageKey` bindings and `ApplicationRegion` nodes. Unbound destinations still render the React workspaces and display a manual configuration prompt to Admins.
- The Building API controller is ADMIN-guarded for edit resolution; `resolveExistingPageForEdit` enforces existing Draft identity. The application resolver additionally requires a manual key binding and matching region.
- Other application destinations (Add, TSV Import, Packs, Account, Media, History, Appearance, Admin destinations and Workspaces) do not currently expose a common structured BuildingPage/Draft identity.

### PR #201 implementation requirements

- Move the one global switch to the Custom Configuration → Edit Mode destination; remove the top-bar switch.
- Render a Page-specific Edit button on every application Page context when the global switch is ON, only for authenticated ADMIN accounts. OFF hides all buttons. USER accounts never receive the controls or edit callbacks.
- Preserve exact Page identity. Custom Published Pages resolve by their immutable Page UUID. Vocabulary/Graph may use internal automatic resolution, but must not require Admin-created bindings or ApplicationRegion setup.
- For a Page with no safe existing structured editable asset/Draft, keep the Page button available and show a clear technical diagnostic after click. Never silently create a Draft, fall back to another Page, or direct the Admin to configure adapter infrastructure.
- Keep Navigation Triggers independent. Preserve the Shared Visual Editor, ADMIN backend guards, revision checks, Draft-only save, Preview, Publish/Rollback and Published Version isolation.
- Do not flatten React/DOM/screenshots into Building Components. Protected runtime regions remain protected and are not falsely advertised as editable.
- Remove or retire Admin-facing manual Application Page binding UX from the normal Edit Mode journey. Preserve data and schema compatibility unless an independently justified migration is approved. ApplicationRegion is hidden from the Component palette, Layers tree and property editor; its runtime slot remains protected.

### Delivery

PR #201 is one integrated implementation PR with audit, UI, resolver, lifecycle and acceptance workstreams. Exact-head Push CI, PR CI, Chromium desktop/mobile and security/lifecycle regression are mandatory. No merge, production migration, configuration change or deployment is authorized by this implementation approval.

**Git attribution:** The Grand Prophet.


## 2027-01-01 — Post-merge verification: Vocabulary Edit remains unavailable

- Owner confirmed that the merged global Edit Mode visibility toggle behaves correctly: OFF hides the controls and ON reveals them for ADMIN.
- The owner then tested Vocabulary → Edit and received the safe diagnostic that Vocabulary has no compatible structured Page asset and existing Draft; no content was changed and no Draft was created.
- Audited main at merge commit 2f1355f2ccceb8e4be502bd9b24b9589fd47cbeb. The source confirms the cause: GET /building/application-pages/VOCABULARY returns 404 when no applicationPageKey=VOCABULARY binding exists; the Admin Edit action reports the unbound state rather than provisioning the owner-authorized Page/Draft/Published Version.
- The merged implementation still depends on the legacy single-ApplicationRegion binding and does not implement the approved five-block Vocabulary representation. Passing PR #201 CI proves generic Building Mode acceptance, not Vocabulary auto-provisioning or functional-block acceptance.
- Corrective scope is the already-approved Vocabulary-first contract: idempotent automatic provisioning, five named functional blocks, shared live domain state, protected editor interactions, Draft/Publish lifecycle, and preservation of any existing owner-authored content. Graph remains gated until Vocabulary review.
- No production migration, production data mutation, merge, deployment or production test is authorized by this follow-up.
- Git attribution: The Grand Prophet.


## 2027-01-01 — Owner-approved Hybrid architecture (Option C)

**Architecture decision: Approved. Documentation update: in progress on docs/building-hybrid-architecture. Implementation: not started by this documentation change.**

The owner selected Option C — Hybrid. Drafts clone and independently own the complete Page component tree and mutable component-instance configuration. Functional asset type/implementation references use a shared code-owned Functional Asset Registry. Registry definitions are shared implementation metadata, never shared mutable Page layout or component-instance state.

The same registered implementation and renderer contract serve Published rendering and editor Canvas preview. Editor mode disables domain mutations while allowing layout editing. Existing domain/application state remains outside Page layout persistence. Draft/Published snapshots are isolated; Draft creation clones the active Published snapshot, and existing Drafts reopen unchanged. Registry compatibility/versioning, idempotent approved Vocabulary/Graph provisioning and transactional legacy conversion are part of the architecture contract.

Vocabulary remains the first implementation and owner-review gate. Graph must not begin until Vocabulary is accepted. This documentation work does not claim source implementation, tests, CI, merge, deployment or production testing, and does not authorize production operations.

See Owner Decisions and technical specification 15, Section 14, for the normative contract.
