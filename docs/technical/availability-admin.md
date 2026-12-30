# Backend Availability and Admin Diagnostics

## 1. API liveness and readiness

The API exposes two distinct endpoints:
- GET /api/health is liveness-only and reports whether the NestJS process is running. It does not depend on PostgreSQL.
- GET /api/health/ready is readiness. It checks database reachability and the API initialization lifecycle.

A valid READY response is HTTP 200 and identifies service lexigraph-api with status READY and database dependency READY. Other readiness states return HTTP 503:
- INITIALIZING: startup/readiness work is still underway.
- TEMPORARILY_UNAVAILABLE: the database or network is unavailable but may recover.
- FATAL_ERROR: the backend has explicitly classified initialization configuration as fatally invalid and returns the stable code INITIALIZATION_FAILED.

The endpoint uses no-store caching. Unknown, malformed, contradictory, or unrecognized responses are not READY and are not fatal. The frontend must fail closed to WAITING.

## 2. Initial Cold Start

When Lexigraph opens, the frontend immediately requests readiness and shows a full-page initialization screen until a valid READY response arrives.

- Visual progress advances from 0 to 99.9% over 12 seconds. This is elapsed-time animation, not measured backend progress.
- The initial readiness poll interval is 12 seconds.
- After 12 seconds without READY, progress remains at 99.9%, the message becomes “Đang cấu hình lại hệ thống...”, and readiness polling continues every 6 seconds indefinitely.
- Readiness requests are single-flight. If a request remains in flight, the next scheduled poll is skipped.
- A valid READY response immediately enters the application.
- Timeouts, network loss, malformed responses, and temporary database unavailability remain WAITING.

## 3. Fatal initialization ERROR

ERROR is entered only for the explicit structured FATAL_ERROR response with the recognized INITIALIZATION_FAILED code. A generic HTTP 500, timeout, or network error is not enough.

The error screen:
- Displays the special visual progress value -3.67%.
- Shows the exact message “Hệ thống lỗi, vui lòng liên hệ admin.”
- Provides Refresh Page, which reloads the browser and restarts Cold Start.
- Does not expose secrets, connection strings, stack traces, raw provider responses, or credentials.

A confirmed fatal state remains until the user explicitly refreshes.

## 4. Runtime Recovery

Runtime Recovery applies only after the application has entered READY and the API later becomes unavailable.

- Preserve the current route, visible UI, and already displayed data.
- Show a non-blocking connection-loss message; do not replace the application with the full-page Cold Start screen.
- Retry readiness at 3 seconds, then 6 seconds, then 12 seconds, and every 12 seconds while unavailable.
- Restore connected state only after a valid READY response.
- Do not automatically replay writes or mutations whose outcome is uncertain.
- Authentication expiry, authorization, validation, not-found, and ordinary business errors retain their normal handling and do not automatically become global outages.

## 5. Availability animation

The availability gear rotates in INITIALIZING, WAITING, ERROR, RUNTIME RECOVERY, and the non-READY Admin Review Mode states. READY is the only stopped state.

The gear rotates faster in ERROR (0.65 seconds per revolution). The gear rotation intentionally overrides prefers-reduced-motion. Decorative ERROR smoke remains suppressed for users who request reduced motion.

## 6. Admin Diagnostic PIN and Review Mode

The Admin Diagnostic PIN is a four-digit secret used only to open an isolated client-side UI simulation. PIN verification is not account authentication and grants no role, session, token, API permission, or access to user data.

The hidden preview entry is available at the bottom-left of the initial availability screen and on the Sign in experience. It opens a PIN screen; a correct PIN opens the simulation sequence START → WAIT → ERROR → RECONNECT → READY. Review Mode supports manual step-through, optional timed playback, pause, restart, and exit. The preview is local simulation state and must not change real backend health, user data, or persisted application state.

PIN screen content:
- Title: “Alyosha Exclusive!!!”
- Description/placeholder: “Ignore this ~ !”
- The same Admin-uploaded image is used on the hidden entry control and above the PIN-screen title.
- The Accept button is not customized by that image.
- The browser input is unrestricted; the backend accepts only exactly four ASCII digits.
- An incorrect PIN returns the user to the main availability screen. The attempt still counts toward server-side lockout.

## 7. PIN storage, verification, and lockout

- Store only a backend Argon2id verifier combined with a server-held pepper.
- The pepper is the server environment secret ADMIN_DIAGNOSTIC_PIN_PEPPER and must contain at least 32 characters. Never commit or expose its value.
- Five failed attempts within a rolling 15-minute window trigger a 15-minute lockout.
- Repeated lockout cycles escalate to a one-hour lockout.
- Verification responses reveal only success/failure. They never disclose whether a PIN is configured, remaining attempts, verifier, pepper, session, token, role, or reusable grant.
- Admin may create, change, or reset the PIN from the authenticated Admin settings without entering the current PIN or re-authenticating the password.
- PIN setup/change fails closed when the pepper is absent or invalid.
- Non-sensitive audit events record configuration changes, verification outcomes, lockout, and icon changes. No plaintext PIN, verifier, pepper, or request body is recorded.

## 8. Admin Custom Configuration

The Admin navigation contains Custom Configuration. Its landing page lists configuration sections as separate entries. Preview Button and PIN opens its own child page with a Back control.

The child page manages two independent settings:
1. A shared preview-entry image.
2. The four-digit diagnostic PIN.

Image setup can happen before PIN creation; PIN setup does not require an image. The image uses the existing authenticated ADMIN system-media publishing flow through Neon Object Storage. Only a published, active, public system image can be attached to the configuration.

Admin settings may expose pinConfigured and pinAvailable booleans and the public icon's asset ID/version. They must never expose the pepper or its value.

## 9. Persistence model

AdminDiagnosticConfig is a singleton configuration record associated with the sole ADMIN. It contains a nullable PIN hash, rolling failed-attempt history, lockout state, optional published icon asset reference, and timestamps.

AdminDiagnosticAudit stores non-sensitive event type, outcome, Admin identity, and timestamp.

## 10. Related documents

- [Architecture](architecture.md)
- [Database Schema](database_schema.md)
- [Media Storage](media-storage.md)
