# Workspace Architecture and Data Workflows

## 1. Canonical data and Workspace ownership

Each User owns exactly one canonical Personal Word Database. A WordProfile represents one lexical item and may contain multiple SenseNodes. Part of speech belongs to each SenseNode and does not create a separate WordProfile.

Every User has exactly one Default Workspace, referenced by User.defaultWorkspaceId. A User may create and rename additional owned Workspaces. The Default Workspace may be renamed but cannot be deleted while it remains the designated default. The default pointer is immutable after account creation.

A Workspace is an account-owned container that references canonical WordProfiles and selected senses. It does not duplicate vocabulary, examples, Bonds, or Clusters.

## 2. Relational model and ownership

The Workspace data model consists of:
- Workspace: account-owned name and identity.
- WorkspaceWordProfile: a Workspace's membership for a canonical WordProfile, with ALL or CUSTOM inclusion mode.
- WorkspaceSenseNode: explicit selected SenseNodes for a CUSTOM membership.
- User.defaultWorkspaceId: the account's required Default Workspace pointer.

Composite foreign keys enforce:
- The Workspace belongs to the same User as its membership.
- The WordProfile belongs to that same User.
- A selected SenseNode belongs to the WordProfile referenced by the membership.
- A selected SenseNode belongs to a CUSTOM membership.

The database also guards the inclusion-mode transition. Explicit WorkspaceSenseNode rows may exist only for CUSTOM memberships. A CUSTOM-to-ALL transition removes explicit rows before the membership changes to ALL.

## 3. ALL and CUSTOM semantics

- ALL includes every current and future SenseNode belonging to the included WordProfile. It does not require per-sense selection rows.
- CUSTOM includes only SenseNodes explicitly represented by WorkspaceSenseNode. New senses do not silently enter that Workspace.
- Adding a WordProfile to a Workspace creates an ALL membership by default.
- Removing a membership deletes only Workspace membership and selection rows. Canonical vocabulary remains intact.
- Switching ALL to CUSTOM materializes the current selection and writes the new inclusion mode transactionally.
- Switching CUSTOM to ALL removes explicit selections and restores all-senses behavior.

The API locks the parent WordProfile while changing explicit sense selection. The database also serializes SenseNode mutations against that parent so imports and other creation paths cannot race an ALL-to-CUSTOM conversion.

## 4. Default Workspace provisioning

Both ordinary account creation and first ADMIN bootstrap provision the User and Default Workspace in one transaction. The User row contains the planned Default Workspace ID; the Workspace row is inserted in the same transaction and the deferred composite foreign key validates the completed relationship at commit.

A database trigger automatically adds every newly created canonical WordProfile to its owner's Default Workspace in ALL mode. This preserves the single-library experience across manual creation, imports, and other server-side creation paths.

The existing-account migration creates one Default Workspace for each existing User, then creates ALL memberships for that User's existing WordProfiles. It does not rewrite canonical vocabulary.

## 5. Workspace management and authorization

The authenticated Workspace API supports:
- Listing only the current User's Workspaces.
- Creating an owned Workspace.
- Renaming an owned Workspace, including the Default Workspace.
- Deleting a non-default Workspace.
- Listing, adding, and removing WordProfile memberships.
- Selecting CUSTOM senses or restoring ALL mode.
- Reading the Workspace graph projection.

The Default Workspace cannot be deleted. Deleting a non-default Workspace removes Workspace-scoped membership and preference records, not canonical WordProfiles, SenseNodes, Bonds, Clusters, or examples.

The selected Workspace ID in the browser is presentation state, never an authorization credential. Every API operation verifies ownership on the backend.

## 6. Graph projection and canonical Cluster effects

A Workspace graph includes only the WordProfiles and SenseNodes admitted by its memberships:
- A MeaningBond is visible only when both SenseNode endpoints are included.
- A WordformBond is visible only when both WordProfile endpoints are included.
- Cluster membership is filtered to the included senses for display.
- Workspace navigation does not create, delete, or rewrite canonical Bonds or ClusterMembership rows.

Cluster membership is shared canonical data, not Workspace-specific data. Adding or removing a SenseNode from a Cluster can therefore affect every Workspace that includes that sense. The UI must communicate this global effect when the user edits shared Cluster membership.

## 7. TSV import

TSV is the supported bulk-import format. One data row represents one SenseNode; repeated headwords are valid and may represent different meanings or parts of speech.

Required mapped fields are word, part of speech, and Vietnamese meaning. A generic meaning column is not silently assumed to be Vietnamese; the user must map it explicitly. Missing Vietnamese meaning is a validation error. The importer never fabricates required meaning data.

The import workflow:
1. Parses and normalizes the TSV, including UTF-8 BOM and CRLF handling.
2. Presents explicit column mapping and reports unknown or ambiguous columns.
3. Validates rows and resolves canonical WordProfiles and SenseNodes without fuzzy or AI-generated merging.
4. Persists an ImportBatch and ImportBatchRow preview, including row-level validation and create/reuse outcomes.
5. Waits for the User's explicit commit action.
6. Commits valid rows transactionally and idempotently; invalid rows remain recorded as invalid.

WordProfile identity is based on user, headword, and lexical type; POS is a SenseNode property. Existing user-authored records and metadata are not silently overwritten. Preview does not create canonical records. Commit may create valid unknown words and senses. Repeating a commit returns the stored result rather than duplicating records.

New canonical WordProfiles are automatically added to the Default Workspace by the database trigger. The selected Workspace receives an ALL membership only when one does not already exist. Existing CUSTOM memberships are preserved; newly imported senses are not silently added to their explicit selection.

## 8. Vocabulary Packs

Vocabulary Packs are versioned, curated catalog entries, not a second user-owned vocabulary database. Catalog entries are immutable suggestions; a catalog revision changes the pack version rather than mutating user records.

The primary workflow is Add to Workspace:
1. The User previews the selected pack.
2. The User chooses an owned Workspace.
3. Pack entries are adapted to the strict TSV preview contract.
4. The User reviews row-level validation and canonical create/reuse outcomes.
5. Explicit commit delegates to the same transactional, owner-scoped, idempotent TSV commit path.

Packs do not create duplicate WordProfiles or SenseNodes, do not call Gemini, and do not overwrite user corrections.

## 9. Account deletion and integrity

Account deletion removes the User's Workspaces and Workspace-scoped metadata as part of the account lifecycle. The deferred Default Workspace reference must not be left dangling. Workspace membership deletion never acts as a shortcut for deleting canonical vocabulary; canonical deletion is governed by the separate domain/account lifecycle.

## 10. Related documents

- [Architecture](architecture.md)
- [Database Schema](database_schema.md)
- [Spatial Graph](spatial-graph.md)
- [Core Data Model](../features/01_core_data_model.md)
- [Lexigraph 2.0 Roadmap](../roadmap/05_lexigraph-2.0.md)
