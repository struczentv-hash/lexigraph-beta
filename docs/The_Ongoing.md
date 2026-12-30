# The Ongoing

**Updated at:** 30 December 2026  
**Documented by:** The Grand Prophet

## Current product stage

**Lexigraph 2.1 — UI Building Module: Page-building foundation.**

2.1 focuses on the controlled mechanism for Admin-authored Pages: Component Library, reusable Definitions/Variations, Draft and Preview, approved Data Binding/Actions, Publishing, Version History/Rollback, Navigation integration and acceptance.

**Existing UI editing is excluded from 2.1.** The Phase B Edit mode placeholder is not a functional editing system. Editing existing hard-coded Lexigraph/System Pages will be scoped as a future child version only when the owner requests it. Do not begin its survey, migration design or implementation under 2.1.

## Verified implementation baseline

- Phase B Editor Shell merged in PR #171; exact-head CI passed.
- Initial Component/Draft/Publishing implementation slice merged in PR #172; full C–E acceptance remains incomplete.
- Phase F Version History/Rollback and Phase G Navigation Trigger implementation merged in PR #173; full integration acceptance remains incomplete.
- PR #174 is the documentation hotfix for C–D owner decisions and the 2.1 scope correction. It remains subject to exact-head CI and owner review.
- No production deployment or production acceptance is claimed by these merge/CI records.

## Phase C — Component System

Owner-approved contracts:
- 19 V1 component types; nested component tree and editing operations.
- Reusable Definitions are saved parent templates. Instances are independent snapshots; parent edits affect future Instances only.
- Custom Variations are linked to a parent, independently editable, and available as sources for future Instances.
- Deleting a parent permanently deletes its Variations but preserves existing Instance snapshots.
- No Sync to Children and no Archive/Restore.
- Unified State System: built-in and Admin-defined custom States.
- Typed, system-managed Action Registry; Admin does not author JavaScript.

Remaining contracts: OPEN-037 (component property schemas/defaults), OPEN-039 (configured versus runtime State persistence), OPEN-041–044 (editor interaction details). Exact data/action allowlists remain engineering work within the approved security boundaries.

## Phase D — Draft & Preview

Owner-approved contracts:
- Offline editing with local recovery and revision-checked synchronization.
- Conflict preserves both server Draft and local work; no silent overwrite/discard.
- 800 ms autosave debounce, explicit save states, bounded retry/backoff.
- Live Preview uses current editor state including unsaved changes.
- Full Preview uses latest server-confirmed Draft.
- Preview must not mutate Production data.
- Validation is inline and consolidated, with navigation to the affected Component.

## Phase E — Global Publishing

- ADMIN-only server authorization and complete validation.
- Immutable Published Version snapshots and atomic global activation.
- Failed Publish leaves the active version unchanged.
- Component-specific, asset integrity, concurrency and full runtime acceptance remain part of the outstanding work.

## Phase F — Version History & Rollback

- Initial history/detail APIs and Admin UI exist.
- Rollback uses a guarded transaction and preserves historical snapshots and current Draft.
- Building-specific browser/API acceptance and deeper failure/concurrency tests remain.

## Phase G — Integration & Acceptance

- Navigation Triggers target only already-published Pages and open them in the Lexigraph app shell.
- Page Link remains separate from Navigation Trigger.
- Remaining work includes navigation refresh/placement integration, access-policy decisions for authored Pages, security checks and the complete C→G end-to-end acceptance path.
- Do not expand this phase into editing existing hard-coded UI.

## Delivery gates

- One PR at a time; documentation before implementation.
- Exact-head CI must pass.
- No merge, production migration/data operation, configuration change or deployment without separate explicit owner approval.
- Preserve existing user data and backend authorization.
- No paid/card-required services or paid fallback; Gemini remains disabled unless separately approved.

## Sources of truth

- [UI Building Module Roadmap](roadmap/08_ui-building-module.md)
- [UI Building Module Technical README](technical/UI%20Building%20Module/README.md)
- [Owner Decisions](Owner_Decisions.md)
- [Unresolved questions](The_Opened.md)
