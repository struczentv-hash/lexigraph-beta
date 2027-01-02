> **Version scope notice (2 January 2027):** The three-region Editor layout and interaction contract for Building Mode UI Rework 2.2.1 is defined in [Building Mode UI Rework Roadmap v0.1](../../roadmap/11_building-mode-2.2.1.md). This document's older left-sidebar / central-Canvas / right-Properties-Panel layout and related panel interactions are historical baseline only where they conflict with 2.2.1. The current 2.2.1 layout is exactly Topbar [3], Canvas and Toolbar [1]. Nesting is not implemented in 2.2.1; hierarchy mechanics are deferred to 2.2.2.

# 08 — Building Workspace

**Status:** Workspace composition approved; OPEN-040–044 contracts specified on 30 December 2026  
**Documented by:** The Grand Prophet

## 1. Editor layout

The Building Workspace uses:
- a shared left sidebar;
- a central Canvas;
- a right Properties Panel.

The sidebar has two tabs:
- **Layers:** the current Page component hierarchy and selection structure;
- **Components:** the available Component Library and Reusable Definitions.

The Canvas is the central authoring surface. The Properties Panel edits the selected Component Instance or Page-level settings.

## 2. Laptop-first authoring and responsive editor layout — OPEN-040

Admin authors primarily on Laptop. Page responsiveness and editor-shell responsiveness are separate concerns: this section describes the editor UI only and does not create separate Page designs.

Keep the 56px top toolbar. Use these editor breakpoints:
- **Wide editor (≥1280px):** show the 300px Layers/Components sidebar, flexible Canvas and 320px Properties Panel together.
- **Compact editor (768–1279px):** keep the Canvas visible and dock only one side panel at a time. Layers/Components and Properties are mutually exclusive docked panels; each uses a compact width around 280px. Switching panels preserves its prior state.
- **Narrow editor (<768px):** Canvas occupies the available workspace. Layers/Components or Properties opens as a mutually exclusive full-height overlay; close returns to the same Canvas viewport and selection. Do not stack both panels over the Canvas.

Keep the toolbar at 56px. At narrow widths, retain essential navigation and the current Page context; move secondary commands into an overflow menu instead of shrinking controls until they become unusable. Panel transitions must not reset Draft data, selection, tab state or Canvas viewport.

## 3. Sidebar tab state — OPEN-041

The owner selected **Option A — Preserve**.

Layers and Components maintain independent tab-local state when switching:
- selected row/item within that tab;
- scroll position;
- search/filter query;
- expanded/collapsed tree or library groups;
- other non-document browsing state.

Switching tabs must not reset the inactive tab. Each tab preserves its own browsing selection.

The selected Page Component is still one shared editor selection used by the Canvas and Properties Panel. A Components Library item selection is a library/browsing selection and does not replace the selected Page Component until the Admin actually inserts or applies that item.

## 4. Selection and hierarchy — OPEN-043

V1 supports single-select and multi-select through Layers and Canvas, using standard Ctrl/Cmd-click and Shift-range selection where the surface supports it.

Selection rules:
- Multi-select may include Components from different branches for safe batch operations such as copy, duplicate-in-place, property changes that are compatible, and delete.
- A selected ancestor and one of its descendants must not both remain effective selection roots. When an ancestor is selected, descendant selections are suppressed from the effective operation set. This prevents duplicate or contradictory subtree operations.
- The selection model preserves the actual hierarchy; multi-select does not flatten or rewrite the component tree.

Structural operations have stricter boundaries:
- Group, reorder and move-as-a-set are enabled only when selected Components are compatible siblings with the same immediate parent and the destination accepts them.
- If selected Components come from different parents, keep the selection but disable structural group/reorder operations and explain the constraint inline.
- Batch property editing shows only properties common to all selected Component types. A change applies to all selected items only when the property is supported and the value is valid for each; mixed values are shown as mixed until explicitly changed.
- Grouping is an editor operation over existing Components; it does not add a new V1 Group Component. Use an existing supported Container when an actual wrapper is required.

Every batch operation is one undoable editor transaction. Validation failure must not leave only part of a multi-selection operation applied.

## 5. Canvas navigation — OPEN-042

Canvas navigation is presentation state of the editor, not Page content and not a mutation of Component layout.

### Zoom
- Zoom range: **25%–200%**.
- Zoom is anchored to the pointer position on desktop/trackpad so the content under the pointer remains stable.
- Provide explicit **Zoom In**, **Zoom Out**, **100% Reset** and **Fit Page** controls.
- Fit Page is an explicit action. Opening a Page may use Fit Page once when that Page has no prior editor viewport state; do not repeatedly auto-fit after ordinary edits or panel switches.

### Pan
- Desktop: hold **Space** and drag to pan; middle-mouse drag is an alternative. A normal drag on a Component remains a Component move.
- Empty Canvas drag may pan when no Component hit target is under the pointer.
- Trackpad pinch zooms; supported horizontal/vertical trackpad gestures pan without changing Component positions.
- Mobile/Tablet touch: one-finger drag on empty Canvas pans; dragging a Component moves it; two-finger pinch zooms and simultaneous two-finger translation pans.
- Pointer-count changes during pinch/pan must not cause a viewport jump.

### Keyboard shortcuts
Shortcuts are active only when focus is not inside a text input, editable Property, or other control that owns the keystroke:
- `Space + Drag`: pan Canvas.
- `+` / `-`: zoom in/out.
- `0`: reset to 100%.
- `Shift + 1`: Fit Page.
- `Arrow keys` / `Shift + Arrow` are layout-aware:
  - **Free/absolute positioning:** move the selected Component by 1 editor pixel; with Shift, move by 10 pixels.
  - **Row:** Left/Right moves the Component to the previous/next sibling position in the Row. Up/Down does not change its position because it is perpendicular to the Row's main axis.
  - **Column:** Up/Down moves the Component to the previous/next sibling position in the Column. Left/Right does not change its position because it is perpendicular to the Column's main axis.
  - **Grid:** move the Component to the adjacent valid Grid cell in the requested direction, updating its Grid placement/order rather than assigning free coordinates. If the destination cell is unavailable or invalid, do nothing.
  - For Row, Column and Grid, Shift + Arrow moves/reorders by the next valid sibling/cell step; it does not create pixel offsets.
- `Ctrl/Cmd + Z`: Undo; `Ctrl/Cmd + Shift + Z`: Redo.
- `Esc`: cancel the active drag/transform or close the current transient Canvas tool before clearing selection.

The shortcut map must be discoverable from the editor UI and must not intercept normal text entry or browser/system shortcuts unexpectedly.

## 6. Selection lifecycle — OPEN-044

### Hiding

Hiding a Component does not remove it from the Draft or Layers:
- preserve its selection in Layers and keep its Properties available;
- show a hidden indicator in Layers and a clear hidden-state message in Properties/Canvas context;
- the hidden Component is not rendered in the user-facing Page/Preview;
- descendants hidden by an ancestor remain available through Layers, with the ancestor-hidden relationship indicated.

This allows Admin to inspect and restore hidden content without losing the selection.

### Deleting

After deleting the selected Component:
1. select the next surviving sibling, if one exists;
2. otherwise select the previous surviving sibling;
3. otherwise select the nearest surviving parent;
4. otherwise fall back to Page-level selection.

Deleting a parent removes its descendant subtree as one undoable transaction. Any selected descendants are pruned from the selection before the fallback is chosen.

### Moving outside the current viewport

Moving a selected Component outside the current visible Canvas does not clear the selection or silently change zoom/pan. Keep the selection in Layers and Properties. Provide an explicit **Reveal in Canvas** action that scrolls/pans the viewport to the selected Component without changing its Page layout.

Selecting an offscreen Component from Layers may retain the current viewport; the Admin can invoke Reveal when needed. Moving an item to another valid parent updates its hierarchy location but preserves its identity and selection.

## 7. Editing baseline

V1 includes:
- Add and Delete;
- Drag & Drop and Move;
- Resize;
- Reorder;
- Edit Properties;
- Duplicate;
- Copy/Paste;
- Undo/Redo;
- Multi-select and Group operations.

These are baseline editor capabilities and do not require separate Owner approval one by one. All structural and batch operations obey the hierarchy constraints above.

## 8. Canvas responsibilities

Canvas must:
- render the current Draft composition;
- show selection and editing affordances;
- support component placement and manipulation;
- reflect responsive Page viewport preview;
- communicate invalid or constrained layouts;
- avoid mutating the Published Page while editing;
- keep editor camera/viewport state separate from Page content.

Canvas is an editor surface, not the final user-facing Full Preview.

## 9. Properties Panel responsibilities

The Properties Panel uses the hybrid Property model in document 06. It displays only relevant Property groups for the selected item and distinguishes Appearance from Behavior.

For Reusable Instances it must distinguish snapshot values and instance-level edits. Editing an Instance does not write back to its parent Definition.

## 10. Preview controls

Building Workspace provides:
- Live Preview;
- Full Preview;
- Desktop/Tablet/Mobile Page viewport selection.

Live/Full Preview data sources and safety rules are defined in document 09. Switching Page preview widths must not mutate Draft values except for an explicit breakpoint override action.

## 11. Phase C Canvas & Selection implementation

- Batch property edits expose only keys supported by every selected Component; one batch edit is one undoable Draft transaction. Mixed values are not overwritten until the Admin changes the field.
- Structural multi-selection drag/drop is limited to selection roots sharing one immediate parent. Ancestor/descendant selection roots are normalized, cycles and invalid destinations are rejected, and failed moves leave the tree unchanged.
- Width, height, translation and rotation are typed schema properties and render consistently in the editor and Published Page.
- Arrow-key nudge uses 1px or 10px with Shift and does not intercept text/control focus. Undo/Redo shares the same content snapshot history.

