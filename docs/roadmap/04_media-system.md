# Media System Roadmap (M0–M9)

Status: ACTIVE

## Goal
Deliver user/system avatars and backgrounds, safe media lifecycle operations, account-deletion recovery, integration QA, and a production rollout under the no-payment-method policy.

## Provider decision and boundary
**Neon Object Storage is the owner-selected and implemented provider as of 20 December 2026. Cloudflare R2 is not activated.** PR #119 merged the provider-neutral adapter, Neon S3-compatible implementation, media operations, and durable transfer guard. The owner-created `lexigraph` bucket and credential remain outside source control. Isolated live QA, production inventory, and production rollout gates remain distinct outstanding checks.

## Provider-transition roadmap (N1–N8)

- **N1 — Pre-implementation audit: COMPLETE.** The code/documentation audit is recorded in [Neon Storage Adapter Audit](../technical/03_neon_storage_adapter_audit.md). The existing implementation exposes PUT, GET, DELETE, and ListObjectsV2; it has no HEAD or server-side COPY operation. Read delivery currently uses replayable presigned GET URLs, so the existing operation counters cannot enforce Neon Free egress limits.
- **N2 — Storage abstraction: COMPLETE (PR #119 merged).** Provider-neutral storage port and dependency-injection boundary are implemented.
- **N3 — Neon adapter: COMPLETE (PR #119 merged).** Neon S3-compatible configuration, path-style addressing, and Singapore region support are implemented.
- **N4 — Media operations: COMPLETE (PR #119 merged).** Upload staging, verification, bounded reads, immutable finalization, promotion, deletion, listing, and cleanup are implemented. The browser uses one-time API grants followed by account-scoped Blob-backed asset/version caching; Media Workspace fetches previews only as cards approach the viewport.
- **N5 — Quota and egress safety: IMPLEMENTED; reliability fixes in this PR.** Durable UTC-month transfer reservations/accounting are present. This PR adds actual-byte reconciliation for list and upload verification reads, plus a durable 24-hour orphan-sweep claim.
- **N6 — Integration testing: HARNESS IMPLEMENTED; LIVE QA PENDING.** The isolated Neon workflow exists. Run it against the separate test environment and complete rendered desktop/mobile QA; never use production media for the test.
- **N7 — Migration readiness: WORKFLOW IMPLEMENTED; INVENTORY PENDING.** The read-only workflow exists, but production ACTIVE MediaAsset inventory must be reconciled before its gate can be considered satisfied.
- **N8 — Production rollout: APPROVAL-GATED.** The Neon-aware production workflow is guarded. Production rollout still requires N6, N7 where applicable, backup/PITR, Render configuration, and explicit dispatch confirmation.

## Milestones
- **M0:** Media product/storage decisions, access, lifecycle, retention, quota, and cost boundaries.
- **M1:** Storage foundation and Neon adapter — implemented in merged PR #119.
- **M2:** Media metadata, reservations, preferences, deletion jobs, and database integrity.
- **M3:** Upload, verification, and quota.
- **M4:** Avatar system.
- **M5:** Background preferences and inheritance.
- **M6:** ADMIN media management and system-media publication.
- **M7:** Account deletion, retention, and ADMIN-assisted recovery.
- **M8:** Neon integration harness is implemented; isolated live QA and rendered browser QA remain **PENDING**.
- **Post-browser-QA fixes:** The production browser review identified two UI gaps: the selected `WORKSPACE / GRAPH` image is obscured by the graph canvas's opaque fill, and ADMIN User Management shows initials instead of selected USER avatars. Track both as frontend fixes; preserve authenticated media delivery and initial-letter fallback.
- **M9:** Neon-aware protected manual production rollout is implemented but **GATED** on external prerequisites and separate approval.

## Execution sequence
1. N1 repository audit is complete; see the linked audit report.
2. Verify private bucket access, least-privilege credential scope, project identity, Free plan, and shared transfer usage before live integration testing.
3. Implement N2–N5 in separate, sequential PRs with CI complete on each exact PR head.
4. Run N6 Neon-specific integration checks against an isolated test bucket and complete rendered USER/ADMIN QA.
5. Resolve the graph-canvas background layering and ADMIN User Management avatar display gaps found during browser QA, then rerun frontend and regression checks.
5. Complete N7 migration-readiness review and reversible runbook.
6. Keep N8 approval-gated; no production configuration, migration, data movement, or deployment without separate approval.

## Constraints
- No payment method, pay-as-you-go, automatic upgrade, paid overage, or paid add-on.
- Do not activate or provision Cloudflare R2.
- Neon Free transfer is shared by Postgres, Object Storage, and Functions; exceeding it can suspend project compute. Never upgrade to recover.
- Presigned URLs are replayable bearer capabilities until expiry; issuance counters are not hard egress caps. The N1 audit therefore recommends server-mediated, byte-bounded reads instead of direct presigned GET delivery.
- Keep the bucket private and authorize URL issuance through NestJS ownership/role checks.
- Preserve existing media ownership, validation, staging, quota, retention, deletion-fencing, and recovery semantics unless the owner approves a change.
- Never write secrets into documentation.

See [Media System specification](../features/07_media_system.md) and [The Opened](../The_Opened.md).
