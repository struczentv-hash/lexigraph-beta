# 14 — Existing Page Compatibility (CLA Phase 5)

**Status:** Assessment complete and merged in PR #196. Phase 6 was subsequently authorized and implemented in PR #197; owner review remains pending.  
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

**`isSystem` runtime finding:** The `isSystem` field exists in the Prisma schema and its migration, but no inspected Building service, frontend type, editor or UI code reads, writes, branches on or enforces this field. It is not currently a runtime protection mechanism. The earlier wording that service paths lacked a complete guard understated the finding: there is no service/UI use of the field at all. Any future semantics or enforcement must be specified and implemented only after the owner approves the policy.

Page records are global Building Module records created by ADMIN; `createdByAdminId` is creator/audit metadata. The current model is not a per-USER Page ownership model. The future editor must preserve the exact Page UUID and its exact Draft identity. ADMIN authorization remains mandatory on every editor and write API.

### 2.3 Component and asset compatibility

The Building editor and `PublishedPage` renderer operate on the supported schema-versioned Component tree. The backend validates schema version, registered Component types, IDs, properties, nesting, Actions, Data Bindings and responsive/state configuration.

The `Image` Component declares `src` as `ImageReference`. Current property validation checks only that this value is a string within the configured length. The Page/Draft schema has no foreign-key relation to `MediaAsset`, and the inspected Building reference validation does not resolve Image references against MediaAsset ownership, status, visibility or lifecycle.

The separate `MediaAsset` model stores owner, source, category, status, visibility and object key. Media APIs manage user and System assets, but there is no Page/Draft-to-MediaAsset relation in the inspected schema. The existing editor nevertheless opens and edits Drafts containing Image Components; this assessment does not introduce a new restriction on that existing capability.

**Compatibility consequence and proposal:** allow an otherwise eligible Page to enter Edit Page even when its Draft contains Image Components. Preserve every existing Image `src` exactly as stored and edited; do not rewrite, normalize, replace or delete media references as part of Phase 6. Given the project's single-admin operating model, a separate media-authorization/resolution mechanism is not proposed as a Phase 6 prerequisite and is outside Phase 6 scope. This does not authorize changing the underlying media objects or their lifecycle.

### 2.4 Reusable Definitions and Assistant/System provenance

Reusable Definitions are separate structured snapshots. They record `createdByAdminId`, content and optional parent Variation, but they are not Page records and do not establish the origin of a Page's current Component tree.

The inspected Building Page schema has no provenance field identifying Admin-, Assistant- or System-created Page content. The inspected relations do not connect AI jobs/proposals or reusable definitions to a BuildingPage/Draft as a creation-source record.

Consequently:
- no Assistant-created Building Page population can be confirmed from the repository model;
- no System-created Page population can be confirmed from the repository model;
- reusable Definitions must not be mistaken for Page provenance;
- creator/origin metadata is not an eligibility input; Assistant-, System- and Admin-created BuildingPages are assessed by the same technical criteria.

### 2.5 Existing Lexigraph application UI

The main application renders established destinations through React components and application navigation/state. Examples include Vocabulary, Graph, Add, Account, Appearance, Admin, Media, Workspaces, History, User Management and Custom Configuration.

These routes do not have BuildingPage UUIDs or BuildingPage Draft records in the inspected route/rendering model. They are not directly editable by the Building Component editor. The public `/p/:slug` route is a separate renderer for structured Building Published Pages.

No supported mixed React-subtree/Building Component representation was established in the inspected Page/Draft model.

### 2.6 Existing Drafts & Pages workflow versus Phase 6

A structured Page that already has a compatible Draft can already be opened and edited through the existing **Drafts & Pages** administration flow. The Shared Visual Editor, Draft persistence, revision handling and established Publish lifecycle are therefore existing capabilities; Phase 6 must not rebuild them.

Phase 6 adds a contextual **Edit Page** path for an authorized Admin when the Page is opened through an in-app Navigation Trigger. Direct `/p/:slug` visits do not expose this contextual control. It resolves that Page's exact existing Draft and opens it in the same Shared Visual Editor. It adds Navigation-Trigger-context entry and eligibility/identity routing, not a second editor or a new Draft editing system. The existing Drafts & Pages route remains available as the current management workflow.

## 3. Compatibility classification

| Category | Evidence | Classification | Decision |
|---|---|---|---|
| Structured BuildingPage with an existing valid Draft | Native Page/Draft/Version model and supported Component tree | Conditionally compatible | Candidate for direct shared-editor reuse when its Component/schema and non-media references are supported; preserve Image `src` unchanged |
| Structured BuildingPage with no Draft | Optional Draft relation; Published Version may exist independently | Not eligible at entry | Do not create a Draft implicitly; no-existing-Draft Page remains blocked until a separate explicit workflow is approved |
| Structured BuildingPage with unsupported content | Versioned JSON but only registered schema is supported | Incompatible until repaired through an approved migration/adapter | Preserve original content; no lossy conversion or silent dropping of nodes |
| BuildingPage with `isSystem` value | Field exists only in Prisma schema and migration; no inspected service or UI code reads, writes or enforces it | Runtime behavior not implemented | Do not infer protection or eligibility from this flag; any System Page policy requires owner approval and explicit implementation |
| BuildingPage regardless of creator/origin | Schema has no provenance field; creator origin is not a technical compatibility property | Same technical eligibility rules apply | Do not exclude a BuildingPage because it was created by an Assistant, System process or Admin; assess its actual Page/Draft structure and supported references |
| Reusable Definitions/Variations | Separate global structured snapshots | Not an existing Page | Reuse only through current supported snapshot semantics; never infer Page origin from a Definition |
| Hard-coded React/System UI | Rendered through application components/routes, not BuildingPage Draft | Not directly compatible | Fully protected; no React-to-JSON, DOM-to-JSON or screenshot conversion in this scope |
| Mixed React and structured Page regions | No supported mixed representation found | Incompatible / unverified | Exclude until a region-level adapter and protected-boundary contract are separately approved |
| Draft Image references | String-typed ImageReference; current editor already supports editing Drafts containing Image Components | Compatible for editor reuse | Allow entry and preserve each existing `src` unchanged; media authorization is outside Phase 6 |

## 4. Final compatibility strategy

1. **Direct reuse is the default.** Reuse the same existing BuildingPage and its current Draft in the Shared Visual Editor. Preserve Page UUID, Draft UUID, revision, Component IDs, hierarchy/order, properties, state/responsive metadata, Actions, Data Bindings and all references.
2. **No parallel editor.** Existing Page Edit Mode is only an entry path into the Shared Visual Editor.
3. **No automatic conversion.** Hard-coded React/System UI, rendered output and unverified mixed structures are not converted to Component JSON.
4. **No speculative adapter.** An adapter is justified only when a concrete source representation and reversible/non-destructive mapping are evidenced. No adapter is selected in Phase 5.
5. **No implicit Draft creation.** Opening Edit Page never creates a Draft. A Page without a Draft is ineligible. A future explicit Draft-creation flow must be separately specified and approved.
6. **No Published mutation.** Editing affects Draft only. Published snapshots remain separate; only the established Publish lifecycle may activate a new version.
7. **Fail closed only for technical incompatibility.** Unsupported Component/schema, unresolved non-media reference, stale Draft or unclassified region blocks entry rather than triggering a silent conversion. Creator/origin is not a rejection criterion. Image Components are allowed; their `src` values are preserved unchanged.

## 5. Protected-region policy

### 5.1 Fully protected

- The existing React application shell, navigation and hard-coded product destinations.
- Authentication, sign-in, session/security, account and Admin authorization flows.
- Existing domain operations and user data surfaces.
- No `isSystem`-based protection is currently implemented. Any future System Page restriction depends on owner approval and explicit runtime implementation.
- The underlying media objects and their lifecycle are not edited by Existing Page Edit Mode; existing Image `src` values are retained.
- Every Published Version snapshot and publication/rollback audit record.

No System Page editability or protection rule can currently be inferred from `isSystem`, because the field has no service/UI runtime behavior. It must not be used to exclude a Page based on creator/origin. Any separate future behavior for the flag requires owner approval and explicit implementation.

### 5.2 Potentially editable

Only structured Component content in an existing, valid Draft belonging to a Page that passes the owner-approved eligibility policy and supported Component/schema/non-media reference checks. Existing Image Components are allowed and their `src` values are preserved unchanged.

### 5.3 Enforcement requirements for Phase 6

- Enforce ADMIN authorization on every read/write endpoint.
- Resolve the Page by exact UUID and the Draft by that Page's unique `pageId`; reject mismatched or stale identities.
- Enforce the approved `isSystem` policy in the backend for settings, Draft save and Publish, not only in the frontend.
- Validate every Component and dependency against trusted schemas and registries.
- Preserve Image `src` values unchanged. Media authorization/resolution is explicitly outside Phase 6; do not add an asset resolver as a prerequisite.
- Preserve revision conflict/recovery behavior and Published Version isolation.
- Do not treat creator metadata as a substitute for ADMIN authorization or Page/Draft identity checks.

## 6. Eligibility policy

A Page is eligible for the initial future Edit Page entry only if **all** conditions hold:

1. It is an existing `BuildingPage` with a stable Page UUID.
2. The exact Page has an existing current Draft; opening the editor does not create one.
3. Draft schema version and every Component type/property/child relationship are supported by the Shared Visual Editor.
4. State and responsive metadata are supported and preserved by the editor.
5. Actions and Data Bindings resolve through approved registries and retain their existing permission contracts.
6. Every external/internal Page reference resolves under the current published-target rules.
7. Existing Image Components are allowed; their `src` values are preserved unchanged. Media authorization/resolution is not an eligibility condition.
8. There are no unknown, mixed, protected or render-only regions in the editable Page structure.
9. ADMIN authorization and exact Page/Draft identity are verified server-side.
10. Save/recovery/revision conflict behavior remains intact, and Published Versions remain isolated.

**Ineligible by default:** no Draft; unsupported schema/component; unresolved non-media Page reference; unclassified mixed structure; or inability to preserve the original Page/Draft identity. Creator/origin (including Assistant/System/Admin) is irrelevant. `isSystem` has no current service/UI runtime behavior and must not be used as an eligibility filter. Image references alone do not make a Page ineligible.

A partially compatible Page is not eligible as a whole. Phase 5 does not approve partial editing.

## 7. Draft resolution policy

| Existing state | Required future behavior |
|---|---|
| Exact Page has one valid current Draft | Open that Draft in the shared editor, preserving its UUID and revision |
| Page has no Draft, whether or not it has a Published Version | Block Edit Page; do not auto-create a Draft |
| Draft schema/component/reference is unsupported | Block entry and show a diagnostic; preserve stored Draft unchanged |
| Draft revision changed after editor load | Use existing Conflict/recovery behavior; never overwrite a newer revision |
| Draft belongs to another Page UUID | Reject; never redirect or guess another Draft |
| Page is designated System-protected by a future owner-approved policy | Block entry before loading editable content; no such runtime rule currently exists |
| Page contains Image references | Allow entry and preserve `src` unchanged; do not add media authorization to Phase 6 |

A separate future Admin action to create a Draft from a Published Version is not approved here. It must have its own explicit semantics and acceptance tests if later requested.

## 8. Inventory limitations and explicit exclusions

- **Production census:** no production database was queried. Actual row counts and current production Page/Draft/Published Version combinations remain unavailable. This is explicitly excluded from Phase 5 repository assessment; no production access or data operation is authorized by this PR.
- **Creator/origin:** current schema does not identify Page origin. This does not prevent technical assessment: every BuildingPage is evaluated by the same Page/Draft identity, schema, Component, reference and preservation criteria, regardless of creator. No provenance field or origin-based exclusion is required.
- **Asset references:** Page Draft Image references are strings and not normalized MediaAsset relations. The current editor already supports editing Drafts containing Images. Phase 6 should preserve existing `src` values unchanged; media authorization/resolution is outside its scope and does not block eligibility.
- **Mixed React/structured Pages:** no supported representation found; excluded from this phase.
- **System Page regions:** `isSystem` currently exists only in schema/migration and is not read, written or enforced by service/UI code. No runtime protection semantics exist. A System Page policy requires owner approval before implementation; do not infer one from the database field.

These exclusions satisfy the Phase 5 inventory requirement without inventing production data or performing an unapproved production query.

## 9. Phase 5 outcome and exit gate

**Repository assessment outcome: complete.** The inventory, classifications, conservative compatibility strategy, protected-region policy, eligibility rules, exact Page/Draft resolution and explicit evidence exclusions are defined in this document.

**Phase 5 policy baseline carried into Phase 6 by the owner's 31 December 2026 implementation request:**
- the intended System Page policy, because `isSystem` has no current service/UI runtime behavior;
- no-existing-Draft Pages remaining ineligible with no implicit creation;
- Image Components being allowed with `src` preserved unchanged and media authorization excluded from Phase 6;
- hard-coded React and mixed structures remaining protected/excluded;
- Creator/origin-independent eligibility: every technically compatible BuildingPage is eligible regardless of whether it was created by an Admin, Assistant or System process.

The owner subsequently authorized Phase 6 implementation. This authorization does not approve guessed `isSystem` semantics, implicit Draft creation, Page conversion, production database queries, production configuration changes or deployment.

## 10. Phase 6 boundary

Phase 6 is implemented in PR #197 and awaits owner review; merge remains pending. It reuses the Shared Visual Editor and exact existing Draft lifecycle. When eligibility fails, the Admin must see the actual backend diagnostic reason (for example, an unresolved Page Link) and a direct **Open Drafts & Pages to fix** action. The Edit Page control must stay in normal Page content flow and be verified at desktop and mobile viewports. The contextual entry is supported only through an in-app Navigation Trigger; direct `/p/:slug` visits intentionally do not show it. Image `src` values must remain unchanged; media authorization/resolution is outside Phase 6.

## 10. Phase 6 boundary — current owner clarification (31 December 2026)

PR #197 merged a Navigation-Trigger-only contextual Edit Page entry. The owner subsequently clarified that this is not the intended product journey. The current Phase 6 direction is a global Edit Mode toggle that reveals Page-specific hidden edit entry points across all supported Pages.

- Normal Page UI remains unchanged; hidden edit entry points are hidden by default.
- One Admin-only global toggle controls visibility across all supported Pages.
- When ON, hidden entry points become visible on every supported Page as the Admin navigates. When OFF, they are hidden everywhere.
- Clicking a revealed entry point opens the exact existing editable asset/Draft for that Page in the Shared Visual Editor.
- Navigation Triggers are independent and are not a prerequisite.
- Preserve all Phase 5 compatibility rules: exact Page/Draft identity, no implicit Draft creation, supported schema/Component/reference checks, creator-independent eligibility, Image src unchanged, no guessed isSystem semantics, and Draft/Published isolation.
- This clarification does not imply that hard-coded React/System routes already have structured BuildingPage Drafts. The Page-to-editable-asset mapping and supported Page inventory must be verified before any Page is exposed as editable.
- PR #197 is merged but does not implement the clarified global-toggle behavior. Corrective implementation and acceptance are required; Phase 6 is not complete against the current product direction.
