# Admin Custom Configuration — Preview Button and PIN

**Status:** Implemented in PR #167 at `716e61f09e7eab8ebd46080bf3c03e5a1c463194`; exact-head push CI #2783 and PR CI #2784 passed. PR remains open and unmerged.
**Date:** 29 December 2026
**Documented by:** The Grand Prophet

## 1. Purpose

Provide one discoverable, authenticated ADMIN-only location for configuring the hidden availability-preview entry and its PIN. Keep the page extensible so future configuration sections can be added without changing the primary navigation structure.

## 2. Navigation and page structure

- Add **Custom Configuration** as a child destination under the existing **Admin** navigation group.
- The destination is visible only to the ADMIN account; backend authorization remains mandatory.
- The page is a dedicated configuration surface, not part of Account settings.
- Organize settings as distinct, clearly titled section bars/cards. The first section is **Preview Button and PIN**.
- Keep the existing Admin Overview and User Management destinations.

## 3. Preview Button and PIN

The section contains:
1. **Custom image upload** — upload/change the shared image used by the hidden preview-entry button and above the PIN screen title.
2. **Custom PIN** — create, change or reset the four-digit diagnostic PIN.

The two settings are independent: image upload must not be blocked merely because no PIN has been configured, and configuring the PIN must not require an image upload.

The image continues to use the existing authenticated system-media publishing flow and public read path required by the pre-login entry. Do not add a storage provider, paid service, new quota or billing dependency.

The PIN continues to use the existing backend-only Argon2id verifier and server-held pepper, rolling failure window, lockout/escalation and audit behavior. The Admin may change/reset the PIN without entering the current PIN or re-authenticating the password. PIN verification remains boolean-only and grants no session, token, role, API permission or user-data access.

## 4. Hidden entry visibility

- Keep the discreet entry on the initial availability screen.
- Add the same entry to the normal **Sign in** screen so it remains discoverable after the backend is READY.
- Do not add it to first-time ADMIN bootstrap/setup screens.
- The entry and PIN-screen hero must always use the same currently configured image, with the existing warning-sign fallback when no image is configured.
- Successful PIN verification opens only the isolated local Review Mode simulation. Incorrect PIN verification silently closes the PIN screen.

## 5. Availability gear

Replace the Unicode gear character with a dedicated, solid SVG cog whose teeth and center are visually recognizable at a glance. Rotate the SVG itself continuously around its center during INITIALIZING, WAITING, ERROR and runtime recovery. ERROR uses a visibly faster rotation and retains the decorative smoke effect. READY stops the animation. Preserve reduced-motion accessibility and keep smoke decorative/non-obstructive.

## 6. Boundaries and acceptance

- No changes to readiness state transitions, polling intervals, runtime recovery classification, PIN security policy or Review Mode simulation sequence.
- No database schema or migration change is expected.
- No production migration, secret/pepper configuration, Render setting, production data operation or deployment is authorized.
- Verify the entry on both availability and sign-in screens, shared image consistency, PIN success/failure behavior, Admin-only navigation and endpoint authorization, independent image/PIN configuration, recognizable gear geometry, continuous rotation, faster ERROR motion, READY stop and reduced-motion behavior.
