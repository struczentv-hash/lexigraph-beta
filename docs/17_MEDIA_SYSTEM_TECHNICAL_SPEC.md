# 17 — Media System Technical Specification

**Status:** M0 decisions resolved; M1 PR #111 merged; M2 PR #112 merged; M3–M6 PR #113 merged; M7/M8 automated implementation carried forward in PR #115; M8 live R2 and rendered UI QA remain unverified; M9 rollout workflow prepared but not executed.
**Date:** 16 December 2026
**Scope:** System default avatar/background library, user-uploaded avatars/backgrounds, account deletion/recovery, and gated production rollout. PR #115 carries the M7/M8 implementation line, resolves stale main/documentation conflicts, and prepares J/M9.

## 1. Goals

Build one media system supporting:
1. A curated system library of default avatars and backgrounds.
2. User-uploaded avatars visible to all active authenticated Lexigraph accounts.
3. User-uploaded backgrounds controlled by their owner, with ADMIN full-control authority.
4. Application-, workspace-, and panel/card-level background preferences using the approved inheritance order.
5. Safe upload, replacement, recovery, retention, and deletion within the user's zero-cost preference.

Keep image binaries in object storage and metadata/references in Neon. Never store Base64 image blobs in PostgreSQL.

## 2. Product decisions

| Asset | Read access | Change/delete authority | Storage/access policy |
|---|---|---|---|
| System default avatar/background | Public | Controlled ADMIN/system curation | Public-read system library |
| User-uploaded avatar | Any active authenticated account (ADMIN or USER) | Owner; ADMIN has full control over every USER's media | Private object; authenticated-shared delivery |
| User-uploaded background | Owner; ADMIN may view for administration | Owner; ADMIN has full control over every USER's media | Private object; owner access plus ADMIN override |

Rules:
- Public system assets are intentionally public. Publishing an uploaded image as a system default is an explicit ADMIN action; the ADMIN may publish an image they uploaded so other accounts can use it.
- User-uploaded avatars are shared with signed-in Lexigraph members only. They must never become anonymously readable just because they are shared.
- USER cannot view, replace, or delete another account's media. ADMIN can view, replace, and delete avatars and backgrounds belonging to every USER. Enforce this authority on the backend; hiding controls in the frontend is not authorization.
- ADMIN authority over USER media is distinct from public publication. An asset becomes a public system default only after an explicit publish/promote action.
- No automatic ADMIN system-wide background preference override is implied. The approved capability is full control over USER-uploaded media plus the explicit ability to publish an uploaded asset as a system default.
- If an account has no custom avatar and no selected system avatar, display the first letter of its username. Avatar presentation is circular.
- Removing a custom avatar returns to the username initial/default state. A replacement becomes active only after the new image has been successfully uploaded and verified.
- Avatar UI is initially limited to User Profile; future surfaces may be added later. Crop is optional and should be omitted if it materially increases implementation complexity.
- A changed avatar should become visible to other accounts promptly through versioned URLs and short caching.
- Background library includes a Shuffle action. Each USER may upload up to five personal backgrounds.
- Backgrounds automatically fill the applicable website/workspace/panel area; users may customize the approved presentation settings. Preserve Scope C: application-wide, workspace-specific (Vocabulary, Graph, Import), and individual panel/card overrides.
- Inheritance order: panel/card → workspace → application → default theme. Reset removes the current override and inherits from the next broader scope.
- Preview the image before upload. Accepted formats are JPEG, PNG, and WebP only.
- No duplicate-image detection is required.

## 3. Storage architecture

### 3.1 Provider and bucket layout

**Decision: one Cloudflare R2 bucket, with logical separation by opaque object-key prefixes and database metadata.**

- One bucket contains both System Media and User Media. One bucket does not mean the whole bucket is public.
- Keep the R2 bucket private. Do not enable public bucket access or expose a public custom domain that can retrieve arbitrary objects.
- System assets intended for public use are delivered selectively: a backend route may issue a short-lived presigned GET only after confirming that the referenced database record is a published System Media asset and its key is within the `system/avatars/` or `system/backgrounds/` namespace. This may be an anonymous read because publication is explicitly public; it must never accept arbitrary keys or user-media prefixes.
- All user uploads remain private at the object-storage layer, including shared avatars. User access is granted only after backend authorization.
- Use opaque, non-guessable object keys and metadata to distinguish system assets, avatars, and backgrounds. Do not rely on client-supplied paths or filenames.
- Cloudflare R2 Standard is the only approved storage class for this system. Do not use Infrequent Access: it has retrieval fees and a 30-day minimum storage duration.
- Verified 15 December 2026 free-tier allowance: 10 GB-month Standard storage, 1 million Class A operations, 10 million Class B operations per month, and free direct R2 egress. DeleteObject is free. These allowances are shared at Cloudflare-account level, not reserved per bucket.
- The Media System's initial internal monthly budget is allocated 50% of those allowances: 5 GB-month, 500,000 Class A operations, and 5,000,000 Class B operations. Warn at 80% of each internal allocation and stop issuing new presigned URLs for the corresponding operation at 100%. The remaining 50% is a safety reserve for account-level usage outside this application and measurement/rounding uncertainty.
- The application can meter URL issuance and its own completion flows, but direct browser-to-R2 transfers bypass the API. A presigned URL is reusable until expiry, so one issued URL can cause multiple Class A/Class B operations. Application counters cannot observe every actual R2 request. Cloudflare does not provide an R2-specific hard spending limit; account budget alerts are informational, and Workers/Durable Objects spending limits do not cover R2. Therefore the application guard is best-effort, not a hard billing cap, and cannot guarantee a $0 invoice. Before provisioning, the owner must confirm current account usage and explicitly accept this residual risk or separately approve a request gateway that meters each transfer. Reconcile Cloudflare billing/usage monthly.
- R2 Standard storage is currently $0.015/GB-month; Cloudflare announced $0.0185/GB-month for new pay-as-you-go subscriptions from 1 January 2027 and for existing subscriptions from 15 March 2027. Free-tier allowances remain as documented at this review. No paid plan, automatic upgrade, or paid overage is authorized.
- No bucket is provisioned yet. If account activation or checkout requires a paid subscription, paid add-on, or payment commitment, stop and obtain separate approval.

### 3.2 Presigned URL architecture

**Decision: browser-to-R2 direct transfer using short-lived presigned URLs (S3-compatible signing).**

1. Browser requests an upload intent from NestJS using its authenticated session.
2. Backend checks account status, role, ownership, format, file-size limit, per-account quota, asset count, and global upload lock.
3. Backend creates a random opaque object key and a short-lived presigned URL restricted to the intended method/object and expected content constraints.
4. Browser uploads directly to the private R2 bucket. R2 credentials and signing secrets remain exclusively in Render secrets; they are never sent to the browser.
5. Browser reports completion. Backend independently verifies object existence, actual size, content signature/format, and safe image metadata/decoding before committing the MediaAsset reference.
6. Until verification and metadata commit succeed, the object is untrusted/quarantined and cannot be served as an approved asset.
7. On failure, preserve the previous selected image and queue the uncommitted object for cleanup.

For reads, the frontend requests an authorized short-lived URL from NestJS. The backend checks session, asset type, ownership/role, status, and visibility policy before signing. A presigned URL is a bearer capability until expiry: keep expiry short, never log it, avoid leaking it through referrers/analytics, and use private/no-store or narrowly scoped cache controls as appropriate. Do not treat possession of an object key as authorization.

### 3.3 Access matrix and authorization

| Requester | System defaults | Other users' avatars | Other users' backgrounds |
|---|---|---|---|
| Anonymous | Read | Denied | Denied |
| USER | Read | Read while authenticated | Denied |
| Owner USER | Read | Own avatar read/write/delete | Own background read/write/delete |
| ADMIN | Read and curate/promote | Full control over USER media | Full control over USER media |

All ADMIN overrides must be implemented and tested in NestJS authorization logic. The browser must never receive R2 account credentials. Audit logging is not a separate product feature; security/operational logs may record actor, target, action, outcome, and correlation ID, but must not record signed URLs, secrets, or image bytes.

## 4. Limits, quotas, and cost protection

- Maximum file size: **4 MB per image**.
- Personal storage quota: **150 MB per account**.
- Each USER may have up to **5 uploaded backgrounds**.
- Accepted formats: JPEG, PNG, WebP.
- No duplicate detection.
- A replacement is allowed at the 150 MB quota when the resulting committed account usage is at or below 150 MB. The implementation must safely reserve replacement capacity or account for the old asset's size without deleting the old image before the new one has passed verification. Prevent concurrent uploads from overspending the quota.
- Preview occurs before upload.
- Automatic compression/resizing and crop behavior are not yet specified; do not silently make them mandatory product behavior. Technical safety validation and bounded image decoding are still required.

**Global free-tier protection**
- Warn when 80% of the Media System's internal monthly allocation is reached. At 100%, stop issuing new presigned URLs for the corresponding operation.
- Block new upload intents when the 5 GB-month internal storage allocation is exhausted. Stop issuing read URLs when the 5-million Class B allocation is exhausted. The Class A allocation is 500,000 per month. Direct R2 egress is free, but any separately metered delivery/transformation product is outside this budget and is not approved.
- Continue delete operations where safe; R2 DeleteObject is free. Replacement is allowed only when projected storage and URL issuance budgets remain within internal allocations.
- This is best-effort protection only: already-issued URLs remain usable until expiry and may be replayed; API-side issuance counters do not measure every direct R2 request. Cloudflare provides no R2 hard spending cap. The application must never present its guard as a guaranteed maximum invoice or a $0 guarantee.
- Never auto-upgrade or intentionally enable paid usage. If usage is unknown or the budget meter is unavailable, fail closed for new writes and signed reads rather than assuming free capacity.

## 5. Application data model — conceptual only

The following metadata model was implemented in PR #112; PR #113 adds the initial upload, avatar, background, and media-administration workflows:
- **MediaAsset:** stable ID, opaque object key, media category, owner/account association where applicable, visibility class, verified content type, byte size, dimensions, lifecycle status, timestamps, and optional publication metadata.
- **Avatar reference:** account-to-selected-avatar reference or system-avatar ID. The first-letter fallback requires no stored image.
- **BackgroundPreference:** account, scope (application/workspace/panel), optional scope identifier, selected system/user asset ID, and presentation settings. Enforce the approved inheritance order.
- **Deletion/restore records:** lifecycle state and timestamps sufficient to enforce delayed deletion and pending restoration requests. No separate user-facing Media Audit Log or change-history UI is required.

Inspect the current Prisma schema and existing persistence conventions before finalizing relations or migrations. Do not add schema fields or migrations as part of this documentation update.

## 6. Validation and upload safety

- Validate actual file content, not filename extension or client-declared MIME alone.
- Accept JPEG, PNG, WebP; reject SVG, HTML, executable, malformed, polyglot, or ambiguous content.
- Verify file size on the backend and again against the stored object before committing metadata.
- Apply bounded-memory streaming and safe image-decoder limits for dimensions and decoded pixel count.
- Generate random opaque object keys; never use user-supplied filenames as storage paths.
- Treat newly uploaded objects as untrusted until backend verification completes.
- Enforce authorization on upload-intent creation, completion, read-URL issuance, replacement, deletion, publication, restore, and ADMIN operations.
- Protect quota accounting against parallel requests and retries.
- Do not send secrets or presigned URLs to logs, analytics, error telemetry, or referrer-bearing third-party contexts.
- Strip EXIF and other nonessential embedded metadata from accepted images before they become approved assets, to avoid retaining GPS/device metadata. Preserve image pixels and orientation during normalization.
- Do not automatically resize or recompress images in the initial release. Keep the 4 MB input limit and reject unsafe dimensions/pixel counts. Crop remains optional and may be omitted if it materially increases implementation complexity.
- Do not add a paid image-processing service.

## 7. Replacement, deletion, retention, and recovery

### 7.1 Replacement and ordinary deletion
- Upload and verify the new object first.
- Commit the new reference only after verification; the old selected image remains usable until then.
- Queue the old object for deletion after the reference switch.
- **Deletion grace period: 72 hours.** Before physical deletion, recheck references and recovery-retention requirements. Retry failed deletion safely.
- Removing an avatar restores the username-initial/default behavior.
- Removing a background preference restores inheritance; it does not delete a system default asset.
- No user-facing media change-history UI or separate Media Audit Log is planned.

### 7.2 Account deletion and recovery
- Retain a deleted USER's personal media for **7 days** to support account recovery.
- Restoration flow: USER submits a restoration request; ADMIN reviews and approves it.
- At the end of 7 days, automatically delete retained personal media unless a restoration request was submitted before expiry and remains pending.
- A pending request pauses deletion for at most **7 additional days from submission**. ADMIN should decide within that window. If ADMIN approves, restore the account/media; if ADMIN rejects or the request reaches its deadline without a decision, mark the request rejected/expired and resume the scheduled deletion. Do not retain media indefinitely because a request is unattended.
- After restoration is approved, restore the account/media references consistently and cancel the pending deletion where appropriate.
- System assets are never removed by an individual account deletion.

## 8. Caching and refresh behavior

- **Avatars:** use versioned URLs and short cache lifetimes. When an avatar changes, publish a new versioned reference and refresh affected account/profile views promptly. Do not rely on waiting for a long browser cache to expire.
- **Backgrounds:** use short-lived signed read URLs and private caching tied to that URL. Never publish user backgrounds to a public CDN/cache.
- System defaults may use long-lived immutable caching only when served from an explicitly public allowlisted system-media path with versioned keys.
- Cache behavior must not bypass the authorization matrix. Do not cache a private background response in a shared cache.
- If media loading fails, fall back safely without blocking login or workspace rendering.

## 9. Security and acceptance tests

Before release, verify:
- Anonymous users can read only public system defaults; they cannot read user avatars or backgrounds.
- Any active authenticated USER/ADMIN can view uploaded avatars.
- USER A cannot view, replace, delete, or select USER B's media.
- ADMIN can view, replace, and delete USER media as approved; test both avatar and background.
- ADMIN can explicitly promote an eligible uploaded image into the system default library; it becomes available to other accounts only after publication.
- Public system delivery cannot retrieve arbitrary private object keys or user-media prefixes.
- Presigned upload URLs are short-lived and scoped; expired, reused, wrong-method, or wrong-object requests are rejected as appropriate.
- Read URLs are issued only after server-side authorization and expire promptly.
- R2 credentials never reach frontend bundles or browser-visible responses.
- MIME spoofing, malformed files, unsupported formats, over-4-MB files, and unsafe decoded dimensions are rejected.
- The five-background count and 150-MB account quota are enforced under concurrent requests.
- A replacement at quota succeeds only if the committed resulting usage is within 150 MB; the old image remains available until the replacement is verified.
- Failed replacement leaves the old selected image intact.
- 72-hour deletion queue rechecks references and retries failures.
- Seven-day account retention and pending restore-request pause behave as specified.
- Cache refresh makes changed avatars visible promptly; private backgrounds never enter a shared cache.
- Global storage and read/request budget guards block charge-generating activity before paid overage. No automatic paid upgrade occurs.

## 10. Decisions and open gates

### DECIDED
- One R2 bucket with logical System Media and User Media separation by object key and metadata; bucket remains private.
- Presigned URL flow for direct browser/R2 transfer, with NestJS authorization and backend verification.
- ADMIN has full control over all USER-uploaded avatars and backgrounds. USER cannot alter another account's media.
- ADMIN may promote an image they uploaded into the shared system default library.
- System defaults are public-read; uploaded avatars are authenticated-shared; uploaded backgrounds remain private to USERs, with ADMIN authority as defined above.
- Avatar fallback is the first username letter; circular avatar; remove returns to fallback; replacement only after successful save; profile-only initial scope.
- Background default library and Shuffle; maximum five uploaded backgrounds per USER; Scope C customization and inheritance.
- 4 MB/image, 150 MB/account; JPEG/PNG/WebP; preview before upload; no duplicate detection.
- Versioned avatar URLs with short cache; private background cache tied to short-lived signed URL.
- Old media deletion queue waits 72 hours and rechecks references/recovery needs.
- Deleted-account media retained 7 days; USER restoration request requires ADMIN approval; pending request pauses deletion.
- No separate Media Audit Log or user-facing media change-history UI.
- Warn and lock upload/storage-increasing operations before the verified free-tier budget is exceeded; no automatic paid upgrade.

### RESOLVED IN M0
- Use R2 Standard only. Verified free-tier allowances and the 2027 Standard storage price change are recorded above. Allocate 50% of each free-tier allowance to this application, warn at 80%, and stop issuing new presigned URLs at 100%. This is best-effort only: R2 has no hard spending limit, budget alerts are informational, and reusable direct-transfer URLs prevent exact request metering. No $0 invoice guarantee is possible with this flow.
- System assets are selectively delivered through short-lived presigned GET URLs only for published System Media records and allowlisted `system/` keys. The bucket remains private; no public bucket or unrestricted custom domain.
- A restore request pauses deletion for at most seven days from submission. Approval restores; rejection or expiry resumes deletion.
- Replacement uses an atomic per-account reservation. One replacement may be in flight per asset slot. It receives quota credit up to the old selected asset's committed size; any positive size delta must fit the remaining 150 MB account quota. The old image remains selected until the new object is verified and the new reference commits. The replaced object then enters the 72-hour deletion queue. Pending replacement objects and retained old objects count against the global R2 storage budget even where the old object no longer counts against the user's active-media quota. If global temporary headroom is unavailable, reject the replacement rather than deleting the old object early.
- Strip EXIF and nonessential embedded metadata before approval. Do not automatically resize or recompress in the initial release; enforce bounded dimensions/pixel count. Crop is optional.
- R2 presigned URL expiry defaults to five minutes and is capped at 15 minutes. PUT signatures bind the exact allowlisted Content-Type; GET signatures bind the method and managed object key.

### REMAINING GATES
- Historical checkpoint: when this M3–M6 implementation record was written, PR #113 was Draft/unmerged. It was subsequently merged at `f6b61d5bc9e372c0f37e000d7695297f98ad197d`; main-push CI passed. Real R2 ListBucket/signature/transfer testing and rendered desktop/mobile UI QA remained open and are carried as M8 external gates.
- Run the Prisma migration and constraint checks only in a disposable/local test database before considering production. Do not run production migration as part of this PR.
- Validate the signed Content-Length and response-cache-control behavior with an approved test R2 bucket before relying on live browser transfers.
- Review the media UI and ADMIN/USER permission matrix on desktop and mobile, including cross-account denial, quota replacement, and error/retry paths.
- M7 account-deletion retention/recovery workflow remains a later phase.
- Confirm Cloudflare account-level usage and accept the documented residual cost risk; separate approval is required before creating a bucket or adding production credentials.
- Deletion queue concurrency is now fenced without a schema change: the `updatedAt` timestamp returned by the PROCESSING claim is used as a compare-and-set token for every later state update. Reclaiming a stale job changes `updatedAt`; stale workers cannot overwrite the reclaimed worker's database state.
- Staging-object cleanup remains best-effort at upload completion, with a scheduled fallback sweep. Signed ListObjectsV2 requests are restricted to `users/` and `system/`; the sweep compares listed keys against MediaAsset keys from non-DELETED rows and deletes only managed, unreferenced objects older than 20 minutes. DELETED asset rows are excluded from the reference set so a still-valid staging PUT URL cannot leave a replayed object permanently protected. This exceeds the 15-minute maximum PUT URL lifetime by five minutes. The sweep scans up to five 1,000-object pages per run, retains pagination in process memory, runs at most every 15 minutes, and meters each list request as Class A. The deployed R2 token must include bucket-list permission.
- No media-specific end-to-end test currently validates a real browser PUT/GET against R2. Direct-transfer behavior, including signed Content-Length and response Cache-Control, remains gated on a separately approved test bucket and credentials.
- No bucket, production secret, production service, production migration, or deployment is authorized by this specification.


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


## 37. Card-free storage policy and provider assessment — 17 December 2026

- Owner selected policy A: Lexigraph must not use a storage provider that requires a payment card/payment method, even when a free tier exists. No pay-as-you-go, automatic billing, paid overage, or automatic upgrade is allowed. Cloudflare R2 remains unactivated; do not add a payment method or create a bucket.
- The previous R2 provider decision is now blocked by this binding constraint. Existing R2 code remains unconfigured and is not evidence that production media storage is available.
- Provider assessment is recorded in docs/18_CARD_FREE_MEDIA_STORAGE_ASSESSMENT.md. The owner has now selected Neon Object Storage as the provider direction. This records provider selection only; migration, bucket provisioning, credentials, and production rollout are not yet approved: it offers S3-style private object storage, 5 GB per Free project, Singapore-region availability, presigned PUT/GET, ListObjectsV2, and the core object operations used by Lexigraph. Neon states that its Free plan does not require a credit card and does not bill Free-plan overages.
- Critical availability caveat: Neon Free includes 5 GB monthly public network transfer per project, shared across Postgres, Object Storage, and Functions. Exceeding it suspends project compute and returns HTTP 402 until the next billing period or upgrade. Do not upgrade; media transfer accounting and fail-closed limits must be designed before migration.
- Neon requires path-style S3 addressing and the actual project region for SigV4; do not reuse R2's endpoint or auto signing region. Keep storage private and retain NestJS authorization before issuing short-lived read URLs. Restrict bucket CORS to the exact Worker origin.
- Cloudinary Free is confirmed no-card but has a shared 25-credit soft quota and may disable an over-limit account; it is not preferred. ImageKit is not approved because the reviewed official documentation did not explicitly confirm the no-payment-method condition. Postgres BYTEA remains a fallback only because it couples binary media to the 1 GB relational database quota.
- No provider bucket, credential, payment method, source code, schema, migration, or production deployment was changed. A Neon migration and bucket provisioning still require separate explicit owner approval after region/usage verification and an egress-safety design.


## 38. Neon Object Storage provisioning checkpoint — 17 December 2026

- Owner confirms that a Neon Object Storage bucket named `lexigraph` has been created and that the bucket is valid. The owner supplied S3 endpoint `https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech` and region `ap-southeast-1`.
- Owner also confirms that a storage credential has been created. The Access Key ID and Secret Access Key were not shared and must never be written to repository documentation, chat, source control, or logs. The exact credential scope and bucket access mode have not been independently inspected; verify least-privilege read/write scope and private bucket access before any integration or production use.
- This supersedes earlier statements in this document that no Neon bucket or credential had been created. It does not authorize adding credentials to Render/GitHub, changing application code, migrating existing media, running migrations, or deploying.
- Keep the endpoint configurable through a server-side environment variable; do not hard-code credentials. Neon adapter requirements remain path-style addressing (`forcePathStyle: true`), SigV4 region `ap-southeast-1`, private bucket access, and NestJS authorization before issuing short-lived read URLs.
- The 5 GB monthly public network transfer allowance remains shared across Neon Postgres, Object Storage, and Functions. Before implementation, establish conservative fail-closed transfer controls and verify current project usage/plan. Never upgrade or add a payment method to bypass a Free-tier limit.
