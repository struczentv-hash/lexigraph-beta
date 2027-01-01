# 01 — Architecture and Scope

**Status:** Product direction approved; technical specification baseline for review  
**Documented by:** The Grand Prophet

## 1. Product definition

UI Building Module is an ADMIN-only visual authoring capability within Lexigraph. It lets the Admin compose official Lexigraph Pages from supported UI Components and approved application capabilities.

It is not:
- a separate microsite platform;
- a second frontend application detached from Lexigraph;
- a general-purpose website builder with arbitrary scripts;
- a mechanism for bypassing backend authorization or domain rules.

Entry point: **Admin → Custom Configuration → Building Mode**.

Admin authors on Laptop. The workspace is optimized for that environment while remaining responsive. Admin can preview Desktop, Tablet and Mobile viewports. There are no separate device-specific Page designs.

## 2. Scope evolution

The long-term product direction includes both creating official Pages and, in a later extension, customizing supported existing Lexigraph UI. The current **Lexigraph 2.1** scope is limited to the foundation for building new Pages. Existing UI editing, System Page conversion and Access/UI mutation are explicitly out of scope for 2.1 and will be specified as a separate child version only when the owner requests it.

Admin-created Pages are first-class parts of Lexigraph, not separate microsites. This 2.1 boundary supersedes any broad wording elsewhere that could imply existing-Page editing is included now.

The Admin controls each published Page's exposure mode:
- **Navigation:** exposed as a navigation destination;
- **Page Link:** reachable through links from other Pages;
- **Unlisted:** not exposed in Navigation by default.

Unlisted direct-access semantics are tracked in [The Opened](../../The_Opened.md); do not infer that Unlisted means private or inaccessible.

## 3. Core architectural model

The intended conceptual model is:

- **Page:** first-class Lexigraph content with identity, ownership/management metadata, status, exposure configuration and published content.
- **Draft:** the editable working state of a Page; Draft edits do not change the Published Page.
- **Published Version:** immutable snapshot created by each successful Publish.
- **Component Definition:** a supported building-block type from the Component Library or a Reusable Component Definition.
- **Component Instance:** a placed occurrence of a Component Definition within a Page Draft or reusable definition.
- **Reusable Definition:** a centrally shared component composition that can be instantiated across Pages.
- **Component Instance Override:** selected instance-level values that override inherited values from a Reusable Definition.

These are conceptual boundaries, not approved database tables or Prisma model names. Exact persistence schemas, APIs and storage formats are tracked in [The Opened](../../The_Opened.md) for later technical design and owner review.

## 4. Separation of responsibilities

The design should maintain these logical responsibilities:

1. **Page Management:** Page identity, System Page protection, exposure mode and Page lifecycle.
2. **Building Workspace:** editor shell, Canvas, Layers, Component Library, Properties and preview controls.
3. **Component System:** component definitions, instances, nesting, selection, manipulation and validation.
4. **Draft & Preview:** autosave, recovery, validation feedback and preview rendering.
5. **Data Binding & Actions:** safe connection to approved application data and operations.
6. **Publishing:** immutable version creation, active-version switching and rollback.
7. **Security:** ADMIN authorization, server-side validation, safe rendering and preservation of existing data.

The exact module/package boundaries are not selected in this Phase A baseline.

## 5. Product invariants

- Building Mode is ADMIN-only; hiding UI controls is not an authorization boundary.
- Admin-created Pages are official Lexigraph Pages.
- Draft content is isolated from the currently Published Page.
- Every successful Publish creates an immutable Published Version.
- Publish applies globally to Users immediately after successful activation.
- Failed Publish must leave the currently active Published Version intact.
- Rollback selects a prior Published Version; it does not rewrite historical snapshots.
- Component composition uses supported Components and approved APIs only.
- Arbitrary JavaScript and unrestricted API access are prohibited.
- Existing canonical vocabulary and semantic relationships must not be duplicated or mutated merely to render Page content.
- System Pages require explicit protection against accidental destructive changes.
- Reusable Component Definitions are shared centrally across Lexigraph, not scoped to one Page.

## 6. Phase roadmap

| Phase | Scope | Exit evidence |
|---|---|---|
| A — Architecture & Documentation | Product/technical baseline, boundaries, open questions and document review | Owner-reviewed documentation baseline |
| B — Building Workspace | Canvas, Library, Layers, Properties, viewport preview shell | Editor shell acceptance |
| C — Component System | Component editing, nesting, reusable definitions, states, action composition | Component behavior and editing tests |
| D — Draft & Preview | Autosave, recovery, responsive preview, validation | Draft isolation and preview acceptance |
| E — Global Publishing | Global activation, authorization, failure isolation | Active version remains safe under failures |
| F — Version History & Rollback | Immutable history and rollback | Historical snapshots and rollback acceptance |
| G — Integration & Acceptance | Page/role/API/security/responsive/end-to-end integration | Full acceptance matrix passes |

Dependencies: Phase B precedes meaningful component authoring in C. Draft/Preview in D depends on the editor and component model. Publishing in E depends on a validated Draft. Version History/Rollback in F depends on Published Version records. Phase G validates the integrated system.

## 7. Explicit exclusions

This baseline does not approve:
- implementation or code changes;
- arbitrary scripting, arbitrary network requests or arbitrary SQL;
- new paid services or paid infrastructure;
- changes to canonical vocabulary semantics;
- production schema migrations or data operations;
- production deployment;
- automatic publication of unsaved or invalid Draft content;
- separate Desktop/Tablet/Mobile versions of a Page.

## 8. Open architecture questions

- Persistence representation for Page Drafts and Published Versions.
- How to render a Page schema safely and compatibly.
- Future child-version investigation: how to migrate or wrap existing hard-coded System Pages without disrupting them. This is not a 2.1 implementation task.
- How to identify and version the Component Definition schema.
- How to resolve concurrent Draft edits.
- How to activate a Published Version atomically across application instances.
- How to handle Pages whose component schema becomes unsupported in a later release.

These are design tasks, not reasons to invent architecture in Phase A.

## 10. Future Existing Page Edit Mode — owner clarification (30 December 2026)

The owner clarified a future Edit Mode entry flow, without expanding the current 2.1 Page-building foundation or authorizing implementation.

- An existing Page exposes an **Admin-only Edit Page button/control**. It is hidden from ordinary visitors. “Hidden UI” refers to this control, not to a hidden Page Component.
- Activating the control opens that same Page's **existing Draft** in the shared Building Module editor. It does not create a new Page or mutate Published content directly.
- The original Page UI must remain represented as editable structured assets/Components so the Admin can reposition, resize, restyle, add/remove elements, and adjust supported layout/interaction behavior. A flattened screenshot/render is not an adequate editable source.
- Building Module is the single shared visual editor. Edit Mode is the route/entry mechanism for opening the existing Page Draft, not a separate editor.
- Save remains a Draft operation. Existing Publish semantics are unchanged; Published UI changes only after successful Publish.

This direction applies to Pages with an editable structured asset representation. It does not authorize arbitrary hard-coded React/System Page conversion or mutation. Legacy Page migration/adaptation, System Page protection/locked regions, authorization details and the no-existing-Draft case require separate technical design and owner review. Until a future child version is authorized, the Phase B Edit mode placeholder remains non-functional.

## 10A. Existing Page Edit Mode — current global Hidden UI clarification (31 December 2026)

The earlier interpretation of hidden UI as one Admin-only contextual Edit Page button is superseded. The current direction is:
- Normal UI on every supported Page remains unchanged.
- Each supported Page has Page-specific edit entry points hidden by default.
- One Admin-only global toggle in the Edit Mode menu reveals/hides entry points across all supported Pages.
- Clicking a revealed entry point opens that Page's exact existing editable asset/Draft in the shared Building Module editor.
- Navigation Triggers are independent and are not required.
- A hidden entry point does not make a hard-coded React/System Page editable. The Page-to-editable-asset mapping and supported Page inventory must be verified first.
- PR #197 is merged as a Navigation-Trigger-only baseline, but does not satisfy the clarified global-toggle journey; corrective implementation and acceptance are required.


## 2027-01-01 architecture decision — Hybrid Page assets (Option C)

The owner approved a Hybrid architecture for Existing Page editing. Each Draft owns an independent clone of the Page component tree and mutable component-instance configuration; functional asset type and implementation references resolve through a shared code-owned Functional Asset Registry. The Registry is shared implementation metadata, not shared mutable Page content.

Published and Draft trees/configuration must be isolated. Both normal Published rendering and editor Canvas preview use the same registered implementation and renderer contract, with Published mode enabling normal domain interactions and Editor mode disabling domain mutations while allowing outer layout editing. Existing application/domain state remains external to the persisted Page document. Only serializable layout/presentation configuration is saved.

Draft creation clones the active Published snapshot; existing Drafts reopen unchanged. Draft saves, Preview, immutable Publish snapshots and Rollback retain their existing revision and authorization safeguards. Registry compatibility/versioning must prevent silent reinterpretation of historical Page instances. Vocabulary is implemented first; Graph remains gated until Vocabulary owner review. See technical specification 15, Section 14, for the normative contract.

This is an approved architecture direction, not evidence of implementation or CI completion. It does not authorize production migration, merge or deployment.
