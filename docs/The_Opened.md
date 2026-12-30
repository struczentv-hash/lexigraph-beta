# The Opened

This file contains unresolved questions, approvals, and owner-side tasks. When resolved, record the result in [Owner Decisions](Owner_Decisions.md) or its authoritative specification, then remove the item.

## Linguistic questions
- **OPEN-001** — Compound words and multiple roots. **Date:** 2026-12-17. **Type:** QUESTION. **Status:** OPEN. Decide representation and comparison rules.
- **OPEN-002** — Root variants. **Date:** 2026-12-17. **Type:** QUESTION. **Status:** OPEN. Decide how root variants are represented and compared.
- **OPEN-003** — Difficult Level 2 affix comparisons. **Date:** 2026-12-17. **Type:** QUESTION. **Status:** OPEN. Define the evidence standard.
- **OPEN-004** — Authoritative etymological sources. **Date:** 2026-12-17. **Type:** QUESTION. **Status:** OPEN. Decide acceptable sources for irregular inflection and etymology.
- **OPEN-005** — Conflicting etymological sources. **Date:** 2026-12-17. **Type:** QUESTION. **Status:** OPEN. Decide how conflicting source claims are handled.

## Benchmark and AI
- **OPEN-006** — 60-example Similarity benchmark. **Date:** 2026-12-17. **Type:** TASK. **Status:** WAITING. Run the full offline benchmark when the owner has a laptop available; do not invoke Gemini or a paid provider.

## Production account, sessions, and migrations
- **OPEN-007** — Production account/session acceptance. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Verify cross-account UI isolation, password-change/session revocation, refresh-token reuse behavior, and sole-ADMIN protections. CI is not production acceptance.
- **OPEN-008** — Recent production migrations. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Confirm from current Render logs whether recent production migrations were applied and record the observed result. Historical logs confirmed twelve migrations on 12–13 December 2026, not later media/account-lifecycle migrations.

## UI-1.0 QA gates
- **OPEN-009** — Responsive rendered QA. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Test 320×740, 390×844, 430×932, 768×1024, 1024×768, and 1440×900 across relevant workspaces.
- **OPEN-010** — Accessibility and keyboard QA. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Complete keyboard-only, visible-focus, labels, focus-order, and assistive-technology checks.
- **OPEN-011** — Contrast and visual regression. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Verify composited contrast in rendered states and retain visual-regression evidence.
- **OPEN-012** — Account isolation and deployment identity. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Verify cross-account Appearance isolation and record deployed frontend identity. Do not infer broader QA from the owner-confirmed Dark/Light save/reload/logout-login check.

## Neon Object Storage
- **OPEN-013** — Identify the Neon project containing bucket `lexigraph`. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. If it is the production database project, media egress shares the 5 GB monthly public-transfer allowance with Postgres and Functions. Consider a separate Free project after assessing operational impact.
- **OPEN-014** — Verify bucket privacy and credential scope. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Confirm private access and minimum required storage read/write permissions with the narrowest supported scope. Never record key values.
- **OPEN-015** — Verify presigned request behavior. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Test `response-cache-control` and signed `Content-Length` on Neon presigned URLs.
- **OPEN-016** — Verify soft-delete storage accounting. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. Determine effects on storage usage and the 72-hour deletion queue, including replacement and account-purge paths.
- **OPEN-017** — Design fail-closed egress safeguards. **Date:** 2026-12-17. **Type:** TASK. **Status:** RESOLVED (2026-12-20). PR #119 implemented durable UTC-month byte reservations and actual-byte accounting for private read grants, with fail-closed transfer limits. This remains an application-level safeguard, not a provider-side quota API.
- **OPEN-018** — Adapt rollout tooling. **Date:** 2026-12-17. **Type:** TASK. **Status:** RESOLVED (2026-12-20). PR #119 replaced the R2 production verification path with Neon-aware `production-rollout.yml`, `verify-production-env.mjs`, and `verify-production-neon.mjs`. The workflow remains approval-gated; successful adaptation does not mean production rollout prerequisites have passed.
- **OPEN-019** — Correct stale R2 live-QA trigger. **Date:** 2026-12-17. **Type:** TASK. **Status:** RESOLVED (2026-12-20). PR #119 removed the obsolete R2 workflow and added the manual-dispatch Neon isolated live-QA workflow `.github/workflows/neon-live-qa.yml`, gated by the separate `lexigraph-neon-test` environment. Live QA itself remains pending until the workflow is run successfully.
- **OPEN-020** — Account-purge terminal failure recovery. **Date:** 2026-12-17. **Type:** TASK. **Status:** OPEN. A purge job reaching eight attempts remains `FAILED`, leaving the user locked out without ADMIN visibility or retry path. This is a code/operations issue, not in scope for the documentation PR.


- **OPEN-037** — Component property schemas. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. Finalize the shared property set, component-specific property schemas, and default values. The Unified State System direction and built-in/custom State support are resolved separately; this item remains open only for component property inventories/defaults.
- **OPEN-039** — State persistence model. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. Decide which component state is persisted in a Draft/Published Page and which state is derived at runtime.
- **OPEN-040** — Building Workspace responsive adaptation. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. The baseline geometry is fixed (56px toolbar, 300px left sidebar, flexible Canvas, 320px Properties Panel); finalize how these panels adapt/collapse at narrower editor viewport widths. This concerns the Page-building editor, not existing-UI editing.
- **OPEN-041** — Sidebar tab state. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. Decide whether Layers and Components tabs preserve independent scroll and selection state.
- **OPEN-042** — Canvas navigation controls. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. Finalize editor Canvas zoom/pan behavior and keyboard shortcuts.
- **OPEN-043** — Nested multi-select boundaries. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. Define multi-select and group-operation behavior across nested parent/child boundaries.
- **OPEN-044** — Selection after component removal or hiding. **Date:** 2026-12-29. **Type:** QUESTION. **Status:** OPEN. Define editor selection behavior when the selected component is deleted, hidden, or moved outside the current view.
