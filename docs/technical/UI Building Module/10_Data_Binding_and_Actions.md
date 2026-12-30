# 10 — Data Binding and Actions

**Status:** Owner-approved source boundaries; detailed typed registries remain an engineering contract  
**Documented by:** The Grand Prophet

## 1. Purpose

Data Binding lets supported Components display data from approved Lexigraph capabilities and approved external sources. Actions let Admin configure supported interactions and workflows using a typed, system-managed registry.

Building Mode is not an unrestricted programming or API console. Admin does not need to write JavaScript to configure supported behavior.

## 2. Data Binding source categories

### 2.1 Lexigraph system-approved data

Components may bind to data exposed by Lexigraph through explicitly approved, typed data contracts. Examples may include permitted User profile fields, Workspace information, vocabulary records, Graph data and application settings.

These examples do not automatically authorize every field or endpoint. Each source must be explicitly exposed, and the backend's existing ownership, role and domain authorization rules remain authoritative. A User may only receive data that the User is entitled to access.

### 2.2 Approved external sources

V1 may use external data sources only when those sources have been registered and approved by the system.

- Admin may select/configure an approved source through its supported contract.
- Admin may not enter an arbitrary URL and cause the application to fetch it.
- External-source credentials must remain server-side and must never be exposed to Page content or the browser.
- External integrations must respect authorization, validation, rate/resource limits, timeout, error handling and the project's free-tier/no-paid-service constraints.
- A source is not available merely because it is technically reachable; it must be explicitly approved.

## 3. Prohibited Data Binding behavior

- arbitrary URLs or unrestricted HTTP requests;
- arbitrary JavaScript or executable snippets;
- raw SQL or direct database access;
- bypassing ownership, role checks or domain invariants;
- exposing secrets or privileged server configuration to the frontend;
- automatically exposing an entire controller or database model without field-level review.

## 4. Typed Action Registry

Actions are selected from a system-managed, typed registry. Each registered Action must declare its stable identifier, inputs, outputs, permitted roles, validation, side-effect classification, failure behavior and Preview behavior.

Candidate action families include navigation, opening supported surfaces, changing supported UI State, approved API operations and form submission. These categories do not imply that every action is already implemented.

Admin does not write JavaScript. If a needed operation is not available, the owner may describe the desired function and request/assign a stable identifier (for example, `A019`). Engineering then designs, implements, tests and registers that Action. The identifier is a registry reference, not executable code.

## 5. Binding and Action contract

Before an API, external source or Action is exposed to Building Mode, its contract must specify:
- stable identifier and version;
- permitted roles;
- input schema and validation;
- output schema;
- ownership/Workspace scoping;
- pagination and resource limits where relevant;
- error model;
- side-effect classification;
- Preview behavior;
- compatibility and deprecation policy.

The exact allowlist must be built from inspected existing Lexigraph APIs and individually approved external sources. Do not invent endpoints or expose an entire controller automatically.

## 6. Action execution safety

- Backend authorization is mandatory for every protected operation.
- Validate action inputs server-side.
- Never trust client-supplied role, ownership or permission claims.
- Avoid duplicate mutation when an action result is uncertain.
- Define ordering and stop/continue behavior for Composite Actions.
- Do not execute actions from untrusted Page content outside the supported runtime.
- Log security-relevant failures without logging secrets or sensitive payloads.

## 7. Preview safety

Preview must not accidentally mutate real user data. For each Action, specify whether Preview simulates it, disables it, runs against an isolated test context, or permits a read-only operation. No real mutation should be performed in Preview unless a separate explicit safe test mechanism is designed and approved.

## 8. Remaining engineering work

The owner has decided the source categories and registry direction. The exact system-data field allowlist, approved external-source catalogue, endpoint contracts, Action inventory and runtime implementation remain engineering work and must be reviewed against current APIs and security constraints.


## 9. Initial implementation status — PR #176

The initial registry currently exposes:
- `A001` — navigate to a published Page by validated internal slug; Preview simulates/disables execution and the published renderer performs only this registered navigation action.
- `D001` — read the current Page title.
- `D002` — read the current Page slug.

Page content validation rejects unknown Action IDs and unapproved Data Binding IDs. This is intentionally a narrow initial allowlist, not completion of the full Action Registry or all Lexigraph Data Binding sources. Additional Actions and data fields must be derived from inspected, authorized existing contracts and tested for role/ownership scope before registration.

## 10. PR #178 Action and Data Binding validation

- Data Binding references resolve only through the system-managed registry; output types must be compatible with target Property types.
- A001 navigation targets must resolve to an already-published Page during Draft save and Publish. Published runtime navigates only through the internal `/p/:slug` route.
- Preview does not execute production mutations. No arbitrary JavaScript, SQL, external URL, or HTTP source is accepted.
- Backend registry and authorization checks remain authoritative; client-provided role or ownership claims are not trusted.

The editor fetches Action and Data Binding choices from the backend registry at runtime. Client-side option lists are not an authorization boundary; backend allowlist, role checks, typed Property compatibility, and published-target checks remain authoritative.
