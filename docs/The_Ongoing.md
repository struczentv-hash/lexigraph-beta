# The Ongoing

**Updated at:** 17 December 2026  
**Vers:** 1.1  
**Documented by:** The Grand Prophet

## Current major phase
Media System provider migration: replace the unconfigured R2-specific storage path with the owner-selected Neon Object Storage provider without changing approved media semantics or violating the no-payment-method policy.

## Current sub-phase
**N1 — Pre-implementation audit: COMPLETE.** The audit is recorded in [Neon Storage Adapter Audit](technical/03_neon_storage_adapter_audit.md). The next phase is N2 — provider-neutral storage abstraction.

## Scope
- Inventory PUT, GET, DELETE, and ListObjectsV2; HEAD and server-side COPY are not implemented. Verification uses bounded GET; system-library promotion uses GET → verify/sanitize → PUT.
- Trace dependencies through MediaService, quotas, reservations, deletion queue, account purge/recovery, and rollout tooling.
- Define Neon endpoint, region, path-style signing, private access, and transfer-limit requirements.
- Preserve existing user-visible media behavior and database semantics.

## Next steps
1. Resolve owner-side verification tasks in [The Opened](The_Opened.md).
2. N1 audit is complete; see the audit report linked above.
3. Implement N2 provider-neutral storage abstraction, retaining the unconfigured R2 adapter as a legacy implementation.
4. Proceed through N3–N7 in separate, sequential PRs; use bounded server-mediated reads and durable egress accounting before enabling Neon media delivery.
5. Complete live integration only against an isolated non-production Neon bucket.
6. N8 production rollout requires separate explicit approval. Implement one PR at a time, run CI on the exact final PR head, and wait for owner merge before starting the next PR.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for provider/transfer requirements, and [The Opened](The_Opened.md) for outstanding verification and operational gates.

## Open pull requests
PR #118 is the current N1 audit documentation review artifact; the owner performs the merge. No subsequent phase PR should be opened until this PR is merged.


## Changed History

- **1.1 — 17 December 2026:** Completed N1 repository audit, recorded the Neon adapter constraints and egress risks, authorized sequential N1–N7 implementation, and advanced the next phase to N2. N8 remains separately approval-gated.
