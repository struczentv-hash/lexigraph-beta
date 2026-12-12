# Lexigraph — Development Roadmap

**Updated:** 12 December 2026  
**Current main milestone:** PR #74 — consolidated development roadmap and documentation synchronization (merged)
**Main merge commit:** `972f5330b34b39252cf1de883e09e872a0edb4b7`
**Latest completed implementation milestone:** PR #73 — Phase 2.6.5 AI Cluster Engine (merged)
**Next planned increment:** Phase 2.6.6 — Batch Import and Proposal Review UX

> This roadmap separates merged implementation, planned product work, and production acceptance. A green CI run is evidence of automated checks, not proof of production deployment or owner acceptance.

## 1. Executive status

Lexigraph has moved beyond its initial prototype. The project now has a persistent multi-user vocabulary application, authenticated backend APIs, a graph workspace, import/AI job and proposal infrastructure, and the first set of deterministic linguistic/relationship engines.

**Phase 2.6 progress:** the documentation baseline (2.6.0) and implementation increments 2.6.1–2.6.5 are complete and merged. Three planned increments remain: 2.6.6, 2.6.7, and 2.6.8.

This does **not** mean the entire product is finished. The largest remaining product-facing gaps are the full batch-import/review experience and user-facing ChangeHistory/graph synchronization. Production acceptance and the offline 60-example Similarity benchmark are separate outstanding tasks.

## 2. Completed milestones

| Area | Status | What is in place |
|---|---|---|
| Repository and architecture foundation | Complete | React/Vite frontend, NestJS API, Prisma/PostgreSQL, CI, modular-monolith architecture. |
| Domain and persistence | Complete | User-owned WordProfiles, SenseNodes, examples, MeaningBonds, WordformBonds, Clusters and memberships; ownership and integrity constraints. |
| Authentication and accounts | Implemented; production acceptance partial | ADMIN bootstrap, login, USER creation, role restrictions, sessions and account APIs. Owner confirmed initial ADMIN/USER flows. |
| Persistent workspace and graph | Complete in code | Vocabulary workspace, graph, manual relationship/Cluster management and manual CEFR assignment/filtering. |
| AI infrastructure | Implemented; provider gated | AIJobs, leases/retries, analysis contracts, AIProposal lifecycle and worker integration. Production Gemini remains disabled. |
| Import & AI Review foundation | Implemented; UX incomplete | Import/job/proposal APIs and initial UI. Full batch/sense capacity and visual proposal diffs remain to be completed. |
| Phase 2.6.1 | Complete — PR #67 | Same Word Connection navigation; Directional Attribute editing, clearing and endpoint reversal. |
| Phase 2.6.2 | Complete — PR #68 | Deterministic Wordform verifier, evidence and uncertainty handling, activation-time re-verification. |
| Phase 2.6.3 | Complete — PR #70 | Offline Similarity evaluator, coverage/data-quality diagnostics, error metrics and repeatability reporting. Full 60-example benchmark not yet run. |
| Phase 2.6.4 | Complete — PR #72 | Antonym subtype validation for GRADABLE, COMPLEMENTARY and CONVERSE; readable review metadata; Strength remains 0. |
| Phase 2.6.5 | Complete — PR #73 | AI Cluster operations CREATE, REPARENT, MOVE, MERGE and SPLIT; validation against owned graph context; atomic activation and ChangeHistory. |

## 3. Remaining product roadmap

### Phase 2.6.6 — Batch Import and Proposal Review UX

**Goal:** make the existing import and AIProposal capabilities practical for real multi-item use.

Deliverables:
- Support the API's approved multiple-item and multiple-sense capacity in the UI.
- Provide item-level and sense-level validation feedback without losing valid neighboring items.
- Make AIJob states, failures, retries, and completion understandable.
- Replace raw/opaque proposal inspection with a readable before/after review: affected WordProfiles, SenseNodes, Bonds, Clusters and relevant rationale.
- Clearly distinguish AI suggestions from records that were actually activated.
- Preserve backend validation as the authority; do not add an unapproved manual-approval gate or weaken automatic activation semantics.
- Keep provider execution disabled unless the existing free-tier-only and billing-safety requirements are independently satisfied.

Acceptance:
- Tests cover mixed valid/invalid batches, multiple senses, duplicate/canonical SenseNode resolution, job states, proposal rendering and error recovery.
- No cross-user data leakage.
- No changes to approved lexical types or graph semantics.

### Phase 2.6.7 — ChangeHistory and Graph Synchronization

**Goal:** make changes traceable to users and keep the visible graph consistent with persisted state.

Deliverables:
- User-facing ChangeHistory view, scoped to the authenticated owner.
- Show action, affected entity, timestamp, before/after information where available, and AIProposal linkage.
- Present AI-originated and user-originated changes clearly without implying that a proposal was activated when it was only created/rejected.
- Refresh or reconcile graph/workspace state after CRUD, proposal activation, Cluster restructuring, and deletions.
- Preserve existing ChangeHistory retention and ownership rules.

Acceptance:
- Tests cover history visibility/authorization, entity deletion retention rules, AIProposal linkage, and graph refresh after each supported mutation.
- History cannot be used to read another user's records.
- No new history semantics are invented without approval.

### Phase 2.6.8 — Regression and Integration Closeout

**Goal:** verify that the engines and user workflows work together as one coherent product.

Deliverables:
- Cross-engine regression suite spanning Wordform, Similarity, Antonym, Directional Attributes, Clusters, AIProposal activation and ChangeHistory.
- End-to-end tests for import → AIJob → proposal → validation/activation → workspace/graph/history refresh.
- Verify canonical SenseNode preservation, Bond uniqueness, Cluster hierarchy, ownership and atomic rollback on invalid proposals.
- Synchronize README, guides, roadmap, The Ongoing and Development History.
- Produce a clear completion/known-limitations report.

Acceptance:
- CI passes on the exact final PR head SHA.
- No unresolved blocking data-integrity or account-isolation failures.
- Remaining linguistic uncertainty is explicitly documented, not silently converted into fixed rules.
- Production migration and manual acceptance evidence is tracked separately from CI.

## 4. Parallel validation and production-readiness track

These are not silently considered complete by merging code PRs.

### A. Similarity evaluator benchmark
- Run the offline evaluator against the full shared set of 60 Calibration Examples when a laptop is available.
- Use independently prepared prediction-run JSON; the evaluator itself does not call Gemini or another provider.
- Review coverage, missing/invalid predictions, error metrics and repeatability.
- Do not create automatic pass thresholds, fixed weights, tuning, or a new dedup cutoff.

### B. Production account and session acceptance
Owner-confirmed already: frontend reaches Render API; first ADMIN bootstrap/login works; ADMIN can create USER; USER login works; USER is denied ADMIN privileges.

Still to verify through the deployed production app/API:
- Two real USER accounts cannot read or mutate each other's data.
- Password change and ADMIN password reset.
- Refresh rotation/reuse detection, logout and session revocation.
- Last-ADMIN protection.

### C. Neon migration inventory
- Verify which repository migrations have actually been applied to Neon.
- The initial six migrations were previously reported by the owner as applied; later migrations, including CEFR and Directional Attribute constraints, remain unconfirmed.
- Readiness/DB connectivity is not proof that every migration is applied.
- Do not reset the database, rerun migrations blindly, or apply production SQL without explicit owner authorization and a reviewed migration plan.

### D. AI cost and provider safety
- Gemini remains disabled in production.
- Do not enable paid fallback, paid model use, credits, hosting upgrades or other paid infrastructure.
- A nominal free tier is not sufficient evidence of zero-cost operation; free-tier eligibility and billing safety must be independently confirmed first.

## 5. Current technical boundaries

- Keep the existing stack: Cloudflare Workers Static Assets, Render, Neon, NestJS, Prisma, React/Vite.
- Keep per-user ownership; no Workspace table.
- Supported lexical types remain WORD, PHRASE and IDIOM; grammar structures remain out of scope.
- Do not add Wordform Clusters or Topic Bonds.
- Shared topic membership is not pairwise Similarity; do not infer Similarity transitively.
- Similarity Strength and Confidence remain separate; Antonym Strength remains 0.
- Keep the seven Similarity criteria holistic; no fixed weights/formulas.
- CREATE/SPLIT Cluster threshold remains four distinct suitable SenseNodes; existing smaller Clusters remain valid.
- Preserve canonical SenseNode IDs and existing Bonds during deduplication/restructuring.
- No production data, migration, deployment or provider-setting change without explicit authorization.

## 6. Recommended execution order

1. **Phase 2.6.6** — finish batch import and proposal review UX.
2. **Phase 2.6.7** — implement ChangeHistory UI and reliable graph synchronization.
3. **Phase 2.6.8** — cross-engine regression, integration closeout and documentation audit.
4. **Production acceptance** — complete the account/session checks and migration inventory with owner authorization.
5. **Similarity benchmark** — run the offline 60-example evaluation when a laptop is available.

The production/benchmark tracks may proceed when their prerequisites are available; they do not need to block safe, provider-free code work in Phase 2.6.6.

## 7. Scope after Phase 2.6

No Phase 2.7 scope is approved in the current project record. Do not invent a new feature phase yet. After 2.6.8, use the closeout evidence, production acceptance results, and remaining open linguistic questions to propose the next roadmap for explicit owner review.
