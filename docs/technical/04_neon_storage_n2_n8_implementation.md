# Neon Object Storage Architecture

**Version:** 1.0  
**Documented by:** The Grand Prophet

## Scope and invariants

- Neon Object Storage is the selected S3-compatible object-storage provider.
- All access credentials remain server-side. Secrets must never be committed or logged.
- The deployment must not require a payment method, paid service, automatic upgrade, paid overage, or pay-as-you-go dependency.
- The application-level media egress ceiling is 1,610,612,736 bytes (1.5 GiB) per UTC month. It is deliberately below the provider's published Free-plan allowance of 5 GB of public network transfer per project per month, shared across Postgres, Object Storage, and Functions.
- The application storage allocation is 4,000,000,000 bytes to leave headroom below the provider's 5 GB Object Storage Free allowance.
- Production migration, credential changes, schema migrations, cutover, and deployment require their own safety checks and explicit authorization.

## N2 — Provider-neutral storage boundary

The API uses the `MediaObjectStorage` contract and `MEDIA_OBJECT_STORAGE` injection token. `MediaService` depends on the contract rather than a provider-specific adapter. The module binds the selected provider implementation through `ObjectStorageModule`.

The contract covers the media operations used by the application: upload URL creation, download URL creation, delete URL creation, listing managed prefixes, and configuration readiness.

## N3 — Neon S3-compatible adapter

The Neon adapter uses:
- The configured Neon Object Storage HTTPS endpoint.
- The configured signing region (the selected project uses `ap-southeast-1`).
- Path-style addressing: `/<bucket>/<managed-object-key>`.
- AWS Signature Version 4 for PUT, GET, DELETE, and ListObjectsV2 requests.
- Managed object-key validation for the `users/` and `system/` namespaces.

Configuration is fail-closed: no configuration disables storage; partial configuration is an error. Credentials are read only from server-side environment variables.

## N4 — Read delivery and cache policy

Private user media must be authorized by the API before delivery. A read grant is a short-lived bearer capability and must not be treated as a permanent public URL. The API bounds each object response against the verified MediaAsset byte size and sends `X-Content-Type-Options: nosniff`. Within a running API process, repeated requests for the same grant are coalesced while the first fetch is in flight and served from a bounded in-memory cache for the remaining grant lifetime. The database grant is marked consumed only after a successful, size-verified fetch.

Published system media is public by product policy and uses a stable, versioned delivery URL with an ETag and a five-minute public cache lifetime. The version component changes whenever the asset bytes change. The API keeps a bounded in-memory cache for published system media and coalesces concurrent cache misses. Private user media is never placed in a shared public cache.

The API grant remains a short-lived, single-use bearer URL. The browser fetches its bytes once and caches a Blob-backed object URL by `assetId:version`; multiple image elements and lazy-rendered previews share that URL. The object URL remains valid independently of the grant expiry and is revoked on account change. This browser cache is memory-only and does not survive a full page reload. A reload obtains a fresh grant and performs one new bounded fetch.

## N5 — Transfer accounting

The monthly transfer meter is a durable UTC-month counter. Each private read grant records its UTC month and reserved byte count. Expired, unused grants are deleted atomically with their reservations refunded. On successful private delivery, the grant records actual bytes and the unused portion of its reservation is refunded. A failed object fetch leaves the grant unconsumed so the caller can retry within its TTL; the reservation remains available for that retry and is refunded if the grant expires unused. Published-system reads reserve only on a cache miss and refund the reservation on a failed fetch. Repeated delivery from an API memory cache must not reserve or fetch the same object again. Upload verification and ADMIN system promotion reserve a bounded maximum, then refund the unused portion using the byte length actually read. Orphan-list pages reserve a bounded 512 KiB before the request and reconcile the reservation to the actual response-body byte length; unused reservation is refunded, and an oversized response is additionally accounted.

The counter is currently bounded by the 1.5 GiB policy. If the product ever raises this ceiling above 2 GiB, change the corresponding PostgreSQL integer storage to BIGINT before changing the application cap.

Orphan cleanup is claimed atomically in the durable monthly meter row and runs no more than once per 24 hours, including across API restarts and multiple instances. Failed attempts are also throttled for the interval so missing list permissions cannot repeatedly consume the Class A operation budget.

The meter is an application-level guard, not a provider-side quota API. Neon counts public transfer across Postgres, Object Storage, and Functions together; other Neon traffic therefore consumes part of the same provider allowance.

## N6 — Isolated live integration QA

Live QA must use a separate private, non-production bucket and test-only credentials. Never point the test workflow at the production bucket.

### Check Free-plan bucket availability before creating a test bucket

Neon's published plan documentation confirms that Object Storage is available on Free and includes 5 GB per project. The published plan page does not specify a maximum number of buckets per project. Therefore, do not assume that a second bucket is permitted solely from the storage allowance.

1. Open the correct Neon project and branch in the Neon Console.
2. Open the Object Storage / Buckets area and inspect the existing bucket list.
3. Check the current Free-plan quota/limits and whether the console offers creation of another bucket for this project/branch.
4. If the console explicitly allows creating another bucket without a plan change, create a bucket named `lexigraph-test` (or another clearly test-only name).
5. Keep the bucket private. Do not enable public access.
6. Create credentials restricted to the test bucket if Neon exposes that scope. If credentials are branch-wide, use a dedicated test branch/project and do not reuse production credentials.
7. Configure only the `lexigraph-neon-test` GitHub environment with the test endpoint, region, credentials, exact bucket name, and exact HTTPS frontend origin used for the CORS check.
8. If the console blocks a second bucket, asks for a paid plan, requests a payment method, or shows any billing ambiguity, stop. Do not upgrade, add payment details, or use the production bucket as a substitute.

The CLI also documents bucket creation with `neon buckets create lexigraph-test`; use it only after confirming the target project/branch and Free-plan allowance in the console. See [Neon Object Storage setup](https://neon.com/docs/ai-gateway/recipes/image-generation) and [Neon plan limits](https://neon.com/docs/introduction/plans).

The live test must verify signed PUT, content-type binding, exact-origin CORS, GET integrity, ListObjectsV2, expiry, and DELETE, and must clean up its uniquely named test object even after a failed assertion. A skipped or unrun live workflow is not a QA pass.

## N7 — Migration inventory and reconciliation

A migration inventory is read-only. It exports ACTIVE MediaAsset metadata from PostgreSQL and compares expected object keys and byte sizes with a bounded destination listing. It must not copy, delete, or mutate production records.

Before retaining an N7 production gate, query the production database for the exact count of ACTIVE MediaAsset rows. If the count is zero, there is no ACTIVE media inventory to migrate and the N7 gate/workflow can be removed from the rollout after that result is recorded in project history. If the count is nonzero, keep the inventory and run it against the exact workflow commit (`github.sha`), not a moving `main` ref.

## N8 — Production rollout

Production rollout requires:
- Successful isolated N6 live QA.
- Confirmed Neon runtime configuration in Render, with secrets kept out of source control and chat.
- A verified restorable database backup or point-in-time recovery checkpoint.
- A production bucket that remains private and an exact-origin CORS allowlist.
- Passing tests, typechecks, Prisma validation, builds, migrations, deployment, and production readiness checks.

The production workflow must be dispatched from the approved `main` commit only after all external prerequisites are satisfied. No workflow run by itself proves that Render received the environment values; the runtime must be checked independently.


## Render API migration-before-deploy ordering

PR #120 adds Prisma migration `20261223000000_persist_media_orphan_sweep`, which adds `MediaUsageMeter.lastOrphanSweepAt`. The API code that reads and writes this column must not become live before that migration is applied.

The guarded `.github/workflows/production-rollout.yml` sequence is:
1. Validate the approved main commit, production environment, tests, typechecks, Prisma schema, and builds.
2. Verify the configured production Neon endpoint and required storage permissions without mutation.
3. Run `npm run api:prisma:migrate:deploy` against the configured production database.
4. Only after migration success, trigger the Render API deploy hook.
5. Verify Render API readiness, then deploy and verify the existing Cloudflare Workers Static Assets frontend.

**Render API Auto-Deploy must be OFF before merging a schema-dependent release.** Otherwise a merge to Render's linked branch can start a deploy independently of the guarded workflow and before step 3. The repository has no `render.yaml`, so the actual Auto-Deploy setting is controlled in the Render Dashboard and cannot be inferred from repository files. Record a Dashboard check confirming Auto-Deploy is OFF before merge. Do not treat the existence of the guarded workflow as proof that the Dashboard setting is correct.
