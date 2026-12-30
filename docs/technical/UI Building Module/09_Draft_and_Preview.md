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
