# The Ongoing

**Updated at:** 11 December 2026  
**Vers:** 1.2.7  
**Documented by:** The Grand Prophet  
**Baseline:** `main` at `ccc811b833af00a2d13727ed55341f713b1de701` (PR #48 merged)  
**Current phase:** Phase 2.4.3 — Gemini analysis and AIProposal lifecycle

This is the concise source of truth for verified project status, approved constraints, and remaining implementation work.

## 1. Current verified status

### Application and infrastructure
- React + TypeScript + Vite frontend; NestJS + TypeScript API; Prisma 7; PostgreSQL on Neon.
- Production frontend is deployed as Cloudflare Workers Static Assets at [lexigraph-beta.struczentv.workers.dev](https://lexigraph-beta.struczentv.workers.dev/).
- Backend is hosted on Render at `https://lexigraph-beta.onrender.com`; readiness endpoint: `/api/health/ready`.
- Production frontend-to-API connection was confirmed by the owner after correcting the Render CORS allowlist.
- Production database migrations were previously reported applied successfully by the owner. Do not rerun or reset the migration sequence.
- No paid service, credit purchase, or upgrade is authorized.

### Authentication and account management — production acceptance
The owner has now confirmed these real production flows:
- First ADMIN account was created successfully through the bootstrap flow.
- ADMIN login succeeds.
- ADMIN successfully created a USER account.
- USER successfully logged in.
- USER was confirmed unable to access ADMIN privileges.

PR #47 fixed the Prisma advisory-lock query used by first-ADMIN bootstrap. PR #48 fixed the analogous Prisma `void` deserialization issue in login session creation and added a regression test. Both are merged to `main`; the owner confirmed successful ADMIN creation, login, USER creation, and USER login after deployment.

**Not yet verified:** password change, refresh/logout behavior, ADMIN password reset, last-ADMIN protections through production UI/API, and complete cross-account data isolation.

### Domain and AI foundations already merged
- Phase 2.1: authenticated CRUD APIs for WordProfile, SenseNode, and SenseExample.
- Phase 2.2: authenticated CRUD APIs for WordformBond and MeaningBond.
- Phase 2.3: authenticated Cluster and ClusterMembership APIs, including ownership and hierarchy constraints.
- Phase 2.4.1: shared global CalibrationExamples, including the 60 approved scored examples from Rounds 1–4.
- Phase 2.4.2: AIJobs queue with idempotency, safe concurrent claiming, leases, stale-claim recovery, retry/backoff, and user-scoped visibility.

**Important distinction:** domain APIs and database foundations exist, but the complete user-facing vocabulary memory / graph workspace has not yet been built. Do not describe the product as having a finished vocabulary-entry and graph-management experience.

## 2. Approved product and architecture constraints
- Frontend: React/TypeScript/Vite; backend: NestJS/TypeScript; Prisma 7; PostgreSQL.
- Production frontend: Cloudflare Workers Static Assets (one Worker); do not redirect this project to Cloudflare Pages.
- Production API: Render; database: Neon.
- Initial AI provider: Gemini, using backend-only credentials. No Ollama. Any backup provider remains deferred.
- No paid AI provider, paid fallback, hosting upgrade, or credit purchase without explicit approval.
- Supported lexical types: `WORD`, `PHRASE`, `IDIOM`; grammar structures are not supported.
- WordProfile pronunciation stores AmE IPA only. SenseNode requires POS and Vietnamese meaning; English definition is optional.
- Domain records must enforce user ownership in backend services and database constraints, not only in the UI.
- Preserve approved WordformBond, MeaningBond, Cluster, similarity calibration, conservative deduplication, ChangeHistory, and AI lifecycle semantics in the numbered guides.
- AI proposes changes; backend validation enforces invariants; valid proposals auto-activate; invalid proposals are rejected.
- AIJobs and AIProposals are separate concepts. Quota exhaustion or temporary provider unavailability must leave work pending for later retry.

## 3. Phase roadmap

### Phase 2.0 — Documentation closeout
**COMPLETED** (PR #35).

### Phase 2.1 — Core Domain APIs
**COMPLETED** (PRs #37–38).

### Phase 2.2 — WordformBond and MeaningBond APIs
**COMPLETED** (PR #38).

### Phase 2.3 — Cluster and ClusterMembership APIs
**COMPLETED** (PR #39).

### Phase 2.4 — AI foundation and workflow
**IN PROGRESS.**
- **2.4.1 Global CalibrationExamples — COMPLETED** (PR #41).
- **2.4.2 AIJobs Queue — COMPLETED** (PRs #42–43; final merge to main).
- **2.4.3 Gemini analysis and proposal lifecycle — NOT COMPLETED.** Remaining:
  - Gemini integration with server-side secrets only.
  - Typed analysis contracts and structured-output validation.
  - AIProposal persistence and lifecycle.
  - Backend validation of proposals against domain invariants; auto-activate valid proposals and reject invalid ones.
  - ChangeHistory traceability.
  - Conservative deduplication that preserves canonical SenseNode IDs and existing Bonds/Cluster memberships.
  - Batch-import analysis against both the incoming batch and the user's existing graph.
  - Similarity estimation using the seven approved criteria and shared calibration examples, without inventing fixed weights or formulas.

### Phase 2.5 — Persistent Graph Workspace and end-to-end integration
**NOT STARTED.** Expected scope:
- User-facing vocabulary creation, viewing, editing, and deletion workflows over the existing domain APIs.
- Persistent graph workspace and visualization of WordProfiles, senses, Bonds, and Clusters.
- Import/review workflow connected to AIJobs and AIProposals.
- End-to-end integration and multi-user acceptance tests, including data isolation.
- Usability, error handling, and production acceptance closeout.

Production account setup is no longer the current blocker. Continue product implementation without repeating already completed bootstrap work.

## 4. Next implementation order
1. Complete Phase 2.4.3: Gemini analysis contracts, proposal lifecycle, validation, activation/rejection, and traceability.
2. Implement Phase 2.5 user-facing vocabulary workflows and persistent graph workspace.
3. Connect import and AI proposal review to the UI.
4. Run end-to-end tests for USER/ADMIN permissions and strict per-user data isolation.
5. Complete production acceptance checks for session lifecycle, password operations, and account-management protections.

Do not test vocabulary data isolation through the UI before the vocabulary workflows exist. API/database ownership invariants should still receive automated tests during implementation.

## 5. Operating rules
- Each implementation/documentation unit uses its own branch and PR.
- Inspect every CI check; fix failures and rerun until checks finish.
- Never report checks as passed while queued, pending, or in progress.
- Wait for the owner to merge unless explicit merge authorization is given.
- After merge, verify PR state and `main` HEAD.
- Do not claim tests/builds ran unless they actually ran.
- Do not alter approved product semantics, production data, or paid-service settings without explicit approval.

## 6. Changed history
- **1.2.7 — 11 Dec 2026:** Recorded successful production ADMIN/USER bootstrap and login verification; updated Cloudflare/Render/Neon deployment state; corrected Phase 2.4.1/2.4.2 completion and remaining Phase 2.4.3/2.5 roadmap.
