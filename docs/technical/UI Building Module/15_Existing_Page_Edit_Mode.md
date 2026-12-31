# 15 — Existing Page Edit Mode (CLA Phase 6)

**Status:** Implementation complete; exact-head CI passed; PR #197 open for owner review  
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

The public, unauthenticated `/p/:slug` renderer and hard-coded React routes do not receive an Edit Page control. Ordinary visitors cannot see or invoke the control. The backend guard remains authoritative.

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
- PublishedPage renders no Edit Page control unless an Admin callback is supplied; Chromium acceptance exercises Admin Navigation Trigger → Page → Edit Page → exact Draft editor → safe exit.
- Contextual entry passes the exact Page ID and opens the same existing Draft in the Shared Visual Editor.
- Existing Draft save/recovery/conflict/Publish regression suite remains green.
- Exact-head Push CI and PR CI must pass on the same final PR HEAD.

## 9. Out of scope

No new media authorization/resolution, no new Component types, no schema/migration changes, no separate editor, no implicit Draft creation, no arbitrary code execution, no React-to-JSON/DOM/screenshot conversion, no Published snapshot mutation outside Publish/Rollback, no production census/data changes, and no deployment.

## 10. Phase status

Phase 6 implementation is being delivered in PR #197. The API and Chromium acceptance suites are extended to exercise the new resolver and contextual route. Exact final-head Push CI #3760 and PR CI #3761 both passed on `1aca10e809797d25badebfd1d9f124018c5f16db`. Phase 6 implementation and automated acceptance are complete in the PR; owner review/merge and any deployment remain separate. PR creation does not authorize merge, deployment or production testing.

**Git attribution:** The Grand Prophet.
