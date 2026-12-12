# LEXIGRAPH — Project Guide

**Project Guide version:** 1.4  
**Date:** 12 December 2026

The Project Guide version tracks this guide's documentation revision; `The Ongoing.md` uses a separate version for the live status and change history.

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

## Current technical and production status

The production stack is:
- **Frontend:** React + TypeScript + Vite, deployed through Cloudflare Workers Static Assets.
- **Backend:** NestJS API hosted on Render at `https://lexigraph-beta.onrender.com`.
- **Database:** PostgreSQL hosted on Neon.
- **Production frontend:** [https://lexigraph-beta.struczentv.workers.dev/](https://lexigraph-beta.struczentv.workers.dev/).

The owner has confirmed successful production creation of the first ADMIN, ADMIN login, ADMIN creation of a USER account, USER login, and denial of ADMIN privileges to the USER account. PR #47 fixed the first-ADMIN bootstrap advisory-lock query; PR #48 fixed the corresponding login session advisory-lock query. The frontend-to-API connection was also confirmed after correcting Render CORS.

The backend domain APIs, shared calibration collection, AIJobs queue, Gemini provider, analysis contracts, AIProposal lifecycle, and worker integration are implemented. Phase 2.5.1 has delivered persistent vocabulary CRUD for WordProfiles, SenseNodes, and SenseExamples. Phase 2.5.2 has delivered the interactive graph explorer, Bond controls, and Cluster management. PR #58 adds optional manual CEFR assignment (`A1`–`C2`) to WordProfiles and Standard/Custom graph filters. Standard mode supports multiple selected bands and shows only Bonds with both endpoints visible. Custom mode shows all profiles in one primary band plus directly bonded profiles in explicitly allowed bands, with exactly one-hop expansion and no recursion. Antonym Filter can be combined with CEFR filtering. AI band assignment is deferred. The CEFR and Directional Attribute migrations are merged into `main`; their production application is not yet confirmed. Import/review UI and end-to-end multi-user acceptance remain outstanding. Gemini remains disabled until free-tier-only eligibility and billing safety are independently confirmed.

See [The Ongoing](The%20Ongoing.md) for the live implementation roadmap and [Production Progress & Handover](docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md) for production acceptance evidence and outstanding checks.

## Frontend and API configuration

Production frontend API requests default to the Render API origin and use the `/api` path. Local Vite development uses the `/api` proxy. If `VITE_API_BASE_URL` is explicitly set, it takes precedence and should contain the API origin only (for example, `https://lexigraph-beta.onrender.com`), without a trailing `/api`.

On Render, `CORS_ALLOWED_ORIGINS` must contain the exact trusted frontend origin(s), comma-separated, without wildcard. Preserve existing allowed origins when adding a new one. The current production Worker origin is `https://lexigraph-beta.struczentv.workers.dev`. Do not put database credentials, JWT secrets, or Gemini API keys in frontend variables or source control.

Access and Refresh Tokens are held in React memory only; refreshing the page requires a new sign-in under the current design.
