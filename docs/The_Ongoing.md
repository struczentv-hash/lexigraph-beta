# The Ongoing

**Updated at:** 26 December 2026  
**Version:** 2.0.1 — Phases A–F and Hotfixes #137–#138 merged; Vocabulary Profile refinements #139 merged; Sense editorial layout #141 merged; Graph Focus Mode refinement #142 in progress; Lexigraph 2.0 A–G complete  
**Documented by:** The Grand Prophet

## Current major phase
**Lexigraph 2.0 — IMPLEMENTATION COMPLETE (A–G).** PRs #124–#131 delivered the architecture, schema, Multi-Workspace backend/UI, TSV import, Vocabulary Packs, and integration/acceptance coverage. PR #131 merged at `8078ff192c005d01076797262fd05c32c360051c`. Production migration/backfill and deployment remain behind separate owner approval.

## Current sub-phase
PR #141 has been merged. The next owner-directed refinement is Graph Focus Mode: cover the full application including the navigation rail, retain only a persistent Exit Focus Mode control, and remove the current Selected Meaning / Same Word Connection panel pending a separate redesign. Tracked in Hotfix #142.


Hotfix #140 has been merged. The owner's next direction is a more editorial Sense layout: standalone Vietnamese meaning, metadata aligned at the far right, and stronger structural separators/borders. Tracked in Hotfix #141.


Hotfix #139 was merged by the owner; exact-head CI and Workers build passed. The current owner review targets remaining vertical whitespace and uneven/undersized Sense content, tracked in Hotfix #140.


UI Rework 2.0.1 Phases A–F have been merged (PRs #134 and #136). Hotfix #137 merged at `a25453aa44bef701e022ec9cee0b8a5b986cbd85`; Hotfix #138 merged at `3780af893f799f66e650363450c47c4e9b47d99a`. Exact-head CI for PR #138 passed. The owner requested a focused refinement: remove the duplicate bottom Profile Information panel, move pronunciation and CEFR into the WordProfile header, keep POS exclusively on each Sense, and emphasize Vietnamese meaning.

**UI Rework 2.0.1 — Phase A+B+C merged in PR #134 (merge commit `38bf25696bac83d16a58c3b9609ac2ee3685cc83`); exact-head CI passed. Phases D+E+F were delivered in PR #136, merged by the owner on 25 December 2026. Navigation label: “Map từ vựng”; internal page and route remain `graph`. Hotfix #137 and #138 are follow-up refinements of the Vocabulary Workspace only.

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
1. Complete Hotfix #141 Sense editorial layout and hierarchy; wait for exact-head CI.
2. Stop for owner review; do not merge or deploy without separate explicit approval.
3. Keep Gemini disabled, preserve the no-payment/no-paid-fallback policy, and keep production migration/deployment behind separate explicit owner approval.

## Key references
- [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md)
- [UI Rework 2.0.1 Roadmap](roadmap/03_ui-rework.md)
- [2.0-B Schema and Migration Design](technical/03_lexigraph-2.0-b_schema-design.md)
- [Owner Decisions](Owner_Decisions.md)
- [Core Data Model](features/01_core_data_model.md)
- [Database Schema](technical/02_database_schema.md)
- [Technical Architecture](technical/01_architecture.md)

## Changed History
- **Hotfix #142 — Graph Focus Mode takeover:** Full-viewport graph overlay including navigation/topbar; only Exit Focus Mode remains visible; remove the current Selected Meaning / Same Word Connection panel pending owner-led redesign. Documentation-first; implementation pending.


- **Hotfix #141 — Sense editorial layout:** Vietnamese meaning stands alone in a larger editorial typeface, separated from right-aligned POS/Pronunciation/CEFR metadata; strengthen the WordProfile/Sense divider and Sense card border. Implemented on branch `hotfix/sense-editorial-layout-pr141`; implementation commit `112e483e520072a253dcd975559b43b33af81666`; exact-head CI pending.
- **Hotfix #140 — WordProfile spacing and Sense alignment:** Reduce excessive vertical whitespace above/between WordProfile sections; align Sense index, POS and Vietnamese meaning into one balanced row; strengthen supporting Sense details and expanded content so they are readable and visually anchored. Implemented on branch `hotfix/vocabulary-workspace-spacing-sense-alignment-pr140`; implementation commit `80aa1eaa0f470d65077140d8e95940e22cdb7a0a`; exact-head CI pending.
- **Hotfix #139 — WordProfile header and Sense hierarchy refinement:** Implemented on branch `hotfix/vocabulary-profile-header-senses-pr139`; bottom Profile Information panel removed, pronunciation/CEFR moved into the top header, POS retained per Sense, Vietnamese meaning promoted above English definition with larger/highlighted styling. Implementation commit `883f139d3c8516299fab1dbe8a050c04bfe2c085`; exact-head CI pending.
- **Hotfix #137 — Vocabulary Workspace visual refinement:** Merged at `a25453aa44bef701e022ec9cee0b8a5b986cbd85`; exact-head CI run #51814633574 passed. This first visual refinement was superseded by the owner's more precise structural requirements in Hotfix #138.
- **PR #136 — UI Rework 2.0.1 Phase D+E+F:** Merged by owner on 25 December 2026. Delivered Word Workspace, Graph Settings overlay, Focus Mode integration, and “Map từ vựng” navigation label. Hotfix #137 is a follow-up visual refinement, not a replacement.
- **PR #134 — UI Rework 2.0.1 Phase A+B+C:** Source audit, Light-first semantic theme foundation, and six-destination primary navigation implemented; merged to `main` at `38bf25696bac83d16a58c3b9609ac2ee3685cc83`. Exact-head CI run #51771735546 passed on implementation commit `b94a7d589dc47c89d661e131c6c141dc24b41aff`. No schema/migration or production changes.
- **PR #136 — UI Rework 2.0.1 Phase D+E+F:** Merged by the owner on 25 December 2026. Delivered the Word Workspace, Graph Settings overlay, Focus Mode integration, and navigation label “Map từ vựng”.
- **UI Rework 2.0.1 planning — 25 December 2026:** Recorded the approved six-item left Navigation Bar, compact Word List + selected WordProfile workspace, single Workspace-selected Graph, Graph Settings Overlay with Quit, Focus Mode, and Light-first Hybrid visual direction. Documentation/planning only; implementation has not started.
- **PR #132 merge reconciliation — 25 December 2026:** PR #132 merged at `0354beeb76ba99a9e6ee2e6564155f09ba40876c`; exact-head CI passed on `454cd15fc123b36a21308b91ef86cda5979cd24a`. Corrected the earlier pending-review status.
- **2.0-F + 2.0-G — 25 December 2026:** PR #131 merged at `8078ff192c005d01076797262fd05c32c360051c`. Added versioned Vocabulary Packs, explicit preview/commit into a selected Workspace, and integration/acceptance coverage.
- **2.0-D + 2.0-E — 25 December 2026:** PR #130 merged at `a70c55004f3f973b41a94407fcb435191c1e144a`. Delivered the Workspace selector/management/membership UI, filtered graph projection, and strict TSV mapping/preview/commit with durable row provenance and idempotency.
- **2.0-C — 25 December 2026:** PR #129 merged. Added Prisma models, compatibility migration/backfill, atomic Default Workspace provisioning, owner-scoped Workspace APIs, ALL/CUSTOM database invariants, and induced graph projection. Production migration/deployment remain separately gated.
- **2.0-B — 25 December 2026:** Added the Workspace schema and migration design, including the composite Default Workspace pointer, ownership constraints, ALL/CUSTOM concurrency rules, account lifecycle, and backfill strategy. Subsequently approved as the implementation baseline for 2.0-C.
- **2.0 — 24 December 2026:** PR #124 merged; architecture baseline accepted. PR #125 finalized the automatically provisioned Default Workspace lifecycle. Started 2.0-B planning; no schema, code, migration, Gemini, or production changes.
- **1.8 — 24 December 2026:** Recorded and completed AI queue reliability PR #123 while preserving Gemini-disabled and no-Render-change boundaries.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified gated AI import-analysis activation status.


**Hotfix #139 visual follow-up:** Refined light Appearance canvas to be slightly darker than the white Word List/WordProfile surfaces; brightened the inner Search, Word List and WordProfile surfaces in Navy mode. Pronunciation and CEFR metadata now render only when values exist; empty metadata is omitted instead of showing “Not added” / “Not assigned”.
