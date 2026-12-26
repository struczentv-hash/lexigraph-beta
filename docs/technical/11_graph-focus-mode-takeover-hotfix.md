# Hotfix #142 — Graph Focus Mode takeover and Selected Meaning panel removal

**Date:** 26 December 2026  
**Status:** Owner-directed scope; implementation pending.  
**Base main:** `e21cfb48b00ee89d58f3b51e5321b6d55e936bb8`.

## Owner requirements

### Focus Mode
- Graph takes over the entire viewport, including the app navigation rail and topbar.
- Only the **Exit Focus Mode** button remains visible. Hide page heading/subtitle, Settings, graph toolbar/title, legend and other page chrome.
- Keep graph canvas interactive and full-screen. Exit control remains fixed at top-right and restores the normal app shell.

### Selected Meaning panel
- Remove the existing Selected Meaning / Same Word Connection panel entirely from the Graph page.
- Do not redesign or replace it; owner will provide a separate design later.
- This is strictly a UI removal. Do not delete graph nodes, canonical records, bonds, cluster memberships or any stored data.

## Preserve
Graph rendering and interactions, normal-mode settings overlay, graph filters, bond and cluster management, Workspace filtering/projection, routes and data semantics.

## Exclusions
No backend/API/schema/migration/domain/AI/Gemini/media/storage/payment/billing/production changes.

## Acceptance
1. Focus Mode covers the navigation rail and topbar with no shell leakage.
2. Exit Focus Mode is the only visible app control and restores normal layout.
3. Graph remains interactive and uses the full available viewport.
4. Selected Meaning / Same Word Connection panel is absent in both normal and Focus Mode.
5. No data or relationship mutation; desktop/mobile and keyboard checks pass.
6. Exact-head CI passes. Stop for owner review; do not merge/deploy.
