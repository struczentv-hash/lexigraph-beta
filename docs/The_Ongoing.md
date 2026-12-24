# The Ongoing

**Updated at:** 24 December 2026  
**Version:** 1.7  
**Documented by:** The Grand Prophet

## Current major phase
No active major phase. The owner declared the Media System major phase complete on 24 December 2026 after testing the official production website and reporting no remaining bugs. See [Media System Roadmap](roadmap/04_media-system.md).

## Current sub-phase
**Documentation closeout — IN PROGRESS.** PR #119, PR #120, and PR #121 are merged. PR #121 merge commit: `77b0f0aa7b5c133d70247cf3d205232e78919c60`; post-merge CI run #1671 passed. The owner-provided Render log confirms this commit deployed successfully, with 19 migrations found and none pending. The owner then completed production website testing and reported no remaining bugs.

## Scope
- Keep provider credentials server-side and fail closed on partial configuration.
- Preserve media ownership, authorization, validation, quota, and deletion semantics.
- Keep private user media private. The browser caches API-authorized image bytes as account-scoped Blob object URLs keyed by `assetId:version`, never as reusable signed URLs; Media Workspace requests image bytes only as cards approach the viewport.
- Enforce the internal 1.5 GiB UTC-month media transfer cap while preserving headroom for Neon Postgres and Functions traffic.
- Do not assume the Free plan permits a second bucket until the Neon Console confirms it without billing changes.

## Next steps
1. Merge the documentation closeout PR after exact-head CI passes.
2. No further Media System implementation work is currently open. The isolated Neon live-QA and N7 read-only inventory workflows remain available as independent operational tools, not as blockers to the owner's phase acceptance.
3. Future major-phase work awaits the owner's next approved priority.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for media behavior, and [Neon Object Storage Architecture](technical/04_neon_storage_n2_n8_implementation.md) for provider design and operational requirements.

## Open pull requests
- [PR #122](https://github.com/struczentv-hash/lexigraph-beta/pull/122) — documentation closeout for Media System phase completion and AI activation status; awaiting exact-head CI and owner review.

## Changed History
- **1.7 — 24 December 2026:** Recorded owner acceptance and closure of the Media System major phase after production website testing reported no remaining bugs; recorded PR #121 merge/deployment evidence and clarified the gated AI import-analysis activation status in technical documentation.
- **1.6 — 24 December 2026:** Recorded PR #120 as merged and documented the two frontend defects discovered during production browser QA: Graph canvas background layering and missing USER avatars in ADMIN User Management. Added the approved fix scope to the media specification and roadmap.
- **1.5 — 24 December 2026:** Recorded final PR #120 CI success (40/40 test files, 268/268 tests, zero npm audit vulnerabilities) and moved remaining work to Render Auto-Deploy verification, isolated live QA, browser QA, inventory, and backup gates.
- **1.4 — 24 December 2026:** Refined media reliability work: lazy-load only near-viewport previews, independently apply background layers, reconcile transfer reservations on pre-body failures, remove stale bounded-cache wording, and document migration-before-Render-deploy gating. Removed merged PR #119 from Open pull requests.
- **1.3 — 23 December 2026:** Recorded PR #119 as merged and advanced current work to media reliability hardening; updated the transfer, browser cache, cleanup, and external QA gates.
