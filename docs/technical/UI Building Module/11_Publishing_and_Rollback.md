# 11 — Publishing and Rollback

**Status:** Global Publish, immutable versions and rollback approved as product behavior  
**Documented by:** The Grand Prophet

## 1. Publish behavior

A successful Publish applies the Page immediately to all Users. There is no staged percentage rollout in the approved baseline.

Publish is an explicit Admin action. Autosave does not publish. Preview does not publish.

## 2. Immutable Published Versions

Every successful Publish creates a formal Published Version:
- the version is immutable after creation;
- it represents the content/configuration that was successfully activated;
- later Draft edits do not change it;
- later Publishes create new versions rather than overwriting prior versions.

The system must retain Published Version history and make prior versions available for review and rollback.

Version numbering, metadata and retention policy are tracked in [The Opened](../../The_Opened.md).

## 3. Validation gate

A Draft must pass the required validation before Publish.

- Serious errors block Publish.
- Warnings may be non-blocking only when explicitly classified by the validation policy.
- The Admin should be able to inspect and navigate to validation findings.
- Backend validation is authoritative; client validation is not sufficient.

## 4. Failure isolation

Publish failure must not affect the currently active Published Version.

The implementation must preserve this invariant even if failure occurs during:
- Draft validation;
- version snapshot creation;
- asset/reference verification;
- activation of the new version;
- cache or runtime propagation.

The atomic activation and consistency design is tracked in [The Opened](../../The_Opened.md). Do not assume a particular database transaction or deployment architecture without review.

## 5. Rollback

Admin can select a prior Published Version and roll back to it.

Rollback must:
- restore the selected historical content as the active version;
- preserve the historical Published Version unchanged;
- record the rollback as a new auditable activation event;
- leave the current Draft available unless an explicit policy says otherwise.

The rollback record model is tracked in [The Opened](../../The_Opened.md). In either case, historical content must remain immutable.

## 6. Navigation Trigger relationship

Navigation Triggers are separate from Published Versions and Page content. A Trigger can be created only after its target Page has an active Published Version. Publishing or rolling back the target Page changes the content resolved by the existing Trigger without changing its label, target Page identity or position. A Trigger is never part of the immutable Page content snapshot. Removing a Trigger does not delete or unpublish its Page.

## 7. Global consistency

The product intent is immediate global application. Implementation must define how application instances observe the active version and how cache invalidation/refresh occurs without serving partially activated content.

## 7. Open questions

The authoritative unresolved Publishing and Rollback questions are tracked in [The Opened](../../The_Opened.md).


## 8. Phase F implementation status — PR #173

The implementation adds an Admin version-history view, version-detail retrieval, and an append-only activation audit for successful Publish and Rollback operations. Rollback uses a serializable transaction and an expected-active-version guard. It changes only the Page's active-version pointer; the selected historical snapshot and the current Draft remain unchanged. The actor, previous active version, activated version and event timestamp are retained.

The additive migration and code are in PR #173. Production migration and deployment have not been run. Exact-head Lexigraph CI passed on `4a37242bfde33f5f52267bdbd80a6fe55c4f1dc6` (push run #3017 and PR run #3018). Building-specific end-to-end acceptance and owner review remain pending.
