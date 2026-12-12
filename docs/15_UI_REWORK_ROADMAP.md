# Lexigraph — UI Rework Roadmap

**Version:** 1.0  
**Date:** 12 December 2026  
**Status:** APPROVED ROADMAP; UI-1.0 semantic-token foundation, shared-shell, form-feedback, Graph/Vocabulary, and Import workspace token migrations merged  
**Baseline:** `main` includes PR #83 merge commit `52209521af250c7cd2b8df2b471078607bbc0bb5`; PR #84 is based on this commit and remains open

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
- **Background image customization is approved at Scope C:** users can set a background for the entire application, customize backgrounds independently for each workspace (Vocabulary, Graph, and Import), and customize individual panels/cards within those workspaces. A more specific background overrides its broader parent scope; resetting it returns to the inherited background.
- USER and ADMIN accounts can manage their own personal background images within the same ownership boundary. This approval does not grant ADMIN a system-wide default/background override; that is a separate product decision requiring explicit approval.
- Background image controls should include image positioning, sizing (Cover/Contain), opacity, blur, and a readable overlay, with live preview and reset/inherit behavior.
- Background images must not reduce text/control contrast or obscure graph relationship colors, focus indicators, or status meaning.
- Storage provider selection (including whether Cloudflare R2 is suitable) is an implementation decision gate, not yet approved. Compare free-tier limits, request/egress/storage costs, access control, operational complexity, and deletion behavior before selecting a provider. Do not incur costs or upgrade services without explicit approval.
- Do not store image binaries as Base64 in Neon/PostgreSQL. Store image objects in an approved object-storage service and persist only owner-scoped metadata/object keys in the database, if server-side persistence is selected.
- Upload security requirements: allow only validated raster formats (JPEG, PNG, WebP); reject SVG and executable/ambiguous content; verify actual file content as well as declared MIME type; enforce file-size, dimension, and per-account count limits; generate safe object keys; authorize every read/replace/delete; prevent cross-account access; and support deletion of both metadata and stored objects.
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

## 2.7 User Guide — technical organization (discussion record)

The owner will author the Guide personally in a step-by-step teaching style. The implementation should make that content easy to navigate and read without taking authorship away from the owner.

### Architecture boundaries
1. **Guide Content:** owner-authored, version-controlled source files, kept separate from developer docs and development history.
2. **Guide Renderer:** reads the structured source and renders consistent steps, media, and callouts. It should not contain the guide's instructional prose as hardcoded application UI.
3. **Guide UI:** provides the user-facing navigation and reading experience, independently of the content source.

### Content model — candidate, not yet approved
- Markdown files in a dedicated user-guide directory are a candidate because they are easy to edit, review, diff, and version through Git.
- A step may contain a heading, concise instruction text, optional image, and optional Tip/Warning/Example callout.
- The exact Markdown extension, metadata/frontmatter, image conventions, and authoring workflow remain undecided.
- A future renderer may support both a complete scrollable article and one-step-at-a-time presentation. This hybrid is a design candidate only; the owner has not selected the final presentation mode.

### Guide experience — requirements and open decisions
- The Guide should be approachable, responsive, and step-by-step.
- It must document shipped behavior only and be updated alongside the UI/features it explains.
- USER/ADMIN visibility and any role-specific content must respect existing authorization boundaries; the exact section structure remains open.
- Search, topic navigation/TOC, Previous/Next, progress indication, contextual help, and an in-app visual editor are possible capabilities, not approved scope.
- No Guide UI, renderer, article prose, database/API work, or new dependency is authorized by this discussion record.

### Explicitly deferred
Before implementation, decide the source format and authoring workflow, step schema, image handling, navigation/presentation model, role-based visibility, and whether any interactive walkthrough is required.

## 3. Phase sequence

| Phase | Name | Main deliverable |
|---|---|---|
| UI-1.0 | Design System & Theme Foundation | Semantic tokens, theme architecture, Appearance editor, personal preference persistence, and background image customization foundation |
| UI-1.1 | Navigation Cleanup | Remove Import Prototype; simplify navigation |
| UI-1.2 | Vocabulary Redesign | Compact headword/meaning-count library and complete Word Profile split view |
| UI-1.3 | Unified Import | One Add Vocabulary area with Manual Entry and AI Batch Import modes |
| UI-1.4 | Graph Focus Mode | Collapsible shell/panels and expanded graph canvas |
| UI-1.5 | Bond Management | Separate Meaning Bonds, Wordform Bonds, and Directional Attributes sub-tabs |
| UI-1.6 | Account & Admin UI | Consistent login, setup, Overview, User management, and account settings |
| UI-1.7 | Final QA & Documentation | Responsive, accessibility, role, regression, and documentation closeout |

Each phase is delivered in its own branch and PR. CI must finish and be reviewed on the exact PR head SHA. The owner merges; do not merge automatically.

## 4. UI-1.0 — Design System & Theme Foundation

### Approved background-image scope — Option C
The owner selected **Option C**. Background customization is available at three nested levels:
1. **Application-wide:** one personal background applied across the full application.
2. **Workspace-specific:** independent backgrounds for Vocabulary, Graph, and Import; each can override the application-wide background.
3. **Panel/card-specific:** individual panels or cards can override their workspace background.

Resolution order is panel/card → workspace → application-wide → default theme. A reset at any level removes that override and inherits from the next broader level. The Appearance UI must make the active inheritance source understandable.

Both USER and ADMIN may customize backgrounds for their own account. ADMIN does not receive a system-wide default/background override under this approval; any shared default policy requires a separate explicit decision. The selected image must be rendered as decorative presentation only and must not replace or cover functional content.

#### Background upload and storage workstream
- **UI-1.0A — Upload and Storage Foundation:** inspect supported storage options and their actual costs/limits; select a provider only after documenting the decision; define upload/API contracts, owner-scoped metadata, object lifecycle, quotas, and deletion behavior.
- **UI-1.0B — Background Editor and Preview:** upload/replace/remove images; configure scope, position, Cover/Contain, opacity, blur, and overlay; preview changes before saving; reset a scope to inherit.
- **UI-1.0C — Persistence, Authorization, and Safety:** persist each account's application/workspace/panel overrides; enforce owner isolation for metadata and objects; test USER/ADMIN parity, invalid files, limits, deletion, and inheritance/fallback behavior.

No storage vendor, paid plan, quota value, or production migration is approved by the scope selection alone. Decide whether database changes are necessary only after inspecting the existing schema and persistence patterns.

### Goal
Create the shared visual foundation on which later UI phases can be implemented without repeating or hardcoding palette values.

### UI-1.0 sequencing clarification
The core design-system/theme work and the approved background-image upload workstream are related but distinct deliverables. Do not use the same phase labels for both:
- **UI-1.0 core foundation:** semantic tokens, Dark/Light theme engine, accent/custom HEX controls, preview/reset, contrast warnings, and a documented persistence contract.
- **Background workstream UI-1.0A–UI-1.0C:** retain the meanings defined above (storage/provider decision; editor/preview; persistence/authorization/safety). These labels must not be repurposed to mean Design Tokens, Theme Engine, or Account Persistence.
- Background upload implementation is gated on a documented provider/cost decision. The core semantic-token work can proceed without choosing a storage provider.
- Per-account theme persistence must be designed separately from image-object storage. Browser-only persistence is not cross-device synchronization; server persistence requires owner-scoped API/schema design and a justified additive migration if needed.

### Next UI-1.0 execution slice
After PR #84 is merged, continue the semantic-token migration across remaining shared, authentication, navigation, admin, and Cluster/global styling. Audit each selector's meaning before choosing a token; preserve the existing Dark Navy values and distinct Graph relationship colors. Re-count non-token literals after each slice. Do not begin Light Mode, the Appearance editor, or account-level persistence until the remaining color-role coverage has been reviewed.

### Source audit and implementation status — 12 December 2026
The following findings were verified against the current `main` after PR #82 and the Graph/Vocabulary token migration:
- PR #80 added 27 semantic tokens; PR #81 added 8 shared-shell aliases; PR #82 added 11 form/feedback tokens; PR #83 added Graph/Vocabulary roles; PR #84 adds Import workspace roles. All migrated values preserve the existing Dark Navy appearance. The current stylesheet contains 108 HEX literals and 38 `rgb()/rgba()` calls (including token definitions); remaining literals still require context-aware migration before Light Mode can be considered complete.
- `src/App.tsx` imports and renders `PrototypeWorkspace`, exposes a `prototype` page and navigation item, and has no Appearance/theme editor or theme preference state.
- `apps/api/prisma/schema.prisma` has no appearance preference field/relation on `User`; the inspected app shell has no preference API route. Server persistence therefore needs API/schema design, not just a frontend toggle.
- Workspace components are separate files (`GraphWorkspace.tsx`, `VocabularyWorkspace.tsx`, `ImportWorkspace.tsx`) and use the shared global stylesheet. Graph relationship colors must be inventoried and preserved as semantic categories during migration.
- `wrangler.jsonc` already targets Cloudflare Workers Static Assets from `./dist` with SPA fallback. No platform migration is needed for UI-1.0.
- PR #80 corrected the document title to `Lexigraph · English Vocabulary Map`. The HTML `theme-color` meta value remains fixed to the initial Dark Navy color; update it alongside runtime theme switching, not before.
- PR #79 documentation synchronization merged as `6ba76de7fbba587af0a8753cddec9903dd3685f5`; Lexigraph CI passed on exact head SHA `0a5de7fb16f2213edef845be1300b7ed8a6378dc`. Netlify preview succeeded; Cloudflare preview failed/not deployed on that documentation commit.
- PR #80 merged as `18d8bc254df02a103d1f41e80b2eb1a4e1e823e7`; Lexigraph CI passed on exact head SHA `439bc46c7b590ab7a325b78575cfb8fe1a799b67`, and the Netlify deploy preview passed. It established 27 semantic tokens while preserving the original Dark Navy values.
- PR #81 merged as `6bd02ca73034ac3fda0d806623cab1850deb270e`; Lexigraph CI passed on exact head SHA `4d0d4e137b747a7a00bef9813f5c318f6565544c`, and Netlify Deploy Preview passed.
- PR #82 (`refactor/ui-1-0-form-feedback-tokens`) merged as `b2c9dbc31bd350059de6de98a0d9ed0797ec973d`; Lexigraph CI passed on exact PR head SHA `dbaec59bb28d93aacfa1e82e1f62db1eddc674ad`.
- PR #83 (`refactor/ui-1-0-graph-vocabulary-tokens`) merged as `52209521af250c7cd2b8df2b471078607bbc0bb5`; Lexigraph CI passed on exact PR head SHA `5c0f1f1da13197455b23c964beff797049596e2b`, and Netlify Deploy Preview passed.
- PR #84 is the next incremental slice: dedicated Import workspace color roles, preserving current rendered values; CI and preview checks remain pending.
- The token foundation remains incremental. Light Mode, complete hardcoded-color migration, Appearance editor, and persistence are not yet implemented. Build/test/accessibility/responsive visual checks remain required.


### Implementation preparation
1. Inventory hardcoded color literals and existing CSS custom properties in `src/styles.css`, React components, and Graph SVG styling; migrate repeated shared-shell roles incrementally while preserving exact rendered values.
2. Define semantic tokens for page background, primary/secondary surfaces, elevated surfaces, primary/muted text, borders, accent, focus ring, and status colors.
3. Define separate semantic tokens for Graph Similarity, Antonym, Wordform, and selected-node visualization. These must remain distinguishable regardless of the chosen general accent.
4. Preserve the current dark navy appearance as the initial default while migrating components to tokens.
5. Add a theme application mechanism (e.g. root `data-theme` plus CSS custom-property overrides) with a clear typed theme model.
6. Add the Appearance editor with Dark/Light mode, accent presets, custom HEX entry, preview, reset, and validation/contrast warnings.
7. Define per-account persistence and ownership for theme values and background-image references. If a new User preference field/table or API endpoint is required, inspect the current Prisma schema and API patterns first; use a minimal additive design and a new migration only if justified.
8. Implement the approved three-level background inheritance model (application → workspace → panel/card) with explicit reset/inherit behavior.
9. Complete UI-1.0A–UI-1.0C storage, upload, editor, persistence, authorization, and safety work only after the storage decision gate; do not assume R2 or any paid service is approved.
10. Do not store secrets or place user theme values in shared/global configuration; do not store image binaries as Base64 in the database.
11. Add unit/component/API tests for theme parsing, validation, default fallback, background inheritance, upload validation/limits, per-user isolation, deletion, and persistence behavior as applicable.
12. Verify that all current pages remain legible and that no existing interaction or graph relationship color semantics regress.

### Acceptance criteria
- Existing pages render using semantic tokens rather than page-specific hardcoded palette literals for shared UI surfaces.
- Dark default remains visually consistent until a new palette is explicitly selected.
- Light and Dark modes apply consistently to auth, navigation, cards, forms, tables, Vocabulary, Graph, Import, and admin views.
- Custom HEX values are validated; invalid values cannot corrupt the theme.
- Low-contrast combinations are surfaced to the user with a warning.
- Theme and background changes preview without mutating vocabulary/graph domain data.
- Application, workspace, and panel/card backgrounds follow the approved inheritance order and can be reset independently.
- Background upload accepts only validated supported raster images, enforces documented limits, and rejects SVG/executable/ambiguous content.
- Background object reads, replacement, and deletion are owner-authorized; tests demonstrate that one account cannot access another account's image or metadata.
- Storage provider and quotas are selected only after a documented cost/limit review; no paid service or upgrade is assumed.
- Saved theme is scoped to the authenticated account. If server persistence is implemented, API access is owner-scoped and cross-user reads/writes are tested.
- Theme fallback is safe if preferences are missing or malformed.
- No AI calls, provider setting changes, paid dependencies, or production data changes.
- Build, tests, and CI pass on the exact PR head SHA.

### Out of scope
- Redesigning individual workspace layouts (covered by UI-1.2 onward); background overrides for those workspaces/panels are included in the approved UI-1.0 background workstream.
- Graph Focus Mode and Bond Management (UI-1.4/UI-1.5).
- Changing authentication/session semantics.
- Introducing a paid UI framework, design platform, icon subscription, or external runtime dependency.

## 5. Cross-phase invariants

- Preserve all existing backend ownership checks and ADMIN/USER permissions.
- Never use frontend filtering as a substitute for backend authorization.
- Do not remove or rename stored domain fields to simplify presentation.
- Do not alter canonical SenseNode IDs, Bond uniqueness, Cluster hierarchy, or AIProposal activation rules.
- Keep Gemini disabled unless free-tier-only eligibility and billing safety are independently confirmed.
- Do not introduce paid hosting, paid APIs, or incidental AI usage.
- Do not deploy production or apply a production migration without explicit owner authorization.

## 6. Recommended execution

1. Continue UI-1.0 design-token/theme architecture in incremental, testable PRs; semantic tokens now cover the foundation, shared shell, forms/feedback, and Graph/Vocabulary-specific roles.
2. Proceed sequentially through UI-1.1 to UI-1.7, one PR per phase.
3. Run role-based and responsive regression checks throughout, not only at final closeout.
4. Keep Phase 2.6.7/2.6.8 engineering closeout tracked separately; coordinate shared files to avoid conflicting PRs.

## 7. Change history

- **12 December 2026:** Roadmap approved. Owner confirmed Bond Management Option B (separate sub-tabs by relationship category), Graph Focus Mode Option A (collapse sidebar/nonessential panels while expanding the graph canvas), and Background Image Scope C (application-wide, per-workspace, and individual panel/card backgrounds). Added UI-1.0A–UI-1.0C upload, editor, storage, persistence, authorization, and safety workstream; no storage provider or paid service selected.

- **12 December 2026:** PR #82 merged with exact-head Lexigraph CI success. Prepared PR #83 to tokenize Graph and Vocabulary workspace colors without changing rendered values or graph relationship semantics.

- **12 December 2026:** Verified PR #83 merged at `52209521af250c7cd2b8df2b471078607bbc0bb5`; Lexigraph CI passed on exact head SHA `5c0f1f1da13197455b23c964beff797049596e2b` and Netlify Deploy Preview passed. Prepared PR #84 for Import workspace semantic color roles.


- **12 December 2026:** Recorded the User Guide's technical direction: owner-authored step-by-step content, separated into content source, renderer, and UI layers. Markdown and hybrid article/step presentation remain candidates, not final decisions; implementation is deferred.
