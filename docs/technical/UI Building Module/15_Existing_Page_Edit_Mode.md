# 15 — Existing Page Edit Mode (CLA Phase 6)

**Status:** PR #197 is merged as a Navigation-Trigger-only baseline. The owner clarified the intended global Hidden UI model on 31 December 2026; corrective implementation and acceptance remain required.
**Roadmap:** Building Module Enhancement Roadmap (CLA), Phase 6
**Phase 5 baseline:** PR #196 merged; compatibility rules remain binding
**Documented by:** The Grand Prophet

## 1. Purpose

Provide one Admin-only global Edit Mode toggle that reveals Page-specific hidden edit entry points across supported application Pages. Clicking an entry point opens that Page's exact existing editable asset/Draft in the existing Shared Visual Editor.

## 2. Normal Page mode

- Each supported Page keeps its ordinary UI and normal behavior.
- Page-specific edit entry points exist in each supported Page integration but are hidden by default.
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

- Each supported Page provides a hidden UI entry point bound to that Page's stable identity and exact editable asset/Draft identity.
- The entry point must not infer its target from a label, display order or ambiguous route.
- When the global toggle is ON, the entry point appears in the relevant Page context.
- Clicking it runs the protected resolution/eligibility flow and opens the exact asset/Draft in the Shared Visual Editor.
- Navigation Triggers remain independent Page navigation records. Creating, configuring or using a Navigation Trigger is not required for Edit Mode.

## 5. Page-to-editable-asset compatibility gate

The owner's examples include application destinations such as Từ vựng and Graph. The current BuildingPage/Draft editor cannot be assumed to represent every hard-coded React route. Before an entry point is implemented for a Page, the repository must establish:

1. The Page's stable identity and supported route/context.
2. The exact structured editable asset and its existing Draft, if the Page is represented by BuildingPage data.
3. The binding between the Page-specific hidden entry point and that exact asset/Draft.
4. How the Page's normal published/rendered UI is produced from that same editable representation.
5. The supported Component/schema/reference boundaries and any protected application shell or domain behavior.

A hidden entry point alone does not make a hard-coded React Page editable. Do not convert React/DOM/screenshot output to Component JSON, flatten behavior, or create an implicit Draft. If no supported structured editable asset exists, that Page remains out of scope until a separate owner-approved representation/adapter design exists.

## 6. Existing editor and lifecycle reuse

For a Page whose exact editable asset is a supported BuildingPage with an existing Draft:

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
4. Admin opens the Page to edit (for example Từ vựng or Graph).
5. The Page's hidden edit entry point is visible.
6. Admin clicks that entry point.
7. The application resolves the exact editable asset/Draft, verifies authorization and compatibility, and opens the existing Shared Visual Editor.
8. Admin edits and saves the Draft; the published Page remains unchanged until the existing Publish action.

Turning the global toggle OFF hides all entry points again.

## 8. Required acceptance

- Toggle OFF hides Page-specific edit entry points on every supported Page without changing normal Page UI.
- Toggle ON reveals entry points across all supported Pages, not only the currently active Page.
- Global state behaves consistently while navigating between supported Pages; it is not silently reset per Page.
- Non-ADMIN accounts cannot see or use the toggle or hidden entry points; backend authorization remains authoritative.
- No Navigation Trigger is required to access an entry point.
- Each entry point resolves the exact Page and editable asset/Draft; wrong identity, missing Draft or incompatible content fails closed without mutation.
- An actionable Admin diagnostic explains incompatibility and provides a safe route to the relevant management workflow.
- Existing editor save/recovery/conflict/Preview/Publish behavior and Published Version isolation remain intact.
- Desktop and mobile browser acceptance verifies the global toggle and Page-specific controls, including no overlap with the application shell.
- Cross-Page Chromium acceptance verifies toggle ON, navigation across supported Pages, clicking the correct entry point, opening the exact editor target, saving Draft, safe exit and toggle OFF.
- Exact-head Push CI and PR CI pass on the same final commit.

## 9. Out of scope and safeguards

No arbitrary code execution, React/DOM/screenshot conversion, implicit Draft creation, new media authorization, Published Version mutation outside Publish/Rollback, production data operation, migration or deployment. Any new editable representation for hard-coded React/System Pages requires a separate technical design and owner approval.

## 10. Relationship to PR #197

PR #197 is merged and provides an ADMIN-guarded exact Page/Draft resolver plus a contextual Edit Page control that is only exposed through an in-app Navigation Trigger. That implementation is a technical baseline, but its entry mechanism does not satisfy the owner's later global Hidden UI clarification.

Do not describe the clarified Phase 6 experience as implemented until the global toggle, cross-Page visibility, Page-specific exact-target entry points and full acceptance above are implemented and verified. PR #198 records the corrected product contract; corrective implementation must follow the documentation-first workflow.

**Git attribution:** The Grand Prophet.