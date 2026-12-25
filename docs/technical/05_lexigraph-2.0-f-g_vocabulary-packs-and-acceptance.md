# Lexigraph 2.0-F / 2.0-G — Vocabulary Packs and Acceptance

**Status:** Implementation in PR #131
**Date:** 25 December 2026
**Documented by:** The Grand Prophet
**Base:** PR #130 merged at `a70c55004f3f973b41a94407fcb435191c1e144a`

## 1. Vocabulary Pack catalog

- Pack identity is stable (`id`) and content is versioned independently (`version`). The initial catalog contains `en-a1-everyday-foundations@1.0.0`, a 30-entry A1 starter set.
- Catalog metadata includes title, description, CEFR scope, language, source, and curation note. Entries contain headword, POS, Vietnamese meaning, English definition, example, and translation.
- Catalog entries are immutable suggestions. A future catalog revision must increment the pack version; it must not mutate canonical user records.
- Catalog list responses omit entry payloads; detail responses provide entries for preview.

## 2. Add to Workspace lifecycle

1. The user selects a pack and inspects its full entry list.
2. The user selects a target Workspace from their owner-scoped Workspace list.
3. Preview converts the versioned pack entries to the existing strict TSV import contract and persists only ImportBatch/ImportBatchRow provenance.
4. The user reviews row-level profile/sense create-or-reuse actions and validation outcomes.
5. Explicit commit delegates to the existing transactional, owner-scoped, idempotent TSV commit path.

This intentionally reuses the canonical importer. It does not create a pack-owned vocabulary graph, duplicate WordProfiles/SenseNodes, add an independent pack migration, call Gemini, or overwrite existing canonical fields. New profiles follow the existing Default Workspace trigger and selected-Workspace membership behavior; existing CUSTOM membership remains unchanged.

## 3. 2.0-G acceptance and regression

PR #131 adds catalog integrity tests and service-flow tests proving that pack preview is routed through strict TSV preview and that commit is a separate delegated action. The repository CI remains the acceptance gate and runs:

- all Vitest domain, parser, Workspace, import, and Vocabulary Pack suites;
- frontend/backend TypeScript checks and production builds;
- Prisma schema validation and schema/migration synchronization;
- isolated PostgreSQL migration application and database constraint/deletion checks;
- existing Domain, Bond, Cluster, Calibration, AI Jobs, ChangeHistory, account-isolation HTTP checks, API readiness/failure-mode checks, and dependency audit.

The acceptance review must additionally confirm the previously approved invariants: one canonical WordProfile per user/headword/lexicalType; one SenseNode per canonical sense; exact owner isolation; Default Workspace lifecycle; ALL includes future senses while CUSTOM does not; graph projection is induced by included endpoints; TSV preview has no canonical writes; explicit import/pack commit is idempotent; pack additions reuse exact canonical records and never overwrite user corrections.

## 4. Release boundary

- PR #131 does not run production migration/backfill, deploy Render or Cloudflare, change Neon credentials/settings, activate Gemini, or introduce paid services or billing.
- CI database checks use isolated PostgreSQL only.
- PR merge is not production release approval. Production migration and deployment remain separate owner-controlled actions.
- PR #131 must not be marked accepted until its exact-head CI is green and the owner has reviewed the implementation.
