# LEXIGRAPH — Project Guide

**Project Guide version:** 1.8  
**Date:** 15 December 2026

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
14. [Implementation gap audit & Phase 2.6 roadmap](docs/13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md)
15. [Development History](docs/DEVELOPMENT_HISTORY.md)
16. [UI Rework Roadmap](docs/15_UI_REWORK_ROADMAP.md)
17. [UI-1.0 Responsive & Visual QA Checklist](docs/16_UI_1_0_RESPONSIVE_VISUAL_QA.md)
18. [Media System Technical Specification](docs/17_MEDIA_SYSTEM_TECHNICAL_SPEC.md)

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

The backend domain APIs, shared calibration collection, AIJobs queue, Gemini provider/contracts, AIProposal lifecycle, and worker integration are implemented. Phase 2.5 is complete in the repository: persistent vocabulary workspace (PR #56), graph and relationship workspace (PR #57), manual CEFR assignment and graph filters (PR #58), Import & AI Review integration (PR #62), and account-isolation/role-authorization E2E tests (PR #63). Phase 2.6.1–2.6.6 are also complete in `main` (PRs #67–#76), including the Wordform verifier, Similarity evaluator, Antonym review, AI Cluster operations, and batch import/proposal review UX. PR #77 updated the default Gemini model to `gemini-3.5-flash-lite` without enabling the provider. Phase 2.6.7 ChangeHistory and Phase 2.6.8 regression/integration closeout are implemented and merged (PR #99). UI Rework phases UI-1.1 through UI-1.6 are merged (PRs #100–#105); PR #107's Graph/Bond keyboard-accessibility fixes are also merged with exact-head CI #49071943262 and main-push CI #49075218867 passing. UI-1.7 final QA and documentation closeout remains in progress; the Media System M0/M1 foundation is being implemented in PR #111 (not yet merged); manual rendered, screen-reader, contrast, USER/ADMIN browser, and Cloudflare production checks remain open. Automated CI is separate from production acceptance, which still requires deployed two-user isolation and session/password checks. Render build/deploy logs spanning 12–13 December 2026 confirmed all 12 migrations then present in the repository, including CEFR, Directional Attribute constraints, and the Appearance preference migration, successfully applied to Neon. The owner also confirmed Dark/Light Appearance persists after Save, Reload, and Logout → Login. Gemini remains disabled until free-tier-only eligibility and billing safety are independently confirmed. See the Phase 2.6 roadmap for scope and acceptance criteria.

See [The Ongoing](The%20Ongoing.md) for the live implementation roadmap, [Development Roadmap](docs/14_DEVELOPMENT_ROADMAP.md) for engineering sequencing, [UI Rework Roadmap](docs/15_UI_REWORK_ROADMAP.md) for the approved frontend redesign, and [Production Progress & Handover](docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md) for production acceptance evidence and outstanding checks.

## Gemini provider configuration

The backend Gemini adapter defaults to `gemini-3.5-flash-lite`. `GEMINI_MODEL` can override the model server-side. The provider remains disabled unless `GEMINI_ENABLED=true`, a server-side `GEMINI_API_KEY` is present, and `GEMINI_FREE_TIER_ONLY=true`. These application flags do not verify Google project eligibility, quotas, or billing status. Keep Gemini disabled until free-tier access and billing safety are independently confirmed; never add a paid fallback or place the API key in frontend configuration.

## Frontend and API configuration

Production frontend API requests default to the Render API origin and use the `/api` path. Local Vite development uses the `/api` proxy. If `VITE_API_BASE_URL` is explicitly set, it takes precedence and should contain the API origin only (for example, `https://lexigraph-beta.onrender.com`), without a trailing `/api`.

On Render, `CORS_ALLOWED_ORIGINS` must contain the exact trusted frontend origin(s), comma-separated, without wildcard. Preserve existing allowed origins when adding a new one. The current production Worker origin is `https://lexigraph-beta.struczentv.workers.dev`. Do not put database credentials, JWT secrets, or Gemini API keys in frontend variables or source control.

Access and Refresh Tokens are held in React memory only; refreshing the page requires a new sign-in under the current design.
