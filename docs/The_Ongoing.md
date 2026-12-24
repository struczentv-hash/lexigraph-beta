# The Ongoing

**Updated at:** 24 December 2026  
**Version:** 1.6  
**Documented by:** The Grand Prophet

## Current major phase
Neon Object Storage provider migration: complete the provider-neutral storage boundary, Neon adapter, safe read delivery, transfer accounting, isolated live QA, and a justified production rollout path without violating the no-payment-method policy.

## Current sub-phase
**Media browser-QA defect fixes — IN PROGRESS / ROLLOUT GATES PENDING.** PR #119 (N2–N8) and PR #120 (media reliability hardening) are merged. PR #120 merge commit: `73d591a9fb4362df8de4c4b602b7d443a24f3fbd`. Its final-head CI passed: 40/40 test files, 268/268 tests, and `npm audit` reported 0 vulnerabilities. Production browser QA then identified two frontend gaps now tracked in this branch: the Graph canvas's opaque fill obscures its selected workspace background, and ADMIN User Management displays initials rather than selected USER avatars.

## Scope
- Keep provider credentials server-side and fail closed on partial configuration.
- Preserve media ownership, authorization, validation, quota, and deletion semantics.
- Keep private user media private. The browser caches API-authorized image bytes as account-scoped Blob object URLs keyed by `assetId:version`, never as reusable signed URLs; Media Workspace requests image bytes only as cards approach the viewport.
- Enforce the internal 1.5 GiB UTC-month media transfer cap while preserving headroom for Neon Postgres and Functions traffic.
- Do not assume the Free plan permits a second bucket until the Neon Console confirms it without billing changes.

## Next steps
1. Confirm Render API Auto-Deploy is OFF in the Render Dashboard before merge; this setting is not represented in the repository and remains unverified.
2. Complete N6 only against the isolated Neon test environment; a skipped workflow is not a pass.
3. Complete rendered desktop/mobile QA for upload, preview, avatar, background, deletion, and reload.
4. Run the N7 read-only production inventory and record whether active assets exist.
5. Confirm a restorable backup/PITR and the protected Render environment, then use the guarded production workflow. It runs `npm run api:prisma:migrate:deploy` before triggering the Render API deploy hook.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for media behavior, and [Neon Object Storage Architecture](technical/04_neon_storage_n2_n8_implementation.md) for provider design and operational requirements.

## Open pull requests
- [PR #121](https://github.com/struczentv-hash/lexigraph-beta/pull/121) — graph canvas background and ADMIN User Management avatar fixes; open for CI/review. Do not merge until CI passes on the final head.

## Changed History
- **1.6 — 24 December 2026:** Recorded PR #120 as merged and documented the two frontend defects discovered during production browser QA: Graph canvas background layering and missing USER avatars in ADMIN User Management. Added the approved fix scope to the media specification and roadmap.
- **1.5 — 24 December 2026:** Recorded final PR #120 CI success (40/40 test files, 268/268 tests, zero npm audit vulnerabilities) and moved remaining work to Render Auto-Deploy verification, isolated live QA, browser QA, inventory, and backup gates.
- **1.4 — 24 December 2026:** Refined media reliability work: lazy-load only near-viewport previews, independently apply background layers, reconcile transfer reservations on pre-body failures, remove stale bounded-cache wording, and document migration-before-Render-deploy gating. Removed merged PR #119 from Open pull requests.
- **1.3 — 23 December 2026:** Recorded PR #119 as merged and advanced current work to media reliability hardening; updated the transfer, browser cache, cleanup, and external QA gates.
