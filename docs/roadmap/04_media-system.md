# Media System Roadmap (M0–M9)

Status: ACTIVE

## Goal
Deliver user/system avatars and backgrounds, safe media lifecycle operations, account-deletion recovery, integration QA, and a production rollout under the no-payment-method policy.

## Provider decision and boundary
**Neon Object Storage is the owner-selected target provider as of 17 December 2026. Cloudflare R2 is not activated.** Existing R2 code and R2-specific workflows are historical/unconfigured until a Neon adapter is approved and implemented. The owner confirmed the `lexigraph` bucket and a storage credential exist; no credential values are documented. Bucket privacy, credential scope, project plan/usage, request semantics, and fail-closed egress controls remain open.

## Provider-transition roadmap (N1–N8)

- **N1 — Pre-implementation audit: COMPLETE.** The code/documentation audit is recorded in [Neon Storage Adapter Audit](../technical/03_neon_storage_adapter_audit.md). The existing implementation exposes PUT, GET, DELETE, and ListObjectsV2; it has no HEAD or server-side COPY operation. Read delivery currently uses replayable presigned GET URLs, so the existing operation counters cannot enforce Neon Free egress limits.
- **N2 — Storage abstraction: NEXT.** Introduce a provider-neutral storage port and dependency-injection boundary while preserving the existing R2 adapter as an unconfigured legacy implementation. Do not change Prisma schema or media product behavior in this phase.
- **N3 — Neon adapter.** Implement Neon S3-compatible configuration and adapter using path-style addressing and region `ap-southeast-1`; no production credentials or deployment.
- **N4 — Media operations.** Adapt upload staging, verification, bounded reads, immutable finalization, system-library promotion, deletion, listing, and cleanup. Do not expose direct Neon presigned GET URLs while egress cannot be hard-bounded.
- **N5 — Quota and egress safety.** Add durable byte reservations/accounting and conservative fail-closed limits. A schema change is justified only for durable monthly byte accounting/reservations that cannot safely be represented by existing Class A/B operation counters.
- **N6 — Integration testing.** Exercise Neon request semantics against an isolated test bucket, including signed headers, private access, list pagination, delete behavior, expiry, and retry handling. Never run tests against production media.
- **N7 — Migration readiness.** Produce a reversible, idempotent migration/runbook and verify inventory/reconciliation strategy. No production copy or switch in this phase.
- **N8 — Production rollout: APPROVAL-GATED.** Adapted workflow and runbook may be prepared, but production secrets, data movement, migrations, Render/Cloudflare deployment, and provider cutover require separate explicit approval.

## Milestones
- **M0:** Media product/storage decisions, access, lifecycle, retention, quota, and cost boundaries.
- **M1:** Storage foundation. Current code is R2-specific and historical pending a Neon adapter.
- **M2:** Media metadata, reservations, preferences, deletion jobs, and database integrity.
- **M3:** Upload, verification, and quota.
- **M4:** Avatar system.
- **M5:** Background preferences and inheritance.
- **M6:** ADMIN media management and system-media publication.
- **M7:** Account deletion, retention, and ADMIN-assisted recovery.
- **M8:** Automated integration and external QA. R2-specific live QA is **BLOCKED** pending the Neon adapter and Neon-specific harness.
- **M9:** Protected manual production rollout. R2-specific verification and workflow steps are **BLOCKED** pending Neon adaptation or safe gating. This roadmap does not authorize production rollout.

## Execution sequence
1. N1 repository audit is complete; see the linked audit report.
2. Verify private bucket access, least-privilege credential scope, project identity, Free plan, and shared transfer usage before live integration testing.
3. Implement N2–N5 in separate, sequential PRs with CI complete on each exact PR head.
4. Run N6 Neon-specific integration checks against an isolated test bucket and complete rendered USER/ADMIN QA.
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
