# The Ongoing

**Updated:** 2 January 2027  
**Documented by:** The Grand Prophet

## Current focus

Building Mode UI Rework 2.2.1 — Phase 2 Editor Shell. Phase 1 architecture and technical foundation is merged (PR #207); Phase 2 is under CI remediation on PR #208.

## Verified repository baseline

- Current `main`: `9e0ae3c6b397ded63b17ee40bfb72b074eefe9b4`.
- PR #204 — Vocabulary Hybrid functional Page assets: merged.
- PR #205 — Published Vocabulary width/layout hotfix: merged.
- PR #206 — Building Mode 2.2.1 baseline and detailed Roadmap v0.2: merged.
- PR #206 exact-head PR CI run #4234 passed. Merge-commit Push run #4235 was in progress at the last check; no conclusion is claimed for that run.
- No other open PR was returned by the repository search at the Phase 1 audit start.

## Building Mode UI Rework — owner-approved product baseline

- Roadmap v0.1 and detailed Roadmap v0.2 are approved.
- Phase 0 remains temporarily closed. The next owner PDF supports 2.2.2.
- Editor has exactly three regions: Topbar [3], Canvas and Toolbar [1].
- Toolbar [1] switches between State Comps and State Setting Comps. The Nest tab remains fixed at its far right; Nesting is not implemented in 2.2.1.
- Top-level groups: BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG.
- BLOCK supports Rectangle/Square and Circle/Ellipse. Dimensions use px. BLOCK and INPUT use Fill Color, Stroke Color and adjustable Stroke Width. Rectangle/Square additionally support Rounded; Circle/Ellipse do not.
- INPUT uses Placeholder, Length, Width, Fill Color, Stroke Color and Stroke Width.
- BUTTON inherits BLOCK properties. Future parent behavior is deferred to 2.2.2.
- Canvas uses freeform placement by default; added components start centered and are selected. Snap defaults OFF. Multi-select uses Shift + Click.
- Right-click does not select the target. Context menu: Copy, Paste, Duplicate, Delete. Empty Clipboard Paste is a no-op; Paste without selection places at Canvas center; Paste with selection is offset near it. Duplicate is offset near the original. Delete has no confirmation.
- Topbar [3] supports Hidden/Expanded states; Draft Name is editable; Save is manual; Fit Zoom resets the camera to full Page; Undo/Redo is session-only and progressively pruned. Suggest More is excluded.
- Basic Layer ordering: earlier-added components appear in front of later-added components. Layer Settings and detailed Layer-button behavior are deferred to 2.2.2.
- Detailed post-rework Save revision, Preview/Publish and Draft-retention decisions remain unresolved.

## Phase 1 audit findings

- Existing Editor composition is a legacy sidebar + Canvas + Properties layout, not the approved three-region layout.
- Existing component catalog and API type/property schemas use legacy generic types and do not directly represent the approved BLOCK/Interactive/TEXT/IMG model.
- Existing JSON Page tree, stable component IDs, Draft revisioning, immutable Published snapshots and ADMIN-protected API provide reusable foundations.
- Current Editor content changes trigger a debounced automatic save in addition to the visible manual Save control; the 2.2.1 contract requires manual Save.
- Existing Canvas code includes hierarchy operations. These must not be exposed as 2.2.1 Nesting features.
- Vocabulary Functional Assets must remain protected and share their runtime/domain state outside persisted Page layout.
- The current Editor Preview and Published renderer have separate outer rendering implementations; parity needs an explicit shared contract.
- The freeform coordinate representation needs technical confirmation before implementation.

**Phase 1 status:** Completed and merged in PR #207. Merge commit `794b8c9170f0a3e9578956bc86e74fd28981ce9b`; merge-commit CI run #4243 passed. Phase 1 was documentation/architecture work; no source implementation, schema change or migration was part of that phase.

## Delivery safeguards

- Verify latest `main`, relevant docs and PRs before every development task.
- Documentation first; one PR at a time.
- Keep Proposed, Approved, Implemented, CI Passed, Merged, Deployed and Production Tested distinct.
- No merge, production migration/data operation, production configuration change or deployment without explicit owner approval.

**Git attribution:** The Grand Prophet.


## Building Mode UI Rework — Phase 2

- Phase 1 PR #207 merged; merge commit `794b8c9170f0a3e9578956bc86e74fd28981ce9b` and its push CI run #4243 completed successfully.
- Phase 2 Editor Shell implementation was merged through PR #208 at `b4ce51280fbf2a5894b405a350a227214ad98795`.
- Implemented the three-region shell, State Comps / State Setting Comps navigation, four top-level component groups, add/select transitions, empty-canvas return and fixed disabled Nest tab.
- A follow-up layout hotfix is in progress: Toolbar [1] must be a horizontal bottom toolbar beneath the Canvas, matching the owner-approved PDF; it must not occupy a left sidebar or a top row on mobile. Topbar [3] remains above the Canvas and retains its own hidden/expanded states.

## Building Mode 2.2.1 — Toolbar [1] position hotfix

- Owner clarified that Toolbar [1] belongs at the bottom of the Page/Canvas, spanning horizontally across the Editor. The existing left-side placement is incorrect.
- State Comps must present the four component groups horizontally; the Nest tab remains fixed at the far right of Toolbar [1]. State Setting Comps replaces the main toolbar content while retaining the fixed Nest tab.
- Canvas occupies the main upper region. Toolbar [1] occupies the bottom region on desktop, tablet and phone. Topbar [3] remains the upper control bar and its hidden/expanded behavior is unchanged.
- Scope is layout and regression coverage only; do not introduce Nesting behavior or alter component semantics.
- Implementation: Toolbar [1] bottom layout rules are stored in `src/styles.css`; the invalid CSS block has been removed from the TSX module. Browser assertions cover desktop/tablet and mobile row placement.
- CI: the first attempt failed because CSS had been appended after the TSX module; the CSS was moved into the imported stylesheet. The follow-up browser run exposed a Canvas-centering acceptance failure, so the assertion was changed to capture both element rectangles in one browser evaluation and report geometry on failure. Exact-head GitHub Actions run #4442 passed both jobs, including Chromium Building Mode acceptance and frontend/backend/database checks. Subsequent Canvas drag persistence failures were traced and fixed by consolidating pointer movement/commit into one document-capture event path; browser acceptance now waits for the unsaved mutation before saving. Exact-head run #4461 passed both CI jobs, including the complete Chromium Building Mode acceptance and frontend/backend/database checks. PR remains open; no merge, production deployment or production test is claimed.
