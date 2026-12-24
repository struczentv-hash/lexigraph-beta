# Phase 2 — Core Engines (2.0–2.6)

Status: ACTIVE

## Goal
Complete the persistent multi-user vocabulary graph, typed relationships, linguistic engines, AI proposal infrastructure, import/review workflows, and history/integration foundations.

## Milestones
- **2.0:** Domain and implementation baseline.
- **2.1:** Core domain APIs for Word Profiles and Sense Nodes.
- **2.2:** Wordform Bonds and Meaning Bonds.
- **2.3:** Clusters and membership.
- **2.4:** Shared calibration examples, AIJobs, AIProposal lifecycle, and worker integration.
- **2.5:** Persistent vocabulary/graph workspaces, CEFR, import/review, and account-isolation integration.
- **2.6:** Relationship authoring, Wordform verification, Similarity evaluation, Antonym review, Cluster operations, batch import/review, ChangeHistory, and regression closeout.

## Current state
All implementation milestones through Phase 2.6.8 are complete. The roadmap remains ACTIVE only because the owner-approved offline 60-example Similarity benchmark is still outstanding and is planned for when the owner has a laptop available. This is an evaluation/closeout task, not an unfinished Phase 2.7 feature. The owner alone decides when this roadmap may be marked [END]. See [The Opened](../The_Opened.md).

The AI batch-analysis worker is implemented for `ANALYZE_IMPORT`: it can propose incoming Sense Nodes and Meaning/Wordform Bonds, then the backend validates and atomically activates valid proposals. This is an import-triggered workflow, not autonomous background graph enrichment. Production execution remains gated because Gemini is disabled; the exact activation conditions and approval boundary are defined in [Technical Architecture — AI integration and proposal lifecycle](../technical/01_architecture.md#7-ai-integration-and-proposal-lifecycle). No enablement date is committed.

The owner has approved a separate AI queue reliability change: project-wide quota cooldown, no attempt consumption on quota deferral, Retry-After/Google RetryInfo parsing, bounded fallback cooldowns, per-job rejection for oversized requests/HTTP 400, project-wide pause for HTTP 401/403, ADMIN cancellation/resume controls, and an Import UI quota-wait label. Token preflight uses `countTokens` with 20% headroom and schema-size estimation; provider HTTP 400 remains a per-job terminal outcome because Google's count is not a guaranteed upper bound on the final processed prompt. Implementation is tracked on branch `fix/ai-queue-quota-governance`; this does not authorize enabling Gemini or changing Render configuration.

## Scope boundary
Phase 2.7 is not approved. Do not begin it until the owner explicitly approves it.

## Related specifications
- [Core data model](../features/01_core_data_model.md)
- [Bond system](../features/02_bond_system.md)
- [Wordform Engine](../features/03_wordform_engine.md)
- [Meaning Engine](../features/04_meaning_engine.md)
- [Similarity calibration](../features/05_similarity_calibration.md)
- [Cluster Engine](../features/06_cluster_engine.md)
