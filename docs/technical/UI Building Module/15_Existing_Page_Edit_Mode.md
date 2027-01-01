# 15 — Existing Page Edit Mode (CLA Phase 6)

This is a living technical specification. **Section 14 is the current authoritative Hybrid contract** and supersedes earlier PR #199/PR #201-era descriptions in Sections 1–13 wherever they require an existing Draft, prohibit cloning a missing Draft, or require parallel historical renderer implementations. Earlier sections remain as implementation history/context only for those superseded points; all other security and preservation requirements remain binding.


**Status:** PR #199 merged on 1 January 2027 as an implementation baseline. Its manual Application Page binding UX does not satisfy the owner's 1 January 2027 clarification; corrective implementation and acceptance remain required.
**Roadmap:** Building Module Enhancement Roadmap (CLA), Phase 6
**Phase 5 baseline:** PR #196 merged; compatibility rules remain binding
**Previous baseline:** PR #197 merged; its Navigation-Trigger-only entry mechanism is superseded
**Documented by:** The Grand Prophet

## 1. Purpose

Provide one Admin-only global Edit Mode toggle that reveals Page-specific hidden edit entry points across supported application Pages. Clicking an entry point opens the exact editable Page asset/Draft in the existing Shared Visual Editor.

## 2. Normal Page mode

- Each supported Page keeps its ordinary UI and normal behavior.
- Page-specific edit UI entry points are integrated into supported Page adapters and hidden by default.
- With global Edit Mode OFF, ordinary Page presentation is unchanged and hidden entry points are not rendered or exposed.
- Hidden entry points are authoring controls, not visitor-facing Page content.

## 3. Global Edit Mode toggle

- The Edit Mode menu contains one global **Show hidden UI** toggle.
- The toggle is available only to an authenticated ADMIN.
- OFF hides all Page-specific edit entry points across the application.
- ON reveals those entry points on all supported Pages, including after navigation between Từ vựng, Graph and other supported destinations.
- This is one global state, not independent per-Page switches.
- The toggle changes only edit-entry visibility. It must not mutate Page content, Drafts, Published Versions, user data or authorization.
- Ordinary USER accounts cannot enable the toggle or see/invoke hidden entry points.

## 4. Page-specific edit entry points

- Each supported Page has a stable application Page key and a registered adapter.
- The adapter binds its hidden entry point to the exact editable asset and its existing Draft; route labels, display order and ambiguous slugs are not identity.
- When the global toggle is ON, the entry point appears in the relevant Page context.
- Clicking it runs the protected resolution/eligibility flow and opens the exact asset/Draft in the Shared Visual Editor.
- Navigation Triggers remain independent Page navigation records. Creating, configuring or using a Navigation Trigger is not required for Edit Mode.

## 5. Approved Application Page Adapter direction

The owner approved the Application Page Adapter direction on 31 December 2026. Its purpose is to make existing application Pages editable without pretending that their current React trees are already BuildingPage JSON.

The adapter contract is:

1. **Stable registration:** each supported application Page is registered by a stable, code-owned key (for example, the existing Vocabulary and Graph destinations). Registration must not depend on display labels or current navigation ordering.
2. **Explicit asset binding:** each registration resolves to one exact structured editable Page asset and its existing Draft. The mapping must be deterministic and validated; no implicit Draft creation or fallback to another Page is allowed.
3. **Shared source of editable presentation:** the normal Page renderer and Shared Visual Editor must operate on the same structured editable representation for the editable regions. The application must not display one unrelated React layout while editing a disconnected BuildingPage document.
4. **Preserve domain behavior:** existing application data workflows, stateful domain controls, authorization and navigation remain functional. Any protected runtime region that is not represented by supported editable Components must be explicitly identified and kept outside editable regions; it must never be silently flattened, serialized as arbitrary code, or falsely presented as editable.
5. **Fail closed:** if a Page lacks a valid adapter, asset binding, existing Draft, supported schema or valid references, do not show a misleading edit entry point or open another asset. Provide an actionable Admin diagnostic.
6. **Reuse the editor:** supported editable regions use the existing Shared Visual Editor, Draft persistence, Undo/Redo, Preview, Publish, revision conflict and recovery behavior. Do not create a parallel editor.

### 5.1 Implementation inventory

Before enabling each Page, record its stable key, route, adapter, editable asset/Draft identity, editable region boundaries, protected runtime regions, renderer integration and acceptance tests. Vocabulary and Graph are target application destinations from the owner's examples, but each must pass the same technical compatibility gate before being marked supported. Other destinations must not be advertised as editable until their adapters and assets are implemented and verified.

### 5.2 Data and lifecycle

- Reuse the established BuildingPage / BuildingPageDraft / Published Version lifecycle wherever the adapter can safely bind to it.
- Any new schema or persistence mechanism must be justified by the adapter implementation and covered by migration, ownership, authorization, rollback and compatibility tests.
- Application Page keys must not be treated as user-owned Page UUIDs.
- Draft edits remain isolated from Published Versions until the existing Publish operation.
- Existing Image Component `src` values remain unchanged unless a separately approved media change is made.
- No production data migration, production configuration change or deployment is authorized by this implementation approval.

## 6. Existing editor and lifecycle reuse

For a Page whose adapter resolves to a supported BuildingPage with an existing Draft:

- Reuse Canvas, Layers, Properties, Component library, Undo/Redo and responsive editing.
- Resolve the exact Page UUID and its existing Draft relation; reject missing or mismatched identities.
- Keep ADMIN authorization on every resolution/read/write endpoint.
- Preserve schema/Component/Action/Data Binding/Page Link validation.
- Do not create a Draft implicitly.
- Save changes the Draft only. Existing Preview, Publish, immutable Published Version and rollback behavior remain authoritative.
- Preserve revision checks, conflict handling and local recovery.
- Preserve existing Image `src` strings unchanged; media authorization/resolution remains outside the established Phase 5 boundary.
- Do not infer runtime protection or eligibility from `isSystem`; it has no current service/UI runtime behavior.

## 7. User journey

1. Admin signs in.
2. Admin opens the Edit Mode menu.
3. Admin turns **Show hidden UI** ON.
4. Admin opens a supported application Page (for example Từ vựng or Graph).
5. That Page's hidden edit entry point is visible.
6. Admin clicks the entry point.
7. The adapter resolves the exact editable asset/Draft, verifies authorization and compatibility, and opens the existing Shared Visual Editor.
8. Admin edits and saves the Draft; the published Page remains unchanged until the existing Publish action.
9. Turning the global toggle OFF hides all entry points again.

## 8. Required acceptance

- Toggle OFF hides Page-specific edit entry points on every supported Page without changing normal Page UI.
- Toggle ON reveals entry points across all supported Pages, not only the currently active Page.
- Global state behaves consistently while navigating between supported Pages; it is not silently reset per Page.
- Non-ADMIN accounts cannot see or use the toggle or hidden entry points; backend authorization remains authoritative.
- No Navigation Trigger is required to access an entry point.
- Each adapter resolves the exact Page and editable asset/Draft; wrong identity, missing Draft or incompatible content fails closed without mutation.
- The normal renderer and editor use the same editable representation for each editable region.
- Protected runtime/domain regions remain functional and are never misrepresented as editable.
- An actionable Admin diagnostic explains incompatibility and provides a safe route to the relevant management workflow.
- Existing editor save/recovery/conflict/Preview/Publish behavior and Published Version isolation remain intact.
- Desktop and mobile browser acceptance verifies the global toggle and Page-specific controls, including no overlap with the application shell.
- Cross-Page Chromium acceptance verifies toggle ON, navigation across supported Pages, clicking the correct entry point, opening the exact editor target, saving Draft, safe exit and toggle OFF.
- Exact-head Push CI and PR CI pass on the same final commit.

## 9. Out of scope and safeguards

No arbitrary code execution, React/DOM/screenshot conversion, implicit Draft creation, new media authorization, Published Version mutation outside Publish/Rollback, production data operation or deployment. No application Page is considered supported merely because a button was added. Adapter registration, renderer integration, exact asset binding and end-to-end acceptance are all required.

## 10. Relationship to PR #197

PR #197 is merged and provides an ADMIN-guarded exact Page/Draft resolver plus a contextual Edit Page control that is only exposed through an in-app Navigation Trigger. That implementation is a technical baseline, but its entry mechanism does not satisfy the owner's global Hidden UI clarification.

PR #199 implements the approved Application Page Adapter direction and the global Hidden UI journey. Do not describe Phase 6 as complete until the global toggle, supported Page adapters, cross-Page visibility, exact-target routing, renderer/editor consistency, security and full acceptance above are implemented and verified.

**Git attribution:** The Grand Prophet.

## 5.3 PR #199 implementation increment — 1 January 2027

The first source increment in PR #199:
- Adds one Admin-only global Edit Mode menu with a **Show hidden UI** checkbox in the authenticated app shell.
- Keeps the toggle state at the App level so it remains consistent while switching application destinations; resets it when a new session is established or the user signs out.
- Gates the existing Published Building Page edit control and its Admin diagnostic/recovery UI behind the global toggle.
- Adds `createPublishedBuildingPageAdapter`, whose key derives from the immutable BuildingPage UUID. The adapter calls the existing protected `/building/pages/:id/edit-mode` resolver and constructs an editor URL only when the resolver returns the same Page UUID.
- Reuses the current PublishedPage renderer and Shared Visual Editor for the same schemaVersion 1 Building Component tree; it does not create a Draft or modify Published content.

**Current coverage boundary:** this adapter applies to existing Published Building Pages only. Vocabulary and Graph are still hard-coded React workspaces and are not registered as editable adapters. Their normal domain workflows have not been integrated into a shared structured editable representation. The existing in-app route to a custom Published Page is still reached through the current Navigation Trigger flow; therefore the no-Trigger prerequisite is not yet met. Do not mark these application destinations as supported or show them as editable until their exact structured assets, renderer integration and protected runtime boundaries are implemented and tested.

**Pending:** Admin access to supported Pages without Navigation Triggers; explicit adapter coverage for the approved application destinations; cross-Page desktop/mobile Chromium acceptance; backend mapping/authorization tests for any new adapter endpoint; and exact-final-head Push and PR CI. Phase 6 remains in progress.

## 5.4 Application destination binding and protected runtime regions

The Application Page Adapter uses `BuildingPage.applicationPageKey` as a nullable unique binding field. Only the code-owned keys `VOCABULARY` and `GRAPH` are accepted. Admins bind an existing Page from Drafts & Pages; binding is rejected unless the Page has an existing Draft, an active Published Version, and exactly one matching protected `ApplicationRegion` in both content trees. A Page cannot be bound to two application keys. Rebinding a key moves the binding without deleting the former Page or its Draft/Versions.

`ApplicationRegion` is a structured Building Component with a `regionKey` restricted to `VOCABULARY` or `GRAPH`. It is a protected runtime boundary, not a React/DOM conversion. It cannot be hidden or contain child Components. The ordinary app renderer mounts the existing domain workspace inside the region; Shared Visual Editor shows a protected placeholder for the same node and edits the surrounding Building Component tree. This preserves domain logic and avoids flattening or screenshot conversion.

Routes:
- `GET /building/application-pages` — ADMIN-only binding inventory.
- `PUT /building/application-pages/:key` — ADMIN-only bind/unbind; accepts an existing Page UUID or `null` and validates exact Draft/Published region integrity.
- `GET /building/application-pages/:key/edit-mode` — ADMIN-only exact resolver; requires the existing Draft and returns its exact Page/Draft identity.
- `GET /building/application-pages/:key` — authenticated USER/ADMIN read of the active Published Version only; Draft content is never returned by this route.

Bound Page Draft saves, Publish and rollback validate that the protected region remains exactly one and matches the bound key. A bound Page cannot create a missing Draft implicitly. The frontend rechecks that the resolver's Page UUID matches the UUID whose Published content was displayed, preventing a stale binding from opening a different Page.

When unbound, Vocabulary/Graph keep their existing React workspace. With global Hidden UI ON, Admin sees a configuration path to Drafts & Pages; once bound, the Page-specific Edit Page entry point is shown on the destination without any Navigation Trigger. Ordinary USER accounts never receive the Edit Mode menu or edit callbacks.


## 11. Authoritative owner correction — no manual Adapter or Trigger setup (1 January 2027)

This section is authoritative and supersedes earlier requirements in this document wherever they make manual Application Page Adapter configuration, ApplicationRegion authoring, or Navigation Trigger setup a prerequisite for Edit Mode.

### 11.1 Required product behavior

- Every Page has its own **Edit** button.
- Every Edit button is hidden by default.
- The global Edit Mode control is located at **/custom configuration/Edit mode**.
- The control is one Admin-only ON/OFF switch:
  - OFF: all Page Edit buttons are hidden.
  - ON: all Page Edit buttons across Pages are visible.
- The Admin navigates to the Page they want to edit and clicks that Page's Edit button.
- Clicking Edit immediately opens the editor for that exact Page. The Admin must not first configure an Adapter, bind a Page, create an ApplicationRegion, or configure a Navigation Trigger.

### 11.2 Technical interpretation

- A Page-specific Edit button is a first-class part of each Page's authoring affordance, not an entry point that appears only after a manually configured adapter binding.
- Navigation Triggers are independent navigation features and must never be a prerequisite for Edit Mode.
- Graph Adapter, Vocabulary Adapter, ApplicationRegion, and other runtime compatibility mechanisms are not concepts the Admin must understand or configure to edit a Page.
- Internal adapters may be retained or redesigned where technically necessary, but provisioning and resolution must be automatic from the Admin's perspective. An internal adapter must not create a manual setup gate or hide the Page's Edit button.
- The editor must resolve the exact Page currently being viewed. It must not silently open another Page or Draft.
- If a Page has a genuine technical incompatibility, show a clear system diagnostic and keep the Admin out of the wrong editor target; do not direct the Admin to configure Adapter infrastructure as the normal workflow.

### 11.3 Verified PR #199 mismatch

The merged PR #199 implementation currently:
- places the global Show hidden UI checkbox in the authenticated application top bar instead of /custom configuration/Edit mode;
- gates Vocabulary and Graph edit entry points on manual applicationPageKey bindings;
- requires one matching protected ApplicationRegion in both the Draft and active Published Version;
- exposes **Graph adapter is not configured** / **Configure Application Page Adapter** when Graph has no binding.

These behaviors conflict with Sections 11.1–11.2. PR #199 is merged, but Phase 6 is not complete against the current owner contract.

### 11.4 Preserved safeguards and acceptance

The correction changes the Admin experience, not the security or data-integrity requirements:
- ADMIN-only visibility and backend authorization remain mandatory.
- Each Edit button must open the exact Page's existing editable target.
- Reuse the Shared Visual Editor and existing Draft/Preview/Publish/Rollback lifecycle.
- Save Draft must not mutate the Published Version; Publish remains the explicit publication operation.
- Preserve revision/conflict handling, ownership checks, protected runtime behavior and existing Page data.
- Acceptance must prove: all Page Edit buttons hidden by default; one global switch at the specified route reveals them across Page navigation; clicking each button immediately opens its exact Page; USER cannot access editing; Draft edits do not affect Published content before Publish; and no manual Adapter or Navigation Trigger setup is required.

**Git attribution:** The Grand Prophet.

## 12. PR #201 corrective implementation baseline — 1 January 2027

PR #200 merged the documentation correction. The owner has now approved one integrated corrective implementation PR #201. This section records the repository audit and implementation constraints.

### 12.1 Audited current implementation

- The global `showHiddenUi` state is currently held by `src/App.tsx`, but the switch is rendered in the authenticated app top bar.
- `AdminCustomConfiguration` currently has Building Mode and Preview Button/PIN sections, but no dedicated Edit Mode settings destination.
- `PublishedPage` renders its Edit Page control only when supplied an eligible edit callback or diagnostic.
- Vocabulary and Graph read a Published Page only when a manually configured `applicationPageKey` binding exists. The Draft and Published content must contain a matching protected `ApplicationRegion`. When unbound, the Admin receives a manual adapter-configuration prompt.
- The Building API's main controller is protected by AuthGuard, RolesGuard and ADMIN role. Existing Page edit resolution checks Page/Draft identity and refuses a missing Draft.
- Other in-app destinations are hard-coded React workspaces and do not currently have a common structured BuildingPage/Draft identity.

### 12.2 Corrective UI contract

- The global switch belongs in the Custom Configuration → Edit Mode settings page, not the app top bar.
- OFF hides all Page Edit buttons. ON reveals the button in every Page context only for authenticated ADMIN accounts.
- USER accounts must not receive the Edit Mode control, Page Edit controls, edit callbacks or authoring resolver access.
- Each Page's button is bound to the exact current Page identity. No route-label or navigation-order identity is permitted.
- A Page button must not be conditional on a manually configured adapter, binding, ApplicationRegion or Navigation Trigger.
- If no safe existing editable asset/Draft can be resolved, clicking Edit displays a diagnostic explaining the incompatibility/missing Draft. It must not silently provision a Draft, mutate content or route to another Page.

### 12.3 Resolution and compatibility constraints

- Existing custom Published Pages resolve through their immutable BuildingPage UUID and the existing ADMIN-guarded resolver.
- Vocabulary and Graph internal compatibility resolution must be automatic and invisible to the Admin. Existing manual `applicationPageKey` setup cannot remain a user-facing prerequisite.
- Hard-coded application destinations must not be flattened from React, DOM or screenshots into arbitrary Building Components. If an exact structured editable representation does not exist, report the limitation safely.
- Existing ApplicationRegion data, if retained for internal compatibility, must remain protected and must not be exposed as an Admin configuration task. The region is excluded from the Component palette and Layers tree, cannot be selected or edited, and is rendered as a non-interactive reserved area in the Draft canvas.
- Existing Page/Draft ownership, schema/reference validation, revision checks, Shared Visual Editor, Draft-only save, Preview, Publish/Rollback and Published Version isolation remain mandatory.
- Navigation Triggers continue to be independent navigation records.

### 12.4 PR #201 acceptance gate

- Verify OFF/ON behavior across all Page contexts and navigation transitions.
- Verify only ADMIN sees the switch and every Page Edit button; USER cannot discover or invoke authoring endpoints.
- Verify every Page button targets its own Page identity; stale or missing mappings fail closed.
- Verify no manual Adapter, ApplicationRegion or Navigation Trigger setup is requested.
- Verify missing Draft/unsupported structured Page produces a clear diagnostic and no data mutation.
- Verify existing Draft editing, revision conflict/recovery, Preview, Publish/Rollback and Published isolation.
- Run exact-head Push CI and PR CI, Chromium desktop/mobile, API authorization tests and migration/schema checks if schema changes are independently justified.

**Status:** Approved scope; initial frontend implementation and regression coverage are in PR #201. Exact-head CI and Chromium acceptance remain pending. No merge or deployment is claimed.
**Git attribution:** The Grand Prophet.


## 13. Owner-approved functional Page blocks — PR #201 pivot (1 January 2027)

This section supersedes the earlier single-ApplicationRegion design for the Vocabulary and Graph application destinations. The previous region may remain as a legacy compatibility marker during conversion, but it is not the editable unit and must not remain the single monolithic runtime slot. The editor must expose multiple named functional blocks.

### 13.1 Vocabulary block inventory — first delivery

Vocabulary is the first implementation target and must be completed for owner review before Graph work begins.

| Stable block identity | Editor/Layers display name | Functional responsibility |
| --- | --- | --- |
| vocabulary-page-title | Page title | Existing page heading/title UI |
| vocabulary-word-list | Word List | Search/list presentation and existing selection interaction |
| vocabulary-word-form | Add/Edit Word form | Existing add/edit form UI and actions |
| vocabulary-selected-word | Selected Word information | Details for the currently selected WordProfile |
| vocabulary-senses | Sense list | Senses for the currently selected WordProfile |

The stable identity must not depend on display text, current ordering, or viewport. Each block must map to the corresponding existing React/domain region without cloning or reimplementing its state.

### 13.2 Graph block inventory — gated until Vocabulary review

| Stable block identity | Editor/Layers display name | Functional responsibility |
| --- | --- | --- |
| graph-page-controls | Page title and actions | Graph title and page-level action controls |
| graph-canvas | Graph canvas | Canvas and its toolbar as one functional block |
| graph-bond-management | Bond Management | Existing Bond Management UI |
| graph-clusters | Clusters | Existing Cluster UI and actions |

Do not implement or expose these Graph blocks until the Vocabulary block implementation has been presented for owner review. This ordering is an explicit delivery gate, not permission to omit Graph from the eventual architecture.

### 13.3 Canvas and Layers behavior

Every functional block:

- Appears as an independently named item on the editor Canvas and in Layers.
- Is selectable as a layout object. Selection must not activate the block's internal domain controls.
- Shows a faithful preview of its actual application UI, using the existing application renderer and live shared state. Do not replace the preview with a generic placeholder or screenshot.
- Supports layout-only move, ordering, resize/dimensions, visual style and visibility editing.
- Has independent Desktop and Mobile layout values. Editing one viewport must not unintentionally overwrite the other.
- Cannot be deleted or duplicated through Canvas, Layers, keyboard shortcuts, context menus or APIs.
- Remains present in Layers while hidden and can be made visible again from Layers.
- Coexists with ordinary Building Components such as Text and Image, which the Admin may add around or between functional blocks.

The protected behavior is the block's domain interaction while in editor mode, not the block's layout. Normal published rendering must continue to expose its ordinary controls and functionality.

### 13.4 Shared state and domain behavior

- Functional blocks are layout boundaries over existing application UI, not independent applications or duplicated state containers.
- Existing state ownership and event flow remain authoritative. Selecting a Word in Word List updates Selected Word information and Sense list without a separate synchronization mechanism or duplicated data.
- Existing add/edit, selection, graph drag/node interactions and all other current workflows remain operational in the normal Page.
- Graph full-screen mode, overlays, dialogs and modal portals must retain their existing viewport and stacking behavior after Graph is split into blocks.
- Editor selection/drag/resize gestures must not leak into application interactions, and application interactions must not accidentally move or resize a block.

### 13.5 Draft persistence must not touch transient user data

- Layout save, autosave, token refresh, resolver refresh, editor re-entry and Publish must not reset or overwrite in-progress application form input or other transient domain state.
- Keep layout persistence separate from domain/form state. The editor persists only the structured Page layout and supported ordinary Building Components; it must not serialize transient Word form values, search text, selected Word state, graph drag state or other live domain data into the Page document.
- Token refresh must renew authorization without remounting or resetting the live domain workspace. If a refresh genuinely requires a remount, preserve state through an explicit, tested state-lifecycle mechanism.
- Add regression tests for unsaved Add/Edit Word input across token refresh and layout save, and for shared selected-Word state across the Word List, Selected Word and Sense blocks.

### 13.6 Immediate Edit and automatic Page/Draft/Published provisioning

- Clicking the Vocabulary Edit button opens the Vocabulary Page editor immediately. No manual Adapter binding, ApplicationRegion setup, Navigation Trigger or Draft creation step is shown to the Admin.
- Automatically provision the exact application Page, its Draft and a default active Published version when absent. This is explicitly owner-authorized for Vocabulary and Graph only.
- Provisioning must be idempotent under concurrent requests and retries, enforce ADMIN authorization, use stable code-owned Page identities, and never create duplicates.
- Default Page content/layout must match the current application UI at Desktop and Mobile and support both Light and Dark themes.
- Provisioning must not overwrite an existing owner-authored Page, Draft, Published version or custom surrounding content. Existing records must be reconciled by stable identity and an explicit compatibility path, not by display label or route order.

### 13.7 Legacy single-ApplicationRegion conversion

For an existing Page already bound through the previous one-block ApplicationRegion model:

1. Resolve and lock the exact Page and its Draft/Published version identities.
2. Preserve the entire surrounding structured Building Component tree, including ordering, IDs, content, references and user-authored components.
3. Replace only the legacy application region with the new functional block set at the corresponding location.
4. Preserve the former region's surrounding layout intent as closely as the new multi-block structure permits; do not silently discard unsupported data.
5. Retain revision/history and ensure rollback/recovery remains possible.
6. Make conversion transactional and idempotent. On any validation failure, leave the original Page, Draft and Published version unchanged and report a diagnostic.
7. Never overwrite an existing custom Page or its surrounding content with generated defaults.

Conversion must be covered by fixtures for empty/default Pages, legacy bound Pages with surrounding Text/Image content, already-converted Pages, malformed legacy regions, and retry/concurrency cases.

### 13.8 Vocabulary-first implementation and acceptance gate

Do not begin Graph implementation until the owner has reviewed the Vocabulary result.

Vocabulary acceptance must demonstrate on a clean test database:
- Enabling Edit Mode as ADMIN and clicking Vocabulary Edit opens the editor immediately.
- All five named functional blocks appear on Canvas and Layers with faithful current-UI previews.
- Each block can be selected, moved, reordered, resized, styled and hidden/shown; hidden blocks remain restorable in Layers.
- Blocks cannot be deleted or duplicated.
- Desktop and Mobile layouts can be configured independently; Light and Dark themes remain correct.
- Ordinary Text/Image components can be added around the functional blocks.
- Selecting a Word updates the Selected Word and Sense blocks through shared state; adding/editing words still works in the real Page.
- Token refresh and layout save do not lose unsaved form input.
- Existing surrounding content survives legacy conversion.
- Draft save and Publish update the real Vocabulary Page layout while preserving domain functionality and Published Version isolation.
- Exact Page identity, ADMIN authorization, revision checks, rollback and failure atomicity pass.
- Exact-head Push CI and PR CI pass, including Chromium Desktop/Mobile coverage.

Only after owner review/acceptance of Vocabulary may Graph work begin. Graph must then pass equivalent block-level checks plus node dragging, full-screen takeover and dialog/modal regression.

### 13.9 Production boundary

This approval authorizes implementation and isolated development/test/CI provisioning or migrations as required. It does not authorize production migration, production data mutation, merge, deployment or production testing. Production operations remain blocked pending separate explicit approval.

**Git attribution:** The Grand Prophet.


## 14. Post-merge Vocabulary verification gap — 1 January 2027

### 14.1 Observed behavior

After PR #201 was merged, the owner confirmed the global ON/OFF visibility mechanism works. Clicking Edit on Vocabulary then showed that Vocabulary has no compatible structured Page asset and existing Draft; no content was changed and no Draft was created.

This is the current fail-closed behavior for an unbound application destination. It is safe with respect to data, but it does not satisfy the owner-approved Vocabulary-first Edit Mode contract.

### 14.2 Source-level cause

At verified merge commit 2f1355f2ccceb8e4be502bd9b24b9589fd47cbeb:
- The frontend reads GET /building/application-pages/VOCABULARY; a 404 is converted into the unbound state.
- The fallback Edit handler reports that no compatible structured Page asset/Draft exists.
- The backend application edit resolver looks up an existing BuildingPage by applicationPageKey, requires an existing Draft and validates exactly one matching protected ApplicationRegion.
- No automatic provisioning path exists for the owner-authorized Vocabulary Page/Draft/default Published Version.
- The merged implementation therefore still uses the legacy single-region adapter and does not implement the five-block Vocabulary design.

### 14.3 Required correction

Implement Vocabulary first, without starting Graph:
1. Add stable code-owned Vocabulary Page identity and transactional, concurrency-safe, idempotent provisioning of the Page, Draft and default active Published Version when none exists.
2. Reconcile existing records by stable identity. Never overwrite owner-authored content or surrounding Components. Convert a legacy single-region Page only through a transactional, idempotent compatibility path that preserves surrounding content, IDs, references and revision/history.
3. Represent the five approved functional blocks as first-class structured Building Components with stable IDs: vocabulary-page-title, vocabulary-word-list, vocabulary-word-form, vocabulary-selected-word, and vocabulary-senses.
4. Render faithful real UI in the normal Page and editor Canvas from the same structured block tree. Preserve one shared VocabularyWorkspace state owner; block layout operations must not serialize transient form/search/selection state.
5. Preserve existing ADMIN guards, exact Page identity, Draft revision checks, Preview, Publish/Rollback and Published isolation.
6. Add clean-database, concurrent provisioning, legacy conversion, existing custom content preservation, desktop/mobile, light/dark, block layout/visibility, shared state, transient form-state and authorization acceptance.
7. Stop after Vocabulary passes and present it for owner review. Graph remains gated.

### 14.4 Current status

- Global Edit Mode visibility toggle: owner-confirmed working after PR #201 merge.
- Vocabulary automatic Page/Draft/Published provisioning: not implemented at the merge commit.
- Five Vocabulary functional blocks: not implemented at the merge commit.
- Vocabulary Edit acceptance: failed in owner manual test with the diagnostic described above.
- Follow-up implementation branch: fix/vocabulary-page-auto-provision-and-blocks.
- No source implementation, CI pass, merge, production migration, deployment or production test is claimed by this documentation update.


## 14. Approved Page asset architecture — Hybrid (Option C, 1 January 2027)

**Architecture status:** Owner-approved. This section is authoritative for the Page/Draft/Published representation and supersedes any earlier ambiguous use of “shared assets” that could imply shared mutable component configuration.

### 14.1 Separation of code assets and Page instances

The architecture has two distinct layers:

1. **Functional Asset Registry (shared, code-owned):** stable functional asset type keys, implementation/renderer bindings, component schema, supported layout capabilities, validation, editor interaction policy and compatibility metadata. Examples include the functional asset type vocabulary-word-list and the renderer/adapter that presents its real application UI.
2. **Page component instances (version-owned, persisted):** each Page version stores its own component tree and instance configuration. A component instance references a registered asset type/version but owns its own instance ID, placement, order, layout, dimensions, style, responsive overrides, visibility and supported configuration.

The Registry is shared implementation metadata. It is **not** a shared mutable component instance, shared layout object, shared props object or shared Page tree.

### 14.2 Draft cloning and Published isolation

When an Edit request resolves the exact Page:

- If a Draft already exists, open that exact Draft without replacing it or cloning a new one.
- If no Draft exists and the Page has an active Published Version, create a Draft snapshot by deep-cloning the Published component tree and all mutable component-instance configuration. Keep stable references to registered functional asset types and their compatible implementation versions.
- For explicitly approved Vocabulary/Graph application identities, provision the Page, Draft and default Published version idempotently when absent. Do not generalize this exception to arbitrary Pages.
- Draft and Published must have independent tree nodes and independent mutable configuration, including nested child arrays and responsive/style objects. Copy-on-write is acceptable only if it guarantees equivalent isolation and no mutation can leak across versions.

A Draft save changes only the Draft snapshot. Preview reads the Draft snapshot. Publish creates/activates an immutable Published snapshot from the validated Draft and atomically activates it. Rollback activates a prior immutable Published snapshot. No renderer may use Draft-owned mutable configuration when rendering the active Published version.

### 14.3 Suggested logical document shape

The following is a conceptual contract, not an approved database schema or a demand to use these exact field names:

- Page document: stable Page identity, schema/document version and an ordered root component tree.
- Component instance: stable instance identity, registered assetType and compatible assetVersion, parent/child structure, instance configuration and responsive/visibility/layout values.
- Functional instance configuration: only serializable layout/presentation options supported by its registry definition. Domain records, credentials, live form values and transient interaction state are excluded.
- Registry definition: stable type identity, renderer implementation, schema, capabilities, validation and compatibility policy. It is not embedded as mutable implementation code in each Page document.

Existing Building Component serialization and persistence contracts remain authoritative unless a separately reviewed schema change is required. Do not introduce an unnecessary database migration merely to rename or restate this conceptual model.

### 14.4 One renderer, two execution modes

Normal Published rendering and editor Canvas preview resolve the same component tree through the same registered implementation and renderer contract:

- **Published mode:** real domain interactions are enabled and existing application behavior is preserved.
- **Editor mode:** the same real UI is rendered using the Draft's instance configuration and live shared application state, while domain-mutating controls are non-interactive. Canvas selection, drag, resize and property editing operate on the outer layout instance only.
- Editor event handling must distinguish layout gestures from application gestures. No click, keyboard or pointer event used to select/move/resize a block may accidentally trigger domain actions.
- Shared application state remains owned by the existing application workspace. For example, selecting a Word in Word List updates Selected Word and Sense list through the existing state flow. These blocks must not create duplicated or synchronized copies of that state.

### 14.5 State and persistence boundaries

Page document persistence includes component structure and supported visual/layout configuration. It excludes transient domain state such as unsaved Add/Edit Word input, search text, selected Word, active graph drag state, modal contents and other in-progress application data.

Token refresh, autosave, editor re-entry and Publish must not remount/reset the domain workspace in a way that loses transient data. Prefer stable workspace ownership outside the editable Page document; where lifecycle constraints require remounting, implement an explicit tested state-preservation mechanism. Do not solve state loss by serializing domain data into Page layout JSON.

### 14.6 Functional Asset Registry — single current implementation

- Registry type keys are stable and independent of labels, route order or display names.
- The Registry exposes one current implementation/renderer contract per functional asset type. Do not retain multiple historical renderer implementations in parallel.
- Validate stored instance configuration against the current contract before rendering, editing or publishing. If a persisted structure changes incompatibly, provide an explicit, tested migration before adopting the new structure; never silently reinterpret stored data.
- Do not introduce a database migration for implementation-only or conceptual changes that do not alter persisted structure.
- A missing or invalid asset type/configuration fails closed with a useful diagnostic. It must not fall back to another asset type, flatten React/DOM output or create an empty Draft.
- Registry implementation changes are not Page content edits. Only instance configuration changes belong in the Draft revision/history.

### 14.7 Spatial Canvas placement

The Canvas uses freeform spatial placement inspired by Canva, not a rigid sequential list. Admins can drag a component to a new position or insertion point between/around existing components. While dragging, show live guides for edges, centers and alignment with nearby components, with useful snapping. Guides must not unexpectedly reposition unrelated components. Desktop and Mobile layouts remain independently configurable. Functional blocks retain their no-delete/no-duplicate restriction.

### 14.8 Provisioning and legacy conversion

Automatic Vocabulary/Graph provisioning must be idempotent under concurrent Edit requests and retries, use stable code-owned Page identities, and preserve any existing owner-authored content. Draft creation must clone the correct active Published snapshot, never the currently rendered DOM.

For a legacy ApplicationRegion Page, convert only the legacy region to the approved functional block set. Preserve all surrounding nodes, IDs, ordering, references, layout intent and history. Perform conversion transactionally with validation before commit; any failure must leave the source Page, Draft and Published version unchanged. An already-converted Page must be a no-op on retry.

### 14.9 Architecture acceptance tests

At minimum, verify:

- Mutating a Draft's nested layout/style/responsive/visibility values cannot change Published content, including after reload and concurrent requests.
- Draft creation deep-clones the full tree and all mutable instance configuration while preserving valid Registry references.
- Save/reopen/Preview/Publish/Rollback preserve their respective snapshot boundaries and revision checks.
- Normal renderer and editor preview resolve the same registered functional implementation; editor mode blocks domain mutations but permits layout editing.
- Registry missing/version-incompatible cases fail closed with diagnostics.
- Shared domain state remains coherent across Vocabulary blocks, and transient form data survives token refresh and layout persistence.
- Provisioning and legacy conversion are idempotent, transactional and failure-atomic.

The owner-approved functional block inventory and Vocabulary-first acceptance gates in Sections 13.2–13.8 remain in force.
