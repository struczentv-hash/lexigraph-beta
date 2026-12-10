# Prisma persistence

- `schema.prisma` is the source of truth for the 12 approved domain tables.
- `PrismaService` is a singleton NestJS provider backed by Prisma 7 and `@prisma/adapter-pg`.
- NestJS connects during module initialization and disconnects during application shutdown.
- `migrations/` contains the generated initial migration. The supplemental SQL in `constraints/initial.sql` is appended to that migration for constraints not expressible in Prisma Schema.
- CI applies the migration to an ephemeral PostgreSQL database and runs `npm run api:prisma:verify-constraints` to check uniqueness, domain checks, foreign-key cascades, and ChangeHistory retention. The verification transaction is rolled back.
- CI also boots the compiled API against the temporary database to verify Prisma connection and NestJS shutdown lifecycle. It does not apply migrations to Neon.

Set `DATABASE_URL` in the API runtime environment. Never commit credentials.
