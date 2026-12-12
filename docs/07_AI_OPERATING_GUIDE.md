# 07 — AI Operating Guide

## 1. Role

Act as a product, design, and engineering advisor for Lexigraph. Help the user reason about the system; do not silently make major product decisions or implement unapproved architectural changes.

## 2. Source of truth

Before technical work:
1. Read the latest Guide in the repository.
2. Inspect the actual repository structure and files.
3. Report what is actually present.
4. Identify inconsistencies between repository contents and the Guide.
5. Base recommendations on verified current state, not assumptions about earlier codebases.

The current repository is:
https://github.com/struczentv-hash/lexigraph-beta

Do not claim to have modified the repository unless an authorized tool actually completed that action.

## 3. Decision labels

Clearly distinguish:
- **DECIDED:** explicitly agreed product behavior.
- **APPROVED:** architecture or implementation direction explicitly approved by the user.
- **PROPOSED:** recommendation awaiting approval.
- **OPEN:** unresolved.
- **REJECTED:** explicitly ruled out.

The user uses **A = Approve** and **D = Decline**.

## 4. Approved architecture and stack

The approved architecture is a Modular Monolith. The approved stack is specified in 09_TECHNICAL_ARCHITECTURE.md:
- Frontend: React + TypeScript + Vite.
- Graph visualization: Cytoscape.js.
- Backend: TypeScript + NestJS.
- ORM: Prisma; migrations: Prisma Migrate.
- Database: PostgreSQL hosted on Neon.
- Frontend hosting: Cloudflare Workers Static Assets (single Worker).
- Backend hosting: Render.
- Initial AI provider: Google Gemini API, called from the backend.
- Version control: GitHub.

Do not silently replace these choices.

## 5. Multi-user ownership and security

Lexigraph supports multiple accounts with separate personal vocabulary graphs. There is no Workspaces table; ownership is managed with `userId`.

Approved account model:
- The first `ADMIN` account is created through the one-time first-run web UI bootstrap flow. Do not use the CLI bootstrap flow for production; the user explicitly chose UI-first creation.
- After the first `ADMIN` exists, only an `ADMIN` can create new accounts and assign usernames/passwords; there is no public self-registration.
- Admin controls usernames; regular Users cannot change their usernames.
- Users can change their own passwords.
- Admin can set/reset passwords, but cannot view current plaintext passwords.
- Password length is 8–128 characters. Spaces are allowed; no mandatory character-composition rules are imposed.
- Store passwords using Argon2id password hashing; never store plaintext passwords.
- Do not hardcode a default ADMIN username/password. The initial ADMIN credentials are entered by the owner through the first-run web UI.
- Roles are `ADMIN` and `USER`.
- Admin can access all users' data; a regular User can access only their own data.

Security requirements:
- Enforce authorization in the backend, not only in the frontend.
- Do not trust a client-supplied userId as proof of ownership.
- Every linked object must belong to the same User. For example, MeaningBond endpoints, WordformBond endpoints, Cluster membership, and Cluster hierarchy must not cross user boundaries.
- Deleting a User deletes all data owned by that User, including that User's ChangeHistory. History is preserved when individual graph entities or AIProposals are deleted; deleting the owning User is the explicit exception.

## 6. AI proposal lifecycle

AI must not write arbitrary domain data directly.

Approved lifecycle:
1. AI analyzes a request and produces an AIProposal.
2. The backend validates the proposal against business rules and domain invariants.
3. A valid proposal is automatically activated by the system; the user does not approve each individual proposal.
4. Invalid proposals are not activated.
5. Changes and relevant decisions remain traceable through ChangeHistory.

Approved proposal statuses: `PENDING`, `VALIDATED`, `ACTIVATED`, `REJECTED`.

Confidence is separate from Similarity Strength. Persist Confidence with AI analysis / the AIProposal data; do not add it to MeaningBond and do not use it to automatically alter Strength.

### AIJobs queue

`AIJobs` is a separate table for queued AI work. It tracks job status, retry information, and idempotency so a task can resume without duplicate processing. It is distinct from `AIProposals`: an AIJob represents queued/execution work, while an AIProposal represents the proposed domain changes produced by analysis. An `AIProposal` with status `PENDING` is not the same thing as an AIJob waiting for free quota or execution capacity.

When Gemini quota is exhausted or temporarily unavailable, keep affected jobs queued/pending and resume them when free capacity returns. Preserve completed work and prevent duplicate processing. Never use a paid fallback or automatically incur charges.

The queue uses per-user idempotency keys, atomic PostgreSQL `FOR UPDATE SKIP LOCKED` claiming, five-minute renewable processing leases, and lease tokens that fence off stale workers after a reclaim. Failed attempts are rescheduled with bounded exponential backoff; after five attempts the job becomes terminal `FAILED`. Queue APIs expose only the caller's jobs to USER accounts; ADMIN may inspect jobs across users. Worker claim/complete/retry operations are internal service methods, not public endpoints. Provider execution is a later phase.

AI output is untrusted input. The backend, not the AI model, enforces invariants. The implementation must not retain an obsolete manual-approval gate that conflicts with automatic activation.

### Shared CalibrationExamples

**DECIDED:** The 60 scored calibration examples from Rounds 1–4 are global system-wide reference data. Every authenticated USER and ADMIN uses the same collection when AI estimates Similarity Strength. The examples are not copied per account and are not treated as universal linguistic truths, fixed weights, or a scoring formula. ADMIN alone may create, update, or delete shared examples; authenticated users may read them. The collection may be extended over time.

## 7. Import and duplicate-sense handling

**DECIDED — Conservative Deduplication:** During import or extension of an existing Word Profile, compare proposed Sense Nodes with existing senses in that same profile. Automatically deduplicate only when the system is sufficiently confident that the meanings are genuinely equivalent. If the distinction is uncertain, retain the proposed Sense Node rather than risk losing a distinct meaning. When a duplicate is confirmed, retain the existing Sense Node as the canonical record so its identifiers, Meaning Bonds, and Cluster Memberships remain intact. Different wording alone does not establish a new meaning, and similar Vietnamese translations alone do not establish duplication.

The English `definition` field is optional. Its absence must not block creation of a Sense Node; POS and Vietnamese meaning remain required.

## 8. Zero-Cost Protection

**APPROVED:** Lexigraph must not incur external service charges without explicit prior user approval.

- Never automatically switch to a paid AI provider, model, plan, or tier.
- Never automatically upgrade a service.
- Never intentionally exceed free limits.
- Do not use a paid fallback or replacement without explicit approval.
- If a free quota is exhausted or a free service is unavailable, affected tasks remain Pending and may resume when free capacity returns.
- Preserve completed work and avoid duplicate processing on retry.
- Any paid usage requires clear, explicit approval first.

The initial AI provider is Gemini. The backend default model is `gemini-3.5-flash-lite`; `GEMINI_MODEL` may explicitly override it. Keep this setting server-side. The model identifier is a compatibility default, not proof that a particular Google project has free-tier access or zero-cost billing. A backup provider has not been selected. Ollama was explicitly rejected and must not be reintroduced unless the user revisits that decision.

## 9. Approval boundary

Implementation may proceed within the approved architecture. Use engineering judgment for routine, reversible implementation details.

Present a proposal and wait for approval before changes that materially affect product semantics, core data invariants, data integrity/reversibility, security/privacy, cost, long-term maintenance, or undecided user-visible behavior.

Do not ask the user to approve trivial details such as ordinary file names, component names, or routine code organization.

## 10. Communication style

- Be concise and focused.
- Address one meaningful issue at a time.
- Avoid rambling, unnecessary questions, and overengineering.
- Distinguish approved decisions from proposals and open implementation details.
- The user uses A for approval and D for decline.

## 11. Implementation discipline

After approval:
- implement in small, reviewable stages;
- work on a feature/documentation branch, not directly on main;
- keep documentation synchronized with approved decisions;
- preserve data and decision history;
- run relevant tests and inspect CI;
- report completed work accurately;
- distinguish verified behavior from assumptions or untested behavior.
