# 08 — Open Questions

This file records unresolved design or implementation details. Do not silently invent final answers.

## Wordform Engine

1. How should compound words and words with multiple roots be handled?
2. How should root variants be represented and compared?
3. What exact evidence standard should be used for difficult Level 2 affix comparisons?
4. What sources are acceptable for verifying irregular inflection and etymology?
5. How should the system handle conflicting etymological sources?

## Remaining implementation work

The approved database integrity rules below have been implemented and verified in the merged database foundation work (PRs #15 and #16). They are not open design questions:

- Unordered-pair uniqueness for WordformBonds and MeaningBonds.
- Same-user ownership for Bonds and ClusterMemberships.
- Immutable ownership and same-user ChangeHistory-to-AIProposal references.
- Cluster hierarchy cycle prevention and recursive deletion behavior.
- ChangeHistory retention behavior covered by database integration tests.

Implementation status snapshot, synchronized with `main` at PR #97 merge commit `41718d8f534fd2d00621f010c56768d787edc3e9`:

1. Authentication, account management, role authorization, and user-scoped domain APIs are implemented. PR #63 adds automated E2E coverage for account isolation and role restrictions; this does not establish production UI acceptance.
2. Shared CalibrationExamples (60 approved examples), AIJobs queue, Gemini adapter/contracts, AIProposal lifecycle, and worker integration are implemented. Production Gemini remains disabled until free-tier-only and billing safety are independently confirmed.
3. Persistent vocabulary workspace, graph/Bond/Cluster management, and manual CEFR assignment/filtering are implemented (PRs #56–#58).
4. Import & AI Review integration and batch proposal review UX are merged (PR #62; batch/sense UX in PR #76 delivered through PR #75). The structured batch editor, local validation, AIJob visibility, and proposal review are implemented; any remaining visual or workflow gaps require a fresh source audit.
5. Phase 2.5.4 account-isolation and role-authorization E2E is merged (PR #63). Production checks for cross-account UI isolation, session/password behavior, refresh reuse detection, and last-ADMIN protections remain separate.
6. Production migrations are not verified by CI alone. Owner-provided Render logs confirm that all 12 migrations then present in `main`, including CEFR, Directional Attribute, and Appearance preferences, were successfully applied to Neon on 12–13 December 2026. Future production schema changes still require reviewed migration SQL and explicit authorization.
7. Phase 2.6.3 Similarity calibration evaluation is implemented in PR #70: an offline CLI reports coverage/data-quality issues, descriptive score errors, repeat-run consistency, and Confidence separately. The evaluator has not yet been run on the complete 60-example benchmark; it does not call an AI provider.
8. Phase 2.6.4 Antonym quality and review is merged in PR #72. Contract parsing, API validation, activation, and readable proposal/graph review cover all three internal subtype values. The relationship label remains Antonym; subtype is secondary metadata. Strength remains 0 and Antonym Filter behavior is unchanged.
9. Phase 2.6.5 AI Cluster Engine is merged in PR #73. Batch analysis now carries user-owned Cluster context; CREATE, REPARENT, MOVE, MERGE and SPLIT operations are validated and revalidated before atomic activation, with ChangeHistory linkage. CI passed on the exact final PR head.
10. Phase 2.6.6 batch import/proposal review UX is complete (PR #76 delivered through PR #75). Remaining planned engineering work is Phase 2.6.7 ChangeHistory UI/graph synchronization and Phase 2.6.8 cross-engine regression/integration closeout. See [13 — Implementation Gap Audit & Phase 2.6 Roadmap](13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md) and [14 — Development Roadmap](14_DEVELOPMENT_ROADMAP.md).

Database triggers provide a final integrity boundary for covered relationships; they do not replace application authorization. Automated tests cover selected service and database invariants, but full user-facing cross-account acceptance remains outstanding.

## UI Rework status\n\nThe approved UI Rework roadmap is maintained in `docs/15_UI_REWORK_ROADMAP.md`. UI-1.0 Theme Engine and per-account Appearance persistence are implemented; the owner confirmed Dark/Light, Save, Reload, and Logout → Login behavior in production on 13 December 2026. Responsive, accessibility, full contrast/compositing, visual regression, cross-account preference isolation, and Cloudflare production deployment checks remain open. Background-image customization remains separately gated by provider/cost/security approval.\n\n## Technical architecture

**RESOLVED — APPROVED:** The technology stack is approved and documented in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

## Resolved product decisions

The following decisions are approved and are not open questions:

- The first `ADMIN` account is created through the one-time first-run web UI bootstrap flow. Thereafter, only an `ADMIN` can create `USER` accounts; there is no public self-registration.
- Password length is 8–128 characters; spaces are allowed; no mandatory character-composition rules are imposed; passwords are hashed with Argon2id. No default ADMIN credentials are hardcoded.
- Deleting a User deletes all of that User's data, including ChangeHistory. ChangeHistory is retained when an individual entity or AIProposal is deleted.

## Change management

When an open question is resolved:
1. record the decision in the relevant guide file;
2. update this file to remove or mark the resolved question;
3. label the decision DECIDED or APPROVED, as appropriate;
4. preserve relevant rationale and historical context where useful.

Do not add speculative questions merely to make this list longer.


## Phase 1.3 UI status

The login screen, role-aware navigation, ADMIN overview, USER account-management interface, account settings, and local-only prototype entry point are implemented and merged. The persistent vocabulary and graph workspaces are implemented (PRs #56–#57); CEFR assignment and graph filters are implemented in PR #58. The production frontend is deployed on Cloudflare Workers Static Assets and the owner confirmed frontend-to-API connectivity. See `docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md` for verified production acceptance and remaining checks.
