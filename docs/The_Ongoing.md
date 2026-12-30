# The Ongoing

**Updated at:** 30 December 2026  
**Current main at documentation-hotfix start:** `f02205489c5cea79742febf4de378014b01321b6`  
**Documented by:** The Grand Prophet

## Active workstream

**UI Building Module — C–D owner-decision documentation hotfix.**

Phase B was implemented and merged through PR #171 at `887a5e1af9ee49eaee7ee0c0219aa2cf85364428`. Exact-head GitHub Actions run #2915 completed successfully for both required jobs. This verifies CI, not production deployment or production testing.

The owner has authorized work on Phases C, D and E. Delivery remains sequential and documentation-first, with one PR at a time:

1. Record the newly resolved Phase C and D owner decisions in the authoritative specifications.
2. Reconcile stale reusable-component, State, Data Binding, autosave, offline recovery and Preview wording.
3. Preserve remaining OPEN items for property schemas, State persistence and editor interactions.
4. Submit this documentation-only hotfix for owner review.
5. Any follow-up implementation remains a separate task and approval; no production deployment is included.

## Phase B verified baseline

- ADMIN-only Building Mode entry under Admin → Custom Configuration.
- Three Building Mode destinations: Create new draft, Draft, and Edit mode.
- Editor shell: 56px toolbar, 300px left sidebar, flexible Canvas, 320px Properties Panel.
- Layers/Components tabs, central Canvas and Content/Style/Advanced/Interactions Properties tabs.
- Desktop/Tablet/Mobile viewport controls, 1440×900 Page frame and #FFFFFF default Page background.
- Phase B deliberately leaves component authoring to C, Draft persistence/lifecycle to D, and actual Edit mode Access/UI mutation gated by unresolved security policies.

## Phase C — Component System

Authorized scope:
- The selected 19 V1 component types; do not expand the inventory.
- Component Instance identity, Draft-scoped IDs and non-executable Notes.
- Component hierarchy, nesting, selection, editing operations and group operations.
- Reusable Definitions, independent snapshot Instances, Custom Variations, permanent parent deletion and typed Actions.
- Unified State System with built-in and Admin-defined custom States; typed Action Registry.
- Typed validation, accessibility, resource limits and circular reusable dependency prevention.

Implementation blockers requiring explicit contract resolution before affected code:
- OPEN-037: component property schemas/defaults; OPEN-039: configured State versus transient runtime State persistence boundary.
- OPEN-041–044: independent sidebar state, Canvas navigation/shortcuts, nested multi-select boundaries, and selection lifecycle.
- Data Binding source boundaries and the typed Action Registry direction are owner-approved in technical document 10. Exact field/source/action allowlists remain engineering work; arbitrary API access, JavaScript and raw SQL remain prohibited.

## Phase D — Draft & Preview

Authorized scope:
- One recoverable current Draft per Page unless a later owner decision changes the model.
- Autosave, confirmed save status, retry and recovery.
- Live Preview and Full Preview, responsive viewport preview.
- Draft/Page validation feedback and safe Preview action isolation.

Implementation blockers:
- These decisions are now resolved: 800 ms autosave debounce and save states; offline editing with revision-checked recovery; Live Preview uses current editor state and Full Preview uses the latest server-confirmed Draft.
- Concurrent editing and mutating-action Preview policies must remain explicitly constrained; do not infer unsupported behavior.

## Phase E — Global Publishing

Authorized scope:
- Server-side ADMIN authorization and complete validation before publication.
- Immutable Published Version snapshots.
- Global activation of a successful Publish.
- Failure isolation: a failed Publish must leave the currently active version unchanged.
- Protect the active Published Version.

Technical contract required before implementation:
- Define Page/Draft/Published Version persistence and references.
- Define atomic activation and transaction/failure-recovery semantics against the actual Neon PostgreSQL/Prisma stack.
- Define asset/reference snapshot integrity and how the renderer resolves the active Published Version.
- Keep rollback/version-history UI and lifecycle in Phase F unless required minimal foundations are explicitly specified for E.
- Do not expose incomplete Draft content to Users or allow USER Publish API access.

## Current technical source of truth

- [UI Building Module README](technical/UI%20Building%20Module/README.md)
- [Roadmap](roadmap/08_ui-building-module.md)
- [Component System](technical/UI%20Building%20Module/03_Component_System.md)
- [Component Library V1](technical/UI%20Building%20Module/04_Component_Library_V1.md)
- [Reusable Components](technical/UI%20Building%20Module/05_Reusable_Components.md)
- [Properties and States](technical/UI%20Building%20Module/06_Properties_and_States.md)
- [Draft and Preview](technical/UI%20Building%20Module/09_Draft_and_Preview.md)
- [Data Binding and Actions](technical/UI%20Building%20Module/10_Data_Binding_and_Actions.md)
- [Publishing and Rollback](technical/UI%20Building%20Module/11_Publishing_and_Rollback.md)
- [Security and Validation](technical/UI%20Building%20Module/12_Security_and_Validation.md)
- [Unresolved decisions](The_Opened.md)

## Binding project and release constraints

- ADMIN authorization must be enforced by the backend, not merely by hiding UI.
- No arbitrary JavaScript, unrestricted API/HTTP access, raw SQL, or bypass of existing domain authorization.
- Draft/editor/Preview operations must not mutate active Published Pages or canonical vocabulary data.
- Preserve all existing user data; use transactions and test ownership/authorization boundaries.
- No production migration, production data operation, secret/configuration change or deployment without separate explicit owner approval.
- Work on one PR at a time. Documentation first. Exact-head CI must pass.
- Gemini remains disabled unless separately approved; no paid fallback or paid infrastructure.
- No merge without explicit owner approval.


## Direct implementation update — 30 December 2026

Owner requested implementation of C–D–E immediately without a pre-implementation documentation gate. PR #172 now contains the first implementation slice. Exact-head CI passed on dd9c8f15f0c271bafce8385f8b642fede4a0c896. Remaining acceptance gaps are tracked in PR #172; do not mark C, D or E fully complete yet. No merge or production deployment.


## Active implementation — PR #173

Owner authorized Phases F and G. PR #173 implements:
- Published Version history and version detail APIs, Admin history UI, and append-only Publish/Rollback activation audit events.
- Serializable rollback with an optimistic active-version guard. Rollback only changes the active version pointer; it does not rewrite snapshots or the current Draft.
- Internal Page Link target selection for published Pages with PAGE_LINK exposure, resolved through the existing published-page route.

Phase G is not fully accepted: global Navigation ordering/grouping/role visibility, Unlisted direct-access policy, System Page protection matrix, and full C–E-to-G end-to-end acceptance remain gated by unresolved owner decisions and earlier phase gaps. No production migration or deployment has been run. Exact-head Lexigraph CI passed on `4a37242bfde33f5f52267bdbd80a6fe55c4f1dc6` (push run #3017 and PR run #3018; both required jobs succeeded). PR #173 was merged into main at `f02205489c5cea79742febf4de378014b01321b6`. Its merge does not establish production deployment or production testing.


## Current continuation — PR #173

- `main` was verified at `b4a62eb3e178f579c14292e742c2b533a65a546e` (PR #172 merge).
- PR #173 was merged into `main` at `f02205489c5cea79742febf4de378014b01321b6`. Its exact-head CI passed; this does not establish production deployment or production testing.
- Owner has clarified that Pages are internal Lexigraph application Pages, rendered on the existing project domain and within the existing app shell.
- Owner-approved Navigation Trigger model: independent from Page; Admin creates a Trigger only after its target Page has an active Published Version; Admin sets its label, published Page target and Main Navigation order; removing a Trigger does not delete/unpublish the Page. Page Link components remain separate.
- This continuation updates PR #173 documentation first, then implements the trigger lifecycle and app-shell navigation. Grouping, role visibility, nested navigation and other Trigger locations remain out of scope. No merge or deployment is authorized.


## Documentation hotfix — C–D owner decisions (30 December 2026)

The owner has now resolved the reusable Definition/Instance/Variation lifecycle, unified State model, Action Registry direction, Data Binding source boundary, offline editing, Live/Full Preview source-of-truth, autosave/recovery safeguards and validation feedback. See [Owner Decisions](Owner_Decisions.md) and the authoritative technical documents 05, 06, 09 and 10. OPEN-032–036, OPEN-038 and OPEN-045–047 are resolved and removed. OPEN-037, OPEN-039 and OPEN-040–044 remain open. This hotfix changes documentation only; it does not implement the newly specified behavior.
