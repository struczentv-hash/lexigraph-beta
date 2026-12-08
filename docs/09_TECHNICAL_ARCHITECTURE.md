# 09 — Technical Architecture

**Status:** APPROVED  
**Decision:** Initial architecture approved by the user on 08 December 2026.

This document records the approved technical direction. It is authoritative for implementation unless the user explicitly approves a revision.

## 1. Architecture style

**Modular Monolith**

Lexigraph is initially implemented as one cohesive application with clearly separated internal modules and boundaries. Do not split it into microservices without a new proposal and explicit approval.

The architecture should keep product/domain rules independent from UI rendering and AI-provider details.

## 2. Approved technology choices

| Area | Approved choice |
|---|---|
| Frontend | React + TypeScript + Vite |
| Graph visualization | Cytoscape.js |
| UI styling | CSS Modules or plain CSS |
| Backend | TypeScript API |
| Database | PostgreSQL |
| AI integration | Server-side AI API integration |
| Version control | GitHub |
| Frontend hosting | Netlify |

The approval does not select a specific backend framework, ORM, database migration tool, AI provider, or backend hosting provider. Those details must not be represented as already decided. Routine reversible choices may be made by engineering judgment; material trade-offs should be proposed.

## 3. High-level structure

The intended application flow is:

- React + TypeScript frontend
- TypeScript backend API
- Core domain engines and server-side AI integration
- PostgreSQL persistence

The frontend is responsible for user interaction and graph presentation. The backend owns application workflows, domain validation, persistence, and server-side AI communication.

## 4. Core modules

The backend application is organized around the following domain capabilities:

- **Wordform Engine** — evaluates Wordform Bonds between Word Profiles.
- **Similarity Engine** — evaluates Similarity relationships between Sense Nodes.
- **Antonym Engine** — evaluates Antonym relationships between Sense Nodes.
- **Cluster Engine** — manages semantic Clusters, membership, and hierarchy.
- **AI Integration** — sends analysis requests to an AI service and converts results into proposals for application-level validation.

These are logical modules within the Modular Monolith, not separate services.

## 5. AI proposal lifecycle

**APPROVED:** AI must not write arbitrary domain data directly.

The required lifecycle is:

1. AI analyzes a request and produces an AI Proposal.
2. The application validates the proposal against business rules and domain invariants.
3. Only a valid proposal may proceed through the approved activation process.
4. Changes and relevant decisions must remain traceable through history.

AI output is untrusted input. The backend, not the AI model, is responsible for enforcing invariants.

## 6. Core domain entities

The initial conceptual model includes:

- **WordProfile**
- **SenseNode**
- **MeaningBond**
- **WordformBond**
- **Cluster**
- **AIProposal**
- **ChangeHistory**

The model must preserve the distinction between Word Profiles and Sense Nodes. Meaning relationships connect Sense Nodes; Wordform Bonds connect Word Profiles; Cluster membership connects Sense Nodes to Clusters.

Same Word Connection is a special structural connection between Sense Nodes belonging to one Word Profile. It is not a normal semantic Bond and has no Strength or Confidence.

## 7. Required domain constraints

Implementation must preserve the approved Guide decisions, including:

- Each Sense Node belongs to one Word Profile.
- Similarity and Antonym Bonds connect Sense Nodes.
- Wordform Bonds connect Word Profiles.
- At most one active Meaning Bond exists per unordered pair of Sense Nodes; it is either Similarity or Antonym, never both.
- Antonym Strength is fixed at 0.
- Antonym subtype (Gradable, Complementary, or Converse) is internal AI metadata; the UI displays the relationship as **Anto** only.
- Cluster hierarchy supports parent-child relationships.
- Calibration examples remain distinct from active Bonds.
- AI proposals are distinct from active domain records until validated and activated.
- Preserve user corrections, historical evidence, and decision history.
- Do not infer relationships transitively.
- Cluster membership does not automatically create Similarity or Antonym Bonds.
- Wordform Clusters and Topic Bonds remain rejected.

## 8. Deployment boundary

The frontend is approved for Netlify hosting. GitHub is the approved version-control platform.

The approved architecture does not yet select a backend hosting provider or a managed PostgreSQL provider. Do not assume that the frontend host also hosts the backend or database.

## 9. Implementation principles

- Keep domain rules in the backend/domain layer, not solely in the frontend or AI prompt.
- Keep AI-provider integration behind a server-side boundary.
- Validate all AI-proposed changes before activation.
- Preserve history and traceability for changes.
- Keep modules cohesive and interfaces explicit.
- Avoid introducing infrastructure or dependencies without a concrete need.
- Do not change approved product semantics or architecture silently.
