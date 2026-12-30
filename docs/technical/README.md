# Technical Documentation

Current technical source of truth for the implemented Lexigraph system. Each Markdown file in this folder is indexed once below.

## Core technical documents

- [Architecture](architecture.md) — current application architecture, runtime boundaries, and hosting choices.
- [Database Schema](database_schema.md) — the current Prisma models, enums, relations, indexes, and database-level invariants.
- [Workspace](workspace.md) — Workspace ownership, membership, graph projection, TSV import, and Vocabulary Pack behavior.
- [Spatial Graph](spatial-graph.md) — Workspace-scoped graph layout, physics, camera persistence, and navigation behavior.
- [Availability & Admin](availability-admin.md) — API readiness, Cold Start, Runtime Recovery, Admin PIN, and Review Mode.
- [Media Storage](media-storage.md) — current Neon Object Storage adapter, media lifecycle, quotas, and transfer safeguards.
- [UI](ui.md) — effective visual and interaction rules for Vocabulary and Graph workspaces.

## UI Building Module

- [UI Building Module README](UI%20Building%20Module/README.md) — index and navigation for the Admin Building Mode specification.
- [01 Architecture and Scope](UI%20Building%20Module/01_Architecture_and_Scope.md) — product scope, Page model, boundaries, and design principles.
- [02 Page Management](UI%20Building%20Module/02_Page_Management.md) — official Pages, exposure modes, System Page protection, and Page lifecycle.
- [03 Component System](UI%20Building%20Module/03_Component_System.md) — component instances, composition, nesting, editing, and validation boundaries.
- [04 Component Library V1](UI%20Building%20Module/04_Component_Library_V1.md) — the selected 19-component V1 inventory and component responsibilities.
- [05 Reusable Components](UI%20Building%20Module/05_Reusable_Components.md) — shared Definitions, independent Instance snapshots, Custom Variations and permanent deletion.
- [06 Properties and States](UI%20Building%20Module/06_Properties_and_States.md) — shared/component-specific properties, Appearance, Behavior, and component states.
- [07 Responsive Layout](UI%20Building%20Module/07_Responsive_Layout.md) — responsive defaults, breakpoint overrides, and viewport adaptation.
- [08 Building Workspace](UI%20Building%20Module/08_Building_Workspace.md) — Layers/Components sidebar, Canvas, Properties Panel, and editor interaction model.
- [09 Draft and Preview](UI%20Building%20Module/09_Draft_and_Preview.md) — Draft autosave/recovery, Live Preview, Full Preview, and validation.
- [10 Data Binding and Actions](UI%20Building%20Module/10_Data_Binding_and_Actions.md) — approved API bindings, Action Registry, and safe action composition.
- [11 Publishing and Rollback](UI%20Building%20Module/11_Publishing_and_Rollback.md) — global Publish, immutable Published Versions, failure isolation, and rollback.
- [12 Security and Validation](UI%20Building%20Module/12_Security_and_Validation.md) — Admin authorization, data boundaries, validation, and publishing safeguards.
