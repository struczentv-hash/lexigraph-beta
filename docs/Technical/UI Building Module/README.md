# UI Building Module

**Status:** Phase A documentation baseline — proposed for owner review  
**Product direction:** Owner-approved during discussion on 29 December 2026  
**Implementation:** Not authorized by this documentation  
**Documented by:** The Grand Prophet

## Purpose

UI Building Module is an ADMIN-only visual authoring system for building and customizing official Lexigraph Pages. It is part of Lexigraph itself, not a separate microsite or an unrestricted page scripting environment.

Entry point: **Admin → Custom Configuration → Building Mode**.

The Admin authors primarily on a Laptop. The editor adapts to Tablet and Mobile viewports; each Page has one responsive design rather than separate device-specific Page designs.

## Documentation map

| Document | Responsibility |
|---|---|
| [01 — Architecture and Scope](01_Architecture_and_Scope.md) | Product boundaries, architecture principles, phases and terminology |
| [02 — Page Management](02_Page_Management.md) | Official Pages, creation, exposure modes and System Page protection |
| [03 — Component System](03_Component_System.md) | Component instances, nesting, editing and identity |
| [04 — Component Library V1](04_Component_Library_V1.md) | The selected 19-component V1 inventory |
| [05 — Reusable Components](05_Reusable_Components.md) | Shared definitions, instances, overrides, lifecycle and synchronization |
| [06 — Properties and States](06_Properties_and_States.md) | Appearance, Behavior, identification and component states |
| [07 — Responsive Layout](07_Responsive_Layout.md) | Hybrid responsive behavior and breakpoint overrides |
| [08 — Building Workspace](08_Building_Workspace.md) | Layers/Components sidebar, Canvas and Properties Panel |
| [09 — Draft and Preview](09_Draft_and_Preview.md) | Autosave, recovery, Live Preview and Full Preview |
| [10 — Data Binding and Actions](10_Data_Binding_and_Actions.md) | Approved data access and Action composition |
| [11 — Publishing and Rollback](11_Publishing_and_Rollback.md) | Global Publish, immutable versions and rollback |
| [12 — Security and Validation](12_Security_and_Validation.md) | Authorization, validation, failure isolation and integrity |

## Approved product baseline

- Building Mode is ADMIN-only.
- Admin may create new Pages and customize existing Pages. Admin-created Pages are official Lexigraph Pages.
- Each Page can be exposed through Navigation, linked from another Page, or left Unlisted.
- System Pages must be protected against accidental deletion or breakage while allowing explicitly supported customization.
- Component Library V1 contains the 19 components listed in document 04.
- Components support unlimited nesting. Reusable Components use a shared Library across Lexigraph.
- Reusable Definitions support Active and Archived states; archived definitions remain usable by existing instances but cannot be selected for new instances.
- Properties use a hybrid shared/component-specific model. Appearance and Behavior are separate.
- Responsive behavior is automatic by default, with selected Admin overrides at breakpoints.
- Building Workspace uses a shared sidebar with Layers and Components tabs, a central Canvas, and a Properties Panel.
- Multi-select, group operations, Undo/Redo, Copy/Paste, Duplicate, Delete, Drag & Drop, Resize and Reorder are baseline editing capabilities.
- Draft autosaves and can be recovered. Live Preview reflects editor changes; Full Preview uses the latest saved Draft.
- Data Binding and Actions use approved APIs and allowlisted capabilities only. No arbitrary JavaScript or unrestricted API access.
- Publish applies globally immediately. Each Publish creates an immutable Published Version. A failed Publish must not disturb the active version. Rollback is supported.

## Delivery roadmap

1. **Phase A — Architecture & Documentation:** this documentation baseline and owner review.
2. **Phase B — Building Workspace:** Canvas, Component Library, Layers, Properties and Preview surfaces.
3. **Phase C — Component System:** editing operations, nesting, reusable instances, states and action composition.
4. **Phase D — Draft & Preview:** autosave, recovery, responsive preview and validation.
5. **Phase E — Global Publishing:** global activation, authorization, failure handling and active-version protection.
6. **Phase F — Version History & Rollback:** immutable published history and restoration.
7. **Phase G — Integration & Acceptance:** Page integration, role/security checks, responsive behavior and end-to-end acceptance.

## Open design questions

These are intentionally unresolved and must not be silently converted into implementation assumptions:

- Does Unlisted prevent direct URL access, or only remove the Page from Navigation?
- What Page-level access/visibility rules, if any, are required beyond the Navigation/Link/Unlisted exposure mode?
- What exact breakpoint values and per-component responsive override properties are supported?
- Which APIs, data shapes, and operations are allowlisted for Data Binding and Actions?
- What exact validation rules apply to each component and to a complete Page?
- What are the exact customization limits and protected operations for each System Page?
- How should concurrent Admin editing of the same Draft be detected and reconciled?
- What atomic publication mechanism is appropriate for switching the active Published Version?

## Approval and implementation boundary

This document records the current product direction and design baseline. It does not authorize implementation, schema changes, migrations, production data operations, merging or deployment. Each implementation phase requires its own scope review and explicit owner authorization.
