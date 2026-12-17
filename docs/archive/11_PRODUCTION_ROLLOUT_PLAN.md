> Archived reference only. This historical rollout plan is superseded; do not follow it as current instructions. See [Phase 1 roadmap](../roadmap/01_phase-1_foundation.md).

# Production Rollout Plan

**Project:** Lexigraph  
**Plan date:** 10 December 2026  
**Historical target:** Render API + Neon PostgreSQL + Netlify frontend (superseded by the verified Cloudflare Workers deployment)  
**Status:** ARCHIVED HISTORICAL SNAPSHOT — superseded by `docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md` and `The Ongoing.md`. The statements below describe the rollout state on 10 December 2026 only; they are retained for audit context and are not current instructions. Do not follow the old Netlify deployment or first-ADMIN setup steps.

## 1. Historical state at the time this plan was written

- The API is deployed on Render at `https://lexigraph-beta.onrender.com`.
- `GET /api/health` has been used to wake and verify the service.
- `GET /api/health/ready` most recently returned:
  `{"status":"ok","service":"lexigraph-api","dependencies":{"database":"ok"}}`.
- The readiness response proves that the running API can reach PostgreSQL. It does **not** prove that all Prisma migrations have been applied.
- The Render service uses the root npm workspace build/start commands configured during deployment.
- The repository's `main` branch contains six checked-in Prisma migrations.
- The owner reported that all six migrations were applied and a subsequent Prisma status check returned `Database schema is up to date!`; the assistant did not independently inspect Neon.
- At that historical point, the first ADMIN account had not yet been bootstrapped.
- At that historical point, the Netlify frontend returned 404 and frontend/API browser integration had not yet been verified. These conditions were subsequently superseded by the Cloudflare Workers deployment and owner-confirmed authentication acceptance recorded in the current handover.

Do not place database URLs, JWT secrets, passwords, or other credentials in this document, GitHub issues, or chat messages.

## 2. Relevant repository configuration

### Prisma connection selection

`apps/api/prisma.config.ts` selects:

- `DATABASE_URL_UNPOOLED` for Prisma CLI database operations, including migrations.
- `SHADOW_DATABASE_URL` as an optional shadow database URL when supplied.

The running API uses `DATABASE_URL` (the pooled Neon connection) through the PostgreSQL adapter. Keep the pooled runtime connection and direct migration connection assigned to their intended variables.

### Existing commands

Run commands from the repository root unless otherwise stated:

| Purpose | Command |
|---|---|
| Validate Prisma schema | `npm run api:prisma:validate` |
| Generate Prisma Client | `npm run api:prisma:generate` |
| Apply checked-in migrations | `npm run api:prisma:migrate:deploy` |
| Verify database constraints | `npm run api:prisma:verify-constraints` |
| Build API | `npm run api:build` |

The constraint verification script reads `DATABASE_URL`, opens a transaction, exercises constraints with temporary test records, and rolls the transaction back. It is not a migration preview. Do not point it at production until its behavior, connection choice, and operational impact have been deliberately reviewed.

## 3. Migration inventory

The repository currently contains these six migration directories, in chronological order:

| # | Migration | Intended scope |
|---|---|---|
| 1 | `20261210000000_initial` | Creates the initial domain schema, enums, indexes, foreign keys, and initial database-level checks. |
| 2 | `20261210010000_ownership_integrity` | Adds database guards for same-user relationships, immutable ownership, and acyclic Cluster hierarchy. |
| 3 | `20261210020000_auth_sessions` | Adds persistent authentication sessions and refresh-token hash storage. |
| 4 | `20261210030000_refresh_token_reuse_detection` | Adds consumed refresh-token tracking for replay detection. |
| 5 | `20261210040000_single_admin_invariant` | Adds database enforcement preventing a second ADMIN account. |
| 6 | `20261210050000_preserve_single_admin` | Extends the ADMIN guard to prevent deletion or demotion of the sole ADMIN. |

This inventory describes intended scope, not proof that the SQL is safe for the current production database. Before execution, inspect every SQL file in full and compare the expected schema with the actual Neon database state.

## 4. Execution plan

### Phase A — Production database preflight

1. Confirm the target Neon project, branch, and database are the intended production target.
2. Confirm that Render's `DATABASE_URL_UNPOOLED` points to that exact database. Never disclose the connection string.
3. Inspect the existing database state:
   - whether application tables already exist;
   - whether the Prisma migration table `_prisma_migrations` exists;
   - which migrations, if any, are recorded as applied;
   - whether any existing objects or data could conflict with the initial migration.
4. Review all six migration SQL files in full, including custom triggers, functions, constraints, indexes, and any statements that replace or drop existing objects.
5. Establish an available recovery point using Neon features already available to the project. Do not enable a paid feature or incur a charge without explicit approval.
6. Record the preflight findings and stop if the database state differs from the expected clean initial state.

**Safety rules:** Never run `prisma migrate reset` against production. Never delete or recreate the production database to work around migration conflicts. Do not baseline, resolve, or mark migrations as applied without first understanding the actual schema and migration history.

### Phase B — Apply migrations

This phase requires explicit user authorization after Phase A.

1. Confirm the deployment environment is configured with the intended direct migration connection.
2. Run the repository command:

   ```bash
   npm run api:prisma:migrate:deploy
   ```

3. Capture the command result and verify that Prisma reports the expected migrations as applied.
4. If any migration fails, stop. Do not manually edit production tables or mark the migration as applied to bypass the failure.
5. Re-check `GET /api/health/ready`:
   - HTTP 200 with `database: ok` is the expected readiness result.
   - A 503 or another error requires diagnosis before proceeding.

Applying migrations changes the production database schema. It is a separate action from deploying the API and must not be triggered automatically by this document or by a routine Render restart.

### Phase C — Frontend and CORS configuration

1. Identify the actual public Netlify site origin from the Netlify dashboard. Do not guess it from a project name.
2. Verify Render's `CORS_ALLOWED_ORIGINS` contains the exact trusted frontend origin(s), comma-separated, with no wildcard. Include preview origins only if they are intentionally trusted.
3. In Netlify, set `VITE_API_BASE_URL` to the Render API origin:

   `https://lexigraph-beta.onrender.com`

   Do not append `/api`.
4. Apply the variable to the relevant Netlify deploy contexts (at minimum Production; Deploy Previews only if they are used).
5. Trigger a fresh Netlify build/deploy because Vite embeds this value at build time.
6. Verify the browser frontend sends API requests to the Render origin and that the browser console shows no CORS or missing-configuration errors.

Do not put secret values in `VITE_*` variables; Vite exposes them to browser code.

### Phase D — First ADMIN bootstrap

The approved product direction is a UI-first, one-time ADMIN bootstrap flow:

- `GET /api/auth/setup-status` reports whether initial setup is still available.
- `POST /api/auth/bootstrap-admin` creates the first ADMIN.
- Database enforcement allows only one ADMIN and protects the sole ADMIN from deletion or demotion.
- The user explicitly chose not to add an `ADMIN_BOOTSTRAP_SECRET`. Therefore, while setup remains open, the first person who reaches the public bootstrap endpoint may be able to claim the ADMIN account.

Before opening the setup page:

1. Confirm migrations are applied and database readiness is healthy.
2. Confirm the correct frontend origin and CORS allowlist.
3. Coordinate the setup window so the owner is the first person to access the bootstrap flow.
4. Create the ADMIN with a unique username and a strong, private password. Never send the password to chat or commit it.
5. Verify setup status reports that bootstrap is closed.
6. Sign in as ADMIN and verify the account console is accessible.

Do not use the CLI bootstrap flow as a substitute for the approved UI-first production process unless the user explicitly changes that decision.

### Phase E — Acceptance checks

After the first ADMIN is created, verify:

- API liveness and database readiness endpoints.
- ADMIN login and authenticated `/api/auth/me`.
- Refresh-token rotation and logout.
- ADMIN can create a USER account.
- ADMIN can list and inspect accounts.
- ADMIN can reset a USER password.
- A USER cannot access ADMIN-only account-management endpoints.
- A user can change their own password and existing sessions are revoked as designed.
- A second ADMIN cannot be created or promoted.
- The sole ADMIN cannot be deleted or demoted.
- Frontend refresh behavior is consistent with the current in-memory token design (a page reload requires signing in again).
- Browser requests pass the configured CORS policy.

Record each result as PASS, FAIL, or NOT TESTED. Do not claim a check passed without observing its result.

## 5. Stop conditions

Stop and report findings rather than improvising if:

- the Neon target database is not unambiguously identified;
- the database already contains tables or data that conflict with the initial migration assumptions;
- migration history is missing, inconsistent, or partially applied;
- any SQL statement has an unexpected destructive effect;
- the migration command fails;
- database readiness does not recover after migration;
- the actual Netlify origin is unknown or CORS configuration does not match;
- the bootstrap endpoint is already closed or an unexpected ADMIN exists.

No database reset, destructive SQL, paid service upgrade, or production migration repair is authorized by this plan.

## 6. Completion criteria

The production rollout is complete only when:

- all expected Prisma migrations are recorded as applied;
- API readiness confirms database connectivity;
- the deployed Netlify frontend reaches the Render API successfully;
- the owner has created and verified the sole ADMIN account;
- the acceptance checks have been run and their outcomes recorded.

## 7. Current next action

**Superseded:** The Netlify 404 and first-ADMIN setup blockers described above were resolved by the later Cloudflare Workers deployment and owner-confirmed production authentication acceptance. Use `docs/12_PRODUCTION_PROGRESS_AND_HANDOVER.md` and `The Ongoing.md` for current status.
