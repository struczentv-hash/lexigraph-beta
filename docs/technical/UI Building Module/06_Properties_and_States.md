# 06 — Properties and States

**Status:** OPEN-037 and OPEN-039 design contracts resolved on 30 December 2026; implementation acceptance remains in progress  
**Documented by:** The Grand Prophet

## 1. Properties Panel model

The approved model is hybrid:
- shared Properties are available wherever their meaning applies;
- Component-specific Properties are shown only for Component types that support them;
- Appearance and Behavior are configured on the same Component;
- Notes & Identification is a shared section for Component Instances.

Do not force every Component to expose every Property group.

## 2. Notes & Identification

For each Component Instance:
- Admin may assign a unique identifier within the current Draft;
- Admin may write descriptive Notes;
- Notes are inert text and cannot execute or override configured Behavior;
- duplicate IDs within the same Draft are rejected or explicitly resolved;
- the same ID may be reused in another Draft;
- Reusable Definitions have separate Definition IDs.

## 3. Unified Property Schema System — OPEN-037

One Unified Property Schema System serves both shared and Component-specific Properties. These remain functionally classified but use the same schema infrastructure.

### Supported data types

Primitive types:
- String
- Number
- Boolean
- Color
- Enum
- Array
- Object

Specialized Reference types:
- Image Reference
- Action Reference
- Data Binding Reference
- Component Reference

Each Reference must be validated against the owning subsystem. A reference is not an arbitrary URL, script or unvalidated identifier.

### Defaults

Use Hybrid Defaults:
- The system supplies initial defaults.
- Admin may configure defaults for a Component type.
- A Reusable Definition may store its own Property values; new Instances inherit those values at creation.
- Existing Instances remain independent snapshots and are not silently rewritten by later Definition edits.

### Validation lifecycle

Property validation occurs at three stages:
1. **Input Validation:** provide immediate feedback while Admin edits a value.
2. **Save Validation:** reject invalid Draft persistence while identifying the affected Component and Property.
3. **Publish Validation:** validate the complete candidate snapshot; blocking errors prevent publication.

Errors must identify the Component and Property that caused the failure. A consolidated validation list may link to the affected editor location.

### Responsive values

Responsive values cascade in this order:

`Desktop → Tablet → Mobile`

- Tablet inherits Desktop when it has no explicit override.
- Mobile inherits Tablet when it has no explicit override; otherwise it inherits the nearest applicable larger breakpoint value.
- An override at a breakpoint applies at that breakpoint and smaller breakpoints unless a smaller breakpoint has its own override.
- Resetting an override restores inherited behavior; it does not copy a value into another breakpoint.

### Units and constraints

Constraints are declared per Property rather than assumed globally. A Property schema may specify supported units, Min, Max, Step, and valid special values. The UI must not offer units or values unsupported by that Property.

### Conditional Properties

Structured conditions may control Property visibility and editability using supported Property values or Component States. Arbitrary JavaScript is prohibited.

### Property dependencies

Dependencies must be explicitly declared in the schema. Changing one Property must not silently overwrite another. When a dependency would create an incompatible value or conflict, surface the conflict and require a valid resolution or reject the change.

### Read-only and system-managed Properties

Properties may be marked read-only or system-managed. The frontend must respect these flags, but backend authorization and validation are the final authority. A client cannot make a protected Property writable.

### Schema versioning and compatibility

Property schemas are versioned. A schema update must provide a compatibility or migration path for stored Draft and reusable-definition data. No silent data loss or silent semantic reinterpretation is permitted. Existing Published Version snapshots remain immutable and continue to render against their recorded schema/runtime compatibility contract.

## 4. Unified State System

The owner selected one Unified State System. A State may define:
- visual properties that determine how the Component appears;
- logical behavior that determines what the Component does or permits;
- both visual properties and logical behavior.

Do not create separate Visual State and Logic State subsystems.

### Built-in States

The built-in set is exactly:
- `Normal`
- `Hover`
- `Loading`
- `Disabled`
- `Error`

Do not add further built-in States without explicit Owner approval. Not every Component supports every State; the Component definition declares its supported States and capabilities.

### Custom State Definitions

V1 supports Admin-defined Custom State Definitions with configurable names and structured activation conditions.

The approved scope is **Hybrid**:
- **Shared State Definitions** may be reused by multiple Component types.
- **Component-specific State Definitions** may be declared for an individual Component type.

A shared State Definition does not force every Component to support it. Each Component type explicitly declares compatibility.

### One active State per Component

Exactly one State may be active on a Component at a time. The Component runtime exposes one active State identifier, never a concurrent set.

Loading already prevents duplicate interaction; the system must not add a simultaneous Disabled State merely to repeat the same interaction lock.

No Admin-configurable State Priority exists. The system owns conflict handling:
- built-in lifecycle States are driven by their owning system events;
- Custom State activation conditions are validated and evaluated through the approved typed condition model;
- when multiple Custom State conditions are simultaneously true, retain the current State only if it remains eligible; otherwise reject the ambiguous transition, fall back to `Normal`, and emit a runtime diagnostic;
- never choose an arbitrary Custom State based on object order or creation time.

This is conflict handling, not an exposed or configurable State Priority system.

### Configured State versus runtime State persistence

Persist in the Page Draft:
- State Definitions and their scope;
- activation-condition configuration;
- per-Component State support and mapping;
- visual and logical Property values belonging to each State.

Include these configurations in the immutable Published Version snapshot on successful Publish.

Do **not** persist the currently active runtime State as durable Page content or shared cross-session state. Active State is transient, client/runtime state scoped to the current Page and current Published Version (or current Draft in the editor/Live Preview).

On Page navigation or re-entry, initialize State from the current Page's own runtime conditions; do not carry the previous Page's active State into the new Page. Reload obtains the latest Published Version. A session that has not reloaded continues using the Published Version it initially loaded.

When a State ends, remove its temporary overrides and resolve the Component from its base configuration plus the one currently active State. State styling or behavior must not leak into later States.

### Conditions, Preview and safety

- Conditions use only Lexigraph-approved data and system-registered/approved external sources, consistent with document 10.
- Conditions are structured and typed; no arbitrary JavaScript, raw SQL, arbitrary URL or unrestricted HTTP.
- Live Preview uses the current editor configuration, including unsaved changes.
- Full Preview uses the latest server-confirmed Draft.
- Preview side effects remain simulated, disabled or safely isolated from Production.
- Invalid or ambiguous conditions must not activate an arbitrary State. Validation/runtime diagnostics identify the affected Component and State.
- State evaluation must prevent infinite transition loops and must not produce backend mutations by itself.

## 5. Reusable Instance behavior

A Reusable Instance is an independent snapshot. Its Properties, Custom State configuration and overrides are customized on that Instance and do not write back to the parent Definition. Parent edits affect future Instances only.

## 6. Accessibility and validation

Property and State validation must cover valid types, allowed ranges, supported values, required fields, responsive constraints, Component compatibility and valid References.

Visual properties must not be the sole carrier of meaning. Interactive Components require appropriate focus, disabled, loading and error presentation where relevant. Component-specific accessibility requirements are part of the component contract and acceptance tests.

## 7. Implementation boundaries

These are design/specification contracts, not a claim that the complete Property or State runtime is implemented. Implementation must preserve immutable Published snapshots, Draft isolation, backend authority, the typed Action/Data Binding boundaries and all existing user data.
