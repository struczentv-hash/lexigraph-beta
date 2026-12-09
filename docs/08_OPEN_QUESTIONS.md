# 08 — Open Questions

This file records unresolved design or implementation details. Do not silently invent final answers.

## Wordform Engine

1. How should compound words and words with multiple roots be handled?
2. How should root variants be represented and compared?
3. What exact evidence standard should be used for difficult Level 2 affix comparisons?
4. What sources are acceptable for verifying irregular inflection and etymology?
5. How should the system handle conflicting etymological sources?

## Database implementation details

The product-level database decisions are approved and summarized in [10 — Database Schema](10_DATABASE_SCHEMA.md). The following engineering details remain to be settled during Prisma implementation without changing approved product behavior:

1. Confirm the complete SenseNodes field list against the authoritative domain specification; do not infer missing fields from the current scaffold.
2. Choose concrete PostgreSQL/Prisma types and indexes for JSON payloads, snapshots, directional attributes, and validation errors.
3. Implement unordered-pair uniqueness for Bonds safely under concurrent requests.
4. Enforce same-user ownership across all foreign-key relationships, using database constraints and backend validation as appropriate.
5. Preserve ChangeHistory when referenced entities or AIProposals are deleted; history must not be cascade-deleted.
6. Implement safe recursive Cluster deletion and prevent hierarchy cycles.
7. Reconcile the current domain scaffold's types/invariants with the approved account, AmE-only pronunciation, per-SenseNode POS, and automatic AI activation decisions.

## Technical architecture

**RESOLVED — APPROVED:** The technology stack is approved and documented in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

## Change management

When an open question is resolved:
1. record the decision in the relevant guide file;
2. update this file to remove or mark the resolved question;
3. label the decision DECIDED or APPROVED, as appropriate;
4. preserve relevant rationale and historical context where useful.

Do not add speculative questions merely to make this list longer. Keep it limited to genuine unresolved matters.
