# The Ongoing

**Updated:** 31 December 2026  
**Documented by:** The Grand Prophet

## Current product stage

**Lexigraph 2.1 — UI Building Module: Page-building foundation.** The seven-phase clarification track is recorded as Phase 1 (CLA) through Phase 7 (CLA) in [Building Module Enhancement Roadmap (CLA)](roadmap/10_building-module-enhancement-cla.md). Phase 1–3 are implemented and merged; Phase 4 acceptance passed with PR #194 awaiting final documentation CI and merge; Phase 5–7 have not started. Existing hard-coded Lexigraph/System Page editing remains outside 2.1; the Phase B Edit mode destination is a placeholder.

## Verified baseline

- Building Mode HF-01–HF-05 and HF#A-1/HF#A-2 are implemented and merged; see Development History for PRs and exact CI records.
- Canvas zoom (PR #183) is merged.
- Phase 1 (CLA) Draft Component Editing Foundation (PR #186), Phase 2 (CLA) Advanced Component Editing (PR #187), and Phase 3 (CLA) Editing Reliability & Responsive (PR #188) are merged.
- Phase 4 (CLA) Draft Editor Acceptance has passed its acceptance gate: PR #189 records the plan, PR #190 the implementation baseline, and PR #194 the final acceptance corrections/evidence. Both required CI workflows passed on the test commit; PR #194 awaits final documentation-head CI and merge.
- No production deployment or production test is claimed for this CLA roadmap.

## Phase 4 (CLA) — Draft Editor Acceptance

**Status: acceptance complete; PR #194 merge pending final documentation CI.** Acceptance evidence covers required `Icon.name` validation and exact-control focus, invalid Page Link/A001 destinations and Publish blocking, State/responsive metadata round-trip, and full Draft-tree preservation after a real `page.reload()` and one-property edit. Exact-head Push CI and PR CI both passed on the same final HEAD; run numbers are recorded in the PR #194 description. No production deployment or production testing is claimed.

## Delivery boundaries

- One PR at a time; documentation before implementation.
- Preserve existing component inventory, schema, Draft persistence semantics, autosave policy, breakpoint policy and Action/Data Binding permissions.
- No Existing Page Edit Mode, hard-coded/System Page conversion, arbitrary code execution, production data operation, production configuration change or deployment.
- PR #190 is merged. Do not deploy or perform production operations without separate explicit owner approval.
- Preserve user data and backend authorization. Use isolated test data.
- No paid/card-required services, paid fallback or automatic billing; Gemini remains disabled unless separately approved.

## Sources of truth

- [UI Building Module Roadmap](roadmap/08_ui-building-module.md)
- [UI Building Module Technical README](technical/UI%20Building%20Module/README.md)
- [Owner Decisions](Owner_Decisions.md)
- [Unresolved questions](The_Opened.md)
- [Development History](Development_History.md)

## Owner priority update — 31 December 2026

- **Roadmap 08:** preserve all already completed/implemented work and its evidence. Any not-yet-implemented remainder is indefinitely deferred with very low likelihood of resumption. For partial phases, only the remaining unimplemented scope is deferred; do not relabel partial work as complete.
- **Roadmap 10 (CLA):** current focus. Phase 4 is complete and merged. Phase 5 (Existing Page Compatibility) is the next planned phase but remains unstarted; prepare/review its compatibility inventory and eligibility policy before any implementation. Phase 6–7 remain gated.
- Roadmap 08 A–G and Roadmap 10 CLA Phases 1–7 are separate tracks. No merge, deployment or production operation is authorized by this priority update.

