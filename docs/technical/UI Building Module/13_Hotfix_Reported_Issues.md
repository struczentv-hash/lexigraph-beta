# Building Mode — PDF-reported hotfix requirements

**Date:** 30 December 2026  
**Source:** Owner-uploaded `Lỗi.pdf` (5 pages)  
**Status:** Implemented on PR #180; exact-head push and PR CI passed. PR remains open/unmerged; no production deployment or production test.

## HF-01 — Background Image coverage and precedence

- The approved Hybrid model uses the existing APPLICATION background as the default across Custom Configuration and Building Mode.
- Existing Page/area PANEL background settings override the global background only in their own area. Without a local image, the global image remains visible.
- Background image fit, position, opacity and blur continue to use the existing Media System settings and signed asset URLs. No new storage provider, upload pathway, quota or billing model is introduced.
- Surface colors must remain translucent enough to reveal the configured background; dark/opaque theme surfaces must not unintentionally cover it.
- Acceptance: test both layers loaded, global-only fallback, local override precedence, and image coverage at desktop and mobile viewports.

## HF-02 — Building Mode destination taskbars

- Replace the three small card/tab controls with full-width horizontal taskbar rows for **Create new draft**, **Draft**, and **Edit mode**.
- Each row has a clear label, supporting description, active state, hover state and keyboard focus indicator.
- Preserve exactly these three destinations and their distinct roles.

## HF-03 — Separate destination Pages

- Each destination uses its own internal application route and renders as a distinct Page, rather than swapping content inside the same Building Mode landing view.
- Direct route refresh and browser back/forward must behave consistently.
- **Edit mode remains a placeholder.** It must not implement Existing UI Editing or mutate protected System Pages.
- No separate domain, microsite, or application shell is created.

## HF-04 — Full-viewport authoring editor

- Building Mode authoring occupies the full browser viewport (100vw × 100dvh), including the area otherwise occupied by the primary Navigation Bar.
- The editor must not inherit the normal page-content max-width, outer padding, topbar, sidebar or card constraints.
- Keep the editor's own toolbar, Layers/Components, Canvas and Properties Panel usable and responsive.

## HF-05 — Direct Canvas drag/reposition

- Admin can drag a Component directly on the Draft Canvas to reposition it.
- Pointer movement previews the position; release commits one X/Y offset change through the existing Draft change/autosave flow.
- Dragging a Component preserves its identity and selection. Dragging a selected Component must not discard an existing multi-selection.
- Interactive descendants (buttons, inputs, selects, textareas, links and contenteditable elements) must retain their native pointer interaction and must not initiate Component movement.
- Pointer cancellation must discard the transient drag preview without committing an unintended offset.
- The operation changes Draft presentation metadata only. It must not mutate canonical vocabulary records or immutable Published Versions.

## Scope boundaries

- No Input/Select runtime expansion; the owner stated this is not currently needed.
- No Existing UI Editing implementation; Edit mode remains a protected placeholder.
- No database migration, production data operation, production configuration change, merge or deployment is authorized by this hotfix.
- Reuse the existing Media System and its authorization, ownership, quota, upload verification and signed-read safeguards.

## Regression gate

Chromium acceptance must verify HF-01 global/local background behavior and coverage; HF-02 taskbar presentation; HF-03 separate route and browser history behavior; HF-04 full viewport with app navigation hidden; and HF-05 direct Canvas drag persistence, selection preservation, interactive-child exclusion and pointer cancellation. Keep all existing frontend, backend, database and browser regression checks.
