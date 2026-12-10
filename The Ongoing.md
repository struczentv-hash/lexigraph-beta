# The Ongoing

**Last updated:** 2026-12-11  
**Baseline:** `main` at `381ac94` (PR #38 merged)  
**Current phase:** Phase 2.3 — Cluster and ClusterMembership APIs

This file is the concise source of truth for current project status and next implementation steps.

## 1. Current verified status

### Implemented on main
- React + TypeScript + Vite frontend and NestJS API.
- Prisma 7 integration with PostgreSQL and the approved 12-model schema.
- Authentication, session handling, controlled first-ADMIN bootstrap, ADMIN-managed USER accounts, and role/ownership authorization.
- Health/readiness endpoints, CORS allowlist handling, database constraints, and CI coverage for migration/integrity behavior.
- Frontend authentication and first-run ADMIN setup UI.
- Phase 2.1: authenticated CRUD for WordProfile, SenseNode, and SenseExample, including parent/child ownership checks and PostgreSQL-backed verification.
- Phase 2.2: authenticated CRUD for WordformBond and MeaningBond, including same-owner endpoints, unordered-pair uniqueness, semantic invariants, and PostgreSQL-backed verification.

### Production / hosting status
- Six production Neon migrations were previously applied successfully according to the owner's terminal output. Do not rerun the initial migration sequence.
- Production frontend deployment and frontend-to-API integration remain unverified. Netlify production deployment had an unresolved 404/deploy-skipped issue; do not treat it as a code diagnosis.
- Render API health/readiness and database readiness were previously reported successful by the owner; recheck before relying on current availability.
- Operational credits were previously exhausted. Do not purchase credits, upgrade, or enable paid services without explicit approval.
- First ADMIN creation and production acceptance testing remain pending. Bootstrap remains UI-first; recheck setup status immediately before bootstrap and never request credentials in chat.
- Do not modify production data or run migrations as part of ordinary application development.

## 2. Approved product and architecture constraints

- Modular monolith: React/TypeScript/Vite + Cytoscape.js frontend; NestJS/TypeScript backend; Prisma 7; PostgreSQL.
- Initial AI provider: Gemini. Ollama is rejected; backup provider remains deferred.
- Supported lexical types: `WORD`, `PHRASE`, `IDIOM`. Grammar structures are not supported.
- WordProfile pronunciation stores AmE IPA only.
- SenseNode requires POS and Vietnamese meaning; English definition is optional.
- SenseExamples are separate records; a SenseNode may have multiple examples.
- Domain records enforce user ownership in backend services as well as database constraints.
- Preserve approved WordformBond, MeaningBond, Cluster, Similarity calibration, conservative deduplication, ChangeHistory, and AI lifecycle semantics in the numbered guides.
- No paid service or credit purchase without explicit approval.

## 3. Phase 2 roadmap

### Phase 2.0 — Documentation closeout
**Status: COMPLETED** (PR #35).

### Phase 2.1 — Core Domain APIs
**Status: COMPLETED on main** (PR #37; PostgreSQL-backed closeout verification in PR #38).

### Phase 2.2 — WordformBond and MeaningBond APIs
**Status: COMPLETED on main** (PR #38).
- WordformBond and MeaningBond authenticated CRUD.
- Same-user endpoint ownership, USER/ADMIN access, self-link rejection, unordered-pair uniqueness.
- WordformBond WORD-only endpoints, levels 1–4, non-empty evidence.
- Similarity Strength 0–100; Antonym Strength 0 with required antonymMode; directional attribute validation.
- Unit and PostgreSQL-backed integration verification.

### Phase 2.3 — Cluster and ClusterMembership APIs
**Status: IN PROGRESS in `feature/phase-2.3-cluster-apis`.**
- Authenticated Cluster CRUD and hierarchy listing/retrieval.
- Authenticated ClusterMembership add/list/remove.
- New Cluster creation requires at least four distinct SenseNodes; initial memberships are created atomically.
- Cluster, parent, and SenseNode ownership must match; USER/ADMIN access is enforced.
- Reject self-parenting and hierarchy cycles; preserve unlimited hierarchy depth.
- Existing Clusters may fall below four members after creation.
- Use the existing schema and database cascades; no production migrations or data changes.
- Add unit tests and PostgreSQL-backed integration verification in CI.

### Later phases
- Phase 2.4 — AIJobs, CalibrationExamples, Gemini workflow, and proposal validation/activation.
- Phase 2.5 — Persistent Graph Workspace and end-to-end integration.
- Production recovery and acceptance testing can proceed independently when hosting access permits.

## 4. Operating rules

- Each child version uses its own branch and pull request.
- Run and inspect every CI check; fix failures and rerun until checks finish.
- Do not report a PR ready while checks are queued, pending, or in progress.
- Default: wait for the owner to merge. Merge only when explicitly authorized for that task.
- After merge, verify PR state and the `main` HEAD.
- Do not claim local tests/builds were run unless they were actually executed.
- Do not alter approved product semantics or production data without explicit approval.
