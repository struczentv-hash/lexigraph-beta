> **Version scope notice (2 January 2027):** This README is the historical UI Building Module baseline for the earlier roadmap. For Building Mode UI Rework 2.2.1, the authoritative product contract is [Roadmap 11](../../roadmap/11_building-mode-2.2.1.md), the detailed phase plan is [Roadmap 12](../../roadmap/12_building-mode-ui-rework-v0.2.md), and the Phase 1 technical audit is [16 — Phase 1 Architecture & Technical Foundation](16_Phase_1_Architecture_and_Technical_Foundation.md). Where this README describes the older 19-component catalog, unlimited nesting, sidebar/Canvas/Properties layout or autosave behavior, retain those statements as historical baseline only; they are not 2.2.1 requirements.

# UI Building Module

**Status:** Phase B and initial C–G slices merged; Hybrid Existing Page editing implementation is in progress in PR #204 (Vocabulary first); full phase acceptance remains incomplete  
**Product direction:** Owner-approved during discussion on 29 December 2026  
**Implementation:** Phase B merged and CI passed; Phases C–E authorized, with technical-contract gates before affected implementation  
**Documented by:** The Grand Prophet

## Purpose

UI Building Module is an ADMIN-only visual authoring system. **Lexigraph 2.1 focuses on the foundation for building new official Lexigraph Pages.** Existing hard-coded Lexigraph UI editing remains outside 2.1. The owner has now clarified the intended future Edit Mode entry: an Admin-only Edit Page control opens that Page's existing Draft in this same visual editor, preserving its structured editable assets. This is future child-version product direction, not current implementation scope or authorization to migrate arbitrary hard-coded/System UI. The module remains part of Lexigraph itself, not a separate microsite or unrestricted scripting environment.

Entry point: **Admin → Custom Configuration → Building Mode**.

The Admin authors primarily on a Laptop. The editor adapts to Tablet and Mobile viewports; each Page has one responsive design rather than separate device-specific Page designs.

## Documentation map

| Document | Responsibility |
|---|---|
| [01 — Architecture and Scope](01_Architecture_and_Scope.md) | Product boundaries, architecture principles, phases and terminology |
| [02 — Page Management](02_Page_Management.md) | Official Pages, creation, exposure modes and System Page protection |
| [03 — Component System](03_Component_System.md) | Component instances, nesting, editing and identity |
| [04 — Component Library V1](04_Component_Library_V1.md) | The selected 19-component V1 inventory |
| [05 — Reusable Components](05_Reusable_Components.md) | Shared Definitions, independent Instance snapshots, Custom Variations and permanent deletion |
| [06 — Properties and States](06_Properties_and_States.md) | Appearance, Behavior, identification and component states |
| [07 — Responsive Layout](07_Responsive_Layout.md) | Hybrid responsive behavior and breakpoint overrides |
| [08 — Building Workspace](08_Building_Workspace.md) | Layers/Components sidebar, Canvas and Properties Panel |
| [09 — Draft and Preview](09_Draft_and_Preview.md) | Autosave, recovery, Live Preview and Full Preview |
| [10 — Data Binding and Actions](10_Data_Binding_and_Actions.md) | Approved data access and Action composition |
| [11 — Publishing and Rollback](11_Publishing_and_Rollback.md) | Global Publish, immutable versions and rollback |
| [12 — Security and Validation](12_Security_and_Validation.md) | Authorization, validation, failure isolation and integrity |

## Approved product baseline

- Building Mode is ADMIN-only.
- Admin may create new official Pages and edit approved Existing Pages through exact Page identity, Hybrid Draft snapshots and registered Functional Assets. Vocabulary is first; Graph awaits Vocabulary acceptance.
- Each Page can be exposed through Navigation, linked from another Page, or left Unlisted.
- Existing System/application Pages may be edited only through the owner-approved stable Functional Asset mapping; arbitrary unstructured System UI remains out of scope.
- Component Library V1 contains the 19 components listed in document 04.
- Components support unlimited nesting. Reusable Components use a shared Library across Lexigraph.
- Reusable Definitions are saved parent templates. Instances are independent snapshots; Custom Variations remain linked to a parent. Parent deletion permanently deletes linked Variations but preserves existing Instances. No Sync to Children or Archive/Restore.
- Properties use a hybrid shared/component-specific model. One Unified State System supports built-in and Admin-defined custom States; a State may contain visual properties, logical behavior, or both.
- Responsive behavior is automatic by default, with selected Admin overrides at breakpoints.
- Building Workspace uses a shared sidebar with Layers and Components tabs, a central Canvas, and a Properties Panel.
- Multi-select, group operations, Undo/Redo, Copy/Paste, Duplicate, Delete, Drag & Drop, Resize and Reorder are baseline editing capabilities.
- Draft autosaves with an 800 ms debounce baseline, bounded retry and conflict-safe recovery. Offline editing is supported with revision checks. Live Preview reflects current editor state; Full Preview uses the latest server-confirmed Draft. Validation appears inline and in a consolidated list.
- Data Binding uses Lexigraph system-approved data and registered/approved external sources only. Actions use a typed Action Registry; Admin does not author JavaScript. Arbitrary URLs and unrestricted API access are prohibited.
- Publish applies globally immediately. Each Publish creates an immutable Published Version. A failed Publish must not disturb the active version. Rollback is supported.

## Delivery roadmap

1. **Phase A — Architecture & Documentation:** this documentation baseline and owner review.
2. **Phase B — Building Workspace:** Canvas, Component Library, Layers, Properties and Preview surfaces.
3. **Phase C — Component System:** editing operations, nesting, reusable instances, states and action composition.
4. **Phase D — Draft & Preview:** autosave, recovery, responsive preview and validation.
5. **Phase E — Global Publishing:** global activation, authorization, failure handling and active-version protection.
6. **Phase F — Version History & Rollback:** immutable published history and restoration for Admin-authored Pages.
7. **Phase G — Integration & Acceptance:** integrate the Page-building foundation, Navigation Triggers, role/security checks, responsive behavior and end-to-end acceptance. Existing Page editing is included only for approved structured Functional Assets; arbitrary hard-coded React/DOM output remains excluded.

## Open design questions

All unresolved product and technical questions are tracked in [The Opened](../../The_Opened.md). Resolve each before the affected implementation phase; do not silently convert uncertainty into an implementation assumption.

## Approval and implementation boundary

Phase B is implemented and merged. The current product stage is **Lexigraph 2.1 — Page-building foundation**. Phases C–G complete and validate this foundation for Admin-authored Pages; they do not include editing existing hard-coded UI. The intended future Edit Mode entry has been clarified: an Admin-only Edit Page control opens the same Page's existing Draft in this shared editor, with its original structured assets preserved for direct visual editing. Vocabulary implementation is underway in PR #204; Graph remains gated pending Vocabulary acceptance. Legacy ApplicationRegion conversion is limited to the approved Vocabulary slot and must preserve surrounding content/history. This authorization does not resolve the open technical contracts or authorize unreviewed architecture. Documentation must precede implementation; resolve affected open decisions before coding. Exact-head CI is required. Merge, production schema migrations/data operations, configuration changes and deployment remain separately gated.


**C–D–E implementation note (30 December 2026):** PR #172 contains the first implementation slice and exact-head CI passed. Full phase acceptance is still in progress; see PR #172 for remaining gaps and release boundaries.


## Current C–D decision status — 30 December 2026

The owner-approved details are authoritative in documents [05 — Reusable Components](05_Reusable_Components.md), [06 — Properties and States](06_Properties_and_States.md), [09 — Draft and Preview](09_Draft_and_Preview.md), and [10 — Data Binding and Actions](10_Data_Binding_and_Actions.md). The complete C–D behavior is not thereby marked implemented. OPEN-037 and OPEN-039 are design-resolved; OPEN-040–044 have documented engineering contracts. Implementation and acceptance remain outstanding where not yet verified.

## Existing Page Edit Mode — current direction

The current owner-approved direction is a global Admin-only Edit Mode toggle that reveals Page-specific hidden edit entry points across supported Pages. Each entry point opens that Page's exact existing editable asset/Draft in this shared editor. Navigation Triggers are not required. A Page must have a verified structured editable-asset mapping; arbitrary hard-coded/System UI is not silently converted. PR #197's Navigation-Trigger-only entry is a merged baseline but does not satisfy this clarified journey. See Roadmap 10 Phase 6 and technical specification 15.


## Existing Page editing architecture — owner-approved Hybrid (1 January 2027)

Existing Page editing uses Option C — Hybrid. Draft and Published versions own independent Page component trees and mutable component-instance configuration. Functional asset type definitions and renderer implementations are resolved from a shared code-owned Functional Asset Registry; registry definitions are not mutable Page content. The normal renderer and editor Canvas preview share the same registered implementation, with different interaction policies. Application/domain state remains external to persisted layout data.

This direction supersedes the former assumption that hard-coded application UI is categorically outside future Existing Page editing, while retaining the rule that arbitrary React/DOM/screenshot output must never be flattened into Building Components. Vocabulary is the first implementation and owner-review gate; Graph remains blocked until Vocabulary is accepted. Full lifecycle, compatibility, provisioning and conversion requirements are specified in technical specification 15.

## Building Mode UI Rework — 2.2.1 / 2.2.2 versioned direction (2 January 2027)

The owner-approved Building Mode UI Rework Roadmap v0.1 is documented separately in [Roadmap 11](../../roadmap/11_building-mode-2.2.1.md). All known decisions before the next owner PDF belong to 2.2.1; the next PDF supports 2.2.2. Phase 0 is temporarily closed.

This is a new versioned UI direction and must not be conflated with the historical Roadmap 08 or Roadmap 10 (CLA). For 2.2.1, the Editor has exactly three regions (Topbar [3], Canvas, Toolbar [1]); no Nesting mechanism exists; Nesting and detailed hierarchy behavior are deferred to 2.2.2. The Roadmap 11 document is authoritative for the current component groups, specified BLOCK/INPUT properties, Canvas interactions, Topbar and Layer behavior, and deferred decisions.

