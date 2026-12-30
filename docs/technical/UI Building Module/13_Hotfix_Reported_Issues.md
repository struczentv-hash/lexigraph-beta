# Building Mode — PDF-reported hotfix requirements

**Date:** 30 December 2026  
**Source:** Owner-uploaded `Lỗi.pdf` (5 pages)  
**Status:** HF-01–HF-05 implemented and PR #180 merged. HF#A-1/HF#A-2 remain under corrective verification in PR #182; no production deployment or production test is claimed.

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


## HF#A-1 — Navigation Bar visibility on Building Mode landing page

- The application Navigation Bar remains visible on the Building Mode landing route `/admin/custom-configuration/building-mode`.
- Do not apply the fullscreen editor shell to the entire Building Mode route prefix.
- Hide the application Navigation Bar only while a Draft is actively open in the Draft Editor.
- Returning from the editor restores the regular application shell and Navigation Bar.

## HF#A-2 — Fullscreen Draft Editor and Exit control

- An opened Draft Editor occupies the full viewport (100vw × 100dvh), including the area normally occupied by the application Navigation Bar.
- The editor's own toolbar, Layers/Components, Canvas and Properties Panel remain inside the fullscreen viewport and responsive.
- Provide a clearly labelled **Exit** control in the editor toolbar.
- Exit returns to the Building Mode landing route without deleting the Draft or changing Published Versions.
- Do not conflate the Draft list route with an opened Draft Editor; the fullscreen shell is conditional on an actual active Draft.

### HF#A regression gate

- Confirm the primary Navigation Bar is visible on the Building Mode landing route.
- Open an existing Draft and confirm the primary Navigation Bar is hidden and the editor fills the viewport.
- Confirm Exit returns to the landing route and restores the primary Navigation Bar.
- Confirm Draft content remains available after exiting and reopening.
- Run existing frontend/backend/database checks and Chromium browser acceptance. No production deployment is part of this PR.


### Regression correction after PR #182 CI run #3426

The initial PR #182 Chromium run failed at the previous HF-04 assertion that the Building Mode landing page must cover the Navigation Bar. This assertion is no longer valid after the owner-approved HF#A-1 distinction: landing must show the Navigation Bar; only an actively opened Draft Editor covers it. The browser test is updated to verify both states, Exit restoration, and Draft persistence after reopening. Do not mark either HF#A item verified until exact-head CI passes and the owner confirms the preview behavior.


### PR #182 — CI run #3439 follow-up

The Building Mode Chromium test failed at the Draft reopen persistence check because the selector `.building-layer-tree` matched four nested elements and Playwright strict mode rejected `innerText()`. The test now selects the first/root layer tree. Re-run exact-head CI before considering HF#A verified.


Latest CI run #3446 (head `3e1c947`): frontend/backend/database checks passed. Chromium reached the end of the Building Mode acceptance flow, then timed out trying to click `Custom Configuration` after the second Draft Exit. Root cause: the test assumed the Admin navigation child remains expanded, but `building-mode` is intentionally not part of the Admin navigation group's active-page list, so the Admin group is collapsed when returning to the Building Mode landing route. The Navigation Bar itself was restored; the test omitted the required Admin expansion step. Updated the browser test to click `Admin` first, then `Custom Configuration`. This is a browser-test navigation-precondition correction, not a product navigation-button restoration. Exact-head CI must be rerun; HF#A remains unverified until it passes.
