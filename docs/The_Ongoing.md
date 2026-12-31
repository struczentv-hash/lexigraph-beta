# The Ongoing

**Updated:** 31 December 2026  
**Documented by:** The Grand Prophet

## Current product stage

**Lexigraph 2.1 — UI Building Module: Page-building foundation.** The seven-phase clarification track is recorded as Phase 1 (CLA) through Phase 7 (CLA) in [Building Module Enhancement Roadmap (CLA)](roadmap/10_building-module-enhancement-cla.md). Phase 1–4 are implemented, accepted and merged; Phase 5 (Existing Page Compatibility) is complete and merged in PR #196. Phase 6 (Existing Page Edit Mode) implementation and automated acceptance are complete in PR #197; exact-head Push CI #3760 and PR CI #3761 passed on `1aca10e809797d25badebfd1d9f124018c5f16db`. Owner review/merge remains pending. Existing hard-coded React application UI remains outside this structured BuildingPage editor; the Phase B Edit mode placeholder is being replaced by the contextual Existing Page entry.

## Verified baseline

- Building Mode HF-01–HF-05 and HF#A-1/HF#A-2 are implemented and merged; see Development History for PRs and exact CI records.
- Canvas zoom (PR #183) is merged.
- Phase 1 (CLA) Draft Component Editing Foundation (PR #186), Phase 2 (CLA) Advanced Component Editing (PR #187), and Phase 3 (CLA) Editing Reliability & Responsive (PR #188) are merged.
- Phase 4 (CLA) Draft Editor Acceptance is complete and merged: PR #189 records the plan, PR #190 the implementation baseline, and PR #194 the final acceptance corrections/evidence. Push CI #3697 and PR CI #3698 both passed on final PR HEAD `f071f8f8d25e29aca9cbbbb21484db9a21cc67fd`; all jobs succeeded.
- No production deployment or production test is claimed for this CLA roadmap.

## Phase 4 (CLA) — Draft Editor Acceptance

**Status: complete and merged.** Acceptance evidence covers required `Icon.name` validation and exact-control focus, invalid Page Link/A001 destinations and Publish blocking, State/responsive metadata round-trip, and full Draft-tree preservation after a real `page.reload()` and one-property edit. Exact-head Push CI #3697 and PR CI #3698 both passed on final PR HEAD `f071f8f8d25e29aca9cbbbb21484db9a21cc67fd`; all jobs succeeded. PR #194 was squash-merged at `68cc768bb42ef33f892864fed4eeb2c546513021`. No production deployment or production testing is claimed.

## Delivery boundaries

- One PR at a time; documentation before implementation.
- Preserve existing component inventory, schema, Draft persistence semantics, autosave policy, breakpoint policy and Action/Data Binding permissions.
- No hard-coded React/System application UI conversion, arbitrary code execution, production data operation, production configuration change or deployment.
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
- **Roadmap 10 (CLA):** current focus. Phase 4 is complete and merged; Phase 5 is complete and merged in PR #196. Phase 6 implementation is in progress in PR #197; Phase 7 remains gated.
- Roadmap 08 A–G and Roadmap 10 CLA Phases 1–7 are separate tracks. No merge, deployment or production operation is authorized by this priority update.

