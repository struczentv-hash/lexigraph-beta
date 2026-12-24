# Owner Decisions

This index records decisions explicitly stated or approved by the owner. Detailed semantics live in one authoritative document and are linked below. Use **date unknown** where the source record does not establish the decision date; do not substitute the documentation-restructure date.

## Approved

- **Date unknown — Single-ADMIN invariant.** Exactly one ADMIN account may exist; normal account creation is USER-only, and the sole ADMIN cannot be deleted or demoted. Authoritative specification: [Technical Architecture — Account model](technical/01_architecture.md#4-account-model).
- **Date unknown — Production frontend hosting.** Production uses one Cloudflare Workers Static Assets Worker. Do not redirect this project to Cloudflare Pages. Authoritative specification: [Technical Architecture — approved technology choices and deployment boundary](technical/01_architecture.md#2-approved-technology-choices).
- **Date unknown — Gemini disabled / AI provider restrictions.** Production Gemini remains disabled until the owner explicitly changes that decision and free-tier/billing safety is verified. No Ollama, paid AI provider, paid fallback, or automatic paid usage. Authoritative specification: [Technical Architecture — AI integration and zero-cost protection](technical/01_architecture.md#7-ai-integration-and-proposal-lifecycle).
- **2026-12-12 — Gemini default model compatibility setting.** Backend default is `gemini-3.5-flash-lite`; server-side `GEMINI_MODEL` may override it. This setting does not enable Gemini or establish free-tier eligibility. Authoritative specification: [Technical Architecture — AI integration](technical/01_architecture.md#7-ai-integration-and-proposal-lifecycle).
- **2026-12-12 — UI Rework decisions.** The owner confirmed the UI Rework scope and its named options, including Graph Focus Mode Option A, Bond Management Option B, and Background Scope C. The full approved UI decisions and detailed behavior are maintained only in the [UI Rework roadmap](roadmap/03_ui-rework.md).
- **2026-12-16 — Media panel-key policy A.** Only `page-content` and `content-card` are valid panel keys; arbitrary/custom panel keys are rejected. Authoritative specification: [Media System — object-key namespaces and cleanup timing](features/07_media_system.md#3-object-key-namespaces-and-cleanup-timing).
- **2026-12-17 — No-payment-method policy.** Do not use services requiring a payment method, pay-as-you-go billing, automatic upgrades, paid overage, or paid add-ons. Free-tier limits must fail closed. Authoritative specification: [Media System — storage-provider selection](features/07_media_system.md#11-storage-provider-selection).
- **2026-12-17 — Neon Object Storage selected.** Neon Object Storage is the media provider under the no-payment-method policy. The provider-neutral adapter and Neon implementation are implemented; the owner configured the production API environment and later accepted the deployed Media System phase on 2026-12-24. Credentials remain server-side and must never be recorded here. The later phase-closure decision is recorded below. Authoritative specification: [Media System](features/07_media_system.md).
- **2026-12-17 — Neon transition implementation N1–N7 authorized.** Proceed through audit, abstraction, adapter, media operations, quota/egress safeguards, isolated integration tests, and migration-readiness work in sequential PRs; require CI on each exact final PR head. N8 production rollout remains subject to separate explicit approval. Authoritative roadmap: [Media System N1–N8](roadmap/04_media-system.md#provider-transition-roadmap-n1n8).
- **2026-12-24 — Media System phase closure accepted.** The owner declared the major Media System phase complete after testing the official production website and reporting no remaining bugs. PR #121's Graph background and ADMIN User Management avatar fixes are merged and deployed. This closes the owner-accepted product phase; it does not claim that the separate Neon live-QA workflow or read-only ACTIVE MediaAsset inventory was executed. Authoritative record: [Media System Roadmap](roadmap/04_media-system.md).

## Planned

- **2026-12-12 — End-user Guide.** The owner will author and maintain the step-by-step end-user Guide personally. The Guide Content / Guide Renderer / Guide UI separation, Markdown as a candidate source, and undecided schema are documented in the [UI Rework roadmap](roadmap/03_ui-rework.md).
- **Date unknown — Similarity benchmark.** Run the offline 60-example Similarity benchmark when the owner has a laptop available. Tracking: [The Opened](The_Opened.md).
- **Date unknown — Phase 2.7.** Phase 2.7 is not approved. Do not begin it without the owner's explicit approval. See [Phase 2 roadmap](roadmap/02_phase-2_core-engines.md).

## Prohibited or awaiting approval

- **2026-12-17 — Cloudflare R2 activation prohibited.** Do not activate or provision Cloudflare R2. Authoritative specification: [Media System](features/07_media_system.md).
- **Date unknown — Production operations require separate approval.** No production migrations, production credential changes, resource provisioning, data migration, or deployment without explicit approval. Working rule: [AI Guide](AI_Guide.md).
- **2026-12-23 — Neon API deployment checkpoint (historical).** The owner-provided Render log confirmed the API deployment after Neon storage configuration. This checkpoint was superseded by the 2026-12-24 owner acceptance of the complete Media System phase; see the approved closure above and [Media System roadmap](roadmap/04_media-system.md).


## Lexigraph 2.0 — approved decisions (2026-12-24)

- **Default Workspace lifecycle.** Every User has exactly one automatically provisioned Default Workspace. Users may create additional Workspaces and rename any Workspace they own. The Default Workspace may be renamed but cannot be deleted while it remains the account default; each account must always retain exactly one. Deleting a non-default Workspace removes only its membership/settings and never canonical vocabulary.
- **Canonical Word Database.** Each User has one canonical Word Database; WordProfiles and SenseNodes are not duplicated per Workspace. One WordProfile spans all POS-specific senses of the same lexical item.
- **Multi-Workspace membership — Option C.** Adding a WordProfile to a Workspace includes all its SenseNodes by default (ALL); the user may customize the membership to a selected subset (CUSTOM). ALL includes future senses; CUSTOM does not silently include future senses. Removing Workspace membership never deletes canonical vocabulary.
- **Bulk import unknown words — Option A.** A valid unknown headword is created as a canonical WordProfile with its valid SenseNode(s) on explicit import commit, subject to preview, required-field validation, and duplicate resolution.
- **Curated Vocabulary Packs — Option 1.** Add to Workspace is the primary pack workflow. Existing canonical records are reused; missing valid records are created in the user's Word Database and referenced by Workspace membership.
- **Bulk import baseline.** TSV is the first supported format, with one row per SenseNode. Strict mapping works without Gemini; ambiguous matches require user review. No paid AI fallback is permitted.

Authoritative details and implementation boundaries: [Lexigraph 2.0 Architecture and Roadmap](roadmap/05_lexigraph-2.0.md). These approvals do not authorize production migrations, backfills, deployments, or Gemini activation.
