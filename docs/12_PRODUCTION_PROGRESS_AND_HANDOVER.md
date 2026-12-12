# Production Progress & Handover

**Project:** Lexigraph  
**Last updated:** 12 December 2026  
**Environment:** Cloudflare Workers Static Assets + Render API + Neon PostgreSQL  
**Purpose:** Record production outcomes confirmed by the owner, distinguish completed acceptance checks from outstanding checks, and identify safe next actions.

> This document is an operational record. It does not authorize production resets, destructive database operations, paid upgrades, or credential changes.

## 1. Executive status

| Area | Status | Evidence |
|---|---|---|
| Frontend hosting | DEPLOYED | Owner confirmed the production Worker is live at `https://lexigraph-beta.struczentv.workers.dev/`. |
| Backend hosting | DEPLOYED | Render API is `https://lexigraph-beta.onrender.com`; readiness endpoint is `/api/health/ready`. |
| Database | CONNECTED — MIGRATION STATUS PARTIAL | Owner-reported: initial six migrations applied. Migrations #7–#11 are not confirmed; readiness `ok` proves connectivity, not schema completeness. |
| Frontend-to-API connection | VERIFIED BY OWNER | Owner confirmed successful connection after correcting Render CORS. |
| First ADMIN bootstrap | VERIFIED BY OWNER | ADMIN account creation succeeded after PR #47 deployment. |
| ADMIN login | VERIFIED BY OWNER | Login succeeded after PR #48 deployment. |
| ADMIN creates USER | VERIFIED BY OWNER | USER account creation succeeded. |
| USER login | VERIFIED BY OWNER | Newly created USER account login succeeded. |
| USER denied ADMIN privileges | VERIFIED BY OWNER | Owner explicitly confirmed USER cannot access ADMIN privileges. |
| Vocabulary workspace | IMPLEMENTED | PR #56 delivered persistent WordProfile/SenseNode CRUD and SenseExample creation/display for authenticated ADMIN and USER accounts. |
| Graph visualization and Bond/Cluster controls | IMPLEMENTED IN PR #57 | Persisted graph explorer, Antonym Filter, relationship management, and Cluster controls are merged. |
| CEFR band assignment/filtering | MERGED — PR #58 | Optional manual WordProfile band (`A1`–`C2`), Standard multi-band filter, and Custom exactly-one-hop expansion are merged to `main`. The migration is included in the repository; production application is not confirmed. CI validates all migrations on ephemeral PostgreSQL only. |

The owner-confirmed browser and account tests are production acceptance evidence. The assistant did not access the owner's private credentials or independently operate the production dashboard.

## 2. Relevant merged implementation

- **PR #41 — Phase 2.4.1 Global CalibrationExamples:** shared system-wide calibration examples, including the approved 60 scored examples.
- **PRs #42–43 — Phase 2.4.2 AIJobs Queue:** idempotent enqueue, concurrent-safe claiming, renewable leases, stale-claim recovery, retries, and user-scoped visibility.
- **PR #44 — Wrangler configuration:** Cloudflare Workers Static Assets configuration.
- **PR #45 — Pin Wrangler CLI:** reproducible deployment command.
- **PR #46 — Production API configuration:** production frontend defaults to the Render API origin; Cloudflare-specific connection diagnostics.
- **PR #47 — ADMIN bootstrap advisory-lock fix:** Prisma-compatible scalar result from the transaction-scoped PostgreSQL advisory lock.
- **PR #48 — Login advisory-lock fix:** Prisma-compatible scalar result for per-user login session locking; adds a regression test.
- **PR #49 — Documentation closeout:** records production authentication acceptance and roadmap.
- **PRs #50–#55 — Phase 2.4.3:** Gemini adapter, analysis contracts, source-sense mapping, AIProposal lifecycle, worker integration, and lease/runtime validation hotfix. Gemini remains disabled by default.
- **PR #56 — Phase 2.5.1 Vocabulary Workspace:** authenticated persistent CRUD for WordProfiles and SenseNodes, plus SenseExample creation/display.
- **PR #57 — Phase 2.5.2 Graph Workspace:** interactive graph, Similarity/Antonym filter, MeaningBond/WordformBond controls, and Cluster management.
- **PR #58 — CEFR assignment and graph filters:** optional manual CEFR band on WordProfiles; Standard multi-band filtering; Custom one-hop expansion within allowed bands; Antonym Filter remains independently combinable. CI verifies the migration against ephemeral PostgreSQL, not production Neon.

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

The owner confirmed the frontend could reach the API after the Render CORS correction. The exact current dashboard environment-variable values were not independently inspected. Neon migration status beyond the initial six owner-reported migrations remains unverified; do not infer it from CI.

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

Vocabulary CRUD is available through PR #56 and the graph/relationship UI is merged through PR #57. Automated backend/database ownership tests remain required; validate isolation with separate USER accounts.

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
- **2.5.1 Vocabulary workspace — COMPLETED (PR #56):** persistent WordProfile/SenseNode CRUD and SenseExample creation/display.
- **2.5.2 Graph visualization and relationships — COMPLETED (PR #57):** persisted graph explorer, Similarity/Antonym filtering, MeaningBond and WordformBond controls, and Cluster creation/membership management.
- **CEFR band feature — COMPLETED (PR #58 merged):** optional nullable `WordProfile.cefrBand` (`A1`–`C2`); users can assign, edit, or clear it manually. AI assignment is deferred.
  - **Standard:** multi-select bands; show only matching WordProfiles and Bonds whose two endpoints are both visible. MeaningBond visibility follows the active Similarity/Antonym mode; WordformBond visibility follows its display toggle.
  - **Custom:** choose one primary band and allowed neighboring bands. Show all primary-band profiles, then only directly connected profiles in allowed bands (exactly one hop; no recursion). MeaningBond/WordformBond expansion respects their respective active display filters.
  - Antonym Filter remains independently combinable. Relationship-management controls use the complete node list rather than the filtered display list, so filtering does not block relationship creation. Empty results have an explanatory state.
  - Migration `20261211030000_word_profile_cefr_band` creates the enum and nullable WordProfile column. It is additive and has **not** been confirmed applied in production. Migration `20261212000000_restrict_directional_dimensions` was merged in PR #60. It revalidates existing Bond rows and intentionally fails if dimensions outside INTENSITY, FORMALITY, and SPECIFICITY are already stored. Its production application is not confirmed. Apply/verify only after SQL review and explicit production-migration authorization.
- **2.5.3 Import/review UI — NOT STARTED:** connect import UI to AIJobs and AIProposals; do not enable Gemini without independently verified free-tier-only safety.
- **2.5.4 End-to-end acceptance — NOT STARTED:** ownership isolation, role permissions, session/password operations, usability, and production closeout.

## 6. Next safe actions

1. Inspect Neon migration history against all eleven migrations. The initial six are owner-reported applied; migrations #7–#11 are unconfirmed. Apply only missing migrations after SQL review and explicit authorization; CI success alone does not prove production status.
2. Implement Phase 2.5.3 import and AIProposal review UI, keeping Gemini disabled unless free-tier-only safety is independently confirmed.
3. Complete Phase 2.5.4 end-to-end ownership/isolation tests at service, database, and user-facing boundaries.
4. Test with separate USER accounts and verify neither can read or mutate the other's records.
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
