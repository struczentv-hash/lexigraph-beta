# 12 — Security and Validation

**Status:** Security guardrails and validation-before-publish approved  
**Documented by:** The Grand Prophet

## 1. Authorization

Building Mode is ADMIN-only.

- Frontend navigation and visibility are usability controls only.
- Every Building Mode API must enforce authenticated ADMIN authorization on the backend.
- USER requests must be denied even if a USER manually constructs a request.
- Published Page access follows the eventual Page access policy; it must not grant access to protected user data.
- API Actions must independently enforce the permissions of the underlying operation.

## 2. Safe component runtime

- Render only registered/supported Component Definitions.
- Do not evaluate arbitrary JavaScript, HTML scripts or executable expressions authored in Notes.
- Notes are descriptive metadata only.
- Do not permit arbitrary network access, SQL or direct database access.
- Validate component properties and child structures against trusted schemas.
- Apply practical resource limits even though nested Components are supported without a fixed product depth limit.
- Prevent reusable-definition dependency cycles.

## 3. Data and API integrity

- Backend authorization and domain validation remain authoritative.
- Data bindings must be allowlisted and typed.
- Every operation must enforce ownership, role and Workspace boundaries where relevant.
- Component configuration must not bypass canonical WordProfile/SenseNode identity, MeaningBond/WordformBond semantics, Cluster rules or other existing domain invariants.
- Do not duplicate canonical vocabulary records to render a Page.
- Do not mutate user data as a side effect of editing, previewing or publishing Page structure.

## 4. Draft validation

Validation occurs before Publish and should also provide useful feedback during editing.

At minimum, validate:
- Page identity and required metadata;
- component type and schema compatibility;
- unique Component Instance IDs within a Draft;
- allowed nesting and parent/child composition;
- reusable-definition references and cycle prevention;
- property types, ranges and required values;
- responsive constraints;
- Data Binding contracts and API allowlist membership;
- Action Registry membership, inputs and permissions;
- Page links and exposure configuration;
- protected System Page invariants;
- referenced assets and required dependencies.

Serious errors block Publish. The exact warning/error classification remains open.

## 5. Publish failure protection

A failed Publish must leave the currently active Published Version intact. The implementation must validate and prepare a candidate version before switching the active pointer/state. The exact transactional/atomic mechanism requires technical review.

## 6. Preview isolation

Preview is not permission to mutate production user data.

- Simulate or disable unsafe mutations.
- Read-only operations may be allowed only when explicitly reviewed.
- Preview must clearly identify itself as a simulation/preview.
- A preview session must not grant Admin API privileges to non-Admin users.

## 7. Reusable Definition and State Definition safety

Reusable Definitions and Custom Variations follow the independent snapshot lifecycle in document 05:
- Definitions have no Archive/Restore lifecycle.
- Deleting a parent Definition permanently deletes its linked Custom Variations.
- Existing Reusable Instances remain functional independent snapshots after parent/Variation deletion.
- Parent edits affect future Instances only. There is no Sync to Children operation.

Shared State Definitions follow the snapshot lifecycle in document 06:
- Drafts and Reusable Instances retain the State Definition configuration snapshot they adopted.
- Editing a shared source affects future uses only; it does not silently mutate existing Drafts, Instances or Published Versions.
- Deleting a shared source prevents future use but does not invalidate existing snapshots.
- Updating an existing Draft to a newer State Definition version requires an explicit Admin action.
- Published Version snapshots remain immutable.

## 8. Operational boundaries

Phase A documentation does not authorize:
- schema changes or migrations;
- production data operations;
- production configuration changes;
- external paid services;
- production deployment.

Any future implementation must preserve existing user data, use backend authorization, and test ownership, transaction boundaries, failure recovery and Workspace filtering where applicable.

## 9. Acceptance security matrix

| Scenario | Expected result |
|---|---|
| USER opens Building Mode UI | No Admin editor access |
| USER calls Building Mode API directly | Backend denies request |
| Admin enters arbitrary script in Notes | Stored/rendered only as text; never executed |
| Draft references unknown component | Validation error |
| Draft uses non-allowlisted API/action | Validation error; Publish blocked |
| Reusable dependency cycle introduced | Save/publish rejected |
| Archived definition selected for new instance | Rejected |
| Existing instance references archived definition | Continues functioning |
| Publish fails before activation | Active Published Version unchanged |
| Preview attempts unsafe mutation | Simulated or blocked |
| Permanent deletion while instances remain | Rejected |

## 10. PR #178 security acceptance

- Draft save and Publish reject Action A001 references whose slug does not resolve to an already-published Page.
- Data Binding IDs must exist in the approved registry and output types must match target Property types (or a typed DataBindingReference).
- Registry references remain allowlisted and cannot execute arbitrary code or unrestricted network/database operations.

