# The Ongoing

**Updated at:** 29 December 2026  
**Current main:** `1cd15e8772e88c91174a5ea430caaa72a72d033f`  
**Documented by:** The Grand Prophet

## Active workstream

**PR #170 — Documentation consolidation (existing review branch).** The branch `docs/ui-building-module-phase-a` is the single active PR. Its scope now includes the UI Building Module Phase A documentation baseline and the requested docs/technical reorganization. This remains documentation-only. No source code, Prisma schema, migration, production data operation, secret change, or deployment is authorized.

## Current product milestones

- **Lexigraph 2.0 A–G:** implemented and merged. The canonical Personal Word Database, Default Workspace, additional Workspaces, ALL/CUSTOM membership, TSV import, Vocabulary Packs, and integration acceptance are in the repository. Production migration/backfill and deployment remain separately approval-gated.
- **Spatial Graph:** Workspace-scoped Node/Cluster positions and the separate WorkspaceGraphCamera are implemented. Camera navigation, drag propagation, and post-release spring tuning are merged. Physical-device acceptance and production migration/deployment are not claimed.
- **Backend Availability & Admin Diagnostics:** readiness, Cold Start, Runtime Recovery, availability animation, PIN security, Review Mode, and Admin Custom Configuration are implemented and merged. The availability gear keeps rotating in all non-READY states, including under reduced-motion preference; READY is static and ERROR rotates faster.
- **UI Rework 2.0.1:** approved Vocabulary and Graph refinements are merged. The current UI contract is consolidated in docs/technical/ui.md.

## UI Building Module

The owner-approved Building Mode is ADMIN-only at Admin → Custom Configuration → Building Mode. Admin-created Pages are official Lexigraph Pages. The product baseline, selected V1 component inventory, reusable-component behavior, editor model, responsive preview, Draft/Preview, approved Actions, Publish, immutable versions, and rollback are documented in docs/Technical/UI Building Module/.

Phase A is documentation and architecture review only. Phase B implementation has not been authorized. Open design questions include Unlisted direct-URL access, Page-level access rules, System Page customization limits, exact breakpoints, Action/API allowlists, concurrent Draft editing, and atomic Publish activation.

## Binding constraints

- One canonical vocabulary database per User; Workspaces reference canonical records and never duplicate them.
- Cluster membership is shared canonical data; warn about global effects when editing.
- TSV Import requires preview and explicit commit. Never fabricate Vietnamese meanings or silently overwrite user corrections.
- Gemini remains disabled until explicitly approved; no paid fallback.
- Prefer free services. No mandatory payment card, automatic billing, pay-as-you-go, paid upgrade, or Cloudflare R2.
- Production migration, data backfill, secrets, provider changes, merge, and deployment require their respective explicit owner approvals.
- Work on one PR at a time. Documentation first, implementation second. Never claim unverified CI, merge, deployment, or production testing.

## Current technical map

See docs/technical/README.md for the current technical source of truth. Historical hotfix and audit snapshots are kept under docs/archive/ and are not current specifications.
