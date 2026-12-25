# The Ongoing

**Updated at:** 25 December 2026  
**Version:** 2.0 — Multi-Workspace backend implementation  
**Documented by:** The Grand Prophet

## Current major phase
**Lexigraph 2.0 — IN PROGRESS.** PR #124 established the architecture baseline and PR #125 finalized the Default Workspace lifecycle. The approved target includes Multi-Workspace, bulk TSV import, and the curated Vocabulary Pack Library. Production remains on the pre-2.0 schema until implementation and separately approved deployment.

## Current sub-phase
**2.0-C — Multi-Workspace backend implementation in progress.** PR #128's schema design is now the implementation baseline. A dedicated branch contains the initial Prisma models, compatibility migration/backfill, account provisioning, ownership-scoped Workspace API, ALL/CUSTOM transitions, and graph projection. Exact-head CI and PostgreSQL integration validation passed in run 51724459893; PR #129 is ready for owner review and merge. No production migration or deployment is authorized. The repository audit is reflected in [Lexigraph 2.0-B — Workspace Schema and Migration Design](technical/03_lexigraph-2.0-b_schema-design.md). The proposal defines Workspace and membership constraints, a composite Default Workspace pointer, ALL/CUSTOM transaction semantics, account lifecycle integration, legacy backfill, rollback boundaries, and implementation acceptance tests. The design is approved as the implementation baseline; production migration and deployment remain separately gated.

## Scope and binding decisions
- One canonical personal Word Database per User; WordProfiles and SenseNodes are never cloned per Workspace.
- Every User has exactly one Default Workspace. It is created automatically as part of account creation or a safe compatibility/backfill path for existing accounts.
- Users may create additional Workspaces and rename Workspaces they own. Workspace ownership is immutable.
- A User must always retain a Default Workspace; deleting the current Default Workspace is not allowed.
- One WordProfile represents one lexical item across all POS-specific SenseNodes.
- Workspace membership Option C: adding a WordProfile defaults to ALL senses; users may customize to CUSTOM selected senses. ALL includes future senses; CUSTOM does not silently include them.
- Removing Workspace membership or deleting a non-default Workspace never deletes canonical vocabulary.
- Bulk import uses TSV, one row per SenseNode. Unknown valid words are created as canonical WordProfiles/SenseNodes on explicit commit (Option A), after preview and validation.
- Strict mapping must work without Gemini; ambiguous mappings require review. Do not fabricate missing required Vietnamese meanings or overwrite user-authored data silently.
- Curated Vocabulary Pack Option 1: Add to Workspace is the primary workflow, reusing canonical records.
- Gemini remains disabled. No API key, Render setting, production deployment, paid provider, or billing setting may be changed by this work.
- No production migration, data backfill, destructive operation, or deployment without separate explicit owner approval.

## Next steps
1. Complete and validate 2.0-C backend: schema, migration/backfill, Default Workspace provisioning, ownership-scoped APIs, ALL/CUSTOM transitions, and induced-subgraph reads.
2. Implement 2.0-D UI: Workspace switcher, Default Workspace handling, create/rename, membership editor, and safe removal.
3. Implement 2.0-E TSV Import with mapping, preview, validation, canonical reuse/create, provenance, and idempotent commit.
4. Implement 2.0-F Vocabulary Pack Library with versioned catalog, preview, and Add to Workspace.
5. Complete 2.0-G integration, migration tests, security/regression tests, and acceptance gates.
6. Keep production migration, backfill, and deployment behind explicit owner approval; keep Gemini disabled and preserve the no-payment/no-paid-fallback policy.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [2.0-B Schema and Migration Design](technical/03_lexigraph-2.0-b_schema-design.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **2.0-C — 25 December 2026:** Began Multi-Workspace backend implementation on `feat/lexigraph-2.0-c-multi-workspace-backend`. Added Prisma models, migration/backfill, account provisioning, Workspace APIs, database invariants, and constraint-harness updates. Validation and PR review pending; production migration/deployment remain separately gated.
- **2.0-B — 25 December 2026:** Added the Workspace schema and migration design, including the composite Default Workspace pointer, ownership constraints, ALL/CUSTOM concurrency rules, account lifecycle, and backfill strategy. Subsequently approved as the implementation baseline for 2.0-C.
- **2.0 — 24 December 2026:** PR #124 merged; architecture baseline accepted. PR #125 finalized the automatically provisioned Default Workspace lifecycle. Started 2.0-B planning; no schema, code, migration, Gemini, or production changes.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.
