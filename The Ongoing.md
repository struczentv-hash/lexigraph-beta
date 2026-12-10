# The Ongoing

**Last updated:** 2026-12-11  
**Baseline:** `main` at `e572608` (PR #34)  
**Current phase:** Phase 2 — Persistent Domain Implementation

This file is the concise source of truth for current project status and the next implementation steps. Superseded plans, stale PR states, and completed child-version narratives have intentionally been removed. Git history and merged pull requests remain the historical record.

## 1. Current verified status

### Implemented

- React + TypeScript + Vite frontend and NestJS API.
- Prisma 7 integration with PostgreSQL and the approved 12-model schema.
- Six production Neon migrations were applied successfully according to the owner's terminal output; do not rerun the initial migration sequence.
- Authentication, session handling, controlled first-ADMIN bootstrap, ADMIN-managed USER accounts, and role/ownership authorization.
- Health/readiness endpoints, CORS allowlist handling, database constraints, and CI coverage for migration/integrity behavior.
- Frontend authentication and first-run ADMIN setup UI.

### Not yet completed

- Persistent application APIs for WordProfile, SenseNode, and SenseExample.
- Persistent APIs for WordformBond, MeaningBond, and Cluster/ClusterMembership.
- AI workflow execution and AIJob processing using Gemini as the approved initial provider.
- Graph Workspace connected to persistent domain data.
- Production frontend deployment and frontend-to-API integration remain unverified. Netlify currently has an unresolved production 404/deployment issue; do not treat it as a code diagnosis.
- First ADMIN creation and production acceptance testing remain pending.

### Hosting and production safety

- Render API health/readiness and database readiness were previously reported successful by the owner; recheck before relying on current availability.
- Netlify production deploys were reported paused because the team exhausted operational credits. Do not purchase credits, upgrade, or enable paid services without explicit approval.
- Do not modify production data or run migrations as part of ordinary application development.
- First ADMIN bootstrap remains UI-first. Recheck setup status immediately before the owner performs bootstrap; never request credentials in chat.

## 2. Approved product and architecture constraints

- Modular monolith: React/TypeScript/Vite + Cytoscape.js frontend; NestJS/TypeScript backend; Prisma 7; PostgreSQL.
- Initial AI provider: Gemini. Ollama is rejected; backup provider remains deferred.
- Supported lexical types: `WORD`, `PHRASE`, `IDIOM`. Grammar structures are not supported.
- WordProfile pronunciation stores AmE IPA only.
- SenseNode requires POS and Vietnamese meaning; English definition is optional.
- SenseExamples are separate records; a SenseNode may have multiple examples.
- Domain records must enforce user ownership in backend services as well as database constraints.
- Preserve approved WordformBond, MeaningBond, Cluster, Similarity calibration, conservative deduplication, ChangeHistory, and AI lifecycle semantics in the numbered guides.
- No paid service or credit purchase without explicit approval.

## 3. Phase 2 roadmap

### Phase 2.0 — Documentation closeout

**Goal:** Keep this file aligned with README, the numbered guides, the current `main` branch, and verified deployment/database evidence.

**Status:** In progress in this PR. Outdated historical implementation-plan sections have been removed from this file; GitHub PR/commit history remains the audit trail.

### Phase 2.1 — Core Domain APIs

**Goal:** Implement authenticated, persistent CRUD for the core lexical records.

1. WordProfile API: create, list, retrieve, update, and delete the current user's profiles.
2. SenseNode API: create, list within a parent profile, retrieve, update, and delete; enforce parent ownership.
3. SenseExample API: create, list, update, and delete examples through their owning SenseNode.
4. Validate all inputs at the API boundary; reject unsupported lexical types and invalid POS values.
5. Use explicit DTO validation and stable response shapes; never expose internal Prisma errors.
6. Enforce ownership for every parent/child lookup. ADMIN access must follow the approved authorization policy; USER access is restricted to their own records.
7. Add unit/integration tests for CRUD, validation, not-found behavior, cross-user access denial, and cascades.
8. Do not add Bonds, Cluster, AI workflows, production migrations, or frontend Graph Workspace in Phase 2.1 unless a separate approved child version requires them.

**Completion gate:** API build/typecheck and all relevant CI checks pass; PostgreSQL-backed tests verify ownership and persistence; no production database or hosting changes are made.

### Later phases

- Phase 2.2 — WordformBond and MeaningBond APIs.
- Phase 2.3 — Cluster and ClusterMembership APIs.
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
