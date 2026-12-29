# Current Database Schema

## 1. Source of truth and scope

The authoritative relational schema is apps/api/prisma/schema.prisma, applied through apps/api/prisma/migrations/. This document describes the schema currently present on main; it is not a proposal or future-state design.

The current Prisma schema defines **33 models** and **22 enums**. Scalar fields and field-level primary/unique/database-type annotations below are generated from the current schema. SQL migrations may add triggers, checks, deferred constraints, and partial indexes that are not fully represented by Prisma model syntax.

## 2. Models

| Model | Purpose | Scalar fields | Declared unique/index constraints |
|---|---|---|---|
| User | Account identity, role, appearance, lifecycle, and Default Workspace reference. | id: String @id @db.Uuid, username: String @unique, passwordHash: String, role: UserRole, appearance: Json? @db.JsonB, avatarMediaAssetId: String? @db.Uuid, createdAt: DateTime, updatedAt: DateTime @updatedAt, deletionRequestedAt: DateTime?, deletionScheduledAt: DateTime?, deletionPausedUntil: DateTime?, deletionStartedAt: DateTime?, accountDeletionJob: AccountDeletionJob?, defaultWorkspaceId: String @db.Uuid, adminDiagnosticConfig: AdminDiagnosticConfig? | Primary key only |
| WordProfile | Canonical lexical item owned by one User. | id: String @id @db.Uuid, userId: String @db.Uuid, headword: String, lexicalType: LexicalType, pronunciation: String?, cefrBand: CEFRBand?, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([userId, headword, lexicalType]); @@unique([id, userId]) |
| SenseNode | One meaning/POS belonging to a canonical WordProfile. | id: String @id @db.Uuid, wordProfileId: String @db.Uuid, partOfSpeech: PartOfSpeech, definition: String? @db.Text, vietnameseMeaning: String @db.Text, context: String? @db.Text, register: String? @db.Text, connotation: String? @db.Text, intensity: String? @db.Text, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([id, wordProfileId]) |
| SenseExample | Example sentence and optional translation for a SenseNode. | id: String @id @db.Uuid, senseNodeId: String @db.Uuid, sentence: String @db.Text, translation: String? @db.Text, createdAt: DateTime | Primary key only |
| WordformBond | Canonical relationship between two WordProfiles. | id: String @id @db.Uuid, wordProfileAId: String @db.Uuid, wordProfileBId: String @db.Uuid, level: Int, evidence: String @db.Text, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([wordProfileAId]); @@index([wordProfileBId]) |
| MeaningBond | Canonical SIMILARITY or ANTONYM relationship between two SenseNodes, with optional directional attributes. | id: String @id @db.Uuid, senseNodeAId: String @db.Uuid, senseNodeBId: String @db.Uuid, type: MeaningBondType, strength: Int, antonymMode: AntonymMode?, directionalAttributes: Json?, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([senseNodeAId]); @@index([senseNodeBId]) |
| Cluster | User-owned hierarchical semantic group. | id: String @id @db.Uuid, userId: String @db.Uuid, name: String, description: String? @db.Text, parentClusterId: String? @db.Uuid, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([id, userId]); @@index([parentClusterId]) |
| ClusterMembership | Canonical membership of a SenseNode in a Cluster. | id: String @id @db.Uuid, clusterId: String @db.Uuid, senseNodeId: String @db.Uuid, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([clusterId, senseNodeId]); @@index([senseNodeId]) |
| AIProposal | Validated proposal payload and its review/activation state. | id: String @id @db.Uuid, userId: String @db.Uuid, type: String, payload: Json, status: ProposalStatus, validationErrors: Json?, createdAt: DateTime, updatedAt: DateTime @updatedAt, sourceJobId: String? @unique @db.Uuid | Primary key only |
| CalibrationExample | Shared calibration pair and score. | id: String @id @db.Uuid, leftItem: String @db.Text, rightItem: String @db.Text, score: Int, round: Int?, notes: String? @db.Text, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([round, createdAt]) |
| AIQueueControl | Singleton global AI queue pause/quota control. | id: Int @id, pausedUntil: DateTime?, pauseReason: String?, quotaPauseCount: Int, updatedAt: DateTime @updatedAt | Primary key only |
| AIJob | User-owned queued AI work with retry, lease, and idempotency state. | id: String @id @db.Uuid, userId: String @db.Uuid, jobType: String, payload: Json, status: AIJobStatus, attemptCount: Int, availableAt: DateTime, startedAt: DateTime?, completedAt: DateTime?, lastError: String? @db.Text, leaseToken: String? @db.Uuid, idempotencyKey: String, createdAt: DateTime, updatedAt: DateTime @updatedAt, proposal: AIProposal? | @@unique([userId, idempotencyKey]); @@index([status, availableAt]); @@index([status, startedAt, availableAt]); @@index([userId, createdAt]) |
| ChangeHistory | User-scoped audit history for canonical changes. | id: String @id @db.Uuid, userId: String @db.Uuid, entityType: ChangeEntityType, entityId: String @db.Uuid, action: ChangeAction, beforeData: Json?, afterData: Json?, reason: String? @db.Text, aiProposalId: String? @db.Uuid, createdAt: DateTime | @@index([userId, createdAt]); @@index([entityType, entityId]) |
| AuthSession | Refresh-token session record. | id: String @id @db.Uuid, userId: String @db.Uuid, refreshTokenHash: String @unique, expiresAt: DateTime, revokedAt: DateTime?, lastUsedAt: DateTime?, createdAt: DateTime | @@index([userId, revokedAt]); @@index([expiresAt]) |
| RefreshTokenUse | Consumed refresh-token hashes used for reuse detection. | id: String @id @db.Uuid, sessionId: String @db.Uuid, tokenHash: String @unique, usedAt: DateTime | @@index([sessionId]) |
| MediaAsset | Metadata and lifecycle state for user or system media. | id: String @id @db.Uuid, ownerUserId: String? @db.Uuid, category: MediaCategory, source: MediaSource, status: MediaAssetStatus, visibility: MediaVisibility, objectKey: String @unique, contentType: String?, byteSize: Int?, width: Int?, height: Int?, sha256: String?, version: Int, verifiedAt: DateTime?, publishedAt: DateTime?, deletionEligibleAt: DateTime?, deletedAt: DateTime?, createdAt: DateTime, updatedAt: DateTime @updatedAt, deletionJob: MediaDeletionJob?, adminDiagnosticIconFor: AdminDiagnosticConfig? | @@index([ownerUserId, category, status]); @@index([source, category, visibility, status]); @@index([status, deletionEligibleAt]) |
| BackgroundPreference | Application, Workspace, or panel background selection and settings. | id: String @id @db.Uuid, userId: String @db.Uuid, scope: BackgroundScope, scopeKey: String, mediaAssetId: String @db.Uuid, settings: Json? @db.JsonB, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([userId, scope, scopeKey]); @@index([mediaAssetId]) |
| MediaUploadReservation | Quota reservation and replacement state for an in-flight upload. | id: String @id @db.Uuid, userId: String @db.Uuid, assetId: String @unique @db.Uuid, replacesAssetId: String? @db.Uuid, status: MediaUploadReservationStatus, reservedBytes: Int, quotaCreditBytes: Int, expiresAt: DateTime, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([replacesAssetId]); @@index([userId, status, expiresAt]); @@index([status, expiresAt]) |
| MediaDeletionJob | Retryable asynchronous media deletion work. | id: String @id @db.Uuid, assetId: String @unique @db.Uuid, status: MediaDeletionJobStatus, attemptCount: Int, availableAt: DateTime, lastError: String? @db.Text, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([status, availableAt]) |
| MediaUsageMeter | Singleton/monthly operation and transfer accounting. | id: String @id @db.Uuid, monthStart: DateTime @unique @db.Date, classAOperations: Int, classBOperations: Int, monthlyTransferBytes: Int, lastOrphanSweepAt: DateTime?, updatedAt: DateTime @updatedAt | Primary key only |
| MediaReadGrant | Short-lived metered private-media read authorization. | id: String @id @db.Uuid, assetId: String @db.Uuid, tokenHash: String @unique @db.VarChar, monthStart: DateTime @db.Date, reservedBytes: Int, actualBytes: Int?, fetchedAt: DateTime?, expiresAt: DateTime, consumedAt: DateTime?, createdAt: DateTime | @@index([assetId]); @@index([expiresAt]); @@index([consumedAt]); @@index([monthStart]) |
| AccountDeletionJob | Retryable account-deletion work. | id: String @id @db.Uuid, userId: String @unique @db.Uuid, status: AccountDeletionJobStatus, attemptCount: Int, availableAt: DateTime, lastError: String? @db.Text, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([status, availableAt]) |
| AccountRecoveryRequest | Admin-reviewed account recovery request. | id: String @id @db.Uuid, userId: String @db.Uuid, createdByAdminId: String @db.Uuid, decidedByAdminId: String? @db.Uuid, reason: String @db.Text, status: AccountRecoveryStatus, expiresAt: DateTime, decidedAt: DateTime?, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@index([userId, status, expiresAt]); @@index([createdByAdminId, createdAt]); @@index([decidedByAdminId, decidedAt]) |
| Workspace | User-owned Workspace and identity. | id: String @id @db.Uuid, userId: String @db.Uuid, name: String, createdAt: DateTime, updatedAt: DateTime @updatedAt, graphCamera: WorkspaceGraphCamera? | @@unique([id, userId]); @@index([userId, createdAt]) |
| WorkspaceGraphCamera | Per-Workspace graph camera transform and revision. | workspaceId: String @id @db.Uuid, userId: String @db.Uuid, x: Float, y: Float, scale: Float, revision: Int, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([workspaceId, userId]); @@index([userId]) |
| WorkspaceWordProfile | Workspace membership and ALL/CUSTOM inclusion mode for a WordProfile. | id: String @id @db.Uuid, workspaceId: String @db.Uuid, userId: String @db.Uuid, wordProfileId: String @db.Uuid, inclusionMode: WorkspaceInclusionMode, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([workspaceId, wordProfileId]); @@unique([workspaceId, userId, wordProfileId]); @@index([userId, wordProfileId]) |
| WorkspaceSenseNode | Explicit SenseNode selection for a CUSTOM membership. | id: String @id @db.Uuid, workspaceId: String @db.Uuid, userId: String @db.Uuid, wordProfileId: String @db.Uuid, senseNodeId: String @db.Uuid | @@unique([workspaceId, senseNodeId]); @@index([workspaceId, wordProfileId]); @@index([senseNodeId]) |
| ImportBatch | Preview/commit batch and idempotency state for TSV import. | id: String @id @db.Uuid, userId: String @db.Uuid, workspaceId: String @db.Uuid, sourceFilename: String?, fingerprint: String, idempotencyKey: String, status: ImportBatchStatus, totalRows: Int, readyRows: Int, invalidRows: Int, createdProfiles: Int, reusedProfiles: Int, createdSenses: Int, reusedSenses: Int, createdAt: DateTime, updatedAt: DateTime @updatedAt, committedAt: DateTime? | @@unique([userId, idempotencyKey]); @@index([userId, createdAt]); @@index([workspaceId, createdAt]) |
| ImportBatchRow | Normalized row, validation, outcome, and canonical record references. | id: String @id @db.Uuid, batchId: String @db.Uuid, rowNumber: Int, normalizedInput: Json @db.JsonB, status: ImportRowStatus, error: String? @db.Text, outcome: Json? @db.JsonB, wordProfileId: String? @db.Uuid, senseNodeId: String? @db.Uuid, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([batchId, rowNumber]); @@index([batchId, status]); @@index([wordProfileId]); @@index([senseNodeId]) |
| WorkspaceNodePosition | Workspace-scoped SenseNode world position and anchor state. | id: String @id @db.Uuid, workspaceId: String @db.Uuid, userId: String @db.Uuid, wordProfileId: String @db.Uuid, senseNodeId: String @db.Uuid, x: Float, y: Float, isAnchor: Boolean, revision: Int, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([workspaceId, senseNodeId]); @@index([userId, workspaceId]) |
| WorkspaceClusterPosition | Workspace-scoped Cluster world position and anchor state. | id: String @id @db.Uuid, workspaceId: String @db.Uuid, userId: String @db.Uuid, clusterId: String @db.Uuid, x: Float, y: Float, isAnchor: Boolean, revision: Int, createdAt: DateTime, updatedAt: DateTime @updatedAt | @@unique([workspaceId, clusterId]); @@index([userId, workspaceId]) |
| AdminDiagnosticConfig | Singleton Admin preview configuration, nullable PIN verifier, lockout state, and icon reference. | id: Int @id, adminUserId: String @unique @db.Uuid, pinHash: String?, failedAttempts: Int, windowStartedAt: DateTime?, lockedUntil: DateTime?, lockoutCycles: Int, iconMediaAssetId: String? @unique @db.Uuid, createdAt: DateTime, updatedAt: DateTime @updatedAt | Primary key only |
| AdminDiagnosticAudit | Non-sensitive Admin Diagnostic security/configuration audit event. | id: String @id @db.Uuid, adminUserId: String @db.Uuid, eventType: String, outcome: String?, createdAt: DateTime | @@index([adminUserId, createdAt]) |

## 3. Enums

| Enum | Values |
|---|---|
| UserRole | ADMIN, USER |
| LexicalType | WORD, PHRASE, IDIOM |
| CEFRBand | A1, A2, B1, B2, C1, C2 |
| PartOfSpeech | NOUN, VERB, ADJECTIVE, ADVERB, PRONOUN, DETERMINER, PREPOSITION, CONJUNCTION, INTERJECTION |
| MeaningBondType | SIMILARITY, ANTONYM |
| AntonymMode | GRADABLE, COMPLEMENTARY, CONVERSE |
| ProposalStatus | PENDING, VALIDATED, ACTIVATED, REJECTED |
| AIJobStatus | PENDING, PROCESSING, COMPLETED, FAILED, CANCELLED |
| ChangeEntityType | WORD_PROFILE, SENSE_NODE, SENSE_EXAMPLE, MEANING_BOND, WORDFORM_BOND, CLUSTER, CLUSTER_MEMBERSHIP |
| ChangeAction | CREATED, UPDATED, DELETED, MERGED, SPLIT, MOVED, ACTIVATED |
| MediaCategory | AVATAR, BACKGROUND |
| MediaSource | USER_UPLOAD, SYSTEM |
| MediaAssetStatus | PENDING_UPLOAD, QUARANTINED, ACTIVE, REJECTED, DELETION_QUEUED, DELETED |
| MediaVisibility | PRIVATE, AUTHENTICATED, PUBLIC |
| BackgroundScope | APPLICATION, WORKSPACE, PANEL |
| MediaUploadReservationStatus | RESERVED, UPLOADED, VERIFIED, FAILED, EXPIRED, RELEASED |
| MediaDeletionJobStatus | PENDING, PROCESSING, COMPLETED, FAILED, CANCELLED |
| AccountRecoveryStatus | PENDING, APPROVED, REJECTED, EXPIRED |
| AccountDeletionJobStatus | PENDING, PROCESSING, COMPLETED, FAILED |
| WorkspaceInclusionMode | ALL, CUSTOM |
| ImportBatchStatus | PREVIEWED, COMMITTED |
| ImportRowStatus | READY, INVALID, CREATED, REUSED |

## 4. Important relational and database invariants

### Account and canonical vocabulary

- User owns WordProfiles, Clusters, AI work, ChangeHistory, sessions, media, and Workspaces according to the foreign-key ownership model.
- WordProfile identity is unique by (userId, headword, lexicalType); POS is stored on SenseNode.
- SenseNode has a composite unique identity (id, wordProfileId), allowing child relations to prove that a SenseNode belongs to the referenced WordProfile.
- MeaningBond endpoints reference SenseNodes; WordformBond endpoints reference WordProfiles.
- ClusterMembership is unique by (clusterId, senseNodeId). Cluster ownership and membership remain canonical, not Workspace-specific.

### Default Workspace and membership

- User.defaultWorkspaceId is required and references a Workspace owned by the same User through a deferred composite foreign key.
- Workspace owner and the User's Default Workspace pointer are protected against reassignment by database triggers.
- WorkspaceWordProfile references a Workspace and WordProfile owned by the same User.
- WorkspaceSenseNode references the matching WorkspaceWordProfile membership and the SenseNode belonging to the referenced WordProfile.
- A database trigger rejects explicit WorkspaceSenseNode selections unless the membership is CUSTOM.
- A mode-change trigger prevents switching CUSTOM to ALL while explicit selection rows remain.
- SenseNode insert/update operations lock the parent WordProfile to serialize with ALL-to-CUSTOM membership conversion.
- A database trigger adds every newly created WordProfile to its owner's Default Workspace in ALL mode.

### Spatial graph

- WorkspaceNodePosition is unique by (workspaceId, senseNodeId); WorkspaceClusterPosition is unique by (workspaceId, clusterId).
- Both position models include Workspace/User ownership and composite references to the canonical entity.
- WorkspaceGraphCamera has one row per Workspace, uses the Workspace/User composite ownership reference, and stores a revision.
- Camera coordinates are bounded by database checks; scale is constrained to 0.45–3 and revision must be at least 1.

### Media and Admin diagnostics

- MediaAsset.objectKey is unique. Owner/category/status and visibility are represented in relational metadata.
- MediaUploadReservation reserves one asset and may reference the asset being replaced.
- MediaDeletionJob is one-to-one with MediaAsset.
- MediaReadGrant stores a unique token hash and durable byte reservation/accounting fields.
- BackgroundPreference is unique by (userId, scope, scopeKey).
- AdminDiagnosticConfig is a singleton configuration row with nullable pinHash so the shared icon can be configured before a PIN exists.
- AdminDiagnosticAudit records non-sensitive event metadata; no PIN plaintext or pepper is stored.

## 5. Data ownership map

| Data | Ownership scope |
|---|---|
| WordProfile, SenseNode, SenseExample | User's canonical Personal Word Database |
| MeaningBond, WordformBond, Cluster, ClusterMembership | Canonical User-owned semantic data |
| Workspace, WorkspaceWordProfile, WorkspaceSenseNode | One User and one Workspace |
| WorkspaceNodePosition, WorkspaceClusterPosition, WorkspaceGraphCamera | Presentation state scoped to one Workspace |
| CalibrationExample | Shared system reference data |
| AIJob, AIProposal, ChangeHistory, AuthSession | User-owned |
| MediaAsset, BackgroundPreference, upload/read/deletion records | User-owned or explicitly system-owned media lifecycle |
| AdminDiagnosticConfig, AdminDiagnosticAudit | Sole ADMIN diagnostic configuration and audit |

## 6. Migration discipline

- Prisma Migrate is the schema-change mechanism. Existing migration history is append-only; do not rewrite historical migrations.
- Additive changes should preserve existing account data and canonical vocabulary.
- Migrations involving cyclic User/Workspace references must preserve the deferred constraint and transactional provisioning behavior.
- SQL triggers and checks are part of the effective schema. A Prisma-only review is insufficient when changing Workspace, media, spatial, or Admin Diagnostic invariants.
- Verify schema/migration synchronization, migration application against PostgreSQL, ownership constraints, deletion behavior, and relevant HTTP integration tests before accepting a schema change.

## 7. Related documents

- [Architecture](architecture.md)
- [Workspace](workspace.md)
- [Spatial Graph](spatial-graph.md)
- [Media Storage](media-storage.md)
- [Core Data Model](../features/01_core_data_model.md)
