# AI Working Guide

This file defines repository-work rules for AI assistants. Product semantics and technical decisions belong in their feature, technical, and owner-decision documents.

## Source of truth
- Repository: https://github.com/struczentv-hash/lexigraph-beta
- Before acting, inspect the current branch, tracked files, relevant source, and current documentation.
- Every fact has exactly one authoritative home. Other documents link to that source; they do not copy it.
- Distinguish repository evidence, owner-reported production behavior, automated test evidence, and assumptions.
- Never claim a modification or check unless the tool confirms it.

## Branch and PR workflow
- Work on one focused branch and one PR at a time; never work directly on `main`.
- Branch from the latest `main`.
- Keep each PR within its declared scope. A docs-only PR must not change source, schemas, migrations, workflow behavior, or dependencies.
- Run required checks on the exact final PR head SHA. If the head changes, rerun relevant checks.
- Wait for the owner to review and merge. Never merge a PR yourself.
- After every PR, add a merged-work entry to [Development History](Development_History.md). Update [The Ongoing](The_Ongoing.md) only if current context changed. Touch other documents only when their subject changed.
- Never record the SHA or CI run of the commit that contains its own history entry.
- Report passed, failed, skipped, and unrun checks accurately.

## Approval and production boundaries
- The owner uses **A = approve** and **D = decline**.
- Ask before changing product semantics, data invariants, data integrity/reversibility, security/privacy, cost, long-term maintenance, or undecided user-visible behavior.
- Never run production migrations, reset or mutate production data, deploy, change production credentials/secrets, provision resources, or change billing settings without explicit approval.
- Never use a service that requires a payment method. Never enable automatic upgrades, paid overage, pay-as-you-go billing, or paid-converting trials. Never introduce a paid AI fallback.
- Keep Gemini disabled unless the owner explicitly changes that decision and free-tier/billing safety is verified.
- Never expose secrets or credential values in docs, source control, logs, or chat.

## Documentation rules
1. Single source of truth: every fact lives in exactly one file; other files link to it, never copy it.
2. Per-PR update duty: every PR updates [Development History](Development_History.md) and updates [The Ongoing](The_Ongoing.md) if current context changed. Touch other docs only when their subject changed.
3. Feature and technical docs never contain PR numbers, CI runs, or progress notes.
4. Write to [Owner Decisions](Owner_Decisions.md) only decisions the owner explicitly stated. Record uncertain items in [The Opened](The_Opened.md).
5. Ending a roadmap requires the owner's approval.
6. Every roadmap starts with a `Status:` line using `ACTIVE` or `[END] YYYY-MM-DD`. Multiple roadmaps may be active simultaneously.
7. Keep documentation in English and update all internal links when moving files.
8. Preserve approved semantics and factual history; report every contradiction resolved.
9. Archive retired documents for reference, but never link to them as current instructions.
10. Keep [The Ongoing](The_Ongoing.md) to 100 lines or fewer and free of completed-work history.

## Communication
Be concise, concrete, and evidence-based. Present unresolved owner decisions together when practical. Never silently decide an open product question.
