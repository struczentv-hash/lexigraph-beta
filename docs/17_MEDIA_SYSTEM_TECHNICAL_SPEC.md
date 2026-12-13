# 17 — Media System Technical Specification

**Status:** Product visibility rules DECIDED; storage architecture direction documented; provider/provisioning and implementation details OPEN  
**Date:** 13 December 2026  
**Scope:** Default avatar/background library, user-uploaded avatars, and user-uploaded backgrounds. This is a design record only; it does not create application code, database schema, migrations, buckets, or production resources.

## 1. Goals

Build one media system that supports:
1. A curated library of default avatars and default backgrounds available to every Lexigraph account.
2. User-uploaded avatars visible to authenticated Lexigraph members.
3. User-uploaded backgrounds visible only to their owner.
4. Personal background preferences at application, workspace, and panel/card scope, preserving the approved Scope C inheritance model.

Keep media binaries in object storage and metadata/preferences in Neon. Do not store Base64 image blobs in PostgreSQL.

## 2. Product decisions

| Asset source/type | Who may read it? | Who may change/delete it? | Storage visibility |
|---|---|---|---|
| System default avatar | Public read | Controlled system-maintenance process only | Public |
| System default background | Public read | Controlled system-maintenance process only | Public |
| User-uploaded avatar | Any active authenticated Lexigraph account (ADMIN or USER) | Owner only | Private object; authenticated-shared API read |
| User-uploaded background | Owner only | Owner only | Private object; owner-private API read |

Important distinctions:
- **Public default library** means its approved system assets may be fetched without a Lexigraph session. It must contain only assets intended for public distribution.
- **Shared avatar** does not mean a public URL. A signed-in Lexigraph member may view another member's avatar through an authenticated application request. An anonymous visitor cannot.
- **Private background** means other users, including ADMIN, do not receive an implicit right to view the owner's uploaded background. ADMIN does not bypass this media-specific privacy rule.
- Users may select a system default avatar or upload a custom avatar. A user may replace or remove their custom avatar and return to a default.
- Users may select a system default background or upload a custom background at application, workspace, or panel/card scope.
- Existing inheritance remains: panel/card → workspace → application → default theme. Reset removes the override and inherits from the next broader scope.
- USER and ADMIN have the same personal media capabilities. No system-wide background override or shared default-library editing permission is granted to ADMIN by these decisions.

## 3. Storage architecture

### 3.1 Logical storage zones

Use two distinct storage zones (preferably separate buckets):

**A. Public System Media**
- Contains only curated default avatars, default backgrounds, and other explicitly approved non-sensitive system assets.
- Read access is public.
- Ordinary users cannot upload, overwrite, or delete system objects.
- Updates are performed through a controlled maintenance/release process.
- Public assets may be delivered directly through a Cloudflare-managed public asset domain/CDN after the provider and domain configuration are approved.

**B. Private User Media**
- Contains every user-uploaded avatar and background.
- The bucket/object layer remains private; do not enable public bucket access or a public custom domain for user objects.
- NestJS checks the current session and the asset's visibility policy before returning bytes.
- A user-uploaded avatar remains physically private even though authenticated members can view it.
- A user-uploaded background is readable only by its owner.

Cloudflare R2 is the preferred provider candidate because Cloudflare is already part of the deployment stack, but it is **not yet provisioned or finally approved**. Before provisioning, verify current free-tier limits, request classes, storage, egress, account billing settings, and any overage behavior. Do not assume the service is unconditionally free. No paid plan, upgrade, or charge is authorized.

### 3.2 Request flow

**System default asset**
1. Frontend loads the system-media catalog or manifest.
2. The selected asset is referenced by a stable asset ID.
3. The browser fetches the public asset from its approved public delivery origin.
4. The selected ID is stored in the user's profile or background preference; the binary is not copied into Neon.

**User-uploaded avatar**
1. Owner uploads through an authenticated NestJS endpoint.
2. Backend validates and stores the object in Private User Media.
3. Backend records metadata and ownership.
4. When another signed-in member needs to display the avatar, the frontend requests its content through the authenticated API.
5. API permits the read only when the requester has an active Lexigraph session and the asset policy is authenticated-shared.
6. Anonymous requests are denied. Only the owner may replace or delete the asset.

**User-uploaded background**
1. Owner uploads through an authenticated NestJS endpoint.
2. Backend validates and stores the object in Private User Media.
3. Backend records metadata and ownership.
4. Frontend requests the image with the owner's authenticated session.
5. API verifies that the requesting user is the asset owner before returning bytes.
6. Other users and ADMIN are denied.

### 3.3 Delivery approach

**Recommended first implementation:** Render/NestJS API proxy for user-uploaded media. The browser uses an authenticated fetch, receives image bytes as a Blob, and displays a Blob URL. The frontend revokes Blob URLs when they are replaced or no longer needed.

Benefits:
- One authorization boundary in the existing NestJS API.
- No R2 credentials or permanent object URLs in frontend code.
- Shared-avatar and owner-private-background policies can be tested in one place.
- No separate Worker authentication implementation.

Trade-offs:
- Render handles media transfer and may incur additional CPU, memory, bandwidth, latency, or cold-start impact.
- Uploads and downloads must stream with backpressure and bounded memory; do not buffer arbitrarily large files in memory.
- Add conditional requests/ETags and carefully scoped cache headers where appropriate.

Presigned URLs are a possible later optimization to reduce Render data transfer. They are not part of the initial design because anyone holding a valid URL may use it until expiry. Introducing them requires a separate review of expiry, leakage, logging, cache behavior, and access revocation. Never expose R2 S3 credentials to the browser.

## 4. Application data model — proposed, not approved schema

Inspect the existing Prisma schema and current account/profile conventions before finalizing names or relations. The following is a conceptual model only.

### MediaAsset

Candidate fields:
- `id`: opaque stable identifier.
- `ownerUserId`: nullable for system assets; set for user uploads.
- `storageZone`: `SYSTEM_PUBLIC` or `USER_PRIVATE`.
- `visibility`: `PUBLIC`, `AUTHENTICATED_SHARED`, or `OWNER_PRIVATE`.
- `objectKey`: opaque internal storage key; never trust a client-supplied key.
- `mimeType`, `sizeBytes`, `width`, `height`, `checksum`.
- `createdAt`, `updatedAt`.

The server determines `ownerUserId`, `storageZone`, and `visibility`; clients cannot choose a broader visibility policy.

### Account avatar reference

A nullable `User.avatarAssetId` (or an equivalent profile relation) may reference either:
- a system default avatar, or
- an avatar uploaded by that same user.

The backend must reject references to another user's uploaded avatar, even though that avatar is readable by other authenticated members. Shared read permission does not grant ownership or editing permission.

### BackgroundPreference

Candidate fields:
- `userId`
- `scope`: `APPLICATION`, `WORKSPACE`, or `PANEL`
- `scopeKey`: null for application; validated workspace/panel identifier otherwise.
- `assetId`: reference to a system default or an image owned by that user.
- display settings: position, sizing (`COVER`/`CONTAIN`), opacity, blur, and overlay.

A user may not reference another user's private background. The backend validates scope keys and ownership on every write.

No Prisma model, field, relation, enum, or migration is approved by this conceptual schema.

## 5. API contract — illustrative

Final route names and DTOs must follow the existing NestJS module conventions after source inspection.

| Operation | Candidate route | Authorization |
|---|---|---|
| List system defaults | `GET /api/media/system` | Public read |
| Upload own avatar | `POST /api/media/me/avatar` | Authenticated |
| Set own avatar to system asset | `PATCH /api/users/me/avatar` | Authenticated; system asset or own upload only |
| Read media bytes | `GET /api/media/:assetId/content` | Policy-based |
| Delete/replace own avatar | `DELETE /api/media/me/avatar` / upload replacement | Owner |
| Upload background | `POST /api/media/me/backgrounds` | Authenticated |
| Update background preference | `PUT /api/users/me/background-preferences` | Authenticated owner |
| Remove/inherit background | `DELETE /api/users/me/background-preferences/:scopeKey` | Authenticated owner |

For `GET /api/media/:assetId/content`, the backend must:
1. Resolve the asset by opaque ID.
2. Determine the policy from trusted database metadata, not request parameters.
3. Permit `PUBLIC` assets without a session only when they belong to the system library.
4. Permit `AUTHENTICATED_SHARED` assets only to an active authenticated Lexigraph account.
5. Permit `OWNER_PRIVATE` assets only when the authenticated account ID equals `ownerUserId`.
6. Return a non-enumerating denial response where appropriate; never reveal object keys or another user's private metadata.

The API must never accept a caller-provided `userId` as proof of ownership. Derive identity from the validated session/JWT.

## 6. Upload validation and resource safety

The owner does not want an arbitrary small user-facing image-size limit such as 2 MB or 5 MB. Do not impose such a product-facing cap without a separate decision.

However, an unbounded HTTP request is not safe or technically supportable. Before implementation, determine a configurable technical maximum from the actual Render request/streaming behavior, R2 limits, image decoder limits, and the project's zero-cost requirements. This exact ceiling remains OPEN.

Required safeguards:
- Accept only JPEG, PNG, and WebP after validating actual file content; reject SVG, HTML, executable, malformed, and ambiguous content.
- Do not trust filename extensions or client-supplied MIME types.
- Stream upload/download with backpressure and bounded memory; avoid loading arbitrary files wholly into process memory.
- Validate dimensions and decoded pixel count against safe processing limits before transformations or preview generation.
- Generate random opaque object keys; never use a user-supplied filename as a storage path.
- Apply authenticated per-account abuse controls and storage accounting. Any quotas/limits must be designed without silently introducing paid usage.
- Keep R2 credentials exclusively in Render secrets; never expose them in Vite variables, browser code, or Git.
- Do not transform images using an unreviewed paid image-processing service.

## 7. Replacement, deletion, and lifecycle

- Upload a replacement object first.
- Verify the new object is stored and metadata is persisted.
- Atomically switch the user's avatar/background preference to the new asset.
- Delete the old object only after confirming it is no longer referenced.
- If metadata persistence fails, retain the previous working selection and queue the new unreferenced object for cleanup.
- Deleting an uploaded avatar/background removes its metadata and private object after reference checks.
- Removing an avatar returns the account to a selected/default avatar.
- Removing a background preference restores inheritance; it must not delete a system default asset.
- Account deletion must remove that user's private media and preferences without affecting system assets or other users.
- Provide an orphan-object reconciliation/cleanup process. Do not delete objects solely because a single request timed out.

## 8. Caching and frontend behavior

- System public assets may use long-lived immutable caching when their object keys are versioned.
- Authenticated-shared avatars must still be requested through an authenticated path. Cache policy must not turn the response into an anonymous public resource; use validators/ETags and a deliberate private cache policy.
- Owner-private backgrounds must not enter a shared/public CDN cache. Use authenticated delivery and a restrictive cache policy.
- Frontend should reuse loaded images during the active session where safe, revoke replaced Blob URLs, and fall back to the default theme/avatar if loading fails.
- A missing image must not prevent login, profile loading, or workspace rendering.

## 9. Security and acceptance tests

Before release, test at minimum:
- Anonymous visitor can read system defaults but cannot read user-uploaded avatars or backgrounds.
- USER A and USER B can view each other's uploaded avatars while authenticated.
- USER A cannot read, replace, delete, or select USER B's private background.
- ADMIN and USER have the same authenticated-shared avatar read behavior.
- ADMIN cannot bypass another user's owner-private background boundary.
- A user cannot modify or delete a system default asset.
- A user cannot claim another user's asset by guessing/changing an ID or object key.
- Invalid content, MIME spoofing, oversized bodies, malformed images, and decoder resource exhaustion are rejected safely.
- Failed replacement leaves the previous avatar/background selection intact.
- Account deletion cleans only the account's private media.
- Expired/revoked sessions cannot read shared avatars or private backgrounds.

## 10. Decisions and open gates

### DECIDED
- System default avatars/backgrounds form a public-read library.
- User-uploaded avatars are shared within Lexigraph among active authenticated accounts.
- User-uploaded backgrounds remain owner-private.
- USER and ADMIN have the same personal upload capabilities.
- Private user uploads are not made public at the object-storage layer.
- Store binaries in object storage and metadata/references in Neon; no Base64 blobs.
- No arbitrary small user-facing upload-size cap is desired.

### PROPOSED
- Separate public system-media and private user-media buckets/zones.
- Cloudflare R2 as the preferred provider candidate.
- Render/NestJS API proxy for initial authenticated upload and delivery.
- Blob URL preview in the frontend.

### OPEN — must be resolved before implementation
- Final object-storage provider and explicit provisioning/billing approval.
- Exact technical request-size ceiling, streaming strategy, decoded-pixel/dimension limits, and abuse controls.
- Final Prisma model/relations and migration need after inspecting the current schema.
- Default library curation and update workflow.
- Final API route/DTO names, cache policy, and cleanup scheduling.
- Provider-specific cost/limit verification under the $0/month target.

No code, schema, migration, storage bucket, service, or production deployment is authorized or created by this specification.
