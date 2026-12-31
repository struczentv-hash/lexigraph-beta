# The Ongoing

**Updated:** 31 December 2026  
**Documented by:** The Grand Prophet

## Current product stage

**Lexigraph 2.1 — UI Building Module: Page-building foundation.** The active workstream is Phase 4: Draft Editor Acceptance. Existing hard-coded Lexigraph/System Page editing remains outside 2.1; the Phase B Edit mode destination is a placeholder. Future Existing Page Edit Mode direction is documented in Owner Decisions and is not authorized for implementation.

## Verified baseline

- Building Mode HF-01–HF-05 and HF#A-1/HF#A-2 are implemented and merged; see Development History for PRs and exact CI records.
- Canvas zoom (PR #183) is merged.
- Phase 1 Draft Component Editing Foundation (PR #186), Phase 2 Advanced Component Editing (PR #187), and Phase 3 Editing Reliability & Responsive (PR #188) are merged.
- Phase 3 exact-head Push CI and PR CI passed, including Chromium acceptance. No production deployment or production test is claimed.

## Phase 4 — Draft Editor Acceptance

**Status: implementation in progress; PR #190 is open and Draft.**

- Documentation/acceptance plan PR #189 is merged at `7f1274153effabb38ae9c390377ddca2845914bd`.
- Implementation PR: [#190](https://github.com/struczentv-hash/lexigraph-beta/pull/190), branch `feat/building-phase-4-draft-editor-acceptance`.
- Verified PR head at last check: `65234f7a3f990b0dbd0eca96dffd0da594a5abd4`.
- Push CI #3577 and PR CI #3578 passed on that exact head, including Chromium Building Mode acceptance.
- The current increment adds ADMIN/USER/unauthenticated guard coverage and browser checks for Live Preview unsaved state versus Full Preview server-confirmed saved Draft behavior.
- PR #190 remains Draft because the complete Phase 4 acceptance matrix has not yet been demonstrated. Do not describe Phase 4 as complete.

### Remaining Phase 4 acceptance

1. ADMIN authorization and ownership denial, including foreign-owner access.
2. Draft lifecycle and complete component/metadata round-trip through save, reload and reopen.
3. Existing editing, hierarchy, Layers, Undo/Redo and responsive Desktop/Tablet/Mobile acceptance.
4. Save lifecycle, offline/failure/conflict handling and non-destructive local recovery.
5. Live/Full Preview separation and isolation from Production data.
6. Structured validation feedback and navigation to the affected Component.
7. API/database integration and deterministic Chromium end-to-end regression coverage.
8. Exact-head Push CI and PR CI both passing on the same final PR head.

## Delivery boundaries

- One PR at a time; documentation before implementation.
- Preserve existing component inventory, schema, Draft persistence semantics, autosave policy, breakpoint policy and Action/Data Binding permissions.
- No Existing Page Edit Mode, hard-coded/System Page conversion, arbitrary code execution, production data operation, production configuration change or deployment.
- Do not merge PR #190 or deploy without separate explicit owner approval.
- Preserve user data and backend authorization. Use isolated test data.
- No paid/card-required services, paid fallback or automatic billing; Gemini remains disabled unless separately approved.

## Sources of truth

- [UI Building Module Roadmap](roadmap/08_ui-building-module.md)
- [UI Building Module Technical README](technical/UI%20Building%20Module/README.md)
- [Owner Decisions](Owner_Decisions.md)
- [Unresolved questions](The_Opened.md)
- [Development History](Development_History.md)
