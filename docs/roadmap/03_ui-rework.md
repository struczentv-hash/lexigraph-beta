# UI Rework — Lexigraph 2.0.1

**Status:** COMPLETE — Phases A–F and Hotfixes #137–#142 merged  
**Version:** 2.0.1  
**Date:** 26 December 2026 (closed after PR #142 merge)  
**Documented by:** The Grand Prophet

## 1. Purpose

Lexigraph UI Rework 2.0.1 is a focused visual and interaction redesign. Its goal is to reduce visual clutter, clarify hierarchy, and give the two primary knowledge-work areas—Word and Graph—more usable space.

The approved visual direction is **D — Hybrid**:
- **Minimalist:** remove low-value decoration, redundant borders, nested cards, and repeated labels.
- **Modern SaaS:** consistent navigation, predictable controls, and clear page structure.
- **Editorial:** strong typography and content-first presentation.

This is a UI project. It must preserve existing domain semantics, data ownership, APIs, Workspace membership behavior, and AI safety gates unless a separate owner-approved change explicitly says otherwise.

## 2. Approved scope and boundaries

Only the following three areas are approved for the 2.0.1 redesign:

1. The six-item primary Navigation Bar.
2. The internal **Word** workspace.
3. The internal **Graph** workspace.

The remaining destinations—Add Word, Account, Appearance, and Admin—are named in the approved navigation structure, but their internal layouts and workflows are **not** approved for redesign in this phase. Do not use this roadmap as authorization to redesign those areas.

A shared visual foundation (tokens, typography, spacing, surfaces, and responsive rules) may be introduced where required to implement the approved Navigation, Word, and Graph scope. Do not expand that into a redesign of unapproved screens.

## 3. Approved primary Navigation Bar

Use one primary application sidebar on the **left**.

| Order | Destination | Intended responsibility |
|---|---|---|
| 1 | **Từ vựng** | Main vocabulary workspace; default destination after sign-in |
| 2 | **Map từ vựng** | The graph for the currently selected Workspace |
| 3 | **Thêm từ** | Entry point for manual entry, TSV, Vocabulary Packs, and AI workflows |
| 4 | **Tài khoản** | Account-related destination; internal redesign deferred |
| 5 | **Giao diện** | Appearance-related destination; internal redesign deferred |
| 6 | **Admin** | Admin overview and user management; visible only to ADMIN |

Navigation rules:
- USER accounts must not see the Admin destination. Backend authorization remains authoritative; hiding a navigation item is not a security boundary.
- Workspace is a selector/context control, not a seventh navigation destination.
- Bond Management, Cluster Management, and individual import methods are not top-level navigation destinations.
- Do not add new primary destinations during this phase without owner approval.
- Desktop uses the left sidebar as the persistent primary navigation. Responsive behavior must preserve access to all six destinations on narrow screens; exact mobile presentation is part of the design/QA work.

## 4. Approved Word workspace

Selecting **Từ vựng** opens one main workspace divided into two regions.

### 4.1 Compact Word List on the left
- A dedicated, relatively narrow sidebar contains the vocabulary list.
- The search field is at the top of this sidebar.
- The list displays the user's words and a clear selected state.
- The list must not consume excessive horizontal space; its width should be tuned against real WordProfile content and tested at supported viewport sizes.
- Selecting a word updates the profile area without navigating to a separate page.

### 4.2 WordProfile area on the right
- The remaining, larger area displays a reasonably complete WordProfile for the selected word.
- It should use the available width for meaningful lexical information rather than surrounding the content with unnecessary nested cards.
- The selected WordProfile changes when the user selects another item in the left list.
- The redesign must preserve the canonical WordProfile/SenseNode model: one WordProfile may contain multiple POS-specific SenseNodes. Do not split profiles by POS or change domain identity rules as a visual shortcut.

The exact ordering, grouping, and presentation of detailed WordProfile fields remain subject to the source audit and a later design specification. This approval establishes the two-region layout, not every field-level design decision.

## 5. Approved Graph workspace

The Graph workspace contains **one large graph**, determined by the currently selected Workspace. There is no separate collection of independent graphs within this page.

### 5.1 Main Graph controls

The primary Graph surface has three controls:
1. **Workspace selector:** selects the Workspace whose filtered graph is displayed.
2. **Settings button:** opens the Graph Settings Overlay described below.
3. **Focus Mode button:** enters the graph-focused layout.

The graph canvas is the dominant content area. Avoid persistent side panels that compete with it on the default Graph screen.

### 5.2 Graph Settings Overlay

The Settings button opens a complete settings/management interface as an **overlay covering the Graph**, not a Drawer, slide-out sidebar, or small dialog.

The overlay contains management areas for:
- Meaning Bonds
- Wordform Bonds
- Directional Attributes
- Clusters

Detailed management views remain inside this overlay; opening a section must not navigate to a new primary application destination. The overlay must provide a clearly visible **Quit** control that closes it and returns to the same Graph and Workspace context.

Opening and closing the overlay should preserve the graph's current interaction context where technically practical, including selected Workspace and graph selection/viewport state. Any state that cannot be preserved must be identified during implementation review rather than silently discarded.

Existing data semantics remain binding. In particular, Workspace graph visibility is filtered by included endpoints; canonical Cluster edits are shared and may affect other Workspaces. UI copy and confirmations must make global effects clear.

### 5.3 Focus Mode

Focus Mode gives the graph canvas the maximum practical viewport space by collapsing the primary navigation and nonessential surrounding UI. A visible, reliable exit control must remain available throughout Focus Mode. This is a layout mode, not a browser Fullscreen API requirement.

## 6. Visual foundation — approved direction

### 6.1 Light-first palette

The primary visual direction changes from Dark-first to **Light-first**:
- Neutral foundation for canvas, surfaces, borders, and text.
- Indigo as the proposed primary accent family.
- Semantic status colors used consistently and sparingly.
- Graph relationship colors remain distinguishable and must not be conflated with generic UI status colors.

This is a palette direction, not approval of fixed HEX values. Final tokens must be selected after inspecting the existing token inventory, checking real foreground/background pairings, and testing rendered states. Keep Dark Mode fully supported and preserve existing per-account appearance preferences and accent customization unless a separately approved change is required.

### 6.2 Visual hierarchy

- Prefer spacing, typography, alignment, and restrained surface contrast over repeated borders and nested cards.
- Remove visual elements only when they do not carry meaningful information or affordance.
- Keep primary actions, selected states, errors, and destructive actions unambiguous.
- Do not use color as the only way to communicate status or selection.
- Background images must not reduce text/control legibility. This phase may redesign the existing background controls only if needed for the approved shared visual foundation; it must not change storage quotas, retention, media providers, or incur new costs.

### 6.3 External design references

Use these references as principles, not as templates to copy:
- [Material Design 3 — Color roles](https://m3.material.io/styles/color/roles): semantic color roles and coordinated light/dark schemes.
- [Apple Human Interface Guidelines — Color](https://developer.apple.com/design/human-interface-guidelines/color/): consistent meaning for color and restrained use of accent colors.
- [Apple Human Interface Guidelines — Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles/): simplicity, useful hierarchy, and keeping important actions close.
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/): contrast, use of color, keyboard access, and other accessibility requirements.
- [Nielsen Norman Group — Aesthetic and Minimalist Design](https://www.nngroup.com/articles/aesthetic-minimalist-design/): keep information with meaningful value and avoid irrelevant interface elements.

Accessibility targets include WCAG 2.2 AA text contrast (normally 4.5:1 for regular text and 3:1 for large text), non-text contrast where applicable, visible keyboard focus, and ensuring color is not the only information cue. Verify actual composited/rendered states, including selected, hover, disabled, overlay, and background-image states.

## 7. Delivery roadmap — 2.0.1

| Milestone | Scope | Exit criteria |
|---|---|---|
| **2.0.1-A — Documentation and source audit** | Reconcile approved decisions, inspect current navigation/Word/Graph implementation and shared styles, identify regressions and scope boundaries | Owner-reviewed documentation; source inventory and audit findings recorded; no code changes in the documentation PR |
| **2.0.1-B — Design foundation** | Define semantic Light-first/Dark tokens, typography, spacing, surface hierarchy, accent behavior, and responsive foundations for approved areas | Token map and visual specification reviewed; contrast checks documented; no unapproved screen redesign |
| **2.0.1-C — Primary Navigation** | Implement the six-item left navigation and role-aware Admin visibility | USER/ADMIN navigation verified; Workspace remains context selector; responsive navigation verified |
| **2.0.1-D — Word workspace** | Implement compact searchable Word List at left and selected WordProfile in the larger right region | Selection, search, loading/empty/error states, long content, and existing WordProfile actions work without domain/API changes |
| **2.0.1-E — Graph workspace** | Implement single Workspace-selected Graph, three primary controls, full Graph Settings Overlay with Quit, and Focus Mode | Workspace filtering, Bond/Cluster management, overlay return context, focus entry/exit, and canonical/shared Cluster warnings verified |
| **2.0.1-F — Integration and acceptance** | Cross-area visual consistency, responsive/accessibility checks, regression testing, and owner acceptance | Exact-head CI passes; visual QA evidence covers supported viewports and USER/ADMIN roles; no regressions in existing data semantics |

Milestones are sequential review gates. Each implementation milestone is a separate PR unless the owner explicitly approves a different grouping. Documentation is updated before the corresponding code change. No PR is merged without owner approval.

## 8. Initial source observations and audit limits

A preliminary source inspection on the current mainline found:
- `src/App.tsx` currently models multiple internal page destinations (including overview, users, account, appearance, media, add, graph, history, workspace management, TSV import, and packs). The approved six-item navigation therefore requires a navigation/route grouping plan, not merely relabeling six existing buttons.
- `src/styles.css` currently defines a large semantic token inventory with a Dark-first root and a separate Light theme override. The redesign should audit and consolidate roles rather than append another parallel set of one-off colors.
- `src/GraphWorkspace.tsx` currently owns graph relationship and Cluster management UI. The new overlay should reorganize this existing functionality without changing API or domain behavior.

These are source-level observations, not a complete visual audit. The current document PR does not claim that rendered UI, all components, responsive behavior, accessibility, or production behavior have been fully audited. Those checks remain in 2.0.1-A and the relevant implementation acceptance gates.

## 9. Non-goals and safety boundaries

- No backend/API/schema/domain redesign.
- No change to canonical WordProfile, SenseNode, Bond, or Cluster semantics.
- No change to Workspace ownership, ALL/CUSTOM membership, or graph projection rules.
- No production migration, data backfill, deployment, or destructive operation.
- No Gemini activation, provider change, paid AI fallback, payment method, or billing change.
- No new storage provider, quota, retention policy, or media cost.
- No redesign of the internal Add Word, Account, Appearance, or Admin screens in this phase.
- Do not author the end-user Guide articles; the owner retains that responsibility.

## 10. Reusable QA method

Test relevant areas at 320×740, 390×844, 430×932, 768×1024, 1024×768, and 1440×900. Inspect horizontal overflow, clipping, control reachability, selected states, keyboard navigation, visible focus, and Workspace-specific interactions. Run keyboard-only and assistive-technology checks; measure contrast on composited rendered states; retain screenshots for visual regression. A source breakpoint or successful build is not proof of rendered behavior. Track open production and acceptance gates in [The Opened](../The_Opened.md).

Historical UI-1.0 reference only: the initial Dark Navy theme used `#0b1020`; a prior audited text color `#8a97ad` measured 5.88:1 against `#111a2d`. These are not approved 2.0.1 palette values and must not be reused without remeasurement.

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


## 11. Phase A+B+C execution record — PR #134

### Phase A — source audit completed

The source audit confirmed that the product already contains a reusable `VocabularyWorkspace` component with a searchable Word List and WordProfile detail region, but it was not connected to the signed-in application navigation. The main application shell is in `src/App.tsx`; it previously exposed many implementation-level pages as top-level sidebar entries. Workspace selection already exists in the top bar, and Workspace management is a separate page. Appearance preferences are persisted per User through the existing `/users/me/appearance` endpoint; the API stores JSON preferences without requiring a schema migration.

Key files inspected: `src/App.tsx`, `src/VocabularyWorkspace.tsx`, `src/GraphWorkspace.tsx`, `src/styles.css`, `src/appearance.ts`, `apps/api/src/users/appearance.service.ts`, `index.html`, and the existing UI roadmap. The audit identified two concrete gaps: VocabularyWorkspace was unreachable from the app shell, and the default/fallback appearance was Dark despite the approved Light-first direction.

Existing internal destinations are grouped under the six approved primary destinations rather than removed: TSV and Packs under Add; Profile & Media, Account settings, and Change history under Account; Admin overview and User management under the ADMIN-only Admin destination. Workspace management remains accessible from the Workspace selector's adjacent Manage action, so Workspace is not added as a seventh primary navigation item. Sign out remains available in the sidebar footer and is not a primary destination.

### Phase B — design foundation implemented

- Rebased the shared semantic token system so Light is the default root palette and Dark is an explicit `data-theme="dark"` override; the existing Light and Dark role values are retained rather than creating a parallel palette.
- Set the default/fallback appearance to Light with Indigo `#4f46e5` in both the frontend and existing API appearance service. This changes only the default returned for accounts without saved preferences; explicitly saved per-account Dark mode and accent values remain intact.
- Kept the existing custom accent mechanism and contrast-derived foreground, and connected the Light accent foreground token to that computed value.
- Added restrained semantic navigation tokens and responsive/focus/reduced-motion styling. No media/background storage behavior changed.

### Phase C — primary navigation implemented

- Replaced the many top-level implementation routes with exactly six primary destinations: Từ vựng, Đồ thị, Thêm từ, Tài khoản, Giao diện, and Admin.
- Admin is rendered only for ADMIN accounts; backend authorization remains unchanged and authoritative.
- Added contextual secondary links to preserve existing destinations: manual/AI entry, TSV, and Packs under Add; Profile & Media, Account settings, and Change history under Account; Overview and User management under Admin.
- Connected the existing VocabularyWorkspace to the Từ vựng destination and made it the default landing page after sign-in and sign-out reset. This exposes the existing component; field-level Word redesign remains in 2.0.1-D.
- Moved Workspace management to the Manage action next to the existing Workspace selector. The selector remains contextual and is not a primary navigation destination.

### Scope and validation boundary

PR #134 changes frontend navigation/theme code and the API's default appearance fallback only. It does not change API routes/contracts, database schema/migrations, domain behavior, Workspace membership, Graph behavior, media storage, production configuration, or AI activation. Exact-head CI run [#51771735546](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51771735546) passed on implementation commit `b94a7d589dc47c89d661e131c6c141dc24b41aff`. Manual rendered responsive/role QA and owner review remain acceptance gates; no production deployment is implied.


## 12. Owner-approved combined implementation — PR #136 (PR #135 was already closed)

**Approval:** 25 December 2026. The owner explicitly requested Phases D, E and F to be implemented continuously in PR #136, then stopped for exact-head CI verification. This is an explicit grouping exception to the normal separate-PR milestone rule.

### Phase D — Word Workspace
- Deliver the approved compact, searchable Word List on the left and selected WordProfile detail on the right.
- Keep search above the list, constrain sidebar width, and let profile content use the remaining width.
- Preserve current create/edit/delete profile and SenseNode actions, examples, ALL/CUSTOM filtering, and canonical data semantics.
- Cover loading, load failure, no selection, empty library, no search matches, and long/multiple senses.
- Prevent stale asynchronous selection responses from replacing the latest selected profile.

### Phase E — Graph Workspace
- Keep one graph determined by the active Workspace.
- Keep the Workspace selector in the application top bar; do not add a second graph selector.
- Main Graph screen exposes a Settings button and one Focus Mode button alongside the graph.
- Move graph filters, relationship toggles, Meaning Bonds, Wordform Bonds, Directional Attributes, and Cluster management into a complete overlay that covers the Graph. It is not a drawer. Include a visible Quit/close button and Escape-key dismissal.
- Preserve graph selection, selected Workspace and viewport/context as practical when opening and closing settings.
- Focus Mode must maximize the graph area and retain a visible exit button.
- Keep existing endpoint-filtered graph projection and shared canonical Cluster warning/confirmation behavior.

### Navigation label
- Rename only the primary navigation display label from **Đồ thị** to **Map từ vựng**. Preserve navigation ID `graph`, page identifier `graph`, route behavior, Workspace context and existing page title unless the UI design naturally updates its user-facing heading. No data or API change.

### Phase F — Integration & Acceptance
- Integrate the Word and Graph experiences with the six-item navigation and shared Light-first/Dark-compatible design foundation.
- Verify supported viewports: 320×740, 390×844, 430×932, 768×1024, 1024×768, 1440×900.
- Verify keyboard operation, visible focus, dialog semantics, Escape/close behavior, reduced motion, contrast and responsive overflow.
- Preserve USER/ADMIN navigation visibility, Workspace isolation, ALL/CUSTOM semantics, graph projection and existing actions.
- Run frontend/backend checks and CI; stop after the final commit and wait for exact-head CI result. No merge or production deployment in this task.

### Boundaries
No backend/API/schema/migration/domain changes, production operations, Gemini activation, paid services, payment or billing changes. Do not redesign the internal Add, Account, Appearance or Admin pages.


## 13. Vocabulary Workspace visual hotfix — PR #137

The owner supplied a mobile reference showing a compact **Word List** sidebar and a larger **Word Profile** panel with a distinct **Meanings** section. The owner identified the current post-PR #136 Vocabulary page as visually poor and authorized a focused hotfix.

Scope: improve the list sidebar, search presentation, selected word state, Word Profile hierarchy, POS metadata derived from Workspace-visible SenseNodes, and individual Meaning cards. Preserve existing search, CRUD actions, loading/error/empty states, selection race protection, ALL/CUSTOM filtering, canonical data semantics, and the approved Light-first neutral + Indigo / Dark Mode system.

No backend/API/schema/migration/domain/Graph/navigation/AI/media/production changes. Verify responsive viewports and exact-head CI; stop for owner review without merge or deployment.


## 14. Vocabulary Workspace structural hotfix — PR #138

**Owner direction:** 25 December 2026. This hotfix corrects the overall page composition; it is not merely a card-style or spacing adjustment.

### Required page hierarchy
1. A single global Search bar is the first row at the top of the Vocabulary Workspace. It filters the Word List using Headword, Vietnamese meaning, and English definition.
2. Below Search, the page is a persistent two-column workspace: Word List on the left; the selected WordProfile occupies the remaining area and is the dominant/largest region.
3. The Word List contains its heading, count, refresh action, and selectable entries. It does not contain a second Search field.
4. WordProfile is the parent content area. Its headword is the primary heading; its Senses are child sections within that profile, not sibling pages or independent peer workspaces.
5. Each Sense is displayed as an accordion. The accordion summary exposes its sequence number, POS, English definition when available, and Vietnamese meaning; expanded content exposes its attributes, examples, and existing edit/delete actions.
6. WordProfile-level information (pronunciation, lexical type, CEFR band, and profile actions) is presented after the complete Sense list, not mixed into the top header.
7. Add/edit forms and empty/loading/error states remain available without changing existing API/domain behavior.

### Responsive behavior
- Keep Word List on the left and WordProfile on the right at desktop, tablet, and mobile widths; do not stack the Word List above or below the profile.
- At narrow widths, use a compact, scrollable Word List column and allocate the majority of available width to WordProfile. Keep controls and text readable; avoid forcing a full-page horizontal scroll where a responsive minmax layout can fit.
- The global Search row spans the workspace width above both columns.

### Preservation and exclusions
Preserve the approved Light-first neutral + Indigo palette and Dark Mode, existing search semantics, CRUD actions, loading/error/empty states, asynchronous selection protection, Workspace ALL/CUSTOM filtering, canonical WordProfile/SenseNode semantics, and all API contracts. No backend/API/schema/migration/domain, Graph, navigation, AI/Gemini, media/storage, payment/billing, production configuration, or deployment changes.

### Acceptance
- Visual order is unambiguous: Search (top) → Word List (left) + WordProfile (right).
- WordProfile visibly dominates the available workspace area.
- Every Sense is an accessible accordion; keyboard operation and aria-expanded/aria-controls are correct.
- Profile-level metadata appears after the Sense list.
- Search still matches Headword, Vietnamese meaning, and English definition.
- Verify 320×740, 390×844, 430×932, 768×1024, 1024×768, and 1440×900; test Light and Dark modes.
- Exact-head CI must pass. Stop for owner review; do not merge or deploy.


### Hotfix #138 implementation record

- PR #138: [fix(ui): restructure Vocabulary Workspace around WordProfile](https://github.com/struczentv-hash/lexigraph-beta/pull/138).
- Documentation baseline commit: `9c17285b4c5c54975294d61adf4efaa5178179b6`.
- Implementation commits: `1faa7d871d703d85be34ef1b90a00264685b2f44`, `18d8b5857c17951fc6f13146559f1014ae2f6eb9`.
- Delivered the top-level global Search, permanent two-column Word List/WordProfile layout across mobile, WordProfile-contained Sense accordions, and profile metadata after the Sense list. The heading and profile editor remain in the right-hand column.
- Exact-head CI and owner review are pending. No merge or deployment.


## 15. Vocabulary WordProfile header and Sense hierarchy refinement — Hotfix #139

**Owner direction:** 26 December 2026.

### Required changes
1. Delete the bottom `Profile information` panel completely.
2. Compose the top WordProfile header from Headword, pronunciation and CEFR Band.
3. POS is a property of each SenseNode. Show its POS tag in that Sense's accordion summary; do not show an aggregated Parts of Speech list at profile level.
4. Vietnamese meaning is the primary visible text in each Sense. Increase font size, weight and contrast/emphasis. English definition remains secondary.
5. Keep Sense accordion behavior, examples, attributes and per-Sense edit/delete controls. Keep WordProfile edit/delete actions accessible from the top profile header.

### Preserve
Global Search at the top; Word List at left; WordProfile as the largest right-hand region; mobile two-column Option C; Light-first neutral + Indigo and Dark Mode; search matching, Workspace filtering, canonical data semantics and API contracts.

### Acceptance
- No bottom `Profile information` block or repeated `WORD PROFILE` label.
- Headword, pronunciation and CEFR appear together in the top header, including “Not added” / “Not assigned” fallbacks.
- Each Sense shows its own POS.
- Vietnamese meaning is clearly the dominant text in collapsed and expanded Sense views; English definition is subordinate.
- Profile edit/delete actions remain available in the header.
- No backend/schema/migration/domain changes; exact-head CI must pass; stop before merge/deployment.


## 16. WordProfile spacing and Sense alignment — Hotfix #140

**Owner direction:** 26 December 2026, based on the two supplied screenshots.

### Required changes
1. Reduce excessive vertical whitespace above the WordProfile and between its header, Meaning Layer heading and Sense list. Move the WordProfile upward by tightening the page-heading-to-profile gap and internal vertical rhythm; retain clear hierarchy.
2. Rebalance the Sense accordion summary. Sense number, POS and Vietnamese meaning should align around one shared vertical centerline with consistent spacing and balanced proportions. Avoid the current staggered/asymmetrical appearance, especially when the Vietnamese meaning wraps.
3. Vietnamese meaning remains the primary, highlighted element. Increase the scale and visual grounding of supporting Sense content: POS tag, English definition when present, example text/empty state, attributes, and edit/delete actions. They must feel grouped and attached to the Sense, not tiny or floating.
4. Expanded Sense content should use deliberate spacing and readable type sizes; empty-example messaging should not look detached from the content/action row.

### Preserve
All Hotfix #139 decisions, global Search, left Word List, dominant WordProfile, mobile Option C, Light and Navy themes, search/filtering, CRUD behavior and canonical data semantics.

### Acceptance
- No large unnecessary blank band above WordProfile or between its internal sections.
- Sense index, POS and meaning are visually balanced and centered in the collapsed summary.
- Meaning remains dominant; POS and English definition are clearly readable and aligned.
- Expanded examples, empty state and actions are grouped with balanced spacing and readable sizes.
- Verify narrow and wide layouts in Light and Navy modes; no horizontal overflow or clipped controls.
- Exact-head CI passes. Stop for owner review; do not merge or deploy.


## 17. Sense editorial hierarchy — Hotfix #141

### Required presentation
1. Sense summary order: numbered component → standalone Vietnamese meaning → right-aligned metadata group.
2. Vietnamese meaning has no pill/bubble background or enclosing border. Use a larger editorial typeface (e.g. a suitable serif stack with Vietnamese fallback), stronger weight and clear line-height. The text remains the visual anchor.
3. Group POS, WordProfile Pronunciation and WordProfile CEFR Band together at the far right, visually distinct from the meaning. Omit unavailable metadata rather than showing placeholders. Keep the metadata readable and responsive.
4. Strengthen the horizontal divider separating the WordProfile heading from the Meaning Layer and strengthen the Sense card border.
5. Keep English definition secondary and integrated below the Vietnamese meaning; preserve expanded attributes, examples and CRUD actions.

### Preserve and acceptance
Preserve prior #139/#140 changes, Search, Word List, mobile Option C, Light/Navy, filtering and data/API contracts. No backend/schema/migration/domain changes. Check desktop/tablet/mobile, long meanings, missing metadata, both themes, keyboard focus and accordion accessibility. Exact-head CI must pass. Stop for owner review; do not merge/deploy.


## 18. Graph Focus Mode takeover — Hotfix #142

### Required behavior
1. Focus Mode takes over the full viewport, including the left navigation rail and topbar; the graph must not be constrained to the page-content column.
2. Only the **Exit Focus Mode** control remains visible as application chrome. Hide the page heading, Settings, graph toolbar/title, legend and all other surrounding controls while focused.
3. Keep the graph canvas full-screen and interactive. The exit control is fixed at the top-right, keyboard accessible, and restores the standard application shell on activation.
4. Remove the current Selected Meaning / Same Word Connection panel from the normal Graph page and Focus Mode. Do not replace it in this hotfix; redesign is deferred to a future owner instruction.

### Preserve / acceptance
Preserve graph rendering, filters/settings outside Focus Mode, bonds, cluster management, Workspace projection, navigation routes and canonical data. Removing the Selected Meaning panel must not delete or mutate records. Verify desktop/mobile, focus enter/exit, keyboard use, and no navigation/topbar leakage. No backend/API/schema/migration/domain changes. Exact-head CI required; no merge/deployment without owner approval.


## 19. UI Rework 2.0.1 closure

**Closure:** 26 December 2026. The owner explicitly ended the UI Rework 2.0.1 milestone after the final Graph Focus Mode refinement.

- Phases A–C were delivered in PR #134.
- Phases D–F were delivered in PR #136.
- Vocabulary Workspace visual/structural refinements were delivered through Hotfixes #137–#141.
- Graph Focus Mode takeover and temporary Selected Meaning / Same Word Connection removal were delivered in PR #142, merged at 7cac9cb304eea6fedee92ce6a23d304a072ec7b7.
- The graph-selection-based Cluster creation control is temporarily unavailable; existing Cluster records and membership management remain available.
- UI Rework 2.0.1 is closed. New spatial interaction, coordinate layout, physics, and layout persistence belong to the separate **Lexigraph 2.0.2 — Spatial Workspace** milestone.

This closure does not imply production deployment or acceptance beyond evidence recorded in the corresponding PRs. No further 2.0.1 scope is active.
