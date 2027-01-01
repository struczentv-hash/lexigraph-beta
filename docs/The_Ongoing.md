# The Ongoing

**Updated:** 1 January 2027  
**Documented by:** The Grand Prophet

## Current focus

Lexigraph 2.1 — UI Building Module, Roadmap 10 (Building Module Enhancement — CLA).

## Verified baseline

- CLA Phases 1–5 are implemented and merged; see [Development History](Development_History.md) for PR and CI evidence.
- PR #199 and PR #201 are merged, but the Vocabulary functional-block Edit workflow remains incomplete. The owner-confirmed failure and implementation gap are recorded in Development History.
- PR #202 is a documentation-only merge; it did not implement Vocabulary provisioning or functional blocks.
- PR #203 merged at `435fd7e`; it records the Hybrid architecture and owner corrections. PR #204 is merged at `4257c5899b23f5f52dba534812021fe853c2ce87`; its CI passed, but its initial Published Vocabulary layout has a width-propagation defect. PR #205 is the active Vocabulary rendering hotfix.

## Approved architecture

- Option C — Hybrid: Draft owns an independent clone of the Page component tree and mutable component-instance configuration.
- Published and Draft never share mutable component trees or layout/style/responsive/visibility configuration.
- One current code-owned Functional Asset implementation/renderer contract is shared by reference. Do not maintain parallel historical renderers.
- If persisted structure changes incompatibly, provide an explicit tested migration. Do not add migrations for conceptual-only changes.
- Domain state and transient form/search/selection/graph state remain outside persisted Page layout.
- Existing Drafts reopen unchanged. If absent, create a Draft by cloning the active Published snapshot. Vocabulary/Graph may be idempotently provisioned with Page, Draft and default Published Version when absent.
- Vocabulary is first. Graph remains gated until Vocabulary is presented and accepted by the owner.

## Vocabulary implementation contract

- Five blocks: Page title; Word List; Add/Edit Word form; Selected Word information; Sense list.
- Canvas and Layers expose each block by name. Preview uses the real UI; Editor interactions change layout, not domain data.
- Blocks can be selected, moved, reordered, resized, styled and hidden/restored. They cannot be deleted or duplicated.
- Canvas uses freeform spatial placement inspired by Canva: drag components to new positions, insert between/around other components, show live alignment guides and support snapping.
- Desktop and Mobile layouts are independently configurable. Default layout matches the current UI in both themes and viewports.
- Ordinary components such as Text and Image may be added around functional blocks.
- Shared application state remains connected across blocks. Layout saves/token refresh must not discard transient form input.
- Existing owner-authored content and history must be preserved during transactional, idempotent legacy conversion.

## Delivery and safety

- PR #204 delivered the Vocabulary source implementation. PR #205 corrects functional-block width propagation in Published rendering and the default two-column proportions. Graph remains gated until Vocabulary owner review.
- Verify current main, relevant docs and recent PRs before implementation. Vocabulary acceptance and owner review are required before Graph work.
- Exact-head Push CI and PR CI plus isolated API/database/browser acceptance are required.
- No production migration, production data mutation, credential/configuration change, deployment or production testing without explicit owner approval.

See [Roadmap 10](roadmap/10_building-module-enhancement-cla.md), [Owner Decisions](Owner_Decisions.md), and [Existing Page Edit Mode](technical/UI%20Building%20Module/15_Existing_Page_Edit_Mode.md) for normative detail.
