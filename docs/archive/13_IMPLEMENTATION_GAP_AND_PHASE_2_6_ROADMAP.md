> Archived reference only. Current Phase 2 goals are in [the Phase 2 roadmap](../roadmap/02_phase-2_core-engines.md).

# 13 — Implementation Gap Audit & Phase 2.6 Roadmap

**Status:** Phases 2.6.0–2.6.6 completed and merged; 2.6.7 and 2.6.8 implemented in PR #99, exact-head CI passed (run #1109); merge approval pending  
**Audit baseline:** PR #98 merge commit `f2b61ef0ecd5a6a8a875c8c8eb5e3eb919460122`; implementation branch `feat/phase-2-6-7-change-history`  
**Updated:** 13 December 2026  
**Scope:** Compare approved Guides with the current repository implementation and define the next implementation sequence.

> This is a source-inspection audit and planning document, not a claim that every workflow has been runtime-tested. Automated CI evidence, owner-confirmed production behavior, and source-level observations are kept distinct. Where the previous inspection did not establish a complete implementation, the status is deliberately conservative.

## 1. Status definitions

| Status | Meaning |
|---|---|
| IMPLEMENTED & CI-TESTED | Relevant code and automated tests are present; this does not imply production acceptance. |
| IMPLEMENTED — PARTIALLY TESTED | A working implementation is present, but coverage or end-to-end behavior is incomplete. |
| PARTIALLY IMPLEMENTED | Some required layers exist, but the approved user workflow or engine behavior is incomplete. |
| NOT IMPLEMENTED | No corresponding complete implementation was identified in the inspected source. |
| OPEN / NEEDS DECISION | The Guide deliberately leaves the behavior unresolved; implementation must not invent a rule. |

## 2. Current baseline — completed foundations

The following are already merged and must not be scheduled for reimplementation:

| Area | Current status | Evidence / boundary |
|---|---|---|
| Authentication, account roles, session lifecycle APIs | IMPLEMENTED & CI-TESTED | PRs #47–#48 and #63; production confirmation exists for bootstrap, login, account creation, and USER role restriction only. |
| User ownership and role authorization | IMPLEMENTED & CI-TESTED | PR #63 adds account-isolation and authorization E2E verification across domain, graph, Cluster, AIJobs, and AIProposal routes. Production UI isolation remains a separate acceptance check. |
| WordProfile, SenseNode, SenseExample persistence UI | IMPLEMENTED — PARTIALLY TESTED | PR #56. |
| Graph visualization and manual MeaningBond / WordformBond / Cluster management | IMPLEMENTED — PARTIALLY TESTED | PR #57. Do not interpret graph visualization as proof that every approved relationship subtype has authoring controls. |
| Manual CEFR assignment and Standard / Custom filters | IMPLEMENTED — PARTIALLY TESTED | PR #58; Custom expansion is exactly one hop. Production migration application is unconfirmed. |
| Shared 60-example calibration data | IMPLEMENTED & CI-TESTED | PR #41 and related calibration API/tests. |
| AIJobs queue, lease fencing, retries, and worker lifecycle | IMPLEMENTED & CI-TESTED | PRs #42–#43 and #54–#55; provider execution remains gated. |
| Analysis contracts, Gemini adapter, AIProposal lifecycle | IMPLEMENTED & CI-TESTED | PRs #50–#55. Gemini remains disabled; no paid provider or fallback is authorized. |
| Directional Attribute data constraints and graph authoring | IMPLEMENTED & CI-TESTED | PR #60 restricts dimensions to INTENSITY, FORMALITY, and SPECIFICITY; PR #67 adds create/edit/clear/reverse UI, endpoint inversion, ownership enforcement, and regression tests. |
| Import/review and batch proposal UX | IMPLEMENTED — PARTIALLY TESTED | PR #62 provides the initial workflow; PR #76 (delivered to main through PR #75) adds multi-item/multi-sense batch editing, local validation, idempotent submission behavior, AIJob visibility, and structured proposal review. Remaining gaps, if any, require a fresh source audit rather than relying on the pre-PR #76 description. |
| Same Word Connection navigation | IMPLEMENTED & CI-TESTED | PR #67 derives sibling navigation from the shared WordProfile; no semantic Bond or new relationship table is introduced. |
| Account-isolation automated E2E | IMPLEMENTED & CI-TESTED | PR #63, exact head `c3b8f40cf1de344a28260b40fb526fc991f86cd9`; CI passed for push and pull_request. Production acceptance is not implied. |
| Wordform Engine verification | IMPLEMENTED & CI-TESTED | PR #68 adds deterministic Level 4→3→2→1→0 verification, evidence/uncertainty handling, substring-resemblance rejection, and activation-time re-verification. It does not independently authenticate external sources or establish unresolved etymological policy. |

## 3. Remaining implementation gaps

These findings summarize the inspected Guide and source surfaces. They are starting points for the next phase, not substitutes for inspecting the exact affected code and tests before each implementation PR.

### 3.1 Relationship authoring and graph representation

| Requirement | Status | Gap |
|---|---|---|
| Same Word Connection | IMPLEMENTED & CI-TESTED | PR #67 adds navigation between sibling senses within the same WordProfile. It remains derived navigation, not a persisted semantic Bond. |
| Directional Attributes | IMPLEMENTED & CI-TESTED | PR #67 adds create/edit/clear/reverse controls and endpoint inversion; backend validates ownership and endpoint updates. |
| Antonym subtype | IMPLEMENTED & CI-TESTED (PR #72 merged) | PR #72 adds validation for all three approved subtypes across analysis parsing, API writes, and proposal activation, plus readable proposal/graph review metadata. The subtype remains secondary metadata, not a user-editable selector. A separate human-reviewed linguistic benchmark has not been run. |

### 3.2 Linguistic engines

| Engine | Status | Gap |
|---|---|---|
| Wordform Engine | IMPLEMENTED — PARTIALLY TESTED | PR #68 adds a deterministic verifier and regression suite for precedence, evidence, uncertainty, eligible lexical types, and activation-time validation. It validates consistency of supplied assessments, not external source authenticity or unresolved etymological policy. |
| Similarity / Meaning Engine | IMPLEMENTED — benchmark pending | PR #70 adds a deterministic offline evaluator and regression coverage. The complete 60-example benchmark has not yet been run; no provider is required by the evaluator. |
| Antonym Engine | IMPLEMENTED — CI-TESTED (PR #72 merged) | PR #72 validates GRADABLE / COMPLEMENTARY / CONVERSE through contract parsing, API validation, and proposal activation, and adds readable proposal/graph review metadata. This is automated contract coverage, not an independent linguistic-quality benchmark. |
| AI Cluster Engine | IMPLEMENTED & CI-TESTED (PR #73) | AI candidate contracts, user-owned graph context, validation and atomic activation for CREATE / REPARENT / MOVE / MERGE / SPLIT; provider execution remains disabled and is not part of CI. |

### 3.3 Import, proposal review, history, and integration

| Area | Status | Gap |
|---|---|---|
| Batch import | PARTIALLY IMPLEMENTED | API accepts 1–100 items and 1–50 senses per item (plus per-sense example limits); current UI submits one item with one sense. Expand the editor while preserving item keys, lexical-type/POS validation, and per-item error visibility. The current WORD whitespace check and example-line splitting also contain escaping defects that must be fixed and regression-tested. |
| AIProposal review UX | PARTIALLY IMPLEMENTED | The UI shows proposal status, validation errors, a limited relationship summary, and raw JSON. It does not yet summarize created versus canonical/reused senses, affected relationships/Clusters, activation outcome, and rationale in a coherent readable review. Do not add a manual approval gate: valid proposals auto-activate under existing backend rules. |
| ChangeHistory UI | IMPLEMENTED IN PR #99 — CI PASSED — MERGE PENDING | Authenticated cursor-paginated API and History workspace added; manual domain mutations write owner-scoped history snapshots transactionally; AIProposal linkage is preserved. |
| Graph synchronization | IMPLEMENTED IN PR #99 — CI PENDING | Graph refreshes on tab focus/visibility; API mutations and their history rows commit atomically; HTTP E2E checks the owner-scoped audit trail. |

## 4. Open design questions — do not silently decide

The following remain governed by `docs/03_WORDFORM_ENGINE.md` and `docs/08_OPEN_QUESTIONS.md`:

- Compound words and words with multiple roots.
- Root variants and how they should be compared.
- Difficult Level 2 affix comparisons.
- Authoritative sources for irregular inflection and etymology.
- Conflicting etymological sources.

Phase implementation may build evidence capture and uncertainty handling, but must not invent final linguistic rules for these cases. Any material change to approved semantics, data invariants, privacy, cost, or long-term architecture requires user approval first.

## 5. Phase 2.6 delivery plan

The sequence below is a proposed engineering decomposition of the already approved Guides. It does not authorize changes to unresolved product semantics.

| Phase | Scope | Main acceptance criteria | Dependencies |
|---|---|---|---|
| **2.6.0 — Documentation baseline** | Synchronize project status, record implementation gaps, and publish this roadmap. | Docs accurately record PR #63 and Phase 2.5 completion; gaps have explicit status; no source code or production data changed. | PR #63 merged. |
| **2.6.1 — Relationship authoring completeness (COMPLETED, PR #67)** | Same Word Connection sibling navigation and Directional Attribute graph controls. | Same Word Connection remains derived from senses sharing one WordProfile; no semantic Bond/table. Directional Attributes support create/edit/clear/reverse with correct inversion, ownership enforcement, and regression coverage. No schema/migration change. | Existing SenseNode/WordProfile and MeaningBond APIs. |
| **2.6.2 — Wordform Engine verification (COMPLETED, PR #68)** | Deterministic verifier, evidence/uncertainty handling, and activation-time re-verification. | Enforces Level 4→3→2→1→0 precedence; only supported levels 1–4 with evidence persist; uncertain higher-level evidence blocks lower-level fallback; substring resemblance cannot support a Bond; only eligible single-word WORD pairs qualify; AIProposal activation re-verifies against owned WordProfiles. The verifier does not authenticate external sources or resolve open etymological policy. No schema/migration change. | Existing WordformBond API and analysis contracts. |
| **2.6.3 — Similarity calibration evaluation (COMPLETED, PR #70)** | Offline evaluator, descriptive metrics, repeat-run consistency, separate Confidence reporting, and canonical-dedup preservation regression coverage. | Deterministic CLI and tests are merged; no provider calls, thresholds, fixed weights, automatic tuning, schema/migration changes, or production DB changes. Actual benchmark on all 60 examples remains pending. | Existing analysis contracts and shared CalibrationExample endpoint/data. |
| **2.6.4 — Antonym quality and review (COMPLETED, PR #72)** | Enforce the three internal subtype values across analysis parsing, activation, and API writes; provide readable Antonym proposal and graph-record review. | Missing/unknown subtype is rejected before graph writes; each approved subtype is covered by API and activation tests; Strength remains 0; UI relationship label stays Antonym and Antonym Filter behavior is unchanged; internal subtype is secondary metadata, not a user-editable selector; pair uniqueness and ownership remain enforced. | Relationship authoring foundation from 2.6.1 and existing AIProposal flow. |
| **2.6.5 — AI Cluster Engine (COMPLETED, PR #73)** | Add Cluster candidate contracts to batch analysis, validate proposals against the authenticated user's current Cluster graph, and atomically activate CREATE / REPARENT / MOVE / MERGE / SPLIT operations. | CREATE and SPLIT require at least four distinct owned SenseNodes; hierarchy remains acyclic and same-user; MERGE retains the explicit target ID and reparents source children; MOVE is source-removal plus target-addition; canonical SenseNodes and all Bonds remain unchanged; Cluster and membership mutations are recorded in ChangeHistory; invalid plans are rejected without partial writes. CI passed on the exact final PR head. No provider calls or schema/migration changes. | Existing AIProposal lifecycle, Cluster CRUD/integrity rules, and ChangeHistory. |
| **2.6.6 — Batch Import and Proposal Review UX (COMPLETED — PR #76 delivered through PR #75)** | Expand import UI to supported batch/sense capacity and replace raw proposal inspection with understandable review. | Multi-item/multi-sense editor, local validation, idempotent submission, AIJob lifecycle visibility, structured proposal review, and legacy payload safety are merged. No manual-approval gate or provider activation. | Existing import/job/proposal APIs; 2.6.3/2.6.5 proposal content where applicable. |
| **2.6.7 — ChangeHistory and graph synchronization (IMPLEMENTED IN PR #99; CI PENDING)** | Add user-facing history and ensure mutations remain visible and traceable. | Authenticated cursor-paginated API; USER owner isolation; ADMIN cross-account visibility/filter; transactional snapshots for manual create/update/delete across all supported domain entities; AIProposal linkage; deletion snapshots; History workspace; Graph focus/visibility refresh. No schema/migration change. | Existing ChangeHistory persistence and workspace APIs. |
| **2.6.8 — Regression and integration closeout (IMPLEMENTED IN PR #99; CI PENDING)** | Cross-engine regression, end-to-end acceptance, docs and production-readiness closeout. | CI retains all existing Wordform/Similarity/Antonym/Cluster/proposal atomicity tests, database constraint/API scripts, and auth/session/account-isolation E2E; the HTTP E2E now additionally verifies ChangeHistory owner isolation, ADMIN visibility, deletion snapshots, and pagination. Production migration/deployment remains separately authorized; no paid service use. | Relevant Phase 2.6 engines and 2.6.7 history API. |



## 6. Non-negotiable constraints for Phase 2.6

- Preserve the current Modular Monolith and approved stack: Cloudflare Workers Static Assets, Render, Neon, NestJS, Prisma, React/Vite.
- Do not add a Workspace table or weaken per-user ownership.
- Do not create Wordform Clusters or Topic Bonds.
- Do not infer Similarity transitively or confuse topic grouping with Similarity.
- Preserve Similarity Strength (0–100) separately from AI confidence; Antonym Strength remains 0.
- Preserve the seven criteria as holistic analytical dimensions; do not introduce fixed weights or formulas.
- Preserve Cluster creation threshold (four suitable Sense Nodes) and existing Clusters below that threshold.
- Preserve canonical SenseNode IDs and existing Bonds/Cluster memberships during deduplication or restructuring.
- Keep Gemini disabled unless free-tier-only eligibility and billing safety are independently confirmed. Never activate paid fallback or paid infrastructure.
- Never apply production Neon migrations, reset production data, or change production settings without explicit authorization.
- Each implementation unit gets its own branch and PR. Review all CI checks on the exact PR head SHA; do not merge without the user's explicit authorization.

## 7. Production verification remains separate

PR #63 provides automated CI evidence for account isolation and role authorization. It does not prove that all production UI workflows have been manually accepted.

Still requiring owner-confirmed production checks:
- Two real USER accounts cannot view or mutate each other's records through the deployed app.
- Password change/reset and session revocation behavior.
- Refresh rotation, reuse detection, logout, and last-ADMIN protection.
- Production application status of migrations after the initial six reported migrations, including the CEFR and Directional Attribute migrations.

Readiness `ok` confirms database connectivity, not that every repository migration has been applied.

## 8. Phase 2.6 completion checklist

- [x] Record PR #63 merge and CI status.
- [x] Correct stale Phase 2.5.3 / 2.5.4 status in project documentation.
- [x] Separate automated CI evidence from production acceptance.
- [x] Record source-inspection gaps and unresolved linguistic decisions.
- [x] Publish Phase 2.6 sequence, dependencies, and acceptance criteria.
- [x] Keep Phase 2.6.0 documentation-only; no code, migration, or production changes.
- [x] Merge Phase 2.6.1 relationship-authoring implementation (PR #67).
- [x] Merge Phase 2.6.2 Wordform verifier implementation (PR #68).


## 7. Detailed implementation contract — Phases 2.6.1 and 2.6.2

### 7.1 Phase 2.6.1 — Relationship authoring completeness

**Same Word Connection**
- Derive the connection from two or more Sense Nodes belonging to the same WordProfile; do not persist a MeaningBond, WordformBond, Cluster, or new relationship table for it.
- It has no Strength, Confidence, Similarity score, or Antonym subtype.
- The graph/workspace must make the shared WordProfile relationship discoverable. Selecting a sense opens or focuses its parent WordProfile and highlights that exact sense; choosing a sibling sense navigates to the sibling.
- It must not create a semantic edge or participate in Similarity, Antonym, CEFR one-hop expansion, or Bond counts.

**Directional Attributes**
- Reuse the existing MeaningBond `directionalAttributes` JSON field and authenticated POST/PATCH API. Do not add dimensions or relation values.
- Allowed dimensions are exactly `INTENSITY`, `FORMALITY`, and `SPECIFICITY`.
- Allowed relations are exactly `A_LESS_THAN_B`, `A_GREATER_THAN_B`, and `A_EQUAL_TO_B`.
- Each dimension may occur at most once per MeaningBond. Unknown keys, dimensions, or relations must be rejected by the API.
- The UI must display the meaning of the relation relative to endpoint A and endpoint B, support create/edit/clear, and preserve the stored endpoint order.
- If a user explicitly reverses endpoints in a presentation or edit flow, invert LESS/GREATER and retain EQUAL; do not silently reverse only the labels.
- Preserve user ownership, same-user endpoint checks, one active MeaningBond per unordered sense pair, Antonym Strength 0, and all existing MeaningBond lifecycle rules.
- Add UI/component and API regression tests, including round-trip persistence, dimension uniqueness, invalid enum rejection, inversion, and cross-user denial.

**Out of scope:** new relationship types, new database tables, new Directional Attribute dimensions, AI-generated attributes, automatic inference, production migration execution, and any change to the approved domain model.

### 7.2 Phase 2.6.2 — Wordform Engine verification

- Add a dedicated pure verification module so the level precedence and persistence decision can be tested independently of Gemini or network services.
- Apply the approved precedence order: Level 4, then 3, then 2, then 1, then 0. The first level whose full approved conditions and evidence are satisfied wins; a lower-precedence result must not override a valid higher-precedence result.
- Level 0 means no WordformBond. Levels 1–4 are the only persistable values.
- Only single-word `WORD` profiles are eligible. `PHRASE`, `IDIOM`, multiword expressions, and self-pairs are rejected.
- A non-empty evidence string is necessary but not sufficient: evidence must explain the morphological/etymological basis. Mere substring or spelling resemblance must never count as proof.
- If evidence is absent, incomplete, or conflicting, return an uncertain/non-persistable outcome rather than guessing or manufacturing a source.
- Add table-driven fixtures for regular and irregular inflection, one-affix derivation, multiple-affix/root relationships, unrelated lookalikes, substring-only cases, and Level 0. Cases involving compounds/multiple roots, root variants, difficult Level 2 comparisons, and conflicting sources remain explicitly unresolved; tests should assert uncertainty where no approved rule exists.
- Validate AI proposal candidates against the same verification contract before activation. The verification module and tests must not call Gemini or any paid provider.
- Preserve the existing API invariant that stored WordformBond levels are integers 1–4 and evidence is required; do not store confidence as the level or introduce Wordform Clusters.

**Implementation boundary:** This phase verifies the approved engine contract; it does not establish new etymological policy or claim that free-form text alone proves a source authoritative.



### 7.3 Phase 2.6.3 — Similarity calibration evaluation (COMPLETED, PR #70)

- Add a pure, deterministic evaluation module and an offline CLI. The CLI consumes the complete shared calibration reference export and one or more separately produced prediction runs; it must not call Gemini or any external provider.
- Report reference coverage and data-quality issues (missing, unknown, duplicate, and invalid prediction IDs/values) rather than silently dropping them.
- Report descriptive error metrics against the human reference scores: mean absolute error, median absolute error, mean signed error, and exact-match rate.
- For two or more runs, report repeatability only over reference examples with valid predictions in every run: mean/maximum absolute difference and exact agreement rate.
- Keep Confidence in a separate report section. It must never weight, correct, replace, or otherwise modify Similarity Strength.
- Do not introduce pass/fail thresholds, score bands, fixed criterion weights, mechanical formulas, automatic tuning, or a new numerical threshold for deduplication. The seven approved M1 criteria remain holistic.
- Preserve conservative deduplication behavior: when a proposal selects an existing canonical SenseNode, reuse that exact ID; do not delete or rewrite the canonical node, its existing MeaningBonds, or Cluster memberships. Add regression coverage for this preservation. Do not introduce a confidence cutoff without explicit approval.
- Do not change Similarity/Antonym domain semantics, Strength range, Confidence storage, schema, or production database. No migration is expected.
- Document that the 60 examples are the current shared calibration evidence, not universal linguistic ground truth; future examples may be added.

### 7.4 Delivery sequence and status
1. Phases 2.6.1 and 2.6.2 are merged in PRs #67 and #68; their implementation boundaries and limitations are recorded above.
2. Phase 2.6.3 — Similarity calibration evaluation — is completed in PR #70. The offline evaluator is implemented and CI-tested; a real benchmark against the full 60-example reference set has not yet been run.
3. Phase 2.6.4 — Antonym quality and review — is completed in merged PR #72. The three subtype validations and readable review metadata are CI-tested; an independent linguistic benchmark remains separate.
4. Keep the Evaluator provider-free. Creating prediction runs is a separate activity and must respect the approved no-paid-provider boundary.
5. Run frontend, backend, database, and relevant E2E CI checks on the exact PR head; inspect failures rather than patching blindly. Do not merge automatically. Production data, Neon migrations, provider settings, and deployments remain outside these code PRs unless separately authorized.

### 7.5 Phase 2.6.4 — Antonym quality and review (COMPLETED, PR #72)

- Keep Antonym as a distinct MeaningBond type; never encode it as negative Similarity.
- The only internal subtype values are `GRADABLE`, `COMPLEMENTARY`, and `CONVERSE`. Require exactly one valid subtype for every Antonym candidate before activation; reject missing/unknown values before creating any graph records.
- The AI selects the subtype from the exact SenseNode pair. If no subtype is supportable, it must not guess or propose an Antonym relationship. Do not add a manual subtype selector.
- Keep Antonym Strength exactly `0`; Similarity Strength remains an integer from 0 to 100; Confidence remains separate.
- Keep the user-facing relationship label **Antonym** and filter control **Antonym Filter**. Internal subtype may be displayed only as secondary review/record metadata.
- Preserve one active MeaningBond per unordered SenseNode pair, same-user ownership, self-link rejection, and all existing authorization boundaries.
- Add tests for each subtype through contract parsing, API validation, and proposal activation; test missing/unknown subtype rejection and invalid type/Strength transitions.
- No schema/migration or production database change is expected. No Gemini/provider call or paid service is permitted by this phase.

### 7.6 Phase 2.6.5 — AI Cluster Engine

- Extend the batch-analysis context with the authenticated user's current Clusters, parent relationships, and exact memberships. Never accept owner identity from model output.
- Add optional structured Cluster operations to the analysis response so older stored proposal payloads remain parseable. Support only CREATE, REPARENT, MOVE, MERGE, and SPLIT; reject unknown operation kinds, malformed references, duplicate IDs, and missing rationale.
- Resolve incoming Sense references only after their SenseNodes have been activated; existing references must be present in the supplied user-owned graph context.
- Validate the complete proposed operation sequence against a virtual copy of the Cluster graph before writes. Validate again against current database state inside the activation transaction.
- CREATE and SPLIT create a new Cluster and require at least four distinct SenseNodes. The threshold applies only to newly created Clusters; existing Clusters may fall below four.
- REPARENT must preserve same-owner hierarchy and reject self-parenting/cycles.
- MOVE explicitly removes memberships from the source and adds them to the target; duplicate target memberships are not recreated.
- MERGE requires an explicit target that retains its identity and metadata; source memberships transfer to it, duplicate memberships collapse, source direct children are reparented to the target, and source Clusters are deleted only after validation.
- SPLIT retains the source Cluster, moves the selected memberships into a new Cluster, and requires an explicit new parent (nullable).
- Preserve WordProfiles, SenseNodes, canonical IDs, MeaningBonds, and WordformBonds. Record Cluster and membership mutations in ChangeHistory with the AIProposal ID.
- Apply the entire proposal atomically under the active AIJob lease. If any operation fails validation, reject the proposal and commit no graph mutations.
- Do not add schema/migrations, provider execution, Gemini activation, paid fallback, or new user-editable AI policy. CI uses synthetic fixtures only.


### 7.7 Phase 2.6.6 — Batch Import and Proposal Review UX (COMPLETED — PR #76 delivered through PR #75)

**Historical inspected baseline:** `main` at PR #74 merge commit `972f5330b34b39252cf1de883e09e872a0edb4b7`. The gaps below are historical findings that were addressed by the PR #76 delivery; they are not current defects unless a new source audit re-identifies them.

#### Existing API contract and boundaries
- `ANALYZE_IMPORT` accepts an `incomingItems` array of 1–100 lexical items. Each item has a unique `itemKey`, a supported lexical type (`WORD`, `PHRASE`, or `IDIOM`), and 1–50 senses; each sense supports POS, required Vietnamese meaning, optional definition/context/register/connotation/intensity, and up to 30 examples.
- The worker constructs the authenticated user's existing graph context and shared CalibrationExamples on the backend. Ownership is never accepted from the client or model.
- The existing AIProposal payload stores the analysis input and result. Proposal processing validates the complete batch and atomically activates valid graph changes; invalid proposals are rejected. AIProposal is not a manual approval queue.
- AIJobs expose queue/list/detail APIs with `PENDING`, `PROCESSING`, `COMPLETED`, and `FAILED` lifecycle states, attempt count, last error, and timestamps. Retry/backoff is worker-managed; no user-triggered retry endpoint exists. The UI must not imply that a manual retry action exists.
- Worker execution remains gated by Gemini enabled configuration, `GEMINI_FREE_TIER_ONLY=true`, and a configured API key. Keep all provider gates unchanged and do not trigger provider execution as part of UI tests.

#### Historical frontend gaps identified before PR #76 (resolved by the merged implementation)
- `src/ImportWorkspace.tsx` submits exactly one item and one sense despite the API's larger batch capacity.
- The WORD whitespace validation uses an incorrectly escaped regular expression, so ordinary whitespace is not reliably rejected.
- Example sentences are split using an incorrectly escaped newline delimiter, so normal line-separated examples are not reliably separated.
- The job list omits useful completion/availability timestamps and presents retry state without explaining automatic retry/backoff or terminal failure.
- Proposal review primarily shows a limited MeaningBond summary and raw JSON. It does not provide a readable summary of source items/senses, CREATE versus DUPLICATE_EXISTING resolution, created/reused canonical records, MeaningBond/WordformBond/Cluster operations, rationale, and final ACTIVATED/REJECTED outcome.

#### Delivered Phase 2.6.6 scope (PR #76)
1. Add a multi-item editor that can add/remove lexical items and add/remove senses per item, with stable unique item keys and controlled POS/lexical-type fields. Keep WORD single-token validation correct; PHRASE and IDIOM may contain spaces.
2. Validate locally before enqueueing, but preserve backend validation as the final authority. Show which item/sense/example is invalid and do not silently drop valid neighboring rows from the user's draft.
3. Submit the complete batch as one idempotent `ANALYZE_IMPORT` job. Avoid duplicate submission while the request is in flight; preserve the generated idempotency key for that submission attempt.
4. Improve job visibility for status, attempts, last error, created/completed/next-available timing where returned by the API. Explain that retry/backoff is automatic; do not add a manual retry action or endpoint in this increment.
5. Replace the raw-first proposal display with a structured review summary sourced from the stored proposal payload: input items/senses, analysis summary, sense resolution (new versus canonical duplicate), proposed relationships and Cluster operations, confidence/rationale where available, validation errors, and terminal status. Keep raw JSON as an optional diagnostic disclosure.
6. Make it explicit that `ACTIVATED` means records have already been committed, while `REJECTED` means graph activation was not applied. Do not describe `PENDING`/queued AIJobs as proposals awaiting user approval.
7. Add frontend tests for multi-item/multi-sense payload construction, WORD/PHRASE/IDIOM validation, whitespace and newline parsing, partial local validation, idempotent submission UX, job status rendering, proposal parsing/rendering for all available operation types, malformed/legacy payload safety, and user-facing errors.
8. Preserve owner-scoped APIs, existing backend lifecycle, atomic activation, canonical SenseNode IDs, existing Bonds and Cluster memberships, and all approved linguistic constraints.

#### Explicit exclusions
- No schema or Prisma migration; no production database or data mutation.
- No changes to automatic AIProposal validation/activation semantics and no manual approval gate.
- No user-triggered retry API unless separately approved.
- No Gemini invocation, paid provider, fallback, credits, hosting upgrade, or provider-setting change.
- No new linguistic rules, fixed weights, confidence thresholds, or dedup cutoffs.
- No change to the approved stack, authentication, ownership, or deployment architecture.


### 7.8 Phase 2.6.7 — ChangeHistory and graph synchronization (COMPLETED — PR #99 merged; main-push CI passed)
- Add an authenticated `GET /api/change-history` endpoint with a maximum page size of 100, stable newest-first ordering, and cursor pagination.
- USER reads are always scoped to the authenticated owner. ADMIN may inspect all account history or filter to one owner; the response includes the username for ADMIN review.
- Record manual create/update/delete operations for WordProfile, SenseNode, SenseExample, MeaningBond, WordformBond, Cluster, and ClusterMembership in the same transaction as the underlying mutation. A failed audit write therefore rolls back the corresponding domain mutation.
- Preserve before snapshots for deletions; do not add entity foreign keys that would cascade-delete audit rows. Existing User deletion and AIProposal SetNull behavior remain unchanged.
- Preserve AIProposal-linked ChangeHistory from the existing AI activation transaction; do not duplicate or rewrite that history.
- Add the History workspace with action/entity/time, rationale, owner label for ADMIN, proposal reference, and expandable before/after snapshots.
- Refresh GraphWorkspace when the browser tab regains focus or becomes visible. Existing local mutation refreshes remain in place.
- No schema, migration, provider, or production-data changes.

### 7.9 Phase 2.6.8 — Regression and integration closeout (COMPLETED — PR #99 merged; main-push CI passed)
- Keep the full existing CI matrix: frontend/backend tests and builds, Prisma schema/migration checks, database constraints, persistent Domain/Bond/Cluster APIs, calibration/AIJobs APIs, engine unit tests, AIProposal atomicity and canonical-ID preservation, account isolation, ADMIN authorization, password/session revocation, and logout.
- Extend the PostgreSQL-backed HTTP E2E to verify ChangeHistory owner isolation, ADMIN visibility across two USER accounts, mutation event coverage, retained deletion snapshots, and cursor pagination.
- Keep Gemini disabled; do not invoke providers, add paid infrastructure, change production data, or apply production migrations as part of this phase.
- Completion requires green CI on the latest exact PR head, a source/docs consistency review, and separate owner-confirmed production acceptance where applicable.
