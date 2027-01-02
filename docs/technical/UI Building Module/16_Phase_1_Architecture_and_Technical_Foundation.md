# Building Mode UI Rework — Phase 1 Architecture & Technical Foundation

**Status:** Phase 1 audit and technical design prepared; proposed architecture pending owner review  
**Baseline:** `main` at `9e0ae3c6b397ded63b17ee40bfb72b074eefe9b4`  
**Roadmap:** Building Mode UI Rework Detailed Development Roadmap v0.2  
**Version scope:** Building Mode 2.2.1  
**Documented by:** The Grand Prophet

## 1. Purpose and decision boundary

This document records a repository-backed audit of the current Building Mode implementation and proposes a technical foundation for the approved 2.2.1 Editor.

It is the Phase 1 deliverable. It is not a source implementation, database migration, or approval to begin Phase 2.

The owner-approved product constraints remain authoritative:

- The Editor has exactly three main regions: Topbar [3], Canvas and Toolbar [1].
- Toolbar [1] has State Comps and State Setting Comps; the Nest tab stays fixed at its far right.
- Top-level component groups are BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG.
- No Nesting mechanism is implemented in 2.2.1. The Nest tab is present, but hierarchy behavior is deferred to 2.2.2.
- Freeform Canvas placement is the default; Snap defaults OFF.
- BLOCK and INPUT properties must match the 2.2.1 owner-approved baseline.
- The approved Hybrid Page architecture remains mandatory.
- Vocabulary is already implemented as functional Page assets. Its domain behavior and user data must be preserved; Graph remains gated.
- Roadmap 08 and Roadmap 10 (CLA) remain separate tracks.

Any recommendation below that is labelled **Proposed** is a technical recommendation for owner review, not a new approved product decision.

## 2. Repository baseline and evidence

### 2.1 Current repository state

- Latest verified `main`: `9e0ae3c6b397ded63b17ee40bfb72b074eefe9b4`.
- PR #204 — Vocabulary Hybrid functional Page assets: merged.
- PR #205 — Published Vocabulary width/layout hotfix: merged.
- PR #206 — Building Mode 2.2.1 baseline and detailed Roadmap v0.2: merged.
- No other open PR was returned by the repository PR search at the time of this audit.
- PR #206 exact-head pull-request CI run #4234 completed successfully. The merge-commit Push run #4235 was still in progress at the time checked; no conclusion is claimed for that run.

### 2.2 Source files inspected

| Area | Repository file | Current responsibility |
|---|---|---|
| App integration and Page entry points | `src/App.tsx` | Authenticated application shell, Page edit routing, application Page loading and editor mounting |
| Existing Editor | `src/BuildingModeWorkspaceV2.tsx` | Editor state, component library, Layers, Canvas Preview, Properties, history, local recovery, save and publish controls |
| Published renderer | `src/PublishedPage.tsx` | Renders saved Page component trees and Vocabulary functional assets |
| Vocabulary runtime | `src/VocabularyFunctionalRuntime.tsx` | Shared Vocabulary domain state/provider and five functional blocks |
| Building API | `apps/api/src/building/building.controller.ts` | ADMIN-protected Building endpoints |
| Building service | `apps/api/src/building/building.service.ts` | Page/Draft lifecycle, validation, publication, rollback and Application Page provisioning |
| Component property schema | `apps/api/src/building/building-property-schema.ts` | Current code-owned property schemas and validation |
| Functional Page conversion | `apps/api/src/building/application-page-adapter.ts` | Vocabulary functional block definitions, provisioning content and legacy-region conversion |
| Persistence model | `apps/api/prisma/schema.prisma` | Building Page, Draft, Published Version, events and configuration models |

Relevant verification files observed in the current implementation include:
- `apps/api/src/building/building.service.spec.ts`
- `apps/api/src/building/application-page-adapter.spec.ts`
- `apps/api/scripts/verify-building-browser.mjs`
- `src/PublishedPage.spec.tsx`

This is an audit of the files listed above and their current contracts, not a claim that every repository file or every historical test was exhaustively reviewed.

## 3. Current architecture audit

### 3.1 Application integration and access

**Existing implementation:**
- `App.tsx` owns authenticated application navigation and application Page loading.
- Application Page edit entry points resolve an exact Page ID through the protected API before navigating to the shared Building Mode editor.
- `BuildingController` uses `AuthGuard`, `RolesGuard` and class-level `@Roles("ADMIN")`. Building authoring endpoints are ADMIN-only at the backend.
- The Editor's contextual Edit route resolves the Page's existing Draft before opening it.
- Vocabulary and Graph application destinations are loaded through the application Page flow. Vocabulary has the functional Page implementation; Graph remains gated.

**Assessment:** Reuse the authenticated app shell, exact Page resolution, ADMIN backend enforcement and existing editor entry route. The new Editor shell should replace the internal authoring UI, not create a second Page editor or bypass the existing resolver.

### 3.2 Existing Editor composition

**Existing implementation:**
- `BuildingModeWorkspaceV2.tsx` is a single large React module containing Page management, editor state, Canvas Preview, Layers, Component Library, Properties, selection, drag/resize, copy/duplicate/delete, reusable definitions, state configuration, actions, data bindings, Undo/Redo, local recovery, save, publish and version history.
- The active editor layout is a header/tool row plus `building-editor-body`, which contains a left Layers/Components sidebar, central Canvas and right Properties area.
- The current Component Library exposes generic kinds such as Section, Container, Column, Row, Grid, Stack, Text, Heading, Image, Button, Input, Select and other legacy kinds.
- The current Properties area is separate from the Component Library.
- Current Canvas rendering and Published rendering have separate component-rendering switches.

**Mismatch with 2.2.1:** the current sidebar/Canvas/Properties layout is not the approved three-region shell. The old generic library is not the approved 2.2.1 component catalog. The existing file also combines too many independent responsibilities for the new interaction model.

**Proposed direction:** retain the existing Editor route and Page lifecycle, but refactor the Editor presentation into the three approved regions. Extract internal modules around clear responsibilities rather than creating another independent editor:
- Editor shell and state coordinator;
- Topbar [3];
- Toolbar [1] State Comps;
- Toolbar [1] State Setting Comps;
- Canvas viewport and component interaction;
- component catalog and component-specific settings;
- shared component/functional-asset rendering contract.

These are internal code boundaries, not additional visible Editor regions.

### 3.3 Existing component document

**Existing implementation:**
- Page content is stored as JSON with a `schemaVersion` and a root component node.
- A node currently has an ID, type, props, children and optional notes, actions, bindings and state configuration.
- The API validates component IDs, component types, props, responsive overrides, actions, bindings, child arrays and resource limits.
- Current API validation limits the document to 500 nodes and a maximum tree depth of 30.
- The current type allowlist includes generic layout/content types, ApplicationRegion and the five Vocabulary functional types.
- Existing persisted Vocabulary Page content is a structured tree containing five functional blocks and layout nodes.

**Mismatch with 2.2.1:** the current node type names and property schemas do not directly represent the approved BLOCK shape variants and the new INPUT property model. Existing structural types also support user-facing hierarchy operations that are not part of 2.2.1.

**Proposed direction:**
1. Keep stable component-instance IDs and a serializable Page content envelope.
2. Introduce explicit typed definitions for the 2.2.1 component families and their approved properties.
3. Keep the new 2.2.1 catalog restricted to BLOCK, Interactive (BUTTON and INPUT), TEXT and IMG.
4. Keep Vocabulary Functional Assets as protected internal functional assets, not ordinary addable catalog items.
5. Preserve old persisted component types and old Page content during the transition. Do not silently reinterpret, flatten or delete existing nodes.
6. Do not expose Nesting, parent/child creation, grouping or reparenting as 2.2.1 UI operations.
7. Existing persisted child trees must remain readable and renderable until a separately reviewed compatibility/migration plan establishes otherwise.

The last two points distinguish **not offering a new Nesting mechanism** from **destroying or flattening existing persisted structures**. The latter is prohibited.

### 3.4 Component schemas and type registration

**Existing implementation:**
- The component type list is repeated in the Editor's `Kind` type and `kinds` catalog, API `COMPONENTS` allowlist, property schema map, Canvas Preview switch, Published renderer switch and Vocabulary functional runtime dispatch.
- Property schemas are currently supplied by the API and consumed by the Editor. The current generic property model includes layout, appearance, behavior and advanced properties.
- Vocabulary functional block names are separately declared in the API adapter, service validation, Editor types and render/runtime code.

**Architecture gap:** there is no single obvious code-owned registry that is the authoritative source for every component's stable type identity, property contract, renderer and capability restrictions. Duplicated lists can drift.

**Proposed direction — one code-owned Component/Functional Asset Registry contract:**
- Stable type identity.
- Component family/catalog group.
- Property schema and defaults.
- Shape-specific property availability.
- Allowed editor operations/capabilities.
- Rendering implementation or renderer resolver.
- Preview interaction policy.
- Validation contract.
- Compatibility metadata for previously persisted instances.

The registry is code-owned. Page Drafts and Published Versions store component instances and mutable per-instance configuration; they do not store executable implementations or mutable registry definitions.

Do not add a second historical renderer or maintain competing registry versions. Existing compatibility types should be handled by the current renderer/registry contract, not by a separate permanently maintained renderer.

### 3.5 Canvas and interaction

**Existing implementation:**
- Canvas Preview supports selection, multi-selection, drag movement, resize, alignment guides, movement/reordering and other legacy hierarchy operations.
- Position movement currently uses `offsetX` and `offsetY` props and a CSS transform.
- Existing layout nodes use Row, Column, Grid and other flow/container semantics.
- Current operations include moving selected nodes as children, grouping and ungrouping, in addition to copy, paste, duplicate and delete.
- Existing selection state is maintained separately from the persisted content.

**Mismatch with 2.2.1:** the current Canvas operation set exposes hierarchy operations that must not be available in 2.2.1. The existing transform-offset approach is not yet documented as the canonical page-local freeform coordinate contract for the new component families.

**Proposed direction:**
- Keep Canvas camera/zoom/pan and transient selection state outside persisted Page content.
- Keep component position and visual dimensions in Draft-owned per-instance configuration.
- Use one documented page-local coordinate convention for Canvas placement and rendering.
- Keep sibling/layer order deterministic and persisted with the component composition.
- Do not create a new database table for Canvas coordinates merely because the Editor UI changes.
- Before source implementation, select and document whether the existing offset fields can safely serve the 2.2.1 page-local positioning contract or whether a backward-compatible typed layout field is needed.
- Disable/remove 2.2.1 user-facing Nesting, group/ungroup and reparent operations. Do not mutate existing persisted hierarchy as a side effect of hiding those controls.

**Coordinate decision still requiring technical confirmation:** existing `offsetX/offsetY` are transforms, while the new product baseline requires freeform placement. Reusing them is acceptable only if the implementation can prove stable positioning, sizing, ordering and rendering across Editor Preview and Published output. Otherwise introduce a typed, backward-compatible position field in the Page JSON contract. This must be settled before Phase 2/4 implementation, not guessed in the UI.

### 3.6 Draft, Published Version and persistence

**Existing implementation:**
- `BuildingPage` owns one optional one-to-one `BuildingPageDraft`.
- Draft content is stored in PostgreSQL JSONB with a revision number.
- `BuildingPublishedVersion` stores immutable content snapshots and content hashes, with a unique version number per Page.
- `BuildingPublicationEvent` records publish and rollback activation events.
- `BuildingPage.activeVersionNumber` identifies the active Published Version.
- Draft saves use expected-revision checks and update the Draft inside a serializable transaction.
- Publish validates the Draft, creates a new Published Version and updates the active version/event in a serializable transaction.
- Rollback changes the active Published Version while preserving the current Draft.
- The Editor currently performs a debounced automatic save after content changes and also exposes a manual Save now control.
- Current Undo/Redo stacks are in-memory and capped at 100 entries. Local recovery separately stores unsaved content in browser localStorage.

**Mismatch with 2.2.1:** the approved 2.2.1 baseline specifies manual Save. The current automatic save effect must not silently remain as the primary save behavior. Existing local recovery is not the same thing as persisted Undo/Redo history.

**Proposed direction:**
- Reuse the existing Page/Draft/Published Version lifecycle and its API endpoints.
- Save only to the exact Page's Draft.
- Keep Published snapshots immutable and isolated from mutable Draft component configuration.
- Keep expected-revision and transaction safeguards.
- Make the 2.2.1 Save control manual. Local recovery may remain as a separately labelled recovery safeguard, but must not silently save the Draft.
- Keep Undo/Redo history in the current Editor session only and progressively prune older entries, consistent with the approved baseline. The existing 100-entry cap is a possible implementation starting point, not an additional owner-approved requirement.
- Do not decide unresolved post-rework Save revision, Preview-before-Publish or Draft-retention policy in this phase.

### 3.7 Vocabulary Functional Assets and domain state

**Existing implementation:**
- PR #204 provisions a Vocabulary Page with five functional blocks: VocabularyPageTitle, VocabularyWordList, VocabularyAddEditForm, VocabularySelectedWord and VocabularySenseList.
- The API adapter creates the structured Page content and validates the five blocks.
- `VocabularyFunctionalRuntime.tsx` owns shared runtime state such as loaded profiles, search, selection, word form state and sense form state.
- The same `VocabularyFunctionalBlock` implementation is mounted by the ordinary Vocabulary Page and the Building Mode/Published Page flows, with the Editor preview passed a read-only mode.
- The Vocabulary Page is provisioned through the Building service. Legacy ApplicationRegion conversion preserves surrounding tree nodes and uses the existing Page/Draft/Published lifecycle.
- The current runtime exposes create/edit WordProfile and add Sense behavior. Its visible Sense UI does not currently expose the full historical Sense editing/deletion surface.

**Architecture constraints:**
- Keep domain state outside persisted Page layout.
- Keep the same Functional Asset implementation/renderer contract in Published output and Editor preview, with interaction policy appropriate to each context.
- Do not serialize domain records, React component implementations, DOM output or screenshots into Page JSON.
- Do not expose the five protected Vocabulary functional blocks as normal BLOCK/TEXT/IMG catalog items.
- Preserve all current Vocabulary data and workflows. The observed Sense workflow parity gap must be reviewed separately; this Phase 1 audit does not authorize changing Vocabulary domain behavior.
- Graph remains gated until the owner accepts Vocabulary.

### 3.8 Published renderer and preview parity

**Existing implementation:**
- `BuildingModeWorkspaceV2.tsx` contains a Canvas Preview component renderer.
- `PublishedPage.tsx` contains a separate Published renderer.
- Both dispatch on component type and support the five Vocabulary functional types through the shared Vocabulary runtime callback.
- The two outer renderers are separate implementations and can drift in property interpretation or layout behavior.

**Proposed direction:** create one code-owned renderer contract for the current Page component types and Functional Assets. It must support at least:
- Editor Preview mode: visual editing/selection affordances and domain mutations disabled where required.
- Published mode: normal domain interaction.
- The same property resolution, responsive configuration and component type definitions in both modes.

The Editor interaction layer may remain separate from the Published page interaction layer. The visual/component rendering contract and Functional Asset implementation must not fork.

## 4. Current-to-target mapping

| Approved 2.2.1 requirement | Current repository location | Action | Phase 1 finding |
|---|---|---|---|
| Exact three-region Editor | `BuildingModeWorkspaceV2.tsx` | Replace UI composition | Current sidebar + Canvas + Properties layout conflicts |
| Topbar [3] | Existing editor toolbar header | Adapt | Current header contains extra legacy controls and autosave assumptions |
| Toolbar [1] State Comps | Existing Components sidebar | Replace/adapt | Catalog and component-group navigation differ |
| Toolbar [1] State Setting Comps | Existing Properties panel | Replace/adapt | Must become the same Toolbar [1] region's selected-component state |
| Fixed Nest tab, no Nesting | Existing Layers and hierarchy controls | Adapt/remove from 2.2.1 UI | Do not expose hierarchy operations |
| BLOCK shapes/properties | Current generic component/property schema | Implement typed contract | No matching canonical BLOCK shape model exists |
| BUTTON inherits BLOCK properties | Current Button type | Adapt | Current Button schema is generic and does not inherit BLOCK geometry contract |
| INPUT Placeholder/Length/Width/Fill/Stroke | Current Input type | Adapt | Current Input schema is generic and does not match the approved property model |
| TEXT and IMG | Current Text/Heading/Image types | Adapt | Preserve existing persisted types; define the 2.2.1 catalog contract |
| Center insertion and auto-selection | Existing `add` function | Adapt | Current add behavior can insert under a selected container |
| Freeform and Snap OFF | Existing Canvas Preview | Adapt | Existing movement uses transform offsets and has legacy hierarchy behavior |
| Shift + Click multi-select | Existing selection code | Adapt | Current Layers selection accepts Ctrl/Meta/Shift; Canvas also has modifier behavior |
| Context menu operations | Existing management actions | Adapt | Existing copy/paste supports multi-selection and paste-parent behavior |
| Manual Save | Existing save callback/effect | Replace behavior | Existing content effect triggers automatic save after 800ms |
| Session-only Undo/Redo | Existing refs/history | Reuse/adapt | Current stacks are session-local and capped at 100 |
| Basic Layer order | Existing tree order and Layers | Adapt | Current Layers UI is not the approved 2.2.1 Layer-button interaction |
| Draft/Published isolation | API service + Prisma models | Reuse | Existing lifecycle already provides revisioned Draft and immutable Published snapshots |
| Functional Vocabulary Page | Registry/runtime/API adapter | Preserve and integrate | Keep domain state external and functional asset rendering shared |

## 5. Proposed target architecture

### 5.1 Logical layers

```text
App shell / authenticated Page entry
        |
        v
Shared Building Editor route and exact Page resolver
        |
        v
Editor State Coordinator
        |
        +---------------- Topbar [3]
        |
        +---------------- Canvas
        |                    |
        |                    +-- Canvas camera / viewport state
        |                    +-- Component selection / hit testing
        |                    +-- Component instance presentation
        |
        +---------------- Toolbar [1]
                             |
                             +-- State Comps
                             +-- State Setting Comps
                             +-- fixed Nest tab (2.2.1: no hierarchy action)

Shared Component + Functional Asset Registry
        |
        +-- Typed property schemas / validation
        +-- Component renderer contract
        +-- Editor Preview policy
        +-- Published interaction policy
        +-- Compatibility metadata

Draft / Published persistence service
        |
        +-- BuildingPage
        +-- BuildingPageDraft (mutable JSONB + revision)
        +-- BuildingPublishedVersion (immutable JSONB snapshot)
        +-- BuildingPublicationEvent

External application/domain state
        |
        +-- Vocabulary runtime/provider and canonical Word Database
        +-- Other application domains, only when separately approved
```

### 5.2 Editor State Coordinator

**Proposed responsibility:** own transient editor state and coordinate the three visible regions.

State should be separated into:

**Persisted Draft content**
- Page component instances.
- Stable component instance IDs.
- Approved component properties and per-instance visual configuration.
- Component order and any supported responsive configuration.
- No live application domain records or transient UI state.

**Transient Editor session state**
- Selected component ID(s).
- Toolbar [1] current state and selected component group.
- Canvas camera/zoom/pan.
- Current Snap toggle (default OFF).
- Undo/Redo history.
- Clipboard.
- Topbar expanded/hidden presentation state.
- Preview/edit mode and temporary drag/resize state.
- Validation and save status.

Do not serialize transient selection, camera state, open toolbar state, clipboard or Undo/Redo stacks into the Page Draft unless a separate owner decision explicitly requires it.

### 5.3 Component-instance contract

**Proposed compatibility-first direction:**
- Preserve the current Page JSON envelope and stable node identity where possible.
- Add typed 2.2.1 component families and property definitions without changing the relational database model.
- Keep component-specific visual configuration on the Draft-owned instance.
- Keep new 2.2.1 component instances non-nestable in the user-facing Editor.
- Preserve legacy persisted node types and protected Functional Assets until a separately reviewed migration is justified.
- Reject unknown or unsupported new component properties at the API boundary.
- Keep the API as the final authority for validation and ADMIN authorization.

A final serialized shape for BLOCK geometry and freeform position is not yet approved by this document. The coordinate compatibility question in Section 3.5 must be resolved before implementation.

### 5.4 Registry contract

**Proposed single registry responsibilities:**
- Catalog group and visible child component.
- Stable type discriminator.
- Property schema and defaults.
- Shape-dependent property availability.
- Allowed operations (select, move, resize, copy, paste, duplicate, delete).
- Renderer resolution and interaction mode.
- Functional asset protection flags.
- Persisted-content compatibility validation.

The Registry must be code-owned and immutable at runtime. User-authored Page content stores only serializable instance data.

### 5.5 Renderer contract

**Proposed direction:** one current renderer/dispatch contract, shared by Editor Preview and Published rendering. It should resolve:
1. approved ordinary 2.2.1 components;
2. protected Vocabulary Functional Assets;
3. legacy persisted component types needed for backward compatibility.

Mode-specific behavior is supplied through a narrow policy/context:
- Editor Preview can show selection/editing affordances and disable domain mutations.
- Published rendering provides normal application interactions.
- Functional Assets use the same implementation and external domain state in both modes.

Do not introduce parallel historical renderers. Do not convert React/DOM/screenshot output into persisted components.

## 6. Persistence and migration assessment

### 6.1 Database model

The current Prisma models already represent the approved Hybrid lifecycle:
- one Page has at most one Draft;
- Draft content is JSONB and has an optimistic revision;
- Published Versions are immutable JSONB snapshots;
- publication events record activation and rollback;
- active Published Version is stored on the Page.

**Recommendation:** no database migration is currently justified by the 2.2.1 UI redesign alone. A visual Editor rework should not alter Page/Draft/Published relations.

### 6.2 Page JSON compatibility

A code-level component schema update may be needed for new type discriminators and properties. That is not automatically a database migration.

Before implementation:
- verify whether the existing `schemaVersion: 1` envelope can safely represent the new typed component families;
- define backward-compatible API validation for existing persisted nodes;
- prove that old Vocabulary and custom Page snapshots still render;
- add an explicit migration only if the persisted structure changes incompatibly;
- if schemaVersion changes, provide a tested transactional migration that preserves Page IDs, Draft revision semantics, component IDs where possible, and all Published history.

Never rewrite production Draft or Published JSON as part of a frontend-only refactor.

### 6.3 Legacy hierarchy compatibility

No Nesting UI in 2.2.1 does not permit flattening existing Page trees. Existing legacy child structures and functional Page layouts must remain intact and render correctly. The new UI must not offer new hierarchy operations until 2.2.2.

## 7. Security, authorization and data integrity

Retain the current security boundary:
- Building authoring API routes remain protected by authentication and ADMIN role enforcement.
- Frontend visibility is not an authorization boundary.
- Every read/write continues to resolve the exact Page identity.
- Draft save requires expected revision and preserves conflict handling.
- Published snapshots are never mutated by Draft edits.
- Publish and rollback remain explicit service operations.
- Functional application/domain state remains outside serialized Page layout.
- Functional Assets cannot be used to bypass domain authorization or expose privileged data.
- Do not add arbitrary JavaScript, raw HTML, arbitrary API endpoints or unrestricted network access to component configuration.

## 8. Test and verification strategy

Phase 1 defines the verification surface; later phases implement and execute the corresponding tests.

| Layer | Required coverage |
|---|---|
| Registry/schema | Every approved type is registered once; BLOCK shape-specific settings; BUTTON inheritance; INPUT property contract; unsupported properties rejected |
| Component instances | Stable IDs; property validation; no unintended child creation; legacy content compatibility |
| Canvas | Center insertion; selection; Shift + Click; freeform movement; Snap default OFF; right-click/context-menu contract; no Nesting |
| Toolbar [1] | State Comps default; selected component settings; direct selection switch; empty Canvas reset; fixed Nest tab |
| Topbar [3] | Hidden/Expanded; editable Draft Name; zoom/fit; manual Save; session-only bounded Undo/Redo; Snap toggle; basic Layer order |
| Renderer | Editor Preview and Published output use the same component interpretation; responsive and property parity |
| Functional Assets | Vocabulary runtime shared; Editor domain-read-only; Published normal behavior; protected blocks not addable/deletable/duplicable |
| API/persistence | ADMIN authorization; exact Page identity; Draft revision conflict; immutable Published snapshots; transaction safety |
| Browser acceptance | Laptop, Tablet and Phone; three-region layout; Toolbar transitions; component add/select/settings; save and reload behavior |

Existing test files provide useful starting points, but Phase 9 must add or update exact acceptance coverage for the new 2.2.1 interaction contract.

## 9. Implementation sequence and boundaries

The following is the proposed reuse/replace map for the remaining phases:

| Phase | Main implementation boundary |
|---|---|
| 2 — Editor Shell | Refactor Editor composition into Topbar [3], Canvas and Toolbar [1] |
| 3 — Component System | Add typed 2.2.1 component definitions and registry/catalog |
| 4 — Canvas Interaction | Implement approved non-nesting Canvas interactions and context menu |
| 5 — Component Settings | Bind selected component to Toolbar [1] State Setting Comps |
| 6 — Editor Controls | Implement approved Topbar controls, manual Save and basic Layer order |
| 7 — Persistence | Integrate the new instance contract with the existing Draft/Published lifecycle |
| 8 — Responsive | Adapt the three regions without adding new visible regions or inventing breakpoints |
| 9 — Integration & QA | Verify parity, security, data preservation and complete browser acceptance |

No implementation should begin until the owner has reviewed the Phase 1 architecture and accepted or corrected the proposed technical direction.

## 10. Open technical questions for owner review

These questions are limited to architecture/implementation choices that cannot be safely inferred from the approved product baseline:

1. **Freeform coordinate representation:** may the implementation define a page-local `x/y` coordinate contract, or must it reuse and preserve the existing `offsetX/offsetY` properties? Recommendation: use an explicit, documented page-local position contract if transform offsets cannot provide stable Canvas placement and Published parity.
2. **Legacy component compatibility:** recommendation is to keep legacy persisted types renderable and validated but hide them from the 2.2.1 addable catalog. Confirm this compatibility-only treatment rather than destructively converting existing Pages.
3. **Page JSON schema version:** recommendation is to retain the current JSON envelope/schemaVersion 1 if typed new components can be added backward-compatibly. Only move to a new version if the persisted structure itself must change.
4. **Shared renderer scope:** recommendation is to unify component dispatch/render interpretation for Editor Preview and Published output while keeping editor interaction controls separate. Confirm this as an internal architecture choice.

No question above changes the owner-approved visible UI or adds a 2.2.1 feature. The owner may approve the recommendations, request changes, or defer any item.

## 11. Phase 1 completion criteria

Phase 1 can be considered complete when:
- current implementation and source ownership are mapped;
- reuse/adapt/replace boundaries are documented;
- the proposed component/registry/renderer architecture is reviewed;
- coordinate and legacy compatibility decisions are resolved sufficiently for Phase 2/3 implementation;
- Page/Draft/Published preservation and security constraints are explicit;
- relevant tests and acceptance coverage are mapped;
- owner accepts the technical design.

**Current status:** Audit and proposed technical design are documented. Owner review is pending. No source implementation, schema change, migration, test execution, merge or deployment is claimed by this document.

**Git attribution:** The Grand Prophet.
