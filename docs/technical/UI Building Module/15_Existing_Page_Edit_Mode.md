# 15 — Existing Page Edit Mode (CLA Phase 6)

**Status:** Implemented in PR #197; awaiting owner review  
**Roadmap:** Building Module Enhancement Roadmap (CLA), Phase 6  
**Phase 5 baseline:** PR #196 merged; compatibility rules carried forward  
**Baseline:** `main` at `a676cdfea23e2637d865647edbc638e752be22e4`  
**Documented by:** The Grand Prophet

## 1. Purpose

Add an Admin-only contextual entry from an existing structured Building Page into the exact current Draft for that Page, using the existing Shared Visual Editor. This is an entry/routing and eligibility feature, not a second editor or a new Draft lifecycle.

## 2. Existing capabilities reused

- Shared Visual Editor: Canvas, Layers, Properties, Component library, Undo/Redo and responsive editing.
- Existing Draft save, optimistic revision checks, local recovery and conflict handling.
- Existing Preview, Publish, immutable Published Version history and rollback.
- Existing ADMIN authentication and Building API role guards.

Phase 6 must not duplicate or weaken these capabilities.

## 3. Phase 5 compatibility contract

- All structured BuildingPages are evaluated by technical compatibility, regardless of creator/origin.
- The exact Page must have an existing Draft. No implicit Draft creation.
- Unsupported schema/Component trees and unresolved non-media references block entry without modifying stored content.
- Image Components remain eligible when other checks pass. Preserve each `src` unchanged; media authorization/resolution is outside Phase 6.
- Hard-coded React application UI and unclassified mixed structures are not BuildingPage Drafts and are not converted.
- `isSystem` has no current service/UI runtime behavior. Phase 6 does not invent semantics or use it as a creator/origin filter.
- Draft edits do not mutate Published Versions. Only the existing Publish lifecycle can activate changes.

## 4. User journey and supported entry context

1. An authenticated Admin opens a published structured Page through an existing in-app Navigation Trigger.
2. The Page view displays an **Edit Page** control only when the application has an authenticated ADMIN account.
3. Activating the control calls the protected `GET /building/pages/:id/edit-mode` resolver using the exact Page UUID.
4. The resolver verifies the Page, its unique existing Draft, schema/Component validity and existing non-media references.
5. The client navigates to the Building Mode contextual edit route with the same Page UUID.
6. The existing editor loads the Page and its Draft through the established Page endpoint.
7. Save/recovery/conflict/Preview/Publish continue through existing contracts.

**Supported entry limitation:** the contextual Edit Page control is available only when an Admin opens the Page through an in-app Navigation Trigger. A direct visit to `/p/:slug` does not show the control, even for an authenticated Admin; this is an intentional Phase 6 limitation, not an eligibility decision. The public, unauthenticated `/p/:slug` renderer and hard-coded React routes do not receive an Edit Page control. Ordinary visitors cannot see or invoke the control. The backend guard remains authoritative.

## 5. Backend eligibility and identity

The protected resolver is implemented in the ADMIN-guarded Building controller. It:
- validates the requested Page UUID;
- loads the exact Page and its current Draft relation;
- rejects a missing Page or missing Draft;
- verifies the Draft's `pageId` matches the requested Page;
- validates the existing Component document using the current schema/registry validator;
- validates registered Action targets and Page Link targets using current published-target rules;
- returns only Page ID, Draft ID, revision and Page labels needed for routing.

The resolver is read-only. It does not create or update a Draft, Page, Published Version, media asset or audit event. No client-supplied Draft ID is trusted.

All Page/Draft reads and writes remain behind ADMIN authorization. The existing save endpoint still requires the Page ID and expected revision; stale revisions are rejected by the existing persistence contract.

## 6. Frontend integration

- The contextual control is supplied only by the authenticated ADMIN application view of a Page opened from a Navigation Trigger.
- The control uses the Navigation Trigger's exact `pageId`, not title, slug lookup or list position.
- The client performs the protected eligibility check before routing.
- The Building Mode route carries the Page UUID and repeats the protected resolver check before opening the existing Draft.
- The existing editor remains the only editor. No new Page/Draft editor state model is introduced.
- Exiting a contextual edit returns to Drafts & Pages; ordinary editor exit behavior remains unchanged.

## 7. Preservation and safety requirements

- Page UUID and Draft identity must remain unchanged.
- Existing Component IDs, hierarchy/order, properties, State/responsive metadata, Actions, Data Bindings and references must round-trip through existing editor persistence.
- Existing Image `src` strings are not rewritten by the entry/resolver.
- No Draft is auto-created when absent.
- No Published Version or publication audit record is changed by resolver or Draft save.
- No System Page behavior is inferred from `isSystem`.
- No hard-coded React/System application UI conversion, database migration, production data operation or deployment is included.

## 8. Tests and acceptance

Required coverage:
- Resolver accepts the exact existing Page/Draft relation and returns the Page UUID, Draft UUID and current revision.
- Missing Page returns not-found; missing Draft is blocked; mismatched Page/Draft identity is rejected. API acceptance verifies USER and unauthenticated denial.
- Existing Building controller ADMIN authorization applies to the new resolver; USER and unauthenticated requests remain denied.
- Unsupported schema/Component and invalid Page Link/Action targets block entry without writes; PostgreSQL HTTP acceptance verifies unresolved Page Links are rejected without changing the stored Draft.
- PublishedPage renders no Edit Page control unless an Admin callback is supplied; the control is in normal document flow (not fixed-position/overlay) and is checked at desktop and mobile viewports.
- If eligibility resolution fails for an Admin, the Page still renders with a visible diagnostic reason and an **Open Drafts & Pages to fix** action. Chromium acceptance verifies the diagnostic and recovery route for an invalid Page Link.
- Contextual Edit Page is supported only from an in-app Navigation Trigger; direct `/p/:slug` visits intentionally do not expose the control.
- Contextual entry passes the exact Page ID and opens the same existing Draft in the Shared Visual Editor.
- Existing Draft save/recovery/conflict/Publish regression suite remains green.
- Exact-head Push CI and PR CI must pass on the same final PR HEAD.

## 9. Out of scope

No new media authorization/resolution, no new Component types, no schema/migration changes, no separate editor, no implicit Draft creation, no arbitrary code execution, no React-to-JSON/DOM/screenshot conversion, no Published snapshot mutation outside Publish/Rollback, no production census/data changes, and no deployment.

## 10. Phase status

Phase 6 is implemented in PR #197 and awaits owner review. The Admin-only contextual entry is currently available only from an in-app Navigation Trigger, not from direct `/p/:slug` visits. Ineligible Pages display the backend diagnostic to Admins and provide a direct route to Drafts & Pages. The Edit Page control stays in normal document flow and is verified at desktop and mobile viewports. The latest exact-head Push CI and PR CI passed before these requested corrections; CI must be rerun on the updated final PR HEAD. Merge, deployment and production testing remain separate owner-controlled actions. PR creation does not authorize merge, deployment or production testing.

**Git attribution:** The Grand Prophet.

## 11. Owner clarification — global Hidden UI contract (31 December 2026)

**This section supersedes the Navigation-Trigger-only user journey and supported-entry limitation above.**

1. Normal UI on each supported Page remains visible and unchanged.
2. Page-specific edit entry points exist in each supported Page integration but are hidden by default.
3. The Edit Mode menu contains one Admin-only global **Show hidden UI** toggle.
4. OFF hides all entry points across the application. ON reveals them across all supported Pages, including while navigating between destinations.
5. Clicking a revealed entry point opens the exact existing editable asset/Draft for that Page in the Shared Visual Editor.
6. Navigation Triggers remain independent and are not required to expose or activate Edit Mode.
7. Only ADMIN may use the toggle or entry points; backend authorization remains mandatory.
8. Save changes Draft only; existing revision, recovery, Preview, Publish and Published Version isolation rules remain binding.

### Page-to-editable-asset gate

The owner's examples include application destinations such as Từ vựng and Graph. Do not assume every hard-coded React route already has a BuildingPage Draft. Before implementing an entry point for a Page, verify the stable Page identity, exact structured editable asset/Draft, entry-point binding and normal renderer relationship. A hidden button alone does not make a Page editable. No lossy React/DOM/screenshot conversion or implicit Draft creation is allowed.

### PR #197 status

PR #197 is merged and provides a Navigation-Trigger-only contextual Edit Page baseline. That entry mechanism does not satisfy this later clarification. The clarified global-toggle experience must not be reported as implemented until corrective implementation and cross-Page acceptance pass. PR #198 records the corrected product contract; implementation remains a separate, documentation-first follow-up.
