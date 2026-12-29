# 09 — Draft and Preview

**Status:** Draft and Preview direction approved  
**Documented by:** The Grand Prophet

## 1. Draft model

Admin edits a Draft. Draft changes must not alter the currently Published Page.

The approved save behavior is:
- automatic saving (autosave);
- recovery of the current Draft after interruption or return;
- no requirement to preserve every intermediate editing action as a separate Draft revision.

This baseline refers to one recoverable current Draft per Page unless a later owner decision expands the model. Multi-Admin concurrent editing and conflict resolution remain open.

## 2. Autosave and recovery

The implementation must define:
- when edits become eligible for autosave;
- debounce/batching behavior;
- visible save status;
- retry behavior after transient failure;
- how the latest confirmed Draft is recovered;
- how unsaved local edits are handled after reload or network loss.

Do not claim a save succeeded before persistence is confirmed. A failed save must not silently discard the last confirmed Draft.

## 3. Preview modes

The owner selected a hybrid preview model with two distinct modes:

### Live Preview
- reflects editor changes while the Admin is working;
- is intended for quick feedback during editing;
- must not alter the Published Page.

Whether it renders unsaved in-memory changes or the most recently persisted Draft snapshot is a technical detail to define, while preserving the immediate-feedback intent.

### Full Preview
- presents a realistic user-facing view separate from the editor;
- uses the latest saved Draft;
- does not alter the Published UI;
- must clearly indicate that it is a preview, not the live Published Page.

## 4. Responsive Preview

Admin can switch the preview viewport among Desktop, Tablet and Mobile. This previews the same responsive Page definition at different viewport sizes.

The viewport switch must not create separate Page variants or unexpectedly mutate component properties.

## 5. Validation feedback

Draft validation should identify:
- the affected Page or component;
- the exact invalid or missing configuration;
- why it is invalid;
- how the Admin can navigate to the relevant editor control.

Serious validation errors block Publish. Warnings may be displayed without blocking only when the later validation policy explicitly classifies them as non-critical.

## 6. Draft and Published isolation

- Draft edits never modify active Published content.
- Preview must not write production user data.
- Preview actions that would otherwise perform real mutations must be simulated, disabled or safely sandboxed according to an explicit policy.
- Publish is the only operation that activates the Draft for all Users.

## 7. Open questions

- Autosave interval/debounce and save-status vocabulary.
- Offline editing and local recovery boundaries.
- Multi-Admin concurrent Draft editing.
- Exact distinction between unsaved Live Preview and persisted Full Preview.
- Which Actions are simulated or disabled in Preview.
- Validation warning/error taxonomy.
