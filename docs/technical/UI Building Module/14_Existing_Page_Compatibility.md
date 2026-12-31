# 14 — Existing Page Compatibility (CLA Phase 5)

**Status:** Repository inventory and compatibility proposal prepared; owner review and exit-gate approval pending.  
**Roadmap:** Building Module Enhancement Roadmap (CLA), Phase 5.  
**Baseline:** `main` at `5b38ed474e3737b6b49d112a75245316f9531ecd` (31 December 2026).  
**Documented by:** The Grand Prophet.

## 1. Purpose and decision boundary

This document records the repository-backed inventory and proposes a compatibility/eligibility policy for a future Admin-only Existing Page Edit Mode. It does not implement an Edit Page control, convert React UI, create Drafts, change Page data, or authorize Phase 6.

The key distinction is between:
- a Page already represented by the Building Module's structured Page/Draft model; and
- an existing Lexigraph application screen rendered by the React application.

A visible screen is not automatically a BuildingPage, and a published route is not proof that an editable Draft exists.

## 2. Evidence baseline

The repository currently establishes the following facts:

1. Prisma defines `BuildingPage`, `BuildingPageDraft`, `BuildingPublishedVersion`, `BuildingPublicationEvent` and `BuildingNavigationTrigger`.
2. `BuildingPage` has a stable UUID, title, unique slug, `isSystem` flag (default false), exposure, active version pointer and `createdByAdminId`.
3. A Page has at most one current Draft through the unique `BuildingPageDraft.pageId` relation. Published versions are separate records with immutable version snapshots and a unique Page/version number.
4. The Building Module's create flow creates a new `BuildingPage` and its initial structured Draft in one transaction. The default content is a schema-versioned root Section.
5. The ADMIN-only `/building/pages` API lists Building Pages. The controller is guarded by `AuthGuard`, `RolesGuard` and `@Roles("ADMIN")`. The public controller separately serves published Page routes.
6. The frontend renders published Building Pages at `/p/:slug` through `PublishedPage`, which interprets the supported structured node tree. Main Navigation Triggers point to published Building Pages.
7. The normal Lexigraph application destinations are selected and rendered by the React application/navigation registry. They are not represented as BuildingPage records by the current route model.
8. The BuildingPage schema has no explicit origin/provenance field distinguishing Admin-authored, Assistant-created or System-created content. The Page Draft JSON stores structured content; the Page model itself does not provide a normalized asset inventory relation.

This is a repository/code inventory, not a production database census. No production database was queried. The number, current content and real-world status of production Page records therefore remain unverified.

## 3. Existing Page inventory and classification

| Category | Repository evidence | Compatibility classification | Phase 5 disposition |
|---|---|---|---|
| Structured Building Pages | BuildingPage + optional BuildingPageDraft + PublishedVersion; structured JSON rendered by PublishedPage | Native structured representation | Candidate for direct reuse only when the exact Page has a valid existing Draft and passes schema/asset validation |
| Assistant/System-created structured assets | No distinct Page-origin model or provenance field was found in the inspected Page schema; Reusable Definitions are separate reusable snapshots, not evidence of Page origin | Not established | Ineligible until origin, ownership, structure and lifecycle are evidenced |
| Hard-coded React / System UI | Existing application destinations are rendered by App.tsx and dedicated React components, with navigation defined in src/navigation.ts | Not directly compatible with the current Component/Draft model | Read-only/protected by default; no automatic React-to-JSON conversion |
| Mixed Page structures | No supported mixed React-subtree/Building Component representation was established in the inspected Page/Draft model | Not established | Treat as incompatible until every region is inventoried and an explicit non-destructive adapter contract is approved |

### 3.1 Structured Building Pages

The structured Page model is the only currently evidenced candidate for direct Shared Visual Editor reuse. It already has Page identity, a Draft JSON document, revision tracking and separate Published Version snapshots.

However:
- a Page may have no Draft because the relation is optional;
- a published version does not imply a current Draft exists;
- the existing save API supports Draft creation when expectedRevision is zero, but this is a persistence capability, not approval to auto-create Drafts during an Edit Page entry flow;
- current Page content must pass the existing component/property/reference validation before editing or saving;
- the same Page ID must remain the identity anchor through the entire flow.

### 3.2 Assistant/System-created structured assets

The current Page model does not prove whether a Page or a component tree originated from an Assistant, System process or Admin. The repository contains reusable definitions and structured component snapshots, but those records must not be conflated with a Page or treated as proof of Page provenance.

Required before eligibility:
- traceable origin/provenance;
- an authoritative Page ID and current Draft relationship;
- a complete editable Component tree rather than a render-only output;
- a defined asset-reference and lifecycle contract;
- evidence that no hidden executable or unsupported content is being imported.

### 3.3 Hard-coded React/System UI

The current SPA navigation registry identifies the established destinations: Vocabulary, Graph, Add, Account, Appearance and Admin, with child destinations for TSV Import, Vocabulary Packs, Media, History, User Management and Custom Configuration. These destinations are rendered by React components inside the application shell, not by the Building Module's structured Page renderer.

They have no corresponding BuildingPage Draft identity in the inspected route implementation. Treating them as directly editable would require an adapter or a separately designed structured representation. A screenshot, DOM capture or flattened render is not an editable source and must not be used as a destructive conversion shortcut.

### 3.4 Mixed structures

No current supported data contract was found for embedding arbitrary React route subtrees inside a BuildingPage Draft. If future inventory finds a screen combining structured Building content with hard-coded React regions, classify the whole Page as partially compatible only for analysis. It is not eligible for editing until the protected and editable boundaries are explicit, enforceable and testable.

## 4. Compatibility strategy proposal

| Existing representation | Proposed strategy | Data safety requirement |
|---|---|---|
| Structured BuildingPage with existing valid Draft | Reuse the exact existing Draft in the shared editor; no parallel editor | Preserve Page ID, Draft ID, revision, full tree, asset references and Published snapshots |
| Structured BuildingPage without Draft | Block Edit Page and report that no editable Draft is available | Do not create a Draft implicitly; any future creation path requires an explicit Admin action and separately approved policy |
| Structured Page with unsupported schema/component/reference | Mark incompatible and provide a diagnostic reason | Do not flatten, discard unknown nodes or silently rewrite schema |
| Assistant/System structured asset with verified provenance and Page/Draft identity | Consider a versioned, non-destructive adapter only after the provenance and snapshot contract is approved | Preserve source identity and original data; adapter output must be reversible or retain the original |
| Hard-coded React/System UI | No direct conversion in Phase 5; keep current implementation intact | No code-generation, DOM-to-JSON or screenshot-to-Component conversion |
| Mixed structured and hard-coded UI | Require a region-level compatibility map and explicit adapter design | Protected regions must remain outside editable mutation paths |

No adapter is selected or approved by this document. The preferred default is reuse of existing structured content, not migration.

## 5. Protected-region policy proposal

### Fully protected by default
- Authentication, bootstrap, sign-in and session/security flows.
- Admin-only authorization and account-management controls.
- Existing core application navigation and shell.
- Existing Vocabulary, Graph, Account, Appearance and other first-party React destinations until separately represented by an approved structured model.
- System-managed data, backend authorization boundaries and domain operations.
- Existing Published Version snapshots and publication/audit history.

### Potentially editable
- Only structured Component subtrees already represented in the exact Page's valid Draft and accepted by the Shared Visual Editor's current schemas.
- Only after the whole Page's eligibility and any protected-region boundary are explicit.

### Enforcement requirements
- A visual lock or hidden control is not a security boundary.
- The backend must enforce ADMIN authorization and the exact Page/Draft identity.
- Protected regions must be rejected by server-side validation, not merely hidden or disabled in the UI.
- Asset references must be validated against an explicit allowlist/ownership/visibility policy before they can be edited or published.
- Published snapshots must remain immutable; Save affects Draft only, and only the existing Publish lifecycle can activate a new version.

### Existing implementation gap to carry forward

The schema contains `BuildingPage.isSystem`, but the inspected Page service's list/get/update/save paths do not establish a complete protected-region policy around that flag. Phase 5 must not assume the flag alone protects a Page. Before Phase 6, the owner-approved policy must be translated into explicit backend enforcement and regression tests. This document does not implement that enforcement.

## 6. Eligibility policy proposal

A Page may be considered eligible for a future Edit Page entry only when **all** of the following are true:

1. It is an existing, authoritative Page record with a stable Page ID.
2. Its origin and management class are known.
3. Its editable content is represented by supported structured Components, not only a rendered React/DOM output.
4. The exact same Page has an existing Draft; no implicit Draft creation is performed by opening Edit Page.
5. The Draft schema version, Component types, properties, State/Responsive configuration and references are supported by the current editor.
6. Every asset reference is resolvable and permitted under an approved asset policy.
7. The Page contains no unclassified or unprotected mixed region.
8. System/protected status is explicitly resolved and all protected boundaries are enforceable on the backend.
9. ADMIN authorization is checked by the backend for editor entry and every read/write operation.
10. Save retains revision conflict, local recovery and Draft/Published isolation contracts.

**Ineligible:** unknown origin; missing Draft; unsupported component/schema; unresolved asset; unclassified mixed content; protected System Page without explicit editable-region approval; or any Page whose exact identity cannot be preserved.

A partially compatible Page is not eligible as a whole by default. Phase 5 does not authorize partial editing of a Page until region-level isolation is specified and tested.

## 7. Draft resolution policy proposal

| Condition | Proposed behavior |
|---|---|
| Exact Page has one valid current Draft | Open that Draft in the shared editor, preserving its identity and revision |
| Exact Page has no Draft | Block Edit Page; explain that no existing Draft is available. Do not auto-create |
| Draft exists but is stale/incompatible with current schemas | Block editing and preserve the stored Draft; show a compatibility diagnostic |
| Revision changes after editor load | Use existing Conflict/recovery behavior; never overwrite a newer revision |
| Draft belongs to another Page ID | Reject; do not redirect or guess another Draft |
| Published Version exists but Draft does not | Keep Published content unchanged; publication does not imply an editable Draft |

The owner must explicitly approve the no-existing-Draft policy before Phase 6.

## 8. Open decisions and evidence still required

The following are not established by the current repository snapshot and must not be guessed:

- Production inventory: which BuildingPage rows exist, whether any have `isSystem=true`, and how many have Drafts or active Published Versions. Production DB access is intentionally not used in this phase.
- Provenance: whether any Assistant/System-generated structured Page assets exist outside the current BuildingPage model.
- Asset policy: how image/media references in Draft JSON map to MediaAsset records, including owner, visibility, deletion and replacement behavior.
- Meaning and intended enforcement of `BuildingPage.isSystem`.
- Whether any protected System Page region should ever become editable and, if so, its exact boundaries.
- Whether a future adapter is justified for any existing React UI; no adapter should be assumed.
- The exact operator experience for an incompatible Page and no-existing-Draft Page.

## 9. Phase 5 exit gate

Phase 5 may be reported complete only after:
- the repository inventory and classification are reviewed;
- the actual production Page census is either safely supplied/approved as a read-only evidence source or explicitly recorded as unavailable;
- provenance and asset-reference gaps are resolved or formally classified as exclusions;
- the compatibility strategy and protected-region policy are explicitly approved;
- eligibility and no-existing-Draft behavior are explicitly approved;
- the consolidated specification is owner-approved.

No production database query, migration, Page conversion, Draft creation, Edit Page UI, backend behavior change or deployment is included in this Phase 5 documentation deliverable.

## 10. Phase 6 boundary

Phase 6 must reuse the shared editor and exact existing Draft lifecycle. It must not start until the Phase 5 exit gate is approved. Implementation will then require backend authorization/ownership checks, exact Page/Draft identity tests, protected-region enforcement, asset integrity tests, conflict/recovery tests and Published Version immutability tests.
