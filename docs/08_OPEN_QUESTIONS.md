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

Implementation status snapshot, synchronized with `main` at `d6ec3fc100f3356a28d126d2ef3dd95a03ed138a` (PR #59 merged):

1. Authentication, UI-first first-ADMIN bootstrap, account management, role authorization, and user-scoped Domain APIs are implemented and merged.
2. Shared CalibrationExamples (60 approved examples), AIJobs queue, Gemini adapter/contracts, AIProposal lifecycle, and worker integration are implemented. Production Gemini remains disabled until free-tier-only and billing safety are independently confirmed.
3. Persistent vocabulary workspace and interactive graph/Bond/Cluster management are implemented (PRs #56–#57).
4. Optional manual CEFR assignment and Standard/Custom graph filters are implemented (PR #58). Import/review UI and full end-to-end multi-user acceptance remain outstanding.
5. Production migrations are not verified by CI. The CEFR migration is additive, but its application to Neon has not been confirmed; future production schema changes require reviewed SQL and explicit authorization.

Database triggers provide a final integrity boundary for covered relationships; they do not replace application authorization. Automated tests cover selected service and database invariants, but full user-facing cross-account acceptance remains outstanding.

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

The login screen, role-aware navigation, ADMIN overview, USER account-management interface, account settings, and local-only prototype entry point are implemented and merged. The persistent vocabulary and graph workspaces are implemented (PRs #56–#57); CEFR assignment and graph filters are implemented in PR #58. The production frontend is deployed on Cloudflare Workers Static Assets and the owner confirmed frontend-to-API connectivity. See `docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md` for verified production acceptance and remaining checks.
