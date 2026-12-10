# 08 — Open Questions

This file records unresolved design or implementation details. Do not silently invent final answers.

## Wordform Engine

1. How should compound words and words with multiple roots be handled?
2. How should root variants be represented and compared?
3. What exact evidence standard should be used for difficult Level 2 affix comparisons?
4. What sources are acceptable for verifying irregular inflection and etymology?
5. How should the system handle conflicting etymological sources?

## Remaining implementation work

The approved database integrity rules below have been implemented and verified in the merged database foundation work (PRs #15 and #16). They are not open design questions:

- Unordered-pair uniqueness for WordformBonds and MeaningBonds.
- Same-user ownership for Bonds and ClusterMemberships.
- Immutable ownership and same-user ChangeHistory-to-AIProposal references.
- Cluster hierarchy cycle prevention and recursive deletion behavior.
- ChangeHistory retention behavior covered by database integration tests.

The following implementation work remains open:

1. Apply the reusable application authorization and ownership policy to every Domain API and workflow as those endpoints are implemented. Database triggers provide a final integrity boundary for the relationships covered by migrations; they do not replace application authorization.
2. Implement persistence and application workflows for the approved domain model, including AIJobs and CalibrationExamples.
3. Implement AIJobs, CalibrationExamples, and the approved Gemini processing workflow.
4. The initial six production Neon migrations were applied according to the owner's terminal output, and a subsequent Prisma status check reported `Database schema is up to date!` (user-reported, not independently inspected). Future production schema changes still require explicit authorization.

Authentication, UI-first first-ADMIN bootstrap, Account Management API, and reusable role/ownership authorization are implemented and merged into `main`. PR #27's earlier pending-merge note is historical and no longer describes the current repository state. Apply ownership checks to each future Domain API during Phase 2.

## Technical architecture

**RESOLVED — APPROVED:** The technology stack is approved and documented in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

## Resolved product decisions

The following decisions are approved and are not open questions:

- The first `ADMIN` account is created through the one-time first-run web UI bootstrap flow. Thereafter, only an `ADMIN` can create `USER` accounts; there is no public self-registration.
- Password length is 8–128 characters; spaces are allowed; no mandatory character-composition rules are imposed; passwords are hashed with Argon2id. No default ADMIN credentials are hardcoded.
- Deleting a User deletes all of that User's data, including ChangeHistory. ChangeHistory is retained when an individual entity or AIProposal is deleted.

## Change management

When an open question is resolved:
1. record the decision in the relevant guide file;
2. update this file to remove or mark the resolved question;
3. label the decision DECIDED or APPROVED, as appropriate;
4. preserve relevant rationale and historical context where useful.

Do not add speculative questions merely to make this list longer.


## Phase 1.3 UI status

The login screen, role-aware navigation, ADMIN overview, USER account-management interface, account settings, and local-only prototype entry point are implemented and merged. The persistent Graph Workspace remains deferred to Phase 2. Production frontend hosting remains blocked/unverified as recorded in `docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md`; do not conflate the Netlify 404 with API CORS.
