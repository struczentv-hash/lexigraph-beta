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
- **2026-12-17 — Neon Object Storage selected.** Neon Object Storage is the media provider under the no-payment-method policy. The provider-neutral adapter and Neon implementation were merged in PR #119. The owner configured the Neon production API environment and reported a successful Render API deployment on 2026-12-23; credentials remain server-side and must never be recorded here. This does not authorize production media migration/cutover or bypass the guarded rollout prerequisites. Authoritative specification: [Media System](features/07_media_system.md).
- **2026-12-17 — Neon transition implementation N1–N7 authorized.** Proceed through audit, abstraction, adapter, media operations, quota/egress safeguards, isolated integration tests, and migration-readiness work in sequential PRs; require CI on each exact final PR head. N8 production rollout remains subject to separate explicit approval. Authoritative roadmap: [Media System N1–N8](roadmap/04_media-system.md#provider-transition-roadmap-n1n8).

## Planned

- **2026-12-12 — End-user Guide.** The owner will author and maintain the step-by-step end-user Guide personally. The Guide Content / Guide Renderer / Guide UI separation, Markdown as a candidate source, and undecided schema are documented in the [UI Rework roadmap](roadmap/03_ui-rework.md).
- **Date unknown — Similarity benchmark.** Run the offline 60-example Similarity benchmark when the owner has a laptop available. Tracking: [The Opened](The_Opened.md).
- **Date unknown — Phase 2.7.** Phase 2.7 is not approved. Do not begin it without the owner's explicit approval. See [Phase 2 roadmap](roadmap/02_phase-2_core-engines.md).

## Prohibited or awaiting approval

- **2026-12-17 — Cloudflare R2 activation prohibited.** Do not activate or provision Cloudflare R2. Authoritative specification: [Media System](features/07_media_system.md).
- **Date unknown — Production operations require separate approval.** No production migrations, production credential changes, resource provisioning, data migration, or deployment without explicit approval. Working rule: [AI Guide](AI_Guide.md).
- **2026-12-23 — Neon API deployment checkpoint.** The owner reported that Render successfully deployed after configuring the Neon storage environment. This is an API deployment checkpoint only; isolated N6 live QA, N7 production inventory, rendered browser acceptance, and the guarded production media rollout remain separate gates. See [Media System roadmap](roadmap/04_media-system.md).
