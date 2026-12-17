# UI Rework

Status: ACTIVE

## Goal
Improve navigation, vocabulary entry, graph exploration, relationship management, responsive layouts, and per-account appearance while preserving approved product semantics.

## Approved UI decisions

- **Theme and design system:** use semantic design tokens; support Dark and Light modes, accent presets, validated custom HEX colors, live preview/reset, and per-account persistence.
- **Navigation:** remove the retired Import Prototype entry. Use one unified Add Vocabulary area rather than separate Vocabulary and Import navigation destinations.
- **Vocabulary workspace:** compact library rows show the English headword and meaning count; the full Word Profile and its CRUD/details remain available in the selected profile view.
- **Add Vocabulary:** integrate vocabulary import into the larger unified entry workflow.
- **Graph Focus Mode — Option A:** collapse the main navigation sidebar and nonessential surrounding panels so the graph canvas occupies most of the viewport. Keep graph controls and selections accessible. Show a clear, visible **Exit focus mode** control for the entire time focus mode is active; the only exit route must never be hidden. This is a layout mode, not browser Fullscreen API by default.
- **Bond Management — Option B:** keep Meaning Bonds, Wordform Bonds, and Directional Attributes in separate management tabs.
- **Account and ADMIN UI:** retain role-aware account management and settings surfaces.
- **Background customization:** approved scope is Option C — application-wide, workspace-specific (Vocabulary, Graph, Import), and individual panel/card overrides. This remains a separately gated media-storage workstream; do not assume a provider is available until the selected Neon adapter is implemented and approved.
- **End-user Guide:** see [User Guide architecture — approved direction](#user-guide-architecture--approved-direction-12-december-2026).

## Milestones
- **UI-1.0:** Design system, Dark/Light theme, appearance settings/persistence, and responsive/accessibility/visual QA.
- **UI-1.1:** Navigation cleanup.
- **UI-1.2:** Vocabulary workspace redesign.
- **UI-1.3:** Unified import experience.
- **UI-1.4:** Graph Focus Mode Option A, with the navigation sidebar/nonessential panels collapsed, the graph canvas expanded, and a visible exit control retained.
- **UI-1.5:** Separate Bond management areas.
- **UI-1.6:** Account and ADMIN UI.
- **UI-1.7:** Final QA and documentation.

## Current state
UI-1.0 through UI-1.6 implementation milestones are present. The owner confirmed Dark/Light persistence across Save, Reload, and Logout → Login, and reported a general production smoke check without visible errors. These checks do not close the remaining viewport, accessibility, composited contrast, cross-account isolation, visual regression, or deployment-identity gates.

## Reusable QA method
Test relevant workspaces at 320×740, 390×844, 430×932, 768×1024, 1024×768, and 1440×900. Inspect horizontal overflow, clipping, control reachability, navigation, visible focus, and workspace-specific interactions. Run keyboard-only and assistive-technology checks; measure contrast on composited rendered states; retain screenshots for visual regression. A source breakpoint or successful build is not proof of rendered behavior. Track open gates in [The Opened](../The_Opened.md).
Historical UI-1.0 QA reference (not a statement of current canonical tokens): the initial Dark Navy theme used `#0b1020`; an audited text color `#8a97ad` measured 5.88:1 against `#111a2d`. Re-run contrast measurements against the actual composited rendered state rather than assuming these historical values satisfy every current context.


### User Guide architecture — approved direction (12 December 2026)

The owner will write and maintain the end-user Guide as clear, step-by-step instructions. AI assistants must not author the actual user-facing guide articles.

Keep three concerns separate:
1. **Guide Content:** owner-authored, version-controlled source files, separate from developer documentation and development history.
2. **Guide Renderer:** reads the source and renders consistent steps, media, and callouts. Instructional prose must not be hardcoded into application UI components.
3. **Guide UI:** provides the user-facing navigation, search, progress, and responsive reading experience independently of the content source.

Markdown in a dedicated user-guide directory is a candidate source format, not a final selection. The authoring format/editor has not been selected. A step may eventually contain a title, instruction text, optional image, and optional Tip/Warning/Example callout; the exact schema and component syntax remain undecided. The Guide must describe shipped behavior only and be updated alongside relevant product/UI changes. USER/ADMIN visibility and role-specific sections remain undecided. Search, table of contents, Previous/Next navigation, progress indication, contextual help, and article-versus-wizard presentation are candidates, not approved final UI behavior. No Guide renderer/UI, content editor, database/API work, or dependency has been authorized.

See [Owner Decisions](../Owner_Decisions.md) for the owner's authorship decision.

## End-user Guide
See [User Guide architecture — approved direction](#user-guide-architecture--approved-direction-12-december-2026) for the single source of truth on authorship and architecture.
