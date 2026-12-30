# 08 — Building Workspace

**Status:** Workspace composition approved  
**Documented by:** The Grand Prophet

## 1. Editor layout

The owner selected a hybrid Building Workspace with:
- a shared sidebar;
- a central Canvas;
- a Properties Panel.

The sidebar has two tabs:
- **Layers:** the current Page component hierarchy and selection structure;
- **Components:** the available Component Library and reusable definitions.

The Canvas is the central authoring surface. The Properties Panel edits the selected Component Instance or Page-level settings.

## 2. Laptop-first authoring

Admin authors primarily on Laptop. The editor should make the Canvas, hierarchy and properties usable together at laptop widths.

At Tablet and Mobile widths, the workspace itself must adapt responsively. This does not create separate Page designs. The exact editor-panel collapse/stack behavior remains an implementation design item.

## 3. Selection and hierarchy

V1 supports:
- selecting a single component;
- Ctrl/Shift multi-select;
- group operations;
- selecting components through Layers or Canvas;
- reflecting the current selection consistently in Layers, Canvas and Properties.

The editor must preserve clear selection feedback and must distinguish selecting a nested child from selecting its parent.

## 4. Editing baseline

The following are assumed V1 baseline capabilities:
- Undo/Redo;
- Copy/Paste;
- Duplicate;
- Delete;
- Drag & Drop;
- Move;
- Resize;
- Reorder;
- Multi-select;
- Group operations.

Do not ask the owner to approve these ordinary baseline operations individually. Their precise interaction contracts should be specified and tested during Phase B/C.

## 5. Canvas responsibilities

Canvas should:
- render the current Draft composition;
- show selection and editing affordances;
- support component placement and manipulation;
- reflect responsive viewport preview;
- communicate invalid or constrained layouts;
- avoid mutating the Published Page while editing.

Canvas is an editor surface, not itself the final user-facing Full Preview.

## 6. Properties Panel responsibilities

The Properties Panel uses the hybrid model in document 06. It displays only relevant property groups for the selected item and keeps Appearance separate from Behavior.

For reusable instances it must distinguish inherited properties from instance overrides.

## 7. Preview controls

Building Workspace provides access to:
- Live Preview;
- Full Preview;
- Desktop/Tablet/Mobile viewport selection.

The detailed behavior of these modes is specified in document 09.

## 8. Open questions

Building Workspace panel geometry, sidebar state, Canvas navigation, nested multi-select, and selection lifecycle questions are tracked in [The Opened](../../The_Opened.md).


## 9. Phase B workspace shell contract

### Building Mode subnavigation

The Building Mode navigation under Admin → Custom Configuration contains exactly these owner-defined destinations:

- **Create new draft:** authoring/building workspace.
- **Draft:** Draft management area.
- **Edit mode:** mode intended to let Admin leave the Builder flow and edit existing Access settings and UI.

These names and purposes are distinct. This document does not define additional access privileges, persistence rules, or save/publish behavior.

### Editor Shell geometry

- Top toolbar: 56px high.
- Left sidebar: 300px fixed width.
- Central Canvas: flexible remaining width.
- Right Properties Panel: 320px fixed width.
- Canvas workspace background: neutral grey.
- Default Page content frame: 1440×900.
- Default Page background: #FFFFFF.
- Authoring is Laptop-first; smaller viewport adaptations must retain access to the editor's core controls.

### Sidebar

- Tabs: **Layers** and **Components**.
- Layers is the Page hierarchy and selection surface.
- Components is the Component Library browsing surface.
- Phase B establishes the shell, browsing and selection context. Full insertion, nesting, drag/drop and manipulation belong to Phase C.

### Properties Panel

- Tabs: **Content**, **Style**, **Advanced**, **Interactions**.
- With no selected component, show Page-level context or a useful empty state.
- The selected object is the source of truth for the panel context.
- Full component-specific property editing and behavior composition are not implied by the shell.

### Viewport controls

- Provide **Desktop**, **Tablet** and **Mobile** preview choices.
- Viewport switching changes the Canvas preview frame only; it does not create separate Page designs.
- Keep editor controls usable while previewing narrower Page widths.

### Phase boundaries

- Phase B does not implement Draft autosave, recovery, persistence or complete Draft lifecycle management (Phase D).
- Phase B does not implement the full component system, insertion, nesting or manipulation (Phase C).
- The Edit mode destination must not bypass backend authorization or protected System Page rules. Actual Access/UI mutation behavior remains subject to the unresolved policies in [The Opened](../../The_Opened.md).
- No Published Page is mutated by editor-shell interactions.
