# Production Progress & Handover

**Project:** Lexigraph  
**Last updated:** 10 December 2026  
**Environment:** Neon PostgreSQL + Render API + Netlify frontend  
**Purpose:** Record the production work actually performed, distinguish verified results from user-reported configuration, and provide the next safe actions.

> This document is an operational handover. It does not authorize a production reset, destructive database operation, paid service upgrade, migration repair, or ADMIN creation.

## 1. Executive status

| Area | Status | Evidence / qualification |
|---|---|---|
| Repository rollout documentation | COMPLETE | Production rollout plan is in `docs/11_PRODUCTION_ROLLOUT_PLAN.md`; this document records execution progress. |
| Migration SQL preflight | COMPLETE | All six checked-in migration files and Prisma configuration were reviewed. |
| Neon production schema migration | COMPLETE (user-reported) | User ran Prisma deploy and subsequently reported `Database schema is up to date!`. |
| Render API deployment | DEPLOYED | Render service is live; readiness endpoint returned database `ok`. |
| First-run ADMIN endpoints and UI | IMPLEMENTED | Merged PR #29; setup-status endpoint reported `adminExists: false` when checked. |
| API build fix | MERGED | PR #30 excludes test/spec files from the production TypeScript build. |
| Netlify environment variable | CONFIGURED (not independently verified) | User reported saving the setting; exact value and deploy context were not independently inspected. |
| Render CORS allowlist | CONFIGURED (user-confirmed) | User confirmed the Netlify origin is present; exact dashboard value was not independently inspected. |
| Netlify production frontend | BLOCKED / UNVERIFIED | User's browser screenshot shows Netlify `Site not found` (404). Netlify had also shown operational credits exhausted and production deploys paused. |
| First ADMIN account | NOT CREATED | Do not proceed until the correct deployed bootstrap page is confirmed. |
| Post-bootstrap acceptance tests | NOT STARTED | Must be run and recorded after ADMIN creation. |

### Current blocker

The public frontend URL currently produces Netlify's **Site not found** page. This is a Netlify site/domain/deployment problem, not evidence of an API CORS failure. A 404 page from Netlify does not establish whether the API is reachable from the frontend.

The next priority is to restore or identify the correct Netlify site deployment and confirm its primary site URL. Do not attempt ADMIN bootstrap through an unverified or unexpected site.

## 2. Work completed

### 2.1 Repository and application changes merged

The following recent changes are present on `main`:

- **PR #28 — Phase 1.3 authentication UI and Admin Menu:** login/session handling and role-aware account console work were merged. Refer to the PR for its complete implementation scope.
- **PR #29 — First-run ADMIN setup UI and deployment hardening:**
  - Adds `GET /api/auth/setup-status`.
  - Adds one-time `POST /api/auth/bootstrap-admin`.
  - Reuses database locking and the single-ADMIN invariant to prevent repeat/concurrent bootstrap.
  - Adds the first-run ADMIN creation screen and transitions to the existing sign-in flow after successful creation.
  - Detects missing production `VITE_API_BASE_URL` and displays a configuration error.
  - Configures NestJS CORS using an exact `CORS_ALLOWED_ORIGINS` allowlist; no wildcard.
  - PR CI passed on the recorded latest PR head; its Netlify Deploy Preview check succeeded at that time. A successful preview does not prove the current production site is deployed.
- **PR #30 — API production build fix:** excludes `*.spec.ts` and `*.test.ts` from the production TypeScript build while leaving tests available to Vitest/CI.
- **PR #31 — Production rollout plan:** adds `docs/11_PRODUCTION_ROLLOUT_PLAN.md` and its README index entry.
- **PR #32 — Production progress and handover:** records verified rollout execution, remaining Netlify blocker, and safe next steps.
- **PR #33 — CORS validation and API connection diagnostics:** validates exact CORS origins, adds CORS preflight coverage, and improves frontend diagnostics for API network failures. PR #33 was merged; its CI checks passed before merge.

PR references:
- [PR #28](https://github.com/struczentv-hash/lexigraph-beta/pull/28)
- [PR #29](https://github.com/struczentv-hash/lexigraph-beta/pull/29)
- [PR #30](https://github.com/struczentv-hash/lexigraph-beta/pull/30)
- [PR #31](https://github.com/struczentv-hash/lexigraph-beta/pull/31)

### 2.2 Migration preflight and database work

All six migration SQL files were reviewed, together with Prisma configuration, schema, package scripts, and migration lock configuration.

Reviewed migrations:

1. `20261210000000_initial`
2. `20261210010000_ownership_integrity`
3. `20261210020000_auth_sessions`
4. `20261210030000_refresh_token_reuse_detection`
5. `20261210040000_single_admin_invariant`
6. `20261210050000_preserve_single_admin`

The review covered the schema objects and the database-level integrity rules, including same-user ownership, immutable ownership, Cluster hierarchy cycle prevention, authentication session storage, refresh-token reuse tracking, and the single-ADMIN invariant.

The reviewed migration files contained no `DROP TABLE`, `TRUNCATE`, or bulk-delete statements.

Prisma configuration uses:
- `DATABASE_URL_UNPOOLED` for Prisma CLI/migration operations.
- `DATABASE_URL` for the running API's pooled runtime connection.
- `SHADOW_DATABASE_URL` as an optional shadow database setting.

The user reported the following execution sequence:
- The target database was confirmed as `neondb`, schema `public`.
- A sample table named `playing_with_neon` was found and inspected; it contained 30 test-like rows.
- The user dropped `public.playing_with_neon` after the first migration attempt failed because the schema was non-empty.
- The user then ran the repository's Prisma migration deploy command from the local clone.
- All six migrations were reported as applied successfully.
- A subsequent Prisma status check reported: **Database schema is up to date!**

This is recorded as successfully completed based on the user's terminal output. The assistant did not connect directly to Neon and did not independently inspect the live database.

A Neon recovery branch named `lexigraph-pre-migration-backup` was created by the user as a recovery point. Its existence and restore capability were not independently verified; do not describe it as a tested backup.

### 2.3 Render API deployment

The Render service `lexigraph-beta` is deployed at:

- API origin: `https://lexigraph-beta.onrender.com`
- Readiness endpoint: `https://lexigraph-beta.onrender.com/api/health/ready`

The readiness endpoint returned:

```json
{
  "status": "ok",
  "service": "lexigraph-api",
  "dependencies": {
    "database": "ok"
  }
}
```

This confirms that the running API could connect to its PostgreSQL dependency at the time of the check. It does not verify the Netlify frontend or browser CORS behavior.

The Render service configuration discussed during rollout:
- Build: `npm ci && npm run api:build`
- Start: `npm run start --workspace @lexigraph/api`
- Health check path: `/api/health/ready`
- Environment includes `NODE_ENV=production`, JWT access secret, pooled and unpooled database URLs, and CORS origin allowlist.

No credential values belong in this document. Never paste secrets, passwords, or database URLs into chat or GitHub.

### 2.4 Netlify and CORS configuration

The intended production frontend origin is:

`https://lexigraph-beta.netlify.app`

The required frontend build variable is:

`VITE_API_BASE_URL=https://lexigraph-beta.onrender.com`

The value must be the API origin only: no trailing `/api` and no trailing slash. Because Vite embeds `VITE_*` values at build time, changing the dashboard variable requires a new frontend build/deploy.

The Render variable `CORS_ALLOWED_ORIGINS` must contain the exact trusted frontend origin(s), comma-separated, without wildcard. The user confirmed that the Netlify origin was present in Render. The user also reported completing the Netlify environment-variable setup, but neither dashboard value was independently inspected.

At the time of rollout, the Netlify team dashboard indicated that operational credits were exhausted and production deploys were paused. The current browser screenshot also shows a Netlify 404 **Site not found** page. A later dashboard screenshot confirms `lexigraph-beta.netlify.app` is assigned as the site's Primary domain. The cause therefore remains most likely related to the production deploy/published files or Netlify availability, but has not yet been established. Do not diagnose it as a CORS failure. Do not assume which cause applies until checking Netlify's project Overview, Domains, and Deploys pages.

## 3. First ADMIN bootstrap: current state and security boundary

The setup-status endpoint returned:

```json
{"adminExists":false}
```

This means no ADMIN existed when that endpoint was checked. It is not proof of the current state unless checked again immediately before bootstrap.

Approved product/security decisions:
- First ADMIN is created through the frontend UI, not a CLI shortcut.
- No `ADMIN_BOOTSTRAP_SECRET` was added; the project owner explicitly declined it and accepted the first-visitor risk.
- While bootstrap remains open, the first person to reach the public bootstrap endpoint may be able to claim ADMIN.
- Database enforcement prevents a second ADMIN and protects the sole ADMIN from deletion or demotion.
- ADMIN manually creates USER accounts. There is no public self-registration and no USER-to-ADMIN promotion flow.

**Do not create the ADMIN until the owner has confirmed the correct Lexigraph frontend is live and is ready to be the first visitor.** Never ask the owner to send the password in chat.

## 4. Unresolved problems

### P0 — Netlify production site returns 404

**Observed:** The browser screenshot shows Netlify's standard `Site not found` page.

**Not yet established:**
- Whether `lexigraph-beta` is still the correct Netlify project/site.
- Whether `lexigraph-beta.netlify.app` is assigned as its primary domain.
- Whether a production deploy exists and is published.
- Whether the latest deploy was blocked by the exhausted operational-credit limit.
- Whether the user opened the exact intended hostname (the screenshot's browser address is partially clipped).

**Required investigation:**
1. Open the Netlify dashboard and select the project named `lexigraph-beta`.
2. Inspect **Overview** and **Deploys**. Record the latest production deploy status and any failure/paused reason.
3. Inspect **Domain management** and confirm the exact primary `*.netlify.app` hostname assigned to this project.
4. Compare that hostname with the URL being opened.
5. If the site has no successful production deploy, determine the available no-cost path to resume deployment. Do not upgrade or purchase credits without explicit approval.
6. After a successful deploy, open the confirmed primary hostname and verify that the first-run setup screen loads.

### P1 — Frontend-to-API integration remains unverified

After the Netlify site is live:
- Verify the production build contains the intended API origin.
- Verify Render CORS allowlist matches the actual Netlify hostname exactly.
- Open browser developer tools if available and inspect requests to the Render API.
- Confirm no missing-`VITE_API_BASE_URL`, CORS, network, or API errors appear.

Do not diagnose the current Netlify 404 as a CORS error.

### P1 — First ADMIN has not been created

After the correct frontend is live:
1. Re-check `GET /api/auth/setup-status`.
2. Stop if it reports setup already completed or an unexpected ADMIN exists.
3. Confirm the owner is ready to be the first visitor.
4. Use the first-run UI to create the ADMIN with a unique username and strong private password.
5. Sign in through the normal login UI.
6. Verify setup is closed afterward.

### P2 — Acceptance tests remain

After ADMIN creation, execute and record each check as PASS, FAIL, or NOT TESTED:

- API liveness and database readiness.
- ADMIN login and authenticated identity endpoint.
- Refresh-token rotation and logout.
- ADMIN can create, list, and inspect USER accounts.
- ADMIN can reset a USER password.
- USER is denied access to ADMIN-only account-management routes.
- Password change and session revocation behave as designed.
- Second ADMIN creation/promotion is blocked.
- Sole ADMIN deletion/demotion is blocked.
- Frontend/API requests satisfy the exact CORS allowlist.
- Page reload behavior matches the current in-memory access/refresh token design (a reload requires a new sign-in).

## 5. Next-step plan

Proceed in this order; do not skip the Netlify blocker:

1. **Resolve Netlify 404:** confirm the intended project, primary domain, and production deploy status.
2. **Restore a successful frontend deploy:** resolve the current deploy pause using an available no-cost option; do not purchase credits without explicit approval.
3. **Verify frontend/API wiring:** confirm the deployed Vite build uses the Render API origin and that CORS allows the exact production origin.
4. **Verify bootstrap is still open:** call setup-status immediately before the setup window.
5. **Create the first ADMIN via UI:** owner must be first to access the public bootstrap flow; keep credentials private.
6. **Run acceptance tests:** record observable outcomes, including failures and items not tested.
7. **Update this handover:** change statuses only when there is fresh evidence.

## 6. Product implementation still ahead

Production account setup does not mean the Lexigraph product is feature-complete. The following work remains beyond the current deployment handover:

- Persistent Domain APIs and full CRUD workflows.
- AI workflows and job processing using the approved Gemini initial provider.
- Graph Workspace implementation.
- Remaining product workflows and end-to-end integration/acceptance coverage.

Do not reintroduce Ollama; it was explicitly rejected. A backup AI provider remains deferred. Preserve the approved domain semantics and database constraints in the existing project guides.

## 7. Operating rules

- Do not run `prisma migrate reset` against production.
- Do not drop/recreate production databases or tables to work around migration errors.
- Do not manually mark migrations applied to bypass failures.
- Do not deploy schema changes automatically as part of a routine Render restart.
- Do not expose credentials in source code, `VITE_*` variables, PRs, issues, or chat.
- Do not use wildcard CORS.
- Do not add a bootstrap secret or change the approved first-ADMIN flow without discussing the trade-off with the owner.
- Do not purchase hosting credits or enable paid services without explicit approval.
- Distinguish user-reported dashboard/terminal results from independently verified service responses.
- A green CI or Deploy Preview does not prove production deployment is healthy.

## 8. Related documents

- [Production Rollout Plan](11_PRODUCTION_ROLLOUT_PLAN.md) — staged procedure and safety gates.
- [Technical Architecture](09_TECHNICAL_ARCHITECTURE.md)
- [Database Schema](10_DATABASE_SCHEMA.md)
