# Lexigraph — UI Rework Roadmap

**Version:** 1.0  
**Date:** 12 December 2026  
**Status:** APPROVED ROADMAP; UI-1.0 implementation preparation  
**Baseline:** `main` at `ff02851d0424b3aa430767816b51004a84735490` (PR #77 merged)

## 1. Purpose and scope

This roadmap defines a dedicated frontend redesign track for Lexigraph. Its goals are to simplify navigation, make vocabulary entry and review easier to scan, give the Graph workspace more usable screen area, separate relationship management from graph exploration, and let each user customize the visual theme.

The current frontend is React + TypeScript + Vite with CSS in `src/styles.css`. UI Rework should reuse the existing stack; no paid design tool, UI framework, or additional design-system dependency is required.

This track does not replace the Phase 2.6 engineering closeout. It does not authorize changes to linguistic semantics, AI behavior, worker execution, paid services, or production data.

## 2. Confirmed product decisions

### 2.1 Theme and design system
- Establish a semantic CSS-variable design system rather than scattering literal colors across component styles.
- Provide Dark and Light appearance modes, an Accent Color, and custom HEX color controls.
- Provide live preview and a reset-to-default action.
- Theme preferences are personal to the authenticated account.
- Keep graph relationship colors semantically distinct from the general accent palette.
- Maintain readable contrast and visible focus states. Warn about low-contrast custom combinations rather than silently changing the user's chosen colors.
- The existing dark navy appearance is the initial visual baseline until the owner approves a new default palette.
- UI-1.0 must decide and document the persistence contract before implementation. Cross-device account synchronization requires owner-scoped server persistence; browser-only storage must not be presented as cross-device sync.

### 2.2 Navigation cleanup
- Remove the retired **Import Prototype** entry and its obsolete page/state/component/styles/tests where no longer referenced.
- Keep **Import & AI Review**; it is the production import workflow.
- Keep ADMIN-only Overview and User management.
- Keep Account settings and add Appearance access.

### 2.3 Vocabulary workspace
- The library list displays only the English headword and its number of meanings.
- Do not show IPA, CEFR, Vietnamese definitions, or other metadata in the compact list row.
- Selecting an entry opens its complete Word Profile.
- Preserve all existing WordProfile, SenseNode, and SenseExample fields and CRUD operations.
- Use a clear split-view layout (library on one side, selected profile on the other), responsive to smaller screens.

### 2.4 Unified Add Vocabulary area
- Present Manual Entry and AI Batch Import inside one larger Add Vocabulary area.
- Manual Entry creates a WordProfile and its SenseNodes through the existing persistent vocabulary APIs.
- AI Batch Import continues to use the existing batch payload, AIJobs queue, and AIProposal lifecycle.
- These are presentation-level siblings, not a merged processing pipeline.
- Preserve validation, idempotency, retry/backoff visibility, proposal details, and backend-authoritative activation semantics.
- Do not add a manual approval gate or trigger additional AI/provider usage as part of the UI redesign.

### 2.5 Graph workspace and Focus Mode
- Preserve the four live statistics: **WORD PROFILES**, **MEANINGS**, **MEANING BONDS**, and **CLUSTERS**. Counts must come from the authenticated user's actual data, never hardcoded values.
- Keep the current Graph filters, node selection, Same Word Connection, graph refresh, and relationship visualization.
- Focus Mode is **Option A**: collapse the main navigation sidebar and nonessential surrounding panels, allow the graph canvas to occupy most of the viewport, and retain a clear exit/restore control.
- Focus Mode must not hide the only route to exit or make graph controls inaccessible.
- It is a layout mode, not browser Fullscreen API by default.

### 2.6 Bond Management — separate sub-tabs
The owner selected **Option B**: each bond category has its own management sub-tab, rather than one combined management screen.

Required sub-tabs:
1. **Meaning Bonds** — list, create, edit supported metadata/strength, filter, and delete existing MeaningBonds.
2. **Wordform Bonds** — list, create, edit level/evidence, filter, and delete existing WordformBonds.
3. **Directional Attributes** — inspect and edit the approved attributes on applicable MeaningBonds, including save, clear, and reverse behavior.

Antonym subtype controls belong with Meaning Bonds. Preserve existing domain constraints:
- MeaningBond types remain SIMILARITY and ANTONYM.
- Antonym Strength remains 0; subtype values remain GRADABLE, COMPLEMENTARY, and CONVERSE.
- Directional dimensions remain INTENSITY, FORMALITY, and SPECIFICITY only.
- WordformBond levels remain 1–4 for persisted user-created bonds.
- Do not change relationship meaning, direction semantics, uniqueness, ownership, or validation.

Graph remains the visual exploration surface. Bond Management is the structured record-management surface. Clusters remain a separate graph capability; this roadmap does not authorize moving or changing Cluster semantics.

## 3. Phase sequence

| Phase | Name | Main deliverable |
|---|---|---|
| UI-1.0 | Design System & Theme Foundation | Semantic tokens, theme architecture, Appearance editor and personal preference persistence contract |
| UI-1.1 | Navigation Cleanup | Remove Import Prototype; simplify navigation |
| UI-1.2 | Vocabulary Redesign | Compact headword/meaning-count library and complete Word Profile split view |
| UI-1.3 | Unified Import | One Add Vocabulary area with Manual Entry and AI Batch Import modes |
| UI-1.4 | Graph Focus Mode | Collapsible shell/panels and expanded graph canvas |
| UI-1.5 | Bond Management | Separate Meaning Bonds, Wordform Bonds, and Directional Attributes sub-tabs |
| UI-1.6 | Account & Admin UI | Consistent login, setup, Overview, User management, and account settings |
| UI-1.7 | Final QA & Documentation | Responsive, accessibility, role, regression, and documentation closeout |

Each phase is delivered in its own branch and PR. CI must finish and be reviewed on the exact PR head SHA. The owner merges; do not merge automatically.

## 4. UI-1.0 — Design System & Theme Foundation

### Goal
Create the shared visual foundation on which later UI phases can be implemented without repeating or hardcoding palette values.

### Implementation preparation
1. Inventory hardcoded color literals and existing CSS custom properties in `src/styles.css`, React components, and Graph SVG styling.
2. Define semantic tokens for page background, primary/secondary surfaces, elevated surfaces, primary/muted text, borders, accent, focus ring, and status colors.
3. Define separate semantic tokens for Graph Similarity, Antonym, Wordform, and selected-node visualization. These must remain distinguishable regardless of the chosen general accent.
4. Preserve the current dark navy appearance as the initial default while migrating components to tokens.
5. Add a theme application mechanism (e.g. root `data-theme` plus CSS custom-property overrides) with a clear typed theme model.
6. Add the Appearance editor with Dark/Light mode, accent presets, custom HEX entry, preview, reset, and validation/contrast warnings.
7. Define per-account persistence and ownership. If a new User preference field/table or API endpoint is required, inspect the current Prisma schema and API patterns first; use a minimal additive design and a new migration only if justified.
8. Do not store secrets or place user theme values in shared/global configuration.
9. Add unit/component tests for theme parsing, validation, default fallback, per-user isolation, and persistence behavior as applicable.
10. Verify that all current pages remain legible and that no existing interaction or graph relationship color semantics regress.

### Acceptance criteria
- Existing pages render using semantic tokens rather than page-specific hardcoded palette literals for shared UI surfaces.
- Dark default remains visually consistent until a new palette is explicitly selected.
- Light and Dark modes apply consistently to auth, navigation, cards, forms, tables, Vocabulary, Graph, Import, and admin views.
- Custom HEX values are validated; invalid values cannot corrupt the theme.
- Low-contrast combinations are surfaced to the user with a warning.
- Theme changes preview without mutating domain data.
- Saved theme is scoped to the authenticated account. If server persistence is implemented, API access is owner-scoped and cross-user reads/writes are tested.
- Theme fallback is safe if preferences are missing or malformed.
- No AI calls, provider setting changes, paid dependencies, or production data changes.
- Build, tests, and CI pass on the exact PR head SHA.

### Out of scope
- Redesigning individual workspace layouts (covered by UI-1.2 onward).
- Graph Focus Mode and Bond Management (UI-1.4/UI-1.5).
- Changing authentication/session semantics.
- Introducing a paid UI framework, design platform, icon subscription, or external runtime dependency.

## 5. Cross-phase invariants

- Preserve all existing backend ownership checks and ADMIN/USER permissions.
- Never use frontend filtering as a substitute for backend authorization.
- Do not remove or rename stored domain fields to simplify presentation.
- Do not alter canonical SenseNode IDs, Bond uniqueness, Cluster hierarchy, or AIProposal activation rules.
- Preserve the user's approved 24.79 L/mol chemistry preference only in relevant learning content; it has no bearing on UI implementation.
- Keep Gemini disabled unless free-tier-only eligibility and billing safety are independently confirmed.
- Do not introduce paid hosting, paid APIs, or incidental AI usage.
- Do not deploy production or apply a production migration without explicit owner authorization.

## 6. Recommended execution

1. Complete UI-1.0 design-token/theme architecture and implementation.
2. Proceed sequentially through UI-1.1 to UI-1.7, one PR per phase.
3. Run role-based and responsive regression checks throughout, not only at final closeout.
4. Keep Phase 2.6.7/2.6.8 engineering closeout tracked separately; coordinate shared files to avoid conflicting PRs.

## 7. Change history

- **12 December 2026:** Roadmap approved. Owner confirmed Bond Management Option B (separate sub-tabs by relationship category) and Graph Focus Mode Option A (collapse sidebar/nonessential panels while expanding the graph canvas).
