# 10 — Database Schema

**Status:** Product-level database decisions APPROVED  
**Last updated:** 10 December 2026  
**Implementation status:** Initial Prisma schema scaffold added under `apps/api/prisma/schema.prisma`; Prisma schema validation passes in CI. Database-level constraints/migrations and persistence integration remain pending.

This document records the database decisions approved in the design discussion. It distinguishes approved product/data rules from technical details that still need implementation work.

## 1. Ownership model

**APPROVED:** Lexigraph uses `userId` directly to manage ownership and isolation. There is no `Workspaces` table and no `workspaceId`.

- Every regular User has a separate personal vocabulary graph.
- Admin can access all users' data.
- A regular User can access only records belonging to that User.
- Backend authorization is mandatory; frontend filtering alone is insufficient.
- Every linked object must belong to the same User. A Bond, Cluster membership, or parent-child Cluster relationship must never cross user boundaries.

Root/owner-scoped records carry `userId`: WordProfiles, Clusters, AIProposals, CalibrationExamples, AIJobs, and ChangeHistory. Dependent records inherit ownership through their parent/entity relationships and must be validated accordingly.

## 2. Approved tables

The approved model contains 12 tables:

1. Users
2. WordProfiles
3. SenseNodes
4. SenseExamples
5. WordformBonds
6. MeaningBonds
7. Clusters
8. ClusterMemberships
9. AIProposals
10. CalibrationExamples
11. AIJobs
12. ChangeHistory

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
- Create the first `ADMIN` account through a controlled CLI/manual bootstrap process.
- After the first `ADMIN` exists, only an `ADMIN` may create new accounts and assign usernames/passwords; there is no public self-registration.
- Admin controls usernames; regular Users cannot change their usernames.
- Users may change their own passwords.
- Admin may set/reset a password but cannot view the current password.
- Password length is 8–128 characters. Spaces are allowed; no mandatory character-composition rules are imposed.
- Passwords are stored using Argon2id password hashing, never plaintext.
- Do not hardcode a default ADMIN username/password; bootstrap credentials are supplied during the controlled initial setup.
- Admin has access to all users' data; regular Users have access only to their own data.

### 2.2 WordProfiles

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `userId` | Owner; FK to Users |
| `headword` | Lexical item |
| `lexicalType` | `WORD`, `PHRASE`, or `IDIOM` |
| `pronunciation` | AmE IPA only; no BrE field |
| `createdAt` | Creation timestamp |
| `updatedAt` | Update timestamp |

Unique constraint: `(userId, headword, lexicalType)`.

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

Unique rule: the unordered pair of WordProfile endpoints is unique; A–B and B–A are the same pair. No self-link. Phrase and Idiom profiles cannot be endpoints.

### 2.6 MeaningBonds

Meaning Bonds connect two SenseNodes. There are two types: `SIMILARITY` and `ANTONYM`.

Approved constraints:
- No self-link.
- Endpoint pair is unordered for duplicate detection.
- At most one active MeaningBond per unordered SenseNode pair.
- Similarity and Antonym are mutually exclusive for the same pair.
- Similarity Strength is an integer from 0 to 100 and measures semantic closeness, not confidence.
- Antonym Strength is fixed at 0.
- `antonymMode` is nullable: `GRADABLE`, `COMPLEMENTARY`, or `CONVERSE` when `type=ANTONYM`; it must be NULL for `SIMILARITY`. The UI control is labelled **Antonym Filter**; the database property remains `antonymMode`.
- `senseNodeAId` and `senseNodeBId` are neutral endpoints; the pair is unordered for uniqueness.
- `directionalAttributes` is a nullable JSON array of objects: each object has `dimension` (`INTENSITY`, `SPECIFICITY`, `FORMALITY`, `CONNOTATION`, `CONTEXTUAL_SCOPE`) and `relation` (`A_LESS_THAN_B`, `A_GREATER_THAN_B`, `A_EQUAL_TO_B`). Reverse endpoint ordering requires inverting the relation.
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

Clusters support an unlimited parent-child hierarchy. Cycles and cross-user parent-child links are forbidden.

A new Cluster requires at least four suitable SenseNodes. This threshold applies only at creation; an existing Cluster remains valid if membership later falls below four.

### 2.8 ClusterMemberships

| Field | Meaning / rule |
|---|---|
| `id` | Primary key |
| `clusterId` | FK to Clusters |
| `senseNodeId` | FK to SenseNodes |
| `createdAt` | Creation timestamp |
| `updatedAt` | Last update timestamp |

A SenseNode may belong to multiple Clusters; a Cluster may contain multiple SenseNodes. Unique constraint: `(clusterId, senseNodeId)`. The Cluster and SenseNode must belong to the same User.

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

CalibrationExamples stores user-specific calibration evidence used to estimate Similarity Strength.

Approved rules:
- Each record is owned by one User through `userId`.
- Calibration data is private to that User and must not be shared across users or treated as global calibration truth.
- The user's scored calibration examples are separate from active MeaningBonds and are not graph entities.
- Exact physical field names and representation of the example pair, score, and any notes remain implementation details; preserve the approved ownership and calibration semantics.

### 2.11 AIJobs

AIJobs stores queued AI work and is separate from AIProposals.

Approved rules:
- Each job is scoped to one User through `userId`.
- The job record tracks its work/status, retry information, and idempotency so retries or quota recovery do not duplicate completed processing.
- A queued AIJob is not an AIProposal with status `PENDING`; the two records represent different lifecycle stages.
- If free AI quota is exhausted or a free provider is temporarily unavailable, keep affected jobs queued/pending and resume when free capacity returns.
- Never trigger paid fallback or paid usage without explicit prior approval.
- Exact field names, status enum, retry policy, and idempotency-key scope remain implementation details and must not alter these approved behaviors.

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

ChangeHistory records changes made by AI and by users. History must remain available when the referenced WordProfile, SenseNode, Cluster, or AIProposal is deleted. The implementation must not use cascading deletion that removes history. The `aiProposalId` reference is nullable and must use `ON DELETE SET NULL`; `beforeData` and `afterData` retain the historical snapshots.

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
| CalibrationExamples | `userId` | Users |
| AIJobs | `userId` | Users |
| ChangeHistory | `userId` | Users |
| ChangeHistory | `aiProposalId` | AIProposals (optional) |

All relationships must preserve same-user ownership. A normal foreign key proves that a referenced row exists; it does not, by itself, prove that both endpoints have the same `userId`. Backend validation and appropriate database-level constraints must enforce this invariant.

## 4. Delete behavior

| Deleted record | Approved behavior |
|---|---|
| User | Delete all data owned by that User, including CalibrationExamples, AIJobs, and ChangeHistory |
| WordProfile | Delete its SenseNodes and related WordformBonds |
| SenseNode | Delete its SenseExamples, related MeaningBonds, and ClusterMemberships |
| Cluster | Delete its ClusterMemberships and descendant Clusters |
| AIProposal | Do not delete related ChangeHistory |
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
| CalibrationExamples | No additional uniqueness rule approved yet |
| AIJobs | Idempotency must prevent duplicate processing; exact database uniqueness rule remains to be finalized |

The unordered-pair rules must be enforced safely in the database/application so concurrent requests cannot create reversed duplicates.

## 6. Remaining implementation checks

These do not reopen approved product decisions:
1. Verify the complete SenseNodes field list against the authoritative domain specification.
2. Select exact Prisma/PostgreSQL representations for JSON fields and directional metadata.
3. Implement unordered-pair uniqueness for Bonds.
4. Enforce same-user ownership across relationships.
5. Choose a ChangeHistory reference/snapshot strategy that survives entity and proposal deletion.
6. Implement recursive Cluster deletion safely and prevent hierarchy cycles.
7. Keep the domain scaffold types/invariants synchronized with these approved decisions before database integration.
8. Finalize the concrete CalibrationExamples field layout while preserving per-user isolation.
9. Finalize AIJobs field names, status lifecycle, retry policy, and idempotency-key scope without changing the approved queue behavior.
