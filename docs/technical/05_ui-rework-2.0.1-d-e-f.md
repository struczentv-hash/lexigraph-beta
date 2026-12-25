# UI Rework 2.0.1 — Phase D/E/F implementation notes

**Status:** Owner-approved implementation scope for PR #136; code implementation pending at documentation commit.
**Date:** 25 December 2026
**Documented by:** The Grand Prophet

## Phase D — Word Workspace
- Two-region layout: compact searchable Word List on the left; selected WordProfile details on the right.
- Search stays above the list. The list must remain narrow and usable at mobile widths.
- Preserve all existing profile and SenseNode actions, examples, fields, loading/empty/error states and Workspace ALL/CUSTOM filtering.
- Profile selection must be race-safe: a late response for an earlier click must not overwrite the latest selection.
- No API/domain/schema changes and no changes to canonical WordProfile identity.

## Phase E — Graph Workspace
- One large graph for the active Workspace; Workspace selector remains the single selector in the global top bar.
- Graph main view contains the canvas, selected-meaning context, Settings control and Focus Mode control.
- Settings opens a full overlay covering the Graph, not a drawer. It contains current graph filters/toggles plus Meaning Bond, Wordform Bond, Directional Attribute and Cluster management.
- Overlay has visible Quit/close control, dialog semantics, keyboard dismissal and restores the Graph context.
- Focus Mode maximizes the graph viewport and keeps a visible exit control.
- Keep endpoint-filtered graph data, existing relationship APIs, shared canonical Cluster edits and global-effect warnings/confirmations.

## Navigation
Display label changes from “Đồ thị” to “Map từ vựng”. Preserve `id: graph`, `landingPage: graph`, page state `graph`, and all routing/API behavior.

## Phase F — Integration and acceptance
- Maintain the approved Hybrid design: Light-first, neutral surfaces, Indigo accent, Dark Mode support.
- Test 320×740, 390×844, 430×932, 768×1024, 1024×768 and 1440×900.
- Check horizontal overflow, clipping, keyboard navigation, visible focus, reduced motion, contrast and overlay focus/close behavior.
- Regression-test navigation role visibility, Word selection/search/actions, Workspace membership filtering, graph relationships, Cluster behavior and Focus Mode.
- Run exact-head CI. Stop after commit and await CI; do not merge or deploy.

## Explicit exclusions
No backend, API, schema, migration, canonical data, AI, Gemini, media provider, quota, retention, production, payment or billing changes. Add, Account, Appearance and Admin internal layouts remain out of scope.
