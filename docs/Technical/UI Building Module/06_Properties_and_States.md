# 06 — Properties and States

**Status:** Hybrid Properties Panel approved  
**Documented by:** The Grand Prophet

## 1. Properties Panel model

The owner selected a hybrid model:
- shared, sensible properties are available consistently where they apply;
- component-specific properties are shown only for components that need them;
- Appearance and Behavior are separate concerns;
- Notes & Identification is a shared section for component instances.

Do not force every component to expose every property section.

## 2. Notes & Identification

For each Component Instance:
- Admin may assign a unique identifier within the current Draft;
- Admin may write descriptive Notes;
- Notes do not execute and do not override configured Behavior;
- duplicate IDs within the same Draft must be rejected or resolved;
- the same ID may be reused in a different Draft;
- reusable definitions have separate Definition IDs.

## 3. Appearance

Appearance configures visual presentation, such as layout, typography, spacing, sizing, borders, colors, images, visibility styling and component-specific visual properties.

This is a conceptual category, not a finalized property inventory. Exact properties must be defined per component and must respect responsive rules and accessibility requirements.

## 4. Behavior

Behavior configures supported interactions and logic, such as:
- action sequences;
- input constraints and value handling;
- approved data bindings;
- state transitions;
- conditional visibility;
- navigation targets.

Behavior must use the approved Action Registry and Data Binding system. It must not accept arbitrary JavaScript, raw SQL or unrestricted API URLs.

## 5. Component States

Two state categories are approved:

### Visual States
Examples include Default, Hover, Focus, Selected, Disabled, Loading and Error where meaningful for a component.

### Logic States
States that affect component behavior, such as whether an action is enabled, whether content is conditionally visible, or whether a control is awaiting a result.

These are examples, not a requirement that every component implements every state. Each component definition declares its supported states and transitions.

## 6. Reusable inheritance

For a reusable instance:
- shared properties inherit from the Reusable Definition;
- selected instance properties may override inherited values;
- removing an override restores inheritance;
- shared changes must preserve instance-level overrides;
- the Properties Panel should distinguish inherited and overridden values.

## 7. Validation and accessibility

Property validation must cover valid types, allowed ranges, supported values, required fields, responsive constraints and component compatibility.

Visual properties must not be the sole carrier of meaning. Interactive components require clear focus, disabled, loading and error presentation where relevant. Exact accessibility criteria and component-specific requirements must be defined before implementation.

## 8. Open questions

- Exact shared property set.
- Exact component-specific property schemas and defaults.
- Which properties are overrideable at Tablet/Mobile breakpoints.
- Which state transitions are supported by each component.
- How state is persisted versus derived at runtime.
