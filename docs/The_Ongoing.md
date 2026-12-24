# The Ongoing

**Updated at:** 24 December 2026  
**Version:** 2.0 — architecture planning  
**Documented by:** The Grand Prophet

## Current major phase
**Lexigraph 2.0 — IN PROGRESS (architecture baseline).** The owner approved the transition to a canonical personal Word Database organized by multiple Workspaces, bulk TSV import, and a curated Vocabulary Pack Library. The approved target is documented in [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md). This is a planning/architecture phase; the production application remains on the pre-2.0 schema until separately implemented and deployed.

## Current sub-phase
**2.0-A — Architecture baseline documentation.** PR #124 records the approved domain model, hybrid Workspace membership (ALL/CUSTOM), TSV import rules, vocabulary-pack Add to Workspace workflow, migration boundaries, and acceptance gates. Documentation only; no application code or database migration is included.

## Scope and binding decisions
- One canonical personal Word Database per User; WordProfiles and SenseNodes are never cloned per Workspace.
- One WordProfile represents one lexical item across all POS-specific SenseNodes.
- Workspace membership Option C: adding a WordProfile defaults to ALL senses; users may customize to CUSTOM selected senses. ALL includes future senses; CUSTOM does not silently include them.
- Removing Workspace membership never deletes canonical vocabulary.
- Bulk import uses TSV, one row per SenseNode. Unknown valid words are created as canonical WordProfiles/SenseNodes on explicit commit (Option A), after preview and validation.
- Strict mapping must work without Gemini; ambiguous mappings require review. Do not fabricate missing required Vietnamese meanings or overwrite user-authored data silently.
- Curated Vocabulary Pack Option 1: Add to Workspace is the primary workflow, reusing canonical records.
- Gemini remains disabled. No API key, Render setting, production deployment, paid provider, or billing setting may be changed by this work.
- No production migration, data backfill, destructive operation, or deployment without separate explicit owner approval.

## Next steps
1. Validate PR #124 on its exact final head; review the architecture and documentation diffs. Do not merge without explicit owner approval.
2. After PR #124 is accepted, prepare a separate 2.0-B schema/migration design PR. Audit current Prisma constraints and production data shape; do not run a production migration.
3. Implement Multi-Workspace backend and UI before Bulk TSV Import and Vocabulary Packs, preserving the canonical Word Database invariants.
4. Keep Gemini disabled and preserve the no-payment-method / no-paid-fallback policy.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **2.0 — 24 December 2026:** Opened the Lexigraph 2.0 architecture phase; recorded approved canonical Word Database, Workspace Option C, unknown-word import Option A, and Vocabulary Pack Option 1 decisions. Opened documentation-first PR #124. No code, migration, Gemini, or production changes.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.
