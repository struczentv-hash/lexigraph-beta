# Lexigraph API

NestJS API for the Lexigraph modular monolith.

## Requirements

- Node.js 22.12.0 or newer.
- npm, installed with Node.js.
- A PostgreSQL database for running the API.

## Local development

1. From the repository root, install dependencies with `npm install`.
2. Copy `apps/api/.env.example` to `apps/api/.env`.
3. Set `DATABASE_URL` to the PostgreSQL connection string for your database. Keep real credentials out of Git.
4. Apply checked-in migrations with `npm run api:prisma:migrate:deploy`.
5. Start the API with `npm run api:dev`.
6. Check `http://localhost:3000/api/health`.

The API requires `DATABASE_URL` at startup. Prisma Client uses Prisma 7's PostgreSQL driver adapter, connects during NestJS module initialization, and disconnects during application shutdown.

## Prisma commands

Prisma 7 reads its CLI configuration from `apps/api/prisma.config.ts`.

- Generate the typed client: `npm run api:prisma:generate`.
- Validate the schema: `npm run api:prisma:validate`.
- Apply existing migrations: `npm run api:prisma:migrate:deploy`.
- Verify database constraints against the configured database: `npm run api:prisma:verify-constraints` (the verification runs inside a rolled-back transaction).

The initial migration is generated from the Prisma schema and extended with database constraints that Prisma Schema cannot represent, including unordered Bond pair uniqueness and domain checks. CI verifies the migration against a temporary PostgreSQL 16 service. CI does not connect to or modify the production Neon database.

Do not run a migration reset against a database containing user data. Do not commit real connection strings or credentials.
