# Lexigraph 2.0.2 — Backend Availability & Admin Diagnostics Roadmap

**Status:** Phases A–H implemented and merged. PR #166 completed automated integration/security acceptance and Chromium desktop/mobile-viewport acceptance. Physical-device and additional-browser acceptance remain pending. Hotfix #167 was merged into main at 07f23e1a67a137ad7f38eb587373ad9372a2bf06. Follow-up Hotfix #168 implements the nested Custom Configuration child-page flow, nullable PIN hash for image-first configuration, explicit PIN-secret readiness feedback and regression coverage. Exact-head push workflow #2828 and PR workflow #2829 passed, including PostgreSQL-backed Admin Diagnostic HTTP E2E and Chromium browser acceptance. PR #168 remains open and unmerged.
**Version:** 2.0.2
**Date:** 29 December 2026
**Documented by:** The Grand Prophet

## 1. Purpose

Deliver a reliable availability experience across initial Render cold starts, confirmed fatal initialization failures, and runtime outages after the user has entered Lexigraph. Provide an Admin-only, isolated UI Review Mode to preview the availability states without changing the real backend or user data.

The authoritative behavior baseline is [Backend Availability, Cold Start and Admin Diagnostics](../technical/14_backend-availability.md). Owner-approved PIN and Review Mode decisions are recorded in [Owner Decisions](../Owner_Decisions.md).

## 2. Scope and invariants

### Included
- Structured readiness contract and backend lifecycle classification.
- Frontend Cold Start and indefinite WAITING behavior.
- Runtime Recovery that preserves the current application view and avoids unsafe mutation retries.
- Availability gear animation and ERROR smoke treatment.
- Secure Admin PIN implementation with owner-approved lockout, hashing, reset and audit behavior.
- Isolated Admin Review Mode simulation with manual step-through and optional timed playback.
- Automated, browser-level and security acceptance.

### Binding invariants
1. Only an explicit, valid readiness result may establish READY.
2. Generic HTTP errors, timeouts, malformed responses and network loss do not independently establish fatal ERROR.
3. Fatal ERROR requires an explicit backend-confirmed fatal initialization classification.
4. Initial readiness requests must not overlap; stale lifecycle responses must be ignored.
5. Runtime Recovery is separate from Cold Start and preserves the current UI and displayed data.
6. Authentication, authorization, validation, not-found and business-rule failures must not be misclassified as global outages.
7. Uncertain writes must never be blindly replayed; duplicate mutations must be prevented.
8. Admin authorization remains backend-enforced. A four-digit PIN is secondary confirmation, not an authentication replacement.
9. Review Mode is a frontend simulation and must not affect actual backend health, persisted application state or user data.
10. No paid service, billing change, Gemini activation, production migration, production data operation, Render configuration change or deployment is included or authorized by this roadmap.

## 3. Phase overview and dependencies

| Phase | Name | Main deliverable | Depends on |
|---|---|---|---|
| A | Readiness Contract | Versioned response schema, status mapping and compatibility rules | PR #161 behavior specification |
| B | Backend Lifecycle | Reliable INITIALIZING / READY / FATAL_ERROR classification | A |
| C | Frontend Cold Start | INITIALIZING → WAITING → READY / ERROR state machine | A, B |
| D | Runtime Recovery | Narrow outage classifier, reconnect loop and safe request handling | A, B; shared frontend API client audit |
| E | Availability Animation | Persistent gear lifecycle, ERROR speed/smoke and accessibility | C, D |
| F | Admin PIN Security | Argon2id + pepper verifier, rolling lockout, Admin settings, shared icon and audit events | Owner-approved design |
| G | Admin Review Mode | PIN-only hidden entry and isolated START → WAIT → ERROR → RECONNECT → READY preview | C, E, F |
| H | Integration & Acceptance | Cross-phase regression, browser and security verification | A–G |

Phases C and D may be developed independently after the readiness contract and backend lifecycle are stable. Phase E follows the state model. Phase F security design is owner-approved; implementation of F and G is tracked together in PR #165.

## 4. Delivery phases

### Phase A — Readiness API Contract

**Objective:** Define an unambiguous contract that allows the frontend to distinguish readiness, ongoing initialization, temporary unavailability and confirmed fatal initialization failure.

**Scope**
- Audit the current `GET /api/health` liveness endpoint and `GET /api/health/ready` readiness endpoint.
- Define a structured response schema and stable state/error codes for at least `READY`, `INITIALIZING`, `TEMPORARILY_UNAVAILABLE` and `FATAL_ERROR`.
- Define HTTP status mapping, response validation, cache behavior, timeout behavior and compatibility/versioning.
- Specify which backend subsystem is authoritative for each state and how fatal classification is set and cleared.
- Ensure public responses never expose secrets, stack traces, environment variables, credentials or raw provider diagnostics.
- Define deterministic frontend classification rules for valid, unknown and malformed responses.

**Acceptance criteria**
- Contract examples cover every state and relevant HTTP status.
- Unknown or malformed payloads fail closed to a transient/unconfirmed state, never fatal ERROR or READY.
- Liveness and readiness remain semantically distinct.
- API contract tests validate schema, status mapping and sensitive-field exclusion.
- The existing readiness behavior is not silently reinterpreted as the new structured contract before implementation.

**Exit gate:** Contract reviewed; unresolved behavior is documented; exact response schema and compatibility strategy approved before Phase B/C integration.

### Phase B — Backend Initialization Lifecycle

**Objective:** Make backend readiness reflect the actual startup lifecycle rather than a generic HTTP response or a database probe alone.

**Scope**
- Identify startup-critical initialization steps and their completion/failure boundaries.
- Track INITIALIZING until required startup work is complete.
- Report READY only after all defined readiness requirements pass.
- Report FATAL_ERROR only for explicitly classified, non-recoverable initialization failures.
- Keep transient dependency/network failures distinguishable from fatal failures.
- Define lifecycle reset/restart behavior and ensure a new process starts in an unready state.
- Preserve safe liveness behavior even when readiness is unavailable.
- Add structured, secret-safe operational logging for internal diagnosis without exposing internals to public clients.

**Acceptance criteria**
- Tests cover normal startup, slow startup, temporary database/dependency outage, recovery, confirmed fatal startup failure and process restart.
- Temporary failures remain recoverable and never become fatal solely due to elapsed time.
- READY is impossible before required initialization is complete.
- Fatal state is emitted only by an explicit backend classification path.
- Existing API consumers are either backward compatible or migrated deliberately within the approved scope.

**Exit gate:** Backend lifecycle and contract tests pass; no Render production configuration or operation is changed without separate approval.

### Phase C — Frontend Cold Start

**Objective:** Implement the approved full-page initial availability state machine.

**Scope**
- Send the first readiness request immediately when the app is opened.
- Start visual progress at 0% and advance to 99.9% over 12 seconds; explicitly treat this as elapsed-time presentation, not backend-reported progress.
- Poll every 12 seconds during the initial phase.
- After 12 seconds without confirmed readiness, hold 99.9%, show exactly “Đang cấu hình lại hệ thống...” and poll every 6 seconds indefinitely.
- Skip a scheduled poll when a request is still in flight; never overlap readiness requests.
- Enter the app immediately on a valid READY response.
- Enter ERROR only on a valid explicit FATAL_ERROR result; show -3.67% as the special visual state and exactly “Hệ thống lỗi, vui lòng liên hệ admin.”
- Add Refresh Page; reload restarts the initialization lifecycle and is not presented as a backend repair.
- Ignore stale responses from obsolete page/initialization lifecycles.
- Keep the fatal ERROR presentation stable until explicit refresh.

**Acceptance criteria**
- Fake-clock tests verify the 12-second initial interval and indefinite 6-second WAITING cadence.
- Deferred-request tests prove polls are skipped rather than overlapped.
- READY immediately transitions from INITIALIZING or WAITING.
- Timeout, network loss, generic 5xx, unknown status and malformed JSON never become fatal ERROR.
- Explicit FATAL_ERROR produces the exact message, special progress state and functional refresh behavior.
- Tests cover unmount/reload and stale response races.

**Exit gate:** State-machine, component and browser checks pass on desktop and mobile viewport sizes.

### Phase D — Runtime Recovery

**Objective:** Recover from API unavailability after READY without discarding the user's current application context.

**Scope**
- Audit the shared API client and classify failures narrowly.
- Trigger global recovery only for confirmed transport/API availability failures, not ordinary request-specific errors.
- Keep the current route, visible UI and already displayed data.
- Show a non-blocking connection-loss status.
- Retry at 3 seconds, then 6 seconds, then 12 seconds, then every 12 seconds while unavailable.
- Restore connected state and dismiss the message only after a valid READY response.
- Prevent overlapping recovery probes and cancel/ignore stale recovery attempts after reconnection or session changes.
- Audit mutation behavior: do not blindly retry writes when the request may have reached the server; use existing idempotency protections or explicit reconciliation where available.
- Do not make a general retry framework that replays arbitrary API operations.

**Acceptance criteria**
- Tests verify the exact retry cadence, single-flight probing, reconnection and cancellation.
- 401/403, validation errors, business-rule errors and 404 retain their existing local behavior.
- A single failed endpoint does not incorrectly mark the whole service offline unless the classifier establishes a genuine availability outage.
- Simulated lost responses do not create duplicate mutations.
- The current view and displayed data remain intact throughout recovery.

**Exit gate:** API-client classifier and mutation-safety tests pass, including component/integration coverage.

### Phase E — Availability Animation and Accessibility

**Objective:** Deliver the approved gear and smoke visuals without compromising state clarity, accessibility or performance.

**Scope**
- Show a continuously rotating gear in INITIALIZING, WAITING, ERROR and RUNTIME RECOVERY.
- Stop rotation in READY.
- Use faster rotation and decorative smoke in ERROR only.
- Keep the animation lifecycle stable across polling; polling must not restart the animation.
- Ensure smoke never obscures text or intercepts controls.
- The availability gear rotation must override `prefers-reduced-motion` and remain active. READY is the only stopped gear state. Other decorative effects, including ERROR smoke, may honor reduced-motion preferences.
- Avoid expensive filters, excessive DOM updates and animation loops when the state is unchanged.

**Acceptance criteria**
- State-transition tests verify start/stop and ERROR-specific treatment.
- Polling does not reset animation progress.
- Reduced-motion tests confirm the gear still rotates in all non-READY states while decorative effects may remain suppressed.
- Browser checks verify legibility, layering, responsive behavior and no meaningful interaction/performance regression.

**Exit gate:** Visual and accessibility review passes; motion remains subordinate to the availability message and controls.

### Phase F — Admin PIN Security and Account Management

**Objective:** Resolve security and lifecycle questions before any PIN-related implementation.

**Design work required**
- Define the threat model and clarify that PIN is a secondary confirmation mechanism behind an authenticated ADMIN session.
- Propose backend storage and one-way verification; plaintext PIN must never be stored in frontend source, logs or public responses.
- Define rate limiting, failed-attempt handling and temporary lockout.
- Define PIN creation, change, reset/recovery and unset-PIN behavior.
- Define session binding, authorization checks and behavior when the Admin session expires or loses privileges.
- Define audit events without recording the PIN or sensitive verification material.
- Define how the UI directs an authorized Admin to Account → Admin for first-time setup.
- Consider whether the PIN should be scoped to the Admin account, the user session or a broader administrative configuration; do not assume a choice.

**Acceptance criteria for the design**
- Threat model and abuse cases are documented.
- Backend authorization remains mandatory regardless of PIN result.
- No plaintext PIN or reusable secret appears in client bundles, logs or API responses.
- Reset/recovery and lockout behavior are explicit.
- Owner reviews and explicitly approves the design.

**Owner approval:** Approved on 29 December 2026. Argon2id + server-held pepper; five failed attempts per 15 minutes, 15-minute lockout escalating to one hour; Admin can freely change/reset PIN in Account → Admin; no elaborate time-limited grant. Implementation is authorized, while production secret configuration and deployment remain separately gated.

### Phase G — Admin Diagnostic Entry and Review Mode (authorized)

**Objective:** Let an authorized Admin preview the availability experience without interacting with real backend health.

**Scope**
- Add the discreet warning-sign entry at the bottom-left of the initial availability screen.
- Add the approved four-digit PIN entry flow, backed by the approved Phase F design and authenticated ADMIN authorization.
- Provide first-time setup guidance through Account → Admin when no PIN is configured.
- Clearly label Review Mode as a simulation.
- Preview the complete sequence: `START → WAIT → ERROR → RECONNECT → READY`.
- Keep simulated state local and isolated; do not call endpoints that change real health or mutate application data.
- Ensure leaving Review Mode restores the live availability view without stale simulated state leaking into it.
- Keep the warning-sign entry limited to the initial availability screen; do not expose it after READY. Use a clear manual step-through control and an optional timed playback with pause/restart. These are implementation choices within the owner's authorization.

**Acceptance criteria**
- Ordinary USER accounts cannot access Review Mode, even with a guessed PIN.
- Missing PIN, invalid PIN, rate limit and expired Admin session are handled according to the approved security design.
- Every simulated state is visually distinguishable from live status.
- Network/backend health and database snapshots remain unchanged during preview.
- Exit/cancel returns to the correct live state without stale simulation timers or callbacks.

**Exit gate:** Admin authorization, simulation isolation and lifecycle tests pass; unresolved UI behavior is approved.

### Phase H — Integration and Acceptance (authorized)

**Objective:** Verify the full feature across startup, fatal failure, runtime outage, reconnect and Admin simulation.

**Required test matrix**
- Cold Start: immediate request, 12-second progress, 12-second initial poll, WAITING 6-second polling, indefinite wait, READY from each pre-ready state.
- Fatal handling: explicit fatal result, malformed result, generic 5xx, timeout, network loss, refresh and stale response.
- Runtime Recovery: 3/6/12/12 retry cadence, preserved route/data, reconnection, cancellation and single-flight behavior.
- API error classification: auth expiry, forbidden, validation, business-rule, not-found, server outage and transport loss.
- Mutation safety: response lost after server commit, safe idempotent retry where supported, and reconciliation for uncertain outcomes.
- Animation: all states, polling continuity, ERROR smoke, forced gear rotation under reduced-motion and responsive layout.
- Admin: USER denial, ADMIN success, PIN setup/reset/lockout, session expiry and backend authorization.
- Review Mode: full state sequence, isolation from real health and user data, exit cleanup and unresolved post-READY entry visibility.
- Cross-browser and representative desktop/mobile viewport checks.

**Acceptance criteria**
- All automated tests, typechecks and builds pass on the exact PR head.
- Backend API and database tests prove authorization and no unintended data mutation.
- Browser-level checks verify state transitions and interaction.
- No secrets or sensitive diagnostics are exposed.
- Any production migration, Render setting, environment variable, data operation or deployment is handled through a separate explicit approval and release plan.

**Exit gate:** Owner reviews the completed evidence. Merge and production deployment remain separate owner-controlled decisions.

## 5. Proposed implementation PR sequence

| Order | Proposed PR scope | Prerequisite / gate |
|---|---|---|
| 1 | Phase A — Readiness Contract | Owner review of exact schema/status mapping |
| 2 | Phase B — Backend Lifecycle | Phase A accepted; lifecycle tests pass |
| 3 | Phase C — Frontend Cold Start | Phase A/B contract integrated |
| 4 | Phase D — Runtime Recovery | API-client classifier and mutation-safety design reviewed |
| 5 | Phase E — Availability Animation | State model from C/D stable |
| 6 | Phase F — Admin PIN Security Design | Owner approval required before implementation |
| 7 | Phase G — Admin Review Mode | Phase F explicitly approved and implemented |
| 8 | Phase H — Integration & Acceptance | All prior phases ready |

These are planning scopes, not pre-created PR numbers or implementation authorizations. Check GitHub for the next available PR number before each task. Work on one PR at a time. A phase may be split or combined only after inspecting its actual dependencies and receiving any required owner approval.

## 6. Current status and approval boundaries

- PR #161 establishes the owner-approved behavior specification and documentation baseline.
- This roadmap is a proposed delivery sequence; phases A–H are not yet implemented by this roadmap.
- Structured readiness schema, HTTP mapping, backend lifecycle implementation and Runtime Recovery classifier remain implementation design work.
- Admin PIN security design is owner-approved; Phase F implementation is authorized.
- Warning-entry visibility after READY and detailed Review Mode controls are resolved by the implementation defaults recorded above.
- Implementation of Phases F–H is owner-authorized. Production secret configuration, production migration/data operation, Render configuration change, deployment and merge remain subject to their separate approval boundaries.


## 7. PR #162 implementation tracking — Phases A + B + C

PR #162 is the implementation scope for the first three phases. The roadmap's original acceptance criteria remain binding.

| Phase | PR #162 scope | Delivery status |
|---|---|---|
| A — Readiness Contract | Structured `/api/health/ready` response states, stable safe error code, HTTP mapping and no-store behavior | Implemented; exact-head CI passed in PR #162 |
| B — Backend Lifecycle | Distinguish startup-in-progress, ready, temporary database unavailability and explicitly fatal invalid startup configuration; continue readiness probing after transient failure | Implemented; exact-head CI passed in PR #162 |
| C — Frontend Cold Start | Immediate probe, 0→99.9% visual progress over 12s, 12s initial polling, indefinite 6s WAITING polling, single-flight requests, explicit fatal ERROR and Refresh Page | Implemented; exact-head CI passed in PR #162 |

### Contract targeted by PR #162

- HTTP 200: `{ status: "READY", service: "lexigraph-api", dependencies: { database: "READY" } }`
- HTTP 503 INITIALIZING: `{ status: "INITIALIZING", service: "lexigraph-api", dependencies: { database: "INITIALIZING" } }`
- HTTP 503 temporary outage: `{ status: "TEMPORARILY_UNAVAILABLE", service: "lexigraph-api", dependencies: { database: "UNAVAILABLE" } }`
- HTTP 503 fatal configuration: `{ status: "FATAL_ERROR", service: "lexigraph-api", dependencies: { database: "ERROR" }, error: { code: "INITIALIZATION_FAILED" } }`

Only HTTP 200 + READY authorizes frontend entry. Only HTTP 503 + FATAL_ERROR + the recognized `INITIALIZATION_FAILED` code authorizes the fatal screen. Other statuses and payloads remain WAITING. The fatal code carries no configuration value, raw exception, credential or stack trace.

PR #162 implemented Phases A/B/C. Exact-head GitHub Actions push run #2608 and pull-request run #2609 both passed on `d3f697a9faf70711d91dac768615c1586765ecf5` (59 test files / 415 tests; frontend/backend typechecks and builds plus PostgreSQL-backed checks passed). Phase D/E/F/G/H remain separate. No PIN or Review Mode work is included. No Render settings, production database, migration or deployment is changed.


## 8. PR #163 tracking — Phases D + E and Phase F design gate

PR #163 implements the first Runtime Recovery and Availability Animation delivery:
- D: global API-fetch failure signaling, narrow transport/502/503/504 classification, non-blocking recovery overlay, readiness-only probes at 3s → 6s → 12s → 12s, and no automatic replay of failed application requests.
- E: continuously rotating availability gear during pre-READY states and Runtime Recovery, faster ERROR rotation with decorative smoke, and reduced-motion support.
- F: a security design proposal is added at [Admin Diagnostic PIN Security Proposal](../technical/15_admin-pin-security-proposal.md). It is **proposed only** and is not implementation authorization.

The exact implementation head and CI evidence must be added after verification. No PIN schema, PIN endpoint, setup UI, credential storage, Review Mode, production secret change, migration, Render configuration change, or deployment is included.


### PR #163 exact-head verification

- Implementation head `6e17fdb0229a13aa8e06cf7f4ad77cc6f2eecf62` passed GitHub Actions push run #2635 and pull-request run #2636.
- Full CI job passed, including domain tests, frontend/backend typechecks and builds, Prisma validation/migration checks, PostgreSQL integration tests, readiness checks and dependency security audit.
- Netlify previews for `lexigraph-beta` and `netlify-frontend-ui` passed. The separate legacy `hjhjs` preview failed and is not the production frontend host.
- PR #163 remains open. No merge, production deployment or production testing is claimed.


## 9. Owner clarification — Phase G/H implementation baseline (29 December 2026)

The owner selected PIN-only entry for the isolated UI Preview. This later decision overrides the roadmap's earlier requirement that Review Mode entry be bound to an authenticated ADMIN session. The PIN verification endpoint is intentionally narrow: it returns only whether the submitted PIN is valid and never issues a token, session, role, or authorization grant. Review Mode is entirely client-side and must not call mutation endpoints or read user data. The four-digit PIN is validated server-side; the input field itself has no length or character restriction. On incorrect PIN, the UI immediately exits the PIN screen to the main availability screen; the attempt still counts toward server-side lockout. On correct PIN, it opens the complete `START → WAIT → ERROR → RECONNECT → READY` preview. The exact title is `Alyosha Exclusive!!!`, and the input description/placeholder is `Ignore this ~ !`.

The custom uploaded image in authenticated ADMIN → Account → Admin is the hidden bottom-left entry icon, not the Accept button icon. The default icon can be restored. Admin-only setup/reset and icon changes remain authenticated. The UI preview must be isolated from real backend readiness, application data and persistent state. Production pepper configuration, production migration, deployment and merge remain separate owner-controlled actions.


### PIN-screen shared icon clarification

The same custom image uploaded in authenticated ADMIN → Account → Admin is used in two places: (1) the hidden entry button at the bottom-left of the availability screen, and (2) an image displayed above the `Alyosha Exclusive!!!` title in the PIN-entry menu. These are the same configured image asset, not separate uploads. The Accept button keeps its normal icon and is not customized by this setting.


## 10. Phase H execution tracking — PR #166

Phase H is being executed on `test/backend-availability-phase-h-pr166`. The pre-implementation audit found several acceptance gaps:

- Existing frontend tests covered the readiness classifier and timing constants, but not the Admin Review Mode sequence as a separately testable state transition.
- Existing Admin PIN unit tests did not cover reset of the complete rolling-failure history, missing-pepper behavior, or authenticated/public endpoint behavior over HTTP with PostgreSQL.
- The availability gate fetched the public Review Mode image only once at page load. A sleeping/unavailable Render API could make that request fail permanently for the current page, even after the API became available.
- Timed Review Mode playback advanced through a nested state update when reaching READY; the playback lifecycle can be expressed more deterministically.

### H implementation in progress

- Added PostgreSQL-backed HTTP acceptance for ADMIN-only settings, USER denial, strict ASCII PIN format, public boolean-only verification, no session/token grant, rolling 15-minute failures, first 15-minute lockout, reset while locked, full reset cleanup, expiry of old attempts, successful verification reset, one-hour escalation, and audit-event coverage.
- Added a regression test and fix so changing/resetting the PIN clears `failedAttemptTimes` as well as counters and lockout fields.
- Added fail-closed missing-pepper coverage.
- Extracted the Review Mode sequence and playback interval into a deterministic module with sequence/terminal-state tests; changed playback to a one-step timeout lifecycle that cleans up on pause, restart, exit and READY.
- The availability gate now retries public Review Mode settings every six seconds while the initial screen remains active, avoids overlapping settings requests, and stops retrying after a valid settings response or READY.

### Verification boundary

- The existing exact-head PR #165 CI passed, and post-merge `main` workflow #2711 passed on merge commit `5bad406cf8b09e38e4f7d79c7c68cb0a9044c216`.
- Exact implementation head `33c042d2faa2fdf3d92f9c7dccd78e3cb72260ac` passed push workflow #2729 and pull-request workflow #2730. The full 33-step CI job passed, including 429 unit tests, frontend/backend typechecks and builds, Prisma/PostgreSQL checks, existing HTTP E2E, new Admin Diagnostic HTTP E2E, readiness checks and dependency audit.
- Chromium browser acceptance passed on both desktop and mobile viewport sizes in exact-head push workflow #2743 and PR workflow #2744. Physical-device testing and additional browser-engine coverage remain explicit acceptance evidence before Phase H can be declared fully complete.
- No production migration, production pepper configuration, Render setting, data operation, deployment or production test is included.
