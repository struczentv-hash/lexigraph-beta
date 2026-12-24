# The Ongoing

**Updated at:** 24 December 2026  
**Version:** 1.4  
**Documented by:** The Grand Prophet

## Current major phase
Neon Object Storage provider migration: complete the provider-neutral storage boundary, Neon adapter, safe read delivery, transfer accounting, isolated live QA, and a justified production rollout path without violating the no-payment-method policy.

## Current sub-phase
**Media reliability hardening — IN PROGRESS.** PR #119 (N2–N8) was merged on 20 December 2026 at `6b4cf7b`. The current branch `fix/media-transfer-cache-maintenance` addresses transfer refunds on failed verification, daily durable orphan cleanup, viewport-triggered image loading, independent background-layer loading, regression tests, and documentation alignment.

## Scope
- Keep provider credentials server-side and fail closed on partial configuration.
- Preserve media ownership, authorization, validation, quota, and deletion semantics.
- Keep private user media private. The browser caches API-authorized image bytes as account-scoped Blob object URLs keyed by `assetId:version`, never as reusable signed URLs; Media Workspace requests image bytes only as cards approach the viewport.
- Enforce the internal 1.5 GiB UTC-month media transfer cap while preserving headroom for Neon Postgres and Functions traffic.
- Do not assume the Free plan permits a second bucket until the Neon Console confirms it without billing changes.

## Next steps
1. Finish regression tests for exact-byte refunds including pre-body verification failures, persistent daily orphan-sweep claims, shared Blob URL caching, viewport-triggered previews, account-switch revocation, and independent background-layer loading.
2. Run all CI checks on the exact final PR head; fix failures before requesting review.
3. Complete N6 only against the isolated Neon test environment; a skipped workflow is not a pass.
4. Complete rendered desktop/mobile QA for upload, preview, avatar, background, deletion, and reload.
5. Run the N7 read-only production inventory and record whether active assets exist.
6. Before any merge that can reach the Render API branch, verify Render API Auto-Deploy is OFF. The guarded production workflow must apply Prisma migrations before triggering the Render deploy hook; confirm this sequence and a restorable backup/PITR before explicit production approval.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for media behavior, and [Neon Object Storage Architecture](technical/04_neon_storage_n2_n8_implementation.md) for provider design and operational requirements.

## Open pull requests
- [PR #120](https://github.com/struczentv-hash/lexigraph-beta/pull/120) — media reliability fixes; open for review. Squash merge is recommended. Do not merge until Render Auto-Deploy is confirmed OFF, CI passes on the final head, and remaining live/browser QA limitations are clearly recorded.

## Changed History
- **1.4 — 24 December 2026:** Refined media reliability work: lazy-load only near-viewport previews, independently apply background layers, reconcile transfer reservations on pre-body failures, remove stale bounded-cache wording, and document migration-before-Render-deploy gating. Removed merged PR #119 from Open pull requests.
- **1.3 — 23 December 2026:** Recorded PR #119 as merged and advanced current work to media reliability hardening; updated the transfer, browser cache, cleanup, and external QA gates.
