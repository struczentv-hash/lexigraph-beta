# Building Mode UI Rework Roadmap v0.1 — Versions 2.2.1 and 2.2.2

**Status:** Owner-approved roadmap; Phase 0 temporarily closed  
**Owner decision:** 2 January 2027  
**Documented by:** The Grand Prophet

## 1. Version boundary

This roadmap is a distinct Building Mode UI Rework track. It does not replace or silently rewrite the historical scope of Roadmap 08 (UI Building Module) or Roadmap 10 (Building Module Enhancement — CLA).

- **Building Mode 2.2.1:** contains all product behavior and decisions established before the next owner PDF, as recorded in this document and the 2.2.1 baseline below.
- **Building Mode 2.2.2:** will receive additional design details from the next owner-provided PDF. Features explicitly deferred to 2.2.2 must not be treated as 2.2.1 implementation requirements.
- **Phase 0:** officially and temporarily closed. The known design baseline is sufficient for 2.2.1; the next PDF supports the 2.2.2 design increment.

Approval of this roadmap is not approval to merge, deploy, run production operations, or bypass later owner review gates.

## 2. Approved editor layout

The Editor has exactly three main regions:

1. **Topbar [3]**
2. **Canvas**
3. **Toolbar [1]**

Do not describe the layout as separate Leftbar and Rightbar regions.

### Toolbar [1]

It has two content states:

- **State Comps:** default when the Editor opens; presents component groups and their child components.
- **State Setting Comps:** replaces State Comps after a component is selected; presents settings for the selected component only.

Interaction:
- Selecting a component group reveals its child components.
- Selecting a child component adds it at the center of Canvas, selects it automatically and opens its corresponding settings.
- Left-clicking an existing Canvas component selects it and opens its settings.
- Clicking an empty Canvas area returns Toolbar [1] to State Comps.
- Selecting component B while A is selected switches directly from A's settings to B's settings.

The **Nest** tab is a separate static tab at the far right of Toolbar [1]. It remains visible in both content states and does not scroll away with the component content. Its functional behavior and hierarchy interactions are deferred to 2.2.2; there is no active Nesting mechanism in 2.2.1.

## 3. Component groups and current 2.2.1 scope

The top-level component groups are:

- **BLOCK**
- **Interactive** — contains **BUTTON** and **INPUT**
- **TEXT**
- **IMG**

The corresponding settings component names are BLOCK, BUTTON, INPUT, TEXT and IMG. This grouping does not imply that all detailed properties for every type are already specified.

### 3.1 BLOCK

Temporarily supported shapes:

- Rectangle / Square
- Circle / Ellipse

All dimensions use **px**.

| Shape | Shape-specific properties |
|---|---|
| Rectangle / Square | W (width), L (length), Rounded |
| Circle / Ellipse | Rx (horizontal radius), Ry (vertical radius) |

Shared BLOCK appearance properties:
- Fill Color
- Stroke Color
- Stroke Width (adjustable, px)

Rounded applies exclusively to Rectangle/Square. Circle/Ellipse do not expose Rounded because their outlines are already curved.

### 3.2 BUTTON

- Inherits the BLOCK properties.
- BUTTON may become a parent of BLOCK and TEXT in 2.2.2.
- Parent/child behavior is not implemented in 2.2.1.

### 3.3 INPUT

| Property | Meaning |
|---|---|
| Placeholder | Original prompt text shown while the field is empty; it disappears as the user enters text |
| Length | Frame length, px |
| Width | Frame width, px |
| Fill Color | Frame fill |
| Stroke Color | Frame outline color |
| Stroke Width | Adjustable outline thickness, px |

INPUT uses the same Fill/Stroke property model as BLOCK. There is no separate Border ON/OFF model in the current specification.

### 3.4 TEXT and IMG

Their detailed property lists are not yet specified in the 2.2.1 baseline. Further property details are reserved for 2.2.2.

## 4. Canvas and component interaction

- Adding a component through the library places it at the center of Canvas and selects it automatically.
- Freeform positioning is the default.
- Snap is supported and defaults to OFF; its toggle is in Topbar [3].
- Multi-select uses Shift + Click.
- Nesting is not supported in 2.2.1. Dragging a component over a BLOCK does not make it a child.
- Right-clicking a component opens a context menu and does **not** automatically select the right-clicked component.
- The context menu has the same fixed options for component types: Copy, Paste, Duplicate, Delete.
- Copy/Paste does not support multiple components in the current scope.
- Paste with an empty Clipboard has no effect.
- Paste with no selected component places the copied component at the center of Canvas.
- Paste with a selected component places it near that component with a slight offset.
- Duplicate creates a copy near the original with a slight offset, not exactly overlapping it.
- Delete requires no confirmation.

Unspecified details (such as exact offset geometry and context-menu visual placement) must not be invented as owner-approved requirements.

## 5. Topbar [3]

Topbar has two presentation states:

- **Hidden:** only the black bar is shown.
- **Expanded:** the full tool bar is shown and can scroll horizontally.

Known controls:
- Draft Name — editable directly on the Topbar.
- Zoom In / Zoom Out.
- Fit Zoom — resets the camera to show the full Page.
- Save — manual save.
- Undo / Redo.
- Snap toggle — default OFF.
- Layer button.

**Suggest More** is no longer required and is excluded.

### 5.1 Undo / Redo history

Undo/Redo history is retained only for the current working session. As a session becomes longer, older history is progressively discarded. Persistence of history across Editor reloads is not part of the current specification.

### 5.2 Layer behavior

A Layer button exists in Topbar [3], and a basic Layer system is present:

- A component added earlier is in front of a component added later.
- A component added later is behind a component added earlier.
- Layer Settings are not supported in 2.2.1.
- The Layer button's detailed interaction and presentation will be supplied by the owner for 2.2.2.

Do not infer whether the button opens a panel, popup or list.

## 6. Nesting and hierarchy — deferred

There is no Nesting mechanism in 2.2.1.

The future direction that a BLOCK can contain another BLOCK is acknowledged, but it is not a current implementation requirement. Nesting mechanics, parent/child selection, Component Tree, multiple-child nesting, focus behavior, child ordering, Move into/Move out and the future BUTTON parent behavior belong to 2.2.2.

The Nest tab's presence in Toolbar [1] does not mean that Nesting is implemented.

## 7. Draft, persistence and version management — deferred decision

The detailed Editor persistence/version behavior will be calculated after the UI Rework is complete. The following questions are deliberately unresolved in this baseline:

- Whether Save creates a new revision or updates the current Draft.
- Whether Undo/Redo history can be restored after Editor reload.
- Whether Publish must always pass through Preview.
- Whether an older Draft remains independently available after a new Published Version is created.

Do not invent answers or alter the approved Hybrid architecture. The existing Hybrid architecture remains the architectural constraint; these Editor workflow details are deferred.

## 8. Owner-approved development roadmap

The owner approved Roadmap v0.1 with the following phases:

| Phase | Scope | Status |
|---|---|---|
| 0 | Design finalization | Temporarily closed; known 2.2.1 baseline established, next PDF supports 2.2.2 |
| 1 | Architecture and technical foundation | Roadmap phase; implementation status not claimed |
| 2 | Editor shell | Roadmap phase; implementation status not claimed |
| 3 | Component system | Roadmap phase; implementation status not claimed |
| 4 | Canvas interaction | Roadmap phase; implementation status not claimed |
| 5 | Component settings | Roadmap phase; implementation status not claimed |
| 6 | Editor controls | Roadmap phase; implementation status not claimed |
| 7 | Persistence and version management | Roadmap phase; detailed decisions deferred until UI Rework completes |
| 8 | Responsive behavior and polish | Roadmap phase; implementation status not claimed |
| 9 | Integration and QA | Roadmap phase; implementation status not claimed |

The approved roadmap does not itself authorize implementation, PR creation beyond an explicitly requested documentation task, merge or deployment. Each implementation increment must follow the repository startup procedure, documentation-first workflow, one-PR-at-a-time rule and owner approval gates.

## 9. Architecture constraints retained

The previously owner-approved Hybrid architecture remains in force:

- Draft owns an independent clone of the Page component tree and mutable per-instance configuration.
- Published and Draft snapshots do not share mutable component trees or instance configuration.
- Functional Asset Registry definitions and implementation contracts are shared code-owned definitions, not shared mutable Page layout.
- Domain state remains outside persisted Page layout.
- The same registered functional implementation/renderer contract is used for Published rendering and Editor preview, with appropriate interaction policies.
- Preserve exact Page identity, ADMIN authorization, revision safety, transactional/idempotent provisioning and existing user data.
- Do not introduce a migration unless persisted structure actually changes incompatibly; any such migration must be explicit and tested.

## 10. Delivery boundaries

- Documentation first, implementation second.
- Work on one PR at a time.
- Do not claim implementation, CI, merge, deployment or production testing without evidence.
- Do not merge or deploy without explicit owner approval.
- Roadmap 08 and Roadmap 10 remain separate tracks with their own historical status and scope.

**Git attribution:** The Grand Prophet.
