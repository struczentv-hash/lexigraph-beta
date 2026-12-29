# 05 — Reusable Components

**Status:** Reusable Component product model approved for design  
**Documented by:** The Grand Prophet

## 1. Purpose and scope

Reusable Components let Admin define a composition once and instantiate it in multiple Pages. The Reusable Components Library is central and shared across Lexigraph, not scoped to an individual Page.

A Reusable Definition may contain:
- regular Component Instances;
- other Reusable Component Instances;
- nested reusable compositions to unlimited depth, subject to cycle prevention.

## 2. Definition and instance identity

Keep these identities separate:

- **Reusable Definition ID:** identifies the shared reusable composition.
- **Component Instance ID:** identifies one placed occurrence in a Page Draft.

A single definition may have many instances, each with its own Draft-scoped instance ID and optional instance-level overrides.

## 3. Shared Definition + Instance-level Override

The approved model is shared Definition plus selective instance overrides.

- Common properties are inherited from the Reusable Definition.
- An instance may override selected properties.
- Removing an override returns that property to the shared definition's inherited value.
- Updating a shared definition may affect all instances that inherit the changed properties.
- Existing instance-level overrides must be preserved when the shared definition changes.

The editor should make inherited versus overridden values understandable. Exact UI presentation remains an implementation detail.

## 4. Nested definitions and cycle prevention

Reusable Components may contain other Reusable Components with unlimited nesting.

The system must reject circular dependency graphs, including:
- A contains A;
- A contains B and B contains A;
- longer cycles such as A → B → C → A.

Cycle validation must consider the complete dependency graph before saving or publishing a definition.

## 5. Synchronization to children

The owner selected a simple explicit synchronization model:
- Admin may choose **Sync to Children** on a parent reusable definition.
- Synchronization updates child instances from the parent definition.
- Existing instance-level overrides are preserved according to the shared-definition/override model.
- Do not introduce elaborate per-instance version pinning or complex version histories for children.

The exact conflict UI for a child instance with a local override on a property changed by the parent remains to be specified. The safe baseline is to preserve the override unless the owner approves a different explicit behavior.

## 6. Lifecycle

Reusable Definitions support:

| State | Behavior |
|---|---|
| Active | Available for new instances and existing instances |
| Archived | Cannot be selected for new instances; existing instances continue functioning |
| Restored | An archived definition can be returned to Active |
| Permanently deleted | Allowed only when no instances remain |

Archiving must not break Pages or existing instances. Permanent deletion must be blocked while references remain.

## 7. Change impact

Because the Library is shared across Lexigraph, changing a reusable definition can affect instances in multiple Pages and Workspaces.

Before a shared change is saved or synchronized, the editor should make its global impact clear. A change must not silently overwrite instance-level overrides.

## 8. Open questions

- Whether definition editing has its own Draft/Publish lifecycle or uses a separate save-and-sync flow.
- How to show the complete impact list before Sync to Children.
- How to handle incompatible child structures after a definition change.
- Whether a definition can be moved between categories or tagged.
- How to handle Page publication when it references an archived definition.

These questions must be resolved before the corresponding implementation scope.
