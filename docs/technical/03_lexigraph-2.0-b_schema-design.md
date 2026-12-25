# Lexigraph 2.0-B — Workspace Schema and Migration Design

**Status:** APPROVED FOR IMPLEMENTATION — 2.0-C  
**Date:** 25 December 2026  
**Documented by:** The Grand Prophet  
**Scope:** Documentation only. No Prisma schema, application code, migration, production database, or deployment is changed.

## 1. Audited baseline

The repository audit confirms:
- The current Prisma schema has no Workspace models.
- User, WordProfile, and SenseNode identifiers are UUID-backed strings.
- WordProfile has unique (userId, headword, lexicalType) and (id, userId) keys.
- SenseNode has a unique (id, wordProfileId) key.
- The existing ownership-integrity migration includes the ClusterMembership_ownership_guard trigger, which checks that a Cluster and its SenseNode belong to the same User. Preserve this protection; it does not replace the new Workspace-specific constraints.
- Ordinary registration and ADMIN bootstrap are distinct account-creation paths. Both must provision a Default Workspace.
- Account deletion is coordinated by the existing account-lifecycle flow.

The audit does not establish live production row counts or current production constraint state. Those require separate read-only verification before rollout planning.

## 2. Target relational model

### 2.1 Workspace

Proposed fields:
- id UUID primary key
- userId UUID not null
- name TEXT not null
- createdAt and updatedAt timestamps

Required behavior:
- Unique (id, userId), to support composite ownership references.
- userId references User(id).
- Name validation and normalization occur in the service. Whether names must be unique per account remains an explicit schema/API decision; do not silently impose case-insensitive uniqueness.
- Do not require an isDefault boolean if the default-pointer design below is adopted.

### 2.2 Default Workspace — recommended pointer design

Prefer User.defaultWorkspaceId UUID NOT NULL over a boolean flag on Workspace.

Required invariant:
- Workspace has unique (id, userId).
- Composite FK: User(defaultWorkspaceId, id) references Workspace(id, userId).
- This proves that the designated default belongs to the same User.
- After backfill, defaultWorkspaceId is NOT NULL, so every User must reference one default.
- Implement the composite FK as PostgreSQL DEFERRABLE INITIALLY DEFERRED. If Prisma cannot express this, add a reviewed SQL constraint in the migration.
- Deleting a Workspace still referenced as default must fail. Account deletion must remove both User and Workspace records in a single tested lifecycle transaction.

Atomic creation flow:
1. Generate the User UUID and Default Workspace UUID before opening the transaction.
2. Insert the User with defaultWorkspaceId set to the planned Workspace UUID.
3. Insert the Workspace with that same ID and userId.
4. Commit; the deferred composite FK validates the completed relationship.

Use this same transaction pattern for ordinary USER registration and ADMIN bootstrap. A failed Workspace insert must roll back account creation.

This pointer design enforces exactly one designated default more strongly than a partial unique index on Workspace.isDefault: a partial unique index guarantees at most one, but cannot guarantee at least one.

### 2.3 WorkspaceWordProfile

Proposed fields:
- workspaceId UUID NOT NULL
- userId UUID NOT NULL
- wordProfileId UUID NOT NULL
- inclusionMode enum with exactly ALL and CUSTOM; default ALL
- timestamps as required by project conventions

Constraints:
- Unique (workspaceId, wordProfileId).
- Unique (workspaceId, userId, wordProfileId), as a composite target for child references.
- Composite FK (workspaceId, userId) → Workspace(id, userId).
- Composite FK (wordProfileId, userId) → WordProfile(id, userId).

Carrying userId on this membership row lets the database enforce same-owner references rather than relying solely on API checks.

- Preserve the pre-2.0 default-library behavior after rollout: every newly created canonical WordProfile is automatically added to the account's Default Workspace in ALL mode. Additional Workspaces remain opt-in. Implement this for every creation path at the database boundary so future import/background services cannot bypass it.

### 2.4 WorkspaceSenseNode

Proposed fields:
- workspaceId UUID NOT NULL
- userId UUID NOT NULL
- wordProfileId UUID NOT NULL
- senseNodeId UUID NOT NULL

Constraints:
- Unique (workspaceId, senseNodeId).
- Composite FK (workspaceId, userId, wordProfileId) → WorkspaceWordProfile(workspaceId, userId, wordProfileId).
- Composite FK (senseNodeId, wordProfileId) → SenseNode(id, wordProfileId).
- Indexes supporting lookup by workspaceId, wordProfileId, and senseNodeId.

Together, these constraints prove that a selected SenseNode belongs to the WordProfile membership and that the membership belongs to the Workspace owner.

## 3. ALL / CUSTOM semantics and concurrency

- ALL: every current and future SenseNode belonging to the included WordProfile is visible. No WorkspaceSenseNode rows are needed.
- CUSTOM: only explicitly selected SenseNodes represented in WorkspaceSenseNode are visible. New canonical senses do not silently enter this Workspace.
- Adding a WordProfile creates one membership in ALL mode by default.
- Removing membership deletes its WorkspaceSenseNode children and WorkspaceWordProfile row only. Canonical vocabulary is untouched.
- ALL → CUSTOM: materialize the complete current SenseNode set, apply the user's selection, and persist CUSTOM in one transaction.
- CUSTOM → ALL: delete explicit selection rows and set ALL in one transaction.
- A WorkspaceSenseNode cannot exist without its parent membership; duplicate memberships are rejected by unique constraints.

Concurrency requirement:
The ALL → CUSTOM transition must see a stable set of current senses. The implementation should lock the parent WordProfile row during both SenseNode creation and the ALL-to-CUSTOM transition, or use a serializable transaction with bounded retry. Locking only the Workspace row is insufficient unless SenseNode creation acquires the same lock. The chosen approach must be integration-tested.

If the invariant “explicit WorkspaceSenseNode rows exist only for CUSTOM memberships” is enforced at database level, use a carefully tested trigger; a normal CHECK constraint cannot inspect another table.

## 4. Graph projection

Workspace is a filtered view over canonical records:
- Include SenseNodes according to their parent membership's ALL/CUSTOM mode.
- Include a MeaningBond only when both endpoint SenseNodes are included.
- Include a WordformBond only when both endpoint WordProfiles are included.
- Display Clusters using included members without rewriting canonical ClusterMembership rows.
- Shared Workspace membership never creates a Bond or Cluster membership.
- Workspace deletion or membership removal never cascades into canonical WordProfiles, SenseNodes, Examples, Bonds, or Clusters.

Preserve existing ownership-integrity protections, including ClusterMembership_ownership_guard.

## 5. Account lifecycle

Both ordinary registration and ADMIN bootstrap must create the Default Workspace atomically. The account must not become usable if provisioning fails.

- Create: owner-scoped non-default Workspace.
- Rename: allowed for every owned Workspace, including Default.
- Delete: reject deletion of the Workspace referenced by User.defaultWorkspaceId. Non-default deletion removes membership/settings only.
- Default replacement is not part of the currently approved workflow. Any future replacement operation must be separately decided and transactional.
- Account deletion must remove all Workspace and membership rows without leaving a dangling default pointer. Test the cyclic User/Workspace relationship before choosing exact FK delete actions.

## 6. Existing-account backfill

Goal: preserve the pre-2.0 experience by making every existing User's Default Workspace contain every existing WordProfile in ALL mode.

Proposed sequence:
1. Add User.defaultWorkspaceId as nullable during the compatibility migration.
2. Create Workspace and membership structures, enum, indexes, and ownership constraints.
3. Create exactly one Workspace for every existing User, including ADMIN accounts and accounts with zero WordProfiles.
4. Create one WorkspaceWordProfile row in ALL mode for every existing WordProfile, preserving its existing owner.
5. Set each User.defaultWorkspaceId to the created Workspace ID.
6. Verify every User has exactly one referenced Workspace and every existing WordProfile has a Default Workspace membership.
7. Add the deferred composite FK and make defaultWorkspaceId NOT NULL.
8. Validate constraints and record migration completion.

Backfill rules:
- Do not create WorkspaceSenseNode rows for ALL memberships.
- Do not update, clone, merge, or delete canonical WordProfiles, SenseNodes, Bonds, Examples, Clusters, or history.
- Use idempotent inserts/upserts or a resumable mechanism so retries cannot create duplicates.
- Verify PostgreSQL UUID generation support (for example gen_random_uuid()) against the deployed Neon version and migration environment.
- Read-only production counts must inform the choice between one atomic migration and a resumable phased backfill. Estimate locks, transaction size, and index-build cost first.

This document does not authorize production backfill.

## 7. Constraint and index checklist

The implementation migration must define and test:
- Workspace unique (id, userId) and index on userId.
- User(defaultWorkspaceId, id) → Workspace(id, userId), deferred composite FK, and final NOT NULL.
- WorkspaceWordProfile unique (workspaceId, wordProfileId).
- WorkspaceWordProfile unique (workspaceId, userId, wordProfileId).
- WorkspaceWordProfile owner FK to Workspace(id, userId).
- WorkspaceWordProfile owner FK to WordProfile(id, userId).
- WorkspaceSenseNode unique (workspaceId, senseNodeId).
- WorkspaceSenseNode composite FK to WorkspaceWordProfile.
- WorkspaceSenseNode composite FK to SenseNode(id, wordProfileId).
- Query indexes for Workspace membership and SenseNode filtering.
- Delete behavior that protects the current default and never deletes canonical vocabulary.

Exact Prisma relation names, SQL constraint names, index order, and trigger definitions are implementation details to finalize after reviewing generated SQL and migration behavior.

## 8. Rollback and rollout boundaries

- A schema rollback must never delete or rewrite canonical vocabulary.
- Before application code depends on Workspace, a failed migration may remove only newly created Workspace structures and the nullable pointer after verifying no account relies on them.
- After user activity creates Workspaces, rollback requires a forward-compatible recovery plan; do not blindly drop user-created memberships.
- Production rollout must separately verify Render auto-deploy/migration ordering, Neon backup/recovery posture, live row counts, expected lock time, and post-migration invariants.
- Production migration, backfill, deployment, and destructive rollback require separate explicit owner approval.
- Gemini remains disabled. No API key, Render configuration, paid provider, payment method, or billing setting changes in this phase.

## 9. Required implementation tests

1. Ordinary registration creates exactly one Default Workspace in the same transaction.
2. ADMIN bootstrap creates exactly one Default Workspace in the same transaction.
3. Failed Workspace creation rolls back account creation.
4. A User cannot point to another User's Workspace.
5. A Workspace cannot include another User's WordProfile.
6. WorkspaceSenseNode cannot select a SenseNode from another WordProfile.
7. Duplicate membership is rejected under concurrent requests.
8. ALL includes a SenseNode created after membership creation.
9. CUSTOM excludes later senses unless explicitly selected.
10. ALL-to-CUSTOM materializes the correct snapshot under concurrent SenseNode creation.
11. CUSTOM-to-ALL clears explicit selections and restores all-senses behavior.
12. Membership removal and non-default Workspace deletion preserve canonical records.
13. Deleting the current Default Workspace is rejected.
14. Renaming the Default Workspace is allowed.
15. Account deletion removes Workspaces without a dangling default pointer.
16. Backfill creates one Default Workspace per legacy User and ALL memberships for every existing WordProfile.
17. Existing ClusterMembership ownership trigger and integrity tests continue to pass.
18. Workspace graph reads filter Bonds by included endpoints without mutating canonical graph records.

## 10. Non-goals

This documentation design does not add Prisma models, modify schema.prisma, create or execute migrations, read or modify production records, implement APIs/UI, implement TSV import or Vocabulary Packs, enable Gemini, or authorize deployment.

## 11. Related documents

- [Lexigraph 2.0 roadmap](../roadmap/05_lexigraph-2.0.md)
- [Current working context](../The_Ongoing.md)
- [Database schema](02_database_schema.md)
- [Core data model](../features/01_core_data_model.md)
- [Technical architecture](01_architecture.md)
- [Owner decisions](../Owner_Decisions.md)
