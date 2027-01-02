# The Ongoing

**Updated:** 2 January 2027  
**Documented by:** The Grand Prophet

## Current focus

Building Mode UI Rework 2.2.1 — Phase 3 Component System. Phase 1 and Phase 2 Editor Shell are merged. Phase 3 technical design is documented and awaits owner review before source implementation.

## Verified repository baseline

- Current `main`: `58a53acb786840f9614e55fa83735a849ed80623`.
- PR #204 — Vocabulary Hybrid functional Page assets: merged.
- PR #205 — Published Vocabulary width/layout hotfix: merged.
- PR #207 — Phase 1 Architecture & Technical Foundation: merged; merge commit `794b8c9170f0a3e9578956bc86e74fd28981ce9b`; merge-commit CI run #4243 passed.
- PR #208 — Phase 2 Editor Shell: merged at `b4ce51280fbf2a5894b405a350a227214ad98795`.
- PR #209 — Toolbar [1] bottom-position hotfix: merged at `58a53acb786840f9614e55fa83735a849ed80623`.
- No open PRs were returned by the GitHub open-PR query at the start of Phase 3.
- PR #209 exact-head CI run #4504 passed Chromium Building Mode acceptance and frontend/backend/database checks.

## Building Mode UI Rework — owner-approved product baseline

- Roadmap v0.1 and detailed Roadmap v0.2 are approved.
- Phase 0 remains temporarily closed. The next owner PDF supports 2.2.2.
- Editor has exactly three regions: Topbar [3], Canvas and Toolbar [1].
- Toolbar [1] switches between State Comps and State Setting Comps. Nest remains fixed at the far right and inert in 2.2.1.
- Top-level groups: BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG.
- BLOCK supports Rectangle/Square and Circle/Ellipse. Dimensions use px. Rectangle/Square have W, L and Rounded; Circle/Ellipse have Rx and Ry. BLOCK and INPUT use Fill Color, Stroke Color and adjustable Stroke Width.
- BUTTON inherits BLOCK properties. INPUT uses Placeholder, Length, Width, Fill Color, Stroke Color and Stroke Width.
- TEXT/IMG receive no unapproved 2.2.1 settings.
- Canvas insertion is centered and auto-selects the new component. Freeform is default; Snap defaults OFF; multi-select uses Shift + Click.
- Right-click context menu: Copy, Paste, Duplicate, Delete. No Nesting or reparenting.
- Topbar [3] supports Hidden/Expanded, editable Draft Name, Zoom In/Out, Fit Zoom, manual Save, session-only Undo/Redo, Snap and basic Layer ordering. Suggest More and Layer Settings are excluded.

## Phase status

- **Phase 1 — Architecture & Technical Foundation:** completed and merged (#207).
- **Phase 2 — Editor Shell:** completed and merged (#208, #209). Canvas occupies the main upper region; Toolbar [1] spans the bottom on desktop/tablet/phone.
- **Phase 3 — Component System:** technical design proposed in `docs/technical/UI Building Module/17_Phase_3_Component_System_Design.md`; source implementation has not started. Awaiting owner decision on serialized geometry/property details.
- Phases 4–9 have not started.

## Delivery safeguards

- Verify latest `main`, relevant docs and PRs before every development task.
- Documentation first; one PR at a time.
- Keep Proposed, Approved, Implemented, CI Passed, Merged, Deployed and Production Tested distinct.
- No merge, production migration/data operation, production configuration change or deployment without explicit owner approval.

**Git attribution:** The Grand Prophet.
