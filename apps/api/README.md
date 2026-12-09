# Lexigraph API

NestJS API scaffold for the Lexigraph modular monolith.

## Requirements

- Node.js 22.12.0 or newer (the project CI uses Node.js 22).
- npm, installed with Node.js.

## Local development

1. From the repository root, install dependencies with `npm install`.
2. Run the API with `npm run api:dev`.
3. Check `http://localhost:3000/api/health`.

## Prisma CLI configuration

The Prisma 7 CLI reads its configuration from `apps/api/prisma.config.ts`. When running Prisma commands locally, copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` to a PostgreSQL connection string. The current milestone validates the schema but does not connect to or provision a database.

The initial milestone intentionally exposes only a health endpoint. Database migrations, Prisma Client service integration, authentication, domain APIs, and AI integration remain subsequent P4 tasks. Do not put real secrets in Git.
