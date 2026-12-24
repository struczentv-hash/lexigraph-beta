# Media System Roadmap (M0–M9)

Status: [END] 2026-12-24

## Goal
Deliver user/system avatars and backgrounds, safe media lifecycle operations, account-deletion recovery, integration QA, and a production rollout under the no-payment-method policy.

## Provider decision and boundary
**Neon Object Storage is the owner-selected and deployed provider as of 24 December 2026. Cloudflare R2 is not activated.** The owner accepted the Media System phase after completing production-website testing and reporting no remaining bugs. PR #121's graph-background and ADMIN-avatar fixes are merged; the production API deployment log confirms commit `77b0f0aa7b5c133d70247cf3d205232e78919c60` is live, 19 migrations were found with none pending, and the service started successfully. The isolated live-QA and read-only inventory workflows remain available as independent operational diagnostics; their separate execution is not claimed by this phase-closure record.

## Provider-transition roadmap (N1–N8)

- **N1 — Pre-implementation audit: COMPLETE.** The code/documentation audit is recorded in [Neon Storage Adapter Audit](../technical/03_neon_storage_adapter_audit.md). The existing implementation exposes PUT, GET, DELETE, and ListObjectsV2; it has no HEAD or server-side COPY operation. Read delivery currently uses replayable presigned GET URLs, so the existing operation counters cannot enforce Neon Free egress limits.
- **N2 — Storage abstraction: COMPLETE (PR #119 merged).** Provider-neutral storage port and dependency-injection boundary are implemented.
- **N3 — Neon adapter: COMPLETE (PR #119 merged).** Neon S3-compatible configuration, path-style addressing, and Singapore region support are implemented.
- **N4 — Media operations: COMPLETE (PR #119 merged).** Upload staging, verification, bounded reads, immutable finalization, promotion, deletion, listing, and cleanup are implemented. The browser uses one-time API grants followed by account-scoped Blob-backed asset/version caching; Media Workspace fetches previews only as cards approach the viewport.
- **N5 — Quota and egress safety: COMPLETE.** Durable UTC-month transfer reservations/accounting and actual-byte reconciliation are implemented, including a durable 24-hour orphan-sweep claim (PR #120).
- **N6 — Integration testing and browser acceptance: COMPLETE for this phase.** The owner completed production-website testing and reported no remaining bugs after the graph-background and ADMIN-avatar fixes. The isolated Neon live-QA workflow remains available for future provider regression checks; this closure does not claim that workflow was separately executed.
- **N7 — Migration readiness: OPERATIONAL TOOLING RETAINED.** The read-only production inventory workflow remains available for future migration/reconciliation work. The Render deployment log for the accepted release reported 19 migrations and no pending migrations; this does not claim a separate ACTIVE MediaAsset inventory count.
- **N8 — Production acceptance: COMPLETE for this phase.** The accepted production release is deployed and the owner reports successful website testing with no remaining defects. The guarded rollout workflow remains available for future schema-dependent or controlled production releases.

## Milestones
- **M0:** Media product/storage decisions, access, lifecycle, retention, quota, and cost boundaries.
- **M1:** Storage foundation and Neon adapter — implemented in merged PR #119.
- **M2:** Media metadata, reservations, preferences, deletion jobs, and database integrity.
- **M3:** Upload, verification, and quota.
- **M4:** Avatar system.
- **M5:** Background preferences and inheritance.
- **M6:** ADMIN media management and system-media publication.
- **M7:** Account deletion, retention, and ADMIN-assisted recovery.
- **M8:** Integration harness implemented; owner-accepted production browser QA completed with no remaining bugs reported.
- **Post-browser-QA fixes:** PR #121 corrected Graph canvas background layering and ADMIN User Management avatar rendering. The owner subsequently completed production-website testing and reported no remaining bugs.
- **M9:** Neon-aware protected production rollout is implemented; production deployment and owner acceptance are complete for this phase.

## Closure record

The owner declared this major phase complete on 24 December 2026 after testing the official production website and reporting that no further bugs were found. PR #121 is merged at `77b0f0aa7b5c133d70247cf3d205232e78919c60`; the post-merge CI run [#1671](https://github.com/struczentv-hash/lexigraph-beta/actions/runs/51501167702) passed. The owner-provided Render log confirms that the same commit was deployed, the API started successfully, and Prisma reported no pending migrations.

The isolated Neon live-QA workflow and N7 read-only inventory workflow are retained as operational tools. Their separate execution/results are not represented as completed in this record and do not reopen the owner-accepted phase.


## Constraints
- No payment method, pay-as-you-go, automatic upgrade, paid overage, or paid add-on.
- Do not activate or provision Cloudflare R2.
- Neon Free transfer is shared by Postgres, Object Storage, and Functions; exceeding it can suspend project compute. Never upgrade to recover.
- Presigned URLs are replayable bearer capabilities until expiry; issuance counters are not hard egress caps. The N1 audit therefore recommends server-mediated, byte-bounded reads instead of direct presigned GET delivery.
- Keep the bucket private and authorize URL issuance through NestJS ownership/role checks.
- Preserve existing media ownership, validation, staging, quota, retention, deletion-fencing, and recovery semantics unless the owner approves a change.
- Never write secrets into documentation.

See [Media System specification](../features/07_media_system.md) and [The Opened](../The_Opened.md).
