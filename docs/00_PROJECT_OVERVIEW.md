# 00 — Project Overview

## 1. Product purpose

Lexigraph is an English vocabulary knowledge graph designed to help learners understand how lexical items and their individual meanings relate to one another.

The system represents:
- lexical items and their word-level information;
- individual senses of polysemous words;
- word-form relationships;
- similarity and antonymy between senses;
- semantic clusters and their hierarchy.

The graph must represent meaningful linguistic relationships rather than merely grouping words that appear in the same topic.

## 2. Core concepts

### Word Profile
The overall profile of one lexical item. A Word Profile represents a **WORD**, **PHRASE**, or **IDIOM** and stores shared word-level information, including the headword and American English (AmE) IPA pronunciation. A Word Profile may contain multiple Sense Nodes.

### Sense Node
One specific meaning of a lexical item. It stores meaning-specific information such as definition, Vietnamese meaning, part of speech, context, register, connotation, intensity, and examples. Part of speech belongs to each Sense Node because different senses of one headword may have different grammatical functions.

### Bond
A typed relationship connecting two compatible entities:
- Wordform Bond: Word Profile ↔ Word Profile.
- Similarity Bond: Sense Node ↔ Sense Node.
- Antonym Bond: Sense Node ↔ Sense Node.

### Cluster
A semantic grouping of Sense Nodes that share meaningful semantic properties. A Cluster is not a Bond.

## 3. Multi-user ownership and access

**APPROVED:** Lexigraph supports multiple accounts, initially for a small group of users. Each regular user has a separate personal vocabulary graph.

- The `Users` table owns accounts and defines the `ADMIN` or `USER` role.
- Personal data ownership is managed directly with `userId`; there is no `Workspaces` table.
- A regular User can access only records belonging to that User.
- Admin can access all users' data.
- The backend must enforce ownership checks. Hiding records in the frontend is not sufficient.
- Every relationship must connect records belonging to the same User. For example, a Meaning Bond cannot connect Sense Nodes owned by different users.
- Public self-registration is not part of the approved account model.

Account creation and password rules are specified in [10 — Database Schema](10_DATABASE_SCHEMA.md).

## 4. Product invariants

- Wordform Bonds connect Word Profiles.
- Similarity and Antonym Bonds connect Sense Nodes.
- Cluster membership connects Sense Nodes to Clusters.
- A Cluster does not automatically create a Similarity or Antonym Bond.
- Topic association alone is not sufficient evidence for Similarity.
- A relationship between A and B and another between B and C does not prove a relationship between A and C.
- Phrase and Idiom Word Profiles cannot have Wordform Bonds.
- Preserve user corrections, evidence, and decision history during automated restructuring.

## 5. Approved technical direction

**APPROVED:** The initial architecture and specific technology choices are recorded in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

The application is a Modular Monolith using React + TypeScript + Vite, Cytoscape.js, NestJS, Prisma, PostgreSQL on Neon, Gemini API for initial AI integration, Cloudflare Workers Static Assets for frontend hosting, and Render for backend hosting.

## 6. Current development approach

Develop from the current repository and approved Guide. Do not assume that any previous codebase or implementation remains valid.

Material changes to product semantics, data integrity, security/privacy, cost, long-term maintenance, or user-visible behavior require a proposal and user approval before implementation. Routine reversible engineering details may be handled autonomously.

The repository now contains the persistent vocabulary workspace, interactive graph and relationship management, manual CEFR assignment/filtering, Import & AI Review integration (PR #62), and account-isolation/role-authorization E2E coverage (PR #63). Phase 2.5 is complete in the repository. PR #63 automated CI coverage is not a substitute for production acceptance: deployed cross-account UI isolation, session/password behavior, and production migration status remain separate checks. Several planned capabilities are still incomplete, including full Same Word and Directional Attribute authoring, dedicated linguistic-engine verification, AI-managed Cluster operations, full batch-import/proposal-diff UX, and user-facing ChangeHistory. See [13 — Implementation Gap Audit & Phase 2.6 Roadmap](13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md).
