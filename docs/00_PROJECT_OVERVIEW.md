# 00 — Project Overview

## 1. Product purpose

Lexigraph is an English vocabulary knowledge graph designed to help learners understand how lexical items and their individual meanings relate to one another.

The system should represent:
- lexical items and their word-level information;
- individual senses of polysemous words;
- word-form relationships;
- similarity and antonymy between senses;
- semantic clusters and their hierarchy.

The graph must represent meaningful linguistic relationships rather than merely grouping words that appear in the same topic.

## 2. Core concepts

### Word Profile
The overall profile of one lexical item. It stores information shared at the word level, such as the headword, pronunciation, applicable part of speech, and word forms. A Word Profile may contain multiple Sense Nodes.

### Sense Node
One specific meaning of a lexical item. It stores meaning-specific information such as definition, Vietnamese meaning, context, register, connotation, intensity, and examples/evidence.

### Bond
A typed relationship connecting two compatible entities. A Bond must describe a specific relationship, not a vague association.

### Cluster
A semantic grouping of Sense Nodes that share meaningful semantic properties. A Cluster is not a Bond.

## 3. Product invariants

- Wordform Bonds connect Word Profiles.
- Similarity and Antonym Bonds connect Sense Nodes.
- Cluster membership connects Sense Nodes to Clusters.
- A Cluster does not automatically create a Similarity or Antonym Bond.
- Topic association alone is not sufficient evidence for Similarity.
- A relationship between A and B and another between B and C does not prove a relationship between A and C.
- Preserve Word Profiles, Sense Nodes, Bonds, user corrections, and decision history during automated restructuring.

## 4. Approved technical direction

**APPROVED:** The initial technical architecture has been approved and is specified in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

The architecture uses a Modular Monolith with a React + TypeScript + Vite frontend, Cytoscape.js graph visualization, a TypeScript API backend, and PostgreSQL. AI integration is server-side and operates through validated proposals rather than direct writes.

## 5. Current development approach

Develop from the current repository and approved Guide. Do not assume that any previous codebase, implementation, or architecture remains valid.

Implementation may proceed within the approved architecture. Material changes to product semantics, the data model, data integrity, security/privacy, cost, long-term maintenance, or user-visible behavior require a proposal and user approval before implementation.

The current application foundation is an initial scaffold. It must not be described as a completed Graph Workspace or completed Engine implementation.
