# Lexigraph 2.0-D / 2.0-E — Workspace UI and Bulk TSV Import

**Status:** Approved implementation scope for PR #130  
**Date:** 25 December 2026  
**Documented by:** The Grand Prophet  
**Base:** PR #129 merged to main at `1d329b4bb180e298f6f0bc20f74c0fa1d58a28b2`

## 1. Scope

PR #130 implements both 2.0-D (Multi-Workspace UI) and 2.0-E (Bulk TSV Import) in one reviewable change. It builds on the merged 2.0-C backend and does not include Vocabulary Packs (2.0-F).

## 2. Workspace UI

- The authenticated application has one active Workspace selection, defaulting to the account's Default Workspace after sign-in.
- A global switcher exposes only Workspaces returned by the owner-scoped `GET /workspaces` endpoint. The selected ID is client state and never an authorization credential.
- Workspace management supports create, rename (including Default), and delete of non-default Workspaces. The Default Workspace cannot be deleted.
- Membership management lists the account's canonical WordProfiles and the active Workspace's memberships. Users can add/remove WordProfiles and customize a membership to selected SenseNodes or restore ALL.
- ALL includes current and future senses; CUSTOM includes only explicitly selected senses. Removing membership never deletes canonical vocabulary.
- Graph reads use `GET /workspaces/:id/graph` and render only included records and induced relationships. Bonds are visible only when both endpoints are included. Cluster lists and member controls are Workspace-filtered, while create/delete Cluster and add/remove member actions remain available. Cluster membership edits are canonical and therefore affect every Workspace that includes the affected meanings; Workspace navigation itself never rewrites canonical membership.
- Manual vocabulary creation continues to write canonical records. New WordProfiles are automatically included in Default Workspace by the 2.0-C database trigger; when a non-default Workspace is active, the UI explicitly adds the new WordProfile there without changing any existing CUSTOM membership.

## 3. TSV input contract

- TSV is the first bulk-import format. One data row represents one SenseNode. Repeated words are valid and may represent different senses or POS.
- Required mapped fields: `word`, `pos`, and `vietnameseMeaning`. A generic `meaning` column is not silently assumed to be Vietnamese; the user must map it explicitly.
- Optional mapped fields: `definition`, `example`, `translation`, `context`, `register`, `connotation`, `intensity`, `cefrBand`, `lexicalType`, and `pronunciation`.
- Header matching is case-insensitive and whitespace/underscore tolerant for recognized explicit aliases. Unknown columns are reported. The mapping step makes ambiguous columns explicit.
- Enforce file-size, row-count, column-count, field-length, enum, and required-value limits on the server. Support UTF-8 BOM and CRLF; quoted TSV fields must be parsed safely.
- Missing Vietnamese meaning is a row validation error. The importer never fabricates required meaning data.
- Pronunciation and CEFR are WordProfile-level fields: rows for the same canonical WordProfile must agree when values are supplied. A single supplied value is shared across that file's rows; conflicting values make the affected rows invalid. Existing canonical profile metadata is never overwritten.

## 4. Preview, matching, and commit

- Preview validates every row and resolves the user's canonical WordProfile by `(userId, headword, lexicalType)`; POS is not part of WordProfile identity.
- Exact same-POS + same Vietnamese meaning is a high-confidence SenseNode reuse. Same headword/POS with a different meaning remains a distinct sense. No fuzzy or AI-generated merge is performed; uncertain matches are not silently merged.
- Preview persists normalized row data and row outcomes as an ImportBatch. The raw TSV text is not retained as a file.
- The user sees row number, normalized word/POS/meaning, whether the profile/sense is expected to be created or reused, and validation errors before commit.
- Commit is an explicit user action. Valid rows may be committed while invalid rows remain recorded as INVALID; no records are created during preview.
- Commit is transactional and idempotent. Repeating a commit returns the stored result rather than duplicating records. A failed transaction leaves the batch retryable.
- New canonical WordProfiles are automatically added to Default Workspace by the existing trigger. The selected Workspace receives a new ALL membership only when it does not already have one. Existing CUSTOM memberships are preserved; imported senses are not silently added to their explicit selection.
- Existing user-authored records are never overwritten. Examples are created only for newly created senses; a reused sense is left unchanged.
- Persist ImportBatch and row provenance: source label, selected Workspace, timestamps/status/counts, source row number, normalized input, outcome, and resulting canonical IDs where still present.
- No AI provider is required. No Gemini calls, paid fallback, or billing/provider configuration changes are part of this feature.

## 5. Acceptance gates

1. Workspace switcher defaults to the account Default Workspace and cannot select another user's Workspace.
2. Create, rename, delete, membership add/remove, ALL/CUSTOM selection and restore ALL work through owner-scoped APIs.
3. Default Workspace rename succeeds; deletion is rejected; canonical records survive non-default Workspace deletion and membership removal.
4. Graph projection hides excluded senses and any Bond with an excluded endpoint; Cluster membership is shown only for included senses.
5. TSV preview handles UTF-8 BOM, CRLF, quoted tabs/newlines, repeated words, and explicit column mapping.
6. Invalid/missing required values are surfaced by row; no preview action writes canonical records.
7. Explicit commit creates unknown valid words, reuses exact canonical profiles/senses, preserves distinct meanings and existing CUSTOM membership, and records row outcomes.
8. Repeating commit is idempotent; authorization prevents cross-user batch/Workspace access.
9. Frontend/backend typechecks, production builds, unit tests, Prisma validation/migration synchronization, PostgreSQL migration/constraint integration and security audit pass in CI.

## 6. Out of scope and release boundary

- 2.0-F Vocabulary Pack Library.
- Gemini-assisted mapping or semantic Bond generation.
- Production migration execution, live backfill, deployment, Render configuration changes, or destructive rollback.
- Any paid service, payment method, billing activation, or paid AI fallback.

PR merge is not authorization to execute the production migration or deploy schema-dependent code. Those remain separate owner-controlled release steps.
