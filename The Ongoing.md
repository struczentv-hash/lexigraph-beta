# The Ongoing

**Updated at:** 12 December 2026  
**Vers:** 1.3.4  
**Documented by:** The Grand Prophet  
**Baseline:** `main` at `d3d294483c3c195aecc40b478cc09da9da022ee2` (PR #60 merged)  
**Current phase:** Phase 2.5 — Persistent Graph Workspace and end-to-end integration

This is the concise source of truth for verified project status, approved constraints, and remaining implementation work.

## 1. Current verified status

### Application and infrastructure
- React + TypeScript + Vite frontend; NestJS + TypeScript API; Prisma 7; PostgreSQL on Neon.
- Production frontend is deployed as Cloudflare Workers Static Assets at [lexigraph-beta.struczentv.workers.dev](https://lexigraph-beta.struczentv.workers.dev/).
- Backend is hosted on Render at `https://lexigraph-beta.onrender.com`; readiness endpoint: `/api/health/ready`.
- Production frontend-to-API connection was confirmed by the owner after correcting the Render CORS allowlist.
- Neon production: the owner previously reported the initial six migrations applied. Application of migrations #7–#11 is not confirmed; see the migration inventory in `docs/10_DATABASE_SCHEMA.md`. Do not rerun or reset the migration sequence.
- No paid service, credit purchase, or upgrade is authorized.

### Authentication and account management — production acceptance
The owner has now confirmed these real production flows:
- First ADMIN account was created successfully through the bootstrap flow.
- ADMIN login succeeds.
- ADMIN successfully created a USER account.
- USER successfully logged in.
- USER was confirmed unable to access ADMIN privileges.

PR #47 fixed the Prisma advisory-lock query used by first-ADMIN bootstrap. PR #48 fixed the analogous Prisma `void` deserialization issue in login session creation and added a regression test. Both are merged to `main`; the owner confirmed successful ADMIN creation, login, USER creation, and USER login after deployment.

**Not yet verified:** password change, refresh/logout behavior, ADMIN password reset, last-ADMIN protections through production UI/API, and complete cross-account data isolation.

### Domain and AI foundations already merged
- Phase 2.1: authenticated CRUD APIs for WordProfile, SenseNode, and SenseExample.
- Phase 2.2: authenticated CRUD APIs for WordformBond and MeaningBond.
- Phase 2.3: authenticated Cluster and ClusterMembership APIs, including ownership and hierarchy constraints.
- Phase 2.4.1: shared global CalibrationExamples, including the 60 approved scored examples from Rounds 1–4.
- Phase 2.4.2: AIJobs queue with idempotency, safe concurrent claiming, leases, stale-claim recovery, retry/backoff, and user-scoped visibility.
- Phase 2.4.3: Gemini analysis provider, typed contracts, source-sense mapping, AIProposal persistence/lifecycle, worker integration, and lease-fencing/runtime-validation hotfixes (PRs #50–#55). Gemini remains disabled until free-tier-only eligibility and billing safety are independently confirmed.
- Phase 2.5.1: persistent vocabulary workspace (PR #56): user-facing WordProfile and SenseNode CRUD, sense examples, and authenticated ADMIN/USER workspace access.
- Phase 2.5.2: graph visualization and interactive MeaningBond, WordformBond, and Cluster management (PR #57 merged).

**Current product distinction:** vocabulary CRUD and the graph/Bond/Cluster workspace are available in the codebase. PR #58 has merged optional manual CEFR assignment (`A1`–`C2`) on each WordProfile and two graph-filter modes. In Standard mode, users can select multiple bands; only profiles in those bands and Bonds whose two endpoints are both visible are shown. In Custom mode, users choose one primary band plus explicitly allowed neighboring bands; the graph includes all primary-band profiles and only directly bonded profiles in the allowed bands (exactly one hop, no recursive expansion). Antonym Filter remains independently combinable. Band assignment is manual; AI assignment is deferred. The production migration is not yet confirmed applied. Import/review and full end-to-end acceptance remain outstanding.

## 2. Approved product and architecture constraints
- Frontend: React/TypeScript/Vite; backend: NestJS/TypeScript; Prisma 7; PostgreSQL.
- Production frontend: Cloudflare Workers Static Assets (one Worker); do not redirect this project to Cloudflare Pages.
- Production API: Render; database: Neon.
- Initial AI provider: Gemini, using backend-only credentials. No Ollama. Any backup provider remains deferred.
- No paid AI provider, paid fallback, hosting upgrade, or credit purchase without explicit approval.
- Supported lexical types: `WORD`, `PHRASE`, `IDIOM`; grammar structures are not supported.
- WordProfile pronunciation stores AmE IPA only. SenseNode requires POS and Vietnamese meaning; English definition is optional.
- CEFR band is an optional WordProfile attribute with values `A1`, `A2`, `B1`, `B2`, `C1`, `C2`; users assign it manually. AI assignment is deferred.
- Domain records must enforce user ownership in backend services and database constraints, not only in the UI.
- Preserve approved WordformBond, MeaningBond, Cluster, similarity calibration, conservative deduplication, ChangeHistory, and AI lifecycle semantics in the numbered guides. Directional Attributes support `INTENSITY`, `FORMALITY`, and `SPECIFICITY`; `CONNOTATION` and `CONTEXTUAL_SCOPE` are not approved. The matching database constraint migration `20261212000000_restrict_directional_dimensions` is merged in PR #60; production application remains unconfirmed.
- AI proposes changes; backend validation enforces invariants; valid proposals auto-activate; invalid proposals are rejected.
- AIJobs and AIProposals are separate concepts. Quota exhaustion or temporary provider unavailability must leave work pending for later retry.

## 3. Phase roadmap

### Phase 2.0 — Documentation closeout
**COMPLETED** (PR #35).

### Phase 2.1 — Core Domain APIs
**COMPLETED** (PRs #37–38).

### Phase 2.2 — WordformBond and MeaningBond APIs
**COMPLETED** (PR #38).

### Phase 2.3 — Cluster and ClusterMembership APIs
**COMPLETED** (PR #39).

### Phase 2.4 — AI foundation and workflow
**COMPLETED** (PRs #41–#54).
- **2.4.1 Global CalibrationExamples — COMPLETED** (PR #41).
- **2.4.2 AIJobs Queue — COMPLETED** (PRs #42–43; final merge to main).
- **2.4.3 Gemini analysis and proposal lifecycle — COMPLETED**: Gemini provider (PR #50), analysis contracts (PR #51), source-sense mapping (PR #52), AIProposal persistence/lifecycle (PR #53), and AIJobs worker integration (PR #54).
  - Worker handles `ANALYZE_IMPORT`, user-scoped graph context, shared calibration examples, lease-fenced graph activation, proposal reuse, and retry/backoff.
  - Keep production Gemini disabled until free-tier-only eligibility and billing safety are independently confirmed.

### Phase 2.5 — Persistent Graph Workspace and end-to-end integration
**IN PROGRESS.**
- **2.5.1 Vocabulary workspace — COMPLETED** (PR #56): persistent WordProfile and SenseNode CRUD, SenseExample creation/display, and authenticated ADMIN/USER workspace access.
- **2.5.2 Graph visualization and relationships — COMPLETED** (PR #57): interactive graph from persisted SenseNodes, Similarity/Antonym filtering, MeaningBond and WordformBond controls, Cluster creation, and membership management.
- **CEFR band assignment and filtering — COMPLETED (PR #58 merged):** optional nullable `WordProfile.cefrBand` with `A1`, `A2`, `B1`, `B2`, `C1`, or `C2`; user can assign, edit, or clear the band manually. AI assignment is deferred.
  - **Standard mode:** multi-select bands; display only profiles in the selected-band union. Display MeaningBonds and WordformBonds only when both endpoint profiles/senses are in the visible set; WordformBonds also require the existing display toggle. The active Similarity/Antonym mode continues to control MeaningBond visibility.
  - **Custom mode:** select one primary band and an allowed set of neighboring bands. Display every profile in the primary band, then add only directly bonded profiles whose bands are in the allowed set. Expansion is exactly one hop and is not recursive. WordformBond expansion respects its display toggle; MeaningBond expansion respects the active Similarity/Antonym mode.
  - Antonym Filter remains independently combinable with CEFR filtering. Relationship-management selectors use the full node set, so graph filters do not prevent creating relationships. Empty results show an explanatory state.
  - Migration `20261211030000_word_profile_cefr_band` adds the enum and nullable column; it is additive and has **not** been confirmed applied in production. Apply/verify only with explicit production-migration authorization.
- **2.5.3 Import/review workflow — NOT STARTED:** connect import UI to AIJobs and AIProposals without enabling paid AI usage.
- **2.5.4 End-to-end acceptance — NOT STARTED:** multi-user ownership isolation, role permissions, auth/session/password acceptance, usability, and production closeout.

Production account setup is no longer the current blocker. Continue product implementation without repeating already completed bootstrap work.

## 4. Next implementation order
1. Review and, with explicit authorization, apply/verify the additive CEFR migration on production Neon; CI checks use ephemeral PostgreSQL only.
2. Implement Phase 2.5.3 import and AIProposal review UI; keep Gemini disabled unless free-tier-only safety is independently confirmed.
3. Implement Phase 2.5.4 end-to-end tests for USER/ADMIN permissions and strict per-user data isolation.
4. Complete production acceptance checks for session lifecycle, password operations, and account-management protections.

Automated API/database ownership invariants remain required. With the vocabulary and graph workspace now merged, validate cross-account isolation through separate USER accounts.

## 5. Operating rules
- Each implementation/documentation unit uses its own branch and PR.
- Inspect every CI check; fix failures and rerun until checks finish.
- Never report checks as passed while queued, pending, or in progress.
- Wait for the owner to merge unless explicit merge authorization is given.
- After merge, verify PR state and `main` HEAD.
- Do not claim tests/builds ran unless they actually ran.
- Do not alter approved product semantics, production data, or paid-service settings without explicit approval.

- **1.3.4 — 12 Dec 2026:** Recorded PR #60 merge, synchronized the main baseline, and updated the Directional Attribute migration status to merged but not confirmed applied on Neon.
- **1.3.3 — 12 Dec 2026:** Corrected Directional Attribute scope to `INTENSITY`, `FORMALITY`, and `SPECIFICITY`; clarified migration-by-migration Neon status; synchronized the baseline after PR #59; and recorded outstanding implementation and acceptance work.
- **1.3.2 — 11 Dec 2026:** Recorded PR #58 merge; synchronized the roadmap and product status with CEFR assignment/filtering, noted that production migration application remains unverified, and corrected the next implementation sequence.
- **1.3.1 — 11 Dec 2026:** Recorded PR #57 merge and Phase 2.5.2 graph workspace completion; documented approved CEFR band assignment and Standard/Custom graph-filter behavior.

## 6. Changed history
- **1.2.7 — 11 Dec 2026:** Recorded successful production ADMIN/USER bootstrap and login verification; updated Cloudflare/Render/Neon deployment state; corrected Phase 2.4.1/2.4.2 completion and remaining Phase 2.4.3/2.5 roadmap.
