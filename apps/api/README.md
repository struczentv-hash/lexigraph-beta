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

## Media storage provider status

The API uses the provider-neutral `MediaObjectStorage` boundary and the Neon S3-compatible Object Storage adapter. Cloudflare R2 is not activated; any remaining R2 references are historical only. Configure the five required `NEON_STORAGE_*` values only in the server environment. The Neon adapter is documented in the [Media System specification](../../docs/features/07_media_system.md) and [Neon Object Storage architecture](../../docs/technical/04_neon_storage_n2_n8_implementation.md).

Do not place credentials in source control, frontend variables, logs, or documentation. Production rollout remains guarded by isolated Neon QA, migration inventory where applicable, a restorable database backup/PITR checkpoint, exact CORS configuration, and explicit workflow confirmations.

For the relational model, migration conventions, and database integrity guidance, see the [Prisma README](src/prisma/README.md).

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

## Initial ADMIN bootstrap

**Production rule:** create the first ADMIN through the one-time first-run web UI (`/api/auth/setup-status` followed by the frontend bootstrap flow). The owner explicitly chose UI-first production setup; do not substitute the CLI command below for production bootstrap.

**Local development only:** the repository also contains an interactive CLI bootstrap utility. After configuring a local development database and applying migrations, it may be used for local-only setup. Run from the repository root:

```bash
npm run api:admin:bootstrap
```

The bootstrap script loads `apps/api/.env` automatically when it exists. A `DATABASE_URL` exported in the shell takes precedence over the value in that file. If neither source provides it, the command stops with a clear configuration error.

The command prompts for the username and asks for the password twice with terminal echo disabled. It preserves password spaces, ignores terminal navigation/control-key sequences, and applies the existing 1–128 character username and 8–128 character password limits. Passwords are stored using Argon2id. No default credentials or password values are stored in source control or accepted from command-line arguments.

The CLI retries temporary PostgreSQL connection failures with bounded exponential backoff, which gives a sleeping Neon database time to wake up. If all attempts fail, it exits with an actionable error; rerun the command after checking database availability.

The bootstrap operation is one-time. It refuses to run after an ADMIN already exists. A PostgreSQL trigger independently prevents a second ADMIN from being inserted or another account from being promoted to ADMIN, including concurrent attempts. Regular account-management flows must create USER accounts only.

Do not run this CLI command against production. Production ADMIN bootstrap remains UI-first.
