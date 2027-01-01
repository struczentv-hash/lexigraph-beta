# 15 — Existing Page Edit Mode (CLA Phase 6)

**Status:** Application Page Adapter direction approved by the owner on 31 December 2026; implementation and acceptance are in progress under PR #199.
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

