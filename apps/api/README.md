# Lexigraph API

NestJS API scaffold for the Lexigraph modular monolith.

## Local development

1. Copy `.env.example` to `.env` and set `DATABASE_URL` when a PostgreSQL database is available.
2. From the repository root run `npm install`.
3. Run `npm run api:dev`.
4. Check `http://localhost:3000/api/health`.

The initial milestone intentionally exposes only a health endpoint. Database migrations, Prisma Client integration, authentication, domain APIs, and AI integration are subsequent P4 tasks. Do not put real secrets in Git.
