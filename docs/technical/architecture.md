# Lexigraph Technical Architecture

## 1. System shape

Lexigraph is a TypeScript modular monolith with a React frontend and a NestJS API. Domain rules, authorization, persistence, background processing, and provider integrations remain inside explicit application modules rather than separate microservices.

The current application stack is:

| Area | Current implementation |
|---|---|
| Frontend | React, TypeScript, Vite |
| Graph renderer | React with inline SVG |
| Backend | NestJS, TypeScript |
| Persistence | PostgreSQL through Prisma ORM and Prisma Migrate |
| Database hosting | Neon |
| Object storage | Neon Object Storage through an S3-compatible adapter |
| Frontend hosting | Cloudflare Workers Static Assets |
| Backend hosting | Render |
| Source control and CI | GitHub |

The production frontend hosting target is Cloudflare Workers Static Assets. Cloudflare Pages is not the production hosting target. R2 is not the active media provider.

## 2. Application boundaries

### Frontend

The frontend owns presentation and interaction:
- Account setup, sign-in, session refresh, and role-aware navigation.
- Workspace selection and Workspace-scoped page state.
- Vocabulary, import, Vocabulary Pack, graph, media, appearance, and Admin interfaces.
- Graph rendering, spatial interaction, local simulation state, and camera interaction.
- Readiness presentation and the isolated Admin Review Mode simulation.

The frontend is not an authorization boundary. IDs, selected Workspace state, hidden navigation, and client-side role checks never grant access to another account's data or Admin operations.

### Backend

The NestJS API owns:
- Authentication, session lifecycle, role checks, and account management.
- Canonical vocabulary records and semantic relationship invariants.
- Workspace ownership, membership, graph projection, and spatial persistence.
- TSV import preview/commit and Vocabulary Pack delegation.
- Media authorization, upload verification, transfer accounting, publication, and deletion.
- API readiness classification and Admin Diagnostic PIN verification.
- AI job queue state and validation of any AI-produced proposal.

Every user-owned operation is checked against the authenticated account on the server. Database constraints and triggers reinforce invariants that must hold even when writes do not originate from the browser.

### Persistence and providers

Prisma models and migrations define the relational persistence layer. PostgreSQL remains the source of truth for canonical vocabulary, Workspace membership, media metadata, audit records, and presentation persistence.

Neon Object Storage holds media binaries. The API keeps signing credentials server-side and mediates authorization and metered media reads.

## 3. Canonical vocabulary and Workspace architecture

Each User owns one canonical Personal Word Database. A WordProfile represents one lexical item and may contain multiple SenseNodes; different parts of speech do not automatically create separate WordProfiles.

Every User has one Default Workspace, referenced by User.defaultWorkspaceId, and may own additional Workspaces. Workspaces organize references to canonical records; they do not clone WordProfiles, SenseNodes, Bonds, or Clusters.

Workspace membership supports ALL and CUSTOM sense inclusion. Graph projection filters canonical records by Workspace membership without rewriting canonical relationships. Cluster membership remains shared canonical data, so editing a Cluster can affect every Workspace that includes the affected senses.

See [Workspace](workspace.md) and [Database Schema](database_schema.md).

## 4. Core application modules

The repository currently contains application modules for:
- Authentication and account lifecycle.
- WordProfiles, SenseNodes, examples, Wordform Bonds, Meaning Bonds, Clusters, and ChangeHistory.
- Workspace management, graph projection, spatial layout, and persistent graph camera.
- TSV import batches and curated Vocabulary Packs.
- Media assets, storage adapter, background preferences, read grants, and deletion jobs.
- Backend health/readiness and Admin Diagnostic configuration, PIN verification, and audit events.
- AI proposals, jobs, queue controls, and domain validation.

These are cohesive modules within the same NestJS application.

## 5. AI integration boundary

The repository contains an AI job queue and a server-side Gemini integration path for import analysis. Gemini remains disabled unless the owner explicitly enables it after verifying free-tier and billing safety. No paid fallback, automatic upgrade, or payment-required service is permitted.

AI output is untrusted proposal data. The backend validates ownership, canonical identity, supported relationship types, and domain invariants before any activation. AI does not receive direct unrestricted write access to canonical records.

## 6. Runtime health and readiness

The API exposes two distinct endpoints:

- GET /api/health is a liveness check. It reports whether the NestJS process is running and does not depend on PostgreSQL availability.
- GET /api/health/ready is a readiness check. It returns a structured READY response only when the database is reachable and the API lifecycle is ready. Temporary unavailability and explicit fatal initialization configuration errors are represented separately.

The frontend enters the application only after a valid READY response. See [Availability & Admin](availability-admin.md).

## 7. Security and ownership

- Roles are ADMIN and USER; the application supports one ADMIN account.
- User-owned records are authorized by the authenticated user ID.
- Workspace and spatial APIs verify Workspace ownership server-side.
- Composite foreign keys and SQL triggers enforce cross-record ownership and Workspace membership invariants.
- Public Admin PIN verification returns only a boolean result for an isolated UI simulation; it does not issue an account session, token, role, or API grant.
- Media credentials remain server-side. Private user media is not made public by object-key knowledge.

## 8. Cost and deployment constraints

The application is designed to remain within free-tier service limits where possible. No service may require a payment method, paid upgrade, automatic billing, pay-as-you-go usage, or paid AI fallback without explicit owner approval.

Production migration, data backfill, secret changes, provider provisioning, and deployment are separate operational actions. A repository change or successful CI run does not itself authorize those actions.

## 9. Related technical documents

- [Database Schema](database_schema.md)
- [Workspace](workspace.md)
- [Spatial Graph](spatial-graph.md)
- [Availability & Admin](availability-admin.md)
- [Media Storage](media-storage.md)
- [UI](ui.md)
