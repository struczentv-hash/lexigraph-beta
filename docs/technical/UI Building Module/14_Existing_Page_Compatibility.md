# 14 — Existing Page Compatibility (CLA Phase 5)

**Status:** Repository and implementation compatibility assessment complete; owner policy sign-off remains the Phase 5 exit gate.  
**Roadmap:** Building Module Enhancement Roadmap (CLA), Phase 5.  
**Baseline:** `main` at `5b38ed474e3737b6b49d112a75245316f9531ecd` (31 December 2026).  
**Documented by:** The Grand Prophet.

## 1. Purpose and scope

Phase 5 determines which existing Pages can safely enter a future Admin-only Existing Page Edit Mode using the shared Building Module editor. This phase is an inventory, compatibility assessment and policy-definition phase. It does not add the Edit Page control or implement editing behavior.

The assessment distinguishes:
- structured Building Pages with Page/Draft/Published Version identity;
- reusable structured Component Definitions;
- System and user media assets;
- existing Lexigraph React-rendered application UI;
- mixed or unclassified structures.

The conservative policy is to reuse existing structured Draft data where compatibility is proven. Do not flatten rendered UI, infer source structure from screenshots/DOM, silently create Drafts, mutate Published snapshots or convert unsupported data.

## 2. Evidence and implementation inventory

Baseline source was inspected at `5b38ed474e3737b6b49d112a75245316f9531ecd`, including Prisma schema, Building controller/service, property schema, media controller/service, Building editor, PublishedPage renderer and current technical specifications.

### 2.1 Building Page persistence

The Prisma schema defines:
- `BuildingPage`: stable UUID, title, unique slug, `isSystem`, exposure, active Published Version pointer and `createdByAdminId`;
- `BuildingPageDraft`: unique `pageId`, JSON content, revision and `updatedByAdminId`;
- `BuildingPublishedVersion`: separate versioned JSON snapshot, content hash, publisher and timestamp;
- `BuildingPublicationEvent`: publication/rollback audit history;
- `BuildingNavigationTrigger`: reference to a Page;
- `BuildingReusableDefinition`: reusable structured Component snapshot with optional parent Variation and `createdByAdminId`.

A Page can have zero or one current Draft. Published Versions are separate records. The schema does not establish that every published Page has a Draft.

The Building Page create service creates a new Page and its initial Draft in one transaction. The current save endpoint accepts `expectedRevision = 0` to create a missing Draft, but this is a general persistence capability; it is not a safe implicit Edit Page entry policy.

### 2.2 Authorization and Page operations

The `/building` controller is guarded by `AuthGuard`, `RolesGuard` and `@Roles("ADMIN")`. This establishes an ADMIN-only API boundary for the Building Module.

The inspected Page service:
- lists Building Pages and optional Draft revision metadata;
- gets a Page with its optional Draft and recent Published Versions;
- saves Draft content using revision checks;
- publishes from the Draft into a separate Published Version;
- updates title/exposure.

The inspected service paths do not apply a specific `isSystem` guard to Page settings, get, save-Draft or Publish operations. The frontend Page type also does not carry `isSystem`. Therefore `isSystem` is not currently evidence of complete System Page protection. Phase 6 must enforce the approved System Page policy on the backend, not rely on a hidden/disabled UI control.

Page records are global Building Module records created by ADMIN; `createdByAdminId` is creator/audit metadata. The current model is not a per-USER Page ownership model. The future editor must preserve the exact Page UUID and its exact Draft identity. ADMIN authorization remains mandatory on every editor and write API.

### 2.3 Component and asset compatibility

The Building editor and `PublishedPage` renderer operate on the supported schema-versioned Component tree. The backend validates schema version, registered Component types, IDs, properties, nesting, Actions, Data Bindings and responsive/state configuration.

The `Image` Component declares `src` as `ImageReference`. Current property validation checks only that this value is a string within the configured length. The Page/Draft schema has no foreign-key relation to `MediaAsset`, and the inspected Building reference validation does not resolve Image references against MediaAsset ownership, status, visibility or lifecycle.

The separate `MediaAsset` model stores owner, source, category, status, visibility and object key. Media APIs manage user and System assets, but there is no Page/Draft-to-MediaAsset relation in the inspected schema. Therefore an Image string in a Draft cannot currently be treated as a verified asset identity or as proof of permission to edit/use that asset.

**Compatibility consequence:** a Page containing Image references is not fully certified for Existing Page Edit Mode until a safe, non-destructive asset-resolution/authorization contract is defined and enforced. Do not rewrite the Image `src` or replace assets during Phase 5.

### 2.4 Reusable Definitions and Assistant/System provenance

Reusable Definitions are separate structured snapshots. They record `createdByAdminId`, content and optional parent Variation, but they are not Page records and do not establish the origin of a Page's current Component tree.

The inspected Building Page schema has no provenance field identifying Admin-, Assistant- or System-created Page content. The inspected relations do not connect AI jobs/proposals or reusable definitions to a BuildingPage/Draft as a creation-source record.

Consequently:
- no Assistant-created Building Page population can be confirmed from the repository model;
- no System-created Page population can be confirmed from the repository model;
- reusable Definitions must not be mistaken for Page provenance;
- the intended preservation of assistant/system-created structured assets remains a future eligibility requirement, not a proven current capability.

### 2.5 Existing Lexigraph application UI

The main application renders established destinations through React components and application navigation/state. Examples include Vocabulary, Graph, Add, Account, Appearance, Admin, Media, Workspaces, History, User Management and Custom Configuration.

These routes do not have BuildingPage UUIDs or BuildingPage Draft records in the inspected route/rendering model. They are not directly editable by the Building Component editor. The public `/p/:slug` route is a separate renderer for structured Building Published Pages.

No supported mixed React-subtree/Building Component representation was established in the inspected Page/Draft model.

## 3. Compatibility classification

| Category | Evidence | Classification | Decision |
|---|---|---|---|
| Structured BuildingPage, `isSystem=false`, existing valid Draft | Native Page/Draft/Version model and supported Component tree | Conditionally compatible | Only candidate for direct shared-editor reuse; all schema, reference and asset checks must pass |
| Structured BuildingPage with no Draft | Optional Draft relation; Published Version may exist independently | Not eligible at entry | Do not create a Draft implicitly; no-existing-Draft Page remains blocked until a separate explicit workflow is approved |
| Structured BuildingPage with unsupported content | Versioned JSON but only registered schema is supported | Incompatible until repaired through an approved migration/adapter | Preserve original content; no lossy conversion or silent dropping of nodes |
| `isSystem=true` BuildingPage | System flag exists; current service paths do not fully enforce it | Protected / ineligible | Exclude from initial Existing Page Edit Mode; require separate explicit System Page policy before any editable region is considered |
| Assistant/System-origin structured assets | No authoritative Page provenance relationship identified | Unverified / excluded | No eligibility claim until provenance and Page/Draft identity are evidenced |
| Reusable Definitions/Variations | Separate global structured snapshots | Not an existing Page | Reuse only through current supported snapshot semantics; never infer Page origin from a Definition |
| Hard-coded React/System UI | Rendered through application components/routes, not BuildingPage Draft | Not directly compatible | Fully protected; no React-to-JSON, DOM-to-JSON or screenshot conversion in this scope |
| Mixed React and structured Page regions | No supported mixed representation found | Incompatible / unverified | Exclude until a region-level adapter and protected-boundary contract are separately approved |
| Draft Image references | String-typed ImageReference; no Page/Draft-to-MediaAsset relation or resolver validation | Not fully certified | Block eligibility where references cannot be independently resolved and authorized; do not rewrite them |

## 4. Final compatibility strategy

1. **Direct reuse is the default.** Reuse the same existing BuildingPage and its current Draft in the Shared Visual Editor. Preserve Page UUID, Draft UUID, revision, Component IDs, hierarchy/order, properties, state/responsive metadata, Actions, Data Bindings and all references.
2. **No parallel editor.** Existing Page Edit Mode is only an entry path into the Shared Visual Editor.
3. **No automatic conversion.** Hard-coded React/System UI, rendered output and unverified mixed structures are not converted to Component JSON.
4. **No speculative adapter.** An adapter is justified only when a concrete source representation and reversible/non-destructive mapping are evidenced. No adapter is selected in Phase 5.
5. **No implicit Draft creation.** Opening Edit Page never creates a Draft. A Page without a Draft is ineligible. A future explicit Draft-creation flow must be separately specified and approved.
6. **No Published mutation.** Editing affects Draft only. Published snapshots remain separate; only the established Publish lifecycle may activate a new version.
7. **Fail closed.** Unknown origin, unsupported Component/schema, unresolved reference, unverified asset, stale Draft or unclassified region blocks entry rather than triggering a silent conversion.

## 5. Protected-region policy

### 5.1 Fully protected

- The existing React application shell, navigation and hard-coded product destinations.
- Authentication, sign-in, session/security, account and Admin authorization flows.
- Existing domain operations and user data surfaces.
- Every `BuildingPage` with `isSystem=true` for the initial Existing Page Edit Mode scope.
- System-managed media assets and their lifecycle until an approved Page asset-reference contract exists.
- Every Published Version snapshot and publication/rollback audit record.

No partial editable System Page region is approved by this Phase 5 assessment. A future per-region policy would require a separate explicit decision and backend enforcement.

### 5.2 Potentially editable

Only structured Component content in an existing, valid Draft belonging to an eligible non-System BuildingPage, after every Component, reference and asset dependency has passed validation.

### 5.3 Enforcement requirements for Phase 6

- Enforce ADMIN authorization on every read/write endpoint.
- Resolve the Page by exact UUID and the Draft by that Page's unique `pageId`; reject mismatched or stale identities.
- Enforce the approved `isSystem` policy in the backend for settings, Draft save and Publish, not only in the frontend.
- Validate every Component and dependency against trusted schemas and registries.
- Introduce a defined asset resolver/authorization contract before permitting media references that cannot currently be verified.
- Preserve revision conflict/recovery behavior and Published Version isolation.
- Do not treat creator metadata as a substitute for ADMIN authorization or Page/Draft identity checks.

## 6. Eligibility policy

A Page is eligible for the initial future Edit Page entry only if **all** conditions hold:

1. It is an existing `BuildingPage` with a stable Page UUID.
2. `isSystem=false`.
3. The exact Page has an existing current Draft; opening the editor does not create one.
4. Draft schema version and every Component type/property/child relationship are supported by the Shared Visual Editor.
5. State and responsive metadata are supported and preserved by the editor.
6. Actions and Data Bindings resolve through approved registries and retain their existing permission contracts.
7. Every external/internal Page reference resolves under the current published-target rules.
8. Every Image/media reference can be resolved and authorized through an approved asset policy. Until that contract exists, unresolved Image references block eligibility.
9. There are no unknown, mixed, protected or render-only regions in the editable Page structure.
10. ADMIN authorization and exact Page/Draft identity are verified server-side.
11. Save/recovery/revision conflict behavior remains intact, and Published Versions remain isolated.

**Ineligible by default:** `isSystem=true`; no Draft; unknown provenance; unsupported schema/component; unresolved Page or media reference; unclassified mixed structure; or inability to preserve the original Page/Draft identity.

A partially compatible Page is not eligible as a whole. Phase 5 does not approve partial editing.

## 7. Draft resolution policy

| Existing state | Required future behavior |
|---|---|
| Exact Page has one valid current Draft | Open that Draft in the shared editor, preserving its UUID and revision |
| Page has no Draft, whether or not it has a Published Version | Block Edit Page; do not auto-create a Draft |
| Draft schema/component/reference is unsupported | Block entry and show a diagnostic; preserve stored Draft unchanged |
| Draft revision changed after editor load | Use existing Conflict/recovery behavior; never overwrite a newer revision |
| Draft belongs to another Page UUID | Reject; never redirect or guess another Draft |
| Page is System-protected | Block entry before loading editable content |
| Page has unverified media references | Block entry until references can be resolved and authorized |

A separate future Admin action to create a Draft from a Published Version is not approved here. It must have its own explicit semantics and acceptance tests if later requested.

## 8. Inventory limitations and explicit exclusions

- **Production census:** no production database was queried. Actual row counts and current production Page/Draft/Published Version combinations remain unavailable. This is explicitly excluded from Phase 5 repository assessment; no production access or data operation is authorized by this PR.
- **Assistant/System provenance:** current schema does not identify Page origin. No claim is made about data that may exist outside this repository model. Such content is excluded from eligibility until authoritative provenance is added or supplied.
- **Asset references:** Page Draft Image references are strings and not normalized MediaAsset relations. No current ownership/visibility resolver for Page Image references was established. Such references are excluded from automatic eligibility until a contract is implemented.
- **Mixed React/structured Pages:** no supported representation found; excluded from this phase.
- **System Page regions:** no region-level editability is approved; all `isSystem=true` Pages are excluded from initial eligibility.

These exclusions satisfy the Phase 5 inventory requirement without inventing production data or performing an unapproved production query.

## 9. Phase 5 outcome and exit gate

**Repository assessment outcome: complete.** The inventory, classifications, conservative compatibility strategy, protected-region policy, eligibility rules, exact Page/Draft resolution and explicit evidence exclusions are defined in this document.

**Owner sign-off remains required** for the product policy before Phase 6 starts, especially:
- exclusion of all `isSystem=true` Pages from initial editing;
- no-existing-Draft Pages remaining ineligible with no implicit creation;
- unresolved Image/media references blocking eligibility;
- hard-coded React and mixed structures remaining protected/excluded;
- Assistant/System provenance remaining excluded until evidenced.

The owner instruction to complete Phase 5 authorizes this assessment work; it does not authorize Phase 6 implementation, schema changes, migrations, production database queries, Page conversion, Draft creation, production configuration changes or deployment.

## 10. Phase 6 boundary

Phase 6 may begin only after the owner signs off the Phase 5 policy. It must reuse the Shared Visual Editor and exact existing Draft lifecycle. Required implementation acceptance includes backend System Page enforcement, Page/Draft identity checks, media-reference authorization, schema compatibility diagnostics, ADMIN-only access, conflict/recovery behavior and Published Version immutability.
