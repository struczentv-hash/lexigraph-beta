# The Ongoing

## Current Update — Version 1.2.7.7

**Scope:** Add first-run ADMIN setup through the web UI. The frontend checks whether an ADMIN exists, displays the one-time setup form only when none exists, and then switches to the existing login flow. The backend exposes setup status and a one-time bootstrap endpoint; creation is rechecked under the existing advisory lock and remains protected by the database single-ADMIN invariant. No schema migration, production database change, or deployment is included. The setup endpoint is intentionally available without a separate setup secret, as explicitly accepted by the project owner for the initial private bootstrap. Deployment wiring is explicit: Netlify must set `VITE_API_BASE_URL` to the Render API origin for Production and Deploy Previews; Render must set `CORS_ALLOWED_ORIGINS` to the exact trusted Netlify origins. Production builds now fail with a clear configuration message instead of silently requesting `/api` from Netlify, and NestJS only enables browser CORS for configured origins.


Documented by: The Grand Prophet  
Updated at (Time+Date): 2026-12-10 ; Vers: 1.2.7.7

> This file is the persistent planning and change-history record for Lexigraph. Keep it in the repository; do not delete it after a commit. Update it for every new version while preserving all previous entries.

## Current Commit — Version 1.2.7.5

**Parent version:** 1.2.7  
**Scope:** Complete Phase 1 Account Management and Authorization & Ownership at the application/API layer.  
**Current child-version focus:** 1.2.7.5 — ADMIN-managed USER accounts, self-service password changes, session revocation, role authorization, and reusable ownership enforcement. The previous authentication and sole-ADMIN protections remain in place. No production database migration or deployment is included.

**Version 1.2.5 status: CLOSED.** All child versions are complete and merged: PR #11 (1.2.5.1–1.2.5.4), PR #12 (1.2.5.5), and PR #13 (1.2.5.6). The final child hotfix was merged into `main` on 2026-12-10 with merge commit `de3a7e4b56eb53b9b03c289b4095224bdf3f039b`. The documentation-only rule for 1.2.5 and its explicitly approved 1.2.5.6 hotfix exception are preserved in the historical record.

The 1.2.6 Backend Foundation plan was approved before execution. Child versions 1.2.6.1–1.2.6.3 were implemented, CI-verified, and merged into `main` via PR #15 (merge commit `d650c239d6c5d94c29cabd1115e98a971b6b3211`). No production Neon database was modified.

### Planned child versions

#### 1.2.5.1 — Establish the ongoing record

**Status:** Merged via PR #11

- Create and retain this `The Ongoing.md` file.
- Establish the versioning, planning, incomplete-work, and Changed History conventions.
- Record the documentation-only scope of 1.2.5.
- Record verified pre-1.2.5 repository history without inventing semantic version labels.

#### 1.2.5.2 — Synchronize core domain documentation

**Status:** Merged via PR #11

Review and update the relevant documentation, including (where applicable):

- SenseNode English `definition` is optional.
- Antonym UI label is `Antonym Filter`; database property remains `antonymMode`.
- Directional dimensions retain `SPECIFICITY` and remove `GENERALITY`.
- Ensure Bond and domain descriptions consistently reflect approved behavior.

Likely documents: `01_CORE_DATA_MODEL.md`, `02_BOND_SYSTEM.md`, `03_WORDFORM_ENGINE.md`, `04_MEANING_ENGINE.md`, and `06_CLUSTER_ENGINE.md`.

#### 1.2.5.3 — Synchronize AI and calibration documentation

**Status:** Merged via PR #11

- Document Confidence separately from Similarity Strength; persist it in AIProposal / AI analysis, not MeaningBond.
- Document the separate, user-scoped `CalibrationExamples` data model.
- Document the separate `AIJobs` queue model, including statuses, retries, idempotency, and quota-resume behavior.
- Preserve the approved conservative sense-deduplication behavior and zero-cost restrictions.
- Ensure the AI guide, calibration guide, and database documentation agree.

Likely documents: `04_MEANING_ENGINE.md`, `05_SIMILARITY_CALIBRATION.md`, `07_AI_OPERATING_GUIDE.md`, and `10_DATABASE_SCHEMA.md`.

#### 1.2.5.5 — Post-merge closeout

**Status:** Merged via PR #12. This records the post-merge documentation closeout; formal parent-version transition remains deferred until the beginning of 1.2.6.

#### 1.2.5.6 — Domain/schema consistency hotfix

**Status:** Merged via PR #13 on 2026-12-10; merge commit `de3a7e4b56eb53b9b03c289b4095224bdf3f039b`.

- Remove the unapproved `GENERALITY` directional dimension and correct the stale Antonym Filter comment.
- Add the approved `CalibrationExample` and `AIJob` Prisma models.
- Synchronize user ownership lists, calibration account assignment, and implementation checklists.
- Do not create or apply migrations or implement persistence workflows in this hotfix.

#### 1.2.5.4 — Synchronize account, deletion, and architecture documentation

**Status:** Merged via PR #11

- Document first-ADMIN bootstrap and ADMIN-managed account creation; no self-registration.
- Document the approved password rules and Argon2id hashing.
- Ensure User deletion behavior explicitly includes deletion of that User's ChangeHistory.
- Reconcile approved database tables, constraints, and unresolved implementation details across the guides.
- Update `08_OPEN_QUESTIONS.md` so resolved product decisions are not presented as open questions.

Likely documents: `00_PROJECT_OVERVIEW.md`, `07_AI_OPERATING_GUIDE.md`, `08_OPEN_QUESTIONS.md`, `09_TECHNICAL_ARCHITECTURE.md`, and `10_DATABASE_SCHEMA.md`.

## Planned child versions — 1.2.6

#### 1.2.6.1 — Prisma Client Integration

**Status:** Implemented, CI-verified, and merged via PR #15.

- Integrate Prisma Client into the NestJS backend.
- Configure the Prisma service and connect it to the application lifecycle.
- Verify client initialization and clean shutdown.

#### 1.2.6.2 — PostgreSQL Connection & Migration

**Status:** Implemented, CI-verified against ephemeral PostgreSQL 16, and merged via PR #15. Production Neon connection/application remains pending.

- Configure the PostgreSQL connection for the API.
- Connect Prisma to the configured database.
- Create the first Prisma migration and verify that it applies successfully.

#### 1.2.6.3 — Database Constraints

**Status:** Implemented, CI-verified, and merged via PR #15.

- Implement approved database constraints, including safe unordered-pair uniqueness for Bonds.
- Verify foreign keys, uniqueness, and deletion behavior against the approved model.

#### 1.2.6.4 — Ownership & Data Integrity

**Status:** Implemented, CI-verified, and merged via PR #16.

- Enforce same-user ownership for WordformBonds, MeaningBonds, and ClusterMemberships at the database boundary.
- Prevent multi-node cycles in Cluster hierarchy, including concurrent hierarchy updates.
- Preserve the approved recursive Cluster cascade behavior and ChangeHistory retention rules.
- Add database protection for immutable ownership and same-user ChangeHistory-to-AIProposal references.

#### 1.2.6.5 — Database Testing & Verification

**Status:** Implemented, CI-verified, and merged via PR #16.

- Expand ephemeral-PostgreSQL tests for cross-user rejection, owner immutability, cross-user SenseNode moves, cycle prevention, recursive cascade behavior, and ChangeHistory retention.
- Verify Prisma schema/migration drift and apply the complete migration sequence in CI.

### Planned child version — 1.2.7.5

**Status:** In progress; implementation is in PR #27. CI run #292 passed for implementation commit `cd64b83364718a9f9b58e80be3ebadd186a79b6c`; a later commit only synchronizes documentation. Awaiting merge.

**Scope:** Complete the two remaining Phase 1 workstreams without changing the approved account model, role model, authentication architecture, or single-ADMIN invariant.

**1.2.7.5.1 — Account Management API**
- ADMIN can create USER accounts only; role is always assigned by the backend.
- ADMIN can list accounts and retrieve account details without exposing password hashes.
- ADMIN can reset a USER password; the sole ADMIN cannot be reset through the administrative reset endpoint.
- An authenticated account can change its own password after supplying the current password.
- Password changes and administrative resets revoke every active session for the affected account.
- Preserve case-sensitive usernames and trim surrounding whitespace only.

**1.2.7.5.2 — Authorization & Ownership**
- Add reusable role-based authorization for ADMIN-only routes.
- ADMIN can access records belonging to any user; USER is restricted to their own records.
- Provide a reusable backend ownership policy for owner-scoped records and parent-owned dependent records.
- Deny cross-user access with a forbidden response; do not rely on frontend filtering or database constraints alone.
- Add tests for role checks, owner checks, account boundaries, and session revocation.
- Keep the sole-ADMIN invariant: no second ADMIN can be created or promoted, and the existing ADMIN cannot be deleted or demoted.

**Verification and boundaries**
- Add focused unit/integration tests and rely on CI for the full PostgreSQL-backed verification.
- Update the API and architecture documentation.
- No self-registration, account deletion, role promotion, second ADMIN, new authentication provider, production secrets, production migration, or deployment.
- Do not begin Phase 2 Domain API work in this version.

## Upcoming Commits

- **1.2.7:** Current parent version — Authentication and account security. PRs #20–#26 are integrated into `main`; current child version: 1.2.7.5 — Account Management and Authorization & Ownership.

## Incomplete / Deferred Tasks

These are known follow-up implementation areas:

- Configure Neon pooled/direct connection secrets in Render and apply the initial production migration only after configuration is verified and deployment is explicitly authorized. Render's dashboard Health Check Path must be set to `/api/health/ready`.
- Implement persistence and application workflows for the approved domain model.
- Implement the application behavior for `CalibrationExamples` and `AIJobs`, and seed the 60 calibration examples only after the explicitly designated personal User account exists.
- Merge PR #27 for ADMIN-managed account workflows and reusable backend role/ownership authorization (CI run #292 passed for the implementation commit); apply ownership checks to each future Domain API during Phase 2.


These items must remain marked incomplete until implementation and verification are actually finished. They must not be represented as completed merely because their product rules are documented.

## Changed History

Record every released/committed version and every child version here. For each entry, include its date, scope, meaningful changes, and completion status. Never delete or rewrite an older version's historical record; append new entries instead.

### Version 1.2.5.1

- **Date:** 2026-12-10
- **Commit:** `f50140a` — [PR #11](https://github.com/struczentv-hash/lexigraph-beta/pull/11)
- **Changes:** Established this persistent planning document; recorded the documentation-only boundary for 1.2.5; defined child-version planning; added Upcoming Commits, Incomplete / Deferred Tasks, and Changed History.
- **Status:** Merged into `main` via PR #11 on 2026-12-10. Merge commit: `e25693a1997ee8295f3d17f907ac4af7b7514fb9`.

### Version 1.2.5.2

- **Date:** 2026-12-10
- **Commits:** `afc4d36`, `95c54f7`, `2d65e16`, `0948628`
- **Changes:**
  - Corrected the Core Data Model so the English SenseNode `definition` is optional.
  - Updated Bond documentation to use the approved **Antonym Filter** UI label while retaining `antonymMode` as the database property.
  - Removed `GENERALITY` from the approved directional dimensions and documented the remaining dimensions.
  - Clarified that Confidence is separate from Similarity Strength and belongs to AIProposal / AI analysis, not MeaningBond.
- **Verification:** Re-fetched the four edited documents from the working branch and checked the approved terms and field rules.
- **Status:** Merged via PR #11.

### Version 1.2.5.3

- **Date:** 2026-12-10
- **Commits:** `d592038`, `21eb80d`, `a362977`, `782e706`
- **Changes:**
  - Documented `CalibrationExamples` as a separate, user-scoped table for personal calibration evidence, distinct from active Bonds and graph entities.
  - Documented `AIJobs` as a separate user-scoped queue for AI work, with status tracking, retries, idempotency, and free-quota resumption.
  - Clarified that AIJobs and AIProposals have separate lifecycles.
  - Documented Confidence as AIProposal / AI analysis metadata, separate from Similarity Strength and not stored in MeaningBonds.
  - Updated the database guide to include the two approved tables and their ownership/deletion behavior, while leaving unapproved physical field details open.
- **Verification:** Re-fetched the edited guides; confirmed the 12-table list, section order, Confidence placement, and absence of `GENERALITY` from directional dimensions.
- **Status:** Merged via PR #11.

### Version 1.2.5.4

- **Date:** 2026-12-10
- **Commits:** `73b46e2`, `e356357`, `9619ca9`, `f4e74d6`, `ac72606`, `1774435`, `e49ea64`
- **Changes:**
  - Documented controlled first-ADMIN CLI/manual bootstrap and ADMIN-only account creation; public self-registration remains excluded.
  - Recorded approved password rules: 8–128 characters, spaces allowed, no mandatory character-composition rules, Argon2id hashing, and no hardcoded default ADMIN credentials.
  - Clarified that deleting a User deletes all of that User's data, including ChangeHistory, while history remains when individual entities or AIProposals are deleted.
  - Added the resolved account/deletion decisions to the resolved section of the Open Questions guide, and clarified that ChangeHistory retention is an approved policy with implementation work still pending.
  - Corrected remaining architecture and Meaning Engine references to use the approved **Antonym Filter** UI label.
- **Verification:** Re-fetched edited documents and checked account policy, deletion behavior, and Antonym Filter terminology.
- **Status:** Merged via PR #11.

### Version 1.2.5.5

- **Date:** 2026-12-10
- **Scope:** Post-merge documentation closeout.
- **Changes:** Verified that PR #11 was merged into `main`; corrected the status of versions 1.2.5.1–1.2.5.4 from pending review to merged; recorded the merge commit SHA.
- **Verification:** GitHub reports PR #11 as closed and merged. Merge commit: `e25693a1997ee8295f3d17f907ac4af7b7514fb9`.
- **Status:** Merged into `main` via PR #12. The parent 1.2.5 transition remains deferred until the beginning of 1.2.6.

### Version 1.2.5.6

- **Date:** 2026-12-10
- **Branch:** `hotfix/1.2.5.6-domain-schema-sync`
- **Changes:**
  - Removed the unapproved `GENERALITY` directional dimension and corrected the stale Antonym Filter comment in domain types.
  - Added the `CalibrationExample` and `AIJob` Prisma models, bringing the Prisma schema to 12 models.
  - Defined per-user calibration-example fields and an AI-job queue shape with per-user idempotency.
  - Clarified that the 60 scored calibration examples belong to the personal User account explicitly designated by you, not automatically to the first ADMIN.
  - Synchronized ownership lists and remaining implementation checks across docs/01, docs/05, docs/08, docs/09, and docs/10.
- **PR:** [#13](https://github.com/struczentv-hash/lexigraph-beta/pull/13)
- **Status:** Merged into `main` via PR #13. Merge commit: `de3a7e4b56eb53b9b03c289b4095224bdf3f039b`. Parent version 1.2.5 is now formally closed.

### Version 1.2.5 — Parent-version closeout

- **Date:** 2026-12-10
- **Scope:** Formal closure and transition to 1.2.6.
- **Verification:** PR #11, PR #12, and PR #13 are all merged into `main`. The final child, 1.2.5.6, was merged via PR #13 with merge commit `de3a7e4b56eb53b9b03c289b4095224bdf3f039b`.
- **Status:** CLOSED. All recorded child versions 1.2.5.1–1.2.5.6 are merged.

### Version 1.2.6 — Backend Foundation plan and commencement

- **Date:** 2026-12-10
- **Scope:** Backend Foundation, following the approved five-part plan recorded above.
- **Initial priority:** 1.2.6.1 Prisma Client Integration, followed by 1.2.6.2 PostgreSQL Connection & Migration.
- **Status:** Started. Planning and version transition are being recorded; implementation tasks remain incomplete until individually implemented and verified.

### Version 1.2.6.1–1.2.6.3

- **Date:** 2026-12-10
- **PR:** [#15](https://github.com/struczentv-hash/lexigraph-beta/pull/15)
- **Commits:** `3605373`, `600f77f`, `35b0216`, `2e20194`, `75a49b0`
- **Changes:**
  - Integrated Prisma 7 with the PostgreSQL driver adapter through a NestJS `PrismaService` and `PrismaModule`, including connect/disconnect lifecycle handling.
  - Added the generated initial migration for all 12 approved tables and committed the dependency lockfile.
  - Added database-safe unordered-pair uniqueness for WordformBonds and MeaningBonds.
  - Added database checks for self-links, WordformBond levels/evidence, MeaningBond strength/type/antonym mode, directional metadata, Cluster self-parenting, CalibrationExample scores, and AIJob attempt counts.
  - Added database verification for foreign keys, uniqueness, deletion cascades, and ChangeHistory retention, plus an API startup/health/lifecycle smoke test.
- **Verification:** GitHub Actions run [#167](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/48464402033) passed on 2026-12-10, including `npm audit`, domain tests, frontend/backend type checks and builds, Prisma validation, migration application to ephemeral PostgreSQL 16, database constraint tests, and Prisma connection/API lifecycle verification.
- **Boundary:** CI used a temporary database only. No production Neon database was provisioned or modified. Same-user ownership and recursive Cluster cycle/deletion safeguards remain in 1.2.6.4.
- **Status:** Implemented and CI-verified; awaiting PR #15 merge.

### Pre-1.2.5 repository history

The repository's available GitHub pull-request history identifies the following completed milestones. The inspected repository history did not provide reliable semantic-version labels for these earlier milestones, so no version numbers are inferred here. Preserve this section until verified historical version labels can be recovered.

- **PR #1 — Initial application foundation:** Added the initial Lexigraph application foundation.
- **PR #2 and PR #3 — Project Guide synchronization:** Synchronized the Project Guide with the approved architecture and decisions.
- **PR #4 — Development environment:** Stabilized the development environment.
- **PR #5 — Domain foundation:** Established the Lexigraph domain foundation.
- **PR #6 — Domain/architecture synchronization:** Synchronized domain code with the approved architecture.
- **PR #7 — Schema/domain synchronization:** Synchronized the domain model with the approved schema.
- **PR #8 — Vocabulary import prototype:** Added the basic vocabulary import prototype.
- **PR #9 — Import prototype integration:** Brought the vocabulary import prototype into the main branch.
- **PR #10 — Backend foundation scaffold:** Established the NestJS backend and initial Prisma schema foundation. This is a scaffold milestone, not completion of the Backend Foundation.

## Versioning and Update Rules

1. Before starting work for a new version, update this file with the planned scope and child versions.
2. Record the plan before making the other changes belonging to that version.
3. Keep each child version's scope narrow. Version 1.2.5 is documentation-only except for explicitly authorized, narrowly scoped hotfixes that identify and justify source/schema changes.
4. Update a version's status only when its work has actually been completed and verified.
5. After a commit, append its actual changes to Changed History; do not record planned work as completed.
6. Keep unfinished work in Incomplete / Deferred Tasks until it is implemented and verified.
7. On the next version, update the metadata line and Current Commit section while preserving all previous Changed History entries.
8. Never delete this file after a commit.


### Version 1.2.6.4–1.2.6.5 — Ownership, integrity, and verification plan

- **Date:** 2026-12-10
- **Branch:** `feat/1.2.6.4-1.2.6.5-ownership-integrity`
- **Starting point:** PR #15 merged into `main` at `d650c239d6c5d94c29cabd1115e98a971b6b3211`.
- **Planned scope:** Enforce same-user ownership for Bonds and Cluster memberships; prevent multi-node Cluster cycles; verify cascading deletion and ChangeHistory retention; expand PostgreSQL integration checks and CI verification.
- **Boundary:** No production database provisioning, migration, or deployment is included.
- **Status:** Plan recorded; implementation in progress.


### Version 1.2.6.4–1.2.6.5 — Ownership, integrity, and verification

- **Date:** 2026-12-10
- **PR:** [#16](https://github.com/struczentv-hash/lexigraph-beta/pull/16)
- **Merge commit:** `79d2d0585e979a39c118c1e536f2301f4b48d24b`
- **Changes:** Added PostgreSQL ownership guards for WordformBonds, MeaningBonds, ClusterMemberships, owner immutability, SenseNode moves, and ChangeHistory-to-AIProposal ownership. Added multi-level Cluster cycle prevention and expanded ephemeral-PostgreSQL tests for cross-user links, recursive deletion, and history retention.
- **Verification:** Final GitHub Actions run [#204](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/48468475456) passed.
- **Boundary:** CI used ephemeral PostgreSQL only. No production Neon database was modified and no Render deployment was performed.
- **Status:** Implemented, CI-verified, and merged into `main` via PR #16.

### Version 1.2.6.6 — Runtime Database Readiness & Resilience

- **Date:** 2026-12-10
- **Branch:** `feat/1.2.6.6-runtime-readiness`
- **Planned scope:** Allow the API process to start in a degraded state when PostgreSQL is temporarily unavailable; add bounded exponential-backoff connection retries; expose a database-aware `/api/health/ready` endpoint while preserving `/api/health` as liveness; verify both endpoints in CI; document the Render health-check path.
- **Boundary:** No Render dashboard changes, production Neon connection, migration, or deployment is performed in this branch.
- **Status:** Plan recorded; implementation in progress.


### Version 1.2.6.6 — Runtime Database Readiness & Resilience

- **Date:** 2026-12-10
- **Branch:** `feat/1.2.6.6-runtime-readiness`
- **Changes in progress:** Allow the API process to start without a configured/reachable database; use bounded exponential-backoff startup probes; preserve `/api/health` as liveness; add `/api/health/ready` for database readiness; extend CI smoke checks for connected and no-database startup; document the Render health-check setting.
- **Verification:** Pending CI for this branch.
- **Boundary:** No Render dashboard configuration, production Neon connection, migration, or deployment is performed.
- **Status:** In progress; do not mark complete until CI passes and the PR is merged.


### Version 1.2.6.6 — Runtime Database Readiness & Resilience — closeout

- **Date:** 2026-12-10
- **PR:** [#17](https://github.com/struczentv-hash/lexigraph-beta/pull/17)
- **Merge commit:** `04e3ae7c5508587d0b6a9fbd2caf2ea61914763e`
- **Changes:** Added non-blocking API startup when PostgreSQL is unavailable, bounded connection retries, independent liveness and database-readiness endpoints, and CI smoke tests for healthy, missing, and unreachable database configurations.
- **Status:** Implemented, CI-verified, and merged into `main`.

### Version 1.2.6.7 — Neon Connection Configuration

- **Date:** 2026-12-10
- **Branch:** `feat/1.2.6.7-neon-connection-config`
- **Scope:** Separate the pooled runtime connection (`DATABASE_URL`) from the direct Prisma CLI/migration connection (`DATABASE_URL_UNPOOLED`); update CI and environment examples; document deployment secret requirements.
- **Boundary:** No Neon credentials are committed. No Render environment variables are set, no production migration is run, and no deployment is performed.
- **Status:** Implemented, CI-verified, and merged into `main` via PR #18.


### Version 1.2.6.6 — Runtime Database Readiness & Resilience

- **PR:** [#17](https://github.com/struczentv-hash/lexigraph-beta/pull/17)
- **Status:** Implemented, CI-verified, and merged into `main`.

### Version 1.2.6.7 — Neon Connection Configuration

- **PR:** [#18](https://github.com/struczentv-hash/lexigraph-beta/pull/18)
- **Status:** Implemented, CI-verified, and merged into `main`.
- **Configuration:** Runtime API uses pooled `DATABASE_URL`; Prisma CLI uses direct `DATABASE_URL_UNPOOLED`.

### Version 1.2.6.8 — Repository Consistency Cleanup

- **Date:** 2026-12-10
- **Branch:** `hotfix/1.2.6.8-consistency-cleanup`
- **Scope:** Align API setup documentation with runtime behavior and Neon connection roles; complete Directional Attribute domain validation and tests; remove stale resolved database tasks from guides; synchronize version status and remove duplicated deferred tasks.
- **Boundary:** No product decisions, Prisma schema, migrations, production credentials, Neon data, Render settings, or deployment behavior are changed.
- **Status:** Implemented, CI-verified, and merged into `main` via PR #19. Merge commit: `b14ec92`.


## Planned child versions — 1.2.7

#### 1.2.7.1 — Authentication foundation

**Status:** Implemented and merged via PR #20.

- Added persisted AuthSession records and the approved Argon2id password hasher.

#### 1.2.7.2 — Authentication API and security hardening

- PR #21 implements login, refresh-token rotation, logout, and the guarded current-user endpoint; merged into `main`.
- PR #22 adds replay detection, a 10-active-session limit, fail-fast JWT secret validation, narrower AuthGuard selection, case-insensitive Bearer parsing, and scheduled session cleanup. PR #22 was merged into `feature/1.2.7-authentication-api`, not directly into `main`.
- PR #23 brings the PR #22 security-hardening delta into `main`; merged and subsequently included in PR #25.

#### 1.2.7.3 — Single-ADMIN bootstrap

**Status:** Implemented and merged into `main` through PR #25. PR #24 was first merged into the authentication feature branch, then integrated into `main` by PR #25.

- Add a controlled interactive CLI to create the first and only ADMIN.
- Hide password input, confirm the password, preserve spaces, enforce the approved 8–128 character password limit, and hash with Argon2id.
- Refuse bootstrap when an ADMIN already exists.
- Add a PostgreSQL trigger that rejects a second ADMIN insert or promotion, including concurrent attempts.
- Add service-level and database-level tests.
- No second-ADMIN creation path is included.

#### 1.2.7.3.1 — Sole-ADMIN invariant and documentation consistency hotfix

**Status:** In progress in PR #26; pending CI verification and review.

- Extend the PostgreSQL guard to reject deletion or demotion of the sole ADMIN after bootstrap.
- Add database verification for rejected sole-ADMIN deletion and demotion, and confirm the ADMIN remains intact.
- Document all 14 Prisma models, including RefreshTokenUse, and clarify the authentication foreign-key and cleanup behavior.
- Correct stale PR/version statuses in this record without removing historical entries.
- No production database migration, credential configuration, or deployment is included.

#### 1.2.7.4 — ADMIN-managed Account Management API

**Status:** Not started.

- ADMIN creates USER accounts only.
- Implement account listing/details, password reset, self-service password change, and USER deletion.
- Revoke all affected sessions after password changes/resets.
- Do not expose an endpoint to create, promote, or delete an ADMIN.

#### 1.2.7.5 — Authorization and Ownership

**Status:** Not started.

- ADMIN may access all users' data.
- USER may access only their own data.
- Enforce role and ownership checks in backend guards/services and verify them with cross-user tests.

## Version 1.2.7 — Incomplete / Deferred Tasks

- Complete ADMIN-managed account workflows and authorization.
- Complete domain CRUD and AIJobs/CalibrationExamples workflows in later phases.
- Production Neon configuration, production migrations, and deployment remain deferred until explicitly authorized.

### Version 1.2.7.3.1 — Sole-ADMIN invariant and documentation consistency hotfix

- **Date:** 2026-12-10
- **PR:** [#26](https://github.com/struczentv-hash/lexigraph-beta/pull/26)
- **Scope:** Prevent deletion/demotion of the sole ADMIN after bootstrap; add regression tests; document RefreshTokenUse and correct project status records.
- **Boundary:** Adds a new database migration for future deployments and CI verification only. No production Neon migration, credential change, or deployment is performed.
- **Status:** Implementation submitted for CI verification and PR review.


## Version 1.2.7.6 — Authentication UI and Admin Menu

- **Date:** 2026-12-10
- **PR:** [#28](https://github.com/struczentv-hash/lexigraph-beta/pull/28)
- **Scope:** Implement the approved login screen; role-aware ADMIN and USER navigation; ADMIN overview; USER account creation/list/details/password reset UI; self-service password change; preserve the existing local-only vocabulary import prototype; show a Phase 2 workspace placeholder.
- **Security:** Tokens remain in React memory only and are not persisted in browser storage. API role checks remain authoritative. Password changes/reset revoke sessions. A page reload requires sign-in again.
- **Local development:** Vite proxies /api to localhost:3000 by default. Separate-origin hosting requires VITE_API_BASE_URL and an explicit API CORS allowlist.
- **Boundary:** No API schema, database migration, production secrets, CORS deployment settings, Neon migration, Render configuration, or production deployment.
- **Verification:** Pending CI; no local build/test is claimed.
- **Status:** Submitted for CI and review; not merged.
