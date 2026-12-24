# 01 — Core Data Model

## 1. Word Profile

A Word Profile represents one supported lexical item. Its lexical type is one of:
- `WORD`
- `PHRASE`
- `IDIOM`

Approved WordProfile fields:
- `id`
- `userId`
- `headword`
- `lexicalType`
- `pronunciation` — AmE IPA only
- `cefrBand` — nullable CEFR level (`A1`, `A2`, `B1`, `B2`, `C1`, or `C2`), assigned manually by the user; AI assignment is deferred
- `createdAt`
- `updatedAt`

A Word Profile is not itself a meaning. Do not attach sense-specific semantic relationships directly to the entire Word Profile. Phrase and Idiom items may have Word Profiles, but cannot own Wordform Bonds.

## 2. Sense Node

A Sense Node represents one distinct meaning of a lexical item and belongs to exactly one Word Profile.

**APPROVED — SenseNode fields:**

| Field | Type | Required? | Rule |
|---|---|---|---|
| `id` | UUID | Yes | Primary identifier |
| `wordProfileId` | UUID | Yes | References its parent WordProfile |
| `partOfSpeech` | Enum | Yes | POS for this specific sense |
| `definition` | Text | No (nullable) | Optional English definition; absence does not block SenseNode creation |
| `vietnameseMeaning` | Text | Yes | Vietnamese meaning |
| `context` | Text | No (nullable) | Usage context |
| `register` | Text | No (nullable) | Register/style information |
| `connotation` | Text | No (nullable) | Connotative nuance |
| `intensity` | Text | No (nullable) | Free-form description of intensity |
| `createdAt` | Timestamp | Yes | Creation time |
| `updatedAt` | Timestamp | Yes | Last update time |

Additional approved rules:
- The English `definition` is optional/nullable. Its absence does not block SenseNode creation; `partOfSpeech` and `vietnameseMeaning` remain required.
- Part of speech is stored on each Sense Node. One headword can have senses with different grammatical functions.
- `context`, `register`, `connotation`, and `intensity` are nullable.
- `intensity` is free-form text, not a fixed numeric scale or a predefined set of labels.
- SenseNode ownership is derived through its parent WordProfile; it does not require a separate `userId` column.
- A Sense Node may have multiple examples. Examples are stored in the separate `SenseExamples` table.
- Sense Node information is displayed within its parent Word Profile interface, while each Sense Node remains a distinct data record.
- Polysemous words use separate Sense Nodes when meanings are genuinely distinct; minor contextual or register nuances do not automatically require separate nodes.

The supported import types are strictly `WORD`, `PHRASE`, and `IDIOM`. Grammar structures are not supported lexical items; if submitted for import, the backend must reject them rather than create a Word Profile or Sense Node.

Approved English Part-of-Speech enum values for each Sense Node:
`NOUN`, `VERB`, `ADJECTIVE`, `ADVERB`, `PRONOUN`, `DETERMINER`, `PREPOSITION`, `CONJUNCTION`, `INTERJECTION`.
Auxiliary verbs are classified as `VERB`; articles are classified as `DETERMINER`.

## 3. Relationship ownership

| Relationship / data | Connects or belongs to |
|---|---|
| Wordform Bond | Word Profile ↔ Word Profile |
| Similarity Bond | Sense Node ↔ Sense Node |
| Antonym Bond | Sense Node ↔ Sense Node |
| Cluster Membership | Sense Node → Cluster |
| Same Word Connection | Sense Nodes within one Word Profile |
| Sense Example | One Sense Node |

## 4. Same Word Connection

Same Word Connection is a special structural connection between senses belonging to the same Word Profile.

It is not a normal semantic Bond:
- it has no Strength;
- it has no Confidence;
- it does not claim that the senses are semantically similar.

Selecting a Sense Node should open the shared Word Profile and highlight the selected sense. Selecting another sense should navigate to that sense.

It must not be treated as a Meaning Bond or included in Similarity/Antonym scoring.

## 5. User ownership

In the current pre-2.0 production schema, personal data is owned directly by `userId` and there is no Workspace entity. The approved 2.0 target adds Workspace references without moving or duplicating canonical records.

Root/owner-scoped records such as WordProfiles, Clusters, AIProposals, CalibrationExamples, AIJobs, and ChangeHistory carry `userId`. Dependent records inherit ownership through their parent/entity relationships. The backend must verify that every linked object belongs to the same User.

## 6. Data integrity and history

Automated operations must not silently erase user corrections, historical evidence, or decision history. If AI proposes merging, splitting, moving, or deleting entities, affected Bonds and Cluster Memberships must be checked so that no invalid links remain.

See [10 — Database Schema](../technical/02_database_schema.md) for approved tables, relationships, deletion behavior, and unique constraints.


## 7. Lexigraph 2.0 — Workspace membership (approved target)

The current production schema has no Workspace entity. The approved 2.0 target is defined in [Lexigraph 2.0 Architecture and Roadmap](../roadmap/05_lexigraph-2.0.md); this section records its core domain invariants.

- Each User retains one canonical personal Word Database. WordProfiles and SenseNodes are not duplicated per Workspace.
- One WordProfile represents one lexical item across all its parts of speech. Multiple POS-specific SenseNodes remain children of that same WordProfile.
- Every User has exactly one automatically provisioned Default Workspace; it can be renamed but cannot be deleted while it remains the default.\n- Users may create and rename additional owned Workspaces.\n- A Workspace references WordProfiles through WorkspaceWordProfile membership.
- Adding a WordProfile defaults to selection mode ALL: all current and future SenseNodes of that WordProfile are included.
- A user may switch a membership to CUSTOM, in which case only explicitly selected WorkspaceSenseNode rows are included. Newly created senses do not silently enter a CUSTOM membership.
- Workspace membership removal never deletes canonical WordProfiles, SenseNodes, examples, Bonds, or Clusters.
- Workspace graph views are filtered projections. MeaningBonds appear only when both SenseNode endpoints are included; WordformBonds appear only when both WordProfiles are included.
- Sharing a Workspace or appearing in the same Workspace does not create semantic Bonds or Cluster memberships.
- Every Workspace and membership operation must enforce same-user ownership and transactional integrity.

The exact target schema, migration sequence, TSV import behavior, and vocabulary-pack workflow are maintained in the linked 2.0 roadmap. The target is not implemented until its migration and application code are separately approved, merged, and deployed.
