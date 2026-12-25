# The Ongoing

**Updated at:** 25 December 2026  
**Version:** 2.0 — Vocabulary Packs and integration acceptance  
**Documented by:** The Grand Prophet

## Current major phase
**Lexigraph 2.0 — IN PROGRESS.** PR #124 established the architecture baseline, PR #125 finalized the Default Workspace lifecycle, PR #128 approved the schema design, PR #129 merged the 2.0-C backend, and PR #130 merged 2.0-D Workspace UI plus 2.0-E TSV import at `a70c550`. PR #131 implements 2.0-F Vocabulary Packs and 2.0-G integration/acceptance. Production remains behind separate migration/deployment approval.

## Current sub-phase
**2.0-F + 2.0-G — Implementation in PR #131.** PR #130 is merged to `main` at `a70c55004f3f973b41a94407fcb435191c1e144a`; its owner-reported/PR-recorded exact-head CI passed on `c08561a`. PR #131 adds a versioned curated Vocabulary Pack catalog, owner-scoped pack preview and explicit commit through the existing TSV import pipeline, plus pack contract tests and acceptance documentation. PR #131 remains subject to exact-head CI and owner review. Production migration and deployment remain separately gated. See [2.0-D / 2.0-E implementation](technical/04_lexigraph-2.0-d-e_workspace-ui-and-tsv-import.md) and [2.0-F / 2.0-G acceptance](technical/05_lexigraph-2.0-f-g_vocabulary-packs-and-acceptance.md).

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
1. Complete exact-head CI and owner review for PR #131 (2.0-F + 2.0-G).
2. After merge, prepare a separate production-readiness review for the 2.0 migrations/backfill; do not execute it without explicit owner approval.
3. Keep Gemini disabled and preserve the no-payment/no-paid-fallback policy.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [2.0-B Schema and Migration Design](technical/03_lexigraph-2.0-b_schema-design.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **2.0-F + 2.0-G — 25 December 2026:** PR #131 implements a versioned A1 Vocabulary Pack catalog, preview and explicit Add to Workspace through the existing strict TSV import path, plus catalog/service acceptance tests and integration closeout documentation. Pending exact-head CI and owner review; no production migration or deployment.
- **2.0-D + 2.0-E — 25 December 2026:** PR #130 merged at `a70c55004f3f973b41a94407fcb435191c1e144a`. Delivered the Workspace selector/management/membership UI, filtered graph projection, and strict TSV mapping/preview/commit with durable row provenance and idempotency.
- **2.0-C — 25 December 2026:** PR #129 merged at `1d329b4`. Added Prisma models, compatibility migration/backfill, atomic Default Workspace provisioning, owner-scoped Workspace APIs, ALL/CUSTOM database invariants, and induced graph projection. Production migration/deployment remain separately gated.
- **2.0-B — 25 December 2026:** Added the Workspace schema and migration design, including the composite Default Workspace pointer, ownership constraints, ALL/CUSTOM concurrency rules, account lifecycle, and backfill strategy. Subsequently approved as the implementation baseline for 2.0-C.
- **2.0 — 24 December 2026:** PR #124 merged; architecture baseline accepted. PR #125 finalized the automatically provisioned Default Workspace lifecycle. Started 2.0-B planning; no schema, code, migration, Gemini, or production changes.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.
