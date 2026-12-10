# The Ongoing

**Last updated:** 2026-12-11  
**Baseline:** `main` at `d1b3cbe` (PR #37)  
**Current phase:** Phase 2.2 — WordformBond and MeaningBond APIs

This file is the concise source of truth for current project status and the next implementation steps. Superseded plans, stale PR states, and completed child-version narratives have intentionally been removed. Git history and merged pull requests remain the historical record.

## 1. Current verified status

### Implemented

- React + TypeScript + Vite frontend and NestJS API.
- Prisma 7 integration with PostgreSQL and the approved 12-model schema.
- Six production Neon migrations were applied successfully according to the owner's terminal output; do not rerun the initial migration sequence.
- Authentication, session handling, controlled first-ADMIN bootstrap, ADMIN-managed USER accounts, and role/ownership authorization.
- Health/readiness endpoints, CORS allowlist handling, database constraints, and CI coverage for migration/integrity behavior.
- Frontend authentication and first-run ADMIN setup UI.
- Phase 2.1 core lexical APIs are implemented on `main`: WordProfile, SenseNode, and SenseExample authenticated CRUD, including parent/child ownership checks.

### Not yet completed

- Phase 2.2 WordformBond and MeaningBond APIs (implemented in the current child-version branch; completion depends on CI and merge).
- Persistent APIs for Cluster and ClusterMembership.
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

**Status: COMPLETED.** The current-state handover was reconciled in PR #35 and merged to `main`.

### Phase 2.1 — Core Domain APIs

**Status: COMPLETED on `main` by PR #37.**

Implemented authenticated CRUD:
- WordProfile: create, list, retrieve, update, delete.
- SenseNode: create, list within a parent profile, retrieve, update, delete.
- SenseExample: create, list, update, delete through its owning SenseNode.

Ownership and validation safeguards:
- USER access is restricted to owned records; ADMIN access follows the approved authorization policy.
- Parent ownership is checked for child operations.
- WordProfile ownership is immutable; SenseNode cannot be moved through its update endpoint.
- Supported lexical types and POS values are validated at the API boundary.
- Duplicate WordProfiles map to HTTP Conflict.

**Closeout verification added in this child version:** a PostgreSQL-backed DomainService integration script exercises persistence across create/list/retrieve/update/delete, duplicate handling, USER ownership denial, ADMIN listing, not-found behavior, and cascading deletion. CI runs it after the backend build. This supplements the existing database-constraint verification; it does not modify production data.

### Phase 2.2 — WordformBond and MeaningBond APIs

**Goal:** Implement authenticated, persistent CRUD for both approved Bond families.

1. WordformBond: create, list, retrieve, update level/evidence, and delete.
2. WordformBond endpoints must both be `WORD` profiles owned by the same User.
3. Persist only levels 1–4; require non-empty evidence; reject self-links.
4. MeaningBond: create, list, retrieve, update semantic attributes, and delete.
5. Similarity: Strength is an integer from 0 to 100 and `antonymMode` must be null.
6. Antonym: Strength is fixed at 0 and `antonymMode` is required.
7. Validate directional attributes against the five approved dimensions and three approved relations; no repeated dimensions.
8. Enforce same-user ownership for both endpoints, ADMIN/USER access policy, and unordered-pair uniqueness.
9. Map duplicate pairs to HTTP Conflict and domain constraint failures to safe client errors.
10. Add unit tests and PostgreSQL-backed service tests for CRUD, ownership, pair uniqueness, and semantic invariants.

**Completion gate:** frontend/backend checks, API unit tests, Prisma validation/migration checks, existing database-integrity checks, and the new PostgreSQL-backed Domain/Bond service tests all pass. No production migrations, data changes, or hosting changes.

### Later phases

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
