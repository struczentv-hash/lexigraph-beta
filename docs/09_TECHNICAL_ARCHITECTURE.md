# 09 — Technical Architecture

**Status:** APPROVED  
**Last updated:** 15 December 2026

This document records the approved technical direction. It is authoritative for implementation unless the user explicitly approves a revision.

## 1. Architecture style

**Modular Monolith**

Lexigraph is initially implemented as one cohesive application with clearly separated internal modules and boundaries. Do not split it into microservices without a new proposal and explicit approval.

The architecture should keep product/domain rules independent from UI rendering and AI-provider details.

## 2. Approved technology choices

| Area | Approved choice |
|---|---|
| Architecture | Modular Monolith |
| Frontend | React + TypeScript + Vite |
| Graph visualization | Cytoscape.js |
| UI styling | CSS Modules or plain CSS |
| Backend language | TypeScript |
| Backend framework | NestJS |
| Backend hosting | Render |
| ORM | Prisma |
| Migration tool | Prisma Migrate |
| Database | PostgreSQL |
| Database hosting | Neon |
| Initial AI provider | Google Gemini API |
| Frontend hosting | Cloudflare Workers Static Assets |
| Version control | GitHub |

The project target is **$0/month within free-tier limits**. Cold starts and free-tier restrictions are accepted. Free tiers and provider policies can change; do not promise unlimited free usage.

### Media storage foundation

- Media binaries are planned for one private Cloudflare R2 Standard bucket; PostgreSQL stores metadata and references only. The bucket is not provisioned by the Storage Foundation PR.
- `R2StorageModule` is an optional NestJS module. With no R2 configuration it remains disabled and does not prevent API startup. Partial configuration fails fast.
- `R2PresignedUrlService` uses Node.js crypto to create S3 Signature Version 4 presigned PUT/GET URLs for Cloudflare R2 (`region=auto`), with a five-minute default and a 15-minute maximum. PUT signatures bind an allowlisted JPEG/PNG/WebP Content-Type.
- Managed object keys are generated from UUIDs under `system/{avatars|backgrounds}/` or `users/{userId}/{avatars|backgrounds}/`; arbitrary client paths are rejected.
- The signer is a low-level capability only. A future Media API must authorize the requester and verify database visibility/ownership before issuing any URL; upload completion must verify actual stored bytes before attaching a MediaAsset reference.
- No controller, upload route, database model, Prisma migration, R2 credentials, bucket, public domain, or production resource is introduced by this foundation.
- R2 Standard free-tier limits, internal safety budgets, restore-request SLA, replacement reservation rules, and image metadata handling are specified in [17 — Media System Technical Specification](17_MEDIA_SYSTEM_TECHNICAL_SPEC.md).

## 3. Multi-user architecture

Lexigraph supports multiple accounts, initially for a small group. Each regular User owns a separate personal vocabulary graph.

- There is no Workspaces table.
- Data ownership is managed directly through `userId`.
- Root/owner-scoped records such as WordProfiles, Clusters, AIProposals, CalibrationExamples, AIJobs, and ChangeHistory carry `userId`.
- Dependent records inherit ownership through their parent/entity relationships.
- Backend authorization must verify the authenticated user's ownership for every operation.
- Admin can access all users' data; regular Users can access only their own data.
- Every relationship must connect objects owned by the same User.

The database and backend must enforce this boundary. Frontend filtering alone is not security.

## 4. Account model

- Roles: `ADMIN` and `USER`.
- Exactly one `ADMIN` account may exist. On first launch, the frontend checks setup status and offers a one-time ADMIN setup screen when no ADMIN exists. The backend accepts the first ADMIN creation only while the database has no ADMIN. Production first-ADMIN creation is UI-first; do not use the CLI bootstrap unless the user explicitly revises this decision.
- After the first `ADMIN` exists, that account may create `USER` accounts only. No second `ADMIN` can be created or assigned; public self-registration is not included.
- A PostgreSQL trigger enforces the single-ADMIN invariant independently of application code, including concurrent creation or role-promotion attempts. After bootstrap, the sole ADMIN cannot be deleted or demoted; the database guard protects these operations as well.
- Admin controls usernames; regular Users cannot change them.
- Usernames are case-sensitive (`Admin` and `admin` are distinct accounts). Trim leading and trailing whitespace consistently before account creation and login; do not change letter casing.
- Users can change their own passwords.
- Admin can set/reset passwords but cannot view a user's current password.
- Password length is 8–128 characters. Spaces are allowed; no mandatory character-composition rules are imposed.
- Store passwords using Argon2id password hashing, never plaintext.
- Authentication uses short-lived JWT Access Tokens (approximately 15 minutes) and opaque Refresh Tokens.
- Store only a SHA-256 hash of each Refresh Token in `AuthSession`; never store the raw token.
- Support at most 10 active sessions per User; when a new login exceeds the limit, revoke the oldest active session first.
- Support refresh-token rotation and per-session logout/revocation. Detect reuse of a previously consumed refresh token and revoke the affected session.
- Retain expired/revoked session records for 30 days, then remove them through scheduled cleanup; consumed refresh-token hashes are removed with their session.
- Password reset revokes all sessions belonging to the affected User.
- Do not hardcode a default ADMIN username/password; bootstrap credentials are entered by the owner through the first-run UI. Password input is masked, and passwords are stored only as Argon2id hashes.

## 5. High-level application structure

The intended flow is:
- React + TypeScript frontend;
- NestJS backend API;
- core domain engines and server-side AI integration;
- Prisma persistence to PostgreSQL on Neon.

The frontend is responsible for user interaction and graph presentation. The backend owns application workflows, domain validation, authorization, persistence, and server-side AI communication.

## 6. Core modules

The backend application is organized around:
- **Wordform Engine** — evaluates Wordform Bonds between Word Profiles.
- **Similarity Engine** — evaluates Similarity relationships between Sense Nodes.
- **Antonym Engine** — evaluates Antonym relationships between Sense Nodes.
- **Cluster Engine** — manages semantic Clusters, membership, and hierarchy.
- **AI Integration** — sends analysis requests to Gemini and converts results into proposals for application-level validation.

These are logical modules within the Modular Monolith, not separate services.

## 7. AI integration and proposal lifecycle

Gemini is the approved initial provider. API keys must remain on the backend and must never be exposed to the frontend.

AI must not write arbitrary domain data directly. The approved lifecycle is:
1. AI analyzes a request and produces an AIProposal.
2. The application validates the proposal against business rules and domain invariants.
3. Valid proposals are automatically activated by the system.
4. Invalid proposals are not activated.
5. Changes and decisions remain traceable through ChangeHistory.

Approved proposal statuses: `PENDING`, `VALIDATED`, `ACTIVATED`, and `REJECTED`.

The project selected an **Automatic Fallback** strategy at the strategy level, but no backup provider has been approved. Do not invent or configure a backup provider. Ollama was explicitly rejected.

## 8. Zero-Cost Protection

**APPROVED:** No external service may incur charges without explicit prior user approval.

- Never automatically switch to a paid provider, model, plan, or tier.
- Never automatically upgrade any service.
- Never intentionally exceed free limits.
- Never use a paid fallback without explicit approval.
- If free quota is exhausted or a free service is unavailable, keep affected tasks Pending and resume when free capacity returns.
- Preserve completed work and prevent duplicate processing when resuming.
- Any paid usage requires explicit approval first.

## 9. Core domain constraints

Implementation must preserve the approved Guide decisions, including:
- Each Sense Node belongs to one Word Profile.
- Each Sense Node has its own part of speech.
- Word Profiles represent WORD, PHRASE, or IDIOM; pronunciation stores AmE IPA only.
- Wordform Bonds connect Word Profiles and apply only to single-word items.
- The Wordform Engine may return Level 0–4, but only Levels 1–4 are persisted as Wordform Bonds.
- Similarity and Antonym Bonds connect Sense Nodes.
- At most one active Meaning Bond exists per unordered pair of Sense Nodes; it is either Similarity or Antonym, never both.
- Antonym Strength is fixed at 0.
- Antonym subtype (Gradable, Complementary, or Converse) is internal AI metadata. The UI control is labelled **Antonym Filter**; the database property remains `antonymMode`.
- Cluster hierarchy supports parent-child relationships and must be acyclic.
- A new Cluster requires at least four suitable Sense Nodes; the threshold does not apply to existing Cluster membership after creation.
- A Sense Node may belong to multiple Clusters.
- Calibration examples remain distinct from active Bonds.
- AI proposals are distinct from active domain records until validated and activated.
- Preserve user corrections, historical evidence, and decision history. ChangeHistory remains when an individual entity or AIProposal is deleted; deleting the owning User deletes all of that User's data, including ChangeHistory.
- Do not infer relationships transitively.
- Cluster membership does not automatically create Similarity or Antonym Bonds.
- Wordform Clusters and Topic Bonds remain rejected.

## 10. Deployment boundary

- Frontend hosting: Cloudflare Workers Static Assets.
- Backend hosting: Render.
- PostgreSQL hosting: Neon.
- GitHub is the version-control platform.

Use free tiers and their current limits. No paid upgrade or paid usage is permitted without explicit approval.

## 11. Runtime health and deployment readiness

The API exposes two distinct health endpoints:

- `GET /api/health` is a **liveness** check. It reports whether the NestJS process is running and must not depend on PostgreSQL availability.
- `GET /api/health/ready` is a **readiness** check. It runs a lightweight database query (`SELECT 1`) and returns HTTP 200 only when PostgreSQL is reachable; otherwise it returns HTTP 503.

The API may start in a degraded state when `DATABASE_URL` is missing or PostgreSQL is temporarily unavailable. Initial database connection attempts use bounded exponential backoff. If the initial retry window is exhausted, the API remains running; readiness probes continue checking the database so the service can become ready when PostgreSQL recovers.

**Render configuration:** Set the Web Service's **Health Check Path** to `/api/health/ready`. Keep `DATABASE_URL` configured as a secret environment variable. For Neon, `DATABASE_URL` should use the pooled endpoint (hostname contains `-pooler`) for runtime API traffic. Set `DATABASE_URL_UNPOOLED` to the direct endpoint (hostname does not contain `-pooler`) for Prisma CLI operations such as migrations. The liveness endpoint is intended for process-level diagnostics, not as the deployment readiness path. This repository does not manage the Render dashboard configuration; the health-check path and environment variables must be set in the Render service settings.

Prisma CLI reads `DATABASE_URL_UNPOOLED` from `apps/api/prisma.config.ts`; the running API's PostgreSQL adapter reads `DATABASE_URL`. CI supplies both variables using its ephemeral PostgreSQL service. Do not commit real connection strings or passwords to the repository.

Do not apply production Neon migrations as part of ordinary application startup. Run migrations as a separately reviewed deployment step after the production connection is supplied and deployment is explicitly authorized.

## 12. Implementation principles

- Keep domain rules in the backend/domain layer, not solely in the frontend or AI prompt.
- Keep AI-provider integration behind a server-side boundary.
- Validate all AI-proposed changes before activation.
- Enforce authorization and same-user relationship invariants on the backend.
- Preserve history and traceability for changes, including deletion events.
- Keep modules cohesive and interfaces explicit.
- Avoid introducing infrastructure or dependencies without a concrete need.
- Do not change approved product semantics or architecture silently.


## Authentication API (implementation detail)

The authentication and initial setup API exposes:
- `GET /api/auth/setup-status` — public, returns only whether an ADMIN account exists so the frontend can choose between first-run setup and sign-in.
- `POST /api/auth/bootstrap-admin` — public but one-time; creates the sole ADMIN only if none exists. The service checks before hashing and rechecks inside a transaction protected by the same advisory lock as the database invariant. Concurrent or subsequent attempts are rejected.
- `POST /api/auth/login` — username/password authentication; returns an access token and refresh token.
- `POST /api/auth/refresh` — atomically rotates the refresh token and returns a new access token.
- `POST /api/auth/logout` — revokes the session associated with the supplied refresh token; repeated logout is safe.
- `GET /api/auth/me` — returns the authenticated account and current role.

Access tokens are HS256 JWTs with a 15-minute lifetime, issuer and audience checks, and a required `JWT_ACCESS_SECRET` of at least 32 bytes. The secret is validated during Nest module initialization so the API fails before accepting traffic when configuration is missing or too short. The API checks that the referenced AuthSession remains active on each guarded request, so revocation takes effect immediately; the Guard selects only the account ID, username, and role. Bearer scheme matching is case-insensitive. Refresh sessions expire after 30 days and rotation keeps the original session expiry. Refresh-token digests are SHA-256 hashes; the opaque token itself is returned only to the client. Hashes of consumed tokens are retained in `RefreshTokenUse` so replay can revoke the corresponding session. Expired/revoked session rows are cleaned daily after a 30-day retention period. Configure the secret in each environment's secret store; never commit a real value.


## Account management and API authorization

The authenticated API supports these account workflows:

- `POST /api/users` — ADMIN-only; creates a USER account. The backend always assigns role `USER`; clients cannot choose or promote an account to ADMIN.
- `GET /api/users` — ADMIN-only; returns a cursor-paginated account list with safe account fields.
- `GET /api/users/:id` — ADMIN-only; returns safe account details.
- `PATCH /api/users/:id/password` — ADMIN-only; resets a USER password. It cannot reset or modify the sole ADMIN account.
- `PATCH /api/auth/me/password` — authenticated account changes its own password after supplying the current password.

Passwords remain 8–128 characters; spaces are preserved and are not trimmed. Passwords are hashed with Argon2id. A password change or administrative reset revokes all active sessions for that account in the same database transaction. Since guarded requests check the active AuthSession, existing access tokens stop working immediately after revocation.

ADMIN-only routes use authentication followed by role authorization. The reusable ownership policy scopes root records with a direct `userId` to the authenticated USER; ADMIN may query across owners or filter a specific owner. For dependent records without their own `userId`, the backend must resolve ownership through the parent relation and authorize the resolved owner before reading or mutating the record. Frontend filtering and database constraints do not replace these API checks.

The single-ADMIN invariant remains unchanged: the bootstrap process creates the only ADMIN; normal account APIs can create USER accounts only; no endpoint promotes a USER to ADMIN or creates a second ADMIN.


## Frontend authentication and account console

The frontend first calls `GET /api/auth/setup-status`. If no ADMIN exists, it presents a first-run setup form; submission calls `POST /api/auth/bootstrap-admin`. After successful creation, the UI switches to sign-in rather than automatically creating a session. Once an ADMIN exists, the setup form is unavailable. Login calls `POST /api/auth/login` and loads the current account through `GET /api/auth/me`. Navigation is role-aware: ADMIN sees the administration console and USER sees the personal vocabulary workspace. Backend guards remain authoritative.

ADMIN account management UI supports creating USER accounts, listing and inspecting accounts, and resetting USER passwords. Both roles can change their own password; session revocation is handled by the API. The persistent vocabulary workspace supports WordProfile/SenseNode and SenseExample workflows; the graph workspace supports MeaningBond, WordformBond, Cluster management, and CEFR filtering (PRs #56–#58). The import/review workflow remains outstanding; do not describe the old local-only import prototype as a completed persistent workflow.

Access and Refresh Tokens are held in React memory only, not localStorage or sessionStorage. A page reload requires sign-in again. Refresh-token rotation is used after an API 401 response. For local development Vite proxies `/api` to `http://localhost:3000` by default. For separate frontend/backend origins, set `VITE_API_BASE_URL` to the Render API origin (without `/api`) in the Cloudflare Workers build environment, then redeploy. Set `CORS_ALLOWED_ORIGINS` on Render to a comma-separated allowlist of exact trusted frontend origins, including `https://lexigraph-beta.struczentv.workers.dev`; wildcard origins are not allowed. The NestJS bootstrap disables cross-origin browser access when this allowlist is empty. Production hosting is Cloudflare Workers Static Assets; backend hosting is Render.


## 13. Media storage and access architecture

The product decisions, access matrix, lifecycle, and implementation gates are specified in [17 — Media System Technical Specification](17_MEDIA_SYSTEM_TECHNICAL_SPEC.md). The following summarizes the current approved direction.

- **One Cloudflare R2 bucket** with logical System Media and User Media separation by opaque object-key prefixes and metadata. Keep the entire bucket private; public system defaults must be selectively served through an allowlisted public path that cannot expose user objects.
- **Presigned URL flow** is selected for browser-to-R2 direct upload/download. NestJS remains the authorization and signing boundary: it authenticates the account, enforces role/ownership/quota rules, creates short-lived scoped URLs, and verifies uploaded objects before committing metadata. R2 credentials remain in Render secrets only.
- System default avatars/backgrounds are public-read. User-uploaded avatars are shared with active authenticated Lexigraph accounts. User-uploaded backgrounds remain private to USERs, while ADMIN has full control to view, replace, and delete all USER media. USER cannot alter another account's media.
- ADMIN may explicitly promote an image they uploaded into the shared system default library. Promotion is a deliberate publication action, not a side effect of upload.
- Limits: 4 MB per image, 150 MB per account, and up to five uploaded backgrounds per USER. JPEG/PNG/WebP only; preview before upload; no duplicate detection. Replacement at quota is allowed only when resulting committed usage remains within 150 MB.
- Avatar URLs are versioned with short caching; background delivery uses short-lived signed URLs and private cache behavior. Old media enters a deletion queue with a 72-hour grace period. Deleted-account media is retained for seven days; a timely pending USER restore request pauses deletion pending ADMIN approval.
- Warn and block new uploads/storage-increasing operations before verified free-tier limits are exceeded. Read requests may also consume budget, so a separate read/request/egress guard is required. Never auto-upgrade or incur paid overage.
- No separate Media Audit Log or user-facing media change-history UI is planned; normal security/operational logs must not contain signed URLs or credentials.

Implementation gates:
- Verify current R2 free-tier allowances, request classes, egress, account billing controls, and overage behavior; obtain explicit provisioning approval before creating a bucket.
- Define a conservative read/request/egress budget guard and a maximum pending restore-request SLA.
- Design concurrency-safe replacement quota reservations and verify the current Prisma schema before finalizing any additive model or migration.
- Decide EXIF metadata handling and whether automatic compression/resizing is required. No code, schema, migration, bucket, or production resource is created by this documentation record.
