# Building Mode UI Rework — Detailed Development Roadmap v0.2

**Status:** Owner-approved detailed development roadmap
**Approval:** 2 January 2027
**Documented by:** The Grand Prophet

## 1. Purpose and scope

This document expands the owner-approved Roadmap v0.1 into an execution-ready phase plan. It does not change the approved 2.2.1 product baseline or silently add behavior.

- Known design decisions before the next owner PDF remain in Building Mode 2.2.1.
- The next owner PDF is reserved for 2.2.2 and its additional design details.
- Phase 0 remains temporarily closed. Reopening it requires a separate owner decision.
- The Editor layout remains exactly three regions: Topbar [3], Canvas and Toolbar [1].
- The component model remains BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG.
- No Nesting mechanism is part of 2.2.1. The Nest tab is present, but hierarchy mechanics are deferred to 2.2.2.
- The previously approved Hybrid architecture remains mandatory.

Roadmap approval authorizes this roadmap as the planning baseline only. It does not authorize implementation, production operations, merge or deployment.

## 2. Delivery principles and gates

1. Verify latest `main`, the relevant documentation, implementation and recent PRs at the start of every phase.
2. Documentation and technical design precede implementation.
3. Work on one PR at a time. Do not open the next phase PR until the current PR is reviewed and the owner authorizes the next step.
4. Keep the PR scope narrow and aligned with the phase. Avoid unrelated refactors.
5. Preserve Page identity, user data, Draft/Published isolation, backend ADMIN authorization, revision safety and transactional/idempotent provisioning.
6. Use the same Functional Asset implementation and renderer contract in Published rendering and Editor preview; do not introduce parallel renderers.
7. Add a database migration only when persisted structure genuinely changes. Any required migration must be explicit, tested and safe for existing data.
8. Report Proposed, Approved, Implemented, CI Passed, Merged, Deployed and Production Tested as separate states.
9. No merge or deployment without explicit owner approval.

## 3. Phase plan

### Phase 1 — Architecture & Technical Foundation

**Status:** Completed; PR #207 merged. Merge commit `794b8c9170f0a3e9578956bc86e74fd28981ce9b`; merge-commit CI run #4243 passed.

**Deliverable:** [Phase 1 Architecture & Technical Foundation](../technical/UI%20Building%20Module/16_Phase_1_Architecture_and_Technical_Foundation.md).

**Goal:** establish a repository-backed implementation design before changing the Editor.

**Work:**
- Re-verify latest `main`, PR #204/#205 outcomes and PR #206 baseline.
- Audit the current Building Mode editor, Canvas, component model, Page/Draft/Published lifecycle, Functional Asset Registry, renderers and relevant tests.
- Map each approved 2.2.1 behavior to existing code: reuse, adapt, replace or implement.
- Identify conflicts between the current implementation and the three-region Editor/component contract.
- Define the target component-instance representation, selection model, Canvas coordinate model and Toolbar [1] state model without inventing owner-unspecified product behavior.
- Document persistence boundaries and the Draft/Published isolation approach under Hybrid architecture.
- Identify migration needs only if actual stored structure changes.

**Acceptance:**
- Technical design and current-to-target mapping are documented.
- Every approved 2.2.1 requirement has an identified implementation location or an explicit gap.
- No unresolved architecture conflict is hidden behind a generic adapter or placeholder.
- Existing data and Published snapshots have a defined preservation path.
- Phase 1 review is completed before Editor implementation begins.

### Phase 2 — Editor Shell

**Status:** Implemented on branch `feat/building-mode-phase-2-editor-shell-v2`; PR #208 is open and unmerged. Latest CI failed in Chromium Canvas multi-selection drag acceptance; remediation is in progress. Not merged or production-deployed.

**Goal:** implement the approved three-region shell and Toolbar [1] navigation states.

**Work:**
- Build Topbar [3], Canvas and Toolbar [1] as the only three main Editor regions.
- Implement State Comps as the default Toolbar [1] state.
- Implement State Setting Comps as the replacement content for the currently selected component.
- Implement group-to-child navigation and the add-component transition.
- Selecting a child component adds it centered on Canvas, selects it and opens its settings.
- Clicking an existing Canvas component opens its settings; selecting another component switches settings directly.
- Clicking empty Canvas returns Toolbar [1] to State Comps.
- Keep the Nest tab fixed at the far right in both states, outside the horizontally scrolling content. Do not implement Nesting.

**Acceptance:**
- The layout has exactly the three approved regions.
- All specified Toolbar [1] state transitions work.
- The Nest tab remains visible and fixed while component content scrolls.
- No obsolete Leftbar/Rightbar layout or accidental hierarchy behavior is introduced.

### Phase 3 — Component System

**Goal:** establish the 2.2.1 component groups and consistent component-instance lifecycle.

**Work:**
- Implement the four top-level groups: BLOCK, Interactive, TEXT and IMG.
- Interactive exposes BUTTON and INPUT.
- Keep settings component identities BLOCK, BUTTON, INPUT, TEXT and IMG.
- Implement BLOCK Rectangle/Square and Circle/Ellipse shapes with the approved dimensions and properties.
- Implement BUTTON using BLOCK properties.
- Implement INPUT Placeholder, Length, Width, Fill Color, Stroke Color and adjustable Stroke Width.
- Keep TEXT and IMG extensible without inventing unapproved 2.2.1 property sets.
- Ensure each component instance has stable identity and consistent add/select/render/configuration behavior.

**Acceptance:**
- Only approved top-level component groups are exposed.
- BLOCK and INPUT properties match the approved baseline and use px for dimensions.
- BUTTON inherits BLOCK properties.
- Placeholder disappears as the user enters text.
- TEXT/IMG do not gain invented settings.
- Component identity and configuration remain stable through selection and editing.

### Phase 4 — Canvas Interaction

**Goal:** deliver the approved freeform Canvas interaction model.

**Work:**
- Add components at Canvas center and auto-select them.
- Support freeform positioning by default.
- Add Snap toggle support with default OFF.
- Support Shift + Click multi-select.
- Implement left-click selection and empty-Canvas deselection/state reset.
- Implement right-click context menu: Copy, Paste, Duplicate, Delete.
- Right-click must not automatically select its target.
- Support only single-component Copy/Paste in this scope.
- Empty Clipboard Paste is a no-op.
- Paste without selection places at Canvas center; Paste with selection places near it with a slight offset.
- Duplicate places a copy near the original with a slight offset.
- Delete has no confirmation.
- Do not implement parent/child creation, Nesting or hierarchy interactions.

**Acceptance:**
- All specified Canvas and context-menu behaviors pass interaction tests.
- Multi-select is limited to the approved Shift + Click gesture.
- Right-click does not change selection.
- No component becomes a child merely because it is dragged over a BLOCK.
- Unspecified exact offset geometry is treated as an implementation detail, not a new product requirement.

### Phase 5 — Component Settings

**Goal:** make Toolbar [1] settings reflect the selected component and update its visual representation.

**Work:**
- Render settings for the selected component only.
- Implement BLOCK shape-specific geometry and shared Fill/Stroke properties.
- Implement BUTTON's inherited BLOCK settings.
- Implement INPUT Placeholder, Length, Width, Fill Color, Stroke Color and Stroke Width.
- Keep setting changes synchronized with the selected component's Canvas rendering.
- Validate numeric dimensions and stroke widths safely.
- Preserve component identity while changing settings.
- Do not introduce TEXT/IMG settings beyond the owner-approved scope.

**Acceptance:**
- Selecting a component displays the correct settings.
- Switching selection updates the settings panel without stale values.
- Setting changes update the correct component only.
- Shape-specific settings are not shown for incompatible shapes.
- Invalid values cannot corrupt the component tree or persisted Draft.

### Phase 6 — Editor Controls

**Goal:** implement the approved Topbar [3] controls and basic Layer ordering.

**Work:**
- Implement Hidden state (only the black bar) and Expanded state (full horizontally scrollable toolbar).
- Make Draft Name editable directly.
- Implement Zoom In, Zoom Out and Fit Zoom (full Page).
- Implement manual Save.
- Implement Undo/Redo for the current session only, with progressive pruning of older history.
- Implement Snap toggle, default OFF.
- Preserve the Layer button and basic ordering: earlier-added components appear in front of later-added components.
- Exclude Suggest More.
- Do not add Layer Settings or infer the Layer button's detailed UI; those details are reserved for 2.2.2.

**Acceptance:**
- Topbar state and all listed controls behave as specified.
- Undo/Redo is session-scoped and does not claim reload persistence.
- Layer ordering matches the approved earlier-added/front rule.
- No excluded Suggest More or Layer Settings controls appear.

### Phase 7 — Persistence & Version Management

**Goal:** integrate Editor changes with the existing Draft/Published lifecycle without violating Hybrid architecture.

**Work:**
- Persist editable component tree and per-instance configuration in the Draft only.
- Keep Published snapshots immutable and isolated from Draft mutations.
- Keep Functional Asset Registry definitions shared as code-owned contracts, not mutable Page content.
- Keep application/domain state outside persisted Page layout.
- Preserve stable Page and component identities and revision/concurrency protections.
- Retain transactional and idempotent provisioning/conversion behavior where applicable.
- Document unresolved workflow details before implementation if they become necessary: Save revision semantics, Preview-before-Publish policy, Draft retention after Publish and reload behavior.

**Acceptance:**
- Draft edits do not mutate the active Published Version.
- Published rendering does not read mutable Draft configuration.
- Existing user data and Page identity remain intact.
- Concurrent writes/provisioning are safe.
- Any genuinely required schema migration is explicit, tested and separately reviewed.
- No unresolved lifecycle decision is silently assumed.

### Phase 8 — Responsive Behavior & Polish

**Goal:** adapt the approved Editor regions for Laptop, Tablet and Phone.

**Work:**
- Treat Laptop as the primary target.
- Adapt Topbar [3], Canvas and Toolbar [1] to Tablet and Phone without introducing additional conceptual regions.
- Verify horizontal overflow, usable Canvas viewport, Toolbar scrolling and control reachability.
- Preserve the fixed Nest tab position within Toolbar [1].
- Keep responsive behavior consistent with the approved three-region structure.
- Defer exact breakpoint values, coordinate rules and conditional visibility behavior unless supplied by the owner.

**Acceptance:**
- Core Editor tasks remain usable on Laptop, Tablet and Phone.
- No region is clipped or made unreachable.
- Toolbar content scroll does not move the Nest tab.
- No unapproved responsive product behavior is introduced.

### Phase 9 — Integration & QA

**Goal:** verify the complete 2.2.1 Editor flow and protect existing Lexigraph behavior.

**Work:**
- Run focused component, settings, selection, Canvas, context-menu, Topbar, Layer and persistence tests.
- Run backend authorization, ownership, revision and transactional tests for affected flows.
- Verify Draft/Published isolation and Functional Asset parity.
- Run browser acceptance across supported viewport classes.
- Run relevant frontend, backend, database and regression suites.
- Review accessibility, keyboard behavior, error handling and empty states.
- Update The Ongoing, Development History, Owner Decisions and relevant technical/roadmap documents with verified outcomes only.

**Acceptance:**
- All phase acceptance criteria are covered by automated or documented manual evidence.
- No critical regression remains in existing Page rendering, Draft/Published lifecycle or authorization.
- Exact-head CI passes before merge review.
- Production deployment/testing is reported only if separately authorized and actually performed.

## 4. Proposed PR sequence

One PR at a time; each PR requires review before the next begins.

| Increment | Phase | Intended scope |
|---|---:|---|
| PR-A | 1 | Architecture audit and technical design |
| PR-B | 2 | Three-region Editor shell and Toolbar [1] states |
| PR-C | 3 | Component groups and component-instance foundation |
| PR-D | 4 | Canvas interactions and context menu |
| PR-E | 5 | Component settings and live Canvas synchronization |
| PR-F | 6 | Topbar controls and basic Layer ordering |
| PR-G | 7 | Draft persistence and version lifecycle integration |
| PR-H | 8 | Responsive behavior and polish |
| PR-I | 9 | Integration, regression and QA |

The sequence is a planning proposal approved as part of v0.2. Actual PR boundaries may be adjusted only when repository evidence shows a technical dependency or when the owner approves a scope change. Do not combine multiple phases into one PR merely for convenience.

## 5. Dependencies

- Phase 1 is the prerequisite for implementation.
- Phase 2 establishes the shell used by Phases 3–6.
- Phase 3 precedes component-specific Canvas and settings work.
- Phases 4 and 5 depend on the component identity and rendering contracts from Phase 3.
- Phase 6 depends on the Canvas/component foundation.
- Phase 7 integrates the completed editing model with Draft/Published lifecycle.
- Phase 8 validates the integrated Editor across viewport classes.
- Phase 9 validates the complete result and regression surface.

## 6. Explicit exclusions and 2.2.2 deferrals

The following are not 2.2.1 implementation requirements:
- Nesting mechanics and parent/child hierarchy behavior.
- BLOCK containment and future BUTTON parent behavior.
- Component Tree and hierarchy navigation.
- Layer Settings and detailed Layer button presentation/interaction.
- Additional TEXT and IMG property definitions not yet supplied.
- Detailed responsive breakpoints, coordinate models and hide/show rules not yet supplied.
- Any persistence workflow answer that the owner has explicitly left unresolved.

The Nest tab's presence does not authorize implementation of Nesting.

## 7. Approval and implementation status

- **Roadmap v0.2:** Owner-approved on 2 January 2027.
- **Implementation:** Not authorized by roadmap approval alone; each implementation phase remains subject to repository inspection, technical design, owner scope approval and PR review.
- **Merge/deployment:** Not authorized by this roadmap.
- **Production operations:** Not authorized by this roadmap.

**Git attribution:** The Grand Prophet.
