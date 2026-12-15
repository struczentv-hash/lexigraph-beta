# Lexigraph — UI Rework Roadmap

**Version:** 1.0  
**Date:** 15 December 2026  
**Status:** APPROVED ROADMAP; UI-1.0 core Theme Engine is merged (PR #92), and production Appearance migration/persistence is owner-verified on 13 December 2026 for Dark/Light, Save, Reload, and Logout → Login. Remaining UI-1.0 rendered, accessibility, responsive, contrast, account-isolation, and production-frontend QA remains open. UI-1.1 through UI-1.6 are merged; UI-1.7 Final QA & Documentation is in progress. PR #107's keyboard-accessibility fixes are merged and exact-head/main-push CI passed. Background image customization is a separate gated workstream.  
**Baseline:** `main` at PR #107 merge commit `7a415abb209724114b9795d4ff5ed9d3a4585f69`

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
- USER and ADMIN can manage their own personal backgrounds. In addition, ADMIN has full control to view, replace, and delete all USER-uploaded avatars and backgrounds. USER cannot alter another account's media. ADMIN may explicitly promote an image they uploaded into the public system-default library; this does not imply a general system-wide background preference override.
- Background image controls should include image positioning, sizing (Cover/Contain), opacity, blur, and a readable overlay, with live preview and reset/inherit behavior.
- Background images must not reduce text/control contrast or obscure graph relationship colors, focus indicators, or status meaning.
- **Media visibility policy is DECIDED:** system-provided default avatars/backgrounds are public-read; user-uploaded avatars are shared only with authenticated Lexigraph accounts; user-uploaded backgrounds remain owner-private. Shared avatars must not be exposed through an unauthenticated public URL.
- **Media architecture:** one private Cloudflare R2 bucket with logical System Media/User Media separation by opaque object keys and metadata; selectively public system defaults; authenticated-shared uploaded avatars; USER-private backgrounds with ADMIN full control over all USER media; presigned URLs signed by NestJS; 4 MB/image, 150 MB/account, up to five uploaded backgrounds per USER. See [Media System Technical Specification](17_MEDIA_SYSTEM_TECHNICAL_SPEC.md).
- Do not store image binaries as Base64 in Neon/PostgreSQL. Persist metadata and stable asset IDs only; keep binary objects in object storage.
- Upload security requirements: allow validated raster formats (JPEG, PNG, WebP); reject SVG and executable/ambiguous content; verify actual file content, not just extension/MIME; stream uploads with bounded memory; generate opaque object keys; authorize every read/replace/delete; prevent cross-account access; and support cleanup of orphaned objects. Apply the approved limits of 4 MB per image, 150 MB per account, and up to five uploaded backgrounds per USER. JPEG/PNG/WebP only. Safe decoded-dimension limits and EXIF metadata handling remain OPEN.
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

Both USER and ADMIN may customize their own backgrounds. ADMIN also has full control over all USER-uploaded backgrounds (view, replace, delete) and may explicitly promote an uploaded asset as a system default. USER remains restricted to their own media. The selected image must be rendered as decorative presentation only and must not replace or cover functional content.

#### Background upload and storage workstream
- **UI-1.0A — Media Storage Foundation:** implement the approved one-private-bucket architecture, logical system/user media separation, selectively public defaults, authenticated-shared avatars, ADMIN full control of USER media, presigned upload/read URLs, backend verification, quota/cost guards, and lifecycle rules. R2 provisioning remains gated on verified free-tier/billing behavior and explicit approval.
- **UI-1.0B — Background Editor and Preview:** upload/replace/remove images; configure scope, position, Cover/Contain, opacity, blur, and overlay; preview changes before saving; reset a scope to inherit.
- **UI-1.0C — Persistence, Authorization, and Safety:** persist each account's application/workspace/panel overrides; enforce owner isolation for USER actions and ADMIN full-control authorization; test invalid files, 4 MB/file and 150 MB/account limits, five-background cap, deletion/recovery lifecycle, and inheritance/fallback behavior.

Media architecture and product decisions are documented in [Media System Technical Specification](17_MEDIA_SYSTEM_TECHNICAL_SPEC.md). One R2 bucket and presigned URLs are the selected design, but R2 is not provisioned. Verify free-tier limits, request/egress costs, and billing controls; no paid plan, schema migration, or production change is authorized.

### Goal
Create the shared visual foundation on which later UI phases can be implemented without repeating or hardcoding palette values.

### UI-1.0 sequencing clarification
The core design-system/theme work and the approved background-image upload workstream are related but distinct deliverables. Do not use the same phase labels for both:
- **UI-1.0 core foundation:** semantic tokens, Dark/Light theme engine, accent/custom HEX controls, preview/reset, contrast warnings, and a documented persistence contract.
- **Background workstream UI-1.0A–UI-1.0C:** retain the meanings defined above (storage/provider decision; editor/preview; persistence/authorization/safety). These labels must not be repurposed to mean Design Tokens, Theme Engine, or Account Persistence.
- Background/media implementation is gated on provider cost/billing verification and explicit provisioning approval. The core semantic-token work can proceed independently.
- Per-account theme persistence must be designed separately from image-object storage. Browser-only persistence is not cross-device synchronization; server persistence requires owner-scoped API/schema design and a justified additive migration if needed.

### Current UI-1.0 execution status — after PR #92 (12 December 2026)
- **Core Theme Engine: IMPLEMENTED AND MERGED.** PR #92 merged at `f7287dd9b81d53d41bd9d5e94bf181519aee7398`.
- Implemented: typed Dark/Light appearance preferences; accent presets and validated custom HEX; runtime CSS theme application; Appearance settings page; live preview/reset; authenticated per-account `GET/PATCH /api/users/me/appearance`; nullable JSONB persistence on `User`.
- Exact main-push Lexigraph CI run #1012 (run ID `48980985706`) completed successfully. Prisma migration checks and application ran against the CI test database only.
- **Not verified by that CI run:** application of the appearance migration to Neon production, production deployment, or browser-rendered behavior.
- **Remaining UI-1.0 exit gates:** execute `docs/16_UI_1_0_RESPONSIVE_VISUAL_QA.md`; record screenshots and results for 320/390/430px, 768px, 1024px, and 1440px; test USER/ADMIN, Dark/Light, accent/custom HEX, keyboard/focus, assistive technology, all relevant contrast pairs and translucent compositing; verify Cloudflare production deployment for the merged main commit.
- **Background upload is separate and still gated.** UI-1.0A–UI-1.0C require an explicit provider/cost decision. No storage provider is approved, and no service with possible overage charges may be enabled without owner approval.
- Do not describe Light Mode or account preference persistence as pending implementation; they are merged. Do not close UI-1.0 until the remaining QA evidence is recorded.

### Historical source audit at PR #85 — 12 December 2026 (superseded by PR #92)
> All findings in this subsection describe the repository at the PR #85 snapshot. Statements that Appearance/theme state, preference persistence, or runtime theme support are absent are historical and were superseded by PR #92.

The following findings were verified against `main` after PR #85 merged:
- PR #80 added 27 semantic tokens; PR #81 added 8 shared-shell aliases; PR #82 added 11 form/feedback tokens; PR #83 added Graph/Vocabulary roles; PR #84 added 8 Import roles; PR #85 added 51 shared/authentication/navigation/account/admin/Cluster roles. `src/styles.css` now contains 149 root-level color tokens.
- The post-merge stylesheet scan found no non-token HEX/RGB/HSL literals in `src/styles.css`. Scans of the five main React app/workspace components found no direct HEX/RGB/HSL literals. Graph SVG elements use CSS classes; no inline color literals were found in the inspected SVG markup.
- PR #85 moves three legacy Import workspace fallback literals into dedicated fallback tokens while preserving the original values and nested var() fallback behavior. Existing Dark Navy values are preserved for migrated styles; no intended visual redesign is part of this tokenization slice.
- src/App.tsx still imports/renders PrototypeWorkspace and exposes its obsolete route/navigation entry; Appearance/theme state and preference persistence are absent. Track its removal under UI-1.1 Navigation Cleanup, not as part of tokenization.
- apps/api/prisma/schema.prisma has no appearance preference field/relation on User; no preference API route has been implemented. Account-level theme persistence therefore requires separately designed API/schema work.
- Workspace components remain separate files (GraphWorkspace.tsx, VocabularyWorkspace.tsx, ImportWorkspace.tsx) using the shared stylesheet. Preserve Graph Similarity, Antonym, Wordform, and selected-node distinctions when adding theme variants.
- wrangler.jsonc already targets Cloudflare Workers Static Assets from ./dist with SPA fallback. No hosting-platform migration is needed for UI-1.0.
- Owner-provided Cloudflare build log (12 December 2026) confirms successful Vite build, asset upload, Worker deployment, and trigger deployment for `lexigraph-beta`; deployed Version ID `8a6e7090-3f7b-434e-a14b-261557e98df3`. The log showed a Worker-name mismatch (`lexigraph-beta-frontend` in Wrangler vs `lexigraph-beta` expected by CI), so the Wrangler config is being aligned without changing the existing Worker identity. This confirms the reported deployment, but does not substitute for viewport, screen-reader, contrast, or visual-regression QA.
- The subsequent Cloudflare preview build for PR #90 initially failed at `npx wrangler preview` because the Wrangler config lacked the required top-level `previews` block. PR #90 adds `"previews": {}` and aligns the Worker name. After the fix, Cloudflare reported the preview `Deployed` on exact head `a16caa25d272b7c8560e2d61159be1b84f75e859` at `https://86cacbe6-lexigraph-beta.struczentv.workers.dev`. This verifies the PR preview only; production deployment of the merged main commit remains to be checked.
- `index.html` retains a fixed `theme-color` meta value of `#0b1020`; synchronize it when runtime theme switching is implemented.
- PR #84 merged as 87674da1ea89a4efc3d71214bc43c1a11ff47d4f; Lexigraph CI passed on exact head SHA 63819b946d9f17c34b6fb2e1f62db1eddc674ad and Netlify Deploy Preview passed.
- PR #85 merged at `afd2379d13324ad6ab6e8aed61fc9ed810c36785` from head SHA `8938dd5105353fe7c65fb0d688231473801765c0`. Exact-head Lexigraph CI and main-push Lexigraph CI passed; Netlify Deploy Preview passed. Cloudflare's PR preview reported Failed / Not deployed on the PR head; successful post-merge production deployment remains unverified.
- Light Mode, the Appearance editor, account-level theme preference persistence, and background image upload/storage are not implemented by these token-only PRs. Accessibility contrast, keyboard, responsive, and rendered visual regression checks remain required before UI-1.0 can be considered complete.

### Historical implementation preparation checklist (pre-PR #92)
> This checklist records the original implementation plan. Items concerning the Theme Engine, Appearance editor, and per-account theme persistence were implemented in PR #92; do not treat them as outstanding work. Background upload items remain gated as separately defined above.

1. The initial source-literal inventory is complete for `src/styles.css` and the five main React app/workspace components. The remaining UI-1.0 gate is rendered contrast/focus/keyboard/responsive and visual regression verification; record results before beginning theme switching.
2. Define semantic tokens for page background, primary/secondary surfaces, elevated surfaces, primary/muted text, borders, accent, focus ring, and status colors.
3. Define separate semantic tokens for Graph Similarity, Antonym, Wordform, and selected-node visualization. These must remain distinguishable regardless of the chosen general accent.
4. Preserve the current dark navy appearance as the initial default while migrating components to tokens.
5. Add a theme application mechanism (e.g. root `data-theme` plus CSS custom-property overrides) with a clear typed theme model.
6. Add the Appearance editor with Dark/Light mode, accent presets, custom HEX entry, preview, reset, and validation/contrast warnings.
7. Define per-account persistence and ownership for theme values and background-image references. If a new User preference field/table or API endpoint is required, inspect the current Prisma schema and API patterns first; use a minimal additive design and a new migration only if justified.
8. Implement the approved three-level background inheritance model (application → workspace → panel/card) with explicit reset/inherit behavior.
9. Complete UI-1.0A–UI-1.0C only after R2 free-tier/request/egress and billing verification, read-budget protection, restore-request SLA, and explicit provisioning approval. The architecture is selected, but no bucket or paid usage is authorized.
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

1. Complete and document the remaining UI-1.0 contrast/focus, keyboard, assistive-technology, responsive, rendered visual-regression, and Cloudflare production deployment verification. Light Mode and per-account Appearance persistence are already implemented in PR #92; QA is the remaining core-theme gate.
2. Keep background upload/storage under UI-1.0A–UI-1.0C; do not select or enable a provider until cost, quotas, overage behavior, authorization, and deletion are documented and explicitly approved.
3. Proceed sequentially through UI-1.1 to UI-1.7 after the UI-1.0 exit criteria are evidenced.
4. Run role-based and responsive regression checks throughout, not only at final closeout.
5. Keep Phase 2.6.7/2.6.8 engineering closeout tracked separately; coordinate shared files to avoid conflicting PRs.

## 6.0 Responsive & Visual QA protocol

A repeatable manual viewport, keyboard, contrast, visual-regression, and deployment checklist is maintained in `docs/16_UI_1_0_RESPONSIVE_VISUAL_QA.md`. It defines 320/390/430px phone, 768px tablet, 1024px small-laptop, and 1440px desktop checks; USER/ADMIN coverage; workspace-specific checks; and explicit UI-1.0 exit criteria.

The checklist is a test plan, not evidence that those tests have passed. Browser-rendered screenshots, assistive-technology results, composited contrast measurements, and Cloudflare production deployment evidence must be recorded before UI-1.0 closes.

## 6.1 Preliminary accessibility and contrast audit — 12 December 2026

Baseline: PR #86 merge commit `77ea46bc00dae2fe53687656b89dd8edc48c3713`.

Verified source-level findings and fixes prepared in PR #87:
- Global keyboard focus indication was missing. Add a consistent `:focus-visible` outline using the semantic accent-focus token.
- Graph nodes are SVG `role="button"` controls with keyboard activation, but the old `.graph-node{outline:none}` suppressed visible focus. Add a dedicated focus stroke to each focused node.
- The Graph canvas wrapper used `role="img"` around interactive descendants. Move the accessible group label to the SVG so its interactive node controls are not nested under an image role.
- Space/Enter keyboard activation now prevents the browser's default Space scrolling behavior.
- `--color-text-placeholder` measured 3.63:1 against `--color-surface-input` (`#111a2d`), below the 4.5:1 WCAG AA target for normal text. Proposed replacement `#8a97ad` measures 5.88:1 against that same solid input surface.

Limitations and remaining verification:
- Other sampled semantic text tokens and Graph relationship colors passed 4.5:1 against the tested solid canvas/input surfaces. This sample is not a full token-pair audit.
- Alpha/translucent surfaces must be composited against their actual rendered backgrounds before contrast can be certified.
- Small Graph labels, disabled states, status text, borders, icons, and all interactive control states need complete review.
- CSS includes responsive breakpoints across the auth/admin shell, Vocabulary, Graph, and Import workspaces. Code inspection alone does not prove layouts work at target viewport sizes.
- Browser-rendered mobile/desktop checks, keyboard traversal, assistive-technology testing, screenshot-based visual regression, and Cloudflare post-merge deployment verification remain outstanding.

This preliminary audit predates PR #92. Its source-level findings remain useful historical evidence, but its sequencing restriction is superseded: Light Mode and per-account Appearance persistence are now merged. Do not mark UI-1.0 complete until the remaining rendered verification is recorded.

## 7. Change history

- **12 December 2026:** PR #92 merged at `f7287dd9b81d53d41bd9d5e94bf181519aee7398`. The per-account Dark/Light Theme Engine and Appearance preferences are implemented. Main-push Lexigraph CI run #1012 passed, including migration checks against the CI test database. Neon production migration and Cloudflare production deployment are not asserted. Updated this roadmap to distinguish merged core functionality from outstanding rendered/accessibility/responsive QA and the separately gated background-storage workstream.


- **12 December 2026:** Roadmap approved. Owner confirmed Bond Management Option B (separate sub-tabs by relationship category), Graph Focus Mode Option A (collapse sidebar/nonessential panels while expanding the graph canvas), and Background Image Scope C (application-wide, per-workspace, and individual panel/card backgrounds). Added UI-1.0A–UI-1.0C upload, editor, storage, persistence, authorization, and safety workstream; no storage provider or paid service selected.

- **12 December 2026:** PR #82 merged with exact-head Lexigraph CI success. Prepared PR #83 to tokenize Graph and Vocabulary workspace colors without changing rendered values or graph relationship semantics.

- **12 December 2026:** Verified PR #83 merged at `52209521af250c7cd2b8df2b471078607bbc0bb5`; Lexigraph CI passed on exact head SHA `5c0f1f1da13197455b23c964beff797049596e2b` and Netlify Deploy Preview passed. Prepared PR #84 for Import workspace semantic color roles.


- **12 December 2026:** Recorded the User Guide's technical direction: owner-authored step-by-step content, separated into content source, renderer, and UI layers. Markdown and hybrid article/step presentation remain candidates, not final decisions; implementation is deferred.


- **12 December 2026:** PR #84 merged at `87674da1ea89a4efc3d71214bc43c1a11ff47d4f`; exact-head Lexigraph CI and Netlify Deploy Preview passed. Import workspace color roles were tokenized.
- **12 December 2026:** Prepared PR #85 to migrate the remaining shared/authentication/account/admin/Cluster color declarations into semantic tokens, preserving the existing Dark Navy values.

- **12 December 2026:** PR #85 merged at `afd2379d13324ad6ab6e8aed61fc9ed810c36785`; exact-head and main-push Lexigraph CI passed. The stylesheet now has 149 semantic color tokens with no non-token HEX/RGB/HSL literals; the main React components and Graph SVG markup were scanned. Recorded the fixed `index.html` theme-color value and outstanding visual/accessibility/deployment verification. Cloudflare's PR preview failed/not deployed; post-merge production deployment remains unverified.

- **12 December 2026:** PR #86 merged at `77ea46bc00dae2fe53687656b89dd8edc48c3713`. Began the contrast/focus audit; recorded missing global focus-visible styling, Graph SVG accessibility semantics, and a low-contrast placeholder token. PR #87 prepares targeted source-level fixes; full rendered/responsive/Cloudflare verification remains outstanding.

- **12 December 2026:** PR #87 merged at `0a158f744772dcc5ba1f1da3419229c5de32c393`; exact-head Lexigraph CI and Netlify Deploy Preview passed. Added keyboard focus indication, Graph SVG accessibility semantics, Space-key handling, and a higher-contrast placeholder token. Prepared a repeatable responsive/visual QA matrix; rendered browser and Cloudflare production checks remain outstanding.
- **12 December 2026:** PR #90 merged at `6cd068300044ab808f1ff159f0ff7b022ef35341`; exact-head Lexigraph CI and Netlify Deploy Preview passed, and Cloudflare reported the updated PR preview deployed. The production deployment of the merged main commit and manual UI QA remain outstanding.


### UI-1.0 core implementation update — 12 December 2026
- The Theme Engine implementation adds a typed Dark/Light appearance model, custom accent HEX validation, runtime CSS theme application, live preview, reset, and an Appearance page.
- Appearance preferences are stored per account through authenticated `GET/PATCH /api/users/me/appearance` endpoints. The API derives ownership from the authenticated session. The additive nullable JSONB field defaults safely to the original Dark Navy palette.
- The initial contrast indicator reports accent-to-canvas contrast against the 3:1 non-text UI indicator reference. It is not a complete WCAG audit: text-on-accent, focus, translucent compositing, all token pairs, and rendered component states still require measured verification.
- Light mode defines semantic overrides for shared shell, Vocabulary, Graph, Import, authentication, account/admin, and Cluster roles. Graph relationship colors remain distinct.
- Background upload/storage is not included. UI-1.0A–UI-1.0C remain gated until storage cost, limits, authorization, and deletion behavior are documented without authorizing paid spend.


### Production Appearance persistence update — 13 December 2026
- Render Build Command now runs `npm ci && npm run api:build && npm run api:prisma:migrate:deploy`; Start Command remains `npm run start --workspace @lexigraph/api`.
- Render logs confirm successful application of `20261212010000_user_appearance_preferences` to the Neon database and successful NestJS startup with Appearance GET/PATCH routes mapped.
- Owner confirmed Dark Mode and Light Mode work, and selected Appearance persists after Save, page Reload, and Logout → Login.
- This closes the production migration/persistence issue. It does not close the remaining UI-1.0 responsive viewport, assistive-technology, full contrast/compositing, visual regression, account-isolation, or Cloudflare production-deployment gates.


### UI-1.1 Navigation Cleanup — implementation in PR

- Remove the retired `Import Prototype` navigation item and its page state/rendering from the authenticated application shell.
- Delete the obsolete `src/PrototypeWorkspace.tsx` prototype workspace; it is not part of the supported product workflow.
- Preserve the production `Import & AI Review` navigation entry and `ImportWorkspace` behavior unchanged.
- Preserve all other workspace navigation, account/admin navigation, History, and Appearance access.
- No API, database, migration, AI provider, or production data changes.
- Completion requires exact-head CI and source review confirming no remaining import-prototype entry point.


### UI-1.2 Vocabulary Redesign — implementation in PR

- Compact library rows show only the English headword and number of meanings; do not show lexical type, IPA, CEFR, Vietnamese definitions, or other metadata in this list.
- Selecting an entry continues to show its complete Word Profile in the adjacent detail pane.
- Preserve all existing WordProfile, SenseNode, and SenseExample fields and CRUD operations.
- Preserve the responsive split view: library and profile side by side on wider screens, stacked on smaller screens. Use a single-column library list on narrow mobile widths.
- No API, database, migration, or dependency changes.
- Completion requires exact-head CI and source review of the library row and responsive split-view behavior.


## UI-1.3 Unified Import — implementation in PR
- Replace the separate Vocabulary workspace and Import & AI Review navigation entries with one **Add vocabulary** entry.
- Present **Manual entry** and **AI batch import** as two sibling tabs within the Add Vocabulary area. Make the active mode clear and ensure keyboard focus is visible.
- Manual entry retains the existing WordProfile, SenseNode, and SenseExample CRUD APIs and behavior.
- AI Batch Import retains the existing batch payload, local validation, idempotency key reuse on retry, AIJobs queue/status visibility, AIProposal detail/review, retry/backoff visibility, and backend-authoritative validation/activation.
- Keep the processing pipelines separate. This is a navigation/presentation consolidation, not a shared submission pipeline.
- Do not add a manual approval gate, trigger any additional AI/provider call, alter worker/provider configuration, or change persistence semantics.
- No API, database/schema, migration, or dependency changes.
- Completion requires exact-head CI and source review confirming both workflows still call their original APIs and preserve their lifecycle behavior.


## UI-1.4 Graph Focus Mode — implementation in PR
- Add an explicit **Focus graph** control in the Graph workspace and a persistent, clearly labelled **Exit focus mode** control while active.
- Focus mode temporarily takes over the viewport so the sidebar and surrounding application chrome are out of the way; it is not browser fullscreen.
- Expand the graph canvas to use the available viewport. Hide nonessential stats, relationship-management forms/lists, Clusters, and selected-meaning details while focused.
- Retain graph nodes, edges, meaning-type toggles, CEFR filtering, legend, refresh, and scrolling when content exceeds the viewport.
- Support narrow screens and keyboard operation; the exit control must remain visible and focusable.
- Exiting focus mode restores the normal application shell and all graph management panels without losing in-memory graph selections or filters.
- No API, database/schema, migration, dependency, provider, or production data changes.
- Completion requires exact-head CI and source review of focus entry/exit, viewport behavior, and responsive safeguards.


## 9. UI Rework delivery status — 13 December 2026
- **UI-1.1 Navigation Cleanup:** merged in PR #100.
- **UI-1.2 Vocabulary Redesign:** merged in PR #101.
- **UI-1.3 Unified Import:** merged in PR #102.
- **UI-1.4 Graph Focus Mode:** merged in PR #103 at `d5ccc26f2792377b3bda1be6a5a075b49d36aee4`; exact-head CI run #49049599261 passed.
- **UI-1.5 Bond Management:** merged in PR #104 at `355ceca345fdc43939c7cedf50a95b105f0f49b8`; exact-head CI #49050262927 and main-push CI #49052802649 passed. Meaning Bonds, Wordform Bonds, and Directional Attributes now have independent tabs.
- **UI-1.6 Account & Admin UI:** merged in PR #105 at `0ecd475b181c2e3bc22274c3ea62a8ca45d0abfa`; exact-head CI #49053578228 and main-push CI #49060160785 passed.
- **UI-1.7 Final QA & Documentation:** in progress. PR #107 merged at `7a415abb209724114b9795d4ff5ed9d3a4585f69`; exact-head CI #49071943262 and main-push CI #49075218867 passed. Source-level keyboard fixes are merged; manual rendered/accessibility/contrast/deployment evidence remains explicitly outstanding.


## 10. UI-1.6 Account & Admin UI — merged in PR #105
- Refresh first-time setup and sign-in with a responsive introduction/form composition. Preserve setup-status checks, the one-time initial ADMIN endpoint, login endpoint, refresh-token handling, error messages, and post-login routing.
- Rework ADMIN Overview into a readable account-control dashboard. Do not imply the first-page account count is a total count.
- Improve User Management with client-side search and role filtering over loaded pages, clearer account identity, loading/empty/error states, and distinct create/details/password-reset areas. Preserve pagination and all existing API endpoints.
- Reorganize Account Settings password change with clear current/new/confirmation fields and session-revocation guidance. Preserve current-password verification and forced sign-out after a successful change.
- Preserve ADMIN/USER boundaries, single-ADMIN invariant, USER-only creation, and user-owned data isolation.
- No backend/API/schema/migration/provider/dependency or production data changes.
- Completion requires exact-head CI and source review of authentication flows, ADMIN-only navigation, USER-only restrictions, pagination, password reset/change, keyboard focus, and responsive layouts.


## 11. UI-1.7 Final QA & Documentation — in progress

### Completed repository milestones
- UI-1.1 Navigation Cleanup — PR #100 merged.
- UI-1.2 Vocabulary Redesign — PR #101 merged.
- UI-1.3 Unified Import — PR #102 merged.
- UI-1.4 Graph Focus Mode — PR #103 merged.
- UI-1.5 Bond Management — PR #104 merged.
- UI-1.6 Account & Admin UI — PR #105 merged at `0ecd475b181c2e3bc22274c3ea62a8ca45d0abfa`; exact-head CI #49053578228 and main-push CI #49060160785 passed.

### UI-1.7 closeout scope
1. Reconcile this roadmap, `The Ongoing.md`, README, Development History, and the UI-1.0 QA checklist with the merged implementation.
2. Review changed UI surfaces for responsive safeguards, semantic control behavior, keyboard access, accessible names, loading/empty/error feedback, and preserved role/API boundaries.
3. Run the repository's existing frontend/backend/database checks on the exact PR head and record the result. PR #107 exact-head CI #49071943262 and merge-commit CI #49075218867 passed.
4. Fix only concrete, reproducible defects found during source review or automated checks; avoid redesigning approved product behavior in the closeout phase.
5. Keep manual evidence separate from CI evidence. A passing build does not establish rendered viewport, screen-reader, contrast/compositing, or production deployment acceptance.

### Explicitly not closed by UI-1.7 documentation
- UI-1.0 viewport matrix, rendered visual regression, keyboard/screen-reader, full contrast/compositing, and USER/ADMIN browser checks remain open until actually performed and recorded in `docs/16_UI_1_0_RESPONSIVE_VISUAL_QA.md`.
- Cloudflare production deployment must be matched to the current merged main commit; a PR preview or green GitHub CI is not production deployment evidence.
- UI-1.0A–UI-1.0C media implementation remains a separately gated workstream. The architecture and product decisions are documented, but R2 provisioning, cost/billing verification, read-budget protection, restore-request SLA, schema design, editor, and security implementation remain open.
- Do not declare the entire UI Rework complete while these gates remain open.
