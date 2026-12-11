# The Ongoing

**Last updated:** 2026-12-11  
**Baseline:** `main` at `6afc964` (PR #39 merged)  
**Current phase:** Phase 2.4 — AI foundation and Gemini workflow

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
- Phase 2.3: authenticated Cluster and ClusterMembership APIs, including four-member initial creation, same-owner membership, hierarchy cycle prevention, and PostgreSQL-backed verification.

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
- AI must propose changes; backend validation enforces invariants; valid proposals auto-activate; invalid proposals are rejected.
- AIJobs are separate from AIProposals. Quota exhaustion and temporary provider unavailability leave work pending for later retry.
- Never incur paid AI usage or switch to a paid provider without explicit approval.

## 3. Phase 2 roadmap

### Phase 2.0 — Documentation closeout
**Status: COMPLETED** (PR #35).

### Phase 2.1 — Core Domain APIs
**Status: COMPLETED on main** (PR #37; PostgreSQL-backed closeout verification in PR #38).

### Phase 2.2 — WordformBond and MeaningBond APIs
**Status: COMPLETED on main** (PR #38).

### Phase 2.3 — Cluster and ClusterMembership APIs
**Status: COMPLETED on main** (PR #39).
- Authenticated Cluster CRUD and hierarchy.
- Authenticated ClusterMembership add/list/remove.
- At least four distinct SenseNodes at initial creation; existing Clusters may later fall below four.
- Same-user ownership, ADMIN/USER authorization, cycle prevention.
- Unit and PostgreSQL-backed integration verification.

### Phase 2.4 — AIJobs, CalibrationExamples, Gemini workflow, and proposal lifecycle
**Status: IN PROGRESS.**

**2.4.1 — Global CalibrationExamples** (implemented; PR #41 open)
- Shared system-wide CalibrationExample records; no `userId` ownership.
- Seed the 60 scored examples from Rounds 1–4; omit the two unrated pairs.
- Every authenticated account may read; ADMIN alone may create, update, and delete.
- Preserve score validation from 0 to 100, optional positive round, and notes.
- The shared collection may be extended over time.

**2.4.2 — AIJobs Queue** (implemented; PR #42 open)
- Idempotent enqueue per user and idempotency key.
- Safe concurrent claiming with database row locks; integration-tested with simultaneous claimers.
- Five-minute renewable leases, lease-token fencing, and stale-claim recovery after worker interruption.
- Retry scheduling with bounded attempts and backoff; terminal failure after the retry limit.
- User-scoped visibility, with ADMIN cross-user access.
- No provider execution in this phase; Gemini processing belongs to 2.4.3.

**Remaining 2.4 work**
- Gemini backend integration using server-side credentials only.
- AI analysis contracts and structured output validation.
- AIProposal persistence, backend business-rule validation, automatic activation of valid proposals, rejection of invalid proposals, and ChangeHistory traceability.
- Conservative deduplication within the current WordProfile; preserve canonical SenseNode IDs and existing Bonds/Cluster memberships.
- Batch import analysis against both the batch and the user's existing graph.
- Similarity estimation using the seven approved criteria and the shared global calibration evidence, without fixed weights or formula.

### Phase 2.5 — Persistent Graph Workspace and end-to-end integration
**Status: NOT STARTED.**

Production recovery and acceptance testing remain separate and depend on hosting availability.

## 4. Operating rules

- Each child version uses its own branch and pull request.
- Run and inspect every CI check; fix failures and rerun until checks finish.
- Do not report a PR ready while checks are queued, pending, or in progress.
- Default: wait for the owner to merge. Merge only when explicitly authorized for that task.
- After merge, verify PR state and the `main` HEAD.
- Do not claim local tests/builds were run unless they were actually executed.
- Do not alter approved product semantics or production data without explicit approval.
