# Lexigraph 2.0 — Product Architecture and Roadmap

**Status:** 2.0-A THROUGH 2.0-E MERGED; 2.0-F + 2.0-G IN PR #131  
**Date:** 25 December 2026 (updated after PR #129 merge and combined D/E implementation start)  
**Documented by:** The Grand Prophet  
**Implementation status:** 2.0-A architecture, 2.0-B schema design, and 2.0-C backend are merged. PR #130 merged 2.0-D Workspace UI and 2.0-E TSV import at `a70c550`. PR #131 implements 2.0-F Vocabulary Packs and 2.0-G integration/acceptance. This document records approved product semantics and delivery sequence; it does not authorize production migration, production data backfill, deployment, or Gemini activation.

## 1. Product direction

Lexigraph 2.0 evolves the current single personal vocabulary graph into a personal Word Database that can be organized into multiple user-defined Workspaces.

The user's canonical vocabulary records remain in one account-owned database. Workspaces are curated views/collections over those canonical records; they do not clone WordProfiles or SenseNodes.

The approved 2.0 tracks are:
1. Multi-Workspace foundation.
2. Bulk TSV import into the personal Word Database.
3. Curated Vocabulary Pack Library, with **Add to Workspace** as the primary action.
4. Integration, migration, and acceptance.

The architecture and data-integrity foundation must precede feature implementation.

## 2. Canonical Word Database

Each USER owns one personal Word Database. It is the canonical home for that user's WordProfiles, SenseNodes and SenseExamples, MeaningBonds and WordformBonds, Clusters and their memberships, and other existing account-owned vocabulary records.

A WordProfile represents one lexical item (WORD, PHRASE, or IDIOM). A WordProfile has one or more SenseNodes; each SenseNode belongs to exactly one WordProfile and carries its own part of speech. POS does not create a separate WordProfile.

For a given user, the existing canonical identity constraint remains (userId, headword, lexicalType). Importing the same headword again must resolve to the existing WordProfile rather than create a duplicate. Different senses of the same headword/POS remain distinct when their meanings differ.

The pre-2.0 implementation had no Workspace table and attached root vocabulary records directly to userId. PR #129 has added the Workspace foundation; the remaining UI/import work builds on that schema. No existing ownership or isolation invariant is relaxed.

## 3. Multi-Workspace model

### 3.1 Workspace ownership

A Workspace is an account-owned organizational container:
- Every User has exactly one **Default Workspace**, provisioned automatically as part of account creation. Existing accounts receive one through a reviewed compatibility/backfill migration.
- Users may create additional Workspaces and rename any Workspace they own.
- Workspace has an immutable owner userId, a user-defined name, optional description, timestamps, and workspace-specific presentation/settings as separately specified.
- The Default Workspace may be renamed but cannot be deleted or demoted while it remains the account default. Each User must always retain exactly one Default Workspace; replacing it in the future requires a transactional designation of the replacement first.
- The initial Default Workspace preserves the pre-2.0 experience by receiving all existing canonical WordProfiles through ALL memberships during backfill.
- A regular User may read or modify only their own Workspaces.
- ADMIN access follows the existing administrative authorization policy.
- A Workspace cannot contain another user's WordProfile or SenseNode.
- Deleting a non-default Workspace removes its membership/settings records only; it must not delete canonical WordProfiles, SenseNodes, Bonds, Examples, or Clusters from the Word Database. The Default Workspace is protected from deletion.

### 3.2 Membership is hybrid: WordProfile default, SenseNode customization

**APPROVED — Option C.**

The membership model has two levels:
- A Workspace can include a WordProfile.
- By default, including a WordProfile includes all its SenseNodes.
- The user may customize that inclusion to a selected subset of SenseNodes.

The target representation is:
- WorkspaceWordProfile: one membership row for (workspaceId, wordProfileId) and a selection mode such as ALL or CUSTOM.
- WorkspaceSenseNode: explicit selected SenseNode rows used only when the parent membership is CUSTOM.

Semantics:
- ALL: every SenseNode currently belonging to the WordProfile, and any future SenseNode added to that WordProfile, is included in this Workspace.
- CUSTOM: only explicitly selected SenseNodes are included. Adding a new SenseNode to the canonical WordProfile does not silently add it to a CUSTOM Workspace.
- Switching from ALL to CUSTOM must first materialize the current included set, then let the user adjust it without losing membership unexpectedly.
- Returning from CUSTOM to ALL removes the explicit selection rows and restores the all-senses rule.
- Removing a WordProfile membership removes its WorkspaceSenseNode rows, not the underlying WordProfile or SenseNodes.
- A SenseNode cannot be selected in a Workspace unless its parent WordProfile is a member of that same Workspace.

A Workspace can therefore include all senses of bank by default, or only the financial-institution sense after customization, while the canonical WordProfile and every SenseNode remain intact in the Word Database.

### 3.3 Graph and relationship visibility

Workspace graph content is a derived, filtered view of the canonical Word Database:
- A SenseNode is visible only when included by its WorkspaceWordProfile selection mode.
- A MeaningBond is visible only when both endpoint SenseNodes are included.
- A WordformBond is visible only when both endpoint WordProfiles are included.
- A Cluster may be shown only with its included members; Workspace filtering must not rewrite canonical ClusterMembership records or imply new MeaningBonds.
- Workspace inclusion is not a semantic relationship. Shared Workspace membership does not create Similarity, Antonym, WordformBond, or Cluster membership.
- Editing a canonical definition, SenseNode, Bond, or WordformBond affects every Workspace that includes the affected record. Workspace-specific display/filter settings remain local to that Workspace.

The first 2.0 implementation should use an induced-subgraph/read-filter model. It must not duplicate graph entities or bonds per Workspace.

### 3.4 Data integrity and authorization

Enforce same-owner constraints server-side and, where practical, with database composite foreign keys/constraints or triggers:
- Workspace owner must match the owner of each included WordProfile.
- Explicit WorkspaceSenseNode selection must refer to a SenseNode belonging to the WordProfile membership row.
- All membership create/update/delete operations must be transactional.
- Prevent duplicate membership rows under concurrent requests.
- Workspace IDs supplied by clients are never proof of authorization.
- Deleting a user cascades through their Workspaces and canonical data under the existing account-deletion lifecycle.

Prisma may need explicit SQL constraints/triggers where its relation declarations cannot express composite ownership invariants. The implementation must document and test those constraints.

### 3.5 Default Workspace lifecycle

- Account creation and Default Workspace creation must be atomic, or use a retry-safe provisioning state that prevents a usable account from permanently lacking its Default Workspace.
- Enforce exactly one default per User with a database constraint/index where supported, plus transactional service logic.
- Workspace creation and rename are owner-scoped operations; names are validated and unique-name policy must be specified in the schema/API design (case/whitespace normalization included).
- Default Workspace rename is allowed. Its identity and default status are not changed by rename.
- A User cannot delete the Default Workspace. A User may delete another Workspace after explicit confirmation; this removes only membership/settings.
- Account deletion removes all Workspaces owned by that account under the existing account-lifecycle process.

### 3.6 Workspace UI delivery (2.0-D)

The authenticated app exposes a global Workspace switcher that defaults to the account Default Workspace. A Workspace management screen supports create, rename (including Default), and delete of non-default Workspaces. Membership management supports adding/removing canonical WordProfiles and switching each membership between ALL and CUSTOM selected SenseNodes. Graph reads use the owner-scoped Workspace projection and show only included endpoints; Cluster membership display is filtered without mutating canonical ClusterMemberships.

Manual creation of a new canonical WordProfile continues to add it to Default Workspace automatically; when a non-default Workspace is active, the UI adds the new profile to that Workspace as well. Existing CUSTOM membership is never widened implicitly.

## 4. Bulk TSV Import

### 4.1 Input contract

TSV is the first supported bulk-import format. One row represents one SenseNode, not one unique headword. Multiple rows may share a word value to represent polysemy or different parts of speech.

Initial column contract:
- Required: word, pos, and a meaning field sufficient to create/review a SenseNode.
- Optional: definition, example, translation, context, register, connotation, intensity, cefr, lexicalType, and phonetic.
- Header matching should be case-insensitive and whitespace-tolerant; unknown columns are reported rather than silently mapped.
- The import preview must show the detected mapping, row-level validation errors, duplicate candidates, and the exact create/reuse actions before commit.
- Existing SenseNode schema requires vietnameseMeaning; English definition is nullable. The importer must not fabricate a Vietnamese meaning when it is absent. A row lacking required domain data must be marked incomplete for user correction instead of silently creating an invalid record.

The final UI may provide a column-mapping step so files with headers such as meaning, translation, or vietnameseMeaning can be mapped explicitly. Do not infer a language or semantic field mapping from an ambiguous header alone.

### 4.2 Resolution and creation rules

For each row:
1. Normalize and validate the headword and lexical type.
2. Resolve the user's canonical WordProfile using (userId, headword, lexicalType).
3. If absent, create the WordProfile transactionally when the user commits the import.
4. Resolve the SenseNode only within that WordProfile. POS is part of the matching evidence, not a unique identity by itself.
5. Never merge two senses solely because they share a headword and POS. Definitions/meanings must be compared; ambiguous matches require user review.
6. Reuse a high-confidence canonical SenseNode; otherwise create a new SenseNode after required fields pass validation.
7. Create/reuse SenseExamples and other supported fields without overwriting existing user-authored content silently.
8. Add imported canonical records to the selected Workspace using the approved hybrid membership rules. If a WordProfile is newly added, default to ALL; if the user has explicitly customized a Workspace membership, preserve CUSTOM selection and ask/preview before changing it.
9. Commit the accepted batch atomically or in explicitly bounded, idempotent transactions with durable row outcomes. Retrying must not create duplicates.

### 4.3 Unknown words — approved behavior A

**APPROVED — Option A.** If the Word Database does not contain a headword, commit creates the WordProfile and its valid SenseNode(s). It must not leave a valid unknown word pending merely because the WordProfile did not previously exist.

Creation remains subject to preview, validation, required fields, duplicate resolution, and explicit user commit. The system must not invent missing meaning data.

### 4.4 Strict and assisted mapping

- Strict Mapping works without Gemini and is the baseline.
- Automatically reuse only high-confidence matches.
- Ambiguous candidate matches require user confirmation.
- AI-assisted mapping may be a later optional enhancement, behind the existing explicit Gemini gates and free-tier/eligibility safeguards. It must never be required for basic import and must never invoke a paid fallback.
- Importing vocabulary is not permission to create speculative Similarity/Antonym Bonds. Bonds require their own evidence and validation path.

### 4.5 Provenance and auditability

Each import should be traceable through an ImportBatch/row-outcome concept (exact schema to be finalized during implementation):
- source filename or user label, selected Workspace, creation time, status, and counts;
- row number, normalized input, resolution outcome (reused/created/skipped/needs-review/failed), and references to resulting canonical records;
- idempotency key or stable batch fingerprint to protect retries.

Do not store uploaded file contents indefinitely by default. Retain only the minimum provenance needed for history, support, and duplicate-safe retry; retention policy must be specified before implementation.

## 5. Curated Vocabulary Pack Library

### 5.1 Primary action: Add to Workspace

**APPROVED — Option 1.** The user selects a curated pack, previews its contents, chooses a target Workspace, and adds it there.

This action reuses canonical records:
- Existing WordProfiles/SenseNodes are matched and reused where confidence is high.
- Missing valid WordProfiles/SenseNodes are created in the user's Word Database during commit.
- Workspace membership is created/updated according to the hybrid ALL/CUSTOM behavior.
- A pack must not create a second copy of a WordProfile or SenseNode merely because the pack has its own catalog identity.

Download/export may be offered as a secondary capability, but it is not the primary acquisition workflow.

### 5.2 Pack quality and versioning

A pack should carry a stable pack ID, version, title, CEFR band or declared scope, source/curation metadata, and per-entry lexical/sense data. Updates to a published pack must not silently overwrite user-corrected canonical records. Show additions, changed suggestions, and conflicts in a preview; user decisions govern the canonical database.

Pack provenance should remain inspectable without turning pack records into a second user-owned vocabulary graph.

## 6. Migration and delivery sequence

This is a documentation/architecture approval, not permission to run a production migration.

1. **2.0-A — Architecture baseline:** document target domain model, authorization, migration principles, import contract, pack contract, and acceptance gates. (This PR.)
2. **2.0-B — Schema and migration design:** inspect the current Prisma schema and SQL constraints; define Workspace and membership tables, indexes, composite ownership protections, and safe migration/backfill. No production execution.
3. **2.0-C — Multi-Workspace backend:** create/list/update/delete Workspaces, membership APIs, transactional ALL/CUSTOM selection, authorization, and induced-subgraph reads.
4. **2.0-D — Multi-Workspace UI:** Workspace switching, creation, selection editor, and clear membership-removal behavior.
5. **2.0-E — Bulk TSV Import:** parser, column mapping, preview, strict matching, create/reuse, row outcomes, idempotency, and Workspace commit.
6. **2.0-F — Curated Pack Library:** implemented in PR #131 with a versioned A1 starter pack, catalog/detail APIs, Workspace target selection, preview, explicit Add to Workspace, canonical reuse, and ImportBatch provenance.
7. **2.0-G — Integration and acceptance:** PR #131 adds pack catalog/flow acceptance tests and records the full CI regression gate covering cross-account isolation, migrations/constraints, Workspace membership, import retry/deduplication, and existing API/domain regressions. Exact-head CI and owner review remain required before acceptance.

The order may be refined after each phase's code audit, but the canonical Word Database and Workspace membership invariants may not be weakened. PR #131 does not authorize production migration, backfill, deployment, or Gemini activation.

## 7. Migration principles

- Preserve every existing WordProfile, SenseNode, Bond, Cluster, example, and history record.
- Do not split one existing WordProfile into separate records by POS.
- Existing personal vocabulary records remain in the single canonical Word Database.
- A migration may create an initial default Workspace and membership rows to preserve the current experience, but the exact backfill plan must be validated against production counts and owner-approved before any production migration.
- Until the migration is explicitly deployed, the existing no-Workspace architecture remains the actual production schema.
- Never run a production migration, data backfill, deployment, or destructive operation without separate explicit owner approval.
- No payment method, paid service, paid AI fallback, or billing change is introduced.

## 8. Acceptance gates

The 2.0 architecture is considered implemented only when tests demonstrate:
- one canonical WordProfile per (userId, headword, lexicalType);
- multiple POS and distinct senses under one WordProfile;
- Exactly one Default Workspace exists for every active User; it is created automatically, can be renamed, and cannot be deleted while default; additional Workspaces can be created and renamed;
- Workspace owner isolation and no cross-account references;
- ALL automatically includes newly created senses, while CUSTOM does not;
- changing/removing Workspace membership never deletes canonical vocabulary;
- graph relationships are filtered only when their endpoints are absent;
- imports reuse canonical records and never merge distinct meanings on headword/POS alone;
- unknown valid words create WordProfile + SenseNode after preview and commit;
- incomplete rows cannot bypass required SenseNode fields;
- retries do not duplicate WordProfiles, SenseNodes, examples, or memberships;
- curated packs reuse canonical data and preserve user corrections;
- no Gemini, paid provider, Render setting, production database, or billing setting is changed as a side effect.

## 9. Related authoritative documents

- [Product overview](../Overview.md)
- [Core data model](../features/01_core_data_model.md)
- [Database schema](../technical/02_database_schema.md)
- [Technical architecture](../technical/01_architecture.md)
- [Owner decisions](../Owner_Decisions.md)
- [Current working context](../The_Ongoing.md)
