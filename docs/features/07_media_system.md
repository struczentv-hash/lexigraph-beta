# Media System

## 1. Goals

Build one media system supporting:
1. A curated system library of default avatars and backgrounds.
2. User-uploaded avatars visible to all active authenticated Lexigraph accounts.
3. User-uploaded backgrounds controlled by their owner, with ADMIN full-control authority.
4. Application-, workspace-, and panel/card-level background preferences using the approved inheritance order.
5. Safe upload, replacement, recovery, retention, and deletion within the owner's no-payment-method policy.

Keep image binaries in object storage and metadata/references in Neon. Never store Base64 image blobs in PostgreSQL.

## 2. Product decisions

| Asset | Read access | Change/delete authority | Storage/access policy |
|---|---|---|---|
| System default avatar/background | Public | Controlled ADMIN/system curation | Public-read system library |
| User-uploaded avatar | Any active authenticated account (ADMIN or USER) | Owner; ADMIN has full control over every USER's media | Private object; authenticated-shared delivery |
| User-uploaded background | Owner; ADMIN may view for administration | Owner; ADMIN has full control over every USER's media | Private object; owner access plus ADMIN override |

Rules:
- Public system assets are intentionally public. Publishing an uploaded image as a system default is an explicit ADMIN action; an ADMIN may publish an image they uploaded so other accounts can use it.
- User-uploaded avatars are shared with signed-in Lexigraph members only. They must never become anonymously readable just because they are shared.
- USER cannot view, replace, or delete another account's media. ADMIN can view, replace, and delete avatars and backgrounds belonging to every USER. Enforce this authority on the backend; hiding controls in the frontend is not authorization.
- ADMIN authority over USER media is distinct from public publication. An asset becomes a public system default only after an explicit publish/promote action.
- No automatic ADMIN system-wide background preference override is implied.
- If an account has no custom avatar and no selected system avatar, display the first letter of its username. Avatar presentation is circular.
- Removing a custom avatar returns to the username initial/default state. A replacement becomes active only after the new image has been successfully uploaded and verified.
- Avatar UI is initially limited to User Profile; future surfaces may be added later. Crop is optional and should be omitted if it materially increases implementation complexity.
- A changed avatar should become visible to other accounts promptly through versioned URLs and short caching.
- Background library includes a Shuffle action. Each USER may upload up to five personal backgrounds.
- Backgrounds automatically fill the applicable website/workspace/panel area. Preserve Scope C: application-wide, workspace-specific (Vocabulary, Graph, Import), and individual panel/card overrides.
- A selected `WORKSPACE / GRAPH` background must render as the direct background of the graph canvas itself, not only behind the surrounding page. Keep graph edges and labels legible and graph nodes visually distinct with appropriately translucent node surfaces; do not let the default opaque canvas fill obscure the selected image.
- ADMIN User Management must display each USER's selected avatar image when available. If the user has no selected avatar or the authorized image read fails, retain the username-initial fallback. Avatar display in the directory must use the existing authenticated media-read/cache path and must not expose storage credentials or reusable signed URLs.
- Inheritance order: panel/card → workspace → application → default theme. Reset removes the current override and inherits from the next broader scope.
- Preview the image before upload. Accepted formats are JPEG, PNG, and WebP only.
- No duplicate-image detection is required.

## 3. Object-key namespaces and cleanup timing

- Published system avatars may use only the `system/avatars/` object-key prefix; published system backgrounds may use only `system/backgrounds/`. Public-read URL issuance is allowed only after the backend confirms a published System Media record and validates the matching category-specific prefix. Never accept arbitrary object keys or user-media prefixes for public reads.
- A stale `MediaDeletionJob` in `PROCESSING` becomes eligible for reclaim after **10 minutes**. Every post-claim state transition must be fenced by the exact claim token (`updatedAt` compare-and-set) so a worker whose claim was reclaimed cannot overwrite the newer worker's result.
- The orphan sweep may delete only managed, unreferenced objects older than **20 minutes**. This is five minutes beyond the maximum 15-minute presigned PUT lifetime, protecting in-flight uploads while allowing replayed staging objects to be collected. The sweep is restricted to the `users/` and `system/` managed namespaces; it must not list or delete arbitrary bucket keys.
- The approved panel-key policy is **Option A**: accept only `page-content` and `content-card`. API validation and the PostgreSQL constraint enforce the same allowlist; arbitrary/custom panel keys are rejected.

## 4. Storage architecture

### 4.1 Selected provider

Neon Object Storage is the owner-selected provider under the binding no-payment-method policy. The provider-neutral storage boundary and Neon S3-compatible adapter are implemented; Cloudflare R2 is not activated, and any remaining R2-specific code or workflows are historical/unconfigured.

- Use a private Neon Object Storage bucket. Keep user media private at the object-storage layer, including authenticated-shared avatars.
- System assets intended for public use are delivered selectively: a backend route may issue a short-lived read URL only after confirming that the referenced database record is a published System Media asset and its key is within an allowlisted system namespace. Do not accept arbitrary keys or user-media prefixes.
- Use opaque, non-guessable object keys and metadata to distinguish system assets, avatars, and backgrounds. Do not rely on client-supplied paths or filenames.
- The owner supplied the Neon S3 endpoint `https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech` and region `ap-southeast-1` (Singapore). Keep endpoint configuration server-side; never place credential values in documentation.
- Neon Object Storage supports private buckets, presigned PUT/GET, and the S3 operations needed for the planned adapter. Bucket privacy and credential scope must be verified before integration.

### 4.2 Authorization and presigned URL architecture

Use browser-to-object-storage direct transfer only after the provider adapter is implemented and its request semantics are verified.

1. Browser requests an upload intent from NestJS using its authenticated session.
2. Backend checks account status, role, ownership, format, file-size limit, per-account quota, asset count, and global upload/transfer safeguards.
3. Backend creates a random opaque object key and a short-lived presigned URL restricted to the intended method/object and expected content constraints.
4. Browser uploads directly to the private bucket. Storage credentials and signing secrets remain exclusively server-side; they are never sent to the browser.
5. Browser reports completion. Backend independently verifies object existence, actual size, content signature/format, and safe image metadata/decoding before committing the MediaAsset reference.
6. Until verification and metadata commit succeed, the object is untrusted/quarantined and cannot be served as an approved asset.
7. On failure, preserve the previous selected image and queue the uncommitted object for cleanup.

For reads, the frontend requests an authorized short-lived URL from NestJS. The backend checks session, asset type, ownership/role, status, and visibility policy before signing. A presigned URL is a bearer capability until expiry: keep expiry short, never log it, avoid leaking it through referrers/analytics, and use private/no-store or narrowly scoped cache controls as appropriate. Do not treat possession of an object key as authorization.

### 4.3 Access matrix

| Requester | System defaults | Other users' avatars | Other users' backgrounds |
|---|---|---|---|
| Anonymous | Read | Denied | Denied |
| USER | Read | Read while authenticated | Denied |
| Owner USER | Read | Own avatar read/write/delete | Own background read/write/delete |
| ADMIN | Read and curate/promote | Full control over USER media | Full control over USER media |

All ADMIN overrides must be implemented and tested in NestJS authorization logic. The browser must never receive storage credentials. Logs may record actor, target, action, outcome, and correlation ID, but must not record signed URLs, secrets, or image bytes.

## 5. Limits, quotas, and cost protection

- Maximum file size: **4 MB per image**.
- Personal storage quota: **150 MB per account**.
- Each USER may have up to **5 uploaded backgrounds**.
- Accepted formats: JPEG, PNG, WebP.
- No duplicate detection.
- A replacement is allowed at the 150 MB quota when resulting committed account usage is at or below 150 MB. Safely reserve replacement capacity or account for the old asset's size without deleting the old image before the new one passes verification. Prevent concurrent uploads from overspending quota.
- Preview occurs before upload.
- Automatic compression/resizing and crop behavior are not mandatory product behavior. Technical safety validation and bounded image decoding are still required.

**Provider-specific quota and availability limits** are documented in §11.3. Do not claim uninterrupted availability at the Free-tier boundary or guarantee zero-cost operation merely because the app has an internal meter. If usage is unknown or safeguards cannot establish safe capacity, pause media writes/reads rather than risk service suspension or paid usage.

## 6. Application data model — conceptual only

- **MediaAsset:** stable ID, opaque object key, media category, owner/account association where applicable, visibility class, verified content type, byte size, dimensions, lifecycle status, timestamps, and optional publication metadata.
- **Avatar reference:** account-to-selected-avatar reference or system-avatar ID. The first-letter fallback requires no stored image.
- **BackgroundPreference:** account, scope (application/workspace/panel), optional scope identifier, selected system/user asset ID, and presentation settings. Enforce the approved inheritance order.
- **Deletion/restore records:** lifecycle state and timestamps sufficient to enforce delayed deletion and pending restoration requests. No separate user-facing Media Audit Log or change-history UI is required.

Inspect the current Prisma schema and persistence conventions before finalizing relations or migrations. Do not infer new schema fields from this conceptual model.

## 7. Validation and upload safety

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
- Do not automatically resize or recompress images in the initial release. Keep the 4 MB input limit and reject unsafe dimensions/pixel counts. Crop remains optional.
- Do not add a paid image-processing service.

## 8. Replacement, deletion, retention, and recovery

### 8.1 Replacement and ordinary deletion

- Upload and verify the new object first.
- Commit the new reference only after verification; the old selected image remains usable until then.
- Queue the old object for deletion after the reference switch.
- **Deletion grace period: 72 hours.** Before physical deletion, recheck references and recovery-retention requirements. Retry failed deletion safely.
- Removing an avatar restores the username-initial/default behavior.
- Removing a background preference restores inheritance; it does not delete a system default asset.
- No user-facing media change-history UI or separate Media Audit Log is planned.

### 8.2 Account deletion and recovery

- Retain a deleted USER's personal media for **7 days** to support account recovery.
- Restoration is ADMIN-assisted: the USER contacts ADMIN; ADMIN creates and decides the request.
- At the end of 7 days, automatically delete retained personal media unless a restoration request was submitted before expiry and remains pending.
- A pending request pauses deletion for at most **7 additional days from submission**. ADMIN should decide within that window. If ADMIN approves, restore the account/media; if ADMIN rejects or the request reaches its deadline without a decision, mark the request rejected/expired and resume scheduled deletion. Do not retain media indefinitely because a request is unattended.
- After restoration is approved, restore account/media references consistently and cancel pending deletion where appropriate.
- System assets are never removed by an individual account deletion.

### 8.3 Full account-purge invariants

- Full account/data purge occurs after the seven-day retention window. Purge includes the USER account and all owner-scoped vocabulary profiles, senses/examples, meaning/wordform bonds, clusters/memberships, AI proposals/jobs, ChangeHistory, authentication sessions/refresh-token records, appearance/preferences, and user-owned Media metadata/objects. Shared CalibrationExample data and system-owned media remain intact.
- Username remains reserved during retention and becomes reusable only after final purge completes.
- A pending restoration request pauses purge until seven days after the later of the original deletion deadline or request creation. Rejection or expiry resumes deletion. Approval is allowed only before purge starts and while data/media remain recoverable.
- Deletion immediately revokes sessions and blocks sign-in/refresh. Restore never revives old sessions; the USER must sign in again. ADMIN account protection remains mandatory.
- Coordinate deletion with MediaAsset, reservations, background preferences, selected avatars, deletion jobs, and object-storage objects. Purge must not leave untracked objects or delete shared/system assets.
- Use durable, idempotent, retryable deletion phases. Do not perform a large cascade in one unbounded request.

## 9. Caching and refresh behavior

- **Private avatars and backgrounds:** the browser obtains an API-authorized, short-lived read grant once, fetches the bytes, and stores a Blob-backed object URL in an account-scoped in-memory cache keyed by `assetId:version`. Concurrent consumers share the same in-flight fetch and cached object URL; the one-time signed URL is never assigned directly to an image element.
- Media Workspace requests image bytes only when a card approaches the viewport. Once fetched, the account-scoped browser cache survives tab visibility changes and lazy image rendering, so returning to a tab or scrolling back to an image does not replay an expired read grant or transfer the same asset again.
- Revoke all cached object URLs and invalidate in-flight loads when the authenticated account changes. New asset versions use a distinct cache entry.
- Background layers load independently with `Promise.allSettled`: a failed layer keeps its last successfully rendered image, while the other successful layers can still update. A missing preference resets only its own layer.
- System defaults may use the separately documented stable, versioned public system-media delivery path. Private user media must never enter a shared public cache.
- If media loading fails, fall back safely without blocking login or workspace rendering.

## 10. Security and acceptance requirements

Before release, verify:
- Anonymous users can read only public system defaults; they cannot read user avatars or backgrounds.
- Any active authenticated USER/ADMIN can view uploaded avatars.
- USER A cannot view, replace, delete, or select USER B's media.
- ADMIN can view, replace, and delete USER media as approved; test both avatar and background.
- ADMIN can explicitly promote an eligible uploaded image into the system default library; it becomes available to other accounts only after publication.
- Public system delivery cannot retrieve arbitrary private object keys or user-media prefixes.
- Presigned upload URLs are short-lived and scoped; expired, reused, wrong-method, or wrong-object requests are rejected as appropriate.
- Read URLs are issued only after server-side authorization and expire promptly.
- Storage credentials never reach frontend bundles or browser-visible responses.
- MIME spoofing, malformed files, unsupported formats, over-4-MB files, and unsafe decoded dimensions are rejected.
- The five-background count and 150-MB account quota are enforced under concurrent requests.
- A replacement at quota succeeds only if resulting committed usage is within 150 MB; the old image remains available until replacement is verified.
- Failed replacement leaves the old selected image intact.
- The 72-hour deletion queue rechecks references and retries failures.
- Seven-day account retention and pending restore-request pause behave as specified.
- Cache refresh makes changed avatars visible promptly; private backgrounds never enter a shared cache.
- Transfer safeguards fail closed before the Neon Free allowance is exhausted. No automatic paid upgrade or paid overage occurs.
- Neon presigned PUT/GET, signed Content-Length, response-cache-control, listing, and delete behavior are verified against an isolated test bucket before production use.

## 11. Storage-provider selection

### 11.1 Binding policy

The provider assessment must comply with the [owner's no-payment-method decision](../Owner_Decisions.md). A free-tier limit must fail closed rather than silently create a charge.

### 11.2 Candidate comparison

| Candidate | Payment-method evidence | Free allowance / limit behavior | Assessment |
|---|---|---|---|
| **Neon Object Storage** | Neon states its Free plan requires no credit card. | 5 GB Object Storage per project; 5 GB monthly public network transfer shared across Postgres, Object Storage, and Functions. Exceeding transfer suspends project compute and returns HTTP 402 until reset or upgrade. | Selected by owner. |
| **Cloudinary Free** | Explicitly no credit card required. | 25 credits/month shared across storage, transformations, and bandwidth. Soft quota: warnings, upgrade prompts, and possible account disablement after repeated over-limit use. | Technically capable, but the shared credit pool and account-disable behavior are less predictable; not preferred for private user media without additional access-control review. |
| **ImageKit Forever Free** | Reviewed official sources did not explicitly establish that no payment method is ever required. | 3 GB DAM storage and 20 GB monthly bandwidth; free features stop when limits are reached. | Not approved without explicit no-payment-method confirmation. |
| **Neon Postgres BYTEA** | Uses existing Neon Free account. | Existing Free database has a 1 GB Postgres storage limit and 5 GB project network transfer. | Fallback only; couples binary media to relational database storage. |

### 11.3 Neon compatibility and technical requirements

- Neon Object Storage is native object storage in the existing database provider, supports the Singapore region, provides an S3-style API, and includes 5 GB of Object Storage per project on the Free plan.
- Keep the bucket private. Neon bucket access is configured as private or public-read at bucket level; S3 ACL/policy writes are not supported.
- Use path-style addressing (`forcePathStyle: true`) and the actual Neon project region for SigV4. Do not reuse R2's endpoint or automatic signing region.
- Use AWS SDK v3 request signing/presigning or a tested Neon-compatible SigV4 implementation.
- Neon has no edge CDN and serves requests from the project's region. Singapore is supported.
- Neon may return 503 SlowDown under heavy request rates; implement bounded retry/backoff.
- Monitor object-storage logs and project usage.
- The 5 GB monthly public network transfer allowance is shared with Postgres and Functions. Media downloads can therefore affect API/database availability if the project exhausts free transfer. Neon states that Free-plan overages are not billed; instead, project compute is suspended and returns HTTP 402 until the next billing period or an upgrade.
- The current R2 Class A/Class B counters are not equivalent to Neon egress accounting and must not be reused as bandwidth measurements.
- Never upgrade the Neon project to a paid plan to recover from a quota restriction. If the Free limit is reached, pause media writes/reads safely and wait for the allowance reset or reduce usage.
- Do not promise uninterrupted availability at the Free-tier boundary.

### 11.4 Provider references

- [Neon Object Storage overview](https://neon.com/docs/storage/overview)
- [Neon S3 compatibility](https://neon.com/docs/storage/s3-compatibility)
- [Neon plans and pricing](https://neon.com/docs/introduction/plans)
- [Neon Free plan information](https://neon.com/faster)

