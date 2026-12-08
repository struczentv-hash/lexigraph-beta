# LEXIGRAPH — Project Guide

**Version:** 1.1  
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
10. [Technical architecture — APPROVED](docs/09_TECHNICAL_ARCHITECTURE.md)

## Status conventions

- **DECIDED** — explicitly agreed product behavior.
- **APPROVED** — architecture or implementation direction explicitly approved by the user.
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
- Implement within the approved architecture; seek approval before materially changing product semantics, data integrity, security/privacy, cost, maintainability, or user-visible behavior.

## Current technical status

The approved architecture is documented in [09 — Technical Architecture](docs/09_TECHNICAL_ARCHITECTURE.md). The current application foundation is an initial scaffold, not a completed implementation of the Engines, backend, database, or AI workflow.
