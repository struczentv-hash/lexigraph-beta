# 05 — Reusable Components

**Status:** Owner-approved snapshot and Custom Variation model (30 December 2026)  
**Documented by:** The Grand Prophet

## 1. Purpose and scope

Reusable Components let Admin save a composition as a Definition and create independent Instances from it. The Library is central and shared across Lexigraph.

A Definition may contain regular Component Instances and other Reusable Component Instances. Nested reusable compositions are supported subject to circular-dependency prevention.

## 2. Definition and Instance

- **Definition:** the saved parent template and source for future Instances.
- **Instance:** an independent snapshot of the Definition at the time it is created.
- **Override/customization:** an edit made to one Instance only. It never writes back to the parent Definition.
- Editing and saving the parent Definition affects only future Instances. Existing Instances remain unchanged.
- Existing Instances must remain functional without requiring the parent Definition to continue existing.

There is no live inherited-property relationship after Instance creation and no propagation of later parent edits into existing Instances.

## 3. Custom Variations

Admin may save a customized child Instance as a **Custom Variation** of its parent Definition.

- A Variation is linked to its parent Definition.
- A Variation is an alternative snapshot/source offered when creating future Instances.
- Saving or editing a Variation does not modify the parent Definition or already-created Instances.
- Admin may rename, edit or delete a Variation independently.
- Variation names are unique within their parent. If a requested name already exists, the system automatically adds a numeric suffix, such as `abCd (2)` or `abCd (3)`.
- When creating a new Instance, Admin may choose the original parent Definition or one of its saved Custom Variations.

## 4. Lifecycle and deletion

Definitions are created and saved. They do not have Archive/Restore states.

- Deleting a Definition is permanent.
- Deleting a parent Definition also deletes all Custom Variations linked to it.
- Existing Instances created from the Definition or its Variations are preserved as independent snapshots and continue functioning.
- After parent deletion, no new Instance can be created from that Definition or its deleted Variations.
- There is no Restore operation.

## 5. Synchronization

**Sync to Children is not part of the product model and must not be implemented.**

Parent edits affect future Instances only. Existing Instances are independent snapshots, so there is no child synchronization or parent/child override conflict resolution during synchronization.

## 6. Nested definitions and cycle prevention

Reusable Components may contain other Reusable Components with unlimited nesting, subject to resource limits.

The system must reject circular dependency graphs, including:
- A contains A;
- A contains B and B contains A;
- longer cycles such as A → B → C → A.

Cycle validation must consider the complete dependency graph before saving a Definition or Variation.

## 7. Open questions

The detailed component property schemas/defaults and state persistence contract remain open in [The Opened](../../The_Opened.md). These do not change the snapshot and Custom Variation lifecycle defined above.
