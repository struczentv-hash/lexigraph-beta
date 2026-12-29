> Neon Object Storage is the owner-selected and implemented media provider. The provider-neutral boundary, Neon S3-compatible adapter, and guarded Neon workflows were merged in PR #119. R2-specific code and workflows are historical/unconfigured. See [Media System](../features/07_media_system.md).

# Technical Architecture

**Architecture decision:** APPROVED  
**Last updated:** 17 December 2026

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

The production frontend uses **Cloudflare Workers Static Assets** (one Worker). Do not redirect this project to Cloudflare Pages. This hosting choice is an explicit owner decision; see [Owner Decisions](../Owner_Decisions.md).

The project target is **$0/month within free-tier limits**. Cold starts and free-tier restrictions are accepted. Free tiers and provider policies can change; do not promise unlimited free usage.

### Media storage foundation

- Neon Object Storage is the owner-selected target provider under the no-payment-method policy.
- Keep the object-storage bucket private. Store media binaries in object storage and media metadata/references in PostgreSQL.
- NestJS remains the authorization boundary for upload intent, verification, read-URL issuance, replacement, deletion, publication, and ADMIN overrides.
- The owner supplied the Neon S3 endpoint and Singapore region. Use path-style addressing and the actual project region for SigV4; do not reuse R2-specific endpoint or signing assumptions.
- Existing R2-specific code and workflows are historical/unconfigured. The Neon adapter is implemented; do not configure R2 credentials.
- The 5 GB monthly public network transfer allowance on Neon Free is shared across Postgres, Object Storage, and Functions. The adapter includes durable fail-closed transfer reservations/accounting; URL-issuance counters alone are not hard egress caps.
- Product behavior, media ownership, quotas, lifecycle, and provider requirements are specified in [Media System](../features/07_media_system.md). The completed repository audit and adapter design constraints are recorded in [Neon Storage Adapter Audit](03_neon_storage_adapter_audit.md).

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

Gemini is the approved initial provider. The backend default model is `gemini-3.5-flash-lite`; the server-side `GEMINI_MODEL` environment variable may explicitly override this default. Keep the model setting and API key on the backend; never expose credentials to the frontend. The default model identifier is a compatibility setting, not proof of free-tier availability or zero-cost billing. Production Gemini remains disabled unless the owner explicitly changes that decision and free-tier/billing safety is verified. See [Owner Decisions](../Owner_Decisions.md).

The implemented background worker currently supports the `ANALYZE_IMPORT` job type. It runs only when all three runtime gates are satisfied: `GEMINI_ENABLED=true`, `GEMINI_FREE_TIER_ONLY=true`, and a server-side `GEMINI_API_KEY` is present. It does not continuously scan or rewrite an account's existing graph; it processes an explicitly queued import-analysis job.

For an enabled import-analysis job, the model may propose incoming Sense Nodes, Similarity/Antonym Meaning Bonds, and Wordform Bonds. The backend validates the complete proposal, resolves canonical duplicates and owned endpoints, applies supported Wordform verification, and atomically activates valid operations. Invalid proposals are rejected; AI never bypasses domain validation. The implementation therefore already contains the automatic activation path, but production AI-created records remain unavailable while Gemini is disabled. Enabling the provider requires the owner's explicit decision and verified free-tier/billing safety; no activation date is currently committed.

AI must not write arbitrary domain data directly. The approved lifecycle is:
1. AI analyzes a request and produces an AIProposal.
2. The application validates the proposal against business rules and domain invariants.
3. Valid proposals are automatically activated by the system.
4. Invalid proposals are not activated.
5. Changes and decisions remain traceable through ChangeHistory.

Approved proposal statuses: `PENDING`, `VALIDATED`, `ACTIVATED`, and `REJECTED`.

The project selected an **Automatic Fallback** strategy at the strategy level, but no backup provider has been approved. Do not invent or configure a backup provider. Ollama was explicitly rejected. No paid AI provider or paid fallback is approved; if free quota is exhausted or a free service is unavailable, keep affected tasks Pending and resume when free capacity returns.

### AI queue reliability policy (approved; implementation tracked separately)
- A quota/rate-limit response pauses the **project-wide AI queue**, not just the job that received the response. All queued jobs remain `PENDING`; the worker must not call Gemini for another job during the shared cooldown.
- Deferring a claimed job is not a processing attempt: atomically return it to `PENDING`, clear its lease, and decrement the claim-time `attemptCount` increment. Repeated quota deferrals must never consume the ordinary failure-attempt budget.
- Prefer a valid HTTP `Retry-After` header (delta-seconds or HTTP-date), then Google’s `google.rpc.RetryInfo` entry at `error.details[].retryDelay` (duration string such as `53s`). Never log or persist the raw provider response body. If neither delay is present, use a shared escalating cooldown of 1 minute, 5 minutes, 30 minutes, then at most 6 hours.
- Before `generateContent`, call the model's `countTokens` endpoint and apply the internal request ceiling (default `GEMINI_MAX_INPUT_TOKENS=100000`) with 20% headroom and a conservative response-schema estimate. The worker sends only a bounded, lexically relevant graph slice (including one-hop direct Bond neighbors) to Gemini; the complete graph remains server-side for authoritative proposal validation. The graph slice is budgeted to approximately 20% of the configured ceiling so large personal graphs do not crowd out small import batches. If the combined prompt still exceeds the ceiling, report an **estimated request size** (not an exact input-token count) and tell the user to reduce the incoming batch.
- A 429 explicitly identified as a per-request token ceiling, or a provider HTTP 400/context-limit rejection, fails only that job; it must not pause the queue.
- HTTP 401/403 pauses the whole queue. Also pause on HTTP 400 with `API_KEY_INVALID` or `FAILED_PRECONDITION`, and HTTP 404 for the configured model/resource. These are project/provider configuration failures, not per-job import failures. Keep jobs `PENDING` until an ADMIN corrects the configuration and explicitly resumes processing. Other HTTP 400 validation errors remain per-job failures.
- For quota deferrals, always increment the shared backoff rung, even when Google supplies a retry hint. Cooldown is the greater of provider `Retry-After`/`RetryInfo` and the app's 1 minute → 5 minutes → 30 minutes → 6 hours capped backoff. When the quota ID/metric identifies a daily limit (for example `GenerateRequestsPerDayPerProjectPerModel-FreeTier`), wait at least until the next midnight Pacific Time; a shorter `RetryInfo` must not trigger repeated early requests.
- **Partial-graph limit:** when the graph exceeds the slice budget, omitted senses are sent as short summaries only while they fit the same budget. For very large graphs, some senses are not visible to the model at all.
- Activation keeps an existing MeaningBond unchanged when a proposal repeats its SenseNode pair, without rejecting the batch. Relationships between two existing senses that rely on an omitted summary are discarded. The proposal payload records each Meaning relationship's activation status (`activation.meaningBonds`), so candidates are not read as created Bonds.
- ADMIN may cancel a queued `PENDING` job. Cancellation is terminal and visible in the job history.
- Import status must expose a clear quota-wait state (Vietnamese UI label: **Đang chờ quota**) and a safe, concise reason in `lastError`.
- These controls do not enable Gemini or alter Render configuration. Provider activation remains a separate owner decision and must independently satisfy the free-tier/billing and applicable account-eligibility requirements.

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

The current provider is Neon Object Storage. The provider-neutral storage boundary and Neon adapter are implemented. Existing R2-specific code and workflows are historical/unconfigured. The owner-selected provider, private-bucket requirement, authorization model, transfer-limit constraints, and approved media behavior are defined in [Media System](../features/07_media_system.md).

The architecture boundary is:
- Object storage holds image binaries; PostgreSQL holds metadata and references.
- NestJS authenticates the requester, enforces ownership/role/quota/lifecycle rules, and controls upload/read URL issuance and verification.
- The bucket remains private. Public system assets are selectively served only after checking published database metadata and an allowlisted system-media key.
- Neon signing must use path-style addressing and the actual project region.
- Neon Free transfer is shared with Postgres and Functions. A fail-closed transfer guard is required before enabling media operations.
- The owner configured the Neon production API environment and reported a successful Render API deployment on 23 December 2026. This does not establish that isolated live QA, rendered browser acceptance, or production media rollout has passed. The protected production rollout remains separately gated.


## 12. Lexigraph 2.0 target architecture — approved, not yet implemented

The current sections above describe the deployed pre-2.0 architecture. The owner has approved a target evolution to a personal Word Database with multiple Workspaces. This target supersedes the pre-2.0 "no Workspaces table" decision only for the future 2.0 architecture; it does not change the current production schema by itself.

- Each User owns one canonical Word Database containing WordProfiles, SenseNodes, Bonds, Clusters, and examples.
- Each User has exactly one automatically provisioned Default Workspace. Users may create additional Workspaces and rename any Workspace they own. The Default Workspace may be renamed but cannot be deleted while it is the default.
- A new account-owned Workspace entity organizes references to canonical vocabulary records. It does not own duplicate copies of those records.
- WorkspaceWordProfile membership defaults to ALL senses. CUSTOM mode uses explicit WorkspaceSenseNode selections.
- ALL includes future senses added to the canonical WordProfile. CUSTOM remains limited to its explicit selection until the user changes it.
- Workspace removal/deletion removes membership/settings only, never canonical vocabulary.
- Workspace graph reads are induced filtered views over canonical records; a Bond is visible only when all of its endpoints are included.
- Workspace owner, WordProfile owner, and selected SenseNode parentage must be checked server-side and protected by database constraints/triggers where needed.
- Bulk TSV import resolves or creates canonical WordProfiles and SenseNodes, previews ambiguous mappings, and is idempotent. Unknown valid words are created on commit (owner-approved Option A).
- Curated Vocabulary Packs use Add to Workspace as their primary workflow and reuse canonical records rather than creating per-pack duplicates.

The approved target and phased delivery gates are authoritative in [Lexigraph 2.0 Architecture and Roadmap](../roadmap/05_lexigraph-2.0.md). The actual Prisma schema remains pre-2.0 until implementation/migration PRs are merged and a separately approved production migration is deployed. No production migration, backfill, or deployment is authorized by this architecture approval.

## 14. Backend availability and Admin diagnostics

The current liveness/readiness endpoints and database readiness behavior are defined in [Runtime health and deployment readiness](#11-runtime-health-and-deployment-readiness). The owner-approved frontend Cold Start and Runtime Recovery state machine, proposed structured readiness contract, fatal-error classification, polling lifecycle, and Admin diagnostic preview are specified in [Backend Availability, Cold Start and Admin Diagnostics](14_backend-availability.md).

That document is the product behavior baseline for future implementation. It does not assert that the structured readiness contract or Admin diagnostic features already exist. Preserve the distinction between process liveness, database/API readiness, transient unavailability, and an explicitly confirmed fatal initialization error.


## Backend availability implementation status — PR #162

The structured readiness response and initial backend lifecycle are implemented in PR #162 against the owner-approved behavior baseline in [Backend Availability](14_backend-availability.md). `GET /api/health` remains liveness-only; `GET /api/health/ready` reports structured readiness and is not cacheable. The frontend Cold Start gate requires an explicit valid READY response before mounting the application. Exact-head GitHub Actions push run #2608 and pull-request run #2609 passed. PR #162 does not alter Render configuration or authorize deployment.
