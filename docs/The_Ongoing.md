# The Ongoing

**Updated at:** 24 December 2026  
**Version:** 2.0 — implementation planning  
**Documented by:** The Grand Prophet

## Current major phase
**Lexigraph 2.0 — IN PROGRESS.** PR #124 merged the architecture baseline. The owner has now confirmed that every User has a Default Workspace and may create additional Workspaces and rename Workspaces. The approved target includes Multi-Workspace, bulk TSV import, and the curated Vocabulary Pack Library. The production application remains on the pre-2.0 schema until implementation and separately approved deployment.

## Current sub-phase
**2.0-B — Schema and migration design.** The next work is to audit the actual Prisma schema, migrations, ownership constraints, and production data shape; finalize Workspace, membership, Default Workspace lifecycle, and safe backfill design. No production migration or backfill is authorized by this planning update.

## Scope and binding decisions
- One canonical personal Word Database per User; WordProfiles and SenseNodes are never cloned per Workspace.
- Every User has exactly one Default Workspace. It is created automatically as part of account creation or a safe compatibility/backfill path for existing accounts.
- Users may create additional Workspaces and rename Workspaces they own. Workspace ownership is immutable.
- A User must always retain a Default Workspace; deleting or converting the Default Workspace is not allowed unless a future explicit owner decision defines a safe replacement operation.
- One WordProfile represents one lexical item across all POS-specific SenseNodes.
- Workspace membership Option C: adding a WordProfile defaults to ALL senses; users may customize to CUSTOM selected senses. ALL includes future senses; CUSTOM does not silently include them.
- Removing Workspace membership or deleting a non-default Workspace never deletes canonical vocabulary.
- Bulk import uses TSV, one row per SenseNode. Unknown valid words are created as canonical WordProfiles/SenseNodes on explicit commit (Option A), after preview and validation.
- Strict mapping must work without Gemini; ambiguous mappings require review. Do not fabricate missing required Vietnamese meanings or overwrite user-authored data silently.
- Curated Vocabulary Pack Option 1: Add to Workspace is the primary workflow, reusing canonical records.
- Gemini remains disabled. No API key, Render setting, production deployment, paid provider, or billing setting may be changed by this work.
- No production migration, data backfill, destructive operation, or deployment without separate explicit owner approval.

## Next steps
1. Complete 2.0-B schema/migration design: audit current Prisma/SQL and define Workspace, WorkspaceWordProfile, WorkspaceSenseNode, Default Workspace lifecycle, constraints, indexes, backfill, and rollback.
2. Implement 2.0-C Multi-Workspace backend: CRUD (create/rename), membership ALL/CUSTOM, ownership enforcement, and induced-subgraph reads.
3. Implement 2.0-D UI: Workspace switcher, Default Workspace handling, create/rename, membership editor, and safe removal.
4. Implement 2.0-E TSV Import with mapping, preview, validation, canonical reuse/create, provenance, and idempotent commit.
5. Implement 2.0-F Vocabulary Pack Library with versioned catalog, preview, and Add to Workspace.
6. Complete 2.0-G integration, migration tests, security/regression tests, and acceptance gates.
7. Keep production migration, backfill, and deployment behind explicit owner approval; keep Gemini disabled and preserve the no-payment/no-paid-fallback policy.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **2.0 — 24 December 2026:** PR #124 merged; architecture baseline accepted. Owner confirmed one automatically provisioned Default Workspace per User, with create/rename support for owned Workspaces. Started 2.0-B planning; no schema, code, migration, Gemini, or production changes in this documentation update.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.
