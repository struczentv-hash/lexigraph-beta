# Admin Diagnostic PIN — Security Design Proposal

**Status:** OWNER-APPROVED — implementation authorized  
**Scope:** Lexigraph 2.0.2, Phase F  
**Author:** The Grand Prophet  
**Date:** 29 December 2026

## 1. Purpose and security boundary

The four-digit Admin Diagnostic PIN is a secondary confirmation step for entering the isolated UI Review Mode. It is not authentication and must never grant, restore, or elevate an account role.

The Admin PIN remains a low-entropy, four-digit secret and is used only to unlock a client-side UI simulation. The owner explicitly changed the entry decision on 29 December 2026: the hidden Review Mode entry is PIN-only and does not require an authenticated ADMIN session. This is not account authentication and must not grant, restore, or elevate an account role, expose admin APIs, or authorize access to user data. PIN setup/change/reset and icon customization remain available only inside the authenticated ADMIN account.

## 2. Proposed threat model

Protect against unauthenticated and ordinary USER attempts, online guessing, disclosure through client storage/logs/API responses, reuse after session expiry or role change, unauthorized reset, and offline guessing after database-only compromise.

A four-digit PIN has only 10,000 possibilities and is not a strong standalone credential. It is acceptable only as a secondary confirmation behind ADMIN authentication and server-side controls.

## 3. Proposed storage and verification

**Recommendation for owner review:**
- Store a one-way Argon2id verifier on the backend, never the plaintext PIN.
- Because the PIN is low entropy, use a server-held pepper in addition to Argon2id to reduce offline guessing after a database-only disclosure. The pepper must be a secret configuration value, never committed or returned by an endpoint.
- Associate the verifier with the sole ADMIN account; never use frontend preferences, localStorage, sessionStorage, or client bundles.
- Preserve leading zeroes and validate exactly four ASCII digits: `^[0-9]{4}$`.
- Do not reveal partial match details or whether a credential record exists.

The exact table/model, pepper configuration name and deployment procedure require approval and a separate production secret-configuration/release plan.

## 4. Proposed attempt limits

Recommended initial policy:
- Five failed attempts within a rolling 15-minute window trigger a 15-minute verification lockout.
- Further lockouts may increase to one hour after repeated lockout cycles.
- Apply limits server-side, scoped to the Admin account and supplemented by request/IP throttling.
- Return generic failure responses without revealing remaining guesses.
- Never log the submitted PIN, request body, verifier, pepper, or reusable verification material.

Thresholds and escalation are proposed values, not approved behavior.

## 5. Proposed lifecycle

### First-time setup
The authenticated ADMIN navigates to Account → Admin. The backend confirms role and session, validates and hashes the PIN, stores only the verifier, and discards plaintext. The UI shows only a success state.

### Change
Require a valid ADMIN session and account-password re-authentication. Require the current PIN before replacement unless the owner approves a recovery exception.

### Reset and recovery
Preferred recovery requires fresh account-password re-authentication from the authenticated ADMIN session, revokes active diagnostic grants, replaces the verifier, and records an audit event. The PIN must not become an alternate account-recovery path.

### Unset PIN
If no PIN exists, the entry may show only a generic setup-required message and direct an authenticated ADMIN to Account → Admin. No Review Mode controls are exposed before successful setup and verification. USER accounts receive no setup hints that expose administrative capability details.

## 6. Proposed authorization grant

Successful PIN verification returns only a narrow success result for opening the client-side Review Mode. It must not issue an access token, session, role claim, or reusable authorization grant.

The grant is not a general access token, does not confer ADMIN role, and cannot authorize unrelated API operations. Logout, session revocation, expiry, or role change invalidates it. Every Review Mode endpoint independently enforces ADMIN authorization.

## 7. Audit events

Record PIN configured, changed, reset, verification success/failure, lockout and diagnostic grant revocation. Events may include Admin user ID, timestamp, event type and coarse outcome. Never record plaintext PIN, verifier, pepper, request body, or reusable grant.

## 8. Owner-approved decisions

The owner approved the following (with the later PIN-only entry decision overriding the authenticated-session requirement for Review Mode entry):
1. Backend-only Argon2id verifier plus server-held pepper.
2. Admin-account-scoped credential record.
3. Five failures / 15-minute rolling window / 15-minute initial lockout, with proposed one-hour escalation.
4. Admin can change/reset the PIN in the authenticated Account → Admin area without entering the current PIN or re-authenticating the password.
5. No diagnostic authorization grant is issued; PIN verification only unlocks the isolated UI simulation.
6. Audit event categories listed above.
7. Separate approval for production pepper secret configuration and release operation (recommended: yes).

**Implementation status:** Owner approval authorizes implementation of Phase F and its dependent Phase G work in reviewable PRs. The backend must enforce the approved five-failure/15-minute rolling window, 15-minute initial lockout and one-hour escalation after repeated lockouts. PIN input is unrestricted in the browser; the backend accepts only exactly four ASCII digits. A wrong PIN returns a generic failure and the client immediately exits the PIN screen to the main availability screen. A correct PIN opens Review Mode. The uploaded custom image is the hidden-entry icon (not the Accept button icon). Production pepper configuration, migration rollout and deployment remain separately approval-gated.
