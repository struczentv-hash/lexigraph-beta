# 06 — Properties and States

**Status:** Unified State System approved; detailed component schemas remain open  
**Documented by:** The Grand Prophet

## 1. Properties Panel model

The owner selected a hybrid property model:
- shared, sensible properties are available consistently where they apply;
- component-specific properties are shown only for components that need them;
- appearance and behavior may be configured on the same Component;
- Notes & Identification is a shared section for Component Instances.

Do not force every Component to expose every property section.

## 2. Notes & Identification

For each Component Instance:
- Admin may assign a unique identifier within the current Draft;
- Admin may write descriptive Notes;
- Notes are inert text and do not execute or override configured Behavior;
- duplicate IDs within the same Draft must be rejected or resolved;
- the same ID may be reused in a different Draft;
- Reusable Definitions have separate Definition IDs.

## 3. Properties

Properties may describe visual presentation, logical behavior, or both. Examples include layout, typography, spacing, sizing, borders, colors, images, visibility, input constraints, approved data bindings, state conditions and navigation targets.

This is a conceptual category, not a finalized property inventory. Shared and component-specific schemas, defaults, ranges, responsive behavior and validation remain to be specified for each of the 19 V1 component types.

## 4. Unified State System

The owner selected **one unified State System**. Do not create separate Visual State and Logic State subsystems.

A State may contain:
- visual properties that determine how the Component appears;
- logical behavior that determines what the Component does or permits;
- both visual properties and logical behavior.

Examples:
- Hover: visual changes such as background or border.
- Disabled: visual treatment and interaction restriction.
- Loading: loading indicator and prevention of duplicate activation.
- Error: error presentation and associated error behavior.

These examples are illustrative. Not every Component must support every State.

## 5. Built-in and custom States

V1 supports both:
- built-in States supplied by the system;
- custom States created by Admin, with a configurable name and activation condition.

Each Component type must declare which States and capabilities it supports. State conditions and transitions must be validated against the typed runtime/action model. Unsupported or unsafe behavior must be rejected rather than executed as arbitrary code.

## 6. Reusable Instance behavior

A Reusable Instance is an independent snapshot. Its properties and State configuration are customized on that Instance and do not write back to the parent Definition. Parent edits affect future Instances only.

## 7. Validation and accessibility

Property and State validation must cover valid types, allowed ranges, supported values, required fields, responsive constraints and Component compatibility.

Visual properties must not be the sole carrier of meaning. Interactive Components require appropriate focus, disabled, loading and error presentation where relevant. Exact accessibility criteria and component-specific requirements must be defined before implementation.

## 8. Remaining open questions

- Component property schemas and defaults remain open (OPEN-037).
- The exact persistence boundary between configured State definitions/conditions and transient runtime State remains open (OPEN-039).
