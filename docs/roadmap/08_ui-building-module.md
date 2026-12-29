# UI Building Module Roadmap

**Status:** Owner-approved product direction; Phase A documentation is being prepared for review  
**Date:** 29 December 2026  
**Documented by:** The Grand Prophet

## 1. Product goal

Deliver an ADMIN-only Building Mode inside Lexigraph that allows the Admin to create official Pages and customize supported existing Pages using a controlled Component Library and approved application capabilities.

Building Mode entry: **Admin → Custom Configuration → Building Mode**.

## 2. Approved product baseline

- Admin may create new official Pages and customize existing Pages.
- Page exposure is configured as Navigation, Page Link or Unlisted.
- System Pages are protected against accidental deletion or breakage.
- Component Library V1 includes the 19 components specified in `docs/Technical/UI Building Module/04_Component_Library_V1.md`.
- Components support unlimited nesting. Reusable Components are centrally shared across Lexigraph and prevent circular dependencies.
- Reusable Definitions support Active/Archived/Restore lifecycle; permanent deletion requires zero remaining instances.
- Shared Definition + instance-level overrides; explicit Sync to Children; preserve overrides.
- Properties Panel uses a hybrid shared/component-specific model. Appearance and Behavior are separate.
- Responsive behavior is automatic by default, with selected breakpoint overrides. One Page design serves Desktop, Tablet and Mobile.
- Building Workspace uses Layers/Components tabs, central Canvas and Properties Panel.
- V1 editing baseline includes Undo/Redo, Copy/Paste, Duplicate, Delete, Drag & Drop, Move, Resize, Reorder, Multi-select and group operations.
- Draft autosaves and can be recovered. Live Preview reflects editing; Full Preview uses the latest saved Draft.
- Data Binding and Actions use approved APIs and allowlisted capabilities only. No arbitrary JavaScript or unrestricted API access.
- Publish immediately applies globally; every successful Publish creates an immutable Published Version. Publish failure preserves the active version. Rollback is supported.

## 3. Phases and exit criteria

### Phase A — Architecture & Documentation

**Scope**
- Inspect current repository architecture, Pages, navigation, authentication/authorization, rendering, media and existing APIs.
- Document Page Management, Component System, V1 inventory, Reusable Components, Properties/States, Responsive Layout, Building Workspace, Draft/Preview, Data Binding/Actions, Publishing/Rollback, Security/Validation.
- Record unresolved decisions without inventing answers.
- Reconcile project tracking documents.

**Exit criteria**
- Documentation has one clear owner per topic and no contradictory product rules.
- All owner-approved decisions are represented accurately.
- Open questions are explicit and assigned to later design/implementation gates.
- Docs-only PR is available for owner review.
- No source code, schema, migration, production configuration or deployment change.

### Phase B — Building Workspace

**Scope**
- ADMIN-only editor shell.
- Shared Layers/Components sidebar.
- Central Canvas.
- Properties Panel.
- Desktop/Tablet/Mobile preview controls.

**Exit criteria**
- Editor shell works at laptop authoring sizes and adapts to smaller viewports.
- USER cannot access the editor.
- Selection state is consistent across Canvas, Layers and Properties.
- No Published Page is mutated by editor interactions.

### Phase C — Component System

**Scope**
- Implement the 19 V1 component types.
- Component instances, IDs and Notes.
- Editing operations and multi-select/group behavior.
- Unlimited nested components with resource safeguards.
- Reusable Definitions, instances, overrides, archive/restore/delete lifecycle and Sync to Children.
- Visual and Logic States.
- Supported Action composition.

**Exit criteria**
- Component schemas and renderer are validated.
- Draft-scoped IDs remain unique.
- Circular reusable dependencies are rejected.
- Archived definitions remain functional for existing instances.
- Shared changes preserve instance overrides.
- All editing operations are covered by interaction and regression tests.

### Phase D — Draft & Preview

**Scope**
- Draft autosave and recovery.
- Save status and failure recovery.
- Live Preview and Full Preview.
- Responsive preview.
- Component/Page validation feedback.

**Exit criteria**
- Draft survives reload/recovery according to the approved persistence contract.
- Draft changes never alter Published content.
- Full Preview uses the latest saved Draft.
- Unsafe actions are simulated or blocked in Preview.
- Serious validation errors block Publish.

### Phase E — Global Publishing

**Scope**
- Server-side validation and authorization.
- Immutable Published Version creation.
- Immediate global activation.
- Atomic activation and failure handling.
- Protection of the active version.

**Exit criteria**
- Successful Publish activates the new version globally.
- Failed Publish leaves the previous active version intact.
- Every successful Publish has a formal immutable version record.
- USER cannot invoke Publish APIs.

### Phase F — Version History & Rollback

**Scope**
- Published Version history.
- Version inspection/metadata.
- Rollback to prior versions.
- Audit events and active-version reconciliation.

**Exit criteria**
- Historical versions remain immutable.
- Rollback restores the chosen historical content without rewriting it.
- Rollback is auditable.
- Draft content is not silently destroyed by rollback.

### Phase G — Integration & Acceptance

**Scope**
- Integrate Building Mode with supported existing and Admin-created Pages.
- Verify role authorization, API allowlists and ownership boundaries.
- Verify responsive rendering.
- Verify Draft, Preview, Publish, failure handling, version history and rollback.
- Verify System Page protection and existing user-data integrity.

**Exit criteria**
- Full end-to-end acceptance matrix passes.
- No canonical vocabulary or semantic relationship data is duplicated or mutated by UI authoring.
- Security and authorization tests pass.
- Desktop, Tablet and Mobile viewport acceptance passes.
- Owner reviews and explicitly approves release/merge/deployment separately.

## 4. Dependencies

- Phase A must precede implementation.
- Phase B establishes the authoring workspace used by Phase C.
- Phase C establishes the component model used by Phase D.
- Phase D establishes safe Draft/Preview and validation before Phase E.
- Phase E creates the Published Version lifecycle consumed by Phase F.
- Phase G validates the integrated system after preceding capabilities are available.

## 5. Open decisions to resolve before affected implementation

- Direct URL access and audience rules for Unlisted Pages.
- Page-level authorization/access model.
- System Page inventory and per-Page customization locks.
- Page slug/rename, deletion/archive and reference behavior.
- Component schemas, renderer and schema evolution.
- Exact responsive breakpoints and overrideable properties.
- Draft concurrency and recovery details.
- API/Data Binding allowlist and Action Registry contracts.
- Preview behavior for mutating Actions.
- Atomic Publish activation and cache propagation.
- Rollback record semantics and asset retention.

## 6. Delivery and approval gates

- One PR at a time.
- Documentation first, implementation second.
- Every implementation phase requires explicit owner authorization.
- CI must complete and pass on the exact PR head before review is considered complete.
- No merge, production migration, production data operation or deployment without separate explicit owner approval.
- Free-tier/no-payment constraints remain binding. No new paid service, mandatory card, automatic billing or paid fallback.
- Gemini remains disabled unless explicitly approved.
