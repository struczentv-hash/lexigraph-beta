# The Ongoing

**Updated:** 2 January 2027  
**Documented by:** The Grand Prophet

## Current focus

Building Mode UI Rework — approved Roadmap v0.1, with the known design baseline assigned to Building Mode 2.2.1. The next owner PDF will support 2.2.2.

## Verified repository baseline

- Current `main`: `404abc4b0ea36a2438c3c6ebf4fb8ddceac3c8f0`.
- PR #204 is merged; its Hybrid Vocabulary functional assets are implemented.
- PR #205 is merged at the current `main` head. Its Published Vocabulary width/layout hotfix is merged; do not describe PR #205 as active.
- Roadmap 08 (UI Building Module) remains a distinct historical roadmap whose remaining scope was indefinitely deferred.
- Roadmap 10 (Building Module Enhancement — CLA) remains a separate track. Do not conflate its CLA phases with Building Mode UI Rework Roadmap v0.1.

## Building Mode UI Rework — owner-approved baseline

- Roadmap v0.1 is approved. Phase 0 is officially temporarily closed.
- All known design decisions before the next PDF belong to Building Mode 2.2.1. The next PDF supports 2.2.2.
- Editor has exactly three regions: Topbar [3], Canvas and Toolbar [1].
- Toolbar [1] switches between State Comps and State Setting Comps. The Nest tab remains fixed at its far right; Nesting itself is not implemented in 2.2.1.
- Top-level groups: BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG.
- BLOCK currently supports Rectangle/Square and Circle/Ellipse. Dimensions use px. BLOCK and INPUT use Fill Color, Stroke Color and adjustable Stroke Width. Rectangle/Square additionally support Rounded; Circle/Ellipse do not.
- INPUT uses Placeholder, Length, Width, Fill Color, Stroke Color and Stroke Width.
- BUTTON inherits BLOCK properties. Its future ability to contain BLOCK/TEXT is deferred to 2.2.2.
- Canvas uses freeform placement by default; added components start centered and are selected. Snap defaults OFF. Multi-select uses Shift + Click.
- Right-click does not select the target. Context menu: Copy, Paste, Duplicate, Delete. Empty Clipboard Paste does nothing; Paste without a selection places at Canvas center; Paste with a selection is offset near it. Duplicate is offset near the original. Delete has no confirmation.
- Topbar [3] supports Hidden/Expanded states; Draft Name is editable; Save is manual; Fit Zoom resets the camera to full Page; Undo/Redo history is session-only and progressively pruned. Suggest More is excluded.
- A Layer button and basic Layer behavior exist: earlier-added components are in front of later-added components. Layer Settings and detailed Layer-button behavior are deferred to 2.2.2.
- No Nesting mechanism exists in 2.2.1. Nesting and all hierarchy interactions are deferred to 2.2.2.
- Detailed Draft/revision/Preview/Publish/Reload persistence decisions will be calculated after UI Rework completion, while the approved Hybrid architecture remains in force.

Normative baseline and roadmap: [Building Mode UI Rework Roadmap v0.1](roadmap/11_building-mode-2.2.1.md).

## Delivery safeguards

- Verify latest `main`, relevant docs and PRs before every development task.
- Documentation first; one PR at a time.
- Keep Proposed, Approved, Implemented, CI Passed, Merged, Deployed and Production Tested distinct.
- No merge, production migration/data operation, production configuration change or deployment without explicit owner approval.

**Git attribution:** The Grand Prophet.


## Detailed development roadmap v0.2 — owner-approved

The owner approved the detailed Building Mode UI Rework Development Roadmap v0.2 on 2 January 2027. It expands the approved phases 1–9 into goals, implementation work, acceptance criteria, dependencies and a proposed one-PR-at-a-time sequence (PR-A through PR-I). The roadmap preserves the 2.2.1 baseline, the 2.2.2 deferrals and the Hybrid architecture. Approval is planning approval only; it does not authorize implementation, merge, deployment or production operations.

Normative detailed plan: [Building Mode UI Rework — Detailed Development Roadmap v0.2](roadmap/12_building-mode-ui-rework-v0.2.md).
