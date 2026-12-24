# Lexigraph — Product Overview

## Product vision

Lexigraph is a personal English vocabulary knowledge graph for learning, organizing, and exploring words through their meanings and relationships. It models vocabulary at the level of individual senses rather than treating each English headword as a single undifferentiated meaning.

The product is designed to help learners build a structured, navigable map of vocabulary: what a word means in a particular sense, how that sense relates to another, how word forms are connected, and which meanings belong to a useful conceptual cluster.

## Core concepts

- **Word Profile:** the account-owned lexical entry for an English word or multiword expression.
- **Sense Node:** one distinct meaning belonging to a Word Profile. Different senses of the same headword remain separately represented.
- **Bond:** a typed relationship between two eligible domain items. Meaning Bonds connect Sense Nodes; Wordform Bonds connect Word Profiles.
- **Cluster:** a user-owned grouping of Sense Nodes that share meaningful semantic properties. Cluster membership does not itself assert a Similarity or Antonym Bond.

The detailed approved rules are maintained in the [feature specifications](features/01_core_data_model.md).

## Product scope

Lexigraph includes:
- Personal vocabulary profiles and distinct meanings.
- Typed semantic relationships, including Similarity and Antonym.
- Wordform relationships based on supported etymological or morphological evidence.
- Hierarchical semantic Clusters and explicit membership.
- Vocabulary import and review workflows.
- Shared Similarity calibration references.
- Graph exploration, relationship management, and change history.
- Account-specific data ownership and role-aware administration.
- Appearance preferences and a media system for avatars/backgrounds, subject to the provider constraints in the [Media System specification](features/07_media_system.md).

## Multi-user model

Each account has an isolated personal vocabulary graph. Ownership is enforced by the backend and database, not merely by the frontend. ADMIN has the approved administrative access described in the account and authorization specifications; regular USER accounts are limited to their own personal data, except for explicitly shared system-wide reference data and published system media.

## Product principles

- Model meanings, not merely word strings.
- Keep Word Profiles separate from Sense Nodes.
- Use explicit typed relationships; do not infer relationships transitively.
- Distinguish semantic similarity from shared topics or category membership.
- Preserve canonical sense identity and user corrections.
- Treat uncertain linguistic evidence as uncertain rather than inventing a relationship.
- Keep user data isolated and enforce domain invariants server-side.
- Respect the explicit [owner decisions](Owner_Decisions.md).

## Further decisions

The current approval boundaries and owner-side plans are maintained in [Owner Decisions](Owner_Decisions.md).


## Lexigraph 2.0 direction

The approved 2.0 target gives each User one canonical personal Word Database and allows multiple Workspaces to organize references to its WordProfiles and SenseNodes. Every User has an automatically provisioned Default Workspace and may create additional Workspaces or rename owned Workspaces; the Default Workspace cannot be deleted while it remains the account default. A Workspace includes all senses of a WordProfile by default, with an option to customize inclusion to selected senses. Workspace membership never duplicates or deletes canonical vocabulary.

The approved roadmap also introduces bulk TSV import (one row per SenseNode, with safe match/reuse and creation of valid unknown words on commit) and a curated Vocabulary Pack Library whose primary action is Add to Workspace. These are approved architectural directions, not claims that the features are already implemented. See [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md).
