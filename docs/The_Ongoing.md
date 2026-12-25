# The Ongoing

**Updated at:** 25 December 2026  
**Version:** 2.0.1 — UI Rework A–C implementation in PR #134; Lexigraph 2.0 A–G complete  
**Documented by:** The Grand Prophet

## Current major phase
**Lexigraph 2.0 — IMPLEMENTATION COMPLETE (A–G).** PRs #124–#131 delivered the architecture, schema, Multi-Workspace backend/UI, TSV import, Vocabulary Packs, and integration/acceptance coverage. PR #131 merged at `8078ff192c005d01076797262fd05c32c360051c`. Production migration/backfill and deployment remain behind separate owner approval.

## Current sub-phase
**UI Rework 2.0.1 — Phase A+B+C implemented in PR #134; waiting for CI.** Phase A audited the current route map, shared token system, and existing VocabularyWorkspace. Phase B changed the default to Light-first Neutral + Indigo while preserving explicit Dark preferences and custom accents. Phase C introduced the six approved primary destinations, grouped existing routes, kept Admin visible only to ADMIN, exposed Workspace management from the Workspace control, and connected the existing VocabularyWorkspace as the Từ vựng landing page. Phases D–F remain outstanding. PR #132's Graph Cluster management fix is merged at `0354beeb76ba99a9e6ee2e6564155f09ba40876c`; exact-head CI passed on `454cd15fc123b36a21308b91ef86cda5979cd24a` (run #51756180813). Production migration and deployment remain separately gated.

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
1. Wait for PR #134 exact-head CI to pass; do not merge until owner approval.
2. After PR #134 is merged, proceed to Phase D — Word Workspace redesign.
3. Then deliver Phase E — Graph Workspace redesign, followed by Phase F integration/accessibility/regression QA.
4. Keep Gemini disabled, preserve the no-payment/no-paid-fallback policy, and keep production migration/deployment behind separate explicit owner approval.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [UI Rework 2.0.1 Roadmap](roadmap/03_ui-rework.md)
- [2.0-B Schema and Migration Design](technical/03_lexigraph-2.0-b_schema-design.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **UI Rework 2.0.1 Phase A+B+C — 25 December 2026:** Implemented source audit findings, Light-first Neutral + Indigo defaults, six-item grouped Navigation Bar, Admin-only visibility, Workspace management access from the Workspace selector, and activation of the existing VocabularyWorkspace. PR #134 is open and awaiting exact-head CI; no merge or production deployment is claimed.
- **UI Rework 2.0.1 planning — 25 December 2026:** Recorded the approved six-item left Navigation Bar, compact Word List + selected WordProfile workspace, single Workspace-selected Graph, Graph Settings Overlay with Quit, Focus Mode, and Light-first Hybrid visual direction. Documentation/planning only; implementation has not started.
- **PR #132 merge reconciliation — 25 December 2026:** PR #132 merged at `0354beeb76ba99a9e6ee2e6564155f09ba40876c`; exact-head CI passed on `454cd15fc123b36a21308b91ef86cda5979cd24a`. Corrected the earlier pending-review status.
- **2.0-F + 2.0-G — 25 December 2026:** PR #131 merged at `8078ff192c005d01076797262fd05c32c360051c`. Added versioned Vocabulary Packs, explicit preview/commit into a selected Workspace, and integration/acceptance coverage.
- **2.0-D + 2.0-E — 25 December 2026:** PR #130 merged at `a70c55004f3f973b41a94407fcb435191c1e144a`. Delivered the Workspace selector/management/membership UI, filtered graph projection, and strict TSV mapping/preview/commit with durable row provenance and idempotency.
- **2.0-C — 25 December 2026:** PR #129 merged. Added Prisma models, compatibility migration/backfill, atomic Default Workspace provisioning, owner-scoped Workspace APIs, ALL/CUSTOM database invariants, and induced graph projection. Production migration/deployment remain separately gated.
- **2.0-B — 25 December 2026:** Added the Workspace schema and migration design, including the composite Default Workspace pointer, ownership constraints, ALL/CUSTOM concurrency rules, account lifecycle, and backfill strategy. Subsequently approved as the implementation baseline for 2.0-C.
- **2.0 — 24 December 2026:** PR #124 merged; architecture baseline accepted. PR #125 finalized the automatically provisioned Default Workspace lifecycle. Started 2.0-B planning; no schema, code, migration, Gemini, or production changes.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.
