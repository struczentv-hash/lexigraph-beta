# Lexigraph

Lexigraph is a multi-user English vocabulary knowledge graph. It organizes English word profiles, individual meanings, typed semantic and wordform relationships, and meaning clusters. Each account has an isolated personal graph, with shared system-wide calibration references.

## Install and run locally

Requirements: Node.js 22.12.0 or newer and npm.

```bash
npm ci
npm run dev
```

To run the API locally, configure `apps/api/.env` using `apps/api/.env.example`, provide local PostgreSQL connection values, then run:

```bash
npm run api:prisma:migrate:deploy
npm run api:dev
```

The API exposes liveness and readiness checks at `/api/health` and `/api/health/ready`. See [the API README](apps/api/README.md) for database setup, Prisma commands, and local ADMIN bootstrap details. These local instructions do not authorize production changes.

## Where to read what

| Document | Purpose |
|---|---|
| [Product overview](docs/Overview.md) | Vision, scope, and core concepts |
| [AI working guide](docs/AI_Guide.md) | Rules for AI-assisted repository work |
| [Feature specifications](docs/features/01_core_data_model.md), [02](docs/features/02_bond_system.md), [03](docs/features/03_wordform_engine.md), [04](docs/features/04_meaning_engine.md), [05](docs/features/05_similarity_calibration.md), [06](docs/features/06_cluster_engine.md), [07](docs/features/07_media_system.md) | Approved behavior for each feature |
| [Technical architecture](docs/technical/01_architecture.md) | Application architecture and boundaries |
| [Database schema](docs/technical/02_database_schema.md) | Data model and integrity rules |
| [Roadmap 01](docs/roadmap/01_phase-1_foundation.md), [02](docs/roadmap/02_phase-2_core-engines.md), [03](docs/roadmap/03_ui-rework.md), [04](docs/roadmap/04_media-system.md), [05 — Lexigraph 2.0](docs/roadmap/05_lexigraph-2.0.md) | Phase and track goals and milestones |
| [Owner decisions](docs/Owner_Decisions.md) | Explicitly approved, planned, and prohibited decisions |
| [Development history](docs/Development_History.md) | Chronological merged-work record |
| [Current working context](docs/The_Ongoing.md) | Context for the current major phase |
| [Open items](docs/The_Opened.md) | Unresolved questions, approvals, and owner tasks |
| [Archive](docs/archive/README.md) | Retired documents for historical reference only |
