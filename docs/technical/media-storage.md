# Media Storage Architecture

## 1. Provider and boundary

Neon Object Storage is the active S3-compatible object-storage provider. The bucket is private. Cloudflare R2-specific implementation notes are historical and do not describe the current provider.

The API depends on the provider-neutral MediaObjectStorage contract through the MEDIA_OBJECT_STORAGE token. NeonObjectStorageService implements that contract. The media domain service does not own provider signing details.

The adapter uses the configured Neon HTTPS endpoint, the actual project region, path-style addressing, and SigV4 signing. Current configuration is read only from server-side environment variables:
- NEON_STORAGE_ENDPOINT
- NEON_STORAGE_REGION
- NEON_STORAGE_ACCESS_KEY_ID
- NEON_STORAGE_SECRET_ACCESS_KEY
- NEON_STORAGE_BUCKET
- Optional NEON_STORAGE_PRESIGN_EXPIRES_SECONDS (default 300; allowed range 60–900 seconds)

Missing all required storage values disables storage. Partial configuration fails closed. Credentials are never sent to the browser or committed to the repository.

## 2. Object operations and key ownership

The adapter supports signed PUT, GET, DELETE, and ListObjectsV2 requests. Listing is restricted to the managed users/ and system/ prefixes and bounded to at most 1,000 objects per page.

Object keys are opaque, server-generated identifiers under the managed namespaces:
- users/ for account-owned media.
- system/ for published system media.

A storage key is not proof of authorization. The API verifies the MediaAsset owner, category, status, visibility, and Admin role where applicable before issuing or using an operation.

## 3. Upload and verification lifecycle

1. The API validates the authenticated actor, role, category, MIME type, byte size, account quota, background count, and global storage/transfer safeguards.
2. It creates a pending MediaAsset and a time-limited upload reservation.
3. The browser uploads directly to the private bucket using a signed PUT URL. The signature binds the expected content type and content length.
4. The API retrieves the staging object with a bounded read, checks the actual byte size, decodes and validates the image, and strips nonessential embedded metadata.
5. The API writes verified bytes to a new server-generated immutable object key and activates the MediaAsset only after verification.
6. Unreferenced staging objects are eligible for cleanup only after the upload URL safety window.

Accepted image formats are JPEG, PNG, and WebP. SVG, HTML, executable, malformed, polyglot, and ambiguous content is rejected. Images are limited to 4 MB, 25 million pixels, and a maximum dimension of 12,000 pixels. The initial release does not automatically resize or recompress accepted images.

## 4. Media access and transfer accounting

Private user media is authorized by the API. The browser does not receive an unrestricted object-store credential. A short-lived read grant is created only after ownership/visibility checks and a durable transfer reservation.

The API's media read path fetches the object through the Neon adapter, bounds the response to verified metadata, and reconciles reserved bytes against actual transferred bytes. Unused reservations are refunded on expiry or failed fetch. Published system media can use the public, versioned delivery path and bounded caching policy; private user media is never placed in a shared public cache.

MediaUsageMeter stores monthly operation counters and monthly transfer bytes. MediaReadGrant records the reserved and actual byte amounts, expiry, and consumption state. Accounting is durable across API restarts and multiple instances.

The application media transfer ceiling is 1,610,612,736 bytes (1.5 GiB) per UTC month. It is deliberately below Neon's published 5 GB monthly public network transfer allowance, which is shared across PostgreSQL, Object Storage, and Functions. The application-level ceiling reserves headroom for non-media traffic. If usage is uncertain or a reservation cannot be enforced, media delivery fails closed rather than risking the shared provider allowance.

## 5. Limits and lifecycle

Current application policy:
- Maximum image size: 4 MiB.
- Per-account personal media quota: 150 MiB.
- Maximum uploaded backgrounds per account: 5.
- Metadata-based global storage guard: 4,000,000,000 bytes.
- Upload reservation lifetime: 15 minutes.
- Signed read grant lifetime: 60 seconds at the API boundary.
- Ordinary media deletion grace: 72 hours.
- Stale deletion job reclaim: 10 minutes.
- Orphan staging-object age guard: 20 minutes.
- Orphan sweep: no more than once per 24 hours, at most five listing pages per run.
- Account deletion retention: 7 days; a timely pending restoration request may pause purge for up to 7 additional days under the account-recovery policy.

A replacement does not delete the previous asset until the replacement is verified and activated. Concurrent uploads reserve quota so multiple in-flight operations cannot overspend the account limit.

## 6. Background preferences

BackgroundPreference supports APPLICATION, WORKSPACE, and PANEL scopes. Inheritance order is panel/card → Workspace → application → default theme. A Workspace-specific Graph Canvas override uses a Workspace-scoped key and takes precedence over the shared Graph Canvas preference. Removing an override falls back to the shared preference.

Background settings are presentation metadata. They do not change canonical vocabulary or semantic relationships.

## 7. System media and Admin publication

An authenticated ADMIN may promote an eligible uploaded image into the system library. The image becomes available to other accounts only after verification and publication. The Admin Diagnostic preview icon uses the same system-media publishing flow; only an active, published, public system image may be attached.

## 8. Cost and release safeguards

- Keep the Neon bucket private.
- Keep credentials server-side and scoped as narrowly as supported.
- Do not configure R2 as a fallback.
- Do not add a payment method, paid upgrade, automatic billing, pay-as-you-go dependency, or paid overage.
- Do not raise the media transfer ceiling without reviewing Neon's shared project transfer allowance and reserving PostgreSQL/Functions headroom.
- Production credential changes, migrations, object movement, and deployment are separate approval-gated operations.

## 9. Related documents

- [Architecture](architecture.md)
- [Database Schema](database_schema.md)
- [Media System feature specification](../features/07_media_system.md)
- [Availability & Admin](availability-admin.md)
