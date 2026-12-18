# The Ongoing

**Updated at:** 18 December 2026  
**Version:** 1.2  
**Documented by:** The Grand Prophet

## Current major phase
Neon Object Storage provider migration: complete the provider-neutral storage boundary, Neon adapter, safe read delivery, transfer accounting, isolated live QA, and a justified production rollout path without violating the no-payment-method policy.

## Current sub-phase
**N2–N8 implementation review — ACTIVE.** N1 audit is merged. PR #119 is the active implementation review artifact, stacked on the N1 audit branch and awaiting correction of owner review findings.

## Scope
- Keep provider credentials server-side and fail closed on partial configuration.
- Preserve media ownership, authorization, validation, quota, and deletion semantics.
- Keep private user media private; cache only media that is explicitly public and versioned.
- Enforce the internal 1.5 GiB UTC-month media transfer cap while preserving headroom for Neon Postgres and Functions traffic.
- Do not assume the Free plan permits a second bucket until the Neon Console confirms it without billing changes.

## Next steps
1. Correct read-grant replay, browser caching, reservation refunds, and actual-byte reconciliation.
2. Add a brief cache for published-system grant issuance to reduce public endpoint database writes.
3. Confirm ACTIVE MediaAsset count using the production database before deciding whether N7 is necessary.
4. Complete N6 only against a separate private test bucket; a skipped workflow is not a pass.
5. Reconcile retired R2 files and align technical documentation with AI_Guide.
6. Run required CI and browser tests on the exact final PR head; report any browser/live QA that remains unrun.
7. Keep production rollout gated until N6, backup, Render configuration, and any justified inventory prerequisites are verified.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for media behavior, and [Neon Object Storage Architecture](technical/04_neon_storage_n2_n8_implementation.md) for provider design and operational requirements.

## Open pull requests
- [PR #119](https://github.com/struczentv-hash/lexigraph-beta/pull/119) — N2–N8 implementation and review corrections. Do not merge until the exact final head passes CI and remaining live/browser QA limitations are clearly recorded.

## Changed History
- **1.2 — 18 December 2026:** Advanced current context from the merged N1 audit to the N2–N8 implementation review; recorded required review corrections and production verification gates.
