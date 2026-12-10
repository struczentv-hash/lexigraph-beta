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
12. [Production rollout plan](docs/11_PRODUCTION_ROLLOUT_PLAN.md)
13. [Production progress & handover](docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md)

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

The repository contains the vocabulary import prototype, domain foundation, and NestJS API with Prisma integration, PostgreSQL migrations, integrity constraints, authentication, controlled single-ADMIN bootstrap, Account Management API, and role/ownership authorization. Phase 1.3 authentication UI, first-run ADMIN setup UI, API build hardening, and the production rollout plan have been merged. The Neon migrations were applied successfully according to the owner's terminal output, and the Render API readiness endpoint has returned database `ok`. The Netlify production frontend currently returns a 404 and its deployment/domain status remains unresolved; the first ADMIN has not been created. Persistent Domain APIs, AI workflows, and the Graph Workspace remain pending. See [Production Progress & Handover](docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md) for verified status, blockers, and next steps.

## Frontend authentication

The frontend calls the existing /api/auth and /api/users endpoints. Set `VITE_API_BASE_URL` to the Render API origin (for example, `https://your-api-service.onrender.com`, without a trailing `/api`) in Netlify environment variables. Apply it to both **Production** and **Deploy Previews**, then trigger a new deploy so Vite embeds the value in the frontend build. If it is missing in a production build, the UI now reports the missing configuration instead of sending `/api` requests to the Netlify site and receiving a misleading 404. Local development continues to use Vite's `/api` proxy to `http://localhost:3000`. On Render, set `CORS_ALLOWED_ORIGINS` to a comma-separated list of exact trusted frontend origins (for example, `https://lexigraph-beta.netlify.app,https://deploy-preview-29--lexigraph-beta.netlify.app`). The API rejects browser origins not in this list; do not use `*`. Update the list if the Netlify site or preview domain changes. Access and Refresh Tokens are held in React memory only; refreshing the page requires a new sign-in.
