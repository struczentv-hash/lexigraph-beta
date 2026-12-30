# 02 — Page Management

**Status:** Product direction approved; detailed access policy partly open  
**Documented by:** The Grand Prophet

## 1. First-class Page model

A Page created through Building Mode is an official part of Lexigraph. It is not an external microsite, temporary preview route or detached custom page.

The same conceptual Page is:
- authored by Admin in Building Mode;
- edited as a Draft;
- published as a user-facing Page;
- rendered to Users according to its exposure configuration.

Draft changes must never leak into the live Published Page.

## 2. Admin capabilities

Admin may:
- create a new Page;
- customize supported content and layout of an existing Page;
- edit Page metadata and exposure configuration;
- preview the Page at supported viewport sizes;
- publish a valid Draft;
- inspect Published Version history and roll back to a prior version.

The initial “existing Pages only” restriction is superseded by the owner's later clarification approving new official Pages. This is a product-scope clarification, not implementation approval.

## 3. Exposure modes

Each Page has one Admin-selected exposure mode:

| Mode | Meaning |
|---|---|
| Navigation | Page is exposed as a navigation destination |
| Page Link | Page is intended to be reached through links from another Page |
| Unlisted | Page is not exposed in Navigation by default |

These modes describe product exposure, not necessarily authorization.

### Unresolved direct-access policy

Unlisted currently means “not listed in Navigation.” It has not yet been decided whether an Unlisted Page:
- remains accessible to any User who knows its URL;
- requires a valid internal link/context;
- requires a separate access policy.

Do not describe Unlisted as private, secret, authenticated-only or inaccessible until the owner decides the policy.

## 4. Navigation and Page links

- Navigation exposure is configured per Page.
- Page Link exposure allows a Page to be referenced from another Page.
- The editor should provide a supported Page-link target rather than requiring arbitrary URL construction.
- A Page may be unlisted in Navigation while still being linked from another Page.
- Navigation ordering, grouping, role visibility and collision handling require detailed specification before implementation.

This direction does not automatically authorize a global redesign of the existing primary navigation.

## 5. System Pages

System Pages are core product destinations and must be protected against accidental deletion or breakage.

The protection model must distinguish:
- operations that are always prohibited (for example, deleting a required core Page);
- supported customization operations;
- fields or structural regions that may be locked;
- operations requiring explicit confirmation.

The protected-page inventory and per-Page customization matrix are tracked in [The Opened](../../The_Opened.md). Do not assume every property of a System Page is editable or that every System Page is entirely immutable.

## 6. Page lifecycle

The product baseline includes Draft editing, Publish and Published Version history. Detailed Page lifecycle and reference rules are tracked in [The Opened](../../The_Opened.md).

At minimum:
- editing a Draft does not alter Published content;
- a successful Publish creates a new immutable version;
- a failed Publish leaves the active Published version unchanged;
- rollback activates a prior Published Version without rewriting it.

## 7. Acceptance requirements

- ADMIN can create an official Page and edit supported existing Pages.
- USER cannot enter Building Mode or invoke its APIs.
- Navigation, Page Link and Unlisted are distinguishable and configured per Page.
- Resolve Unlisted direct URL behavior as tracked in [The Opened](../../The_Opened.md) before release.
- Protected System Pages cannot be accidentally deleted or structurally broken.
- Links to Pages resolve safely and do not bypass access checks.
- Draft edits do not affect Published rendering.
- Publishing and rollback preserve Page identity and references.

## 8. Open questions

The authoritative unresolved Page-management questions are tracked in [The Opened](../../The_Opened.md).


## 9. Phase G Page Link implementation status — PR #173

The V1 Link component can select a published Page whose exposure is PAGE_LINK. The published renderer resolves that selected internal target through the existing /p/:slug route; the server-side resolver remains authoritative for whether the target can be served.

This does not implement global Navigation placement, ordering, grouping or role visibility. It also does not resolve Unlisted direct-access behavior or the System Page customization/protection matrix. Those remain owner-decision gates and must not be inferred from the Page Link implementation.
