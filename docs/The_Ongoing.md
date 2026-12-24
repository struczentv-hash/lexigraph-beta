# The Ongoing

**Updated at:** 24 December 2026  
**Version:** 1.8  
**Documented by:** The Grand Prophet

## Current major phase
No active major phase. The owner declared the Media System major phase complete on 24 December 2026 after testing the official production website and reporting no remaining bugs. See [Media System Roadmap](roadmap/04_media-system.md).

## Current sub-phase
**AI queue reliability — IN PROGRESS.** Media System documentation closeout PR #122 is merged. The owner approved a separate implementation PR for project-wide Gemini quota/configuration pauses, fair retry accounting, request-size protection, ADMIN queue controls, and Import UI status. Gemini remains disabled; no Render configuration or credentials are to be changed by this work.

## Scope
- Keep provider credentials server-side and fail closed on partial configuration.
- Preserve media ownership, authorization, validation, quota, and deletion semantics.
- Keep private user media private. The browser caches API-authorized image bytes as account-scoped Blob object URLs keyed by `assetId:version`, never as reusable signed URLs; Media Workspace requests image bytes only as cards approach the viewport.
- Enforce the internal 1.5 GiB UTC-month media transfer cap while preserving headroom for Neon Postgres and Functions traffic.
- Do not assume the Free plan permits a second bucket until the Neon Console confirms it without billing changes.

## Next steps
1. Review [PR #123](https://github.com/struczentv-hash/lexigraph-beta/pull/123) and request owner approval. Exact-head CI run #1736 passed on implementation head `6440d6b`; a documentation-only follow-up is receiving its own final-head validation. Do not merge without explicit approval.
2. Keep Gemini disabled and do not change Render environment variables, credentials, or deployment settings.
3. No further Media System implementation work is currently open. The isolated Neon live-QA and N7 read-only inventory workflows remain available as independent operational tools, not as blockers to the owner's phase acceptance.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for media behavior, and [Neon Object Storage Architecture](technical/04_neon_storage_n2_n8_implementation.md) for provider design and operational requirements.

## Open pull requests
- [PR #123](https://github.com/struczentv-hash/lexigraph-beta/pull/123) — project-wide Gemini quota/configuration pause, fair retry accounting, bounded graph context, daily-quota reset handling, ADMIN queue controls, and Import UI quota state; owner review fixes in progress, Gemini remains disabled.

## Changed History
- **1.8 — 24 December 2026:** Recorded the approved AI queue reliability scope, opened PR #123, and preserved the explicit boundary that Gemini stays disabled and Render configuration remains unchanged.
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified the gated AI import-analysis activation status in technical documentation.
- **1.6 — 24 December 2026:** Recorded PR #120 as merged and documented the two frontend defects discovered during production browser QA: Graph canvas background layering and missing USER avatars in ADMIN User Management. Added the approved fix scope to the media specification and roadmap.
- **1.5 — 24 December 2026:** Recorded final PR #120 CI success (40/40 test files, 268/268 tests, zero npm audit vulnerabilities) and moved remaining work to Render Auto-Deploy verification, isolated live QA, browser QA, inventory, and backup gates.
- **1.4 — 24 December 2026:** Refined media reliability work: lazy-load only near-viewport previews, independently apply background layers, reconcile transfer reservations on pre-body failures, remove stale bounded-cache wording, and document migration-before-Render-deploy gating. Removed merged PR #119 from Open pull requests.
- **1.3 — 23 December 2026:** Recorded PR #119 as merged and advanced current work to media reliability hardening; updated the transfer, browser cache, cleanup, and external QA gates.
