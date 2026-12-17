# Media System Roadmap (M0–M9)

Status: ACTIVE

## Goal
Deliver user/system avatars and backgrounds, safe media lifecycle operations, account-deletion recovery, integration QA, and a production rollout under the no-payment-method policy.

## Provider decision and boundary
**Neon Object Storage is the owner-selected target provider as of 17 December 2026. Cloudflare R2 is not activated.** Existing R2 code and R2-specific workflows are historical/unconfigured until a Neon adapter is approved and implemented. The owner confirmed the `lexigraph` bucket and a storage credential exist; no credential values are documented. Bucket privacy, credential scope, project plan/usage, request semantics, and fail-closed egress controls remain open.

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
1. Audit all R2 dependencies and storage operations.
2. Verify private bucket access and least-privilege credential scope.
3. Confirm Neon project, Free plan, and shared transfer usage.
4. Design fail-closed storage and egress limits below the 5 GB monthly public-transfer allowance.
5. Obtain implementation approval; then introduce provider-neutral storage operations and a Neon adapter.
6. Adapt upload, read, verification, delete, list/orphan cleanup, and rollout tooling.
7. Run Neon-specific integration checks and rendered USER/ADMIN QA.
8. Obtain separate approval before production configuration, migrations, or deployment.

## Constraints
- No payment method, pay-as-you-go, automatic upgrade, paid overage, or paid add-on.
- Do not activate or provision Cloudflare R2.
- Neon Free transfer is shared by Postgres, Object Storage, and Functions; exceeding it can suspend project compute. Never upgrade to recover.
- Presigned URLs are replayable bearer capabilities until expiry; issuance counters are not hard egress caps.
- Keep the bucket private and authorize URL issuance through NestJS ownership/role checks.
- Preserve existing media ownership, validation, staging, quota, retention, deletion-fencing, and recovery semantics unless the owner approves a change.
- Never write secrets into documentation.

See [Media System specification](../features/07_media_system.md) and [The Opened](../The_Opened.md).
