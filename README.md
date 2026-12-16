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

The production stack remains:
- **Frontend:** React + TypeScript + Vite, deployed through Cloudflare Workers Static Assets.
- **Backend:** NestJS API hosted on Render at `https://lexigraph-beta.onrender.com`.
- **Database:** PostgreSQL hosted on Neon.
- **Production frontend:** [https://lexigraph-beta.struczentv.workers.dev/](https://lexigraph-beta.struczentv.workers.dev/).

Owner-confirmed production behavior includes first ADMIN bootstrap/login, ADMIN-created USER accounts, USER login and role restriction, and Dark/Light Appearance persistence after Save, Reload, and Logout → Login. Render logs from 13 December 2026 confirmed 12 migrations applied at that deployment; later Media System migrations and the M7 account-lifecycle migration are **not confirmed applied to Neon**.

Media System status: PR #111 M0/M1 and PR #112 M2 are merged; PR #113 M3–M6 is merged at `f6b61d5bc9e372c0f37e000d7695297f98ad197d`. M7 account deletion/recovery and M8 automated checks are implemented on the PR #114 code line and carried into PR #115 because PR #114 was not merged and is now closed as superseded by PR #115; `main` has not advanced beyond PR #113. Automated CI is not proof of live R2 transfers or rendered UI QA. M8 live R2 and desktop/mobile USER/ADMIN QA remain unverified.

PR #115 includes a protected, manual, main-only M9 rollout workflow. It does not deploy automatically from a feature-branch push; it can run only from `main`, after explicit deployment confirmation and confirmation that M8 external QA passed. No production bucket, credentials, migrations, or deployment have been changed by PR #115.

Do not reset Neon, enable Gemini, use paid AI fallback, auto-upgrade hosting/storage, or incur paid overage. R2's application-side meter is best-effort rather than a hard billing cap. See [The Ongoing](The%20Ongoing.md), [Development Roadmap](docs/14_DEVELOPMENT_ROADMAP.md), [Media System Technical Specification](docs/17_MEDIA_SYSTEM_TECHNICAL_SPEC.md), and [Production Progress & Handover](docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md) for current status and gated rollout steps.

## Gemini provider configuration

The backend Gemini adapter defaults to `gemini-3.5-flash-lite`. `GEMINI_MODEL` can override the model server-side. The provider remains disabled unless `GEMINI_ENABLED=true`, a server-side `GEMINI_API_KEY` is present, and `GEMINI_FREE_TIER_ONLY=true`. These application flags do not verify Google project eligibility, quotas, or billing status. Keep Gemini disabled until free-tier access and billing safety are independently confirmed; never add a paid fallback or place the API key in frontend configuration.

## Frontend and API configuration

Production frontend API requests default to the Render API origin and use the `/api` path. Local Vite development uses the `/api` proxy. If `VITE_API_BASE_URL` is explicitly set, it takes precedence and should contain the API origin only (for example, `https://lexigraph-beta.onrender.com`), without a trailing `/api`.

On Render, `CORS_ALLOWED_ORIGINS` must contain the exact trusted frontend origin(s), comma-separated, without wildcard. Preserve existing allowed origins when adding a new one. The current production Worker origin is `https://lexigraph-beta.struczentv.workers.dev`. Do not put database credentials, JWT secrets, or Gemini API keys in frontend variables or source control.

Access and Refresh Tokens are held in React memory only; refreshing the page requires a new sign-in under the current design.
