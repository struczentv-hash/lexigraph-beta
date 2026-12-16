# Development History

**Project:** Lexigraph  
**Document status:** Historical implementation record  
**Last updated:** 16 December 2026  
**Current main baseline:** `a8cbdefccaf7b95d152b96e04ea3b1b9844e2fa4` (PR #112; Media System metadata schema)  
**Coverage:** Merged repository work from the initial application foundation (PR #1) through PR #112. PR #113 implementation is recorded separately as unmerged branch work.

> This document records what was implemented and merged, grouped by the project's version/phase history. It distinguishes application features from documentation, development-tooling, and infrastructure work. A merged PR or green CI does not, by itself, prove that a feature was accepted in production. Production confirmations and outstanding checks are called out separately.

### PR #113 — Media System M3–M6 (implementation branch; not yet merged)
- Branch: `feat/media-m3-m6-complete-system`, based on the PR #112 merge commit `a8cbdefccaf7b95d152b96e04ea3b1b9844e2fa4`.
- M3: added media upload intent, short-lived staging PUT URL, reservation/quota checks (4 MiB per image, 150 MiB/account, five uploaded backgrounds), post-upload verification, lossless metadata stripping, immutable final object-key rotation, and monthly best-effort storage/operation budget guard.
- M4: added avatar selection, username-initial fallback, authenticated-shared avatar reads, replacement behavior, and short-cache signed read URLs.
- M5: added application/workspace/panel background preferences, validated presentation settings, inheritance/reset, Shuffle, and Profile & Media UI with previews.
- M6: added ADMIN inspection and media override for USER accounts, plus explicit promotion of an ADMIN-owned upload to a verified system draft and separate publication action.
- Added a retryable 72-hour media deletion queue and unit tests for permission policy, image decoding/metadata sanitation, and R2 signing behavior.
- These changes remain unmerged on the Draft PR branch. The `sharp` dependency and root `package-lock.json` are synchronized. Code-head CI passed on `c486b21c9596c9c9d8c63226829507eb13b86bc6` (35 test files, 244 tests; push run `49721664383`, pull_request run `49721672976`). No live R2 bucket, production secrets, production migration, or deployment was created.


### PR #77 — Gemini model compatibility default
- Updated the backend default model from the retired `gemini-2.5-flash-lite` identifier to `gemini-3.5-flash-lite`, the replacement identified in Google's model lifecycle documentation.
- Updated the provider test to assert the new default while preserving explicit `GEMINI_MODEL` overrides.
- Synchronized `.env.example`, README, the AI Operating Guide, and The Ongoing.
- Kept `GEMINI_ENABLED` default-off; no API key, provider activation, Gemini request, paid fallback, deployment, or production environment change was made.
- CI and PR review status must be recorded only after checks finish on the exact PR head.


### PR #74 — Consolidated Development Roadmap
- Added `docs/14_DEVELOPMENT_ROADMAP.md` with completed Phase 2.6.0–2.6.5 milestones, remaining 2.6.6–2.6.8 work, production acceptance, evaluator benchmark, and cost/provider boundaries.
- Synchronized `The Ongoing.md`, `docs/13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md`, and `docs/08_OPEN_QUESTIONS.md`.
- Corrected stale Phase 2.6.5 status references and malformed newline escapes in the documentation set.
- Documentation-only: no application code, schema/migrations, production data, deployment, or provider settings changed.

### PR #73 — Phase 2.6.5 AI Cluster Engine
- Extended batch-analysis context with the authenticated user's existing Clusters, parent relationships and exact memberships.
- Added optional structured Cluster operations: CREATE, REPARENT, MOVE, MERGE and SPLIT. The contract remains backward-compatible with older proposal payloads that omit Cluster operations.
- Added deterministic validation of operation sequences against the supplied user-owned graph: exact references, ownership, membership preconditions, minimum four distinct SenseNodes for newly created Clusters, explicit split parent, and acyclic hierarchy.
- Revalidated the operations against current database state inside the AIProposal activation transaction; activated the complete operation set atomically.
- Defined stable operation semantics: MERGE preserves the explicit target identity/metadata, transfers memberships and reparents direct source children; SPLIT preserves the source and moves selected memberships to a new Cluster; MOVE removes source memberships and adds them to the target.
- Recorded Cluster and membership changes in ChangeHistory with AIProposal linkage; preserved WordProfiles, canonical SenseNode IDs, MeaningBonds and WordformBonds.
- Added validator coverage and AIProposal activation/rejection tests. GitHub Actions CI passed on the exact final PR head `257a7faf86e41a16fb3f88353c4b005710e82ddb`.
- Merged to `main` at `22bf8a860a91f927e3c6c87e597db26cbda6d808` on 12 December 2026.
- No schema/migration, production data, deployment, Gemini execution, or paid-provider activation.

## 1. How to read this history

- **Implemented** means the relevant code/configuration was merged into `main`.
- **Documentation / planning** means the PR recorded or clarified decisions and status; it should not be read as implementation of the planned feature.
- **Prototype** means an early implementation existed, but its limitations are stated.
- **CI verified** means the repository's automated checks covered the work. It does not imply production deployment, production migration, or manual acceptance.
- PR numbers are the canonical links to the merged implementation record. Some PRs were stacked on a feature branch and a later PR carried the reviewed work into `main`; both are identified to avoid counting a branch-only merge as a separate feature.

## 2. Initial repository and product foundation — before version 1.2.5

### PR #1 — Initial Lexigraph application foundation
- Created the initial React 19 + TypeScript + Vite frontend scaffold and npm scripts for development, type checking, and production build.
- Added the initial Lexigraph landing/system-overview screen, describing Word Profiles, Sense Nodes, Bonds, Clusters, and the future AI workflow.
- Added the first client-side MeaningBond and WordformBond domain types/validation, plus the initial HTML entry point and environment-file ignore rules.
- This was a development foundation, not yet a persistent vocabulary workspace or connected backend.

### PRs #2–#4 — Architecture documentation and development environment
- **PRs #2–#3:** Synchronized the Project Guide with the approved Modular Monolith direction and clarified which technical choices were approved versus still undecided.
- **PR #4:** Added a reproducible npm lockfile and GitHub Actions CI using Node.js 22. CI installed exact dependencies, ran TypeScript checks, and produced a frontend build.

### PRs #5–#7 — Domain model and approved data rules
- **PR #5:** Established the first domain foundation: Same Word Connection, Directional Attributes, ChangeHistory, AI proposal validation state, and validation rules for MeaningBonds, WordformBonds, Same Word Connections, and Cluster membership/hierarchy. Added focused domain tests.
- **PR #6:** Aligned domain types and documentation with the approved multi-user model. Added/clarified `userId`, lexical type, AmE-only pronunciation, per-SenseNode POS, separate SenseExamples, proposal lifecycle, same-user ownership, unordered-pair uniqueness, and Cluster invariants.
- **PR #7:** Synchronized domain types and schema documentation: approved POS values, neutral A/B relationship endpoints, MeaningBond and Antonym metadata, Directional Attribute structure, ClusterMembership fields, nullable validation/history fields, and Grammar Structure rejection rules.

### PRs #8–#9 — Basic vocabulary import prototype
- Added a frontend-only vocabulary import screen for `WORD`, `PHRASE`, and `IDIOM`, with POS, optional AmE IPA, context/register/connotation/intensity, and example capture.
- Re-importing an item in the same session extended its profile.
- **Important limitation:** this was an in-memory React prototype. It had no backend, database persistence, authentication, or AI integration; refreshing the page cleared its data.
- PR #8 first merged into a feature/schema branch; PR #9 promoted the prototype into `main`.

### PR #10 — Initial backend and Prisma schema scaffold
- Added the NestJS API workspace and `GET /api/health`.
- Added the initial Prisma schema for the approved domain tables and enums.
- Added backend scripts and CI for TypeScript compilation and Prisma schema validation.
- This was a scaffold only: no connected production database, persisted vocabulary CRUD, authentication, AI provider, or Bond/Cluster APIs yet.

## 3. Version 1.2.5 — Documentation consolidation and domain/schema consistency

**Version outcome:** Closed after its documentation work and the explicitly approved 1.2.5.6 consistency hotfix.

### 1.2.5.1–1.2.5.4 — Project record and guide synchronization (PR #11)
- Established `The Ongoing.md` as the persistent version, roadmap, deferred-work, and Changed History record.
- Consolidated the core domain, AI/calibration, account/deletion, and architecture documentation.
- Recorded the documentation-only boundary for the parent version and preserved earlier repository milestones without inventing version numbers for them.

### 1.2.5.5 — Post-merge closeout (PR #12)
- Verified the merge of PR #11 and corrected stale pending/merged status references.
- Recorded the closeout in the version history.

### 1.2.5.6 — Domain/schema consistency hotfix (PR #13)
- Removed the unapproved `GENERALITY` Directional Attribute dimension and corrected stale Antonym Filter documentation.
- Added Prisma models for `CalibrationExample` and `AIJob`, bringing the documented schema to 12 approved domain models at that point.
- Defined the calibration-record and AI-job/idempotency data shapes.
- Synchronized ownership, domain, calibration, and implementation documentation.
- This was a targeted, explicitly recorded exception to the documentation-only parent-version scope; it did not yet implement migrations, Prisma Client integration, or a connected database.

### Formal transition (PR #14)
- Closed version 1.2.5 and set version 1.2.6 as the Backend Foundation.
- Preserved the prior Changed History rather than replacing it.

## 4. Version 1.2.6 — Backend Foundation

**Version outcome:** The Prisma/PostgreSQL foundation, ownership integrity, database verification, and resilient readiness behavior were merged.

### 1.2.6.1–1.2.6.3 — Prisma and database foundation (PR #15)
- Integrated Prisma 7 with the PostgreSQL driver adapter and NestJS PrismaService/PrismaModule.
- Generated Prisma Client as part of backend validation/build and moved the API workspace to Node ESM as required by Prisma 7.
- Configured runtime database access and generated the initial Prisma migration.
- Added database-level integrity constraints for unordered Bond-pair uniqueness, self-link rejection, WordformBond level/evidence checks, MeaningBond type/strength/Antonym consistency, Directional Attribute JSON validation, Cluster constraints, CalibrationExample scores, and AIJob attempt counts.
- CI applies migrations against ephemeral PostgreSQL; this does not apply them to production Neon.

### 1.2.6.4–1.2.6.5 — Ownership, data integrity, and database verification (PR #16)
- Enforced same-user ownership for WordformBonds, MeaningBonds, ClusterMemberships, and ChangeHistory-to-AIProposal references.
- Prevented ownership transfers on user-scoped root records and cross-user SenseNode moves.
- Prevented multi-level Cluster hierarchy cycles while preserving same-user parent links.
- Preserved recursive Cluster deletion behavior and ChangeHistory retention.
- Expanded PostgreSQL integration verification for ownership, hierarchy, cascades, and history behavior.

### 1.2.6.6 — Runtime readiness and resilience (PR #17)
- Made API startup non-blocking when the database is missing or temporarily unavailable.
- Added bounded retry/backoff and continued readiness probing after the initial retry window.
- Kept `/api/health` as database-independent liveness.
- Added `/api/health/ready`, which checks database connectivity and reports not-ready when PostgreSQL is unavailable.
- Documented the Render readiness path.

### 1.2.6.7 — Neon pooled/direct connection separation (PR #18)
- Reserved `DATABASE_URL` for the pooled runtime API connection.
- Added `DATABASE_URL_UNPOOLED` for direct Prisma CLI/migration connections.
- Updated environment examples, CI, and deployment documentation without committing credentials or running production migrations.

### 1.2.6.8 — Consistency cleanup (PR #19)
- Added runtime validation for Directional Attribute dimensions and relation values, including duplicate-dimension rejection.
- Added tests for supported and rejected values.
- Reconciled API, database, open-question, and ongoing-version documentation with the implemented readiness and Neon connection behavior.

## 5. Version 1.2.7 — Authentication, authorization, and account UI

**Version outcome:** Authentication and account-management foundations, one-time ADMIN bootstrap, role-aware UI, and initial production setup support were merged.

### 1.2.7.1 — Persisted sessions and password hashing (PR #20)
- Added persistent `AuthSession` records and a migration.
- Stored refresh-token hashes rather than raw refresh tokens.
- Added expiry, revocation, multiple-session tracking, and last-used metadata.
- Added Argon2id password hashing and verification with tests.

### 1.2.7.2 — Login and refresh-session API (PR #21)
- Added username/password login and short-lived HS256 JWT access tokens.
- Added opaque refresh-token issuance and rotation backed by persisted token hashes.
- Added logout/revocation and authenticated `/api/auth/me`.
- Enforced active session state in guarded requests and required a sufficiently strong server-side JWT secret.

### 1.2.7.2 security hardening — Refresh replay and session lifecycle (PRs #22–#23)
- Added consumed-refresh-token tracking and replay detection; reuse revokes the affected session.
- Enforced a maximum of 10 active sessions per user and serialized concurrent login/refresh operations.
- Added scheduled cleanup of old expired/revoked sessions.
- Validated JWT configuration at startup and limited AuthGuard user selection to required fields.
- PR #22 first merged into the authentication feature branch; PR #23 brought the security hardening into `main`.

### 1.2.7.3 — One-time single-ADMIN bootstrap (PRs #24–#25)
- Added a one-time bootstrap for the first and only ADMIN.
- Enforced the single-ADMIN rule in PostgreSQL, including concurrent creation attempts.
- Normalized usernames by trimming surrounding whitespace while preserving case.
- Added bootstrap validation and integration tests.
- PR #24 introduced the feature on the authentication branch; PR #25 carried it into `main`.

### 1.2.7.4 — Preserve the sole ADMIN (PR #26)
- Prevented deletion or demotion of the sole ADMIN after bootstrap.
- Added database regression checks for those prohibited operations.
- Updated schema documentation and the ongoing version record.

### 1.2.7.5 — Account management and authorization (PR #27)
- Allowed ADMIN to create USER accounts only, list accounts, inspect safe account details, and reset USER passwords.
- Allowed authenticated users to change their own passwords after verifying the current password.
- Revoked active sessions on password change/reset.
- Added role metadata/guard and reusable owner-authorization checks.
- Preserved the single-ADMIN invariant and prevented client-supplied role escalation.

### 1.2.7.6 — Login and ADMIN account console (PR #28)
- Added frontend login and in-memory access/refresh token handling.
- Added refresh-on-401 behavior and sign-out.
- Added role-aware application navigation and ADMIN account-management UI.
- Added create/list/view USER account controls, password reset, and self-service password settings.
- Tokens were intentionally not persisted in localStorage/sessionStorage; a page reload requires signing in again.

### 1.2.7.7 — First-run ADMIN setup UI (PR #29)
- Added public setup-status and one-time bootstrap-admin endpoints.
- Added a first-run frontend screen to create the initial ADMIN and transition to login.
- Reused database locking and the single-ADMIN invariant.
- Added exact-origin CORS allowlisting and clearer frontend API-configuration errors.
- At the time, the deployment guidance targeted Netlify + Render; that hosting arrangement was later superseded by Cloudflare Workers Static Assets.

### 1.2.7 build and production rollout stabilization (PRs #30–#34)
- **PR #30:** Excluded test files from the production API TypeScript build while keeping them available to Vitest/CI.
- **PR #31:** Documented staged production rollout, migration preflight, bootstrap gates, frontend configuration, and acceptance checks.
- **PR #32:** Added the production progress/handover record with evidence levels, blockers, and safe next steps.
- **PR #33:** Hardened exact-origin CORS parsing/validation, improved API connection diagnostics, and tested trusted versus untrusted preflight behavior.
- **PR #34:** Reconciled rollout/bootstrap/migration documentation and recorded the then-current production state. The six-migration status was based on owner-reported terminal output, not independent database inspection.

## 6. Phase 2.0 — Documentation closeout and persistent domain roadmap

### PR #35
- Replaced obsolete implementation-plan narratives in `The Ongoing.md` with a current-state tracker.
- Preserved GitHub history as the implementation audit trail.
- Reconciled the then-current implementation/deployment state and established Phase 2.1 completion gates.

## 7. Phase 2.1 — Core Domain APIs

### PRs #36–#37
- Added authenticated CRUD APIs for WordProfiles, SenseNodes, and SenseExamples.
- Validated lexical type, POS, UUIDs, and request fields at API boundaries.
- Enforced ownership through the authenticated identity, immutable ownership relationships, USER isolation, and ADMIN cross-user access.
- PR #36 first merged against the Phase 2.0 branch; PR #37 promoted the implementation to `main`.

### PR #38 — Phase 2.1 closeout verification
- Added PostgreSQL-backed integration verification for persistence, ownership, ADMIN listing, duplicate handling, updates, deletes, and cascades.
- Added the verification to CI.

## 8. Phase 2.2 — WordformBond and MeaningBond APIs

### PR #38
- Added authenticated CRUD APIs for WordformBond and MeaningBond.
- Enforced same-user ownership, no self-links, and unordered-pair uniqueness.
- Restricted WordformBond to WORD profiles, levels 1–4, and non-empty evidence.
- Validated Similarity Strength (0–100), Antonym Strength (0), Antonym metadata, and Directional Attributes.
- Added unit and PostgreSQL-backed integration verification.
- Duplicate unordered pairs return conflict rather than silently creating duplicate relationships.

## 9. Phase 2.3 — Cluster and ClusterMembership APIs

### PR #39
- Added authenticated Cluster create/list/retrieve/update/delete APIs and ClusterMembership operations.
- Enforced same-user ownership for Cluster parents, children, and members.
- Prevented self-parenting and hierarchy cycles.
- Required at least four distinct SenseNodes when creating a new Cluster; existing Clusters may later have fewer members.
- Added atomic initial membership creation, duplicate handling, unit tests, and PostgreSQL integration verification.
- AI-based semantic suitability scoring and AI Cluster generation were not part of this API increment.

## 10. Phase 2.4 — Calibration, AIJobs, and AI proposal processing

### Initial CalibrationExamples API foundation (PR #40)
- Added authenticated CRUD for calibration records, with USER ownership and ADMIN cross-user access.
- Validated Similarity scores and optional source-round metadata.
- This initial per-user design was subsequently replaced by the shared reference-data design in PR #41.

### 2.4.1 — Shared global CalibrationExamples (PR #41)
- Converted CalibrationExamples into shared system-wide reference data without `userId`.
- Seeded the 60 approved scored judgments from Rounds 1–4 (excluding two unrated pairs).
- Allowed authenticated accounts to read the shared set and restricted management to ADMIN.
- Added migration and PostgreSQL verification.

### 2.4.2 — AIJobs queue (PRs #42–#43)
- Added authenticated enqueue/list/detail APIs with per-user ownership and ADMIN visibility.
- Added idempotency and payload-conflict detection.
- Added atomic concurrent queue claiming using PostgreSQL `FOR UPDATE SKIP LOCKED`.
- Added processing leases, lease-token fencing, stale-worker recovery, bounded retries/backoff, and terminal failure handling.
- PR #42 was merged into the Phase 2.4.1 branch; PR #43 brought the queue implementation into `main`.

### Infrastructure transition to Cloudflare Workers (PRs #44–#46)
- **PR #44:** Added `wrangler.jsonc` for the existing React/Vite frontend using Cloudflare Workers Static Assets and SPA fallback.
- **PR #45:** Added a pinned Wrangler deployment command (Wrangler CLI 4.173.0).
- **PR #46:** Set a safe production default for the Render API origin while preserving local Vite proxy behavior and explicit `VITE_API_BASE_URL` overrides.
- The approved deployment architecture became Cloudflare Workers Static Assets (frontend) + Render (NestJS API) + Neon PostgreSQL. The earlier Netlify rollout guidance became historical/superseded.

### Production bootstrap/login fixes and acceptance closeout (PRs #47–#49)
- **PR #47:** Fixed Prisma 7 handling of PostgreSQL advisory-lock queries during first-ADMIN bootstrap.
- **PR #48:** Fixed the analogous advisory-lock query during login/session creation and added a regression test.
- **PR #49:** Recorded owner-confirmed production success for first ADMIN creation, ADMIN login, ADMIN-created USER account, USER login, and USER denial of ADMIN privileges. Updated production architecture and remaining acceptance checks.

### 2.4.3A — Fail-closed Gemini provider (PR #50)
- Added a backend-only Gemini REST adapter using native fetch and structured JSON output.
- Added response-envelope validation, retryable quota/network failure classification, and secret-safe error handling.
- Kept the provider disabled by default behind explicit configuration gates.
- No paid fallback was added. Production activation remains disallowed until free-tier-only eligibility and billing safety are independently confirmed.

### 2.4.3B — Typed batch-analysis contracts (PR #51)
- Added typed batch-analysis inputs/outputs and structured-output schema for sense candidates and relationships.
- Used the seven approved analytical dimensions holistically, without fixed weights or per-dimension scores.
- Kept AI confidence (0–1) separate from Similarity Strength (0–100).
- Validated candidate references and relationships against the incoming batch and existing graph.
- Enforced conservative duplicate handling using canonical SenseNode references.

### 2.4.3B.1 — Source-sense mapping correction (PR #52)
- Added required zero-based `sourceSenseIndex` so each incoming source sense maps unambiguously to its analysis candidate.
- Added validation and regression tests for missing, duplicate, and out-of-range mappings.

### 2.4.3C — AIProposal persistence and activation lifecycle (PR #53)
- Persisted each analysis batch as one user-owned AIProposal.
- Validated complete batches before writing graph data.
- Resolved incoming profiles/senses against the authenticated user's graph and preserved canonical SenseNode IDs for duplicates.
- Atomically created valid WordProfiles, SenseNodes, examples, MeaningBonds, and WordformBonds.
- Rechecked ownership at activation, linked ChangeHistory entries, and used PENDING → VALIDATED → ACTIVATED / REJECTED lifecycle states.
- Rejected invalid batches without partial graph writes.

### 2.4.3D — AIJobs worker integration (PR #54)
- Connected queued `ANALYZE_IMPORT` jobs to the guarded Gemini provider and AIProposal lifecycle.
- Assembled incoming batch, user-owned graph context, and shared calibration examples on the backend.
- Added source-job linkage for retry idempotency and lease-token fencing for graph activation.
- Kept worker polling disabled unless all explicit provider gates are satisfied.

### 2.4.3D hotfix — Lease-fenced rejection (PR #55)
- Prevented stale workers from rejecting proposals after their AIJob lease expired.
- Added transactional lease validation and regression coverage.
- Closed Phase 2.4 and set Phase 2.5 as the next implementation phase.

## 11. Phase 2.5 — Persistent vocabulary, graph workspace, import review, and isolation

### 2.5.1 — Persistent Vocabulary Workspace (PR #56)
- Replaced the USER placeholder with an authenticated, database-backed workspace.
- Added list/search and create/edit/delete for WORD, PHRASE, and IDIOM WordProfiles.
- Added SenseNode CRUD and optional SenseExample creation/display.
- Displayed English definition, Vietnamese meaning, POS, context, register, connotation, intensity, and examples.
- Used owner-scoped APIs for both ADMIN and USER sessions.

### 2.5.2 — Graph Visualization and Relationship Management (PR #57)
- Added an authenticated interactive graph over persisted WordProfiles, SenseNodes, MeaningBonds, WordformBonds, and Clusters.
- Added Similarity/Antonym display modes through the Antonym Filter and independent WordformBond visibility.
- Added Similarity MeaningBond create/edit/delete and WordformBond create/edit/delete controls.
- Added Cluster display, creation from at least four meanings, optional parent selection, membership add/remove, and Cluster deletion without deleting meanings.
- Internal Antonym subtype metadata remained unexposed for manual assignment in the UI.

### CEFR assignment and graph filters (PR #58)
- Added optional, manually assigned CEFR bands A1–C2 to WordProfiles.
- Added Standard multi-band filtering.
- Added Custom filtering with one primary band and explicitly allowed adjacent bands, expanding exactly one graph hop (no recursive traversal).
- Kept Antonym Filter independently combinable with CEFR filtering.
- Added the nullable CEFR enum/column, API validation, migration, and CI checks.
- AI-based CEFR assignment was not enabled.

### Mainline consistency and Directional Attribute integrity (PRs #59–#61)
- **PR #59:** Synchronized docs and CI after the CEFR merge; updated CORS checks to the Cloudflare Worker origin and kept production migration status separate from CI.
- **PR #60:** Corrected the approved Directional Attribute dimensions to exactly `INTENSITY`, `FORMALITY`, and `SPECIFICITY`; rejected `CONNOTATION`, `CONTEXTUAL_SCOPE`, and unknown dimensions; aligned backend/frontend types, API checks, PostgreSQL constraints, and migration.
- **PR #61:** Closed out PR #60 documentation, recorded the 11th migration, and explicitly left Neon production application unconfirmed.

### 2.5.3 — Persistent Import & AI Review (PR #62)
- Added an authenticated import/review workspace for WORD, PHRASE, and IDIOM.
- Connected import requests to the user-scoped AIJobs queue with request idempotency.
- Displayed job status, attempts, errors, and AIProposal outcomes.
- Added authenticated AIProposal list/detail APIs, with USER owner scoping and ADMIN cross-user visibility.
- Kept Gemini disabled and added no paid fallback.
- The initial UI exposes a narrower workflow than the API's full batch/sense capacity; a complete visual proposal diff remains future work.

### 2.5.4 — Account Isolation and Role Authorization E2E (PR #63)
- Added PostgreSQL-backed HTTP E2E coverage through real NestJS routes, Bearer authentication, guards, and Prisma persistence.
- Tested the sole-ADMIN invariant and ADMIN-only user management.
- Tested cross-user access and mutation boundaries for WordProfiles, SenseNodes, SenseExamples, WordformBonds, MeaningBonds, Clusters, AIJobs, and AIProposals.
- Tested ADMIN cross-user visibility, password reset/change, session revocation, and logout.
- Added the E2E script to CI. Both push and pull_request workflows passed on the exact PR head.
- These are automated CI results, not proof that every production UI/session workflow has been manually accepted.

## 12. Phase 2.6 — Linguistic engines and workflow completeness

### 2.6.0 — Documentation baseline and implementation-gap roadmap (PR #64)
- Updated project documentation to record Phase 2.5.3 and 2.5.4 as merged.
- Distinguished repository implementation and CI evidence from production acceptance and Neon migration application.
- Added an implementation-gap status matrix covering relationship authoring, Wordform/Similarity/Antonym/Cluster engines, batch import, AIProposal review UX, ChangeHistory UI, and graph synchronization.
- Published the proposed Phase 2.6.1–2.6.8 delivery sequence with dependencies and acceptance criteria.
- Documentation-only: no application source code, Prisma schema/migration, production database, secret, or deployment configuration changed.

### 2.6.1 — Relationship authoring completeness (PR #67)
- Added Same Word Connection navigation in the graph/workspace: selecting a sense exposes sibling senses in the same WordProfile, and selecting a sibling focuses that sense.
- Added Directional Attribute authoring for exactly the approved dimensions: `INTENSITY`, `FORMALITY`, and `SPECIFICITY`.
- Added create/edit/clear behavior and endpoint reversal. Reversal swaps endpoint IDs and inverts `A_LESS_THAN_B` / `A_GREATER_THAN_B`, while preserving `A_EQUAL_TO_B`.
- Extended the backend update path to accept both endpoint IDs together, validate same-user ownership, and persist endpoint swaps.
- Added UI/API regression tests for reversal, inversion, and ownership. No database schema or migration changes.

### 2.6.2 — Wordform Engine verification (PR #68)
- Added a pure deterministic verifier for Wordform assessments, independent of network services and Gemini.
- Added structured per-level assessments for levels 0–4, with evidence basis/status, explanatory evidence, and optional differing-affix count. The approved precedence is Level 4 → 3 → 2 → 1 → 0.
- Level 3 requires exactly one differing affix; Level 2 requires at least two. Only supported Levels 1–4 with non-empty evidence may persist; Level 0 and unsupported outcomes do not create a WordformBond.
- Missing, conflicting, malformed, or uncertain higher-level evidence remains uncertain; a lower supported level cannot override higher-level uncertainty. `SUBSTRING_RESEMBLANCE` cannot support a WordformBond.
- Restricts candidates to eligible single-token `WORD` profiles; phrases, idioms, and self-pairs are excluded.
- AIProposal activation re-runs verification against the actual owned WordProfile records and persists only a `PERSIST` decision.
- Updated analysis response contracts and prompts; bumped `ANALYSIS_SCHEMA_VERSION` from `1.0` to `1.1`. Added verifier, contract, and activation regression tests.
- Updated [Wordform Engine Guide](03_WORDFORM_ENGINE.md). No database schema/migration changes and no Gemini or paid-provider execution.
- **Important limitation:** the verifier checks internal consistency of the supplied assessment. It does not independently authenticate external dictionary sources or prove model-supplied etymological claims; `SUPPORTED` is an assessment status, not external proof.

**Next planned increment:** Phase 2.6.6 — Batch Import and Proposal Review UX. The documentation-first audit records the current UI/API gap and implementation acceptance criteria in [13 — Implementation Gap Audit & Phase 2.6 Roadmap](13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md) and [14 — Development Roadmap](14_DEVELOPMENT_ROADMAP.md).

### Phase 2.6.3 — Similarity calibration evaluation — PR #70
- Added the pure deterministic evaluator `apps/api/src/ai/similarity-evaluation.ts`, its unit tests, and the offline CLI `apps/api/scripts/evaluate-similarity.mjs`, exposed as `npm run api:evaluate:similarity`.
- The input accepts the shared reference examples plus one or more independently produced prediction runs. Reports include coverage and data-quality diagnostics, MAE, median absolute error, mean signed error, exact-match rate, repeat-run mean/maximum absolute difference, exact agreement rate, and separate Confidence diagnostics.
- Repeatability is calculated only over examples with valid predictions in every run. Invalid Confidence does not invalidate an otherwise valid Strength prediction; Confidence never weights or modifies Strength.
- Added regression coverage ensuring duplicate resolution reuses the canonical SenseNode ID and preserves its existing MeaningBonds and Cluster memberships.
- Explicitly excludes provider calls, automatic tuning, pass/fail thresholds, fixed weights/formulas, new dedup cutoffs, schema/migration changes, and production database changes.
- GitHub Actions CI passed on the exact PR head; merged in commit `a6e504462c69c870d4dcdb33945a38124bc064dd`.
- **Current limitation:** the evaluator is implemented but no real benchmark has yet been run against the complete 60-example reference set. It is an offline CLI, not a Cloudflare UI feature.

### Phase 2.6 documentation closeout — PR #69
- Recorded the merged Phase 2.6.1 and 2.6.2 implementations and synchronized the current roadmap and version tracker.
- Advanced the authoritative main baseline to merge commit `752fe910d016b4835fc12e76b327b801b89af74a`.
- Documentation-only: no application code, database schema/migration, production data, provider setting, or deployment configuration changed.

## 13. Production outcomes confirmed by the owner

The following production behaviors were explicitly confirmed by the project owner:
- The Cloudflare Workers frontend was deployed and accessible.
- The frontend successfully reached the Render API after the CORS correction.
- The first ADMIN account was created successfully.
- ADMIN login succeeded.
- ADMIN created a USER account.
- USER login succeeded.
- USER was denied ADMIN privileges.

These confirmations should not be expanded into claims that all production acceptance is complete.

## 14. Work not yet confirmed or not yet implemented

### Production acceptance / operations still outstanding
- Deployed cross-account isolation using two real USER accounts through the production UI/API.
- Production verification of password change/reset, session revocation, refresh rotation/reuse detection, logout, and last-ADMIN protections.
- Production migration status: owner-provided Render build/deploy logs on 12–13 December 2026 confirm all 12 migrations present at that deployment, including CEFR, Directional Attribute constraints, and `20261212010000_user_appearance_preferences`, were applied successfully to Neon. This is dated deployment evidence, not a guarantee about future migrations.
- A successful readiness response proves database connectivity, not that every migration is present; use the migration deploy log for each deployment.

### Product implementation gaps recorded at the Phase 2.6.0 baseline
- Complete Same Word Connection representation and user-facing authoring.
- Complete Directional Attribute graph UI.
- Dedicated Wordform Engine verification and unresolved linguistic edge cases.
- Repeatable Similarity calibration/evaluation suite.
- Antonym subtype evaluation and complete authoring/review controls.
- AI Cluster candidate generation and AI-managed restructuring.
- Phase 2.6.6 full batch import/sense UI and structured AIProposal review were delivered by PR #76 through PR #75.
- Historical note at the Phase 2.6.0 baseline: user-facing ChangeHistory and stronger graph synchronization regression coverage were still outstanding. Superseded by PR #99, merged 13 December 2026.

### AI and cost boundary
- Gemini adapter/contracts/worker integration exist in the repository, but production Gemini remains disabled.
- Never infer that a provider is free merely because a free tier exists. No paid fallback, paid model, paid service, or automatic upgrade is permitted without explicit prior approval.

## 15. Related project records

- [The Ongoing](../The%20Ongoing.md) — current version and implementation tracker.
- [Project Guide](../README.md) — current approved product and technical direction.
- [Project Overview](00_PROJECT_OVERVIEW.md)
- [Core Data Model](01_CORE_DATA_MODEL.md)
- [Bond System](02_BOND_SYSTEM.md)
- [Wordform Engine](03_WORDFORM_ENGINE.md)
- [Meaning Engine](04_MEANING_ENGINE.md)
- [Similarity Calibration](05_SIMILARITY_CALIBRATION.md)
- [Cluster Engine](06_CLUSTER_ENGINE.md)
- [AI Operating Guide](07_AI_OPERATING_GUIDE.md)
- [Open Questions](08_OPEN_QUESTIONS.md)
- [Technical Architecture](09_TECHNICAL_ARCHITECTURE.md)
- [Database Schema](10_DATABASE_SCHEMA.md)
- [Production Rollout Plan](11_PRODUCTION_ROLLOUT_PLAN.md)
- [Production Progress & Handover](12_PRODUCTION_PROGRESS_AND_HANDOVER.md)
- [Implementation Gap Audit & Phase 2.6 Roadmap](13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md)

## Phase 2.6 — Linguistic engines and workflow completeness

### PR #72 — Phase 2.6.4 Antonym quality and review
- Required exactly one supported internal subtype (`GRADABLE`, `COMPLEMENTARY`, or `CONVERSE`) for every Antonym analysis candidate.
- Enforced subtype validity during analysis parsing, API writes, and AIProposal activation; kept Antonym Strength fixed at 0 and Similarity Strength/Confidence separate.
- Added readable proposal review summaries with endpoints, classification, confidence, and rationale; exposed the internal classification as secondary graph metadata while retaining the user-facing Antonym label and Antonym Filter.
- Added regression tests for all supported subtypes, missing/unknown subtype rejection, invalid transitions, and malformed review payloads.
- No schema/migration, production data, deployment, or provider-setting changes. CI coverage does not establish an independent linguistic benchmark or production acceptance.


### PR #98 — Project status and UI-1.0 QA documentation reconciliation
- Updated `The Ongoing.md`, README, production handover, development roadmap, UI Rework roadmap, UI-1.0 QA checklist, Phase 2.6 roadmap, open questions, and database schema records.
- Reconciled the owner-confirmed production Appearance migration and Dark/Light persistence results without treating manual checks as cross-account or accessibility certification.
- Documentation-only; no application code, schema/migrations, production data, deployment, or provider settings changed.
- PR #98 merged to main at `f2b61ef0ecd5a6a8a875c8c8eb5e3eb919460122`.

### PR #99 — Phase 2.6.7 + 2.6.8 (merged 13 December 2026)
- Adds authenticated owner-scoped/paginated ChangeHistory API and History workspace, transactional history records for manual domain mutations, and Graph refresh on focus/visibility.
- Extends PostgreSQL-backed HTTP E2E for USER isolation, ADMIN visibility, deletion snapshots, and pagination; retains existing engine and proposal atomicity CI coverage.
- Exact-head Lexigraph CI run #1109 passed; owner merge approval is pending. No production migration, data mutation, provider activation, or paid service change is included.


- **13 December 2026:** PR #99 merged at `c9cd07559643cc0426aa2c370b35aeca335eb1d6`; main-push Lexigraph CI run #49044883809 passed. Phase 2.6.7 ChangeHistory and Phase 2.6.8 regression/integration closeout are complete. Started UI-1.1 Navigation Cleanup in a focused PR: removed the retired Import Prototype entry/component while preserving Import & AI Review. No API/schema/migration/provider/production-data changes.


- **13 December 2026:** PR #100 merged at `e640da91149988cb19dd27a853d3195c11b20955`, removing the retired Import Prototype workspace while preserving Import & AI Review. Main-push CI run #49048386123 was still in progress when UI-1.2 work began. Started UI-1.2 in a focused PR: compact Vocabulary library rows show only headword and meaning count, with existing complete Word Profile details and CRUD retained. No API/schema/migration/provider/production-data changes.


- **13 December 2026:** PR #101 merged at `7485b48da7c1e2f7ddd88baab52eb97fb8c75f5f`; exact-head Lexigraph CI run #49048560362 passed. UI-1.2 Vocabulary Redesign is complete: compact library rows show headword and meaning count while the full profile remains intact. Started UI-1.3 Unified Import in a focused branch: one Add vocabulary navigation entry with Manual Entry and AI Batch Import tabs; the original WordProfile/SenseNode APIs and AIJobs/AIProposals pipeline remain separate. Main-push CI run #49048946725 was still running. No API/schema/migration/provider/dependency changes.


- **13 December 2026:** PR #102 merged at `5e40b44c4bce0f770c238cc9f10816173d6e5c55`; exact-head CI run #49049173028 passed. UI-1.3 Unified Import is complete: one Add vocabulary navigation entry with Manual Entry and AI Batch Import tabs; original WordProfile/SenseNode APIs and AIJobs/AIProposals processing remain independent. Main-push CI run #49049470950 was still running when UI-1.4 work began. Started UI-1.4 Graph Focus Mode in a focused PR: viewport-level graph focus with explicit exit, expanded canvas, and hidden nonessential panels. No API/schema/migration/provider/production-data changes.


### UI-1.4 and UI-1.5 — 13 December 2026
- **PR #103 merged:** Graph Focus Mode now provides viewport-level focus with a visible exit control while preserving graph interactions; exact-head CI run #49049599261 passed.
- **UI-1.5 started:** restructure Bond Management into separate Meaning Bonds, Wordform Bonds, and Directional Attributes tabs. Existing APIs, validation, relationship semantics, and Cluster functionality remain unchanged.


### UI-1.5 and UI-1.6 — 13 December 2026
- **PR #104 merged:** Bond Management now has separate Meaning Bonds, Wordform Bonds, and Directional Attributes tabs. Exact-head CI run #49050262927 and main-push CI run #49052802649 passed. Existing API and relationship semantics remain unchanged.
- **UI-1.6 started:** refresh first-time setup/login, ADMIN Overview, User Management, and Account Settings while preserving authentication, authorization, role constraints, pagination, and password/session behavior. No backend or schema changes planned.


## 16. UI Rework implementation — PRs #100–#105 (13 December 2026)

- **PR #100 — UI-1.1 Navigation Cleanup:** removed the retired Import Prototype entry/component while preserving production Import & AI Review.
- **PR #101 — UI-1.2 Vocabulary Redesign:** compact library rows show only the English headword and meaning count; complete Word Profile and CRUD remain.
- **PR #102 — UI-1.3 Unified Import:** one Add Vocabulary area groups Manual Entry and AI Batch Import as separate workflows.
- **PR #103 — UI-1.4 Graph Focus Mode:** viewport-level graph focus with an explicit exit control; graph interactions remain available.
- **PR #104 — UI-1.5 Bond Management:** separate Meaning Bonds, Wordform Bonds, and Directional Attributes tabs; relationship APIs and semantics remain unchanged.
- **PR #105 — UI-1.6 Account & Admin UI:** refreshes setup/sign-in, ADMIN Overview, User Management, and Account Settings while preserving authentication and authorization contracts. Merged at `0ecd475b181c2e3bc22274c3ea62a8ca45d0abfa`; exact-head CI run #49053578228 and main-push CI run #49060160785 passed.
- These UI PRs introduced no backend/API, database/schema, migration, AI-provider, production-data, or dependency changes.
- UI-1.7 Final QA & Documentation is the current closeout phase. Manual rendered, accessibility, contrast, role-regression, and Cloudflare production-deployment checks remain separate evidence gates; do not infer their completion from CI.


### UI-1.7 source-level accessibility follow-up — 13 December 2026
- PR #106 merged at `9e817134521965cda096f7d1e33277b23ed41b48`; main-push CI run #49071405897 passed.
- Follow-up source review identified keyboard-navigation gaps in the Bond Management tablist and missing explicit accessible names on interactive SVG meaning nodes. A focused UI-1.7 QA fix is prepared to add roving tab focus with Arrow Left/Right and Home/End navigation, plus node names derived from headword, part of speech, and meaning.
- These source-level corrections do not replace manual keyboard, screen-reader, responsive, contrast, or production-deployment checks.


### UI-1.7 keyboard accessibility follow-up — PR #107 merged (13 December 2026)
- PR #107 merged to `main` at `7a415abb209724114b9795d4ff5ed9d3a4585f69`.
- Exact-head Lexigraph CI run #49071943262 passed; main-push CI run #49075218867 passed.
- Bond Management tabs now support roving keyboard focus with Arrow Left/Right and Home/End. Interactive SVG meaning nodes expose accessible names derived from the headword, part of speech, and Vietnamese meaning.
- Updated the UI-1.0 QA checklist with these source-level checks. Manual screen-reader, rendered responsive, contrast/compositing, USER/ADMIN browser regression, and Cloudflare production deployment checks remain open; CI does not substitute for those checks.
- No API, database/schema, migration, AI-provider, production-data, dependency, or deployment changes.





## 17. PR #108 — UI-1.7 documentation reconciliation
- Reconciled the UI Rework roadmap, responsive/visual QA checklist, README, The Ongoing, and Development History with the merged UI work and PR #107 accessibility follow-up.
- Exact-head CI run #49075440687 and merge-commit CI run #49086591835 completed successfully.
- Documentation-only; no application source, API, database/schema, migration, provider, dependency, production-data, or deployment change.

## 18. UI-1.7 owner-reported production smoke check — 13 December 2026
- Owner checked the production UI and reported no visible errors. This is recorded as a general smoke check only; no specific viewport matrix, assistive-technology, contrast, USER/ADMIN regression, or deployed-commit evidence was supplied.

## 19. Media System architecture decisions — PR #110 merged (15 December 2026)
- Updated the Media System specification and cross-referenced architecture/roadmap documents to record the user's latest decisions.
- Selected one private R2 bucket with logical System Media/User Media separation, and presigned URL transfer with NestJS authorization and post-upload verification.
- Recorded ADMIN full control over all USER-uploaded avatars/backgrounds and explicit ADMIN promotion of an uploaded image into the system default library.
- Recorded media limits and lifecycle: 4 MB/image, 150 MB/account, five uploaded backgrounds per USER, 72-hour old-object deletion grace period, seven-day deleted-account media retention, and pending restore-request pause pending ADMIN approval.
- Recorded caching rules, free-tier upload/storage lock, need for a separate read/request/egress guard, and unresolved restore SLA, quota reservation, EXIF, and compression decisions.
- This is a documentation-only change. No application source, Prisma schema, migration, R2 bucket, paid resource, or production deployment was changed.


## 20. PR #111 — Media System M0 + M1 Storage Foundation (in progress)
- Resolved M0 decisions: R2 Standard only; verified monthly free-tier allowances; initial Media System allocation of 50% of each allowance, warning at 80% and stopping new URL issuance at 100%; direct presigned URLs can be replayed and Cloudflare provides no R2 hard spending cap, so the guard is best-effort only. Account-level usage reconciliation and explicit residual-risk approval remain mandatory; no zero-cost guarantee is inferred.
- Selected selective System Media delivery using short-lived presigned GET URLs only for published database records and allowlisted System Media keys; the bucket remains private.
- Set the pending account-restoration request deadline to seven days from submission. An unanswered request expires and scheduled deletion resumes.
- Defined atomic per-slot replacement reservation: one in-flight replacement per slot; credit up to the old selected object's size; any positive delta must fit the 150 MB logical quota; old media remains selected until new media verifies; old and staged objects still count toward the global storage budget.
- Selected EXIF/nonessential metadata stripping, with no automatic resizing or recompression in the initial release; retain bounded dimension/pixel validation.
- Added optional NestJS R2 Storage module, strict environment configuration, UUID-based object-key helpers, and Node.js crypto-based S3 SigV4 presigned PUT/GET generation (five-minute default, 15-minute maximum; PUT binds JPEG/PNG/WebP Content-Type).
- Added unit tests for configuration, object-key boundaries, content-type restrictions, URL expiry, disabled storage, and deterministic signing.
- Updated Media System technical specification, architecture, API setup guidance, environment example, and live project tracker.
- No dependency added; no application upload/read controller, Prisma schema, migration, bucket, production secret, paid resource, or deployment change. CI must be evaluated on the exact PR head before merge.


## 21. PR #112 — Media System M2 Database & Media Metadata (in progress)
- Added Prisma metadata enums for media category, source, lifecycle status, visibility, background scope, upload reservation status, and deletion job status.
- Added MediaAsset metadata model with opaque object key, owner/source/category/visibility, verified content metadata, version, publication and deletion lifecycle timestamps. No image bytes or Base64 data are stored in PostgreSQL.
- Added User selected-avatar reference, BackgroundPreference scope records, MediaUploadReservation with replacement target and quota credit, and MediaDeletionJob queue metadata.
- Added PostgreSQL constraints and triggers for source/owner/key namespace consistency, public publication state, supported content types, 4 MiB metadata ceiling, verified active-asset metadata, background scope keys, selected avatar/background ownership and visibility, reservation ownership, and preventing selected media from being invalidated.
- Added migration only; no runtime upload/read API, R2 bucket, production credentials, deployment, or paid service is introduced. D/M3 and E/M4 remain subsequent focused PRs after this schema foundation is reviewed and merged.


## 22. PR #113 follow-up audit — 16 December 2026
- Restricted PANEL background preferences to the registered keys `page-content` and `content-card` in the shared policy validator; added regression coverage for both accepted keys and arbitrary-key rejection.
- Added a follow-up PostgreSQL migration that deletes unsupported legacy PANEL preferences before replacing the broad length-only CHECK constraint with the same two-key allowlist.
- Hardened public MediaAsset serialization to return an explicit safe-field allowlist, preventing internal SHA-256 values, object keys, upload reservation relations, or future internal columns from leaking through broad Prisma objects.
- Updated the Media System specification to record the strict panel-key invariant and corrected stale lockfile/CI and frontend refresh statements. No production migration, R2 bucket, credential, or deployment was run.
- Exact-head CI must be checked after this commit; R2 direct-transfer and live production behavior remain unverified.


## 25. PR #113 signed URL cache and expanded service regression tests — 16 December 2026
- Added a frontend in-memory signed read-URL cache keyed by asset ID and version. A cached URL is reused until 30 seconds before expiry; the cache is cleared when the signed-in account changes. This reduces duplicate read-url requests across page switches and visibility refreshes without extending URL expiry.
- Coverage correction on 16 December: the checked-in MediaService suite now covers upload input guards, cross-account completion denial, panel-key validation, ADMIN-to-ADMIN restrictions, expired-reservation cleanup queueing, idempotent completion with safe-field assertions, unpublished system-avatar rejection, and quota boundaries.
- Exact-head CI passed on commit `3d3307c52839dff6994c550f0ccc9b055dba6472` (push run `49676144310`, pull_request run `49676154658`). This is a historical checkpoint only; later code changes are validated separately.
- No R2 bucket, production credentials, production migration, deployment, or merge was performed.


## 26. PR #113 quota boundary regression tests — 16 December 2026
- Added MediaService upload-intent tests for the exact 150 MiB account quota boundary and one-byte-over rejection.
- Added tests for the five-background maximum (fifth accepted, sixth rejected) and replacement quota credit against the replaced asset's committed size.
- Exact-head push and pull_request CI passed on commit `009dd54298999e7fe5d66e45efc08fefad40fb17` (run IDs `49676774733` and `49676782511`). This checkpoint preceded the later audit fixes.
- No production migration, R2 bucket provisioning, production credentials, deployment, or merge was performed.

## 27. PR #113 final audit checkpoint — 16 December 2026
- Removed the remaining 120-second signed-URL polling loop from `MediaWorkspace.tsx`; added an in-memory cache keyed by asset ID/version with a 30-second expiry margin, account-change invalidation, and visibility-based refresh.
- JPEG sanitation now removes COM comment segments. Added real JPEG comment-removal/decoding and WebP sanitation/decoding tests. Invalid background scope keys/settings now map to HTTP 400.
- Added quota tests for the exact 150 MiB boundary, one-byte-over rejection, fifth/sixth background limits, and replacement credit. The earlier documentation overstated MediaService coverage; expired-reservation cleanup, idempotent completion, and unpublished-system-asset service tests remain absent.
- Exact-head CI passed on `f066bb33c6ef332c9b5aa9c917cd9fcf51c1cec8` (push run `49717698331`, pull_request run `49717706575`): 35 test files and 238 tests passed, along with frontend/backend builds, Prisma validation/migration checks, PostgreSQL verification, and API readiness checks.
- Remaining risks: no live R2 browser transfer test; the deletion worker's 10-minute stale-job reclaim has no lease/fencing token and can permit a late worker to overwrite a completed job status; best-effort staging cleanup can leave untracked objects if a still-valid PUT URL is replayed, and no orphan sweeper is implemented. Schema-level lease and staging-key tracking changes remain unapproved.
- PR #113 remains Draft and unmerged. No R2 provisioning, production credentials, production migration, deployment, or paid service was performed.

## 28. PR #113 D/M3 completion hardening — 16 December 2026
- Deletion worker claims use the `updatedAt` timestamp returned by the PROCESSING claim as a fencing token. Every later completion, defer, or failure update uses compare-and-set on `(job id, PROCESSING, updatedAt)` and advances `updatedAt`; a reclaimed worker invalidates the old token. No schema migration was needed.
- Added a restricted SigV4 ListObjectsV2 presigner for only `users/` and `system/` bucket prefixes. The scheduled orphan sweep compares listed keys with MediaAsset.objectKey references from non-DELETED rows and deletes only managed unreferenced objects older than 20 minutes, beyond the maximum 15-minute presigned PUT lifetime. It processes up to five 1,000-object pages per run, retains pagination in memory, runs no more than every 15 minutes, and charges each list page to the Class A meter. Failed sweep attempts are throttled too, preventing repeated Class A consumption if ListBucket permission is missing.
- Added regression tests for ListObjectsV2 signing restrictions, orphan selection and age/reference protection, sweep throttling, deletion lease fencing/stale-worker rejection, successful verified upload finalization, and reserved-size mismatch cleanup.
- Exact code-head CI passed on `c486b21c9596c9c9d8c63226829507eb13b86bc6` (push run `49721664383`, pull_request run `49721672976`): 35 test files and 244 tests passed, plus frontend/backend builds, Prisma checks, migration application, PostgreSQL verification, and API readiness checks.
- Live R2 ListBucket permissions, ListObjectsV2 signature behavior, browser PUT/GET/DELETE, and desktop/mobile UI QA remain unverified and require a separately approved test bucket/credentials. The deployed R2 API token must include bucket-list permission. No R2 bucket, credentials, production migration, deployment, or paid service was provisioned.


## 29. M7 + M8 — approved account lifecycle and integration QA scope (16 December 2026)
- Owner approved full USER account/data purge after seven-day retention, including user-owned vocabulary/domain data, AI jobs/proposals, ChangeHistory, sessions, appearance/preferences, and user-owned media. Global CalibrationExample records and shared/system-owned media must remain intact. Username remains reserved until purge completes.
- Recovery is ADMIN-assisted: USER contacts ADMIN; ADMIN creates and decides the request. A pending request pauses purge for at most seven days; rejection/expiry resumes deletion. Approval is allowed only before purge begins and while data/media remain recoverable. Restored accounts must authenticate again; old sessions are never revived.
- Owner approved a separate non-production R2 test bucket. It must be isolated, least-privilege, and contain no production/user data. M8 live checks cover signed PUT/GET/DELETE, Content-Length/Content-Type, CORS, ListObjectsV2, permissions, expiry/replay, orphan cleanup, and UI QA across USER/ADMIN desktop/mobile flows.
- Started `feat/media-m7-m8-deletion-recovery-integration-qa` from PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d`.
- Current limitation: no Cloudflare account-management/R2 provisioning connector or test credentials are available in this session. The test bucket has not been created; live R2 integration cannot be reported as passed. Mocked tests and CI-safe harness work can proceed. No production bucket, credentials, migration, or deployment is authorized.


## 30. PR #114 — M7 account lifecycle, recovery UI, and M8 harness — 16 December 2026
- Implemented User deletion lifecycle timestamps, durable AccountDeletionJob, and AccountRecoveryRequest audit records that survive USER purge.
- USER deletion request reserves username for seven days, immediately revokes sessions, and blocks login/refresh/guard access. ADMIN account is protected.
- ADMIN can list pending recovery requests, create a request after the USER contacts ADMIN, and approve/reject. Pending requests pause purge for up to seven days after the original deletion deadline; approval is disallowed once purge starts. Restored users must authenticate again.
- Added retryable account purge worker coordinated with the M3 MediaDeletionJob queue. It clears selected media references/reservations, waits for all user-owned media objects to be deleted, then removes owned media metadata and the USER row. Shared CalibrationExample and system media remain untouched. Recovery audit rows remain after purge; username is reusable only after the USER row is deleted.
- Added Account Settings deletion UI and ADMIN User Management recovery UI. Added AuthGuard and account lifecycle tests, plus PostgreSQL checks for ADMIN protection, deletion-job cascade, recovery audit persistence, CalibrationExample preservation, and username reuse.
- Added `npm run api:verify-r2-live` with explicit non-production bucket confirmation and unique test object namespace. It covers CORS preflight, signed Content-Type/Length PUT, Content-Type mismatch rejection, GET byte integrity, ListObjectsV2 visibility, expired URL rejection, and DELETE. The harness has not been run.
- Exact code-head CI passed on `516d6c57474d27928a44962ca4bb349104ef7f3f`: push run `49737239180` (#1319), PR run `49737245568` (#1320); 37 test files/253 tests passed, frontend/backend builds and TypeScript checks passed, Prisma schema/migration checks and PostgreSQL verification passed.
- Still open: live R2 test-bucket execution (including pagination, missing permissions, and replay/finalization), rendered desktop/mobile USER/ADMIN QA, and production rollout. No Cloudflare bucket, production credentials, production migration, deployment, or paid service was provisioned. PR #114 remains unmerged.


## 31. PR #114 — account lifecycle HTTP E2E and concurrency hardening — 16 December 2026
- Added PostgreSQL-backed HTTP E2E for USER deletion and ADMIN recovery approval/rejection. Verified exact seven-day retention, immediate access/login/refresh revocation, username reservation, ADMIN-only recovery list/create/decisions, pause through the recovery window, rejection resuming the original schedule, approval restoring the account, audit persistence, and fresh sign-in after recovery.
- Serialized login and account deletion using the same per-user advisory lock and rechecked deletion state inside the login transaction. Recovery decisions lock the USER row before reading/deciding, closing the race with purge start.
- Account purge now reactivates previously CANCELLED M3 MediaDeletionJobs after clearing user media references, preventing assets from being stranded in a cancelled state.
- Exact head `516d6c57474d27928a44962ca4bb349104ef7f3f` passed Push CI #1319 (`49737239180`) and PR CI #1320 (`49737245568`); 37 test files/253 tests passed, including PostgreSQL-backed HTTP lifecycle E2E, frontend/backend checks/builds, Prisma and database constraints.
- Remaining external M8 gates: live isolated R2 test-bucket execution (pagination, missing permissions, browser CORS, replay/finalization) and rendered desktop/mobile QA. PR #114 was not merged and is now closed as superseded by PR #115; production provisioning, migration, and deployment remain separately gated.


## 32. Isolated R2 live-QA workflow guardrails — 16 December 2026
- Added `.github/workflows/r2-live-qa.yml`, restricted to the PR #114 feature branch on push plus manual dispatch. Missing test-bucket configuration results in an explicit safe skip.
- Live harness now requires a bucket-name marker (`test`, `testing`, `sandbox`, `staging`, `nonprod`, or `dev`) and exact-name confirmation before any object request.
- Documented required GitHub Actions secrets and CORS-origin repository variable. No R2 bucket or credentials were provisioned. Live QA remains pending owner-side setup.


## 33. R2 test-secret environment gate — 16 December 2026
- Scoped isolated R2 live QA to GitHub Environment `lexigraph-r2-test`, allowing environment-level required-reviewer approval and environment-only credentials.
- Documented the required environment secrets and CORS-origin variable. The first workflow run completed via safe skip because secrets were not configured; no live R2 test was claimed.


## 34. PR #115 — Main audit, M7/M8 consolidation, and J/M9 rollout preparation — 16 December 2026
- GitHub API verification found PR #114 still open with `merged=false`; main remains at PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d`. PR #115 is based on the PR #114 implementation head and targets `main`, so the M7/M8 code is not lost while the requested work is consolidated in one PR.
- Reconciles stale current-state documentation: README, `docs/14_DEVELOPMENT_ROADMAP.md`, `docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md`, and `docs/17_MEDIA_SYSTEM_TECHNICAL_SPEC.md`. Historical records are retained as dated history; current status now distinguishes PR #113 merged, PR #114 still open, later migrations not confirmed on Neon, and external M8 QA outstanding.
- AccountDeletionJob now uses `updatedAt` as a lease/fencing token. Stale workers cannot overwrite a newer claim's PENDING/FAILED state or delete its job; no schema migration was required. Added a regression test for fenced failure handling.
- Added `scripts/verify-production-env.mjs` and `.github/workflows/production-rollout.yml`. The workflow is manual-only and main-only, uses protected environment `lexigraph-production`, requires explicit deployment and M8 QA confirmation, validates configuration, applies migrations, triggers Render, deploys the existing Cloudflare Worker, and runs smoke checks.
- J/M9 was requested by the owner in this turn. The workflow has not been run because production environment secrets/access are not configured here and M8 live R2 plus rendered desktop/mobile QA remain unverified. No production resource, credential, database, or deployment has been changed. No paid upgrade or overage is authorized.


## 35. Production R2 preflight — 16 December 2026
- Added `npm run api:verify-production-r2` to verify the production bucket's exact Worker-origin PUT CORS response and ListObjectsV2 permission before production migrations.
- The check uses a generated signed URL but performs no object upload/delete; it makes one bounded ListObjectsV2 request (one Class A operation), does not print object keys or credentials, and fails closed on missing permissions/CORS.
- Added this check to the protected M9 rollout workflow before the migration step. It is not run from feature-branch pushes and has not been executed against production because no production R2 bucket/credentials are configured.


## 36. PR #114 superseded and closed — 16 December 2026
- GitHub still reported PR #114 open/unmerged while main remained at PR #113's merge commit. Its full code and migration were verified present in PR #115, whose base is main.
- Added a PR #114 supersession comment and closed it without merging to avoid duplicate review targets. PR #115 remains the single active PR; no code was discarded.
