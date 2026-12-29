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

Exact version numbering, metadata and retention policy remain open.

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

The exact atomic activation and consistency strategy must be designed before implementation. Do not assume a particular database transaction or deployment architecture without review.

## 5. Rollback

Admin can select a prior Published Version and roll back to it.

Rollback must:
- restore the selected historical content as the active version;
- preserve the historical Published Version unchanged;
- record the rollback as a new auditable activation event;
- leave the current Draft available unless an explicit policy says otherwise.

Whether rollback creates a new Published Version snapshot or an activation record referencing an existing immutable version is a technical decision still to be finalized. In either case, historical content must remain immutable.

## 6. Global consistency

The product intent is immediate global application. Implementation must define how application instances observe the active version and how cache invalidation/refresh occurs without serving partially activated content.

## 7. Open questions

- Version numbering and metadata.
- Atomic active-version switch.
- Cache invalidation and propagation guarantees.
- Rollback record model.
- Asset retention and cleanup when versions are no longer active.
- Audit event detail and actor attribution.
- Concurrent Publish attempts and stale Draft detection.
