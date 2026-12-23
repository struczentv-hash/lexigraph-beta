# The Ongoing

**Updated at:** 23 December 2026  
**Version:** 1.3  
**Documented by:** The Grand Prophet

## Current major phase
Neon Object Storage provider migration: complete the provider-neutral storage boundary, Neon adapter, safe read delivery, transfer accounting, isolated live QA, and a justified production rollout path without violating the no-payment-method policy.

## Current sub-phase
**Media reliability hardening — IN PROGRESS.** PR #119 (N2–N8) was merged on 20 December 2026 at `6b4cf7b`. The current branch `fix/media-transfer-cache-maintenance` addresses transfer over-accounting, daily durable orphan cleanup, browser Blob caching, stable background replacement, regression tests, and documentation alignment.

## Scope
- Keep provider credentials server-side and fail closed on partial configuration.
- Preserve media ownership, authorization, validation, quota, and deletion semantics.
- Keep private user media private. The browser caches API-authorized image bytes as bounded Blob object URLs keyed by `assetId:version`, never as reusable signed URLs.
- Enforce the internal 1.5 GiB UTC-month media transfer cap while preserving headroom for Neon Postgres and Functions traffic.
- Do not assume the Free plan permits a second bucket until the Neon Console confirms it without billing changes.

## Next steps
1. Finish regression tests for exact-byte refunds, persistent daily orphan-sweep claims, shared Blob URL caching, account-switch revocation, lazy previews, and background-layer stability.
2. Run all CI checks on the exact final PR head; fix failures before requesting review.
3. Complete N6 only against the isolated Neon test environment; a skipped workflow is not a pass.
4. Complete rendered desktop/mobile QA for upload, preview, avatar, background, deletion, and reload.
5. Run the N7 read-only production inventory and record whether active assets exist.
6. Keep production rollout gated until N6, N7 where applicable, backup/PITR, Render configuration, and explicit approval are verified.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for media behavior, and [Neon Object Storage Architecture](technical/04_neon_storage_n2_n8_implementation.md) for provider design and operational requirements.

## Open pull requests
- [PR #119](https://github.com/struczentv-hash/lexigraph-beta/pull/119) — N2–N8 implementation; merged.
- Current work: [media reliability branch](https://github.com/struczentv-hash/lexigraph-beta/tree/fix/media-transfer-cache-maintenance) — do not merge until exact-head CI and remaining live/browser QA limitations are clearly recorded.

## Changed History
- **1.3 — 23 December 2026:** Recorded PR #119 as merged and advanced current work to media reliability hardening; updated the transfer, browser cache, cleanup, and external QA gates.
