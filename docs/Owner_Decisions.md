# Owner Decisions

This index records decisions explicitly stated or approved by the owner. Detailed semantics live in one authoritative document and are linked below. Use **date unknown** where the source record does not establish the decision date; do not substitute the documentation-restructure date.

## Approved

- **Date unknown — Single-ADMIN invariant.** Exactly one ADMIN account may exist; normal account creation is USER-only, and the sole ADMIN cannot be deleted or demoted. Authoritative specification: [Technical Architecture — Account model](technical/architecture.md).
- **Date unknown — Production frontend hosting.** Production uses one Cloudflare Workers Static Assets Worker. Do not redirect this project to Cloudflare Pages. Authoritative specification: [Technical Architecture — approved technology choices and deployment boundary](technical/architecture.md).
- **Date unknown — Gemini disabled / AI provider restrictions.** Production Gemini remains disabled until the owner explicitly changes that decision and free-tier/billing safety is verified. No Ollama, paid AI provider, paid fallback, or automatic paid usage. Authoritative specification: [Technical Architecture — AI integration and zero-cost protection](technical/architecture.md).
- **2026-12-12 — Gemini default model compatibility setting.** Backend default is `gemini-3.5-flash-lite`; server-side `GEMINI_MODEL` may override it. This setting does not enable Gemini or establish free-tier eligibility. Authoritative specification: [Technical Architecture — AI integration](technical/architecture.md).
- **2026-12-12 — UI Rework decisions.** The owner confirmed the UI Rework scope and its named options, including Graph Focus Mode Option A, Bond Management Option B, and Background Scope C. The full approved UI decisions and detailed behavior are maintained only in the [UI Rework roadmap](roadmap/03_ui-rework.md).
- **2026-12-16 — Media panel-key policy A.** Only `page-content` and `content-card` are valid panel keys; arbitrary/custom panel keys are rejected. Authoritative specification: [Media System — object-key namespaces and cleanup timing](features/07_media_system.md#3-object-key-namespaces-and-cleanup-timing).
- **2026-12-17 — No-payment-method policy.** Do not use services requiring a payment method, pay-as-you-go billing, automatic upgrades, paid overage, or paid add-ons. Free-tier limits must fail closed. Authoritative specification: [Media System — storage-provider selection](features/07_media_system.md#11-storage-provider-selection).
- **2026-12-17 — Neon Object Storage selected.** Neon Object Storage is the media provider under the no-payment-method policy. The provider-neutral adapter and Neon implementation are implemented; the owner configured the production API environment and later accepted the deployed Media System phase on 2026-12-24. Credentials remain server-side and must never be recorded here. The later phase-closure decision is recorded below. Authoritative specification: [Media System](features/07_media_system.md).
- **2026-12-17 — Neon transition implementation N1–N7 authorized.** Proceed through audit, abstraction, adapter, media operations, quota/egress safeguards, isolated integration tests, and migration-readiness work in sequential PRs; require CI on each exact final PR head. N8 production rollout remains subject to separate explicit approval. Authoritative roadmap: [Media System N1–N8](roadmap/04_media-system.md#provider-transition-roadmap-n1n8).
- **2026-12-24 — Media System phase closure accepted.** The owner declared the major Media System phase complete after testing the official production website and reporting no remaining bugs. PR #121's Graph background and ADMIN User Management avatar fixes are merged and deployed. This closes the owner-accepted product phase; it does not claim that the separate Neon live-QA workflow or read-only ACTIVE MediaAsset inventory was executed. Authoritative record: [Media System Roadmap](roadmap/04_media-system.md).

## 2026-12-27 — Graph layout reliability hotfix #149 approved scope

The owner requested implementation of the following Graph corrections, in priority order:

1. A pointer gesture that does not move must not create or persist a position; every persisted entry must contain finite `x` and `y`.
2. Filter Node and Cluster layout payloads to entities currently present in the active Workspace projection before saving.
3. On Workspace changes, cancel prior animation/drag work, clear old layout state, and prevent saves when the new Workspace layout failed to load.
4. Attach wheel zoom with a native non-passive listener so page scrolling is prevented only while zooming the canvas.
5. Render success/error feedback inside the Settings overlay when it is open.
6. Coalesce focus/visibility refreshes, refresh without replacing the canvas with a loading state, and avoid restarting physics when graph data is unchanged.
7. Add explicit Node unpin and layout reset controls; only an actual drag creates a manual anchor.
8. Send only changed layout entries and batch Node/Cluster upserts in the existing transactional API.

Every logic fix requires regression coverage. This is a bounded frontend/API reliability change: no Prisma schema or migration, no canonical vocabulary/relationship mutation, no paid service, no Gemini activation, no production data operation or deployment. Merge and production deployment remain owner-controlled.

## Planned

- **2026-12-12 — End-user Guide.** The owner will author and maintain the step-by-step end-user Guide personally. The Guide Content / Guide Renderer / Guide UI separation, Markdown as a candidate source, and undecided schema are documented in the [UI Rework roadmap](roadmap/03_ui-rework.md).
- **Date unknown — Similarity benchmark.** Run the offline 60-example Similarity benchmark when the owner has a laptop available. Tracking: [The Opened](The_Opened.md).
- **Date unknown — Phase 2.7.** Phase 2.7 is not approved. Do not begin it without the owner's explicit approval. See [Phase 2 roadmap](roadmap/02_phase-2_core-engines.md).

## Prohibited or awaiting approval

- **2026-12-17 — Cloudflare R2 activation prohibited.** Do not activate or provision Cloudflare R2. Authoritative specification: [Media System](features/07_media_system.md).
- **Date unknown — Production operations require separate approval.** No production migrations, production credential changes, resource provisioning, data migration, or deployment without explicit approval. Working rule: [AI Guide](AI_Guide.md).
- **2026-12-23 — Neon API deployment checkpoint (historical).** The owner-provided Render log confirmed the API deployment after Neon storage configuration. This checkpoint was superseded by the 2026-12-24 owner acceptance of the complete Media System phase; see the approved closure above and [Media System roadmap](roadmap/04_media-system.md).


## Lexigraph 2.0 — approved decisions (2026-12-24)

- **Default Workspace lifecycle.** Every User has exactly one automatically provisioned Default Workspace. Users may create additional Workspaces and rename any Workspace they own. The Default Workspace may be renamed but cannot be deleted while it remains the account default; each account must always retain exactly one. Deleting a non-default Workspace removes only its membership/settings and never canonical vocabulary.
- **Canonical Word Database.** Each User has one canonical Word Database; WordProfiles and SenseNodes are not duplicated per Workspace. One WordProfile spans all POS-specific senses of the same lexical item.
- **Multi-Workspace membership — Option C.** Adding a WordProfile to a Workspace includes all its SenseNodes by default (ALL); the user may customize the membership to a selected subset (CUSTOM). ALL includes future senses; CUSTOM does not silently include future senses. Removing Workspace membership never deletes canonical vocabulary.
- **Bulk import unknown words — Option A.** A valid unknown headword is created as a canonical WordProfile with its valid SenseNode(s) on explicit import commit, subject to preview, required-field validation, and duplicate resolution.
- **Curated Vocabulary Packs — Option 1.** Add to Workspace is the primary pack workflow. Existing canonical records are reused; missing valid records are created in the user's Word Database and referenced by Workspace membership.
- **Bulk import baseline.** TSV is the first supported format, with one row per SenseNode. Strict mapping works without Gemini; ambiguous matches require user review. No paid AI fallback is permitted.

Authoritative details and implementation boundaries: [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md). These approvals do not authorize production migrations, backfills, deployments, or Gemini activation.


## 2026-12-25 — UI Rework 2.0.1 approved scope

The owner approved a focused UI redesign, versioned as **2.0.1**, with the **D — Hybrid** visual direction (Minimalist + Modern SaaS + Editorial).

### Primary Navigation Bar
- Six top-level destinations in a left-side application sidebar: **Từ vựng**, **Đồ thị**, **Thêm từ**, **Tài khoản**, **Giao diện**, and **Admin**.
- Từ vựng is the default destination after sign-in.
- Admin is visible only to ADMIN; backend authorization remains the security boundary.
- Workspace is a context selector, not a seventh navigation destination.
- Internal redesign of Add Word, Account, Appearance, and Admin is deferred for later discussion.

### Word workspace
- One main workspace with a compact, relatively narrow Word List sidebar on the left.
- Search field at the top of the Word List.
- The larger right-hand region displays a reasonably complete WordProfile for the selected word.
- Selecting another word updates the profile in place; it does not navigate to a separate page.
- This is a presentation decision only; canonical WordProfile/SenseNode semantics remain unchanged.

### Graph workspace
- Exactly one large Graph is displayed, determined by the selected Workspace.
- The three primary controls are Workspace selector, Settings button, and Focus Mode button.
- Settings opens a complete overlay covering the Graph. It is not a Drawer, slide-out panel, or small dialog.
- The overlay contains Meaning Bonds, Wordform Bonds, Directional Attributes, and Clusters management, with deeper management views kept inside the overlay.
- A visible **Quit** control closes the overlay and returns to the same Graph/Workspace context.
- Focus Mode maximizes the graph canvas, collapses navigation/nonessential UI, and always retains a visible exit control.

### Visual direction
- Adopt a **Light-first** palette with a neutral foundation and Indigo as the proposed accent family.
- Continue supporting Dark Mode and existing per-account appearance/accent preferences.
- Exact HEX values and final semantic tokens are not yet approved; they require source audit, design-system research, and contrast testing.
- Keep existing background functionality, but do not change media quotas, storage providers, retention, or incur new costs.

### Scope boundary
Only the Navigation Bar, Word workspace, Graph workspace, and the shared visual foundation strictly required for those areas are approved in 2.0.1. The internal design of Add Word, Account, Appearance, and Admin remains deferred. No backend/domain/schema changes, production operations, Gemini activation, paid services, or billing changes are authorized by this decision.

Authoritative delivery plan: [UI Rework 2.0.1 roadmap](roadmap/03_ui-rework.md).


## 2026-12-25 — UI Rework 2.0.1 Phase D+E+F execution approval

- The owner explicitly authorized Phases D, E and F to be implemented continuously, with the work stopping after commit while exact-head CI is checked. The intended PR #135 was already closed and GitHub rejected reopening it after its branch was force-updated; the implementation is therefore delivered through PR #136.
- Rename the primary navigation display label **“Đồ thị”** to **“Map từ vựng”**. Preserve the `graph` navigation ID, internal page identifier, Workspace selection and existing graph functionality.
- All previously approved Word Workspace, Graph Settings Overlay, Focus Mode, canonical data, Workspace filtering, Cluster global-effect warnings, visual direction and security boundaries remain binding.
- This approval does not authorize merge, production deployment, production migrations, backend/domain/schema changes, Gemini activation or paid services.
- Authoritative implementation scope: [UI Rework roadmap](roadmap/03_ui-rework.md#12-owner-approved-combined-implementation--pr-135).


## 2026-12-25 — Vocabulary Workspace visual reference and Hotfix #137

The owner supplied a mobile screenshot as the structural reference for the Vocabulary page: compact Word List and search on the left, selected Word Profile on the right, and a distinct Meanings section with individually scannable meaning cards. The owner authorized a focused visual hotfix after judging the current post-PR #136 page visually poor.

This is a presentation-only refinement. Preserve Light-first neutral + Indigo, Dark Mode, existing lexical data semantics, Workspace filtering, search and all existing actions. No backend/API/schema/migration/domain or production change is authorized. Authoritative scope: [Current UI contract](technical/ui.md).


## 2026-12-25 — Vocabulary Workspace structure and interaction decisions (Hotfix #138)

The owner clarified the required Vocabulary page hierarchy and selected the following design: global Search at the top; Word List in the left column; the largest region belongs to the selected WordProfile; each Sense uses an accordion; WordProfile-level information is placed below the Sense list; Search covers Headword, Vietnamese meaning, and English definition. On mobile, keep Word List on the left and WordProfile on the right (two-column Option C), rather than stacking or collapsing the list.

These are presentation/interaction decisions only. Preserve canonical vocabulary semantics, Workspace filtering, existing actions/API contracts, Light-first neutral + Indigo, and Dark Mode. No backend/schema/migration/production changes, merge, or deployment are authorized by this design decision. Authoritative scope: [Current UI contract](technical/ui.md).


## 2026-12-26 — Vocabulary WordProfile header and Sense hierarchy refinement (Hotfix #139)

- Remove the bottom **Profile information** panel completely; there must be only one WordProfile presentation.
- Combine **Headword**, **Pronunciation**, and **CEFR Band** in the top WordProfile header.
- Show **POS only within each individual Sense**; do not aggregate POS at WordProfile level.
- Increase Vietnamese meaning font size, weight and contrast/emphasis in each Sense. Vietnamese meaning is primary; English definition is supporting content.
- Preserve global Search, left-side Word List, dominant WordProfile, mobile two-column Option C, existing actions, canonical data and Workspace filtering.

Presentation-only. No API, schema, migration, domain, AI, media, storage, payment, or production changes.


## 2026-12-26 — Vocabulary Workspace spacing and Sense alignment (Hotfix #140)

Owner review of the latest WordProfile screenshots identified three issues: excessive empty vertical space above the WordProfile / between its sections; an asymmetrical Sense summary row; and supporting content (POS, example state/content, and actions) too small and visually afloat. The next refinement must:

- Reduce unnecessary vertical gaps so the WordProfile moves upward and its header, Meaning Layer and Sense list read as one connected composition. Preserve the global page hierarchy and avoid clipping/overlap.
- Align Sense number, POS and Vietnamese meaning on a shared visual centerline with consistent sizing, spacing and responsive wrapping. The Vietnamese meaning remains the strongest element.
- Increase and anchor supporting details (POS, English definition if present, examples/empty state, attributes and actions) so they are readable and visually connected to the Sense rather than floating in excess whitespace.
- Preserve all prior Hotfix #139 decisions: no duplicate Profile Information panel; optional pronunciation/CEFR only when populated; POS per Sense; highlighted Vietnamese meaning; existing actions, global Search, left Word List, mobile Option C, both themes, canonical data and Workspace filtering.

Presentation-only. No backend/API/schema/migration/domain/Graph/navigation/AI/media/storage/payment or production changes. Documentation first; exact-head CI required; stop before merge/deployment.


## 2026-12-26 — Sense editorial hierarchy (Hotfix #141)

The owner approved the following visual direction from supplied screenshots:

- Sense row reading order: numbered component, standalone Vietnamese meaning, then a distinct right-aligned metadata group containing POS, Pronunciation and CEFR Band.
- Vietnamese meaning must not be enclosed in a pill/bubble. It should be the dominant text, larger, using an editorial/custom-feeling typeface while remaining highly legible and supporting Vietnamese glyphs.
- POS, Pronunciation and CEFR Band are visually separate from the meaning and aligned to the far right. Pronunciation and CEFR values are sourced from the existing WordProfile fields and repeated in the Sense metadata presentation; absent values are omitted.
- Strengthen the horizontal divider between WordProfile title and Sense layer and strengthen the Sense card outline so structural boundaries are clearer.
- Keep expanded details (English definition, attributes, examples and actions) readable and visually connected.

No data model or semantic changes. Presentation-only; exact-head CI and owner review required before merge/deploy.


## 2026-12-26 — Graph Focus Mode takeover (Hotfix #142)

Owner direction based on the supplied Graph screenshots:

- When Focus Mode is active, the graph must cover the entire application viewport, including the left navigation rail and topbar. They must not remain visible above, beside or behind the graph.
- The only visible application control in Focus Mode is **Exit Focus Mode**. Hide the page title/subtitle, Settings, normal graph toolbar/title, legend and other page chrome while focused. Keep the graph itself fully usable.
- Exit control remains fixed, visible, keyboard accessible and high contrast; exiting restores the normal application layout and navigation.
- Remove the current Selected Meaning / Same Word Connection panel from the Graph page entirely for now. Do not replace or redesign it; owner will provide future requirements. This is a UI removal only, not deletion of graph data or canonical relationships.
- No graph relationship semantics, selection data model, cluster data or API behavior changes.

Presentation-only. Exact-head CI required. Stop before merge/deployment.


## 2026-12-26 — Literata and temporary Graph selection UI removal

- Use Literata for Vietnamese Sense meaning typography.
- Temporarily remove the Graph Selected Meaning / Same Word Connection panel and the `Include in new Cluster` checkbox.
- Temporarily disable creating Clusters by graph selection; preserve existing Cluster records and management of existing memberships. No canonical data deletion.


## 2026-12-26 — Lexigraph 2.0.2 Spatial Workspace approved

The owner officially opened **Lexigraph 2.0.2 — Spatial Workspace** and approved the following behavior decisions for its architecture and roadmap:

1. **Automatic repositioning — Option C (hybrid):** combine relationship-based placement with physics-based movement.
2. **Cluster dragging — Option C (hybrid):** support group movement while allowing controlled internal adjustment.
3. **Unrelated Nodes — Option 2:** keep unrelated Nodes fixed unless collision risk requires movement.
4. **Physics activity — Option C:** activate physics during dragging and settling, then sleep once the layout is stable.
5. **Persistence — Option C:** save periodically during simulation and save the final state, using debouncing and safe flush behavior.
6. **Dragged-position authority — Option A:** an object manually positioned by the owner becomes a fixed anchor after drop.

**Data boundary:** Spatial positions and anchor state are presentation metadata scoped independently to each Workspace. Spatial operations must not mutate canonical WordProfiles, SenseNodes, MeaningBonds, WordformBonds, ClusterMemberships, or other semantic relationships.

**Approval boundary:** This approves the 2.0.2 milestone and the six behavior principles, and authorizes the documentation-first roadmap/architecture PR. It does not approve a specific database schema, API contract, physics constants/algorithm implementation, new dependency, production migration, data backfill, deployment, paid service, payment/billing change, or Gemini activation. Those require architecture review and any applicable separate owner approval.

Authoritative proposal: [Spatial Workspace Roadmap](roadmap/06_spatial-workspace.md) and [Spatial Workspace Architecture](technical/spatial-graph.md).


## 2026-12-26 — Spatial Workspace PR #144 implementation approval

The owner approved the following specific architecture choices for the combined Phase B + C implementation:

- **Persistence schema — Option A:** two typed tables, `WorkspaceNodePosition` and `WorkspaceClusterPosition`, storing Workspace-scoped world coordinates and fixed-anchor state. The same canonical Node or Cluster may therefore have independent positions in different Workspaces.
- **Renderer:** extend the existing React/TypeScript inline SVG implementation in `src/GraphWorkspace.tsx`. Do not switch to Cytoscape or add a dependency; Cytoscape being present in `package.json` does not make it the active renderer.
- **Camera:** implement interactive Pan/Zoom as transient client-side viewport state only. Do not persist camera transform in this PR.
- **API:** Workspace-scoped layout read and batch upsert; derive User identity from authentication, validate Workspace and entity ownership server-side, reject invalid coordinates and foreign references, and protect writes against stale revisions.
- **Scope:** combine roadmap Phase B (Workspace Layout Persistence) and Phase C (Spatial Canvas) in PR #144. Keep relationship/physics engine, animation/performance work, and full integration acceptance in later phases.

This approval authorizes code and a Prisma migration to be proposed in PR #144. It does not authorize applying any migration to production, backfilling production data, deploying, merging the PR, changing billing/services, or enabling Gemini. Layout operations must never mutate canonical lexical records, Bonds, Clusters, or ClusterMemberships.


## 2026-12-26 — Spatial Workspace Phase D+E implementation approval (PR #145)

The owner approved the combined Phase D (Relationship and Physics Engine) + Phase E (Animation and Performance) implementation in PR #145, building on the merged Phase B+C baseline in PR #144.

- **Similarity attraction:** only visible SIMILARITY MeaningBonds contribute attraction; their Strength (0–100) scales the attraction. ANTONYM Bonds remain visual/display relationships only and exert no force.
- **Wordform attraction:** visible WordformBonds may contribute a deliberately weaker attraction than Similarity Bonds; they never change canonical records.
- **Collision response:** detect overlapping spatial Node bounds and move only unanchored objects. Prefer moving the non-anchor object; if both are anchors, preserve both and tolerate/report the overlap rather than violating user placement.
- **Cluster behavior:** preserve group movement intent. Keep nested Clusters as distinct spatial objects; overlapping membership is allowed and must not be collapsed into exclusive membership. Existing anchored members remain fixed during group movement and simulation.
- **Physics lifecycle:** activate on drag/settling, use bounded time steps, velocity damping and speed limits, and sleep after stable frames. No continuous idle animation.
- **Animation/performance:** use requestAnimationFrame; do not update React state for every simulation frame. Coalesce layout state commits and use the existing Workspace layout batch API for persistence. At the time of PR #145, the Graph design respected prefers-reduced-motion by disabling bounce/settling animation while retaining correct final positions; this Graph-specific behavior was later superseded by PR #152.
- **Data boundary:** the engine may update only Workspace-scoped layout coordinates/anchor metadata. It must not create, delete, or edit WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters or ClusterMemberships.

This approval authorizes implementation and tests in PR #145. It does not authorize production migration application, production data operations, deployment, merge, paid services/billing changes, or Gemini activation. Phase F integration and acceptance remains a later separate PR.


## 2026-12-26 — Spatial Workspace Phase F Integration and Acceptance approval (PR #146)

The owner authorized implementation of Phase F from the approved Spatial Workspace roadmap in PR #146.

Scope is integration and acceptance of the already merged Phase B+C and Phase D+E behavior. Required evidence:

- PostgreSQL-backed HTTP tests for two Workspaces retaining independent positions for the same canonical SenseNode and Cluster.
- Workspace and User ownership enforcement, including foreign and projection-excluded Node/Cluster rejection.
- ALL/CUSTOM Workspace projection behavior and stale revision protection.
- Layout metadata cascade cleanup when a Workspace or referenced canonical entity is deleted.
- Before/after database snapshots proving layout read/write does not mutate WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, or ClusterMemberships.
- Frontend/backend unit tests, typechecks, production builds, Prisma migration verification, existing E2E and dependency security audit.

This authorization is limited to tests, integration fixes, and documentation needed to meet these acceptance criteria. It does not authorize production migration application, production data operations, deployment, merge, paid services/billing changes, or Gemini activation. Any material product/architecture expansion discovered during acceptance must return to the owner for approval.


## Spatial Workspace — Graph interaction and background hotfix #147 (2026-12-26)

**Approved for implementation:**
- The Graph canvas must support intuitive pan of the visible graph viewport independently of dragging a Sense Node or Cluster. Panning changes only ephemeral camera state.
- During a Sense Node drag, visible SIMILARITY-related movable Nodes must begin responding continuously before pointer release. Motion must be animated through the existing bounded simulation and respect fixed anchors, collision rules, and unrelated-Node stability. The reduced-motion clause was later superseded for Graph physics by PR #152.
- Add Graph Background controls inside Graph settings. Users may select a published system-library background or upload a personal background using the existing Media System.
- Provide a shared Graph background applying to all Workspaces and an optional override for the currently selected Workspace. The selected-Workspace override takes precedence and can be removed to inherit the shared Graph background.
- Reuse existing MediaAsset, BackgroundPreference, object storage, upload verification, ownership checks, quota and transfer safeguards. No new storage provider, paid service, billing change, or Gemini activation.
- Graph backgrounds and all Node/Cluster positions remain presentation metadata. No operation may mutate canonical WordProfiles, SenseNodes, MeaningBonds, WordformBonds, Clusters, or ClusterMemberships.

**Implementation boundary:** This authorizes the bounded hotfix branch/PR and its tests. It does not authorize merge, production migration/data operations, or production deployment. The existing Media System and Spatial Workspace architecture remain authoritative for their respective invariants.


## 2026-12-26 — Graph custom-background and pointer-drag corrective hotfix #148

**Approved for implementation as a bounded regression fix:**
- Make **Custom Background** an explicit, easy-to-find section in Graph Settings, separate from the system Background Library. Retain personal image upload through the existing Media System and its JPEG/PNG/WebP, 4 MB, quota, verification, signed-read and ownership safeguards.
- Ensure Node and Cluster pointer gestures continue to be tracked reliably after the pointer leaves the SVG element, including touch/pointer capture scenarios. A Node must remain directly draggable; existing live relationship physics continues while dragging and settles after release.
- Keep canvas pan distinct from Node/Cluster drag. Use correct SVG viewBox coordinate conversion so mobile scaling/scrolling does not distort pointer movement.
- Preserve Workspace-scoped position persistence, manual anchors, unrelated-Node stability, collision behavior, and the canonical vocabulary/relationship data boundary. The earlier reduced-motion behavior was later superseded for Graph physics by PR #152.
- No schema migration, new storage provider, paid service, billing change, Gemini activation, production migration, or production deployment.

This authorization covers the corrective implementation, tests and documentation in one hotfix PR. Merge and production deployment remain separately owner-controlled.


## 2026-12-27 — PR #149 review corrections approved

The owner explicitly approved the following bounded pre-merge corrections:

- Wheel zoom listener lifecycle must be bound to the mounted SVG callback ref, not inferred from canvas dimensions.
- Workspace final-save logic must use the exact Workspace's captured visible-ID projection and queue immutable flush snapshots while another request is in flight.
- The server response is authoritative for records rejected by revision guards. Reconcile both coordinates/anchor and revision to avoid retrying a rejected stale payload indefinitely; do not discard newer local edits made during the request.
- Reset layout must require explicit user confirmation.

The owner additionally requires component-level tests for SVG listener attachment/remount, Workspace switch/unmount flush queuing, and stale revision reconciliation. These tests must exercise GraphWorkspace behavior, not only pure helpers.

This approval is limited to the existing PR #149. It does not authorize merge, deployment, schema migration, paid services, or canonical semantic-data changes.


## 2026-12-27 — Graph Background database constraint and upload cleanup hotfix

Owner-approved bounded implementation:

1. Add a new Prisma migration that updates `BackgroundPreference_scope_key_check` to allow `GRAPH_CANVAS` and `GRAPH_CANVAS:<valid UUID>` for `WORKSPACE` scope. Never edit or rewrite the historical migration that originally restricted the keys.
2. Extend `apps/api/scripts/verify-database-constraints.mjs` to exercise both accepted keys and reject malformed Graph Canvas keys against the actual PostgreSQL constraint. Unit tests using mocked Prisma are insufficient evidence for a database CHECK constraint.
3. In the Graph Background upload flow, if upload completion succeeds but preference persistence fails, clean up the uploaded asset through the existing authenticated media deletion API. If cleanup cannot be confirmed, show an explicit warning and the asset ID so the owner can identify the orphan. A later gallery refresh failure after a successful preference save must not trigger deletion.

Preserve Workspace ownership validation, existing Media System quota/deletion lifecycle, and all canonical vocabulary invariants. No direct browser access to object storage, new storage provider, paid service, billing change, Gemini activation, production migration, or deployment is authorized by this scope. Merge and production rollout remain owner-controlled.

## 2026-12-27 — Graph animation is on by default

The owner asked for Graph animation to play even when the device prefers reduced motion. This replaces the earlier reduced-motion requirement for Graph physics: an "Animation" checkbox in Graph Settings, on by default and remembered per browser, turns animation off.

## 2026-12-27 — Graph drag-follow implementation clarification

The owner-approved Graph interaction direction requires visible movable related Nodes to respond continuously while a Sense Node is dragged; unrelated Nodes and manual anchors remain stable except for collision handling. PR #153 implements this behavior by preserving each neighbour's relative offset from the dragged Node and applying a weak spring toward its drag-start position. Similarity strength controls follow strength; Wordform follows more weakly. This records the merged implementation of the existing direction, not authorization for broader physics or canonical semantic-data changes.

## 2026-12-27 — Graph animation preference supersession

The Graph-specific reduced-motion behavior previously recorded for PR #145 and #147 is superseded by the owner's later instruction implemented in PR #152: Graph animation is enabled by default even when the operating system requests reduced motion. The Graph Settings Animation checkbox disables animation and is remembered per browser using localStorage key lexigraph.graph.animation (on/off). This supersession applies to Graph physics only; it does not remove accessibility requirements from other application surfaces.

## 2026-12-27 — Spatial Workspace hotfix implementation outcomes

- PR #149 merged at 7b89035a48998141524cd103402845191f3947cd; the approved layout reliability and Workspace-safe persistence corrections are now in main.
- PR #150 merged at f7b3602c142d03262513955ea9a0cf6127e6e516; its additive migration and PostgreSQL constraint tests are in main. Production migration/deployment remain separately approval-gated.
- PRs #151–#153 merged; their implementation and verification boundaries are recorded in Development_History.md and the Spatial Workspace roadmap.

## 2026-12-27 — Mobile Graph interaction implementation scope

The owner requested implementation of the Mobile Interaction portion of the 27 December Graph report. Approved behavior for this bounded scope:

- Two-finger pinch zoom on the Graph canvas, scaling around the midpoint between the active touch pointers.
- One-finger pan starts only on empty canvas. A one-finger gesture on a Meaning Node or Cluster continues to drag that object; a second touch transitions the active canvas gesture to pinch without persisting a camera position.
- Enlarge camera controls to comfortable touch targets (minimum 44 × 44 CSS px) and keep Zoom In, Zoom Out and Reset camera available in Focus Mode, independently of the Graph Legend.
- Preserve desktop wheel zoom and existing Node/Cluster drag behavior.
- Camera state remains ephemeral and must not be written to Workspace layout persistence. No semantic data, API, schema, migration, or physics changes are in scope.
- Acceptance must include pointer-gesture unit/component coverage and real mobile-device verification where available; CI or desktop emulation alone must not be described as physical-device acceptance.


Implementation status for the 27 December Mobile Graph Interaction scope: PR #155 merged at `4bebe8308817d592ee2b6bd5af2ccf882be78154`; exact-head push CI passed on `3bb21a4ebcfe77c37be422a11e12f20f77e2a0dc`. Physical-device testing remains pending.


## 2026-12-27 — Graph Drag Propagation approval (PR #156)

The owner approved the following behavior:

1. **Unlimited propagation:** no hop limit. Every Node reachable through eligible relationships can follow; force weakens with each additional relationship step.
2. **Eligible relationships:** Similarity MeaningBonds, SPECIFICITY directional attributes on eligible Similarity MeaningBonds, and Wordform Bonds. Antonym Bonds and Cluster membership do not transmit drag force.
3. **Directional Specificity:** if endpoint A is more specific than B, dragging A transmits stronger force toward B; dragging B transmits weaker force toward A. Reverse the rule when B is more specific. Equal or absent Specificity metadata leaves the Similarity relation symmetric. Directional weighting compounds with distance attenuation along a path.
4. **Wordform coverage:** a Wordform Bond links all visible SenseNodes of its two connected WordProfiles, not only the first SenseNode.
5. **Multiple paths/cycles:** each reachable SenseNode receives one effective drag-follow force based on its strongest cumulative path; cycles and duplicate routes must not multiply force.
6. **Temporary anchor disablement (Option B):** disable all Graph Node/Cluster pinning and anchor behavior. Existing persisted anchor flags are ignored at runtime but preserved unchanged in storage; dragging or keyboard repositioning must not create new anchors. The active drag target may be held kinematically only for the duration of the pointer gesture.

No canonical lexical or semantic record may be mutated. No API/schema/migration change, production data operation, merge, or deployment is authorized by this scope.

Implementation status: PR #156 merged at `624dded2a17a86456d5b3b21e4663b6db8f02269`; exact-head CI passed on `ee3ac7e7f30315cb027d549b1db01f5684a98751`. No production deployment is implied.


## 2026-12-28 — Graph Navigation and Focus Mode decisions (PR #157)

1. **HYBRID navigation.** Desktop: left-button drag on empty canvas pans; wheel zooms. Mobile: one-finger drag on empty canvas pans; two-finger pinch simultaneously zooms and pans. Node and Cluster drag remain separate. One↔two pointer transitions must not cause camera jumps.
2. **Unlimited Canvas.** Pan is unbounded on X/Y. No graph-bound clamping, auto-recenter or automatic fit after Pan. Preserve zoom range 0.45–3.
3. **Per-Workspace Camera.** Each Workspace independently persists camera X/Y/zoom, restores it when reopened, and saves when leaving/switching. Camera is presentation metadata separate from Node/Cluster world positions and canonical data.
4. **Reset Camera — Full Reset.** Set X=0, Y=0, scale=1.0 and persist for the active Workspace. Do not change Node/Cluster positions or invoke Reset layout.
5. **Fit to Graph.** Explicit user action only; never automatic after Pan or Workspace switching.
6. **Focus Mode — Browser Viewport.** Fill the browser content viewport (100vw × 100vh), excluding browser chrome and OS UI; do not remain constrained by the ordinary page container.

These decisions supersede the 26 December PR #144 decision that camera Pan/Zoom remain transient and non-persistent. Historical PR #144 wording remains as history, not the current product contract.

### User-observed defects — root cause unverified
- Desktop: dragging the left mouse button over empty canvas does not move the camera.
- Mobile: camera Pan/Zoom and graph navigation do not work as expected; PR #155 merge/CI does not establish physical-device acceptance.
- Focus Mode: canvas does not fill viewport height and leaves a large unused blank region below.

Reproduce before diagnosing; do not record speculative causes as confirmed. PR #157 is documentation-only; implementation requires a separately scoped follow-up.


## 2026-12-28 — Graph Navigation implementation design gate resolved

The owner approved Option B, a separate `WorkspaceGraphCamera` model/table, and explicitly authorized implementation in PR #158. The previous pending architecture gate is resolved. Implementation remains subject to exact-head CI and owner review; merge, production migration, production data operations, and deployment remain separately gated.


## 2026-12-28 — Graph Navigation Architecture Option B approved

The owner approved **Option B: a separate `WorkspaceGraphCamera` model/table** for per-Workspace camera persistence. This supersedes the earlier pending architecture gate in PR #158. Each Workspace has one optional camera row keyed by `workspaceId`, linked through the composite Workspace ownership key `(id,userId)`. Camera X/Y/scale and revision are independent of Node/Cluster positions and all canonical semantic data. Full Reset sets `{ x: 0, y: 0, scale: 1 }` for the active Workspace only. The owner then explicitly authorized implementation within PR #158. This approval does not authorize merge, production migration, production data operations, or deployment.


## 2026-12-28 — Graph Navigation implementation and release-bounce tuning

- **PR #158 status:** merged at `bab8a3921e3cd1729bf7c9fdbc762e4843f1dde9`; exact-head CI passed on `9ba1cbaab0f59d6cf3940ad795a980e15fc11609`. The implementation includes the owner-approved separate `WorkspaceGraphCamera`, per-Workspace camera persistence, gesture transition rebasing, Reset/Fit controls, and Focus Mode filling the browser content viewport (`100vw × 100dvh`). Physical-device and production acceptance remain pending.
- **New owner request:** reduce the excessive bounce/overshoot caused by Graph physics after releasing a dragged Node or Cluster, including the settling/repositioning phase. Keep the existing hybrid relationship-based + physics-based model, anchor rules, Workspace-scoped layout and semantic-data invariants. Apply conservative force/momentum tuning and regression tests; do not alter canonical vocabulary or relationships.
- **Approval boundary:** this request authorizes the scoped implementation and tests in a PR only. It does not authorize production migration, data operations, merge, or deployment.

## 2026-12-29 — Backend Cold Start and Admin Diagnostic Mode

### Approved behavior

- **Cold Start:** the frontend sends an immediate readiness request and displays a full-page initialization screen while readiness is unconfirmed. The initial visual progress advances from 0 to 99.9% over 12 seconds; it is an elapsed-time visual, not measured backend progress. Initial readiness polling is every 12 seconds.
- **WAITING:** after the initial 12-second phase without confirmed readiness, hold progress at 99.9%, show the exact message **“Đang cấu hình lại hệ thống...”**, and poll every 6 seconds indefinitely.
- **READY:** enter the application immediately only after a valid readiness response confirms readiness.
- **ERROR:** enter only after an explicit backend-confirmed fatal initialization result. Show the special visual progress value -3.67%, exact message **“Hệ thống lỗi, vui lòng liên hệ admin.”**, and a Refresh Page button. Refresh reloads the page and restarts initialization; it does not repair the backend.
- **Runtime Recovery:** if the API becomes unreachable after READY, preserve the current UI and displayed data, show a non-blocking connection-loss message, and automatically retry at 3 seconds → 6 seconds → 12 seconds → every 12 seconds. Restore the connected state when readiness is validly confirmed.
- **Availability gear:** show a continuously rotating gear in INITIALIZING, WAITING, ERROR and RUNTIME RECOVERY; stop in READY. ERROR uses faster rotation and decorative smoke.
- **Admin Review Mode:** add a hidden warning-sign entry at the bottom-left of the initial screen. PIN length is exactly four digits. The Admin creates the PIN from Account → Admin. Review Mode previews START → WAIT → ERROR → RECONNECT → READY without changing real backend state or user data.

Authoritative behavior and acceptance criteria: [Backend Availability, Cold Start and Admin Diagnostics](technical/availability-admin.md).

### Pending design / not approved as implementation details

- The readiness API's exact structured response schema and HTTP status mapping must be designed and tested in the implementation PR. Existing `/api/health/ready` currently documents database readiness as HTTP 200/503; do not imply the new state contract already exists.
- The exact classifier for Runtime Recovery must distinguish genuine availability failures from authentication, authorization, validation and business errors.
- Admin PIN hashing/storage, rate limits, lockout, reset/recovery, unset-PIN behavior and backend session binding require a reviewed security proposal and explicit owner approval before implementation.
- Whether the hidden warning entry remains visible after READY is unresolved.
- Exact Review Mode step/timing controls are not yet decided.

This approval records product behavior and a documentation baseline only. It does not authorize runtime implementation, schema/migration changes, Render configuration, production operations, or deployment.


## 2026-12-29 — Backend Availability Phases F, G and H approved

1. **PIN storage:** store a backend-only Argon2id verifier with a server-held pepper; never persist or expose plaintext PIN.
2. **Rate limiting:** five failed attempts within a rolling 15-minute window trigger a 15-minute lockout. Repeated lockout cycles escalate to one hour. Enforce server-side and supplement with request/IP throttling.
3. **PIN lifecycle:** the authenticated Admin may freely change or reset the PIN in Account → Admin without entering the current PIN and without password re-authentication.
4. **Authorization:** PIN is a secondary confirmation only. An authenticated ADMIN session and backend role checks remain mandatory. Keep the grant flow simple; no elaborate time-limited grant is required. A USER cannot access Review Mode even if they know the PIN.
5. **Review Mode:** owner authorizes implementation of an isolated simulation of START → WAIT → ERROR → RECONNECT → READY. Simulated state must never call or mutate real backend health, application data or user data.
6. **Entry visibility:** the warning-sign entry appears on the initial availability screen only and is not shown after READY.
7. **Controls:** engineering may select straightforward manual step-through plus optional timed playback, pause, restart and exit controls, provided simulation remains clearly labelled and isolated.
8. **Integration:** Phase H is authorized and must verify startup/recovery/error paths, PIN setup/change/reset/lockout, ADMIN-only authorization, simulation isolation, no unsafe mutation replay, accessibility, responsive behavior and exact-head CI.

This approval authorizes implementation in PRs. It does not authorize merging, production pepper configuration, production migrations/data operations, Render changes or deployment; those remain separately gated.


## 2026-12-29 — Admin Review Mode PIN-only entry and custom hidden icon

The owner explicitly changed the Review Mode entry flow: tapping the hidden bottom-left icon opens the `Alyosha Exclusive!!!` PIN screen. The description/placeholder is exactly `Ignore this ~ !`. The browser input has no character-type or length restriction; validation occurs only on Accept, and the backend accepts only the exact four-digit PIN. A correct PIN opens the isolated UI Preview/Review Mode. An incorrect PIN immediately closes the PIN screen and returns to the main availability screen without an error page, while still counting the failed attempt toward server-side lockout. No Admin username/password login is required for this preview-only flow. This PIN does not grant account access, admin privileges, API authorization or access to user data. The image uploaded in Account → Admin customizes the hidden entry icon at the bottom-left; it does not customize the Accept button. PIN setup/change/reset and icon customization remain behind the authenticated ADMIN Account → Admin area. Review Mode must remain a local simulation and must not mutate real readiness or application data.


### PIN-screen shared icon clarification

The same custom image uploaded in authenticated ADMIN → Account → Admin is used in two places: (1) the hidden entry button at the bottom-left of the availability screen, and (2) an image displayed above the `Alyosha Exclusive!!!` title in the PIN-entry menu. These are the same configured image asset, not separate uploads. The Accept button keeps its normal icon and is not customized by this setting.

## 2026-12-29 — Admin Custom Configuration and availability UI corrections

- Add **Custom Configuration** as an ADMIN-only child destination under the Admin navigation group.
- The page is an extensible configuration surface composed of distinct section bars/cards. Its first section is **Preview Button and PIN**, containing independent custom-image upload and four-digit custom-PIN controls.
- Move diagnostic PIN and shared preview-image configuration out of the previous Account settings location. Admin may change/reset the PIN without entering the current PIN or re-authenticating the password, as already approved.
- Keep the hidden preview entry on the initial availability screen and add the same entry to the normal Sign in screen. Do not add it to first-time ADMIN setup screens.
- The entry button and PIN-screen hero must use the same configured image.
- Replace the Unicode availability glyph with a recognizable SVG cog. Rotate the SVG itself continuously in INITIALIZING, WAITING, ERROR and runtime recovery; use faster motion in ERROR and stop at READY. The gear rotation explicitly overrides `prefers-reduced-motion` and must continue even when the operating system/browser requests reduced motion. Other decorative motion (including ERROR smoke) may still honor reduced-motion preferences.
- These are frontend/navigation/configuration-surface corrections. Preserve the existing backend PIN security, readiness contract and isolated Review Mode behavior. No production migration, secret/pepper change, Render configuration, production data operation or deployment is authorized.

## 2026-12-29 — Custom Configuration child pages and independent Preview/PIN setup

- Custom Configuration is an extensible landing page containing multiple section bars/cards. Selecting **Preview Button and PIN** opens a separate dedicated child page; it is not an inline expansion on the landing page. The child page has an explicit Back control.
- Custom image upload and custom PIN setup are independent. The image must be configurable before a PIN exists, and the PIN must be configurable without an image.
- The Admin Diagnostic configuration record must support a nullable PIN hash so image-only configuration is valid. Keep Argon2id and a server-held pepper; do not use a placeholder hash or weaken PIN security.
- Add ADMIN_DIAGNOSTIC_PIN_PEPPER to environment documentation. Production secret configuration remains a separate owner-controlled action; never expose or request its value in chat.
- No production migration rollout, Render environment change, production data operation or deployment is authorized by this decision.


## 2026-12-29 — Availability gear must always spin

The owner explicitly overrides the previous reduced-motion rule for the availability gear: it must continuously rotate in INITIALIZING, WAITING, ERROR and RUNTIME RECOVERY even when `prefers-reduced-motion: reduce` is active. ERROR remains faster, and READY remains static. This override applies to the availability gear in the live availability UI and all five Admin Review Mode preview states (START, WAIT, ERROR, RECONNECT, READY), with READY as the sole stopped state. Other decorative effects, including ERROR smoke, may continue to respect reduced-motion preferences. No other application animation policy is changed.


## 2026-12-29 — UI Building Module product direction and design baseline

### Product scope and Pages
- Building Mode is ADMIN-only and is located at **Admin → Custom Configuration → Building Mode**.
- Admin authors primarily on Laptop. The Building Workspace adapts responsively to Tablet/Mobile and supports viewport preview; Pages do not have separate device-specific designs.
- Admin-created Pages are official parts of Lexigraph, not separate microsites. The long-term product direction may include both new Pages and customization of existing UI; however, Lexigraph 2.1 is limited to the foundation for building new Pages. Existing hard-coded UI/System Page editing is deferred to a future child version and is not authorized or in scope now.
- Each Page's exposure mode is configured as Navigation, Page Link or Unlisted. Unlisted means not exposed in Navigation by default; direct URL access policy remains undecided.
- System Pages must be protected against accidental deletion or breakage while retaining supported customization.

### Component System and Library
- Component Library uses four groups: Layout, Content, Interactive, and Data & Actions.
- The selected V1 inventory contains 19 components: Section, Container, Column, Row, Grid, Stack, Spacer; Text, Heading, Image, Icon, Divider, Badge, Link; Button, Input, Select; Empty State, Error State. The inventory is a design/specification baseline, not an implementation claim.
- Components support unlimited nesting. Reusable Components may contain other Reusable Components; circular dependencies must be prevented.
- Reusable Components Library is central and shared across Lexigraph.
- Reusable Definitions use shared properties with selective instance-level overrides. Removing an override restores inheritance; shared updates preserve overrides.
- Reusable Definitions may be Active or Archived. Archived definitions cannot be used for new instances, existing instances continue working, definitions can be restored, and permanent deletion is allowed only when no instances remain.
- Admin may explicitly choose Sync to Children. Do not add elaborate per-instance version pinning; preserve instance-level overrides during synchronization.
- Component Instance ID is separate from Reusable Definition ID. Instance IDs are unique within a Draft, may repeat across Drafts, and duplicate instances require a new ID or explicit resolution. Notes are descriptive and never executable.
- Components have separate Appearance and Behavior. Component States include Visual States and Logic States.

### Building Workspace, responsive and preview
- Properties Panel uses a hybrid model: shared sensible properties plus component-specific properties; not every component needs every section.
- Responsive behavior is automatic by default, with selected Admin overrides at breakpoints; no separate device-specific Page designs.
- Building Workspace uses a shared sidebar with Layers and Components tabs, central Canvas and Properties Panel.
- V1 includes multi-select (Ctrl/Shift) and group operations. Baseline editing capabilities include Undo/Redo, Copy/Paste, Duplicate, Delete, Drag & Drop, Move, Resize and Reorder.
- Preview uses a hybrid model: Live Preview reflects editing; Full Preview is a separate realistic user-facing view using the latest saved Draft. Neither changes Published UI.
- Draft autosaves and the current Draft can be recovered. There is no requirement to store every intermediate editing action as a separate Draft revision.

### Data, publishing and safeguards
- Components may bind to approved API data and compose supported actions, but only through approved APIs/allowlisted operations. Arbitrary JavaScript and unrestricted API access are prohibited.
- Draft validation is required before Publish; serious errors block publishing.
- Publish applies immediately to all Users. Every successful Publish creates an immutable Published Version and history is retained for rollback.
- Publish failure must not affect the currently active Published Version. Rollback to a prior Published Version is supported.

These decisions establish product direction and documentation scope only. They do not authorize implementation, database/schema changes, migrations, production operations, merge or deployment. Exact technical contracts and unresolved questions must be documented for owner review before the affected implementation phases.

## 2026-12-30 — UI Building Module Phase B authorization

The owner explicitly authorized Phase B — Building Workspace implementation after Phase A documentation PR #170 merged into `main` at `68beac14827a2aab7ba49efb4c2c6e34412cfa82`.

### Building Mode navigation

Under **Admin → Custom Configuration → Building Mode**, provide three subnavigation destinations:

1. **Create new draft** — the area for building/authoring a new Draft.
2. **Draft** — the area for managing Drafts.
3. **Edit mode** — an earlier placeholder destination for a future capability. It is not functional in 2.1; actual existing UI/Access editing is deferred to a future child version, only when requested by the owner.

Preserve the distinction between creating a Draft, managing Drafts, and editing existing Access/UI. Do not infer additional permissions or save/publish behavior.

### Phase B implementation scope

- ADMIN-only Editor Shell.
- Shared Layers/Components sidebar.
- Central Canvas.
- Properties Panel.
- Desktop/Tablet/Mobile viewport preview controls.
- Laptop-first responsive editor layout.
- Integrate the three Building Mode subnavigation destinations.

### Phase boundaries

- Draft persistence, recovery and actual Draft lifecycle/management are Phase D.
- Full component authoring, nesting and manipulation are Phase C.
- Edit mode's actual Access/UI mutation mechanics must not bypass unresolved access policies, backend authorization or System Page protection. Phase B may establish the navigation/shell surface, but must not invent or silently implement unresolved security semantics.
- No production migration, production data operation, production deployment, paid service or Gemini activation is authorized.
- Documentation first; exact-head CI required; stop before merge/deployment unless separately approved.


## 2026-12-30 — Authorization to proceed with UI Building Module Phases C, D and E

The owner explicitly authorized work on:
- **Phase C — Component System**
- **Phase D — Draft & Preview**
- **Phase E — Global Publishing**

This authorizes the phased workstream, not unreviewed technical decisions. Preserve the approved 19-component inventory, component identity/Notes rules, reusable definition model, visual/logic state direction, Draft isolation, autosave/recovery, Live/Full Preview distinction, global Publish and immutable Published Version intent.

Before implementing affected behavior, document and resolve the open contracts listed in OPEN-032–039 and OPEN-041–047, along with the typed Data Binding/Action Registry allowlist and atomic publication design. Do not infer answers from broad roadmap wording. Where a decision affects data model, authorization, public Page access, protected System Pages, or global activation, stop for owner review before implementation.

Delivery order is C → D → E, documentation first, one PR at a time. Exact-head CI is required. This authorization does not approve merging, production migrations/data operations, production configuration changes, or deployment.


## 2026-12-30 — Direct implementation update for C–D–E

The owner requested direct implementation without a pre-implementation documentation gate. PR #172 contains the initial implementation slice; exact-head CI passed on dd9c8f15f0c271bafce8385f8b642fede4a0c896. Remaining acceptance gaps are listed in PR #172. This does not authorize merge or production deployment.


## 2026-12-30 — Building Mode Navigation Trigger lifecycle

- A Building-created Page is saved as a Draft and is not automatically inserted into Navigation when created or published.
- Admin may create a separate Navigation Trigger only after the target Page has an active Published Version. A Draft Page cannot be selected; backend validation must enforce this.
- Admin controls the Trigger label, target published Page, and persisted position in the existing Main Navigation.
- Activating a Trigger opens its target Page inside the existing Lexigraph application and navigation shell, on the existing project domain. It does not create a separate website or domain.
- Navigation Trigger and Page are independent records. Removing a Trigger does not delete or unpublish its target Page. Retargeting is allowed only to another already-published Page.
- Page Link components inside Page content remain separate from Navigation Triggers.
- This decision does not resolve Unlisted direct-access policy, System Page protection, role visibility, grouping, nested navigation, or additional Trigger locations.
- Authoritative specification: [UI Building Module — Page Management](technical/UI%20Building%20Module/02_Page_Management.md).


## 2026-12-30 — UI Building Module C–D owner decisions (documentation hotfix)
The owner resolved the following C–D design questions during the 30 December 2026 discussion. These are product/technical design decisions; this documentation PR does not implement them.

### Phase C — Reusable Components
- A Reusable Definition is created and saved as the parent template.
- Every Instance created from a Definition is an independent snapshot of that Definition at creation time. Instances may be customized/overridden; overrides never write back to the parent.
- Editing a Definition affects only Instances created in the future. Existing Instances do not change.
- **Sync to Children is removed**; no synchronization operation exists.
- A Custom Variation may be saved from a customized child Instance. A Variation remains linked to its parent Definition and is available as an alternative source when creating future Instances.
- Variations can be renamed, edited and deleted independently. If a requested Variation name already exists under the same parent, the system automatically adds a numeric suffix, e.g. `abCd`, `abCd (2)`, `abCd (3)`.
- Deleting a parent Definition is permanent and also deletes its linked Custom Variations. Existing Instances remain intact and functional because they are independent snapshots. There is no Archive or Restore lifecycle.
- State uses one **Unified State System**, not separate Visual State and Logic State systems. A State may define visual properties, logical behavior, or both.
- V1 supports built-in system States and Admin-created custom States with configurable names and activation conditions.
- Actions use a typed, system-managed Action Registry. Arbitrary JavaScript is not an Admin authoring feature. The owner may describe a needed operation and assign/request a stable action identifier (for example `A019`); implementation and registration are engineering work.
- Data Binding supports Lexigraph system-approved data and approved external sources registered/approved by the system. Arbitrary URL/API calls are not allowed.

### Phase D — Draft & Preview
- Offline editing is supported. Local edits are retained while offline; reconnect synchronization must perform revision/concurrency checks. A conflict must not silently overwrite either the server Draft or local work.
- Live Preview reflects the current editor state, including unsaved changes. Full Preview uses the latest server-confirmed saved Draft.
- Preview is isolated from Production data. Actions that could mutate real data are simulated, disabled, or otherwise safely isolated; Preview must not accidentally perform real mutations.
- Autosave retains the current 800 ms debounce baseline and must expose clear save states, including Unsaved, Saving, Saved, Offline, Save Failed and Conflict.
- Autosave retries are bounded with backoff. Local recovery data must not be deleted until the server confirms equivalent content. On revision conflict, preserve both sides and let the Admin explicitly choose to reload the server Draft or recover local work as a separate edit copy.
- Validation uses inline component-level feedback plus a consolidated error list. Selecting an error navigates to the affected Component/configuration.

These decisions supersede conflicting earlier Building Module wording about shared live inheritance, Sync to Children, Archive/Restore, separate Visual/Logic State categories, unrestricted external binding, and unresolved autosave/offline/Preview questions. At the time this record was written, OPEN-037, OPEN-039 and OPEN-040–044 were still being finalized; their later 30 December 2026 resolutions are recorded below and in the linked technical specifications. The statement about OPEN-037, OPEN-039 and OPEN-040–044 being in progress is historical and was superseded later on 30 December 2026: OPEN-037 and OPEN-039 are now design-resolved, OPEN-041 has an Owner decision, and OPEN-040/042–044 have engineering contracts.


## 2026-12-30 — Lexigraph 2.1 UI Building Module scope

The owner clarified the current product stage:

- **Lexigraph 2.1 focuses only on the foundation of the Page-building mechanism** for Admin-authored official Pages.
- The 2.1 foundation includes the controlled Component System, Reusable Definitions and Custom Variations, Draft/Preview, approved Data Binding and typed Actions, Publishing, Version History/Rollback, Navigation integration and end-to-end acceptance.
- **Editing existing hard-coded Lexigraph UI/System Pages is not part of 2.1.**
- The existing Phase B **Edit mode** destination is only a placeholder and must not be treated as implemented functionality.
- Existing UI editing, React Page migration, editable/locked System Page regions and Access/UI mutation will be introduced as a **future child version** of the roadmap only when the owner explicitly requests it.
- Do not begin implementation or pre-emptively expand the 2.1 scope into Existing UI Editing.

Authoritative roadmap: [UI Building Module Roadmap](roadmap/08_ui-building-module.md).


## 2026-12-30 — UI Building Module Property Schema, State and Sidebar decisions

### OPEN-037 — Unified Property Schema System

The owner approved all ten Property Schema decisions:

1. One Unified Property Schema System serves shared and Component-specific Properties; their functional classifications remain distinct.
2. Supported data types are String, Number, Boolean, Color, Enum, Array and Object, plus Image Reference, Action Reference, Data Binding Reference and Component Reference.
3. Defaults use the hybrid model: system initial defaults, Admin-configurable Component defaults, and Reusable Definition values inherited by newly created Instances.
4. Validation occurs at input, save and publish stages. Errors identify the affected Component and Property.
5. Responsive values cascade Desktop → Tablet → Mobile; Tablet inherits Desktop, Mobile inherits Tablet, and a breakpoint override also applies to smaller breakpoints unless separately overridden.
6. Units and constraints are declared per Property, including supported units, Min, Max, Step and valid special values.
7. Conditional visibility/editability uses structured conditions over Properties or Component States, never arbitrary JavaScript.
8. Property dependencies are declared. A Property change cannot silently overwrite another; conflicts are detected and surfaced.
9. Read-only and system-managed Properties are supported; backend authorization and validation remain authoritative.
10. Schemas are versioned and compatibility/migration is required when schemas change. No silent data loss is allowed; Published Version snapshots remain immutable.

Authoritative specification: [Properties and States](technical/UI%20Building%20Module/06_Properties_and_States.md).

### OPEN-039 — State scope and lifecycle

The owner confirmed:
- Exactly one State may be active on a Component at a time.
- No Admin-configurable State Priority is required; the system owns deterministic conflict handling.
- State is Page-scoped and is refreshed/reinitialized for the current Page on navigation/re-entry.
- An active session continues using its current Published Version; reload obtains the latest Published Version.
- Custom State Definitions use a Hybrid scope: shared Definitions may be used by multiple Component types, while Component-specific Definitions remain available.
- The built-in State set is exactly `Normal`, `Hover`, `Loading`, `Disabled` and `Error`. Do not add further built-in States without owner approval.

Authoritative specification: [Properties and States](technical/UI%20Building%20Module/06_Properties_and_States.md).

### OPEN-041 — Sidebar tab state

The owner selected **Option A — Preserve**. Layers and Components retain their own tab-local selection and browsing state when switching between tabs. Authoritative specification: [Building Workspace](technical/UI%20Building%20Module/08_Building_Workspace.md).

These entries record Owner decisions only. Engineering defaults for OPEN-040 and OPEN-042–044 are documented in the Building Workspace specification and are not represented as additional Owner choices.


## 2026-12-30 — Building Module Background Image scope

The owner selected **Option C — Hybrid** for Background Image behavior: use the Global Background by default, while allowing individual Pages or areas to override it with their own background. If no local override exists, the Global Background remains visible; a configured local override takes precedence. This decision is approved product direction. It does not authorize a new storage provider, new billing, or changes to the existing Media System safeguards.

## 2026-12-30 — Existing Page Edit Mode product clarification

The owner clarified the intended future Edit Mode experience. This records product direction for a future child version; it does **not** expand Lexigraph 2.1 or authorize implementation.

- The “hidden UI” described by the owner is an **Admin-only Edit Page control/button** on an existing Page. It is not a hidden content Component inside the Page. Ordinary visitors must not see this control.
- When the Admin activates Edit Page for Page A, the system opens the **existing Draft belonging to Page A** in the same Building Module visual editor. It must not create a new Page, open an unrelated Draft, or directly mutate the currently Published Page.
- The Draft must retain the original structured, editable UI/asset composition that was created for the Page by the assistant/system. It must not be reduced to a flattened screenshot or render-only output if the intent is to reposition or restyle individual elements.
- The Admin then uses the Building Module's common visual editing capabilities: reposition, resize, recolor/restyle, add/remove Components, change layout and configure supported interactions. The user should not need to write Web code for ordinary visual customization.
- Building Module remains the shared editor. Edit Mode is an entry/access flow that opens the Page's existing Draft; it is not a second independent editor or a separate asset-authoring architecture.
- Saving remains within the existing Draft lifecycle. Published content remains unchanged until the existing Publish process successfully activates a new Published Version. This clarification does not redefine autosave, version history, rollback or publishing behavior.
- The earlier phrase “hidden UI” must not be interpreted as a hidden Component that the Admin toggles on inside the Page. The intended hidden element is the Admin-only Edit Page control.

### Scope and unresolved boundaries

- This direction concerns Pages whose original UI is represented by editable Building Module assets/Components. It does not automatically authorize arbitrary hard-coded React/System UI conversion or mutation.
- System Page inventory, protected/locked regions, conversion/adaptation of legacy hard-coded UI, access policy, and the behavior when a Page has no existing Draft require a separate technical design and owner review.
- The Phase B Edit mode destination remains a placeholder until that future child-version work is separately authorized.
- No implementation, migration, production operation, configuration change, merge or deployment is authorized by this product clarification alone.

Authoritative technical references: [Architecture and Scope](technical/UI%20Building%20Module/01_Architecture_and_Scope.md), [Page Management](technical/UI%20Building%20Module/02_Page_Management.md), and [Draft and Preview](technical/UI%20Building%20Module/09_Draft_and_Preview.md).


## 2026-12-30 — UI Building Module Phase 3: Editing Reliability & Responsive

The owner approved Phase 3 to follow Phase 2 Advanced Component Editing and precede the separate Draft Editor Acceptance phase. The scope is reliability and responsive verification of the existing shared Draft Editor.

- **Undo/Redo:** PowerPoint-style history for move, resize, text, styling/property changes, add/delete, layout, group/ungroup and Layer ordering. `Ctrl/Cmd + Z` undoes; `Ctrl/Cmd + Y` and `Ctrl/Cmd + Shift + Z` redo. A logical single or batch edit must be atomic.
- **Responsive:** verify the same Page at Desktop, Tablet and Mobile, including viewport changes and overflow/accessibility checks. Preserve existing component-specific responsive behavior and the approved Hybrid inheritance model. Do not invent breakpoint policy.
- **Draft reliability:** preserve complete Component structure and identity through persistence/reload; expose accurate saved/unsaved and error/conflict states; never overwrite a newer server revision or discard local recovery work.
- **Autosave boundary:** preserve the already-approved 800 ms debounce and bounded retry/recovery contract; Phase 3 does not create a new autosave policy.
- **Canvas navigation:** reuse PR #183's existing 25%–200% zoom, pointer anchoring, Fit Page and 100% Reset. Zoom remains presentation state and is not saved as Page content.

### Boundaries

No new Component types, schema/migration or persistence contract; no Published content mutation outside the existing Publish lifecycle; no arbitrary code execution; no Existing Page Edit Mode or hard-coded System Page conversion; no production data operation or deployment.

### Acceptance

Atomic Undo/Redo and keyboard shortcut coverage for all supported design mutations; exact Draft structure round-trip; save failure/offline/conflict/recovery tests proving no data loss or stale overwrite; Chromium Desktop/Tablet/Mobile viewport and resize acceptance with no horizontal overflow or inaccessible controls; and exact-head Push CI plus PR CI passing on the same final commit.

Authoritative implementation scope: [UI Building Module Roadmap, Phase 3](roadmap/08_ui-building-module.md#16-editing-reliability--responsive--owner-requested-phase-3).

## 2026-12-31 — Roadmap 08 disposition and Roadmap 10 priority

The owner decided:

1. **Roadmap 08 — UI Building Module (lettered A–G):** preserve all phases and sub-scopes already performed, including their recorded implementation status and evidence. Do not undo or rewrite completed work.
2. Every Roadmap 08 phase/sub-scope not yet implemented is **Indefinitely Deferred**, with very low likelihood of later resumption and no active delivery date. For partially implemented phases, preserve the implemented portion and defer only the remaining unimplemented scope. Do not mark partial phases complete.
3. **Roadmap 10 — Building Module Enhancement (CLA):** becomes the current focus. It is a separate roadmap; CLA Phases 1–7 must not be mapped one-to-one to Roadmap 08 A–G.
4. The next step on Roadmap 10 is to audit Phase 4 acceptance evidence against its documented exit gate. A merged PR alone is not sufficient evidence of full acceptance.
5. CLA Phases 5–7 remain not started and gated. They require demonstrated Phase 4 acceptance and separate explicit owner authorization before implementation.
6. Reopening any indefinitely deferred Roadmap 08 scope requires a new explicit owner request.

This is a product-priority and documentation decision. It does not authorize implementation, production operations, merge or deployment.



## 2026-12-31 — Roadmap 10 Phase 6 implementation authorized

The owner explicitly requested creation of PR #197 and commencement of Phase 6 (CLA) Existing Page Edit Mode implementation after Phase 5 was merged.

- Implement the contextual Admin-only Edit Page entry and reuse the existing Shared Visual Editor and exact current Draft.
- Carry forward Phase 5 compatibility rules: creator/origin-independent technical eligibility, existing Draft required, no implicit Draft creation, Image Components allowed with `src` unchanged, unsupported structures/references blocked, and Published Version isolation.
- Do not infer or invent runtime semantics for `isSystem`; the field currently has no Building service/UI runtime behavior.
- No hard-coded React/System application UI conversion, schema/migration, production data operation or deployment is authorized by this request.
- PR #197 is authorized for implementation and review. Merge, deployment and production testing remain separately approval-gated.
- Git attribution: The Grand Prophet.

## 2026-12-31 — Phase 6 contextual Edit Page review corrections

The owner requested the following corrections to PR #197 before merge:

- The earlier contextual control's layout correction is historical for PR #197; the current clarified global toggle and Page-specific hidden entry points must be designed within the normal Page/application layout and verified on desktop and mobile.
- If eligibility fails, Admins must see the backend diagnostic reason and a direct action to open **Drafts & Pages** to inspect or repair the existing Draft. Do not silently hide the control.
- The contextual control is intentionally available only when the Page is opened through an in-app Navigation Trigger. Direct `/p/:slug` visits do not show it; document this supported-entry limitation.
- PR #197 was subsequently merged, but the owner’s later global Hidden UI clarification supersedes its Navigation-Trigger-only entry model. The clarified Phase 6 behavior remains pending corrective implementation and acceptance.

These corrections are required before merge. They do not authorize merge, deployment or production testing.

## 2026-12-31 — Existing Page Edit Mode global Hidden UI clarification (supersedes earlier interpretation)

This is the current authoritative owner direction for Roadmap 10 (CLA) Phase 6. It supersedes the 30 December interpretation that hidden UI meant one contextual Edit Page button shown only after Navigation Trigger navigation, and the 31 December PR #197 Navigation-Trigger-only entry limitation.

- **Normal mode:** every supported application Page (for example Từ vựng, Graph and other destinations) renders its ordinary UI. Page-specific edit UI entry points also exist in that Page integration but are hidden by default.
- **Global Edit Mode control:** the Edit Mode menu contains one Admin-only global toggle (for example, Show hidden UI). It controls visibility of hidden entry points across all supported Pages, not only the current Page.
- **Toggle OFF:** all Page-specific hidden edit entry points remain hidden; ordinary Page presentation and behavior are unchanged.
- **Toggle ON:** hidden edit entry points on all supported Pages become visible as the Admin navigates between Pages. This is one global state, not independent per-Page switches.
- **Edit action:** the Admin clicks the revealed entry point on the Page to edit. It identifies that exact Page and opens its existing editable Draft/asset in the Shared Visual Editor. It does not depend on creating or configuring a Navigation Trigger.
- **Ordinary users:** cannot enable the toggle, see hidden edit entry points or invoke Existing Page Edit Mode. Backend ADMIN authorization remains mandatory.
- **Editor lifecycle:** reuse the Shared Visual Editor and exact existing Draft/asset lifecycle. Saving changes the Draft only; the existing Publish lifecycle controls visitor-facing changes. No implicit Draft creation, wrong-Page fallback or direct Published Version mutation.
- **Navigation Triggers:** remain an independent page-navigation feature, not an Edit Mode prerequisite or authorization mechanism.
- **Compatibility boundary:** this clarification does not authorize converting arbitrary hard-coded React/System UI into BuildingPage JSON. The Page-to-editable-asset mapping, supported Page inventory and safe binding of each hidden entry point to its exact editable asset must be documented and verified before implementation. A hidden button alone does not make a hard-coded Page editable.
- **Current implementation status:** PR #197 is merged, but its Navigation-Trigger-only contextual control does not satisfy this clarified global-toggle journey. Treat PR #197 as a merged technical baseline, not proof that the clarified Phase 6 behavior is implemented. Corrective implementation and acceptance are required.

This clarification authorizes product-direction and documentation correction in PR #198. It does not authorize deployment or production operations, and does not remove existing ADMIN, Page/Draft identity, compatibility, preservation, validation or Publish safeguards.


## 2026-12-31 — Application Page Adapter approved for CLA Phase 6 (PR #199)

The owner approved the Application Page Adapter direction after the repository audit established that existing application routes such as Vocabulary and Graph are hard-coded React workspaces and are not currently backed by BuildingPage Draft assets.

- Register supported application Pages by stable, code-owned keys, independent of labels and navigation ordering.
- Bind each supported Page to one exact structured editable asset and existing Draft. No implicit Draft creation, ambiguous route lookup or wrong-Page fallback.
- The normal renderer and Shared Visual Editor must use the same structured representation for editable regions; an unrelated React page must not be shown as though it were the edited document.
- Preserve existing domain workflows and explicitly protect runtime regions that cannot safely be represented as supported Components. Never flatten or serialize arbitrary React/DOM/screenshot output as editable JSON.
- Use the existing Shared Visual Editor and Draft/Preview/Publish lifecycle. Save updates Draft only; Published Versions remain unchanged until the existing Publish operation.
- One Admin-only global **Show hidden UI** toggle controls Page-specific hidden entry points across all supported Pages. Navigation Triggers are not required.
- USER accounts must not see or invoke the toggle or entry points; backend ADMIN authorization remains mandatory.
- A Page is supported only after adapter registration, exact asset/Draft binding, renderer integration, compatibility validation and end-to-end acceptance. Vocabulary and Graph are target destinations, not automatically eligible merely because their routes exist.
- PR #199 is authorized to document and implement this direction. Exact-head CI and desktop/mobile cross-Page acceptance are required. Merge, production data operations, production configuration changes and deployment remain separately approval-gated.
- Git attribution: The Grand Prophet.

## 2027-01-01 — Edit Mode must be a simple per-Page Edit button experience

The owner explicitly clarified and superseded earlier adapter-oriented Edit Mode UX assumptions:

1. Every Page has one Page-specific **Edit** button, hidden by default.
2. The global Edit Mode switch is located at **/custom configuration/Edit mode**.
3. When OFF, all Page Edit buttons are hidden. When ON, all Page Edit buttons across Pages are visible.
4. Clicking a Page's Edit button immediately opens editing for that exact Page.
5. Admins must not configure Graph Adapter, Vocabulary Adapter, ApplicationRegion, application-page bindings, or Navigation Triggers to use Edit Mode.
6. Navigation Triggers are independent navigation functionality, not an Edit Mode prerequisite.
7. Internal adapter/runtime boundaries may be retained only as automatic, invisible implementation details. They must not become a manual Admin setup step or make the Page Edit button conditional on manual binding.
8. Preserve Admin-only access, exact Page identity, Shared Visual Editor reuse, Draft-only save, Preview, Publish/Rollback, revision safety and Published Version isolation.

**Implementation mismatch recorded:** PR #199 is merged, but the current implementation puts the global toggle in the application top bar and requires manual Vocabulary/Graph Application Page binding to a Published Page with matching ApplicationRegion content. An unbound Graph currently presents **Graph adapter is not configured** and **Configure Application Page Adapter**. This does not satisfy the owner-approved experience.

This decision supersedes any earlier Owner Decision or technical description to the extent that it requires manual Adapter/Navigation Trigger configuration as part of the Admin Edit Mode journey. It does not by itself authorize source changes, merge, production migration or deployment.

**Git attribution:** The Grand Prophet.

## 2027-01-01 — PR #201 Universal Page Edit Mode corrective implementation approved

The owner approved proceeding with one integrated PR #201 to correct the merged PR #199 implementation against the authoritative Edit Mode contract:

- One global Admin-only ON/OFF switch at Custom Configuration → Edit Mode.
- Every Page context has its own Edit button, hidden by default. When ON, only authenticated ADMIN accounts see the buttons; USER accounts never see them.
- Clicking a Page's button resolves and opens that exact Page in the existing Shared Visual Editor.
- No manual Graph/Vocabulary Adapter, ApplicationRegion, application-page binding or Navigation Trigger configuration is required.
- A genuine technical incompatibility or missing existing Draft produces a clear diagnostic. Do not silently create a Draft or open another Page.
- Preserve backend ADMIN authorization, exact identity, structured editable representation, protected runtime behavior, Draft-only saves, Preview, Publish/Rollback, revision safety and Published Version isolation.
- Implement as one integrated PR #201; keep the workstreams together where they are interdependent. No merge, production migration, production configuration change or deployment is authorized by this approval.

Authoritative technical contract: [Existing Page Edit Mode](technical/UI%20Building%20Module/15_Existing_Page_Edit_Mode.md). Implementation status must be verified independently; approval is not implementation or CI evidence.


## 2027-01-01 — PR #201 pivot: functional Page blocks for Vocabulary and Graph

The owner supersedes the earlier single-ApplicationRegion approach for the Vocabulary and Graph application Pages. Each application Page must be composed from multiple independently editable **functional layout blocks**, not one monolithic protected region. Work must be delivered incrementally: **Vocabulary first for owner review; Graph only after Vocabulary is accepted**.

### Vocabulary functional blocks

1. Page title.
2. Word List.
3. Add/Edit Word form.
4. Selected Word information.
5. Sense list.

### Graph functional blocks

1. Page title and action controls.
2. Graph canvas, including its toolbar.
3. Bond Management.
4. Clusters.

### Shared block editing behavior

- Every functional block is represented as a named, selectable item on both the editor Canvas and Layers panel. Names must clearly identify the block.
- The Canvas preview must render the real application interface for that block, not a generic placeholder. The editor must not expose controls that mutate the block's internal domain data; those controls are preview-only while editing layout.
- Blocks support layout-only editing: position, ordering, dimensions, visual style, and visibility. Desktop and mobile layouts are independently configurable.
- Blocks cannot be deleted or duplicated. Hiding a block must not remove it from Layers; it must remain available to restore.
- Ordinary Building Components (for example Text and Image) can be added around and between functional blocks.
- Existing application behavior and shared state remain intact. For example, selecting a Word List item updates the Selected Word information and Sense list blocks through the existing shared application state.
- Refreshing/resolving tokens and saving or publishing layout must not discard in-progress user-entered data. Layout persistence must be isolated from transient domain/form state.
- Full-screen Graph behavior and all Graph dialogs/modals must continue to work correctly when the Graph is distributed across functional blocks.

### Immediate Edit and automatic asset provisioning

- When the Admin clicks Edit for Vocabulary or Graph, open the corresponding editor immediately; do not require manual binding or setup.
- The owner explicitly authorizes automatic creation/provisioning of the required Page, Draft and default Published version for these two application destinations. This authorization is limited to the approved application Page assets and does not authorize a production migration or deployment.
- Default desktop and mobile layouts must faithfully match the current application UI, in both Light and Dark themes.
- If a legacy Page is already bound using the former single-block ApplicationRegion model, preserve all surrounding content and convert/replace only the legacy application block with the new functional block set. Never overwrite or discard surrounding user-authored content. Preserve the legacy Page and version history with a safe, tested conversion path.

### Delivery and safeguards

- Implement Vocabulary first, demonstrate it for owner review, and stop before beginning Graph.
- Keep all existing domain behavior, shared state, ADMIN-only authorization, exact Page identity, Shared Visual Editor lifecycle, Draft-only editing, Preview, Publish/Rollback, revision safety and Published Version isolation.
- Do not merge PR #201, run a production migration, or deploy. Any local/test/CI migration must remain isolated from production and be documented.
- Git attribution: The Grand Prophet.

Authoritative technical details: [Existing Page Edit Mode](technical/UI%20Building%20Module/15_Existing_Page_Edit_Mode.md).


## 2027-01-01 — Verification clarification: Vocabulary Edit Mode

The owner confirmed after PR #201 merge that the global UI visibility toggle works correctly. The subsequent Vocabulary Edit attempt showed that Page asset/Draft provisioning and functional-block implementation are still absent from the merged source. This is an implementation gap, not a change to the approved product decision.

The already-approved corrective requirements remain authoritative:
- Vocabulary Edit must provision and resolve its exact structured Page, Draft and default Published Version automatically and idempotently when absent.
- Vocabulary must expose the five approved functional blocks: Page title, Word List, Add/Edit Word form, Selected Word information and Sense list.
- The normal Page renderer and Shared Visual Editor must use the same structured functional-block representation while preserving the existing Vocabulary domain state and interactions.
- Existing user-authored Page/Draft/Published content must never be overwritten. Any legacy single-ApplicationRegion conversion must be transactional, idempotent and preserve surrounding components and history.
- Graph work remains gated until the owner has reviewed and accepted Vocabulary.
- The merge of PR #201 and its generic CI results do not waive these requirements and do not prove Vocabulary editing is available.

No new product or architecture decision is introduced by this clarification.
**Git attribution:** The Grand Prophet.


## 2027-01-01 — Building Module architecture decision: Option C (Hybrid)

The owner selects and approves **Option C — Hybrid** as the canonical architecture for Existing Page editing and functional Page blocks.

### Authoritative decision

- A Draft owns an independent clone of the Page component tree and every component instance's mutable configuration. This includes instance identity, parent/child placement, ordering, layout, dimensions, style, responsive overrides, visibility and other persisted instance-level properties.
- Functional component type and implementation are resolved through a shared, code-owned **Functional Asset Registry**. The registry defines stable asset type identity, implementation/renderer contract, supported capabilities, schema and validation rules. It is shared code/metadata, not shared mutable Page content.
- Published and Draft versions must never share mutable Page trees or component-instance configuration. Editing a Draft must not mutate the active Published Version, and Published rendering must not read mutable Draft configuration.
- The same registered functional asset implementation and Page renderer contract are used in normal Published rendering and in the editor Canvas preview. Editor mode changes interaction policy and adds editing affordances; it must not substitute a screenshot, generic placeholder or a separately reimplemented visual.
- Existing application/domain state remains outside the serialized Page layout. Functional blocks are layout boundaries over existing domain components and shared state, not cloned applications or independent state stores. Page persistence stores layout and supported presentational configuration only; it must not store transient form/search/selection/graph interaction state.
- Ordinary Building Components remain normal independently persisted component instances and may be composed around functional blocks.
- Asset type/version compatibility must be explicit. A registry implementation update must not silently reinterpret or mutate an existing Draft/Published instance; use validation and an explicit compatibility/migration path where required.

### Lifecycle and safety

- On Edit, resolve the exact Page identity and ADMIN authorization. Reopen its existing Draft if present; otherwise create the Draft by cloning the active Published Page tree and all mutable instance configuration. For owner-approved Vocabulary/Graph destinations, idempotently provision the exact Page, Draft and default Published version when absent.
- Save updates only the Draft snapshot with revision checks. Preview renders the Draft snapshot. Publish creates/activates an immutable Published snapshot. Rollback selects a prior immutable Published version; it does not mutate the Draft or rewrite historical versions.
- Concurrent provisioning and Draft creation must be idempotent and protected by database uniqueness/transactions or equivalent atomic guarantees.
- Legacy single-ApplicationRegion conversion must be transactional, idempotent and failure-atomic, preserving exact Page identity, surrounding component tree, user-authored content and revision/history. Replace only the legacy application block with the new functional block set.
- Vocabulary remains the first implementation and owner-review gate. Graph implementation must not begin until Vocabulary is presented and accepted.

This decision supersedes any earlier description that implies Draft and Published share mutable component instances/configuration. It approves the architecture and documentation update only; it does not itself authorize production migration, merge, deployment or production testing.

**Git attribution:** The Grand Prophet.


### Explicit supersession — Draft creation and Registry complexity (1 January 2027)

This clarification is authoritative and replaces the earlier contradictory restrictions listed below. The following older statements are historical and no longer operative:

- **Owner Decisions § Phase 5/Phase 6 compatibility rules (entries around 1 January 2027, including the earlier PR #201/PR #199 corrective contract):** “existing Draft required” and “no implicit Draft creation” are superseded for the approved Page Edit workflow.
- **Owner Decisions § 8C, Corrective implementation direction:** the requirement to reuse an existing Draft without creating one is superseded where no Draft exists.
- **Owner Decisions § 8D, Integrated workstreams / compatibility diagnostics:** any wording that forbids creating a missing Draft is superseded by this clarification.

**Single current rule:** On Edit, reopen the exact Page's existing Draft if one exists. If it does not exist and the Page has an active Published Version, create the Draft by cloning that Published snapshot. For the owner-approved Vocabulary/Graph identities, idempotently provision the Page, Draft and default Published Version when absent. Never overwrite an existing Draft or Published Version; preserve exact Page identity, revision safety and Published isolation.

**Registry rule:** Maintain one current Functional Asset implementation/renderer contract. Do not retain multiple historical renderer implementations in parallel. When the persisted structure changes incompatibly, write an explicit, tested migration before using the new structure; do not silently reinterpret stored instances. Do not introduce a database migration when no persisted structure changes.

**Canvas layout rule:** Use a freeform, spatial Canvas inspired by Canva. Admins can drag components to arbitrary new positions and insert them between/around existing components. Show live alignment guides for edges, centers and alignment with other components while dragging; support snapping/alignment without forcing a rigid sequential list layout. Keep Desktop and Mobile layout configurations independent.

This clarification supersedes only the earlier Draft-creation prohibitions and multi-renderer compatibility requirements identified above. All other security, exact identity, content preservation, Draft/Published isolation, revision, Preview, Publish and Rollback safeguards remain in force.


## 2027-01-02 — Building Mode UI Rework Roadmap v0.1 approved; 2.2.1 baseline and 2.2.2 deferrals

The owner approved Building Mode UI Rework Roadmap v0.1 and clarified the version boundary:

- Phase 0 is officially temporarily closed. All design decisions known before the next owner PDF belong to Building Mode 2.2.1. The next PDF will support 2.2.2.
- The Editor has exactly three regions: Topbar [3], Canvas and Toolbar [1]. Toolbar [1] has State Comps and State Setting Comps; the Nest tab remains fixed at the far right. There is currently no Nesting mechanism.
- Top-level component groups are BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG. Settings groups are named BLOCK, BUTTON, INPUT, TEXT and IMG.
- BLOCK temporarily supports Rectangle/Square and Circle/Ellipse. All dimensions are px. Rectangle/Square have W, L and Rounded; Circle/Ellipse have Rx and Ry. BLOCK has Fill Color, Stroke Color and adjustable Stroke Width. Rounded applies only to Rectangle/Square.
- BUTTON inherits BLOCK properties. Its future parent capability for BLOCK/TEXT is deferred to 2.2.2.
- INPUT uses Placeholder, Length and Width in px, Fill Color, Stroke Color and adjustable Stroke Width. INPUT uses the same Fill/Stroke model as BLOCK, not a separate Border toggle.
- Canvas component insertion is centered and auto-selects the new component. Freeform is default; Snap defaults OFF; multi-select uses Shift + Click.
- Right-click does not select the target. Context menu options are Copy, Paste, Duplicate and Delete. Paste with an empty Clipboard has no effect; with no selected component it places at Canvas center; with a selected component it places near it with a slight offset. Duplicate is offset near the original. Delete has no confirmation. Multi-component Copy/Paste is not supported in the current scope.
- Topbar [3] has Hidden and Expanded states. Draft Name is editable; Save is manual; Fit Zoom resets camera to full Page; Undo/Redo history is limited to the current session and progressively discards older entries. Suggest More is excluded.
- A Layer button and basic Layer behavior exist: components added earlier appear in front of those added later. Layer Settings and detailed Layer-button behavior are deferred to 2.2.2.
- Nesting is not part of 2.2.1. Future BLOCK containment and all Nest hierarchy interactions are deferred to 2.2.2.
- Detailed Draft/revision/Preview/Publish persistence decisions will be calculated after UI Rework completion. The approved Hybrid architecture remains in force.
- The owner-approved roadmap phases and detailed 2.2.1 baseline are maintained in [Building Mode UI Rework Roadmap v0.1](roadmap/11_building-mode-2.2.1.md).

This is a documentation/product-direction decision. It does not claim implementation, CI, merge, deployment or production testing.
**Git attribution:** The Grand Prophet.


## 2027-01-02 — Building Mode UI Rework Detailed Development Roadmap v0.2 approved

The owner approves the detailed development roadmap v0.2 as the planning baseline for the Building Mode UI Rework. The approved plan expands Phases 1–9 into phase goals, implementation scope, acceptance criteria and dependencies, and records a proposed PR-A through PR-I sequence.

The approval retains all existing product and architecture decisions, including the exact three-region Editor, Toolbar [1] states, component groups and 2.2.1 property scope, Canvas interactions, Topbar controls, no-Nesting boundary, 2.2.2 deferrals and the Hybrid architecture. Roadmap 08 and Roadmap 10 (CLA) remain separate tracks.

**Approval boundary:** This is approval of the roadmap as a planning document only. It does not authorize implementation, source/schema changes, production operations, merge or deployment. Each phase remains subject to repository inspection, documentation-first technical design, owner review of the applicable implementation scope and the one-PR-at-a-time rule. No PR may be merged or production deployment performed without separate explicit owner approval.

Normative detail: [Building Mode UI Rework — Detailed Development Roadmap v0.2](roadmap/12_building-mode-ui-rework-v0.2.md).

**Git attribution:** The Grand Prophet.
