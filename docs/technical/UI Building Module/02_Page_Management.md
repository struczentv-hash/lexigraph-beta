# 02 — Page Management

**Status:** Product direction approved; detailed access policy partly open  
**Documented by:** The Grand Prophet

## 1. First-class Page model

A Page created through Building Mode is an official part of Lexigraph. It is not an external microsite, temporary preview route or detached custom page.

The 2.1 lifecycle for a newly authored Page is:
- created by Admin in Building Mode;
- edited as a Draft;
- published as a user-facing Page;
- rendered to Users according to its exposure configuration.

Editing existing hard-coded Lexigraph/System Pages is deferred to a future child version and is not part of 2.1.

Draft changes must never leak into the live Published Page.

## 2. Admin capabilities

Admin may:
- create a new Page;
- edit Page metadata and exposure configuration;
- preview the Page at supported viewport sizes;
- publish a valid Draft;
- inspect Published Version history and roll back to a prior version.

Current 2.1 scope covers creation and lifecycle management of Admin-authored Pages. Existing UI customization is a future extension, not an implied capability of the Page model or current Building Mode.

## 3. Existing Page exposure field

The current schema retains the Page exposure field for compatibility and for the separate Page Link component behavior:

| Value | Current behavior |
|---|---|
| NAVIGATION | Legacy exposure value. It does not create, label or order a Navigation Trigger. |
| PAGE_LINK | Allows the Page to be selected by Page Link components inside Page content, subject to the published-target validation. |
| UNLISTED | A published Page is not directly resolved unless it is explicitly exposed by a Navigation Trigger. |

Navigation placement is controlled by Navigation Trigger records, not by this Page field. These exposure values do not independently define user authorization.

### Unresolved direct-access policy

Unlisted currently means “not listed in Navigation.” It has not yet been decided whether an Unlisted Page:
- remains accessible to any User who knows its URL;
- requires a valid internal link/context;
- requires a separate access policy.

Do not describe Unlisted as private, secret, authenticated-only or inaccessible until the owner decides the policy.

## 4. Navigation Triggers and Page links

A Page and a Navigation Trigger are separate records with independent lifecycles.

- Publishing a Page does not automatically add it to Navigation.
- Admin creates a Navigation Trigger after its target Page has at least one active Published Version.
- A Draft Page cannot be selected as a Trigger target. The backend must reject creation or retargeting to a Page without an active Published Version.
- Admin chooses the Trigger label (for example, **Abc**), selects the published target Page (for example, **Page ABC**) and sets its position in the Main Navigation.
- Trigger ordering is explicit and persisted. Reordering triggers must not change Page content, Page identity or Published Versions.
- A Trigger opens its target Page inside the existing Lexigraph application and navigation shell, on the existing project domain. It does not create a separate website, domain or hosting surface.
- Removing a Trigger removes only that navigation entry; it does not delete or unpublish the target Page.
- A Trigger may be retargeted only to another already-published Page.
- Page Link components remain a separate mechanism for links inside Page content. Their target validation must also require a published internal Page.
- Navigation Trigger visibility is not the same as Page authorization. Existing direct-access policy remains governed by the unresolved access-policy section below.

The approved V1 Trigger placement is the existing Main Navigation. Grouping, role-based visibility, nested trigger menus and additional trigger locations are not included until separately specified.

## 5. System Pages

System Pages are core product destinations and must be protected against accidental deletion or breakage.

The protection model must distinguish:
- operations that are always prohibited (for example, deleting a required core Page);
- any future supported customization operations, defined only in a separately approved child version;
- fields or structural regions that may be locked;
- operations requiring explicit confirmation.

The protected-page inventory and per-Page customization matrix are future child-version work. Do not assume any existing System Page is editable in 2.1, nor that every System Page is entirely immutable.

## 6. Page lifecycle

The product baseline includes Draft editing, Publish and Published Version history. Navigation Triggers are created only after Publish and reference the Page record, not a Draft snapshot. A later Publish or Rollback changes the active Page content without changing Trigger identity or order. Detailed Page lifecycle and reference rules are tracked in [The Opened](../../The_Opened.md).

At minimum:
- editing a Draft does not alter Published content;
- a successful Publish creates a new immutable version;
- a failed Publish leaves the active Published version unchanged;
- rollback activates a prior Published Version without rewriting it.

## 7. Acceptance requirements

- ADMIN can create, draft, preview, publish and manage supported Admin-authored Pages.
- Existing hard-coded/System Page editing is excluded from 2.1 and requires a separately approved child version.
- USER cannot enter Building Mode or invoke its APIs.
- Admin can create, rename, retarget and reorder Main Navigation Triggers; a Trigger can target only a Page with an active Published Version.
- Publishing a Page does not automatically add a Trigger; deleting a Trigger does not delete its Page.
- Trigger activation opens the target Page within the existing Lexigraph application shell and domain.
- Page Link components remain distinct from Navigation Triggers.
- Resolve Unlisted direct URL behavior as tracked in [The Opened](../../The_Opened.md) before release.
- Building Mode 2.1 cannot mutate existing System Pages or their hard-coded UI.
- Links to Pages resolve safely and do not bypass access checks.
- Draft edits do not affect Published rendering.
- Publishing and rollback preserve Page identity and references.

## 8. Open questions

The authoritative unresolved Page-management questions are tracked in [The Opened](../../The_Opened.md).


## 9. Phase G implementation status — PR #173

The existing PR #173 Page Link slice is not the final Navigation model. It must be reconciled with the independent Navigation Trigger design above. In particular, a Page's exposure value must not automatically create a Navigation entry, and a Page Link component must not be used as a substitute for a Navigation Trigger.

Unlisted direct-access behavior remains an owner-decision gate for authored Pages. System Page customization/protection belongs to a future child version. Navigation Trigger creation is ADMIN-only; public rendering continues to enforce the server-side Page access policy.

## 10. Future Existing Page Edit Mode — owner clarification (30 December 2026)

This section records the intended future experience only. Existing UI Editing remains outside Lexigraph 2.1 and is not authorized for implementation by this documentation update.

### Admin entry control
- On an eligible existing Page, an **Edit Page** control is available to ADMIN only.
- Ordinary visitors do not see the control. Its absence from the visitor UI is presentation behavior, not the authorization boundary; the destination and all editing APIs must independently enforce ADMIN authorization.
- The owner's earlier description of “hidden UI” means this Admin-only Edit Page button, not a hidden Component within Page A.

### Open the existing Page Draft
- Activating Edit Page opens the **existing Draft for that same Page** in the shared Building Module editor.
- It does not create a new Page, select a different Page's Draft, or edit the currently Published Version in place.
- The Page's original assistant/system-created UI must be retained as structured, editable asset/Component data. A flattened screenshot or render-only asset cannot satisfy the intended element-level editing workflow.
- Once opened, the Admin uses the ordinary Building Module visual editing model to reposition and resize elements, change colors/styles, add/remove Components, modify layout and configure supported interactions.
- The shared editor must be reused; Edit Mode is an entry flow, not a parallel editor.

### Save and publication boundary
- Changes are Draft changes and must preserve the existing Draft revision/conflict/recovery safeguards.
- Save does not itself replace the active Published Version. Existing Publish and immutable Published Version rules continue to govern when visitors receive the updated Page.
- This section does not introduce new autosave, history, rollback or publication semantics.

### Explicit non-scope and unresolved design
- This direction does not automatically make arbitrary hard-coded React UI or every System Page editable.
- Eligibility and migration/adaptation of legacy hard-coded Pages, protected/locked System Page regions, detailed access policy, and behavior when no existing Draft is available remain for a separately reviewed future child-version design.
- The current Phase B Edit mode placeholder remains non-functional until that future work is explicitly authorized.

## 10A. Existing Page Edit Mode — global Hidden UI model (31 December 2026)

The earlier contextual Navigation Trigger-only entry model is superseded:
- Each supported Page keeps its normal UI and has Page-specific edit entry points hidden by default.
- One Admin-only global toggle in the Edit Mode menu reveals/hides those entry points across all supported Pages.
- With the toggle ON, an Admin can navigate to Từ vựng, Graph or another supported Page and click that Page's revealed entry point.
- The entry point resolves the exact editable asset/Draft belonging to that Page and opens it in the shared Building Module editor.
- Navigation Triggers and Page Links remain separate navigation features and are not prerequisites.
- Ordinary users cannot see the toggle or hidden entry points. Backend ADMIN authorization remains mandatory.
- A Page is not editable merely because a hidden button can be rendered on it. Its structured editable representation and Page-to-asset mapping must be verified; hard-coded React/System routes are not silently converted.
- Save affects Draft only; existing Preview/Publish/Published Version lifecycle remains authoritative.
