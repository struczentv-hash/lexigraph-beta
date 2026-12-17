> Archived reference only. Current context is in [The Ongoing](../The_Ongoing.md); merged work is in [Development History](../Development_History.md); owner tasks are in [The Opened](../The_Opened.md).

# Production Progress & Handover

**Project:** Lexigraph  
**Last updated:** 16 December 2026  
**Environment:** Cloudflare Workers Static Assets + Render API + Neon PostgreSQL  
**Purpose:** Record production outcomes confirmed by the owner, distinguish completed acceptance checks from outstanding checks, and identify safe next actions.

> This document is an operational record. It does not authorize production resets, destructive database operations, paid upgrades, or credential changes.

## 1. Executive status

| Area | Status | Evidence |
|---|---|---|
| Frontend hosting | DEPLOYED | Owner confirmed the production Worker is live at `https://lexigraph-beta.struczentv.workers.dev/`. |
| Backend hosting | DEPLOYED | Render API is `https://lexigraph-beta.onrender.com`; readiness endpoint is `/api/health/ready`. |
| Database | CONNECTED — 12 MIGRATIONS VERIFIED AS OF 13 DEC 2026 | Render build/deploy log confirms 12 migrations were applied at that deployment, including `20261212010000_user_appearance_preferences`. Media migrations `20261215000000_media_asset_metadata`, `20261215010000_media_usage_meter`, `20261216000000_restrict_panel_background_keys`, and account lifecycle migration `20261216010000_account_deletion_recovery` are later repository migrations and are **not confirmed applied to Neon production**. |
| Frontend-to-API connection | VERIFIED BY OWNER | Owner confirmed successful connection after correcting Render CORS. |
| First ADMIN bootstrap | VERIFIED BY OWNER | ADMIN account creation succeeded after PR #47 deployment. |
| ADMIN login | VERIFIED BY OWNER | Login succeeded after PR #48 deployment. |
| ADMIN creates USER | VERIFIED BY OWNER | USER account creation succeeded. |
| USER login | VERIFIED BY OWNER | Newly created USER account login succeeded. |
| USER denied ADMIN privileges | VERIFIED BY OWNER | Owner explicitly confirmed USER cannot access ADMIN privileges. |
| Appearance persistence | VERIFIED BY OWNER | Dark/Light Appearance saves successfully and survives page reload and Logout → Login after the production Appearance migration was applied. |
| Account isolation / role authorization E2E | CI PASS — PR #63 | Automated E2E script verifies cross-user access/mutation boundaries, role restrictions, password/session operations, logout, and graph/AI ownership. This is CI evidence, not production UI acceptance. |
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
- **PR #60 — Directional Attribute integrity:** restricts dimensions to INTENSITY, FORMALITY, and SPECIFICITY; production migration application is unconfirmed.
- **PR #62 — Phase 2.5.3 Import & AI Review:** authenticated import workflow, AIJobs status, and AIProposal APIs/UI; full batch/sense UI and visual proposal diff remain Phase 2.6 gaps.
- **PR #63 — Phase 2.5.4 account isolation and role authorization E2E:** automated CI verification of cross-user access/mutation, ADMIN/USER authorization, password operations, session revocation, logout, Bonds, Clusters, AIJobs, and AIProposals. Exact head SHA: `c3b8f40cf1de344a28260b40fb526fc991f86cd9`; push and pull_request CI both passed.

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

The owner confirmed the frontend could reach the API after the Render CORS correction. The exact current dashboard environment-variable values were not independently inspected. Render build/deploy logs now provide production evidence for all 12 migrations then present, including Appearance; do not infer future migration status from this historical log.

## 4. Authentication acceptance record

### Confirmed PASS
1. First ADMIN creation through the deployed setup flow.
2. ADMIN login.
3. ADMIN creates a USER account.
4. USER login.
5. USER cannot access ADMIN privileges.

### Automated CI coverage — PR #63
The PR #63 E2E suite exercises USER password change, ADMIN reset of a USER password, session revocation, logout, refresh-token reuse handling, last-ADMIN protections, and cross-user resource access/mutation. CI passed on the exact PR head SHA. These results verify the automated test environment, not the deployed production environment.

### Not yet confirmed in production / not claimed as PASS
- Two real USER accounts remain isolated through the deployed UI/API.
- USER password change and ADMIN password reset work against production sessions as expected.
- Refresh-token rotation/reuse detection, logout, and session revocation behave as expected in production.
- Production behavior of last-ADMIN deletion/demotion protections.
- Application status of all repository migrations on Neon.

Vocabulary CRUD is available through PR #56, graph/relationship UI through PR #57, Import & AI Review integration through PR #62, and automated account-isolation E2E through PR #63. Phase 2.5 is complete in the repository. Validate deployed cross-account isolation with separate USER accounts before treating production acceptance as complete.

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

### Phase 2.5 — Persistent Graph Workspace and end-to-end integration (COMPLETED in repository; PRs #56–#63)
- **2.5.1 Vocabulary workspace — COMPLETED (PR #56):** persistent WordProfile/SenseNode CRUD and SenseExample creation/display.
- **2.5.2 Graph visualization and relationships — COMPLETED (PR #57):** persisted graph explorer, Similarity/Antonym filtering, MeaningBond and WordformBond controls, and Cluster creation/membership management.
- **CEFR band feature — COMPLETED (PR #58 merged):** optional nullable `WordProfile.cefrBand` (`A1`–`C2`); users can assign, edit, or clear it manually. AI assignment is deferred.
  - **Standard:** multi-select bands; show only matching WordProfiles and Bonds whose two endpoints are both visible. MeaningBond visibility follows the active Similarity/Antonym mode; WordformBond visibility follows its display toggle.
  - **Custom:** choose one primary band and allowed neighboring bands. Show all primary-band profiles, then only directly connected profiles in allowed bands (exactly one hop; no recursion). MeaningBond/WordformBond expansion respects their respective active display filters.
  - Antonym Filter remains independently combinable. Relationship-management controls use the complete node list rather than the filtered display list, so filtering does not block relationship creation. Empty results have an explanatory state.
  - Migration `20261211030000_word_profile_cefr_band` creates the enum and nullable WordProfile column. It is additive and has **not** been confirmed applied in production. Migration `20261212000000_restrict_directional_dimensions` was merged in PR #60. It revalidates existing Bond rows and intentionally fails if dimensions outside INTENSITY, FORMALITY, and SPECIFICITY are already stored. Its production application is not confirmed. Apply/verify only after SQL review and explicit production-migration authorization.
- **2.5.3 Import & AI Review — COMPLETED (PR #62):** import/review UI and AIJobs/AIProposal integration are merged. Full batch/sense UI and visual proposal diff remain open.
- **2.5.4 Account isolation and role authorization E2E — COMPLETED (PR #63):** automated CI tests are merged and passed; deployed production acceptance remains outstanding.

## 6. Next safe actions

1. Complete production acceptance with two separate USER accounts, including cross-account data isolation, session/password lifecycle, and last-ADMIN protections.
2. Continue the UI-1.0 responsive, accessibility, composited-contrast, visual-regression, and Cloudflare production-deployment checks.
3. Run the offline 60-example Similarity benchmark when a laptop is available; it does not require provider activation.
4. Keep Gemini disabled unless free-tier-only eligibility and billing safety are independently confirmed.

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

- [The Ongoing](../The_Ongoing.md) — current roadmap and implementation status.
- [Production Rollout Plan](../roadmap/01_phase-1_foundation.md) — staged rollout and safety gates.
- [Technical Architecture](../technical/01_architecture.md)
- [Database Schema](../technical/02_database_schema.md)


## 8. Media System M7/M8 and M9 production rollout status — 16 December 2026

- PR #113 M3–M6 is merged at `f6b61d5bc9e372c0f37e000d7695297f98ad197d`.
- GitHub initially reported PR #114 as open and unmerged; it was then closed as superseded by PR #115, without merging. `main` remains at the PR #113 merge commit. Its M7/M8 implementation is carried forward in PR #115, which targets `main`.
- M7 migration `20261216010000_account_deletion_recovery` is present in the PR #115 candidate but is not confirmed applied to Neon. The two Media System metadata migrations and panel-key migration are also not confirmed applied to production.
- M8 unit/HTTP/PostgreSQL CI passed on the PR #114 code line; this does not replace live R2 transfer/listing/CORS/permissions tests or rendered desktop/mobile USER/ADMIN QA. Both external gates remain open.
- The owner requested J/M9 execution. PR #115 prepares a manual, main-only, protected production workflow. It requires production environment secrets and explicit M8 external QA confirmation before it can apply production migrations, trigger Render, deploy Cloudflare, and smoke-test the result.
- No production R2 bucket, credentials, Neon migration, Render deploy, or Cloudflare production deploy has been performed by this PR. The production workflow has not been run. Do not enable paid upgrades or incur paid overage; the application-side media meter is not a hard billing cap.


- PR #114 was closed as superseded (not merged) after its full code diff was verified to be carried in PR #115. PR #115 is the only active review target for M7/M8/J.
