# Production Progress & Handover

**Project:** Lexigraph  
**Last updated:** 11 December 2026  
**Environment:** Cloudflare Workers Static Assets + Render API + Neon PostgreSQL  
**Purpose:** Record production outcomes confirmed by the owner, distinguish completed acceptance checks from outstanding checks, and identify safe next actions.

> This document is an operational record. It does not authorize production resets, destructive database operations, paid upgrades, or credential changes.

## 1. Executive status

| Area | Status | Evidence |
|---|---|---|
| Frontend hosting | DEPLOYED | Owner confirmed the production Worker is live at `https://lexigraph-beta.struczentv.workers.dev/`. |
| Backend hosting | DEPLOYED | Render API is `https://lexigraph-beta.onrender.com`; readiness endpoint is `/api/health/ready`. |
| Database | CONNECTED | Owner previously confirmed migrations applied; readiness endpoint has returned database `ok`. |
| Frontend-to-API connection | VERIFIED BY OWNER | Owner confirmed successful connection after correcting Render CORS. |
| First ADMIN bootstrap | VERIFIED BY OWNER | ADMIN account creation succeeded after PR #47 deployment. |
| ADMIN login | VERIFIED BY OWNER | Login succeeded after PR #48 deployment. |
| ADMIN creates USER | VERIFIED BY OWNER | USER account creation succeeded. |
| USER login | VERIFIED BY OWNER | Newly created USER account login succeeded. |
| USER denied ADMIN privileges | VERIFIED BY OWNER | Owner explicitly confirmed USER cannot access ADMIN privileges. |
| Vocabulary workspace | IMPLEMENTED | PR #56 delivered persistent WordProfile/SenseNode CRUD and SenseExample creation/display for authenticated ADMIN and USER accounts. |\n| Graph visualization and Bond/Cluster controls | IN REVIEW | Phase 2.5.2 adds a persisted graph explorer and interactive relationship management; CI/review pending. |

The owner-confirmed browser and account tests are production acceptance evidence. The assistant did not access the owner's private credentials or independently operate the production dashboard.

## 2. Relevant merged implementation

- **PR #41 — Phase 2.4.1 Global CalibrationExamples:** shared system-wide calibration examples, including the approved 60 scored examples.
- **PRs #42–43 — Phase 2.4.2 AIJobs Queue:** idempotent enqueue, concurrent-safe claiming, renewable leases, stale-claim recovery, retries, and user-scoped visibility.
- **PR #44 — Wrangler configuration:** Cloudflare Workers Static Assets configuration.
- **PR #45 — Pin Wrangler CLI:** reproducible deployment command.
- **PR #46 — Production API configuration:** production frontend defaults to the Render API origin; Cloudflare-specific connection diagnostics.
- **PR #47 — ADMIN bootstrap advisory-lock fix:** Prisma-compatible scalar result from the transaction-scoped PostgreSQL advisory lock.
- **PR #48 — Login advisory-lock fix:** Prisma-compatible scalar result for per-user login session locking; adds a regression test.\n- **PR #49 — Documentation closeout:** records production authentication acceptance and roadmap.\n- **PRs #50–#55 — Phase 2.4.3:** Gemini adapter, analysis contracts, source-sense mapping, AIProposal lifecycle, worker integration, and lease/runtime validation hotfix. Gemini remains disabled by default.\n- **PR #56 — Phase 2.5.1 Vocabulary Workspace:** authenticated persistent CRUD for WordProfiles and SenseNodes, plus SenseExample creation/display.

PR #47 and #48 were followed by successful owner-reported ADMIN creation and login. The owner also confirmed successful USER creation and USER login.

## 3. Production architecture and configuration

- Frontend: `https://lexigraph-beta.struczentv.workers.dev/`
- Backend origin: `https://lexigraph-beta.onrender.com`
- Readiness endpoint: `https://lexigraph-beta.onrender.com/api/health/ready`
- Database: Neon PostgreSQL.
- Cloudflare deployment uses Workers Static Assets and the repository's `wrangler.jsonc`; do not switch this project to Pages or create a second Worker.
- Production frontend defaults to `https://lexigraph-beta.onrender.com/api`. An explicit `VITE_API_BASE_URL` override takes precedence.
- Render `CORS_ALLOWED_ORIGINS` must include the exact Worker origin `https://lexigraph-beta.struczentv.workers.dev`. Append it while preserving existing trusted origins; never replace the list blindly and never use wildcard CORS.
- Database URLs, JWT secrets, and Gemini credentials remain backend-only.

The owner confirmed the frontend could reach the API after the Render CORS correction. The exact current dashboard environment-variable values were not independently inspected.

## 4. Authentication acceptance record

### Confirmed PASS
1. First ADMIN creation through the deployed setup flow.
2. ADMIN login.
3. ADMIN creates a USER account.
4. USER login.
5. USER cannot access ADMIN privileges.

### Not yet tested / not claimed as PASS
- USER password change.
- ADMIN password reset for a USER.
- Refresh-token rotation, logout, and session revocation.
- Production behavior of the last-ADMIN deletion/demotion protections.
- Full per-user isolation of vocabulary records through user-facing workflows.

The vocabulary isolation test is deferred because the complete vocabulary-entry and graph-management UI has not been built. This is not a reason to omit automated backend/database ownership tests while implementing the domain and workspace features.

## 5. Remaining product implementation

### Phase 2.4.3 — Gemini analysis and AIProposal lifecycle (COMPLETED; PRs #50–#55)
- Gemini integration using backend-only credentials.
- Typed analysis contracts and structured-output validation.
- AIProposal persistence and lifecycle.
- Backend validation of proposed changes; valid proposals auto-activate and invalid proposals are rejected.
- ChangeHistory traceability.
- Conservative deduplication preserving canonical SenseNode IDs and existing Bonds/Cluster memberships.
- Batch-import analysis against both the incoming batch and the user's existing graph.
- Similarity estimation using the seven approved criteria and shared calibration examples, without unapproved fixed weights or formulas.

### Phase 2.5 — Persistent Graph Workspace and end-to-end integration
- User-facing vocabulary create/read/update/delete workflows over the existing APIs.
- Persistent graph workspace for WordProfiles, SenseNodes, WordformBonds, MeaningBonds, and Clusters.
- Import and AI proposal review workflows.
- End-to-end tests for ownership isolation, role permissions, and the main vocabulary workflows.
- Usability, error handling, and production acceptance closeout.

## 6. Next safe actions

1. Complete Phase 2.4.3D worker integration and its automated tests; do not repeat ADMIN bootstrap or login fixes unless new evidence shows a regression.
2. Build the Phase 2.5 vocabulary workspace and connect it to the existing authenticated APIs.
3. Add automated ownership/isolation tests at service and database boundaries before exposing cross-user workflows.
4. Once vocabulary UI exists, test with two separate accounts and verify neither can read or mutate the other's records.
5. Complete remaining session and password-management acceptance tests.

## 7. Operational safety rules

- Never run `prisma migrate reset` against production.
- Do not drop/recreate production databases or tables to work around migration errors.
- Do not manually mark migrations applied to bypass failures.
- Do not expose credentials in source code, frontend variables, PRs, issues, or chat.
- Do not use wildcard CORS.
- Do not purchase hosting credits, enable paid services, or add paid AI fallback without explicit approval.
- Do not claim a production behavior is verified unless the owner or an authoritative production check confirms it.
- A green CI or preview deployment does not prove production acceptance.

## 8. Related documents

- [The Ongoing](../The%20Ongoing.md) — current roadmap and implementation status.
- [Production Rollout Plan](11_PRODUCTION_ROLLOUT_PLAN.md) — staged rollout and safety gates.
- [Technical Architecture](09_TECHNICAL_ARCHITECTURE.md)
- [Database Schema](10_DATABASE_SCHEMA.md)
