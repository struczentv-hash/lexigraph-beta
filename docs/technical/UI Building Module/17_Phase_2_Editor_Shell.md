# Phase 2 — Editor Shell

**Roadmap:** Building Mode UI Rework v0.2  
**Implementation branch:** `feat/building-mode-phase-2-editor-shell-v2`  
**Status:** Implemented in the PR branch; CI and owner review pending.

## Scope implemented

- Replaced the legacy three-column Sidebar / Canvas / Properties arrangement with the approved three-region Editor composition:
  1. Topbar [3]
  2. Canvas
  3. Toolbar [1]
- Toolbar [1] has two states:
  - State Comps: default when the Editor opens.
  - State Setting Comps: shown when a component is selected.
- State Comps exposes the four approved top-level groups: BLOCK, INTERACTIVE, TEXT and IMG.
- Selecting a group opens its child-component list. Selecting an available child adds it to the Page root, selects it and opens State Setting Comps.
- Selecting a Canvas component opens State Setting Comps. Selecting another component updates the selected component context.
- Clicking unused Canvas scroll space returns Toolbar [1] to State Comps. Selecting the Page root also returns to State Comps.
- Nest is a fixed, non-scrolling tab at the far right of Toolbar [1]. It is intentionally disabled; nesting mechanics are outside Phase 2 and remain assigned to Building Module 2.2.2.

## Boundaries and compatibility

- This phase changes the Editor shell and its navigation state only.
- Existing persisted component node types and the Page JSON envelope remain intact.
- Newly added components are appended to the Page root in this phase. No new parent/child nesting operation is exposed by Toolbar [1].
- The currently available legacy component kinds are temporarily grouped under the four approved top-level categories. Canonical component definitions and property models remain the responsibility of Phase 3 and later approved work.
- Detailed component property editing is not implemented by this phase; State Setting Comps establishes the selected-component surface for Phase 5.
- Existing API, Draft/Published lifecycle, versioning and authorization contracts are unchanged.

## Verification

- Source, CSS and documentation changes are committed on the Phase 2 branch.
- The first CI attempt exposed unused legacy reusable-library references and stale panel-state setters left behind by the shell refactor. Those references were removed or routed through Toolbar [1] in follow-up commits.
- A fresh CI result for the corrected head is pending; Phase 2 is not marked CI Passed.
- No merge, deployment, production test or production data operation has been performed.
