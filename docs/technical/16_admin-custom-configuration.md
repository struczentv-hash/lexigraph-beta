# Admin Custom Configuration — Extensible Sections and Preview Button/PIN

**Status:** Implemented in PR #168; exact-head push workflow #2828 and PR workflow #2829 passed. PR remains open and unmerged.
**Date:** 29 December 2026
**Documented by:** The Grand Prophet

## 1. Purpose

Provide an extensible ADMIN-only Custom Configuration landing page. The landing page contains multiple section bars/cards; selecting a section opens a distinct child page dedicated to that section.

## 2. Navigation and page hierarchy

- Keep **Admin → Custom Configuration** as the primary Admin navigation destination.
- The Custom Configuration landing page is an index of section bars/cards only. It must not render each section's full settings form inline.
- The first section is **Preview Button and PIN**.
- Selecting **Preview Button and PIN** opens a separate dedicated page with its own heading, settings and explicit Back to Custom Configuration control.
- Future configuration sections can be added as additional bars on the landing page and their own child pages without changing this hierarchy.
- The feature remains ADMIN-only in frontend navigation and backend authorization.

## 3. Preview Button and PIN child page

The child page contains independent controls:
1. **Custom image** — upload/change the shared image used by the hidden preview-entry button and above the PIN screen title.
2. **Custom PIN** — create/change/reset the four-digit diagnostic PIN.

Image configuration must work before a PIN has been created. PIN configuration must not require an image. The shared icon configuration record therefore must be creatable without a PIN hash; represent an unconfigured PIN as nullable rather than fabricating a placeholder hash.

## 4. Custom image upload

Continue using the existing Neon Object Storage and authenticated system-media publishing flow:
1. Create an ADMIN-authorized system-media upload intent.
2. Upload the image using the returned signed request.
3. Complete and verify the upload.
4. Publish the verified system asset.
5. Attach the published asset to the Admin Diagnostic configuration.
6. Refresh the displayed current image and public preview-entry image.

Keep the current accepted formats (JPEG, PNG, WebP), 4 MB limit, image validation, server-generated object keys, and public media read path. No new provider, paid service, quota, or billing dependency.

Each stage must surface a useful, safe error message identifying which stage failed. Do not expose signed URLs, credentials, raw provider responses or secret values. Failed later stages must not falsely report success; clean up or leave safely recoverable staged assets according to existing media lifecycle rules.

## 5. Custom PIN and server configuration

- Preserve the existing four-ASCII-digit validation, Argon2id hash, server-held pepper, lockout/escalation, reset-history clearing and audit behavior.
- ADMIN_DIAGNOSTIC_PIN_PEPPER is a required server environment secret of at least 32 characters. Add its name and requirements to the API environment example and operational documentation; never commit a value or request it in chat.
- The authenticated Admin settings response may expose a boolean pinAvailable readiness flag, never the pepper or its length/value. The UI must clearly explain when the server secret is not configured and must not imply that a PIN was saved.
- Without a valid server pepper, PIN creation/change must fail closed. Do not replace the approved pepper with a hard-coded value, browser value, database plaintext, JWT secret reuse, or generated default.
- Production Render secret configuration remains a separate owner-controlled operational action. No deployment or secret mutation is authorized by this specification.

## 6. Data model

- Allow AdminDiagnosticConfig.pinHash to be nullable so the shared image can be configured first.
- setIcon must atomically create or update the singleton configuration record using the authenticated ADMIN identity, without requiring an existing PIN.
- PIN verification returns false when no PIN hash exists.
- Existing configuration rows and hashes remain unchanged by the additive migration; the migration only drops the NOT NULL constraint on pinHash.

## 7. Acceptance

- Landing page displays section bars, not the full Preview Button and PIN form.
- Clicking the bar opens a distinct child page; Back returns to the landing page.
- A future placeholder section can be represented without changing the route structure.
- A first-time Admin can upload/publish/set the shared image before creating a PIN.
- A first-time Admin can create a PIN when the server pepper is configured, without uploading an image.
- Missing/invalid server pepper is reported clearly; no false success.
- Test all upload stages, backend authorization, image refresh and public entry display.
- Test PIN create/change/reset, nullable/no-PIN verification, lockout behavior and existing security invariants.
- No production migration, Render secret change, production data operation or deployment without separate explicit owner approval.