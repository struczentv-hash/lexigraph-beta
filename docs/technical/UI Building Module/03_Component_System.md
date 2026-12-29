# 03 — Component System

**Status:** Component model direction approved; detailed schemas are not approved  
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

## 6. States

Components support both:
- **Visual States:** presentation changes such as default, hover, focus, disabled, selected, loading or error where meaningful;
- **Logic States:** behavior/state changes that affect enabled actions, visibility or interaction.

This does not mean every component must implement every state. State availability is component-specific and must be declared by its definition.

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

## 9. Open technical questions

- Exact component schema and serialization format.
- Runtime renderer strategy and compatibility guarantees.
- Component schema evolution and migration.
- Allowed parent/child combinations, if any.
- Undo/Redo transaction boundaries.
- Maximum practical rendering/resource limits.
- How component state is initialized, persisted and reset.
