# Neon Storage Adapter — N1 Pre-Implementation Audit

> Historical pre-implementation audit completed on 17 December 2026. Its descriptions of the then-current R2 implementation are a snapshot of that audit, not a statement of the current provider implementation. The Neon adapter and guarded workflows were subsequently merged in PR #119.

**Status:** COMPLETE  
**Audit date:** 17 December 2026  
**Audited base:** `main` at `9a381c8384605d7028ede2909e0777c53838acb2` (PR #117 merge)  
**Scope:** Read-only repository and documentation audit. No code, schema, credentials, provider configuration, production data, or deployment was changed.

## 1. Executive findings

The Media System's product and lifecycle layer is reusable, but the current storage integration is tightly coupled to Cloudflare R2.

The main findings are:

1. `MediaService` injects the concrete `R2PresignedUrlService`; there is no provider-neutral storage port.
2. The R2 service implements its own AWS Signature Version 4 signer with `node:crypto`. It hardcodes signing region `auto`, the Cloudflare R2 hostname, and bucket-prefixed path construction.
3. The current implementation uses **PUT, GET, DELETE, and ListObjectsV2**. It does **not** issue HEAD requests or use server-side S3 COPY. Object verification uses a bounded GET; system-library promotion copies by downloading, verifying, sanitizing, and uploading to a new key.
4. Reads are currently delivered as short-lived, replayable presigned GET URLs. The application meters URL issuance, not the number of bytes actually transferred. This cannot provide a hard Neon Free egress ceiling.
5. The existing Class A/Class B counters measure application operation counts, not Neon network transfer. The existing 5 GiB global storage guard is derived from MediaAsset metadata and is not an authoritative physical bucket-usage measurement.
6. There is no AWS SDK dependency in the backend package. Network operations use the platform `fetch`; signing is custom.
7. R2-specific environment names, tests, scripts, and GitHub workflows remain. The isolated R2 live-QA workflow still has a push trigger for the historical `feat/media-m9-production-rollout-pr115` branch, and the manual production workflow still requires R2 secrets and invokes production migrations/deployments.

**Conclusion:** Do not point the existing R2 signer at the Neon endpoint. First add a provider-neutral boundary, then implement a Neon-specific adapter with the correct endpoint, path-style addressing, and actual region. Preserve the existing Media System business rules and Prisma models unless durable byte accounting requires a narrowly scoped migration.

## 2. Repository dependency inventory

### 2.1 Runtime dependency chain

- `apps/api/src/app.module.ts` imports `R2StorageModule`.
- `apps/api/src/media/media.module.ts` also imports `R2StorageModule`.
- `R2StorageModule` creates configuration through `parseR2StorageConfig(process.env)` and provides `R2PresignedUrlService`.
- `MediaService` directly injects `R2PresignedUrlService`.
- `apps/api/src/storage/r2-storage.config.ts` parses the R2-specific environment variables and constructs the R2 endpoint.
- `apps/api/src/storage/r2-presigned-url.service.ts` signs requests for Cloudflare R2.
- `apps/api/src/storage/media-object-key.ts` is provider-neutral and should be retained. It validates opaque keys under `users/` and `system/`, with category-specific `avatars/` and `backgrounds/` segments.

### 2.2 R2-specific configuration

The current required variables are:

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`

Optional bounded URL lifetime: `R2_PRESIGN_EXPIRES_SECONDS` (default 300 seconds; accepted range 60–900 seconds).

When all four required values are empty, storage is disabled. Partial configuration fails startup/configuration validation rather than silently accepting an incomplete setup. The example environment file still documents only R2 settings for media storage.

### 2.3 Signing assumptions that must not be reused

The current signer contains these R2-specific assumptions:

- Signing region is hardcoded to `auto`.
- Host is constructed as `<account-id>.r2.cloudflarestorage.com`.
- Canonical path is `/<bucket>/<object-key>`.
- Credential scope and signing key derive from the hardcoded R2 region.
- The implementation manually constructs canonical headers, canonical query strings, and SigV4 signatures.

Neon requires its supplied S3 endpoint, path-style addressing, and the actual project region `ap-southeast-1`. Reusing the R2 signer with only an endpoint substitution would produce incorrect host/path/signing behavior.

## 3. Storage operation inventory

| Operation | Current implementation | Purpose / notes |
|---|---|---|
| PUT | Presigned browser upload; server-side PUT for verified finalization and system promotion | Upload intent signs expected content type and content length. Verification writes sanitized bytes to a fresh immutable key. |
| GET | Presigned GET for browser reads; server-side GET for verification and system promotion | Server reads are bounded to the 4 MiB media limit and compare actual bytes with metadata before image validation. |
| DELETE | Presigned DELETE, invoked by the backend | Used for best-effort staging cleanup, the 72-hour deletion queue, and orphan cleanup. |
| LIST | Presigned GET with ListObjectsV2 query parameters | Restricted to `users/` and `system/`; page size is at most 1,000. Orphan sweep processes at most five pages per run. |
| HEAD | **Not implemented** | Existence/size verification currently uses bounded GET, not HEAD. |
| COPY | **Not implemented as an S3 operation** | ADMIN system-library promotion performs GET → verify/sanitize → PUT to a new system key. |

### 3.1 Upload and verification lifecycle

1. NestJS validates actor role/ownership, category, image MIME, 4 MiB maximum size, per-account quota, background count, and global metadata-based storage headroom.
2. It creates a pending MediaAsset and, for user uploads, a 15-minute reservation.
3. The browser receives a short-lived presigned PUT URL.
4. On completion, the backend GETs the staging object, reads it with a strict byte bound, compares actual size to the reservation, and validates/decodes the image.
5. The backend generates a new opaque key and PUTs sanitized image bytes there. The active MediaAsset is switched to that new key only after verification.
6. The original browser PUT URL remains replayable until expiry; it must never point at the immutable active object. The orphan sweep uses a 20-minute age guard.

### 3.2 Read lifecycle

NestJS authorizes each read using asset status, visibility, owner, and role rules, then issues a 180-second presigned GET URL. Cache policy differs for public system assets, authenticated-shared avatars, and private backgrounds.

This means the actual object download bypasses NestJS after URL issuance. A user can replay the bearer URL until expiry, and the application cannot meter or stop the bytes transferred through it. This is the primary conflict with a strict Neon Free transfer budget.

### 3.3 Delete, queue, and orphan lifecycle

- Ordinary media deletion uses a 72-hour grace period and a durable MediaDeletionJob.
- A stale PROCESSING deletion claim is reclaimable after 10 minutes; state updates are fenced by the exact `updatedAt` claim token.
- Failed deletion is retried with bounded backoff.
- Orphan cleanup lists only `users/` and `system/`, deletes only managed unreferenced objects older than 20 minutes, and is throttled to one sweep every 15 minutes with a five-page per-run limit.
- DELETED metadata is excluded from the referenced-key set because an unexpired staging PUT URL may recreate an object after a deletion job completes.

These semantics must be preserved by the new adapter.

## 4. Existing limits and accounting gaps

| Existing rule | Current value | Audit interpretation |
|---|---:|---|
| Maximum image | 4 MiB | Preserve. |
| Per-account media quota | 150 MiB | Preserve. |
| User backgrounds | 5 | Preserve. |
| Global storage guard | 5 GiB | Based on non-DELETED MediaAsset metadata; not an authoritative bucket inventory and currently leaves no safety margin below a 5 GB provider allowance. |
| Class A operation counter | 500,000/month | Application operation budget, not Neon bandwidth. |
| Class B operation counter | 5,000,000/month | Application read/upload-operation budget, not Neon bandwidth. |
| Warning threshold | 80% | Applies to operation counters, not transfer bytes. |
| Browser read URL lifetime | 180 seconds | Replayable bearer capability; issuance count is not a byte cap. |

The existing counters do not record bytes downloaded from Neon. A correct cross-instance/restart-safe egress reservation cannot be implemented using only the existing Class A/Class B integer counters.

**Schema implication:** N2 should not change Prisma schema. N5 may require a narrowly scoped migration to store monthly transfer bytes and in-flight reservations atomically. This is a concrete technical justification, not a general invitation to redesign the Media schema. The internal media-transfer budget must be materially below the provider's shared 5 GB allowance, leaving headroom for PostgreSQL and Functions traffic. Exact thresholds must be set before enabling reads.

The global storage limit must also be reviewed. It currently equals 5 GiB and is computed from database metadata; staging objects, unreferenced objects, and provider-side residual objects can make physical usage differ from the sum of active metadata.

## 5. SDK and runtime assessment

- Backend dependencies currently include NestJS, Prisma/PostgreSQL, `sharp`, and related runtime packages.
- Neither `@aws-sdk/client-s3` nor `@aws-sdk/s3-request-presigner` is present in `apps/api/package.json`.
- The R2 signer uses `node:crypto`; storage network requests use Node's global `fetch`.
- No existing S3 SDK client can be reused as-is.

**Recommendation:** use the AWS SDK for JavaScript v3 S3 client and request presigner for the Neon adapter rather than extending a hand-written SigV4 implementation. Configure the Neon endpoint, `region: "ap-southeast-1"`, and `forcePathStyle: true`. Keep credentials server-side and inject them through runtime secret configuration. Add only the packages actually required and lock exact dependency resolution through the existing lockfile/CI process.

## 6. Neon-specific constraints and unresolved owner-side verification

Known owner-provided configuration (non-secret):

- Bucket: `lexigraph`
- S3 endpoint: `https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech`
- Region: `ap-southeast-1`

The owner has reported creating the bucket and a storage credential. The repository audit cannot inspect the Neon Console or establish the credential's effective scope.

Before live integration QA, verify:

1. The bucket is private.
2. The credential has only the required storage read/write permissions and the narrowest supported scope.
3. The bucket and credential belong to the intended Neon project.
4. The project is on the Free plan and current shared public-transfer usage is known.
5. The bucket's endpoint and region still match the values above.

No credential values belong in Git, issues, logs, screenshots, or this report. Do not create another credential merely for the audit.

## 7. R2-specific scripts and workflows

| Path | Current behavior | Required transition |
|---|---|---|
| `apps/api/scripts/verify-r2-live.mjs` | Isolated R2 bucket smoke test: CORS, signed PUT headers, GET integrity, ListObjectsV2, expiry, DELETE, cleanup | Replace with Neon isolated-bucket tests; do not run against production. |
| `apps/api/scripts/verify-production-r2.mjs` | Production R2 CORS preflight and `users/` ListObjectsV2 permission check | Replace with a provider-neutral/Neon preflight only when rollout is separately approved. |
| `.github/workflows/r2-live-qa.yml` | Uses R2 secrets; push trigger references historical branch `feat/media-m9-production-rollout-pr115` | Replace or disable/gate after Neon test harness exists. |
| `.github/workflows/production-rollout.yml` | Requires R2 secrets, checks R2, applies production Prisma migrations, triggers Render and Cloudflare deployments | Keep manual-only and approval-gated. Adapt to Neon only after N6/N7; never dispatch as part of N1–N7. |
| `apps/api/.env.example` | Documents R2-only media variables | Replace with provider-neutral/Neon variable names in the relevant implementation phase; never include real credentials. |

The production rollout workflow is especially sensitive: it contains production database migration and deployment actions. N1 only inspected it. No workflow was run or modified.

## 8. Recommended implementation sequence

### N2 — Provider-neutral storage abstraction

- Add a small storage port for the operations the Media System actually needs.
- Make `MediaService` depend on the port, not an R2-named concrete class.
- Retain the current R2 adapter as a legacy implementation for compatibility/testing; do not configure it or provision R2.
- Keep object-key validation and media product rules provider-neutral.
- No Prisma schema change, production environment change, or data movement.

### N3 — Neon adapter

- Add Neon S3-compatible client configuration using the exact endpoint, region `ap-southeast-1`, and path-style addressing.
- Use server-only credentials and fail closed on partial/missing configuration.
- Add unit tests for configuration, signing/client request shape, managed-key restrictions, and error mapping.
- Do not assume that R2 CORS, signed headers, or error responses behave identically on Neon.

### N4 — Media operations

- Preserve pending upload reservations, content verification, bounded image decoding, metadata stripping, immutable finalization, replacement safety, and ADMIN system publication.
- Implement bounded server-mediated reads so transfer bytes can be reserved and counted before the object is sent to the caller.
- Preserve DELETE queue leases/fencing, 72-hour grace, 7-day account recovery retention, and 20-minute orphan age guard.
- Implement paginated listing with strict managed-prefix restrictions and bounded work per maintenance run.
- Do not introduce a direct presigned GET path that bypasses egress accounting.

### N5 — Quota and egress safety

- Add durable monthly byte accounting and reservation/release behavior, including concurrency, retries, aborted reads, partial transfers, and process restarts.
- Reserve transfer headroom for PostgreSQL/Functions; pause media delivery before the provider limit can be reached.
- Make unknown usage, failed metering, or uncertain reservations fail closed.
- Ensure media operations never auto-upgrade or create billable usage.

### N6 — Integration testing

- Use an isolated non-production Neon bucket/project and test private access, signed PUT constraints, bounded GET, listing/pagination, DELETE, expiration, retry/backoff, and cleanup.
- Test the full MediaService lifecycle and USER/ADMIN authorization behavior.
- Verify no test can target production accidentally; require explicit isolated-resource confirmation.
- Do not claim a live Neon pass until the isolated test actually runs and reports success.

### N7 — Migration readiness

- Prepare a dry-run inventory/reconciliation tool and an idempotent copy plan.
- Define how metadata references, object keys, hashes, byte sizes, versions, system defaults, and deleted/retained assets are reconciled.
- Define rollback and cutover criteria. Do not delete old objects as part of a dry run.
- No production data copy, migration, secret update, or deployment.

### N8 — Production rollout

N8 is outside the current execution authorization. It remains blocked until the owner separately approves production credentials/configuration, any production migration, data movement, provider cutover, and deployment.

## 9. N1 acceptance checklist

- [x] Audited direct R2 dependencies and dependency-injection wiring.
- [x] Audited upload, verification, read, deletion, list/orphan, and system-promotion operations.
- [x] Confirmed HEAD and server-side COPY are not implemented.
- [x] Audited quotas and identified the gap between operation counts and transfer bytes.
- [x] Checked SDK dependencies and identified the custom SigV4 signer.
- [x] Audited R2 scripts, CI workflow, and manual production rollout workflow.
- [x] Recorded Neon endpoint/region and the owner-reported bucket/credential checkpoint without recording secrets.
- [ ] Owner verifies bucket privacy, credential scope, project identity, Free plan, and current transfer usage before N6 live testing.

## 10. Explicit non-actions

N1 did not:

- provision or activate Cloudflare R2 or any new storage service;
- create, rotate, read, or store credentials;
- modify GitHub or Render secrets;
- change source code, dependencies, Prisma schema, migrations, or workflows;
- upload, copy, delete, or migrate any media object;
- run production migrations or deploy any service.

