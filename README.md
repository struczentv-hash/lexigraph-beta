# LEXIGRAPH — Project Guide

**Version:** 1.2  
**Date:** 10 December 2026

Lexigraph is a multi-user English vocabulary knowledge graph. It models lexical items, individual senses, semantic relationships, and semantic clusters. Each regular user owns an isolated personal dataset.

## Development requirements

- Node.js 22.12.0 or newer.
- npm (included with Node.js).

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
11. [Database schema — DECISIONS APPROVED](docs/10_DATABASE_SCHEMA.md)

## Status conventions

- DECIDED — explicitly agreed product behavior.
- APPROVED — architecture or implementation direction explicitly approved by the user.
- PROPOSED — recommendation not yet approved.
- OPEN — unresolved.
- REJECTED — explicitly ruled out; do not reintroduce without discussion.

## Core principles

- Model meanings, not merely word strings.
- Keep Word Profiles separate from Sense Nodes.
- Treat Bonds as specific typed relationships.
- Do not infer a relationship transitively.
- Do not confuse semantic similarity with topic association or category membership.
- Enforce user-data isolation in the backend and database, not only in the frontend.
- Preserve user corrections and decision history.
- Do not incur paid service charges without explicit prior user approval.

## Current technical status

The repository contains the vocabulary import prototype, domain foundation, and NestJS API with Prisma integration, PostgreSQL migrations, integrity constraints, authentication, controlled single-ADMIN bootstrap, Account Management API, and role/ownership authorization. The Phase 1.3 login screen and role-aware account console are being implemented in PR #28. Persistent Domain APIs, AI workflows, and the Graph Workspace remain pending. Production Neon/Render configuration, migration, and deployment remain deferred and require explicit authorization.

## Frontend authentication

The frontend calls the existing /api/auth and /api/users endpoints. Set VITE_API_BASE_URL to the backend origin when frontend and backend are hosted separately. Local development proxies /api to localhost:3000 by default. Access and Refresh Tokens are held in React memory only; refreshing the page requires a new sign-in. Configure the API CORS allowlist for the exact frontend origin before separate-origin deployment.
