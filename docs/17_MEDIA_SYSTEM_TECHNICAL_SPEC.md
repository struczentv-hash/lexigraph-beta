# 17 — Media System Technical Specification

**Status:** Product decisions RECORDED; storage architecture DECIDED; provider pricing/provisioning and implementation details OPEN  
**Date:** 15 December 2026  
**Scope:** System default avatar/background library, user-uploaded avatars, and user-uploaded backgrounds. This is a design record only. It does not create application code, database schema, migrations, buckets, or production resources.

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
- System assets intended for public use are delivered selectively through an allowlisted public delivery path/CDN or equivalent controlled public gateway. The public path must never expose user-media prefixes.
- All user uploads remain private at the object-storage layer, including shared avatars. User access is granted only after backend authorization.
- Use opaque, non-guessable object keys and metadata to distinguish system assets, avatars, and backgrounds. Do not rely on client-supplied paths or filenames.
- Cloudflare R2 remains the selected architecture candidate, but no bucket is provisioned yet. Verify current free-tier storage, Class A/Class B request allowances, egress, billing settings, overage behavior, and account-level limits before provisioning. No paid plan, automatic upgrade, or paid overage is authorized.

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
- Warn before approaching the verified free-tier limits.
- Automatically block new uploads and other operations that increase stored data when the safe storage budget is reached.
- Continue viewing, deleting, and replacing media only when the operation does not increase stored storage usage and the applicable read/request budget permits it.
- Viewing and downloading can still consume request/egress allowances. A storage-only lock cannot guarantee zero charges. Before release, define a conservative read/request/egress budget guard; if that budget is reached, restrict further costly reads rather than incur paid overage. This is a technical safety gate, not permission to silently change the chosen product behavior.
- Never auto-upgrade or enable paid usage. Do not assume R2 is unconditionally free.

## 5. Application data model — conceptual only

The following is a conceptual design, not an approved Prisma schema:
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
- U3 image metadata/EXIF handling remains OPEN; decide whether metadata should be stripped or retained before implementation.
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
- A pending request pauses deletion until ADMIN approves or rejects it. The maximum pending duration/SLA and escalation behavior are still OPEN; indefinite retention must not happen accidentally.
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

### OPEN — resolve before implementation
- Verify current R2 free-tier limits, request classes, egress, billing settings, and overage behavior; obtain explicit provisioning approval. R2 has not been provisioned.
- Define a conservative read/request/egress budget guard because viewing can incur cost even when storage is not increasing.
- Define the maximum pending restore-request duration/SLA and escalation if ADMIN does not decide.
- Define safe replacement temporary-reservation/headroom mechanics and concurrency-safe quota accounting.
- Decide EXIF/metadata stripping or retention (U3).
- Decide whether automatic compression/resizing is required; crop remains optional if complex.
- Inspect current Prisma schema before approving final MediaAsset and BackgroundPreference relations/migrations.
- Finalize API route/DTO details, signing expiry, allowed content constraints, and object verification implementation.
- No application code, schema, migration, bucket, production service, or deployment is authorized by this specification.
