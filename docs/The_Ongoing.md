# The Ongoing

**Updated at:** 29 December 2026  
**Current main:** `1cd15e8772e88c91174a5ea430caaa72a72d033f`  
**Documented by:** The Grand Prophet

## Active workstream

**PR #170 — documentation consolidation.** Continue on the existing branch `docs/ui-building-module-phase-a`. The PR combines the UI Building Module Phase A documentation baseline with the requested docs/technical reorganization. Keep it documentation-only and wait for owner review; do not merge.

## Current design work

The next UI Building Module milestone after Phase A documentation review is Phase B — Building Workspace. Phase B has not been authorized.

The following Building Mode questions remain open and must not be silently decided:
- Whether Unlisted Pages are reachable by direct URL, or merely omitted from Navigation.
- Page-level access rules beyond the Navigation/Link/Unlisted exposure setting.
- Exact responsive breakpoints and per-component overrides.
- API/data-binding and Action Registry allowlists.
- System Page customization and protected-operation limits.
- Concurrent Draft editing and atomic Publish activation.

The authoritative design baseline is [UI Building Module](Technical/UI%20Building%20Module/README.md).

## Current operational gates

- Production migrations/backfills for the Workspace, spatial camera, Admin Diagnostic, and media changes remain separately approval-gated; do not infer deployment from merged code or CI.
- The production Admin Diagnostic PIN pepper, Render environment, production migration, backup/rollback readiness, Neon live QA, and production deployment have not been authorized by this documentation PR.
- Physical-device and additional-browser acceptance for spatial navigation and availability UI remain separate from automated Chromium viewport tests.
- No production data operation, secret change, resource provisioning, or deployment is part of PR #170.

## Binding constraints

- One canonical vocabulary database per User. Workspaces reference canonical records and never duplicate them.
- ALL includes current and future senses; CUSTOM includes explicitly selected senses only.
- Cluster membership is shared canonical data; warn about global effects when editing.
- TSV Import requires preview and explicit commit. Never fabricate Vietnamese meanings or silently overwrite user corrections.
- Gemini remains disabled unless explicitly approved; no paid fallback.
- Prefer free services. No mandatory payment card, automatic billing, pay-as-you-go, paid upgrade, or Cloudflare R2.
- Work on one PR at a time. Documentation first, implementation second. Never claim unverified CI, merge, deployment, or production testing.

## Current technical source of truth

See the [technical documentation index](technical/README.md). Historical hotfix and audit snapshots are retained in docs/archive/ and are not current specifications.
