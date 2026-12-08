# 01 — Core Data Model

## 1. Word Profile

A Word Profile represents one lexical item at the word level.

It may contain:
- headword;
- pronunciation;
- part of speech, where applicable;
- word-form information;
- one or more Sense Nodes.

A Word Profile is not itself a meaning. Do not attach sense-specific semantic relationships directly to the entire Word Profile.

## 2. Sense Node

A Sense Node represents one distinct meaning of a lexical item.

It may contain:
- its parent Word Profile;
- a clear definition;
- Vietnamese meaning;
- usage context;
- register;
- connotation;
- intensity;
- examples and supporting evidence.

Polysemous words must be represented with separate Sense Nodes when their meanings are distinct enough to require separate semantic analysis.

## 3. Relationship ownership

| Relationship / data | Connects or belongs to |
|---|---|
| Wordform Bond | Word Profile ↔ Word Profile |
| Similarity Bond | Sense Node ↔ Sense Node |
| Antonym Bond | Sense Node ↔ Sense Node |
| Cluster Membership | Sense Node → Cluster |
| Same Word Connection | Sense Nodes within one Word Profile |

## 4. Same Word Connection

Same Word Connection is a special structural connection between senses belonging to the same Word Profile.

It is not a normal semantic Bond:
- it has no Strength;
- it has no Confidence;
- it does not claim that the senses are semantically similar.

Selecting a Sense Node should open the shared Word Profile and highlight the selected sense. Selecting another sense should navigate to that sense.

The domain model represents this as a structural connection with source/target Sense Node IDs and the shared Word Profile ID. It must not be treated as a Meaning Bond or included in Similarity/Antonym scoring.

## 5. Data integrity

Automated operations must not silently erase:
- Word Profiles;
- Sense Nodes;
- existing Bonds;
- user corrections;
- historical evidence;
- decision history.

If the AI proposes merging, splitting, or moving entities, it must preserve traceability and avoid destructive changes without authorization.
