# Building Mode UI Rework — Phase 3 Component System Design

**Status:** Proposed technical design; awaiting owner review before source implementation  
**Baseline:** `main` at `58a53acb786840f9614e55fa83735a849ed80623`  
**Roadmap:** Building Mode UI Rework Detailed Development Roadmap v0.2  
**Version scope:** Building Mode 2.2.1  
**Documented by:** The Grand Prophet

## 1. Purpose and boundary

This document translates the approved 2.2.1 component contract into a repository-backed implementation proposal for Phase 3. It does not introduce Nesting, new TEXT/IMG properties, new component groups, database migrations, or changes to Vocabulary domain behavior.

The Phase 3 source work remains gated on owner review of the proposed persisted representation and component contracts below.

## 2. Verified repository baseline

- `main`: `58a53acb786840f9614e55fa83735a849ed80623`; this is the merge commit for PR #209.
- PR #208 Editor Shell merged at `b4ce51280fbf2a5894b405a350a227214ad98795`.
- PR #209 Toolbar [1] bottom-position hotfix merged at `58a53acb786840f9614e55fa83735a849ed80623`.
- No open PRs were returned by the GitHub open-PR query at the time of this design.
- `docs/The_Ongoing.md`, `docs/Development_History.md` and Phase 1 technical documentation still contain pre-merge Phase 2 status text. This is a documentation drift to correct in the Phase 3 documentation increment.
- The current Editor shell is in `src/BuildingModeWorkspaceV2.tsx`. It retains the legacy `Kind` union/catalog and legacy component manipulation helpers.
- The API type allowlist is in `apps/api/src/building/building.service.ts`; property contracts/defaults/validation are in `apps/api/src/building/building-property-schema.ts`.
- The Editor Canvas renderer is in `src/BuildingModeWorkspaceV2.tsx`; Published rendering is separately dispatched in `src/PublishedPage.tsx`.
- Existing Page JSON uses `schemaVersion: 1`, stable node IDs, `type`, `props` and `children`. The existing database lifecycle already stores Draft and immutable Published snapshots; no database change is indicated by this proposal.

## 3. Approved product contract

The following are owner-approved and are not proposals:

- Four top-level groups: BLOCK, Interactive, TEXT and IMG.
- Interactive contains BUTTON and INPUT.
- Settings identities: BLOCK, BUTTON, INPUT, TEXT and IMG.
- BLOCK shapes: Rectangle, Square, Circle and Ellipse.
- Rectangle/Square: W, L, Rounded, Fill Color, Stroke Color and adjustable Stroke Width.
- Circle/Ellipse: Rx, Ry, Fill Color, Stroke Color and adjustable Stroke Width. Rounded is not a separate property.
- All dimensions and Stroke Width use px.
- BUTTON inherits BLOCK properties.
- INPUT: Placeholder, Length, Width, Fill Color, Stroke Color and adjustable Stroke Width. Placeholder disappears as the user types.
- TEXT and IMG must not gain unapproved 2.2.1 properties.
- Component instances retain stable identity and consistent add/select/render/configuration behavior.
- No Nesting, parent/child creation, grouping, reparenting or hierarchy UI is introduced in 2.2.1.
- Existing Vocabulary Functional Assets remain protected and are not exposed as ordinary library items.

## 4. Proposed serialized component representation

### 4.1 BLOCK

**Proposal:** introduce one persisted discriminator `Block` with a required `shape` enum:

- `Rectangle`
- `Square`
- `Circle`
- `Ellipse`

Proposed properties:
- Rectangle/Square: `widthPx`, `heightPx`, `roundedPx`, `fillColor`, `strokeColor`, `strokeWidthPx`.
- Circle/Ellipse: `radiusXPx`, `radiusYPx`, `fillColor`, `strokeColor`, `strokeWidthPx`.

The UI may label dimensions W/L and Rx/Ry as approved. The stored keys above are implementation names only. Rectangle/Square should use W/L dimensions; Circle/Ellipse should use Rx/Ry. Square may use one canonical side dimension or equal W/L values; this exact representation needs owner confirmation. Rounded is applicable only to Rectangle/Square.

### 4.2 BUTTON

**Proposal:** retain the existing persisted `Button` discriminator for backward compatibility and add the BLOCK visual geometry properties to its schema. Existing legacy Button properties and Published behavior must remain readable. The 2.2.1 library creates BUTTON instances with the approved BLOCK visual properties plus the existing text content required to render its label. No parent/child behavior is introduced.

### 4.3 INPUT

**Proposal:** retain the existing `Input` discriminator and add the approved geometry/fill/stroke contract. Use `placeholder` for Placeholder and distinct pixel dimensions for Length/Width. Do not expose legacy generic properties such as required/disabled as new 2.2.1 settings unless already required by a preserved legacy instance. Runtime input value remains transient and is never persisted as component layout.

### 4.4 TEXT and IMG

**Proposal:** map the approved TEXT and IMG library entries to the existing `Text` and `Image` discriminators. Preserve current persisted property support for compatibility, but do not expose or invent additional 2.2.1 settings in the new Component Settings UI.

## 5. Component registry and compatibility

Proposed implementation:
- Add one code-owned 2.2.1 catalog definition mapping top-level group, child item, persisted type, defaults and shape-specific property availability.
- Keep server-side schema validation authoritative. The API allowlist and property schema must accept the new BLOCK discriminator and approved properties.
- Preserve all existing legacy type discriminators and schemas so existing Draft/Published snapshots remain readable.
- Keep Vocabulary Functional Asset types outside the ordinary catalog and preserve their protected subtree rules.
- Do not add a database migration or bump Page `schemaVersion` if the new discriminators and properties fit the current JSON envelope and are backward compatible.
- Keep component instance IDs stable when editing properties. Generate a new ID only for a genuinely new instance.

## 6. Renderer contract and parity

Phase 3 should add the new BLOCK shape rendering to both the Editor Canvas and Published Page paths using the same property semantics:
- Rectangle/Square render as CSS boxes with pixel dimensions, fill, stroke and applicable rounded corners.
- Circle/Ellipse render as CSS ellipses using Rx/Ry geometry and fill/stroke.
- BUTTON and INPUT preserve their component semantics while applying the approved visual properties.
- TEXT and IMG retain existing rendering behavior.
- Unknown or invalid shape values fail closed to a safe diagnostic/empty state rather than rendering arbitrary content.

The two current renderer switches are separate. Phase 3 should share a small pure component-style/geometry resolver (or equivalent common rendering primitive) rather than attempting a risky wholesale renderer rewrite. Vocabulary functional runtime remains shared and unchanged.

## 7. Library and settings behavior

- State Comps exposes only BLOCK, Interactive, TEXT and IMG.
- BLOCK exposes the four approved shapes.
- Interactive exposes BUTTON and INPUT.
- TEXT and IMG each expose their approved single catalog entry.
- Selecting a catalog item creates a stable instance, centers it on Canvas, selects it and opens its matching State Setting Comps.
- Selecting an existing instance opens the matching settings state.
- The Nest tab remains visible but inert in 2.2.1.
- Settings are limited to the approved property lists. Shape-incompatible controls are hidden.
- No unapproved Text or Image settings are added.

## 8. Validation and safety

- Validate finite, non-negative pixel dimensions and Stroke Width; enforce documented upper bounds in the API schema.
- Validate colors using the existing safe color validator.
- Reject unsupported properties and shape/property combinations at the API boundary.
- Keep ADMIN authorization, exact Page identity, Draft revision checks and immutable Published snapshots unchanged.
- Do not rewrite existing Draft or Published JSON.
- Do not mutate Vocabulary application/domain state or alter its functional blocks.

## 9. Test plan

Add or update:
- API schema tests for each BLOCK shape, shape-specific property combinations, BUTTON inheritance and INPUT fields.
- API content validation tests for valid new nodes and rejection of invalid shape/property combinations.
- Frontend catalog tests for exact groups and child items.
- Component instance tests for stable IDs and add/select transitions.
- Editor Canvas and Published renderer tests for geometry/property parity.
- Regression tests proving existing legacy types and Vocabulary functional blocks remain valid.
- Browser acceptance for BLOCK/BUTTON/INPUT/TEXT/IMG insertion and settings transitions, without testing Phase 4 Canvas context-menu behavior as part of this PR.

## 10. Open owner decisions required before implementation

1. **Square dimensions:** should Square store one side length (e.g. `sidePx`) or two equal dimensions (`widthPx` and `heightPx`)?
2. **Ellipse/Circle representation:** should Circle store one radius (`radiusPx`) and Ellipse store Rx/Ry, or should both use Rx/Ry with Circle enforcing equality?
3. **Rounded units:** should Rounded be a numeric pixel radius (`roundedPx`)?
4. **Stroke Width:** confirm minimum 0px and proposed maximum 100px, or provide a different range.
5. **Dimension bounds:** confirm proposed range 1–10000px for W/L/Rx/Ry/Length/Width.

These questions are limited to the serialized component/property contract. They do not reopen the approved component groups or visual property list.

**Git attribution:** The Grand Prophet.
