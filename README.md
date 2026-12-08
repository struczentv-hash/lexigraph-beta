# LEXIGRAPH — Project Guide

**Version:** 1.0  
**Date:** 08 December 2026

Lexigraph is an English vocabulary knowledge graph. It models lexical items, individual senses, semantic relationships, and semantic clusters.

## Guide index

1. [Project overview](docs/00_PROJECT_OVERVIEW.md)
2. [Core data model](docs/01_CORE_DATA_MODEL.md)
3. [Bond system](docs/02_BOND_SYSTEM.md)
4. [Wordform Engine](docs/03_WORDFORM_ENGINE.md)
5. [Meaning Engine](docs/04_MEANING_ENGINE.md)
6. [Similarity calibration](docs/05_SIMILARITY_CALIBRATION.md)
7. [Cluster Engine](docs/06_CLUSTER_ENGINE.md)
8. [AI operating guide](docs/07_AI_OPERATING_GUIDE.md)
9. [Open questions](docs/08_OPEN_QUESTIONS.md)

## Status conventions

- **DECIDED** — explicitly agreed product behavior.
- **PROPOSED** — recommendation not yet approved.
- **OPEN** — unresolved question.
- **REJECTED** — explicitly ruled out; do not reintroduce without discussion.

## Core principles

- Model meanings, not merely word strings.
- Keep Word Profiles separate from Sense Nodes.
- Treat Bonds as specific typed relationships.
- Do not confuse semantic similarity with topic association or category membership.
- Do not infer a relationship transitively.
- Preserve user corrections and decision history.
- Do not implement major architectural choices before the user approves the architecture.
