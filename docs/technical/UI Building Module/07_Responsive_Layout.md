# 07 — Responsive Layout

**Status:** Hybrid responsive direction approved  
**Documented by:** The Grand Prophet

## 1. One responsive Page design

Each Page has one responsive design. Admin does not create separate Desktop, Tablet and Mobile Page variants.

Admin authors primarily on Laptop. The Building Workspace is optimized for laptop editing and adapts to smaller viewports. Admin can preview the Page at Desktop, Tablet and Mobile viewport sizes.

## 2. Hybrid behavior

The approved model is:
- automatic responsive behavior by default;
- Admin may override selected properties at supported breakpoints;
- overrides apply to the relevant property and breakpoint, not to a separate Page copy;
- unspecified properties continue to use automatic/inherited behavior.

This is not a full independent device-design system.

## 3. Layout responsibilities

Layout Components (Section, Container, Column, Row, Grid, Stack and Spacer) provide the structural building blocks. Their exact responsive properties and constraints must be defined individually.

The system should prevent common invalid compositions, including:
- overflow beyond the available viewport;
- contradictory fixed dimensions and constraints;
- impossible Grid/Column sizing;
- content overlap that hides controls;
- breakpoint overrides that leave a component unusable.

## 4. Preview viewports

The preview system must provide at least:
- Desktop;
- Tablet;
- Mobile.

The exact viewport dimensions are not fixed by this baseline. They should be selected and documented during implementation design and must not be represented as the only devices supported.

## 5. Breakpoint policy — open

Exact breakpoint values, names, range boundaries and overrideable properties are tracked in [The Opened](../../The_Opened.md).

Do not hard-code arbitrary breakpoint values as product policy in Phase A. A later specification must define:
- breakpoint names and ranges;
- how values cascade between breakpoints;
- which properties can be overridden;
- reset-to-inherited behavior;
- handling when viewport width changes during editing;
- behavior for intermediate widths.

## 6. Acceptance requirements

- One Page definition renders across Desktop, Tablet and Mobile widths.
- Automatic responsive behavior is the default.
- Explicit overrides are limited to approved properties and breakpoints.
- No separate device-specific Page documents are created.
- Preview resizing does not mutate the Draft unexpectedly.
- Layout remains usable without horizontal overflow or inaccessible controls at supported widths.
