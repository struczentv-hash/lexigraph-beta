# Future Existing Page Edit Mode Roadmap

**Status:** PROPOSED — planning document only; not owner-approved implementation scope  
**Date:** 31 December 2026  
**Documented by:** The Grand Prophet

## 1. Purpose

Define a safe, incremental path for bringing eligible existing Pages into the UI Building Module's visual editing workflow.

The intended experience is an Admin-only **Edit Page** control on an eligible existing Page. Activating it opens that **same Page's existing Draft** in the shared Building Module editor. The original structured UI/assets must remain editable; the workflow must not create a second editor or directly mutate the Published Page.

This roadmap expands the clarified product direction recorded in PR #184 into proposed design and delivery stages. It does not approve implementation, assign a release version, or expand Lexigraph 2.1.

## 2. Product outcomes

- Admin can identify whether an existing Page is eligible for visual editing.
- The Edit Page control is available only to ADMIN and is not shown to ordinary visitors.
- The control opens the existing Draft belonging to the selected Page, without changing Page identity or selecting another Page's Draft.
- Original supported UI composition remains structured and editable, not flattened into a screenshot or render-only asset.
- Admin can use the existing Building Module Canvas, Layers, Properties and supported interaction tools to reposition, resize, restyle, add/remove Components and adjust layout.
- Draft save, recovery, Preview, Publish and Version History continue to use the established Building Module lifecycle.
- Published visitor-facing content changes only through the existing successful Publish process.

## 3. Non-goals and fixed boundaries

- No work under the current Lexigraph 2.1 Page-building foundation.
- No second editor, parallel asset-authoring system or separate Draft lifecycle.
- No direct editing of the active Published Version.
- No automatic conversion of arbitrary hard-coded React UI or every System Page.
- No weakening of ADMIN authorization, Page access policy, Draft revision checks, Preview isolation or immutable Published Version rules.
- No arbitrary JavaScript, SQL, unrestricted HTTP or unregistered Actions.
- No assumption that a Page without an existing Draft should silently create one.
- No change to autosave, Undo/Redo, Version History, rollback or Publish semantics unless separately designed and approved.

## 4. Design gates before implementation

These topics must be investigated and documented before the affected implementation stage. The roadmap intentionally does not decide them.

1. **Page eligibility and inventory:** classify Admin-authored Building Module Pages, Pages with structured assistant/system-created assets, legacy hard-coded Pages and System Pages. Define the initial supported cohort.
2. **Existing Draft availability:** define the owner-approved behavior when an eligible Page has no Draft, has an invalid Draft, or has a Draft that references unsupported assets.
3. **Asset provenance and compatibility:** determine how original structured assets are represented, versioned, validated and associated with the Page. Define how unsupported or unknown asset types are preserved safely.
4. **System Page protection:** identify protected/locked regions and operations that must remain unavailable. Do not assume all System Pages are editable or entirely immutable.
5. **Authorization:** specify ADMIN checks for the entry point, Page/Draft resolution, editor data APIs and every write operation. Hiding the control is not an authorization boundary.
6. **Legacy adaptation:** decide separately whether any hard-coded Page should be adapted, and if so, define a reversible, non-destructive migration strategy. This is not implied by the Edit Mode clarification.
7. **Recovery and compatibility:** define behavior for unsupported schema versions, missing media, invalid component references, concurrent Draft changes and failed conversion/adaptation.

A gate may result in a narrower supported Page cohort. It must not be bypassed by silently falling back to destructive conversion or render-only editing.

## 5. Proposed delivery phases

### Phase A — Inventory, feasibility and product specification

**Goal:** establish exactly which existing Pages and assets can safely enter the shared editor.

**Work**
- Inspect current Page records, Draft/Published relationships, render paths, component/asset schemas and existing Admin authorization.
- Build a read-only inventory classifying Page and asset types.
- Trace how assistant/system-created UI is stored today and determine whether each supported asset can be edited as structured data.
- Identify unsupported, legacy, protected and locked surfaces.
- Resolve the design gates in Section 4 with explicit owner decisions where product behavior is involved.
- Document the eligible Page cohort, exclusions, failure behavior and compatibility contract.

**Deliverables**
- Existing Page and asset inventory.
- Eligibility matrix and explicit exclusion list.
- Asset provenance/compatibility specification.
- Access-control and no-existing-Draft decision records.
- Updated technical specifications and acceptance criteria.

**Exit gate**
- Every proposed supported Page class has a documented, non-destructive path into the editor.
- Unsupported classes have explicit safe behavior.
- Owner reviews and approves the product-impacting decisions.
- Docs-only PR is reviewed before implementation begins.

### Phase B — Structured asset preservation and compatibility foundation

**Goal:** make supported original UI assets safely editable by the existing Building Module.

**Work**
- Define and implement only the approved structured asset representation/adapter for the eligible cohort.
- Preserve stable Page identity, Component identity, hierarchy, properties, layout, media references and supported interactions.
- Add schema/version compatibility validation and safe handling of unknown or unsupported asset types.
- Ensure adaptation does not rewrite Published snapshots or silently alter existing Drafts.
- Add non-destructive migration/rollback safeguards if a migration is approved.

**Deliverables**
- Versioned structured asset contract or adapter.
- Compatibility and validation layer.
- Preservation tests for hierarchy, properties, layout, media and interactions.
- Explicit migration/recovery plan where migration is required.

**Exit gate**
- Supported source assets round-trip without material loss.
- Unsupported assets are preserved or safely blocked, never silently flattened or discarded.
- Published snapshots and unrelated Pages remain unchanged.
- Ownership, authorization and migration tests pass.

### Phase C — Edit Page entry and same-Page Draft resolution

**Goal:** connect an eligible existing Page to its own existing Draft in the shared editor.

**Work**
- Add the Admin-only Edit Page control to eligible Page surfaces.
- Resolve the Page's existing Draft by authoritative Page identity.
- Open the existing Building Module editor in the correct Page/Draft context.
- Preserve normal application navigation and the editor's existing fullscreen/Exit behavior.
- Enforce ADMIN authorization on the destination and all associated APIs, independent of control visibility.
- Provide clear safe errors for ineligible Pages or unresolved Drafts, following the approved Phase A decisions.

**Deliverables**
- Eligibility-aware Edit Page entry.
- Same-Page Draft resolver and route/context handling.
- Authorization checks and safe failure states.
- Browser tests for Page A → Page A Draft and cross-Page isolation.

**Exit gate**
- The control is absent from visitor UI and non-Admin access is denied server-side.
- Activating Page A's control can never open another Page's Draft.
- No new Page or Draft is created implicitly.
- Published content is not mutated by entry or editor loading.

### Phase D — Shared visual editing integration

**Goal:** make the opened Draft editable using the existing Building Module, not a parallel UI.

**Work**
- Load supported structured assets into the current Canvas and Layers hierarchy.
- Reuse the existing Properties Panel and approved Component Library.
- Support the approved visual operations: reposition, resize, restyle/recolor, add/remove Components, change supported layouts and configure supported interactions.
- Respect locked/protected regions and unsupported asset boundaries from Phase A.
- Preserve selection, hierarchy and responsive behavior across supported editing operations.
- Reuse existing Undo/Redo transaction semantics; verify that each supported operation is reversible and restores exact state.

**Deliverables**
- Existing Page Draft loaded in the shared editor.
- Capability/eligibility-aware editing controls.
- Tests for hierarchy, layout, property, media and interaction preservation.
- Tests for protected/unsupported regions.

**Exit gate**
- Supported edits operate on structured Draft data.
- No second editor or alternate authoring model is introduced.
- Undo/Redo and responsive behavior remain coherent.
- Protected and unsupported content cannot be mutated through UI or API bypasses.

### Phase E — Draft lifecycle, recovery and Preview integration

**Goal:** preserve the established Draft lifecycle for existing Pages.

**Work**
- Reuse revision-checked Draft writes and existing conflict detection.
- Preserve local recovery, offline behavior and bounded autosave retries.
- Keep Live Preview tied to current editor state and Full Preview tied to the latest server-confirmed Draft.
- Ensure Preview actions remain isolated from Production data.
- Verify Version History and rollback behavior without changing existing lifecycle semantics.

**Deliverables**
- Existing Page Draft save/recovery integration.
- Conflict and offline acceptance coverage.
- Preview isolation and Version History regression coverage.

**Exit gate**
- No silent overwrite or discard of concurrent/local work.
- Failed saves preserve the last confirmed Draft and active Published Version.
- Preview cannot mutate Production data.
- Existing Page Draft lifecycle behaves consistently with Admin-authored Pages.

### Phase F — Publish, security and integration acceptance

**Goal:** prove that editing an existing Page cannot bypass the existing publishing or access model.

**Work**
- Reuse the existing Publish validation and immutable Published Version activation.
- Verify successful Publish updates the active version only through the established atomic path.
- Verify failed Publish leaves the active version unchanged.
- Verify Page access rules, Navigation Triggers and Page Links remain independent and enforced.
- Run backend ownership/authorization, migration, concurrency and browser acceptance across supported Page classes.

**Deliverables**
- End-to-end acceptance suite.
- Security and ownership test evidence.
- Publish/rollback regression evidence.
- Updated operational and technical documentation.

**Exit gate**
- ADMIN-only editing is enforced end-to-end.
- USER cannot read or mutate protected Draft/editor APIs.
- Published content changes only after successful Publish.
- No cross-Page Draft access, data loss, access-policy bypass or regression in existing Building Module workflows.
- Exact-head CI passes.

### Phase G — Controlled release and post-release verification

**Goal:** release only the explicitly approved eligible cohort with observable safeguards.

**Work**
- Confirm owner-approved release cohort and deployment plan.
- Confirm backup/recovery and rollback procedures for any approved data adaptation.
- Release behind the approved eligibility/access mechanism where applicable.
- Verify the deployed commit and run production smoke/acceptance checks with authorized test accounts.
- Monitor errors involving asset compatibility, Draft conflicts, Preview and Publish.
- Expand eligibility only through a separately reviewed change.

**Deliverables**
- Approved release checklist.
- Verified deployment identity and production test evidence.
- Post-release issue log and follow-up plan.

**Exit gate**
- Owner explicitly approves deployment.
- Production tests verify the exact deployed build and eligible Page cohort.
- Rollback/recovery path is available and verified.
- No production success is claimed from CI or preview deployment alone.

## 6. Cross-phase acceptance matrix

| Area | Required invariant |
|---|---|
| Page identity | Edit Page opens the Draft for the same Page |
| Authorization | ADMIN-only at UI, route and API layers |
| Asset integrity | Structured supported assets remain editable and lossless |
| Unsupported content | Preserved or safely blocked; never silently discarded |
| Published isolation | Editing and saving never mutate active Published content |
| Draft safety | Revision checks, recovery and conflict behavior remain intact |
| Preview | No unintended Production data mutation |
| Undo/Redo | Supported design mutations restore exact prior/next state |
| Publishing | Only successful existing Publish activates a new immutable version |
| Existing workflows | Admin-authored Page creation/editing remains unaffected |

## 7. Delivery and governance

- This roadmap is **proposed**, not approved implementation scope.
- No release version is assigned. The work remains outside Lexigraph 2.1 until the owner explicitly establishes a future child-version scope.
- Documentation and owner decisions precede implementation.
- Work one PR at a time. Each phase receives its own appropriately scoped PR(s) and acceptance evidence.
- Do not merge, deploy, run production migrations or alter production data without explicit owner approval.
- Do not mark a phase complete based only on code presence; require its documented exit criteria and exact-head CI.
- Preserve Git attribution: **The Grand Prophet**.

## 8. Authoritative references

- [UI Building Module Roadmap](08_ui-building-module.md) — current 2.1 Page-building foundation and its boundary.
- [Owner Decisions](../Owner_Decisions.md) — approved product decisions.
- [Architecture and Scope](../technical/UI%20Building%20Module/01_Architecture_and_Scope.md)
- [Page Management](../technical/UI%20Building%20Module/02_Page_Management.md)
- [Draft and Preview](../technical/UI%20Building%20Module/09_Draft_and_Preview.md)
- [Technical README](../technical/UI%20Building%20Module/README.md)
