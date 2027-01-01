# 09 — Draft and Preview

**Status:** Owner-approved Draft, Offline Recovery and Preview contracts (30 December 2026)  
**Documented by:** The Grand Prophet

## 1. Draft model

Admin edits a Draft. Draft changes must not alter the currently Published Page.

The baseline is one recoverable current Draft per Page unless a later owner decision expands the model. Multi-Admin concurrent editing and conflict resolution remain subject to revision checks and must not silently overwrite work.

## 2. Autosave

- Retain the current **800 ms debounce** baseline.
- Expose the following save states: **Unsaved**, **Saving**, **Saved**, **Offline**, **Save Failed** and **Conflict**.
- Retry transient failures with bounded attempts and backoff.
- Do not claim a save succeeded until server persistence is confirmed.
- Do not delete local recovery data until the server confirms content equivalent to the local changes.
- Preserve the last confirmed server Draft if a save fails.

## 3. Offline editing and recovery

Offline editing is supported.

- Admin may continue editing while disconnected; local changes must be retained for recovery.
- When connectivity returns, synchronization must check the server Draft revision before writing.
- A revision mismatch is a Conflict, not permission to overwrite.
- Preserve both the server Draft and local recovery copy.
- Let Admin explicitly reload the server Draft or recover local work as a separate edit copy.
- Never silently discard local work or silently overwrite the server Draft.

## 4. Preview modes

### Live Preview
- Reflects the current editor state, including changes not yet saved to the server.
- Provides immediate feedback while editing.
- Must not alter the Published Page.

### Full Preview
- Presents a realistic user-facing view separate from the editor.
- Uses the latest server-confirmed saved Draft.
- Clearly indicates that it is a Preview, not the live Published Page.
- Must not alter the Published UI.

## 5. Preview isolation and actions

Preview is isolated from Production data. Actions that could mutate real data must be simulated, disabled, or executed only in a separately approved isolated test context. Preview must not accidentally perform real user-data mutations.

Read-only behavior may be used only where the Action contract explicitly permits it. Backend authorization and domain validation remain authoritative.

## 6. Responsive Preview

Admin can switch the preview viewport among Desktop, Tablet and Mobile. This previews the same responsive Page definition at different viewport sizes.

The viewport switch must not create separate Page variants or unexpectedly mutate Component properties.

## 7. Validation feedback

Validation uses both:
- inline feedback on the affected Component/configuration;
- a consolidated validation list.

Each issue identifies the affected Component, explains the invalid or missing configuration and allows Admin to navigate to the relevant editor control. Serious errors block Publish; warnings may be non-blocking only when explicitly classified by the validation policy.

## 8. Draft and Published isolation

- Draft edits never modify active Published content.
- Preview must not write Production user data.
- Publish is the operation that activates the Draft for all Users.
- A failed save or Preview action must not corrupt the last confirmed Draft or active Published Version.


## Implementation note — Phase D increment

Draft saves now perform revision-checked writes inside a serializable transaction. The editor retains local recovery content when its base revision differs from the server instead of deleting it. The Admin can explicitly reload the server Draft or create a separate recovered Page copy; no automatic overwrite or discard occurs. Autosave retries are bounded with backoff, and the editor exposes Offline and Conflict states in addition to the existing save feedback.

Live Preview continues to use the current editor content; Full Preview uses the last server-confirmed saved Draft. Structured component/property validation navigation and complete browser/concurrency acceptance remain outstanding; this increment is not Phase D completion.

## 9. Existing Page Edit Mode relationship — future child version

The owner clarified that a future Admin-only **Edit Page** control on an existing Page should open that Page's existing Draft in the shared Building Module editor. It is an entry flow into the current Draft model, not a new Draft editor or a direct Published-Page mutation path.

The existing Draft must preserve the Page's original structured, editable asset/Component composition so individual elements can be repositioned, resized, restyled, added or removed. Saving remains a Draft operation; only the established Publish process may activate the changes for visitors. This clarification does not change the current autosave, conflict recovery, Preview, Publish or Version History contracts. The feature remains outside 2.1 and is not authorized for implementation. See [Page Management](02_Page_Management.md#10-future-existing-page-edit-mode--owner-clarification-30-december-2026).

## 10. Phase 4 Draft Editor Acceptance matrix

Owner-approved Phase 4 acceptance verifies the existing contracts in an integrated Admin Draft Editor workflow. Implementation must not introduce new behavior or alter the Draft/Preview contract.

| Area | Acceptance evidence |
|---|---|
| Authorization | ADMIN-only access and server-enforced ownership; USER and foreign-owner requests are denied. |
| Draft round-trip | Create/open/edit/save/reload preserves the complete Component tree, IDs, order, properties, visibility, registered Actions/Data Bindings, State configuration and responsive values. |
| Editor integration | Existing Canvas, Layers, Properties, hierarchy, duplicate/copy/paste/group/ungroup, hidden-state and Undo/Redo operations remain synchronized and atomic. |
| Responsive | One Page definition works at Desktop/Tablet/Mobile; viewport changes do not mutate Draft content; no inaccessible controls or horizontal overflow. |
| Save lifecycle | Unsaved, Saving, Saved, Offline, Save Failed and Conflict states are accurate; 800 ms debounce and bounded retry remain; stale revisions cannot overwrite server content. |
| Recovery | Server-confirmed Draft and local recovery work are both preserved; reload-server and recover-as-separate-copy choices are explicit and non-destructive. |
| Preview | Live Preview uses current editor state; Full Preview uses latest server-confirmed Draft; Preview cannot mutate Published content or Production data. |
| Validation | Inline and consolidated errors identify the affected Component and navigate to its relevant editor control; serious errors block Publish per existing policy. |

All API/database tests use isolated test records. Browser acceptance must exercise realistic Admin and denied USER/foreign-owner paths. Network tests must deterministically cover offline, delayed saves, transient failure and revision conflict. Before/after assertions must prove Draft/Published isolation.

Phase 4 is acceptance-only: no new Component types, schema/migrations, persistence semantics, autosave policy, breakpoints, Action/Data Binding permissions, Existing Page Edit Mode, Production data operations or deployment are included. Exact-head Push CI and PR CI must both pass before Phase 4 is reported complete.

## 2027-01-01 — Hybrid snapshot isolation for Existing Page assets

For Pages using the approved Hybrid functional asset architecture:

1. Reopen an existing Draft without replacing its tree or instance configuration.
2. If no Draft exists, create one by deep-cloning the active Published component tree and every mutable instance configuration object. Shared references are limited to immutable/code-owned Functional Asset Registry definitions and the one current renderer implementation.
3. Persist layout and supported presentation configuration only. Do not serialize transient application/domain state or unsaved form data into the Page document.
4. Preview reads the Draft snapshot; Publish creates and activates an immutable Published snapshot; Rollback activates a prior immutable Published snapshot. Draft and Published mutations remain isolated.
5. Enforce revision checks and atomic persistence. A failed save/publish must not partially mutate the active Published version.

The same registered renderer is used for Published output and editor preview; editor mode disables domain-mutating interactions while retaining faithful visual output and layout editing. See technical specification 15, Section 14, for the full Hybrid contract.
