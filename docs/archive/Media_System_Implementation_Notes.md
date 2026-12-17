> Archived implementation and verification notes. Current approved specification is [Media System](../features/07_media_system.md); current provider migration sequence is [the Media System roadmap](../roadmap/04_media-system.md).

## 11. Official provider references reviewed — 15 December 2026
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/) — Standard free-tier storage and operation allowances, request classes, free direct egress, and published 2027 Standard storage price change.
- [Cloudflare R2 storage classes](https://developers.cloudflare.com/r2/buckets/storage-classes/) — Standard vs. Infrequent Access behavior and minimum storage duration.
- [Cloudflare R2 S3 API compatibility](https://developers.cloudflare.com/r2/api/s3/) — S3-compatible endpoint and signing region requirements.
- [Cloudflare usage-based billing](https://developers.cloudflare.com/billing/understand/usage-based-billing/) — account-level usage-based billing context.

- [Cloudflare budget alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/) — informational email alerts only; they do not pause product usage.
- [Cloudflare spending limits and alerts](https://developers.cloudflare.com/billing/manage/spend-management/) — product coverage and the limitation that Workers/Durable Objects limits do not cover R2.


## 12. PR #113 implementation notes — M3–M6

The current implementation branch introduces the following API surface. All authenticated routes require an active bearer-token session; routes marked ADMIN additionally enforce `RolesGuard` on the server.

| Capability | API route |
|---|---|
| Read own library/quota/preferences | `GET /api/media/me` |
| Create upload reservation and signed PUT | `POST /api/media/uploads` |
| Verify and activate upload | `POST /api/media/uploads/:assetId/complete` |
| Cancel pending upload | `POST /api/media/uploads/:assetId/cancel` |
| Obtain authorized asset read URL | `GET /api/media/assets/:assetId/read-url` |
| Queue own or ADMIN-authorized USER asset deletion | `DELETE /api/media/assets/:assetId` |
| Select/remove own avatar | `PATCH /api/media/me/avatar` |
| Set/reset/shuffle own background preference | `PUT/DELETE/POST /api/media/me/background-preferences` |
| ADMIN inspect USER media | `GET /api/media/admin/users/:userId` |
| ADMIN select USER avatar/background | `PATCH/PUT/DELETE/POST /api/media/admin/users/:userId/...` |
| List published system defaults | `GET /api/media/system` |
| Read published system asset | `GET /api/media/system/:assetId/read-url` |
| Promote ADMIN-owned upload to system draft | `POST /api/media/assets/:assetId/promote-to-system` (ADMIN) |
| Publish verified system draft | `POST /api/media/system/:assetId/publish` (ADMIN) |

### 12.1 Upload integrity and image processing
- The browser receives a short-lived PUT URL for a server-generated staging key. The signed request binds the allowed content type and expected content length; the browser never receives R2 account credentials.
- Completion downloads the staging object through a short-lived GET URL, verifies byte length, and uses Sharp to decode the actual JPEG/PNG/WebP payload with a 25-million-pixel ceiling and 12,000-pixel dimension ceiling.
- Animated/multi-page images are rejected. The compressed image stream is not resized, cropped, recompressed, or re-encoded. EXIF/GPS/device, XMP, IPTC, comments, and common textual metadata are stripped losslessly; a minimal EXIF orientation value is retained so phone images display in the correct direction.
- Verified bytes are uploaded to a second fresh server-generated object key. The MediaAsset becomes ACTIVE only after finalization succeeds and the database transaction switches the selected reference. This prevents a browser's still-valid/replayable staging PUT URL from mutating an ACTIVE object.
- A failed completion leaves the previously selected avatar/background unchanged. Staging cleanup is best-effort; the scheduled orphan sweep is the fallback for replayed PUT URLs and failed staging deletes.

### 12.2 Quota and operation budget
- Per-image maximum is 4 MiB; personal active-media quota is 150 MiB; each account has at most five active uploaded backgrounds.
- Upload reservations and database row locks serialize account quota decisions. Replacement capacity is credited only against the same account's active replacement target; the old asset remains selected until the new image is verified.
- The application-side monthly MediaUsageMeter allows up to 500,000 Class A and 5,000,000 Class B operations (50% of the recorded R2 free-tier allowances), warns at 80%, and fails closed for new signed operations at 100%. Upload intent/finalization and ListObjectsV2 sweep requests are counted as Class A; authorized read URL issuance and verification reads are counted as Class B. The aggregate active/pending object metadata is checked against the 5 GiB internal storage allocation.
- This is explicitly best-effort accounting. Direct browser transfers, replayed URLs, and activity outside this application are not fully observable; it is not a hard invoice cap and does not guarantee a zero-dollar bill.

### 12.3 Avatar, background, and ADMIN behavior
- Avatar read fallback is the first username character. User avatars are readable only to authenticated accounts; background assets remain owner/ADMIN-only. Admin permission is checked in backend services, not by UI visibility.
- Background preference scope keys are constrained to APPLICATION, VOCABULARY/GRAPH/IMPORT, and the strict panel allowlist (`page-content`, `content-card`). Arbitrary/custom panel keys are rejected by the API and PostgreSQL CHECK constraint; the follow-up migration removes any legacy custom panel rows before tightening the constraint. Presentation settings are range-validated and inheritance follows panel/card → workspace → application → default theme.
- ADMIN can inspect, replace, and delete USER assets, and can set USER avatar/background selections. A USER cannot manage another account's media. ADMIN can create a verified copy of an ADMIN-owned upload as a system draft; public use requires a separate explicit publish action.
- Signed GET URLs apply category-specific Cache-Control: avatar private/short-lived, user backgrounds private/no-store, and published system assets public with bounded caching. The frontend refreshes short-lived avatar/background URLs when media changes or when the page becomes visible again; it does not poll continuously. Read URLs are cached in memory by asset ID and version and reused until 30 seconds before expiry; the cache is cleared when account identity changes.

### 12.4 Validation and release gates
- Unit tests cover media policy/access matrix, metadata stripping/image decoding, R2 signing including signed content length/cache policy/DELETE/ListObjectsV2, successful upload verification/finalization, reserved-size mismatch, expired reservations, idempotent completion, quota boundaries, deletion lease fencing, stale-worker rejection, orphan filtering, and sweep throttling.
- The `sharp` dependency is listed in `apps/api/package.json`, and the root `package-lock.json` is synchronized in commit `9125606`. API/frontend builds, Prisma validation, unit tests, and PostgreSQL CI checks passed on exact code head `c486b21c9596c9c9d8c63226829507eb13b86bc6` (35 test files, 244 tests). CI does not substitute for live R2 listing/transfer testing or UI QA. MediaService tests include the verified upload path, size-mismatch cleanup, quota boundaries, reservation expiry, idempotent completion/safe response fields, unpublished system-avatar rejection, lease fencing, and orphan filtering.
- R2 signing, ListObjectsV2 permission, and direct browser transfer still require live validation with an approved test bucket and credentials. This is not part of this PR's production deployment and no Cloudflare/Render resource is provisioned by these code changes.
- The M3 deletion worker covers expired upload reservations and the 72-hour media deletion queue. PR #114 adds a separate M7 account lifecycle worker; it removes user-owned media metadata only after every owned object reaches DELETED through the M3 queue. Account deletion does not delete shared CalibrationExample records or system-owned media.


## 13. M7 — Account deletion, retention, and ADMIN-assisted recovery (approved scope)

Owner decisions recorded 16 December 2026:
- Full account/data purge after a seven-day retention window. Purge includes the USER account and all owner-scoped vocabulary profiles, senses/examples, meaning/wordform bonds, clusters/memberships, AI proposals/jobs, ChangeHistory, authentication sessions/refresh-token records, appearance/preferences, and user-owned Media metadata/objects. Shared CalibrationExample data and system-owned media must remain intact.
- Username remains reserved during retention and becomes reusable only after final purge completes.
- Recovery is ADMIN-assisted: USER contacts ADMIN; ADMIN creates and decides the request. A pending request pauses purge until seven days after the later of the original deletion deadline or request creation (so it may exceed seven days from request creation if the original deadline is still in the future); rejection or expiry resumes deletion. Approval is allowed only before purge starts and while data/media remain recoverable.
- Deletion immediately revokes sessions and blocks sign-in/refresh. Restore never revives old sessions; USER must sign in again. ADMIN account protection remains mandatory.
- Coordinate deletion with MediaAsset, reservations, background preferences, selected avatars, deletion jobs, and R2 objects. Purge must not leave untracked objects or delete shared/system assets.
- Implement durable, idempotent, retryable deletion phases. Do not perform a large cascade in one unbounded request. M7 is not production-ready until PostgreSQL and storage failure/retry tests prove these invariants.

## 14. M8 — Security, live integration, and QA gates

- Automated CI: account lifecycle state machine, USER/ADMIN authorization, cross-account isolation, pending/approved/rejected/expired recovery, purge idempotency, session revocation, username reuse, media/object integrity, and failure/retry behavior.
- Owner approved a separate non-production R2 test bucket on 16 December 2026. It must be isolated from production, contain no real user media, and use a least-privilege token with ListBucket/ListObjectsV2 and managed-object Get/Put/Delete.
- Live tests: signed PUT with Content-Type/Content-Length, browser CORS, bounded GET, DELETE, ListObjectsV2 pagination, orphan sweep, URL expiry/replay, and missing-permission behavior. Tests must clean their unique object namespace and never touch production.
- QA: desktop/mobile upload, preview, avatar/background selection, ADMIN media controls, deletion, ADMIN recovery decision, and post-restore sign-in. Record browser/device and exact tested commit.
- Current limitation: this session has repository access but no Cloudflare account-management/R2 provisioning connector or user-provided test credentials. The test bucket has not been created; live R2 validation cannot be claimed. Build the reusable harness and mocked CI tests first.
- The owner has requested J/M9 execution. Production operations are staged in PR #115 and remain gated on M8 live R2 plus rendered desktop/mobile QA, secure production configuration, and the protected manual workflow.


### 13.1 M7 implementation checkpoint — PR #114
- Schema: User deletion timestamps, one durable AccountDeletionJob per USER, and AccountRecoveryRequest audit rows without a User FK so ADMIN decisions survive the final account purge.
- USER endpoint: `POST /api/account-lifecycle/me/deletion`. It is USER-only, protects the single ADMIN, reserves the username for the seven-day retention period, revokes all sessions immediately, and blocks subsequent login, refresh, and authenticated access.
- ADMIN endpoints: `GET /api/account-lifecycle/admin/recovery-requests`, `POST /api/account-lifecycle/admin/users/:userId/recovery-requests`, and POST approve/reject routes under `/api/account-lifecycle/admin/recovery-requests/:requestId`. Every decision is ADMIN-only and recorded with the actor, reason, decision, and timestamps.
- A pending recovery request pauses purge until seven days after the original deletion deadline (or seven days after request creation if the deadline has already passed). Approval is rejected once `deletionStartedAt` is set. Rejection/expiry clears the pause and resumes the original deletion schedule. Restored accounts must sign in again because prior sessions remain revoked.
- The worker uses a durable job row, `FOR UPDATE SKIP LOCKED`, retry backoff, and an atomic start-state check that serializes against ADMIN recovery creation. It clears selected avatar/background references and reservations, queues every user-owned object for the M3 deletion worker, waits for all owned assets to become DELETED, then deletes media metadata and the USER row. This preserves global CalibrationExample rows and system media.
- UI: Account Settings exposes a username-confirmed USER deletion request; ADMIN User Management exposes recovery request creation and pending request decisions.
- Code-head CI checkpoint `516d6c57474d27928a44962ca4bb349104ef7f3f`: push run `49737239180` (#1319), PR run `49737245568` (#1320); 37 test files/253 tests passed, frontend/backend builds and type checks passed, Prisma/migration checks and PostgreSQL constraints passed. At this checkpoint GitHub reported PR #114 open/unmerged; it was subsequently closed as superseded by PR #115, without merging. Its implementation is carried into PR #115. The M7 migration is not confirmed applied to Neon production.

### 14.1 M8 reusable isolated R2 live-test harness
- Run `npm run api:verify-r2-live` after building the API. Configure the existing R2 credentials only through a secure environment/secret store, plus `R2_TEST_BUCKET_ISOLATED=true`, `R2_TEST_BUCKET_CONFIRM=<exact non-production bucket name>`, and `R2_TEST_CORS_ORIGIN=<HTTPS frontend origin>`.
- The harness creates a unique UUID-scoped object under `users/`, verifies CORS preflight for PUT/GET/DELETE, signed Content-Type/Content-Length PUT, rejection of a Content-Type mismatch, GET byte integrity, ListObjectsV2 visibility, expired URL rejection, and DELETE. It attempts cleanup in a finally block and never accepts a bucket unless the operator explicitly confirms its exact name as isolated.
- This harness is not evidence of a live pass until executed against the separately approved non-production bucket. Multi-page listing, missing-permission handling, signed-URL replay/finalization, and browser-enforced CORS remain separate manual/integration gates.
- Desktop/mobile UI QA remains open. J/M9 production rollout has been requested and is prepared in PR #115, but cannot run until M8 external QA and protected production configuration are complete.


### 14.0 M8 HTTP lifecycle integration verification
- The existing PostgreSQL-backed account-isolation HTTP E2E script now exercises both recovery outcomes end-to-end. USER A requests deletion; the test verifies exact seven-day retention, immediate access/login/refresh revocation, username reservation, ADMIN-created recovery, pause deadline, rejection, and restoration of the original schedule.
- USER B follows the approval path; the test verifies session revocation, pending recovery visibility, approval audit actor/status, cleared deletion timestamps, rejection of pre-deletion credentials, and successful fresh login after recovery. It also verifies USER requests to ADMIN-only recovery routes are denied and the ADMIN account cannot use the USER deletion endpoint.
- The HTTP E2E ran successfully in push CI `49737239180` and PR CI `49737245568`. Combined unit suite: 37 files/253 tests passed. This does not replace live R2 object cleanup or rendered UI QA.


### 14.2 GitHub Actions runner for isolated R2 QA
- `.github/workflows/r2-live-qa.yml` is restricted to the PR #115 feature branch push plus manual dispatch. The job skips safely when any required secret or CORS-origin variable is absent.
- Configure repository secrets `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_TEST_BUCKET_NAME`, and `R2_TEST_BUCKET_CONFIRM`; configure repository variable `R2_TEST_CORS_ORIGIN`. The confirmation secret must exactly equal the configured bucket name.
- The harness additionally requires a test/dev/staging/nonprod marker in the bucket name. Never configure production credentials or a production bucket in these secrets.
- After creating the dedicated test bucket and setting secrets, re-run the workflow for the PR branch. The workflow does not provision a bucket or change production.


### 14.3 R2 secret isolation and approval
- The live-QA job uses GitHub Environment `lexigraph-r2-test`. Create this environment in repository Settings, add at least one required reviewer, and store the five R2 values as environment secrets (not chat messages): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_TEST_BUCKET_NAME`, and `R2_TEST_BUCKET_CONFIRM`.
- Set `R2_TEST_CORS_ORIGIN` as an environment variable. Keep credentials scoped to this environment and use a token limited to the isolated test bucket's object operations and listing. Do not grant access to the production bucket.
- The latest run `49737932167` safely skipped the live test because secrets were not configured. It must not be reported as a live R2 pass.


### 14.4 J / M9 production rollout
- The owner requested J/M9 execution on 16 December 2026. PR #115 adds `.github/workflows/production-rollout.yml`, a manual-only workflow that can execute only against `main` and targets the protected GitHub Environment `lexigraph-production`.
- The workflow requires exact inputs: `DEPLOY` to authorize the production run and `PASSED` to attest that M8 live R2 plus rendered desktop/mobile QA passed for the release candidate. It validates production configuration without printing secrets, applies checked-in Prisma migrations through `DATABASE_URL_UNPOOLED`, triggers the Render deploy hook, deploys the existing Cloudflare Workers Static Assets Worker, and smoke-checks API readiness and frontend availability.
- Required environment secrets: `DATABASE_URL_UNPOOLED`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `CORS_ALLOWED_ORIGINS`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PRESIGN_EXPIRES_SECONDS`, `RENDER_DEPLOY_HOOK_URL`, `CLOUDFLARE_API_TOKEN`, and `CLOUDFLARE_ACCOUNT_ID`; set GitHub Environment variable `GEMINI_ENABLED=false`. The preflight requires this explicit disabled value and checks the Cloudflare account ID matches the R2 account ID. The same runtime R2/CORS/JWT/database values must be configured on the Render service; the workflow does not silently mutate Render environment settings.
- Configure GitHub Environment `lexigraph-production` with at least one required reviewer before use. The workflow is not triggered by branch pushes and refuses to run from a non-main ref or without exact confirmation inputs.
- M8 external QA is still outstanding. No production bucket/credentials have been provisioned, no production migration has been applied, and no Render/Cloudflare production deployment has been run. The production workflow is prepared, not executed.
- Cost safety: no automatic upgrade, paid AI fallback, or paid overage. R2's app-side operation meter is best-effort, not a hard invoice cap. Stop if production setup requires a paid commitment not already approved.


### 14.5 Production R2 preflight

- Before production migration, the rollout workflow builds the API and runs `npm run api:verify-production-r2`. This read-only preflight creates a short-lived signed PUT URL without uploading an object, checks the exact Worker-origin PUT CORS response, and performs one bounded ListObjectsV2 request under `users/` to verify bucket-list permission. It does not print object keys or credentials and does not upload/delete objects; the ListObjectsV2 request is one Class A operation outside the app meter.


### 13.2 Database-enforced lifecycle invariants and retry semantics
- A partial unique index permits at most one PENDING recovery request per USER. A check constraint requires deletionScheduledAt to be on or after deletionRequestedAt. Another check constraint requires decidedAt to be NULL exactly while a recovery request is PENDING.
- The additive account-lifecycle-constraints migration repairs legacy rows before adding constraints: it retains the latest-expiring pending recovery request per USER, marks older pending requests EXPIRED with a decision timestamp, repairs missing decision timestamps for decided rows, clears decision timestamps from pending rows, and restores the seven-day minimum deletion schedule where the stored schedule precedes the request timestamp.
- Recovery creation first expires any overdue pending request for that USER, ensuring an expired row cannot block creation under the partial unique index. All service transitions to EXPIRED or REJECTED record decidedAt.
- AccountDeletionJob.attemptCount now counts actual failed purge attempts, not worker claims or media-wait/defer cycles. The additive migration resets legacy counters because their previous meaning included claims and waits. The worker stops automatic retries after eight failures and emits an error-level log for manual intervention. Backoff remains capped at 24 hours.

## Historical workflow execution note

- The isolated R2 live-QA workflow execution `49737932167` (run number `#1`) completed through the safe-skip path because no test-bucket secrets were configured. This was not a live R2 test pass. The workflow identifier is retained here as an operational workflow record, not counted among the 83 commit-SHA / CI-run / HEX-color metadata items listed in the PR #117 review notes.
