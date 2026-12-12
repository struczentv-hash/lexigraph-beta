# 10 — Database Schema

**Status:** Product-level database decisions APPROVED  
**Last updated:** 13 December 2026  
**Implementation status:** The Prisma schema under `apps/api/prisma/schema.prisma` represents the 12 approved domain models plus the authentication `AuthSession` and `RefreshTokenUse` models, for 14 models total, including `CalibrationExample` and `AIJob`. Prisma Client integration, the initial migration, and baseline database constraints are merged. Version 1.2.6.4 adds PostgreSQL guards for same-user Bonds and ClusterMemberships, immutable ownership, same-user ChangeHistory-to-AIProposal references, and acyclic Cluster hierarchy. Version 1.2.6.5 expands ephemeral-PostgreSQL verification for these invariants and recursive cascade/history behavior. Render build/deploy logs supplied by the owner confirm that all 12 migrations present at the 12–13 December 2026 deployment were successfully applied to Neon, including migration #11 (`20261212000000_restrict_directional_dimensions`) and migration #12 (`20261212010000_user_appearance_preferences`). CI migration success uses an ephemeral PostgreSQL database and is not, by itself, evidence of production application. Runtime readiness work adds a non-blocking API startup retry policy, keeps liveness independent of PostgreSQL, and exposes `/api/health/ready` for database-aware readiness; see the deployment rules in `docs/09_TECHNICAL_ARCHITECTURE.md`.

This document records the database decisions approved in the design discussion. It distinguishes approved product/data rules from technical details that still need implementation work.

## 1. Ownership model

**APPROVED:** Lexigraph uses `userId` directly to manage ownership and isolation. There is no `Workspaces` table and no `workspaceId`.

- Every regular User has a separate personal vocabulary graph.
- Admin can access all users' data.
- A regular User can access only records belonging to that User.
- Backend authorization is mandatory; frontend filtering alone is insufficient.
- Every linked object must belong to the same User. A Bond, Cluster membership, or parent-child Cluster relationship must never cross user boundaries.

Root/owner-scoped records carry `userId`: WordProfiles, Clusters, AIProposals, AIJobs, and ChangeHistory. CalibrationExamples are the exception: they are shared system-wide reference data and have no user owner. Dependent records inherit ownership through their parent/entity relationships and must be validated accordingly. The database prevents changing a root record's `userId` after creation; ownership transfer is not an approved operation. Moving a SenseNode between WordProfiles is permitted only when both profiles have the same owner.

## 2. Approved tables

The implemented Prisma schema contains 14 tables: 12 approved domain tables and two authentication tables:

1. Users
2. WordProfiles
3. SenseNodes
4. SenseExamples
5. WordformBonds
6. MeaningBonds
7. Clusters
8. ClusterMemberships
9. AIProposals
10. CalibrationExamples (global shared reference data; no user owner)
11. AIJobs
12. ChangeHistory
13. AuthSessions
14. RefreshTokenUses

### 2.1 Users

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `username` | Unique login name |
| `passwordHash` | One-way password hash; never plaintext |
| `role` | `ADMIN` or `USER` |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

Account rules:
- Create the first `ADMIN` account through the one-time first-run web UI bootstrap flow. The owner explicitly chose UI-first creation; do not substitute the CLI bootstrap in production unless this decision is revised.
- After the first `ADMIN` exists, only an `ADMIN` may create new accounts and assign usernames/passwords; there is no public self-registration.
- Admin controls usernames; regular Users cannot change their usernames.
- Users may change their own passwords.
- Admin may set/reset a password but cannot view the current password.
- Password length is 8–128 characters. Spaces are allowed; no mandatory character-composition rules are imposed.
- Passwords are stored using Argon2id password hashing, never plaintext.
- Do not hardcode a default ADMIN username/password; bootstrap credentials are entered through the first-run web UI.
- After bootstrap, the sole ADMIN cannot be deleted or demoted. The database trigger rejects either operation when it would leave the system without an ADMIN.
- Admin has access to all users' data; regular Users have access only to their own data.

### 2.2 WordProfiles

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `userId` | Owner; FK to Users |
| `headword` | Lexical item |
| `lexicalType` | `WORD`, `PHRASE`, or `IDIOM` |
| `pronunciation` | AmE IPA only; no BrE field |
| `cefrBand` | Nullable enum: `A1`, `A2`, `B1`, `B2`, `C1`, or `C2`; user-assigned; AI assignment deferred |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

Unique constraint: `(userId, headword, lexicalType)`. CEFR band is optional and does not participate in this uniqueness key.

Phrase and Idiom are valid lexical items and may each have a WordProfile. They cannot have Wordform Bonds. Grammar structures are unsupported and must be rejected by the backend during import; they must never be stored as a lexical type.

### 2.3 SenseNodes

Each SenseNode belongs to exactly one WordProfile. The `partOfSpeech` enum is `NOUN`, `VERB`, `ADJECTIVE`, `ADVERB`, `PRONOUN`, `DETERMINER`, `PREPOSITION`, `CONJUNCTION`, or `INTERJECTION`. Auxiliary verbs are classified as `VERB`; articles are classified as `DETERMINER`.

**UPDATED — SenseNode fields (definition optional):**

| Field | Type | Required? | Rule |
|---|---|---|---|
| `id` | UUID | Yes | Primary key |
| `wordProfileId` | UUID | Yes | FK to WordProfiles |
| `partOfSpeech` | Enum | Yes | POS for this specific sense |
| `definition` | Text | No (nullable) | Optional English definition |
| `vietnameseMeaning` | Text | Yes | Vietnamese meaning |
| `context` | Text | No (nullable) | Usage context |
| `register` | Text | No (nullable) | Register/style information |
| `connotation` | Text | No (nullable) | Connotative nuance |
| `intensity` | Text | No (nullable) | Free-form intensity description |
| `createdAt` | Timestamp | Yes | Creation time |
| `updatedAt` | Timestamp | Yes | Last update time |

Additional rules:
- A SenseNode does not have a separate `userId` column; ownership is derived through its parent WordProfile.
- `intensity` is free-form text, not a numeric scale or fixed label set.
- A SenseNode may have multiple examples, stored in SenseExamples. SenseNode details are displayed inside the corresponding WordProfile interface.

### 2.4 SenseExamples

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `senseNodeId` | FK to SenseNodes |
| `sentence` | English example sentence |
| `translation` | Vietnamese translation; nullable |
| `createdAt` | Creation timestamp |

One SenseNode may have multiple examples; each example belongs to exactly one SenseNode. There is intentionally no `source` field and no content-based unique constraint.

### 2.5 WordformBonds

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `wordProfileAId` | One endpoint; FK to WordProfiles |
| `wordProfileBId` | Other endpoint; FK to WordProfiles |
| `level` | Persisted values: 1, 2, 3, or 4 |
| `evidence` | Supporting etymological/morphological evidence; required |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

The Engine may evaluate Levels 0–4. Level 0 means no qualifying relationship and does **not** create a database record. Only Levels 1–4 are stored.

Unique rule: the unordered pair of WordProfile endpoints is unique; A–B and B–A are the same pair. No self-link. Phrase and Idiom profiles cannot be endpoints. PostgreSQL triggers also reject endpoints owned by different Users and reject non-WORD endpoints.

### 2.6 MeaningBonds

Meaning Bonds connect two SenseNodes. There are two types: `SIMILARITY` and `ANTONYM`.

Approved constraints:
- No self-link.
- Endpoint pair is unordered for duplicate detection.
- At most one active MeaningBond per unordered SenseNode pair.
- Similarity and Antonym are mutually exclusive for the same pair.
- Similarity Strength is an integer from 0 to 100 and measures semantic closeness, not confidence.
- Antonym Strength is fixed at 0.
- `antonymMode` is nullable at the column level. It is **required** (`GRADABLE`, `COMPLEMENTARY`, or `CONVERSE`) when `type=ANTONYM`, and must be `NULL` when `type=SIMILARITY`. The UI control is labelled **Antonym Filter**; the database property remains `antonymMode`.
- `senseNodeAId` and `senseNodeBId` are neutral endpoints; the pair is unordered for uniqueness. PostgreSQL triggers reject a MeaningBond whose SenseNodes resolve to different User owners.
- `directionalAttributes` is a nullable JSON array of objects: each object has `dimension` (`INTENSITY`, `FORMALITY`, or `SPECIFICITY`) and `relation` (`A_LESS_THAN_B`, `A_GREATER_THAN_B`, `A_EQUAL_TO_B`). Reverse endpoint ordering requires inverting the relation. Each dimension may appear at most once per MeaningBond; duplicate dimensions are rejected even if their relations are identical, and contradictory duplicate entries are invalid.
- Similarity Strength is not Confidence; no `confidence` field is part of MeaningBonds.

**Approved field names:** `senseNodeAId`, `senseNodeBId`, `type`, `strength`, `antonymMode`, `directionalAttributes`, `createdAt`, `updatedAt` (plus `id`).

### 2.7 Clusters

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `userId` | Owner; FK to Users |
| `name` | Cluster name; names need not be unique |
| `description` | Description |
| `parentClusterId` | Nullable self-reference; NULL for a root Cluster |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

Clusters support an unlimited parent-child hierarchy. Cycles and cross-user parent-child links are forbidden. A composite foreign key enforces same-user parent links, and a PostgreSQL trigger rejects multi-level cycles. Hierarchy mutations are serialized per User during cycle validation.

A new Cluster requires at least four suitable SenseNodes. This threshold applies only at creation; an existing Cluster remains valid if membership later falls below four.

### 2.8 ClusterMemberships

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `clusterId` | FK to Clusters |
| `senseNodeId` | FK to SenseNodes |
| `createdAt` | Creation timestamp |
| `updatedAt` | Last update timestamp |

A SenseNode may belong to multiple Clusters; a Cluster may contain multiple SenseNodes. Unique constraint: `(clusterId, senseNodeId)`. The Cluster and SenseNode must belong to the same User; a PostgreSQL trigger enforces this for inserts and updates.

### 2.9 AIProposals

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `userId` | Owner; FK to Users |
| `type` | Type of proposed change |
| `payload` | Proposed change data as JSON |
| `status` | `PENDING`, `VALIDATED`, `ACTIVATED`, or `REJECTED` |
| `validationErrors` | Nullable JSON containing validation errors, when present |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

AI proposals are validated by the backend. Valid changes are automatically activated; per-proposal manual user approval is not required. Invalid proposals are not activated. Confidence from AI analysis is persisted with the AIProposal analysis/payload data. It is not a MeaningBond field and does not alter Similarity Strength.

### 2.10 CalibrationExamples

CalibrationExamples are shared system-wide reference records with no `userId` or User foreign key. All authenticated accounts may read the same collection; only ADMIN may create, update, or delete records. The initial 60 scored examples from Rounds 1–4 are seeded by migration. The collection may be extended over time. CalibrationExamples are not graph entities and do not create MeaningBonds automatically. Their scores are reference evidence, not fixed scoring rules.

### 2.11 AIJobs

AIJobs stores queued AI work and is separate from AIProposals. Each job belongs to one User through `userId`.

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `userId` | Owner; FK to Users |
| `jobType` | Type of AI work to perform |
| `payload` | Input data for the job, stored as JSON |
| `status` | `PENDING`, `PROCESSING`, `COMPLETED`, or `FAILED` |
| `attemptCount` | Number of processing attempts so far |
| `availableAt` | Earliest time the job may be attempted or retried |
| `startedAt` | Nullable time the current processing attempt began |
| `completedAt` | Nullable completion time |
| `lastError` | Nullable details of the most recent failure |
| `leaseToken` | Nullable UUID fencing token for the current processing lease; replaced on reclaim and cleared on release |
| `idempotencyKey` | Per-user key used to prevent duplicate job creation/processing |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

A queued AIJob is not an AIProposal with status `PENDING`; the two records represent different lifecycle stages. The pair `(userId, idempotencyKey)` is unique. Reusing a key with identical job type and payload returns the existing job; reusing it with different content returns a conflict. If free AI quota is exhausted or a free provider is temporarily unavailable, keep affected jobs `PENDING` and resume when free capacity returns; do not mark quota exhaustion as a paid-fallback opportunity. Retry scheduling uses `availableAt` and `attemptCount`; the implementation caps processing at five attempts and uses exponential backoff from 30 seconds up to 30 minutes. A processing lease expires after five minutes, may be renewed by its current lease holder, and may be reclaimed after expiry. Each claim replaces `leaseToken`, so an old worker cannot complete or retry a job after it has been reclaimed. Claiming uses PostgreSQL row locks with `SKIP LOCKED` to avoid duplicate concurrent claims. `PENDING` and terminal states have no active lease; `PROCESSING` requires both `startedAt` and `leaseToken`. Never trigger paid fallback or paid usage without explicit prior approval.

### 2.12 ChangeHistory

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `userId` | Owner of the history record; FK to Users |
| `entityType` | Type of changed entity |
| `entityId` | Identifier of the changed entity |
| `action` | Action performed |
| `beforeData` | Previous state as JSON |
| `afterData` | New state as JSON |
| `reason` | Nullable reason for the change |
| `aiProposalId` | Optional reference to related AIProposal |
| `createdAt` | Change timestamp |

ChangeHistory records changes made by AI and by users. History must remain available when the referenced WordProfile, SenseNode, Cluster, or AIProposal is deleted. The implementation must not use cascading deletion that removes history. The `aiProposalId` reference is nullable and must use `ON DELETE SET NULL`; `beforeData` and `afterData` retain the historical snapshots. A database trigger requires a referenced AIProposal to have the same `userId` as its ChangeHistory record. Deleting the owning User still deletes that User's entire history.

ChangeHistory currently provides traceability; Undo/Rollback is not included in the approved scope.

## 3. Foreign-key relationships

| Child table | Field | Parent table |
|---|---|---|
| WordProfiles | `userId` | Users |
| SenseNodes | `wordProfileId` | WordProfiles |
| SenseExamples | `senseNodeId` | SenseNodes |
| WordformBonds | `wordProfileAId` | WordProfiles |
| WordformBonds | `wordProfileBId` | WordProfiles |
| MeaningBonds | `senseNodeAId` | SenseNodes |
| MeaningBonds | `senseNodeBId` | SenseNodes |
| Clusters | `userId` | Users |
| Clusters | `parentClusterId` | Clusters |
| ClusterMemberships | `clusterId` | Clusters |
| ClusterMemberships | `senseNodeId` | SenseNodes |
| AIProposals | `userId` | Users |
| CalibrationExamples | No owner (`userId` absent) | — (global shared data) |
| AIJobs | `userId` | Users |
| ChangeHistory | `userId` | Users |
| AuthSessions | `userId` | Users |
| RefreshTokenUses | `sessionId` | AuthSessions |
| ChangeHistory | `aiProposalId` | AIProposals (optional) |

All relationships must preserve same-user ownership. A normal foreign key proves that a referenced row exists; it does not, by itself, prove that both endpoints have the same `userId`. Backend validation and appropriate database-level constraints must enforce this invariant.

## 4. Delete behavior

| Deleted record | Approved behavior |
|---|---|
| User | Delete all data owned by that User, including AIJobs, ChangeHistory, and AuthSessions (with their RefreshTokenUses); shared CalibrationExamples are unaffected |
| WordProfile | Delete its SenseNodes and related WordformBonds |
| SenseNode | Delete its SenseExamples, related MeaningBonds, and ClusterMemberships |
| Cluster | Delete its ClusterMemberships and descendant Clusters |
| AIProposal | Do not delete related ChangeHistory |
| AuthSession | Delete its consumed RefreshTokenUses |
| MeaningBond | Delete only that Bond |
| WordformBond | Delete only that Bond |

ChangeHistory must be retained when a referenced entity is deleted. Deleting the User is the explicit exception: all data owned by that User, including that User's history, is deleted.

## 5. Unique constraints

| Table | Unique rule |
|---|---|
| Users | `username` |
| WordProfiles | `(userId, headword, lexicalType)` |
| WordformBonds | Unordered pair of WordProfile endpoints |
| MeaningBonds | Unordered pair of SenseNode endpoints |
| ClusterMemberships | `(clusterId, senseNodeId)` |
| SenseExamples | No content-based uniqueness |
| Clusters | Names may repeat |
| CalibrationExamples | No additional uniqueness rule approved |
| AIJobs | `(userId, idempotencyKey)` |
| AuthSessions | `refreshTokenHash` |
| RefreshTokenUses | `tokenHash` |

The unordered-pair rules must be enforced safely in the database/application so concurrent requests cannot create reversed duplicates.

## 6. Implementation status and production migration inventory

The current codebase includes authenticated Domain APIs, shared CalibrationExamples (60 records), the AIJobs queue, Gemini adapter/contracts, AIProposal lifecycle and worker integration, the persistent vocabulary/graph workspace, manual CEFR assignment/filtering, batch Import & AI Review, and the UI-1.0 Appearance Theme Engine. Full production cross-account acceptance remains outstanding. Database-level ownership and integrity guards do not replace application authorization.

All twelve checked-in migrations are merged into `main` and the complete migration chain is exercised by CI against an ephemeral PostgreSQL database. Owner-provided Render logs additionally confirm that all twelve migrations then present were applied to Neon production on 12–13 December 2026.

| Migration | Main | Ephemeral CI | Neon production |
|---|---|---|---|
| `20261210000000_initial` | Merged | Verified | Owner-reported applied |
| `20261210010000_ownership_integrity` | Merged | Verified | Owner-reported applied |
| `20261210020000_auth_sessions` | Merged | Verified | Owner-reported applied |
| `20261210030000_refresh_token_reuse_detection` | Merged | Verified | Owner-reported applied |
| `20261210040000_single_admin_invariant` | Merged | Verified | Owner-reported applied |
| `20261210050000_preserve_single_admin` | Merged | Verified | Owner-reported applied |
| `20261211000000_global_calibration_examples` | Merged | Verified | Not confirmed |
| `20261211010000_ai_jobs_queue_leases` | Merged | Verified | Not confirmed |
| `20261211020000_ai_proposal_job_link` | Merged | Verified | Not confirmed |
| `20261211030000_word_profile_cefr_band` | Merged | Verified | Not confirmed |
| `20261212000000_restrict_directional_dimensions` | Merged (PR #60) | Verified | Applied — Render log (12–13 Dec 2026) |\n| `20261212010000_user_appearance_preferences` | Merged (PR #92) | Verified | Applied — Render log (13 Dec 2026) |

Do not infer production status from a merge, CI run, successful build, or ephemeral migration test. The production statuses above are based specifically on the owner-provided Render log. Before any future production migration operation, inspect the actual Neon migration state using the approved production connection, review the SQL, and obtain explicit authorization. Never reset production or manually mark a migration applied to bypass an error.

Routine remaining work:
1. Complete end-to-end multi-user ownership and role acceptance.
2. Continue UI-1.0 responsive/accessibility/contrast/visual QA and verify cross-account Appearance isolation; keep Gemini disabled until free-tier-only and billing safety are independently confirmed.
3. Complete remaining production session/password acceptance checks.

The complete SenseNode fields and concrete CalibrationExamples/AIJobs schema are defined above and in [01 — Core Data Model](01_CORE_DATA_MODEL.md).


### 2.13 AuthSessions

Authentication sessions support the approved JWT Access Token + Refresh Token design. Each session belongs to one User and is revoked automatically when that User is deleted.

| Field | Meaning / rule |
|---|---|
| `id` | UUID primary key; referenced by access-token claims |
| `userId` | Session owner; FK to Users |
| `refreshTokenHash` | Unique SHA-256 digest of the opaque refresh token; never store the raw token |
| `expiresAt` | Refresh-session expiration timestamp |
| `revokedAt` | Nullable revocation timestamp; non-null means the session is inactive |
| `lastUsedAt` | Nullable timestamp of the latest successful refresh |
| `createdAt` | Session creation timestamp |

Multiple sessions per User are supported. Refresh tokens are rotated; only the current token digest is stored. Logout revokes the corresponding session. Password reset revokes all sessions belonging to the affected User. Access tokens have a short lifetime (approximately 15 minutes) and are tied to an active session.

### 2.14 RefreshTokenUses

RefreshTokenUses stores the SHA-256 hashes of refresh tokens that have already been consumed during rotation. It allows the authentication service to detect reuse of an old token and revoke the affected session.

| Field | Meaning / rule |
|---|---|
| `id` | UUID primary key |
| `sessionId` | Owning AuthSession; FK to AuthSessions |
| `tokenHash` | Unique SHA-256 digest of a consumed refresh token; never store the raw token |
| `usedAt` | Timestamp when the token was consumed |

Each consumed-token record belongs to exactly one AuthSession. Deleting the session cascades to its RefreshTokenUses. The records are retained only as long as the parent session is retained; expired/revoked sessions and their consumed-token hashes are cleaned up after the approved 30-day retention period. A reused consumed token causes the associated session to be revoked.
