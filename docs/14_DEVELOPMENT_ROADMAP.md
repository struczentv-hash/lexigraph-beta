# Lexigraph — Development Roadmap

**Current main baseline:** PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d`; GitHub still reports PR #114 closed as superseded by PR #115 (not merged). PR #115 carries the PR #114 implementation line and targets `main`.
**Latest completed media milestone:** M3–M6 merged in PR #113. M7/M8 automated implementation is carried in PR #115; live R2 and rendered desktop/mobile QA remain unverified. J/M9 production rollout is prepared behind explicit protected workflow gates.
**Latest completed main milestone:** PR #98. Active implementation: Phase 2.6.7 + 2.6.8 in PR #99 (ChangeHistory, graph refresh, and regression coverage; exact-head CI passed (run #1109); merge pending). UI-1.0 Theme Engine and production Appearance persistence remain owner-verified for Dark/Light, Save, Reload, and Logout → Login.
**Next UI increment:** complete the remaining UI-1.0 QA gates before starting UI-1.1 Navigation Cleanup.

> This roadmap separates merged implementation, planned product work, and production acceptance. A green CI run is evidence of automated checks, not proof of production deployment or owner acceptance.

## 1. Executive status

Lexigraph has moved beyond its initial prototype. The project now has a persistent multi-user vocabulary application, authenticated backend APIs, a graph workspace, import/AI job and proposal infrastructure, and the first set of deterministic linguistic/relationship engines.

**Phase 2.6 progress:** Phases 2.6.0–2.6.6 are complete and merged. Phases 2.6.7 and 2.6.8 are implemented in PR #99; CI passed on the exact latest PR head; owner merge approval remains pending. A separate, owner-approved UI Rework track is defined in `docs/15_UI_REWORK_ROADMAP.md`; UI-1.0 core theme implementation is merged and production Appearance persistence is owner-verified, while broader QA remains open.

This does **not** mean the entire product is finished. The Phase 2.6 closeout PR #99 is merged. The active media closeout is PR #115, which carries M7/M8 implementation from PR #114 (closed as superseded, not merged), reconciles stale documentation, hardens deletion-worker fencing, and prepares gated M9 rollout. The separate UI Rework track covers the completed theme foundation and the remaining gated background customization, navigation cleanup, Vocabulary redesign, unified import presentation, Graph focus mode, and dedicated Bond management tabs. Production acceptance and the offline 60-example Similarity benchmark are separate outstanding tasks.

## 2. Completed milestones

| Area | Status | What is in place |
|---|---|---|
| Repository and architecture foundation | Complete | React/Vite frontend, NestJS API, Prisma/PostgreSQL, CI, modular-monolith architecture. |
| Domain and persistence | Complete | User-owned WordProfiles, SenseNodes, examples, MeaningBonds, WordformBonds, Clusters and memberships; ownership and integrity constraints. |
| Authentication and accounts | Implemented; production acceptance partial | ADMIN bootstrap, login, USER creation, role restrictions, sessions and account APIs. Owner confirmed initial ADMIN/USER flows. |
| Persistent workspace and graph | Complete in code | Vocabulary workspace, graph, manual relationship/Cluster management and manual CEFR assignment/filtering. |
| AI infrastructure | Implemented; provider gated | AIJobs, leases/retries, analysis contracts, AIProposal lifecycle and worker integration. Production Gemini remains disabled. |
| Import & AI Review | Implemented | Batch/sense editor, AIJobs lifecycle visibility, and structured AIProposal review (PR #76 delivered to main through PR #75). |
| Phase 2.6.1 | Complete — PR #67 | Same Word Connection navigation; Directional Attribute editing, clearing and endpoint reversal. |
| Phase 2.6.2 | Complete — PR #68 | Deterministic Wordform verifier, evidence and uncertainty handling, activation-time re-verification. |
| Phase 2.6.3 | Complete — PR #70 | Offline Similarity evaluator, coverage/data-quality diagnostics, error metrics and repeatability reporting. Full 60-example benchmark not yet run. |
| Phase 2.6.4 | Complete — PR #72 | Antonym subtype validation for GRADABLE, COMPLEMENTARY and CONVERSE; readable review metadata; Strength remains 0. |
| Phase 2.6.5 | Complete — PR #73 | AI Cluster operations CREATE, REPARENT, MOVE, MERGE and SPLIT; validation against owned graph context; atomic activation and ChangeHistory. |

## 3. Remaining product roadmap

### Phase 2.6.6 — Batch Import and Proposal Review UX (COMPLETED — PR #76 delivered to main through PR #75)

**Historical goal:** make the existing import and AIProposal capabilities practical for real multi-item use. The implementation is merged; this section records its accepted scope.

Deliverables:
- Support the API's approved multiple-item and multiple-sense capacity in the UI.
- Provide item-level and sense-level validation feedback without losing valid neighboring items.
- Make AIJob states, failures, retries, and completion understandable.
- Replace raw/opaque proposal inspection with a readable before/after review: affected WordProfiles, SenseNodes, Bonds, Clusters and relevant rationale.
- Clearly distinguish AI suggestions from records that were actually activated.
- Preserve backend validation as the authority; do not add an unapproved manual-approval gate or weaken automatic activation semantics.
- Keep provider execution disabled unless the existing free-tier-only and billing-safety requirements are independently satisfied.

Acceptance:
- Tests cover mixed valid/invalid batches, multiple senses, duplicate/canonical SenseNode resolution, job states, proposal rendering and error recovery.
- No cross-user data leakage.
- No changes to approved lexical types or graph semantics.

### Phase 2.6.7 — ChangeHistory and Graph Synchronization

**Goal:** make changes traceable to users and keep the visible graph consistent with persisted state.

Deliverables:
- User-facing ChangeHistory view, scoped to the authenticated owner.
- Show action, affected entity, timestamp, before/after information where available, and AIProposal linkage.
- Present AI-originated and user-originated changes clearly without implying that a proposal was activated when it was only created/rejected.
- Refresh or reconcile graph/workspace state after CRUD, proposal activation, Cluster restructuring, and deletions.
- Preserve existing ChangeHistory retention and ownership rules.

Acceptance:
- Tests cover history visibility/authorization, entity deletion retention rules, AIProposal linkage, and graph refresh after each supported mutation.
- History cannot be used to read another user's records.
- No new history semantics are invented without approval.

### Phase 2.6.8 — Regression and Integration Closeout

**Goal:** verify that the engines and user workflows work together as one coherent product.

Deliverables:
- Cross-engine regression suite spanning Wordform, Similarity, Antonym, Directional Attributes, Clusters, AIProposal activation and ChangeHistory.
- End-to-end tests for import → AIJob → proposal → validation/activation → workspace/graph/history refresh.
- Verify canonical SenseNode preservation, Bond uniqueness, Cluster hierarchy, ownership and atomic rollback on invalid proposals.
- Synchronize README, guides, roadmap, The Ongoing and Development History.
- Produce a clear completion/known-limitations report.

Acceptance:
- CI passes on the exact final PR head SHA.
- No unresolved blocking data-integrity or account-isolation failures.
- Remaining linguistic uncertainty is explicitly documented, not silently converted into fixed rules.
- Production migration and manual acceptance evidence is tracked separately from CI.

## 4. Parallel validation and production-readiness track

These are not silently considered complete by merging code PRs.

### A. Similarity evaluator benchmark
- Run the offline evaluator against the full shared set of 60 Calibration Examples when a laptop is available.
- Use independently prepared prediction-run JSON; the evaluator itself does not call Gemini or another provider.
- Review coverage, missing/invalid predictions, error metrics and repeatability.
- Do not create automatic pass thresholds, fixed weights, tuning, or a new dedup cutoff.

### B. Production account and session acceptance
Owner-confirmed already: frontend reaches Render API; first ADMIN bootstrap/login works; ADMIN can create USER; USER login works; USER is denied ADMIN privileges.

Still to verify through the deployed production app/API:
- Two real USER accounts cannot read or mutate each other's data.
- Password change and ADMIN password reset.
- Refresh rotation/reuse detection, logout and session revocation.
- Last-ADMIN protection.

### C. Neon migration inventory
- Verify which repository migrations have actually been applied to Neon.
- Render build logs on 12 December 2026 confirmed all 11 repository migrations successfully applied to Neon, including CEFR and Directional Attribute constraints.
- Readiness/DB connectivity alone is not proof of migration completion; use the migration deploy log as the evidence recorded for this deployment.
- Do not reset the database or rerun migrations blindly. Any future production migration still requires an explicit owner-authorized and reviewed deployment plan.

### D. AI cost and provider safety
- Gemini remains disabled in production.
- Do not enable paid fallback, paid model use, credits, hosting upgrades or other paid infrastructure.
- A nominal free tier is not sufficient evidence of zero-cost operation; free-tier eligibility and billing safety must be independently confirmed first.

## 5. Current technical boundaries

- Keep the existing stack: Cloudflare Workers Static Assets, Render, Neon, NestJS, Prisma, React/Vite.
- Keep per-user ownership; no Workspace table.
- Supported lexical types remain WORD, PHRASE and IDIOM; grammar structures remain out of scope.
- Do not add Wordform Clusters or Topic Bonds.
- Shared topic membership is not pairwise Similarity; do not infer Similarity transitively.
- Similarity Strength and Confidence remain separate; Antonym Strength remains 0.
- Keep the seven Similarity criteria holistic; no fixed weights/formulas.
- CREATE/SPLIT Cluster threshold remains four distinct suitable SenseNodes; existing smaller Clusters remain valid.
- Preserve canonical SenseNode IDs and existing Bonds during deduplication/restructuring.
- No production data, migration, deployment or provider-setting change without explicit authorization.

## 6. Recommended execution order

1. **PR #115 closeout** — complete main/code/documentation audit and exact-head CI in the single consolidated PR.
2. **M8 external QA** — execute live isolated-R2 tests and rendered desktop/mobile USER/ADMIN media/account-lifecycle QA; record exact commit and evidence.
3. **J / M9 production rollout** — run the protected manual workflow only after M8 external QA passes, production environment secrets/reviewer controls are configured, and migration/backup preflight is complete.
4. **UI-1.0 remaining QA** — responsive, accessibility, keyboard/focus, contrast/compositing, visual regression, and Cloudflare production evidence.
5. **Production account/session acceptance** — two-user isolation, password change/reset, refresh rotation/reuse detection, logout revocation, and last-ADMIN protection.
6. **Similarity benchmark** — run the offline 60-example evaluation when a laptop is available.

UI-1.1 through UI-1.6 are merged. UI-1.7 final QA remains open. Phase 2.6.7 and 2.6.8 are complete: PR #99 is merged and main-push CI run #49044883809 passed. M8 live R2 and rendered desktop/mobile QA remain unverified; do not run J/M9 before these gates pass.

## 7. UI Rework track

The owner approved a separate frontend redesign roadmap in `docs/15_UI_REWORK_ROADMAP.md`.

Confirmed decisions:
- Bond Management uses **separate sub-tabs for each bond type/category**, not one combined management tab.
- Graph Focus Mode uses **Option A**: collapse the main sidebar and nonessential panels while allowing the graph canvas to occupy most of the available screen; retain a visible exit control.
- Vocabulary Library rows show only the English headword and the number of meanings. Full details remain in the selected Word Profile.
- Manual Entry and AI Batch Import are presented under one larger Add Vocabulary area while preserving separate workflows and existing AIJobs/AIProposals behavior.
- Remove the retired Import Prototype; do not remove Import & AI Review.
- UI-1.0 establishes semantic design tokens, a customizable theme foundation, and approved three-level background-image customization (application, workspace, and panel/card). Upload/storage must pass a cost/provider decision gate and enforce strict owner-scoped access. Existing domain behavior, AI worker, and production data remain out of scope.

The detailed phase sequence and acceptance criteria are maintained in `docs/15_UI_REWORK_ROADMAP.md`.

## 8. Scope after Phase 2.6

No Phase 2.7 scope is approved in the current project record. Do not invent a new feature phase yet. After 2.6.8, use the closeout evidence, production acceptance results, and remaining open linguistic questions to propose the next roadmap for explicit owner review.


## 9. UI Rework reference

See [15 — UI Rework Roadmap](15_UI_REWORK_ROADMAP.md) for the approved design-system and three-level background-image customization, Vocabulary, Import, Graph Focus Mode, Bond Management, account/admin, and QA phases. This is a separate product-facing track and does not supersede the Phase 2.6 engineering closeout.


## 10. Media System continuation — M7 + M8

The owner approved M7 Account Deletion & Recovery and M8 Security/Integration/QA in one focused PR.

### M7 — approved policy
- Full purge after seven days: remove the USER account and all user-owned vocabulary, meanings/examples, bonds, clusters/memberships, AI proposals/jobs, ChangeHistory, sessions, appearance/preferences, and user-owned media. Preserve global CalibrationExample records and system-owned media.
- Username remains reserved during retention and becomes reusable only after purge completes.
- Recovery is ADMIN-assisted: USER contacts ADMIN; ADMIN creates and decides the request. A pending request pauses purge for at most seven days; rejection/expiry resumes deletion. Approval is allowed only before purge starts and while recovery data remains intact.
- Revoke sessions and block sign-in/refresh immediately. Restoration never revives old sessions.
- Use durable, idempotent, retryable deletion phases coordinated with R2 object cleanup.

### M8 — approved test approach
- Owner approved a separate non-production R2 test bucket, isolated and least-privilege, containing no production/user data.
- CI must cover lifecycle, authorization, isolation, recovery transitions, purge idempotency, media integrity, and failure/retry paths.
- Live R2 checks cover signed browser PUT/GET/DELETE, ListObjectsV2, permissions, expiry/replay, orphan cleanup, and CORS. UI QA covers desktop/mobile and USER/ADMIN workflows.
- Repository code and mocked tests can proceed without Cloudflare access. Live R2 provisioning/testing requires a connected Cloudflare account or owner-provided test credentials; neither is currently available in this session. Do not mark live integration complete without test-bucket evidence.

The owner requested J/M9 execution on 16 December 2026. Production rollout is prepared in PR #115 but has not been run; it remains gated on M8 live R2 and rendered desktop/mobile QA, production environment configuration, and secure Render/Cloudflare access. No paid upgrade or overage is permitted.


### 10.1 PR #114 implementation checkpoint — 16 December 2026
- M7 code is implemented on the focused PR #114 branch: USER deletion request with seven-day retention, immediate session revocation and auth blocking, ADMIN recovery request listing/creation/approval/rejection, bounded recovery pause, durable retryable purge worker, and M3 media-queue coordination. USER and ADMIN UI controls are included.
- M8 automation currently passes on code checkpoint `516d6c57474d27928a44962ca4bb349104ef7f3f`: push CI `49737239180` (#1319), PR CI `49737245568` (#1320); 37 test files/253 tests, TypeScript/builds, Prisma validation/migration checks, and PostgreSQL constraint checks passed.
- A reusable live R2 harness is available through `npm run api:verify-r2-live`. It requires explicit isolated-bucket confirmation and securely supplied test credentials; it has not been executed because this session has no Cloudflare provisioning connector or test credentials.
- Remaining M8 gates: live R2 permissions/CORS/PUT/GET/DELETE/ListObjectsV2 pagination/expiry/replay tests and rendered desktop/mobile USER/ADMIN QA. Do not claim M7/M8 release-ready until these gates are evidenced. PR #114 was not merged and is now closed as superseded by PR #115; J/M9 execution has been requested by the owner and is staged in PR #115; actual production rollout remains gated on M8 external QA and protected environment configuration.


### 10.2 HTTP lifecycle E2E passed — 16 December 2026
- Exact code head: `516d6c57474d27928a44962ca4bb349104ef7f3f`; Push CI #1319 and PR CI #1320 passed (37 test files/253 tests).
- PostgreSQL-backed HTTP E2E covers both ADMIN recovery decisions, deletion retention, immediate access/login/refresh revocation, username reservation, recovery pause, rejection/resume, approval, audit persistence, and fresh sign-in after recovery.
- Login/deletion now serialize through the same per-user advisory lock and recheck deletion state inside the login transaction. Recovery decisions lock the USER row before deciding, preventing a race with purge start.
- M3 cancelled media deletion jobs are reactivated when account purge removes the last references. The worker still waits for every owned asset to reach DELETED before removing metadata and the USER row.
- M7 application/API/automated verification is complete on the PR #114 implementation line and is carried into PR #115. GitHub still reports PR #114 closed as superseded by PR #115 (not merged); PR #115 is the consolidated review target. M8 live R2 and rendered desktop/mobile QA remain open. J/M9 execution is requested and prepared in PR #115; live production execution remains gated on M8 external QA and secure environment configuration.


### 10.3 Isolated R2 QA execution path
- Added a branch-restricted GitHub Actions workflow that safely skips until the dedicated test-bucket secrets and CORS origin are configured.
- The live harness refuses unmarked bucket names and requires exact bucket-name confirmation. Required secrets: R2 account/access/secret keys, test bucket name, and matching confirmation; required variable: HTTPS CORS origin.
- Once configured by the owner, rerun the workflow to execute live object-storage checks. This workflow does not create a bucket or touch production.


### 10.4 R2 test credential approval gate
- The R2 live-QA job now uses GitHub Environment `lexigraph-r2-test`. The owner must create that environment, require an authorized reviewer, and add only isolated test-bucket credentials as environment secrets.
- The latest workflow run completed with a safe skip because no test secrets were present; live R2 QA remains unverified.


### 10.5 J / M9 — Production rollout (PR #115)
**Owner request:** execute J/M9 in PR #115 (16 December 2026).

**Production rollout sequence**
1. Complete and record M8 live isolated-R2 checks and rendered desktop/mobile USER/ADMIN QA against the exact PR #115 merge candidate. Do not treat the safe-skip workflow result as a live pass.
2. Confirm the production R2 Standard bucket is private and separate from the non-production test bucket. Use a least-privilege S3 API token scoped to that bucket, including object read/write/delete and ListBucket/ListObjectsV2 permissions. Configure exact-origin CORS for the production Worker origin and only the methods/headers required by the app. Never enable public bucket access.
3. Configure Render runtime variables securely: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PRESIGN_EXPIRES_SECONDS`, exact `CORS_ALLOWED_ORIGINS`, and existing database/JWT values. Keep credentials out of source control, frontend variables, chat, and logs.
4. Confirm the direct Neon migration URL is the intended production database. Review migration directories 13–16 in full, confirm backup/restore readiness, and apply with `npm run api:prisma:migrate:deploy`. Never reset or baseline production.
5. Deploy the API through Render, then the frontend through the existing Cloudflare Workers Static Assets configuration. Do not switch to Pages or create a second Worker.
6. Verify `/api/health/ready`, frontend/API connectivity, authenticated media upload/verification/read/delete, USER account deletion/recovery behavior, ADMIN media management, and logs.
7. Verify the media meter, storage allocation, alerts, and stop-at-budget behavior. The guard is best-effort, not a hard invoice cap. Do not enable automatic upgrades or accept paid overage; stop if the chosen account configuration requires an unapproved paid commitment.

**Automation:** `.github/workflows/production-rollout.yml` is manual-only, main-only, and targets GitHub Environment `lexigraph-production`. It requires typed `DEPLOY` and `PASSED` confirmations, environment secrets, migration preflight, migration application, Render deploy hook, Cloudflare deploy, and post-deploy smoke checks. Configure a required reviewer on the environment before use.

**Current execution status:** not deployed. Production access and secrets are not configured here. M8 live R2 and rendered UI QA are still outstanding. The workflow deliberately refuses to run until the exact external QA gate is confirmed.

### 10.6 Main and PR state reconciliation
- The verified GitHub default branch still points to PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d`; PR #114 is closed as superseded by PR #115 (not merged). PR #115 carries the M7/M8 branch content and the new J/M9 work against `main`.
- Do not call M7/M8 merged or production-ready until PR #115 merges and M8 external gates are evidenced. CI success alone does not prove Neon migration application or R2 operation.


### 10.7 Production R2 preflight

- Before production migration, the rollout workflow builds the API and runs `npm run api:verify-production-r2`. This read-only preflight creates a short-lived signed PUT URL without uploading an object, checks the exact Worker-origin PUT CORS response, and performs one bounded ListObjectsV2 request under `users/` to verify bucket-list permission. It does not print object keys or credentials and does not upload/delete objects; the ListObjectsV2 request is one Class A operation outside the app meter.
