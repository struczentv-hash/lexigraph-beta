# 10 — Data Binding and Actions

**Status:** Guardrails approved; detailed registry and contracts open  
**Documented by:** The Grand Prophet

## 1. Purpose

Data Binding lets supported Components display data from existing Lexigraph capabilities. Actions let Admin configure supported interactions and workflows using approved application operations.

These capabilities make Building Mode composable, but they must not become an unrestricted programming or API console.

## 2. Binding and API boundaries

Approved baseline:
- components may receive data from approved APIs;
- bindings may combine approved data for presentation;
- conditional visibility may depend on supported data/state;
- configured actions may invoke approved operations;
- backend authorization and domain validation remain authoritative.

Prohibited:
- arbitrary JavaScript or executable snippets;
- arbitrary API URLs or unrestricted HTTP requests;
- raw SQL or direct database access;
- bypassing ownership, role checks or domain invariants;
- exposing secrets or privileged server configuration to the frontend.

## 3. Action Registry — candidate taxonomy

The following categories are a candidate organization for supported actions, not a finalized complete registry:

- **Navigate:** navigate to an approved Page or route.
- **Open Modal:** open an approved dialog/surface if such a host capability is provided.
- **Toggle:** change a supported local/UI state.
- **API Action:** invoke a specific allowlisted backend operation.
- **Form Submission:** validate and submit supported input values.
- **Conditional Action:** choose among approved actions based on supported conditions.
- **Composite Action:** execute an ordered or conditional composition of approved actions.

Each concrete action must declare its inputs, outputs, permissions, failure behavior and whether it is safe in Preview.

## 4. Example workflow

A conceptual Button workflow may be:

1. Validate Form.
2. Call an approved API operation.
3. Show a success message.
4. Refresh the Word List.

This is an explanatory composition example, not a promise that these exact actions or endpoint contracts are already implemented.

## 5. Data Binding contract

Before an API or binding is exposed to Building Mode, its contract must specify:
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

The exact allowlist must be created from inspected, existing Lexigraph APIs. Do not invent endpoints or expose an entire controller automatically.

## 6. Action execution safety

- Backend authorization is mandatory for every protected operation.
- Validate action inputs server-side.
- Never trust client-supplied role, ownership or permission claims.
- Avoid duplicate mutation when an action result is uncertain.
- Define ordering and stop/continue behavior for Composite Actions.
- Do not execute actions from untrusted Page content outside the supported runtime.
- Log security-relevant failures without logging secrets or sensitive payloads.

## 7. Preview safety

Preview must not accidentally mutate real user data. For each action, specify whether Preview:
- simulates the action;
- disables the action;
- runs against an isolated test context;
- permits a read-only operation.

No real mutation should be performed in Preview unless a separate explicit safe test mechanism is designed and approved.

## 8. Open questions

- Exact existing APIs suitable for allowlisting.
- Binding expression syntax and type system.
- Supported data transformations and their limits.
- Action registry inventory and versioning.
- Composite Action ordering, branching, retries and failure handling.
- Permission model for Pages that display user-specific data.
- Preview execution/simulation policy.
