# Neon Object Storage — N2–N8 Implementation Record

**Status:** Implementation in progress; production rollout remains gated.  
**Updated at:** 2026-12-17  
**Vers:** N2–N8  
**Documented by:** The Grand Prophet  
**Changed History:**
- 2026-12-17 — Added provider-neutral storage contract, Neon S3-compatible adapter, one-time media read grants, monthly transfer guard, isolated QA and read-only migration preflight; retired the R2 live-QA workflow and scripts.

## Scope and safety invariants

- Neon Object Storage is the target. Cloudflare R2 is not provisioned or used by this implementation.
- Keep all access credentials server-side. Never commit or log secrets.
- Do not add a payment method, paid service, automatic upgrade, or pay-as-you-go dependency.
- The media egress budget is **1,610,612,736 bytes (1.5 GiB) per UTC month**, intentionally below the provider's 5 GB shared free transfer allowance. This leaves headroom for PostgreSQL and Functions traffic.
- Budget reservations are conservative: a grant reserves its asset's verified byte size plus a 64 KiB stream-overread allowance when issued; internal verification/promotion reads reserve the 4 MiB maximum plus the same 64 KiB allowance; each 1,000-object listing page reserves 512 KiB. Failed/unused reads are not refunded.
- Read grants are random UUID bearer tokens stored only as SHA-256 hashes, expire after 60 seconds, and can be consumed once. The actual object GET is performed by the API and bounded against the verified MediaAsset byte size.
- Production migration, production credentials, database migration, cutover, and deployment are separate gated actions. No production workflow is dispatched by this PR.

## N2 — Provider-neutral storage boundary

**Implementation:** Added `MediaObjectStorage` and the `MEDIA_OBJECT_STORAGE` injection token. `MediaService` now depends on the contract rather than the R2 class. Media module wiring uses `ObjectStorageModule`.

**Validation:** Final implementation head `733ccb244e119da6c1234c88e6a42369fb78ded2` passed Lexigraph CI run #1570: 276 tests across 41 files; frontend typecheck/build; backend typecheck/build; Prisma validation and migration synchronization; PostgreSQL 16 migrations, constraints, and API integration checks. Existing R2 signer remains in the repository as an unused legacy implementation; it is not selected by the new runtime module. The R2 live-QA workflow and obsolete R2 live/production preflight scripts were removed, and their npm commands were retired.

## N3 — Neon S3-compatible adapter

**Implementation:** Added fail-closed Neon configuration and `NeonObjectStorageService`. The adapter uses the owner-provided Neon endpoint, configured region (expected `ap-southeast-1`), and path-style bucket URLs. It signs PUT, GET, DELETE, and ListObjectsV2 requests with SigV4 and restricts keys/prefixes to managed media namespaces.

**Known limitation:** This implementation retains the repository's small custom SigV4 approach rather than adding the AWS SDK. Unit tests cover region, path-style addressing, managed keys, expiry, and fail-closed configuration; an independent live Neon verification is still required before production use.

## N4 — Media operation safety

**Implementation:** Browser reads no longer receive reusable direct-to-Neon GET URLs. Authorized read-url endpoints mint one-time, short-lived grants. A public API read endpoint consumes each grant once, fetches the object server-side, enforces the verified byte limit, checks exact byte size, and returns the bytes with `private, no-store` and `nosniff` headers.

Uploads remain short-lived presigned PUTs. Verification and ADMIN promotion use bounded server-side reads. Listing remains paginated and restricted to `users/` and `system/`.

**Configuration:** Set `API_PUBLIC_BASE_URL` to the HTTPS origin of the deployed API. Without it, read grants fail closed.

## N5 — Durable transfer budget

**Implementation:** Added `MediaUsageMeter.monthlyTransferBytes` and a `MediaReadGrant` table. The global media storage ceiling is reduced to 4,000,000,000 bytes (4.0 GB), leaving approximately 1 GB of the provider’s 5 GB free storage allowance for staging/orphan headroom. The monthly meter is updated atomically in PostgreSQL before granting or performing a storage read. When the 1.5 GiB internal cap is reached, reads fail closed until the next UTC month. Expired/old consumed grants are cleaned by media maintenance.

**Migration:** `20261217000000_neon_media_egress_guard`.

**Accounting model:** This is a conservative application-level cap for media-related Neon egress, not a provider-side quota API. It accounts for user/system media reads, upload verification reads, ADMIN promotion reads, and bounded object-list responses. This leaves approximately 3.4 GB (about 3.15 GiB) of the stated 5 GB shared allowance for PostgreSQL, Functions, and other Neon traffic. Do not raise the cap without reviewing the provider's current shared transfer usage.

## N6 — Isolated integration QA

**Implementation:** Added unit tests, `verify-neon-live.mjs`, an npm command, and a manual GitHub Actions workflow using the dedicated `lexigraph-neon-test` environment.

The live script refuses to run unless:
- `NEON_STORAGE_TEST_BUCKET_ISOLATED=true`;
- the bucket name explicitly identifies a test/dev/staging/non-production bucket;
- `NEON_STORAGE_TEST_BUCKET_CONFIRM` exactly matches the configured test bucket.

**Status:** Test harness is committed; live Neon QA has not run. The owner-reported bucket name `lexigraph` does not satisfy the test-bucket name guard. Configure a separate **private** isolated bucket (for example, `lexigraph-test`) and its scoped credentials in GitHub environment secrets before dispatching the workflow. No production bucket is touched by this PR.

## N7 — Migration readiness

**Implementation:** Added `export-neon-migration-manifest.mjs`, `verify-neon-migration-dry-run.mjs`, npm commands, and a manually gated `neon-migration-inventory.yml` workflow. The exporter performs a read-only query of ACTIVE MediaAsset rows and fails if any active row has invalid key/size metadata. The inventory compares that manifest with at most 20 pages of 250 Neon objects per page using paginated ListObjectsV2, and reports missing, unexpected, and size-mismatched objects. The workflow requires the explicit `READ_ONLY` input and protected production environment secrets. It performs no PUT, DELETE, COPY, database mutation, or production cutover.

**Manifest:** JSON array with `objectKey` and `byteSize` per retained asset. A manifest may also retain `assetId` and `sha256` for the later copy/verification process. The dry-run inventory is capped at 5,000 objects per run and does not claim to verify object hashes; content hashes must be checked during a separately approved copy/verification rehearsal.

**Rollback readiness:** Keep the source bucket and database references unchanged until all object counts, keys, byte sizes, hashes, and application smoke tests reconcile. Cutover is a configuration change only after a verified destination copy. Rollback restores the prior storage provider configuration; never delete source objects during cutover.

## N8 — Production rollout

**Implementation prepared:** Updated the manual production workflow to use Neon secrets, require explicit N6 QA, N7 migration-readiness, and database-backup confirmations, run a read-only Neon preflight, then run tests/builds/migrations and deploy.

**Status:** NOT EXECUTED. It is not safe to claim production completion until the production Neon credentials and API base URL are configured in the protected `lexigraph-production` environment, the database backup/PITR restore point is verified, N6 passes on a separate test bucket, N7 reconciliation is ready, and the owner dispatches the manual workflow from `main` with all confirmations, including explicit confirmation that Neon runtime credentials and `API_PUBLIC_BASE_URL` are configured in Render. The production bucket must remain private, and its exact frontend CORS origin must also appear in the API’s exact-origin `CORS_ALLOWED_ORIGINS` allowlist. No production secret values should be sent in chat. The same Neon variables and `API_PUBLIC_BASE_URL` must also be configured in Render’s protected API environment; GitHub Actions environment variables are not automatically copied into Render.

## Commands

- `npm run api:verify-neon-live` — isolated test bucket only; guarded.
- `npm run api:verify-production-neon` — read-only production endpoint/permissions preflight.
- `npm run api:export-neon-migration-manifest` — read-only export of ACTIVE media metadata from PostgreSQL.
- `npm run api:verify-neon-migration-dry-run` — read-only destination inventory against the exported manifest.
- `.github/workflows/neon-migration-inventory.yml` — manual, protected, bounded N7 inventory; type `READ_ONLY` to run.

## Acceptance status

- [x] N2 provider-neutral contract and dependency injection authored.
- [x] N3 Neon adapter/configuration and unit tests authored.
- [x] N4 one-time server-mediated read path authored.
- [x] N5 durable monthly transfer meter and migration authored.
- [x] N6 isolated live QA harness and workflow authored.
- [x] N7 read-only inventory tool and rollback/cutover runbook authored.
- [x] N8 protected manual rollout workflow adapted to Neon.
- [x] Exact implementation-head CI passed on `733ccb244e119da6c1234c88e6a42369fb78ded2` (run #1570).
- [ ] N6 live isolated Neon QA passes.
- [ ] N7 real destination inventory and rollback rehearsal pass.
- [ ] N8 production rollout succeeds and health checks pass.
