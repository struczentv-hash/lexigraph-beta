# The Ongoing

**Updated at:** 17 December 2026  
**Version:** 1.0  
**Documented by:** The Grand Prophet

## Current major phase
Media System provider migration: replace the unconfigured R2-specific storage path with the owner-selected Neon Object Storage provider without changing approved media semantics or violating the no-payment-method policy.

## Current sub-phase
**N1 — Pre-implementation audit.** The next task is a read-only audit of R2 dependencies and storage operations, followed by a provider-neutral interface plan. This documentation restructuring does not authorize adapter code.

## Scope
- Inventory presigned PUT/GET, HEAD/verification, DELETE, COPY/staging/finalization, LIST/orphan sweep, and provider-specific configuration.
- Trace dependencies through MediaService, quotas, reservations, deletion queue, account purge/recovery, and rollout tooling.
- Define Neon endpoint, region, path-style signing, private access, and transfer-limit requirements.
- Preserve existing user-visible media behavior and database semantics.

## Next steps
1. Resolve owner-side verification tasks in [The Opened](The_Opened.md).
2. Complete N1 audit and record findings in the Media System specification.
3. Propose the provider-neutral storage interface and Neon adapter.
4. Wait for explicit implementation approval before source changes.
5. Implement one PR at a time; run checks on the exact final PR head and wait for owner merge.

## Key constraints
See [Owner Decisions](Owner_Decisions.md) for binding approval and cost boundaries, [Media System](features/07_media_system.md) for provider/transfer requirements, and [The Opened](The_Opened.md) for outstanding verification and operational gates.

## Open pull requests
No other open PR is tracked as part of this phase. The documentation restructuring PR is the current review artifact; the owner performs the merge.
