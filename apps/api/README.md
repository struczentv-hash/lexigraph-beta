# Lexigraph API

NestJS API for the Lexigraph modular monolith.

## Requirements

- Node.js 22.12.0 or newer.
- npm, installed with Node.js.
- PostgreSQL for database-backed API operations and Prisma CLI commands.

## Database environment

Copy `apps/api/.env.example` to `apps/api/.env` and configure both connection variables:

- `DATABASE_URL`: PostgreSQL pooled connection used by the running API through Prisma's PostgreSQL driver adapter. For Neon, use the pooled hostname containing `-pooler`.
- `DATABASE_URL_UNPOOLED`: direct PostgreSQL connection used by Prisma CLI commands, including migrations. For Neon, use the hostname without `-pooler`.

Keep real credentials out of Git. Use local environment files for development and the deployment platform's secret environment-variable settings for hosted environments.

The API can start when `DATABASE_URL` is absent or the database is unavailable. In that state, `GET /api/health` remains a liveness check, while `GET /api/health/ready` returns HTTP 503 until PostgreSQL is reachable. The API retries its initial database connection in the background; database-backed operations are not usable until the database is available.

## Local development

1. From the repository root, install dependencies with `npm install`.
2. Copy `apps/api/.env.example` to `apps/api/.env`.
3. Set `DATABASE_URL` and `DATABASE_URL_UNPOOLED` as described above. For a local PostgreSQL instance, both may point to the same database.
4. Apply checked-in migrations with `npm run api:prisma:migrate:deploy`.
5. Start the API with `npm run api:dev`.
6. Check `http://localhost:3000/api/health` for liveness and `http://localhost:3000/api/health/ready` for database readiness.

## Prisma commands

Prisma 7 reads its CLI configuration from `apps/api/prisma.config.ts`, which uses `DATABASE_URL_UNPOOLED` for direct database operations.

- Generate the typed client: `npm run api:prisma:generate`.
- Validate the schema: `npm run api:prisma:validate`.
- Apply existing migrations: `npm run api:prisma:migrate:deploy`.
- Verify database constraints against the configured database: `npm run api:prisma:verify-constraints` (the verification runs inside a rolled-back transaction).

The initial migration is generated from the Prisma schema and extended with database constraints that Prisma Schema cannot represent, including unordered Bond pair uniqueness and domain checks. CI verifies the migration against a temporary PostgreSQL 16 service. CI does not connect to or modify the production Neon database.

Do not run a migration reset against a database containing user data. Do not commit real connection strings or credentials.
