# The Ongoing

Documented by: The Grand Prophet  
Updated at (Time+Date): 2026-12-10 09:21:00 +07:00 ; Vers: 1.2.5.5

> This file is the persistent planning and change-history record for Lexigraph. Keep it in the repository; do not delete it after a commit. Update it for every new version while preserving all previous entries.

## Current Commit — Version 1.2.5.5

**Parent version:** 1.2.5  
**Scope restriction:** documentation only.  
**Current child-version focus:** post-merge closeout and verification of the 1.2.5 documentation release.

- Verify PR #11 is merged into `main`.
- Correct the stale PR status references for child versions 1.2.5.1–1.2.5.4.
- Preserve the existing change history and document this closeout update.

Version 1.2.5 may update Markdown guides and other documentation files only. It must not modify application source code, Prisma schema files, dependencies, lockfiles, CI workflows, or application configuration.

The work may be divided into child versions (for example, 1.2.5.1). Child versions remain part of 1.2.5 and must each be recorded separately in this document.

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

#### 1.2.5.4 — Synchronize account, deletion, and architecture documentation

**Status:** Merged via PR #11

- Document first-ADMIN bootstrap and ADMIN-managed account creation; no self-registration.
- Document the approved password rules and Argon2id hashing.
- Ensure User deletion behavior explicitly includes deletion of that User's ChangeHistory.
- Reconcile approved database tables, constraints, and unresolved implementation details across the guides.
- Update `08_OPEN_QUESTIONS.md` so resolved product decisions are not presented as open questions.

Likely documents: `00_PROJECT_OVERVIEW.md`, `07_AI_OPERATING_GUIDE.md`, `08_OPEN_QUESTIONS.md`, `09_TECHNICAL_ARCHITECTURE.md`, and `10_DATABASE_SCHEMA.md`.

## Upcoming Commits

- **1.2.6:** Not yet scoped. Determine its scope after reviewing the completed 1.2.5 documentation work and the remaining implementation priorities.
- Do not assume that 1.2.6 is documentation-only; its scope must be explicitly planned before work begins.

## Incomplete / Deferred Tasks

These are known follow-up implementation areas, not work authorized for version 1.2.5:

- Complete Backend Foundation beyond the initial scaffold in PR #10.
- Implement database-level constraints and safe unordered-pair uniqueness for Bonds.
- Implement and verify Prisma migrations.
- Establish and test the Prisma/PostgreSQL connection.
- Implement backend ownership and same-user relationship enforcement.
- Implement safe recursive Cluster deletion and prevent hierarchy cycles.
- Implement persistence and application workflows for the approved domain model.
- Implement the separate `CalibrationExamples` and `AIJobs` tables and their application behavior.
- Complete authentication, ADMIN bootstrap, and ADMIN-managed account workflows.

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
- **Status:** This closeout update is prepared on a follow-up branch and awaits its own PR merge.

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
3. Keep each child version's scope narrow and document-only when it belongs to 1.2.5.
4. Update a version's status only when its work has actually been completed and verified.
5. After a commit, append its actual changes to Changed History; do not record planned work as completed.
6. Keep unfinished work in Incomplete / Deferred Tasks until it is implemented and verified.
7. On the next version, update the metadata line and Current Commit section while preserving all previous Changed History entries.
8. Never delete this file after a commit.
