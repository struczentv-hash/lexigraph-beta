# The Ongoing

**Updated at:** 30 December 2026  
**Current main:** `68beac14827a2aab7ba49efb4c2c6e34412cfa82`  
**Documented by:** The Grand Prophet

## Active workstream

**UI Building Module — Phase B: Building Workspace.** PR #170 was merged into `main` at `68beac14827a2aab7ba49efb4c2c6e34412cfa82`. Phase A documentation baseline is now on main. The owner has authorized Phase B implementation.

Current delivery sequence:
1. Phase B documentation/scope alignment.
2. Phase B Building Workspace implementation in a separate PR.
3. Exact-head CI and acceptance review.
4. Stop before merge or deployment pending owner approval.

## Phase B scope

- ADMIN-only Building Mode navigation under Admin → Custom Configuration → Building Mode.
- Three subnavigation destinations: **Create new draft**, **Draft**, and **Edit mode**.
- Building Editor shell: 56px top toolbar, 300px left sidebar, flexible Canvas, 320px Properties Panel.
- Layers/Components sidebar, Canvas workspace, Properties Panel and Desktop/Tablet/Mobile viewport controls.
- Canvas content frame baseline: 1440×900; default Page background: #FFFFFF.
- Laptop-first editor layout with responsive adaptation for smaller viewports.
- Keep Draft, Edit mode and Builder navigation distinct.

Phase B provides the workspace shell and navigation surfaces. Draft persistence/management behavior belongs to Phase D. Full component authoring/manipulation belongs to Phase C. Edit mode's actual Access/UI mutation rules remain subject to the existing unresolved access and System Page protection policies; Phase B must not bypass them.

## Current technical source of truth

- [Technical documentation index](technical/README.md)
- [UI Building Module README](technical/UI%20Building%20Module/README.md)
- [Building Workspace specification](technical/UI%20Building%20Module/08_Building_Workspace.md)
- [UI Building Module roadmap](roadmap/08_ui-building-module.md)
- Unresolved questions: [The Opened](The_Opened.md)

## Operational and security gates

- Building Mode is ADMIN-only; backend authorization remains mandatory.
- No arbitrary JavaScript, unrestricted API access, paid services, or Gemini activation.
- No production schema migration, production data operation, credential/configuration change, or deployment is included in Phase B.
- Do not mutate Published Pages from Draft/editor interactions.
- Do not implement Access/UI mutations in Edit mode until the relevant authorization, protected-page and access-policy contracts are resolved.
- Work on one PR at a time. Documentation first, implementation second.
- CI must pass on the exact final PR head. Never claim unverified tests, merge, deployment or production testing.

## Binding project constraints

- One canonical vocabulary database per User. Workspaces reference canonical records and never duplicate them.
- ALL includes current and future senses; CUSTOM includes explicitly selected senses only.
- Cluster membership is shared canonical data; warn about global effects when editing.
- TSV Import requires preview and explicit commit. Never fabricate Vietnamese meanings or silently overwrite user corrections.
- Gemini remains disabled unless explicitly approved; no paid fallback.
- Prefer free services. No mandatory payment card, automatic billing, pay-as-you-go, paid upgrade, or Cloudflare R2.
