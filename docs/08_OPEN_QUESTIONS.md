# 08 — Open Questions

This file records unresolved design or implementation details. Do not silently invent final answers.

## Wordform Engine

1. How should compound words and words with multiple roots be handled?
2. How should root variants be represented and compared?
3. What exact evidence standard should be used for difficult Level 2 affix comparisons?
4. What sources are acceptable for verifying irregular inflection and etymology?
5. How should the system handle conflicting etymological sources?

## Database implementation details

The product-level database decisions and the current Prisma model shape are documented in [10 — Database Schema](10_DATABASE_SCHEMA.md). The following engineering work remains open; none of these items reopens an approved product decision:

1. Choose and verify concrete PostgreSQL/Prisma types and indexes for JSON payloads, snapshots, directional attributes, and validation errors.
2. Implement unordered-pair uniqueness for Bonds safely under concurrent requests.
3. Enforce same-user ownership across all foreign-key relationships, using database constraints and backend validation as appropriate.
4. Implement the approved ChangeHistory retention behavior: preserve history when individual entities or AIProposals are deleted, use the approved nullable AIProposal reference behavior, and delete all history only when its owning User is deleted.
5. Implement safe recursive Cluster deletion and prevent hierarchy cycles.
6. Audit the remaining domain scaffold types and invariants against the approved domain rules, and add tests for any uncovered rules before database integration.

## Technical architecture

**RESOLVED — APPROVED:** The technology stack is approved and documented in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

## Resolved product decisions

The following decisions are approved and are not open questions:

- The first `ADMIN` account is created through a controlled CLI/manual bootstrap process. Thereafter, only an `ADMIN` can create accounts; there is no public self-registration.
- Password length is 8–128 characters; spaces are allowed; no mandatory character-composition rules are imposed; passwords are hashed with Argon2id. No default ADMIN credentials are hardcoded.
- Deleting a User deletes all of that User's data, including ChangeHistory. ChangeHistory is retained when an individual entity or AIProposal is deleted.

## Change management

When an open question is resolved:
1. record the decision in the relevant guide file;
2. update this file to remove or mark the resolved question;
3. label the decision DECIDED or APPROVED, as appropriate;
4. preserve relevant rationale and historical context where useful.

Do not add speculative questions merely to make this list longer.
