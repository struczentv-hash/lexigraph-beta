# Building Mode — PDF-reported hotfix requirements

**Date:** 30 December 2026  
**Source:** Owner-uploaded `Lỗi.pdf` (5 pages)  
**Status:** Approved hotfix scope; implementation and acceptance pending.



## Building Mode hotfix — PDF-reported HF items (2026-12-30)

The owner directed that the five issues documented in the uploaded `Lỗi.pdf` be fixed before continuing the 2.1 workstream. This hotfix is limited to the Admin Building Mode authoring experience and must not expand the deferred Existing UI Editing scope.

| ID | Reported issue | Required acceptance |
|---|---|---|
| HF-01 | Global Background Image does not cover the Custom Configuration / Building Mode areas; Appearance background/color surfaces remain visible as dark regions. | Global Background Image is the default across the Admin Custom Configuration and Building Mode surfaces. A Page/area override wins locally; without an override the global image is used. Background sizing/positioning covers the intended viewport without uncovered dark gaps, and Appearance color/mode must not paint over the image. |
| HF-02 | Create new draft, Draft and Edit mode are presented as small cards/tabs rather than taskbar-like rows. | Present the three destinations as clear horizontal taskbar rows, matching the supplied PDF reference, with visible labels and active/hover/focus states. Preserve their distinct destinations and existing scope boundaries. |
| HF-03 | Selecting a Building Mode destination replaces content in-place instead of opening a separate Page. | Each destination opens its own routed Page within the existing Lexigraph application. Browser back/forward and direct route refresh work; the Building Mode landing page is not retained behind an in-place content swap. Edit mode remains a placeholder and must not implement Existing UI Editing. |
| HF-04 | The authoring editor occupies only a constrained portion of the application and leaves the main Navigation Bar visible. | The editor route uses the full browser viewport, including the area otherwise occupied by the application Navigation Bar. No inherited max-width/container/padding constrains the editor. Internal editor toolbar and responsive panels remain usable. |
| HF-05 | Components cannot be dragged/repositioned directly on the Draft Canvas. | Pointer drag on a Component moves it directly on Canvas and updates its persisted Draft position. Dragging empty Canvas remains available for Canvas navigation where supported; interactive controls inside Components must not initiate a move. Pointer cancellation, bounds/coordinates, selection and autosave must be handled safely. |

### Scope and non-goals

- Background behavior follows the approved Hybrid decision: Global Background by default, with Page/area-level overrides taking precedence. Do not introduce a second competing background system.
- HF-02 and HF-03 apply to the existing three Building Mode destinations. They do not authorize functional Existing UI Editing.
- HF-04 is a full-viewport authoring shell, not a new domain, microsite, or separate application.
- HF-05 changes only Draft Component layout metadata; it must not mutate canonical vocabulary data or Published Versions. Use the existing Draft persistence/revision safeguards.
- Input and Select runtime functionality is not part of this hotfix; keep their current scope unchanged.
- No production data operation, production configuration change, migration, merge or deployment is authorized by this hotfix instruction.

### Regression gate

Add browser-level coverage for global/local background precedence and coverage; taskbar presentation; distinct routed destinations and browser navigation; full-viewport editor geometry with app navigation hidden; and pointer drag repositioning with saved Draft coordinates. Retain existing API, frontend, database, accessibility/keyboard and Chromium acceptance checks. A fix is not complete merely because unit CI passes.

**Status at documentation time:** Reported issues are recorded as required fixes, not yet marked implemented or verified.
