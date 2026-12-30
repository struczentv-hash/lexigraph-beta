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


## 9. Large Phase D implementation roadmap

Phase D is split into seven workstreams. The approved contracts in §§1–8 remain authoritative; this section makes the implementation and acceptance sequence explicit. PR #176 is a partial foundation, not completion.

### D0 — Baseline audit and acceptance contract
Audit current merged code and map each contract to implementation and tests. Classify each item Existing, Partial, Missing or Verified. Confirm one recoverable Draft per Page, 800 ms debounce, revision-checked saves, bounded retry/backoff, offline recovery, Live/Full Preview source rules and Preview isolation. Define save acknowledgement, retry classification, revision semantics and validation severity before implementation. Do not introduce multi-Draft or collaborative editing.

### D1 — Durable Draft Save Lifecycle
Complete Unsaved, Saving, Saved, Offline, Save Failed and Conflict lifecycle. A save is Saved only after the server confirms the corresponding content/revision. Preserve edits made during in-flight requests and the last confirmed server Draft. Retry only transient failures with bounded backoff. Keep authorization and ownership checks server-side.

**Acceptance:** rapid edits, slow/out-of-order responses, duplicate acknowledgements, failed writes and retry exhaustion never produce a false Saved state or silently lose edits.

### D2 — Offline Editing and Local Recovery
Bind local recovery to Page identity and base server revision. On reconnect, compare revisions before synchronization. Matching revisions may synchronize; mismatches preserve both copies and require explicit Reload server Draft or Recover local work as separate Page copy. Handle reload, tab close/reopen, request/response ambiguity, auth expiry, local storage unavailable/quota, malformed/stale recovery records and repeated recovery attempts. Delete local backup only after server confirmation of equivalent content. Recovery actions must be repeat-safe.

**Acceptance:** every interruption point has a deterministic, testable outcome; neither server nor local work is silently overwritten or discarded.

### D3 — Structured Validation and Error Navigation
Separate editor Input validation and Draft Save validation from Phase E's actual Publish operation. Validate approved component/property contracts, required values, typed references, responsive overrides, State configuration, declared dependencies and registered Action/Data Binding references. Provide inline errors plus a consolidated list. Each issue identifies its Component/Property/Page location and navigates/focuses the relevant control. Classify blocking errors and non-blocking warnings explicitly. Failed validation preserves existing server Draft and current local input.

**Acceptance:** server is authoritative; inline and consolidated results agree; navigation reaches the correct control; issues clear only after correction; invalid saves never partially replace a Draft.

### D4 — Live Preview and Full Preview
Live Preview uses current in-memory content including unsaved changes. Full Preview uses latest server-confirmed Draft and exposes its revision/source. Stale responses cannot masquerade as the latest revision. Desktop/Tablet/Mobile switch the same responsive Page without mutation. Preview uses approved renderer, State and Data Binding contracts. Side-effecting Actions are simulated, disabled or isolated in a separately approved test context; Preview cannot mutate Production data. Preview failures cannot alter Draft or Published state.

**Acceptance:** unsaved edits appear only in Live Preview; Full Preview matches the exact confirmed revision; viewport changes are non-mutating; Production mutations are impossible from Preview.

### D5 — Concurrency, Transaction and Failure Resilience
Test multiple tabs/sessions against the one-Draft-per-Page model. Revision comparison and content update remain atomic. Stale revision and database serialization conflicts become explicit Conflict states. Ambiguous outcomes reconcile against authoritative server content before retry. Duplicate requests must not cause duplicate mutation or revision drift. Cover validation, commit, response and reconnect failures.

**Acceptance:** no lost update, silent last-write-wins, partial write, false Saved state or duplicate mutation under tested concurrency/failure cases.

### D6 — End-to-End Integration and Phase D Exit
Test create → edit nested Components → save → reload → offline recovery → explicit conflict resolution → validation → Live Preview → Full Preview. Verify ADMIN authorization, cross-owner isolation, responsive and keyboard/focus accessibility, and no mutation of Published content, System Pages or canonical vocabulary data. Add unit, API/database integration, concurrency/failure and Chromium acceptance. Require exact-head Push and PR CI to pass.

**Phase D exit gate:** every D0–D6 acceptance item has evidence; Draft and local recovery are durable and conflict-safe; validation is structured and navigable; Preview sources are correct and isolated; no unrelated data or Published content is mutated; exact-head CI passes. Merge and deployment remain separately approval-gated.

### Scope boundary
Phase D does not implement Global Publish/activation, Published Version lifecycle, rollback, Navigation Trigger policy, multi-user collaborative merge, multiple parallel Drafts per Page, arbitrary scripts/network access, existing hard-coded UI editing or new Component types. Phase E owns actual Publish and activation.