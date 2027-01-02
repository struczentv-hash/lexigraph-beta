> **Version scope notice (2 January 2027):** This document contains the earlier Building Mode component-system baseline. For Building Mode UI Rework 2.2.1, the current authoritative product contract is [Building Mode UI Rework Roadmap v0.1](../../roadmap/11_building-mode-2.2.1.md). In particular, the older unlimited-Nesting statement below is **not** a 2.2.1 requirement: no Nesting mechanism is currently implemented or in scope for 2.2.1; Nesting is deferred to 2.2.2. Retain the following material as the earlier component-system baseline where it does not conflict with the newer versioned contract.

# 03 — Component System

**Status:** Component model and OPEN-037/039 contracts documented; implementation acceptance remains in progress  
**Documented by:** The Grand Prophet

## 1. Component role

Components are the supported building blocks used to compose Page layouts and interactions. A Component Definition describes a supported kind of element; a Component Instance is one placed occurrence in a Draft or reusable composition.

A component has separate:
- **Appearance:** how it is presented;
- **Behavior:** what it does and how it responds to supported interactions.

Not every component requires every property group or behavior option.

## 2. Component instances and identity

A Component Instance may have:
- an Admin-defined unique identifier, such as `#A011` or `#H778`;
- Admin-authored Notes describing purpose or intent;
- component-specific Appearance properties;
- component-specific Behavior configuration.

### Instance ID rules

- Instance IDs are unique within a single Draft, not globally.
- The same ID may be reused in another Draft.
- Duplicating an instance must create a new ID or require the Admin to resolve the duplicate.
- Changing an ID must validate uniqueness in the current Draft.
- The ID belongs to the instance in a Draft, not to the reusable Component Library definition.
- A reusable definition has its own separate Definition ID.
- A placed reusable instance still has its own Component Instance ID.

### Notes rules

- Notes are descriptive metadata written by Admin.
- Notes do not execute and cannot change component behavior.
- Behavior Configuration is authoritative for actual behavior.
- Notes should help explain purpose, relationships and intended use during future maintenance or review.

## 3. Nesting

Components may contain other Components with unlimited nesting depth.

The editor and renderer must nevertheless protect against:
- circular reusable-definition dependencies;
- malformed or excessively expensive compositions;
- invalid parent/child combinations;
- inaccessible or contradictory responsive constraints.

Unlimited nesting is a product capability, not permission for unbounded resource consumption. Practical validation and runtime safeguards must be specified.

## 4. Editing operations

The V1 editor baseline includes:
- Add and Delete;
- Drag & Drop and Move;
- Resize;
- Reorder;
- Edit properties;
- Duplicate;
- Copy/Paste;
- Undo/Redo;
- Multi-select using Ctrl/Shift;
- Group operations.

These are assumed baseline editor capabilities and do not require separate product approval one by one. Their exact keyboard mappings, selection semantics and grouping persistence are implementation details to specify in the relevant phase.

## 5. Component Library and supported definitions

The initial Component Library V1 inventory is exactly the 19 selected items in document 04. Do not silently expand that inventory during implementation.

Reusable Components are a separate capability described in document 05. A reusable definition may contain regular components and other reusable definitions, subject to circular-dependency prevention.

## 6. Unified State System

The Component System uses one **Unified State System**. Do not create separate Visual State and Logic State subsystems. A State may contain visual properties, logical behavior, or both.

The five built-in States are exactly:
- `Normal`
- `Hover`
- `Loading`
- `Disabled`
- `Error`

Admin-defined Custom States are also supported. Custom State Definitions use a Hybrid scope: shared Definitions can be reused across Component types, while Component-specific Definitions can be declared where needed. Each Component type declares which built-in and Custom States it supports.

Exactly one State is active on a Component at a time. Loading already blocks duplicate interaction; a second simultaneous Disabled State is not applied. No Admin-configurable State Priority exists. State activation conflicts are handled by the deterministic runtime contract in document 06.

Configured State Definitions, activation conditions and State property values belong to the Component configuration. The currently active runtime State is transient and Page-scoped.

## 7. Behavior configuration

Behavior must be configured through supported controls and the approved Action Registry. Arbitrary JavaScript, arbitrary API endpoints and unrestricted network access are prohibited.

Potential action categories for the Action Registry are documented as a candidate taxonomy in document 10. Exact action inventory and API contracts require later design and owner review.

## 8. Validation

A Component Instance must be validated for:
- valid definition and supported properties;
- valid parent/child relationships;
- unique Draft-scoped ID;
- valid bindings and actions;
- compatible state configuration;
- responsive constraints;
- reusable-definition integrity and absence of cycles.

A complete Page Draft must also pass Page-level validation before Publish.

## 9. Remaining engineering specifications

The State scope and persistence boundary are specified in document 06. Implementation must still define and test the serializable schema/runtime contracts, allowed parent/child composition, Undo/Redo transaction boundaries and practical rendering/resource limits. These are engineering acceptance criteria, not additional Owner questions.


## 2027-01-01 — Functional asset types and version-owned instances (Hybrid)

For Existing Page functional blocks, distinguish the shared code-owned asset definition from each persisted Page component instance:

- The Functional Asset Registry owns stable type identity, renderer/implementation contract, schema, capabilities, validation and compatibility metadata.
- Each Draft/Published Page snapshot owns its own component instance tree and mutable instance configuration, including layout, order, style, responsive overrides and visibility.
- Draft and Published instances must not share mutable objects or nested tree nodes. A Draft is cloned from the active Published snapshot when first created; an existing Draft is reopened as-is.
- A component instance references a compatible registered asset type/version; it does not contain a cloned React implementation or serialized DOM output.
- Functional application state remains external to Page instance configuration. Functional blocks expose existing UI/state boundaries rather than creating duplicate domain stores.

This Hybrid rule supplements the existing Component identity, nesting and serialization contracts. It does not authorize arbitrary code components or alter the ordinary Building Component library. See technical specification 15, Section 14.


## 10. Spatial Canvas placement

The Existing Page editor Canvas uses freeform spatial placement inspired by Canva rather than a rigid sequential stack. Admins can drag a component to a new location and insert it between or around existing components. While dragging, display live alignment guides for edges, centers and alignment with nearby components; provide snapping to useful alignment positions. The guides are visual assistance and must not unexpectedly move unrelated components. Desktop and Mobile placements are independently configurable. Functional block restrictions (no delete/duplicate) remain unchanged.
