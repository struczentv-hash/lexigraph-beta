# Backend Availability, Cold Start and Admin Diagnostics

**Status:** Owner-approved behavior specification. Phases A–G are implemented and merged (PR #165). Phase H automated integration/security acceptance and Chromium desktop/mobile viewport acceptance are implemented in PR #166; exact-head push workflow #2743 and PR workflow #2744 passed. Physical-device and additional-browser acceptance remain pending. Production rollout remains separately gated.
**Version:** Lexigraph 2.0.2
**Documented by:** The Grand Prophet

## 1. Purpose and boundaries

This document defines the frontend experience when the Render API is starting, temporarily unavailable, or has confirmed a fatal initialization failure. It also specifies a protected Admin-only diagnostic preview.

This is a product/runtime contract, not evidence that the behavior is implemented. Existing health endpoints and database readiness behavior remain as described in [Technical Architecture — Runtime health](01_architecture.md#11-runtime-health-and-deployment-readiness). Any API contract changes, frontend implementation, tests, migrations, Render configuration changes, and production rollout require their own implementation review and approval.

No production migration, environment-variable change, Render operation, data operation, Gemini activation, paid service, or deployment is authorized by this document.

## 2. State model

The availability UI distinguishes these states:

| State | Meaning | User experience |
|---|---|---|
| INITIALIZING | Initial API startup/readiness check is underway | Full-page initialization screen |
| WAITING | API has not become ready within the initial 12-second phase, or a transient network condition prevents confirmation | Full-page waiting screen |
| ERROR | Backend has explicitly confirmed a fatal initialization error | Full-page error screen with Refresh Page |
| RUNTIME RECOVERY | API becomes unreachable after the application was already entered | Preserve current application UI and displayed data; show a non-blocking connection message |
| READY | A valid readiness response confirms the API is ready | Enter or remain in the application; stop availability animation |

A timeout, network error, generic HTTP 5xx, or malformed response is not sufficient evidence of a fatal initialization error. The frontend must not infer ERROR from transport failure alone.

Only a valid, explicitly recognized readiness response may establish READY. A generic successful HTTP response from an unrelated endpoint is not proof of readiness.

## 3. Initial Cold Start

### 3.1 Entry and first request

When a visitor opens Lexigraph, the frontend immediately sends an initial request to the API readiness endpoint. While readiness is unconfirmed, show a full-page initialization experience rather than the application.

The initial phase starts at 0% and uses a visual progress indicator that advances to 99.9% over 12 seconds. This is an elapsed-time animation only; it must not be presented as measured backend progress.

The frontend polls readiness every 12 seconds during the initial phase. The initial request is sent immediately; subsequent requests follow the polling schedule.

### 3.2 WAITING phase

If readiness has not been confirmed after the first 12 seconds:

- Hold the visual progress indicator at 99.9%.
- Change the message to **“Đang cấu hình lại hệ thống...”**.
- Continue readiness polling every 6 seconds indefinitely until READY or an explicitly confirmed fatal ERROR occurs.

Transient timeouts and network loss remain WAITING. They do not automatically become ERROR.

### 3.3 Request lifecycle

- Never allow overlapping readiness requests. If a request is still pending at the next scheduled poll, skip that poll rather than starting a second request.
- Ignore stale responses that belong to an obsolete initialization lifecycle, such as a previous page lifecycle.
- A valid READY response at any point immediately ends initialization and enters the application.
- The frontend must classify responses according to the explicit readiness contract; it must not treat every HTTP 200 as READY.

## 4. Fatal initialization ERROR

ERROR is entered only when the backend explicitly confirms a serious/fatal initialization error using a recognized structured readiness result.

The visual progress indicator changes to the special display value **-3.67%**. This is a deliberate error-state visual, not a real progress measurement.

Display this exact Vietnamese message:

**“Hệ thống lỗi, vui lòng liên hệ admin.”**

Provide a **Refresh Page** button. Activating it reloads the page and restarts the initialization flow from the beginning. Refresh does not repair the backend or guarantee recovery.

Do not expose credentials, environment variables, connection strings, stack traces, raw provider responses, or other sensitive diagnostics in the public error UI.

The expected behavior after ERROR is to remain in the error presentation until the user explicitly refreshes. The frontend must not silently clear a confirmed fatal state because of an unrelated or unsolicited READY response.

## 5. Readiness API contract — implementation requirement

The existing documented readiness endpoint is `GET /api/health/ready`. Today it checks database reachability with a lightweight query and returns HTTP 200 when ready or HTTP 503 when unavailable. The existing liveness endpoint is `GET /api/health`; it is not a substitute for readiness.

The product state model above requires a structured and unambiguous readiness result capable of distinguishing at least:

- `READY`: readiness checks passed.
- `INITIALIZING`: startup work is still in progress.
- `FATAL_ERROR`: backend has explicitly classified initialization as fatally failed.

A temporary unavailable condition (including database/network unavailability) must remain distinguishable from FATAL_ERROR and must be treated as WAITING by the frontend. HTTP status alone is not a sufficient classification contract.

The exact response schema, HTTP status mapping, error codes, and compatibility strategy must be defined and tested in the implementation PR before frontend integration. Do not claim that this structured contract already exists in the current API.

## 6. Runtime Recovery after READY

Runtime Recovery is separate from Cold Start. It applies only after the application has already entered READY and the API subsequently becomes unexpectedly unreachable.

When Runtime Recovery begins:

- Keep the current application view and already displayed data in place.
- Show a non-blocking connection-loss message; do not replace the application with the full-page Cold Start screen.
- Automatically retry connectivity/readiness using this schedule: 3 seconds, then 6 seconds, then 12 seconds; continue every 12 seconds while unavailable.
- When a valid READY response is received, restore the connected state and dismiss the recovery message.
- Do not blindly replay writes or mutations whose outcome is uncertain. A request may have reached the backend even if its response was lost; retry behavior must preserve idempotency and avoid duplicate changes.

Not every failed API request should trigger global Runtime Recovery. Authentication expiry, authorization denial, validation errors, business-rule failures, not-found responses, and ordinary request-specific errors must retain their normal handling. The implementation must define a narrow classifier for genuine transport/API availability failures and test it. A single business/API error must not be misrepresented as a system-wide outage.

## 7. Availability animation

A gear icon is visible and continuously rotating in INITIALIZING, WAITING, ERROR, and RUNTIME RECOVERY. The animation stops in READY.

In ERROR, the gear rotates faster and has a decorative smoke effect. Smoke must not obscure the error message, interfere with controls, or create unnecessary rendering cost. The animation must not restart on each polling cycle.

The availability gear rotation explicitly overrides the operating system's reduced-motion preference and remains active in every non-READY state. READY is the only state in which the gear is static. Other decorative effects, including ERROR smoke, may honor reduced-motion preferences; this exception is intentionally limited to the availability gear.

## 8. Hidden Admin Diagnostic entry and Review Mode

### 8.1 Entry point

The initial availability screen and the normal Sign in screen each include the same discreet preview-entry control in the bottom-left corner. Selecting it opens a PIN-entry view. The entry is not shown on first-time ADMIN bootstrap/setup screens.

The PIN is exactly four digits. The Admin creates, changes or resets the PIN from **Admin → Custom Configuration → Preview Button and PIN**. The PIN is used to access UI Review Mode; it is not a replacement for account authentication.

The entry remains available on both the initial availability screen and the normal Sign in screen, including after the backend is READY. The same Admin-uploaded custom image is displayed on both entry controls and above the PIN-screen title.

### 8.2 Authorization and PIN security

PIN verification is intentionally PIN-only for opening the isolated client-side simulation; it is not account authentication and grants no Admin role, session, token, API authorization or access to user data. PIN setup/change/reset and custom icon management require an authenticated ADMIN session. Store only an Argon2id verifier combined with a server-held pepper. Enforce five failed attempts in a rolling 15-minute window, then a 15-minute lockout; repeated lockout cycles escalate to one hour. Admin may change/reset the PIN without the current PIN or password re-authentication. Never store or expose plaintext PIN, verifier or pepper in frontend source, logs or public API responses.

If no PIN has been configured, public verification returns only a generic unsuccessful result. The public entry does not reveal whether setup is complete or expose setup instructions.

### 8.3 Review Mode simulation

Admin Review Mode can preview the complete visual transition sequence:

`START → WAIT → ERROR → RECONNECT → READY`

The preview is a frontend simulation only. It must not modify actual backend health, trigger real backend failure/recovery, mutate user data, or alter persisted application state.

The preview must make it clear that the Admin is viewing a simulation rather than the live system state. The approved controls are manual step-through plus optional timed playback, pause, restart and exit. All transitions are local simulation state only.

## 9. Acceptance criteria

The implementation is acceptable only when automated tests and browser-level checks establish that:

1. The first readiness request is immediate and polling never overlaps.
2. The initial visual progress reaches and holds at 99.9% after 12 seconds when readiness is unconfirmed.
3. WAITING displays the exact approved Vietnamese message and polls every 6 seconds indefinitely.
4. A valid READY response immediately enters the application from INITIALIZING or WAITING.
5. Generic 5xx, timeout, malformed responses, and network loss do not become fatal ERROR.
6. Only an explicit structured fatal result enters ERROR and displays the exact message and special progress state.
7. Refresh Page reloads and restarts initialization.
8. Runtime Recovery preserves the current UI/data and follows the 3s → 6s → 12s → 12s retry schedule.
9. Request-specific authentication, authorization, validation, and business errors do not trigger global Runtime Recovery.
10. Uncertain writes are not blindly replayed.
11. Gear animation behaves consistently across states, remains active under `prefers-reduced-motion` in every non-READY state, and stops at READY; decorative smoke may honor reduced-motion.
12. PIN verification opens only the isolated frontend simulation; it issues no token, session, role claim or API authorization. The simulation cannot affect real backend state or user data.

## 10. Delivery boundary

Phases A–H are implemented and merged. PR #166 completed automated integration/security acceptance and Chromium desktop/mobile-viewport acceptance. Physical-device and additional-browser acceptance remain pending. Hotfix #167 relocates PIN/image configuration into Admin → Custom Configuration → Preview Button and PIN, adds the entry to Sign in, and replaces the Unicode gear with a dedicated rotating SVG cog. Production pepper configuration, production migration/data operations, Render changes and deployment remain separately approval-gated. Production pepper configuration, production migration/data operations, Render changes and deployment remain separately approval-gated.

Keep the existing health/readiness architecture as the baseline and extend it without duplicating or contradicting the current liveness/readiness definitions.


## 11. PR #162 implementation tracking — Phases A + B + C

PR #162 implements the initial readiness contract and Cold Start flow against this document's approved behavior.

### 11.1 Structured readiness response

The contract is:

| HTTP | `status` | `dependencies.database` | Frontend interpretation |
|---|---|---|---|
| 200 | `READY` | `READY` | Enter application |
| 503 | `INITIALIZING` | `INITIALIZING` | Continue initial progress/polling |
| 503 | `TEMPORARILY_UNAVAILABLE` | `UNAVAILABLE` | WAITING |
| 503 | `FATAL_ERROR` | `ERROR` | Fatal ERROR only with `error.code = INITIALIZATION_FAILED` |

Responses include `service: "lexigraph-api"`. The endpoint sends `Cache-Control: no-store` so an intermediary cannot reuse an old readiness state. Unknown, malformed, contradictory or unrecognized responses are not READY and are not fatal; the frontend remains WAITING.

A missing `DATABASE_URL` and a failed/unreachable database remain temporary unavailability. A configured database URL that is explicitly malformed or uses a non-PostgreSQL protocol is a fatal configuration classification. The public fatal response reveals only the stable code `INITIALIZATION_FAILED`, never the URL or parsing exception. The existing liveness endpoint remains independent of database state.

**PR #162 verification:** Exact-head GitHub Actions push run #2608 and pull-request run #2609 passed on `d3f697a9faf70711d91dac768615c1586765ecf5`. The repository test suite reported 59 test files and 415 tests passed; frontend/backend TypeScript checks and production builds and PostgreSQL-backed checks passed.

### 11.2 Lifecycle behavior

The backend starts in INITIALIZING when a valid database configuration is present and the first background connection/readiness probe is underway. A successful `SELECT 1` changes the lifecycle to READY. A failed probe or absent database configuration changes it to TEMPORARILY_UNAVAILABLE; subsequent readiness requests continue probing and may restore READY when the database recovers. An invalid configured database URL is classified as FATAL_ERROR. No timeout or retry-count exhaustion alone becomes fatal.
