# 08 — Open Questions

This file records unresolved design details. Do not silently invent final answers.

## Wordform Engine

1. How should compound words and words with multiple roots be handled?
2. How should root variants be represented and compared?
3. What exact evidence standard should be used for difficult Level 2 affix comparisons?
4. What sources are acceptable for verifying irregular inflection and etymology?
5. How should the system handle conflicting etymological sources?

## Technical architecture

**RESOLVED — APPROVED:** The initial technical architecture is approved and documented in [09 — Technical Architecture](09_TECHNICAL_ARCHITECTURE.md).

Specific implementation details not fixed by that architecture may be selected using engineering judgment when routine and reversible. Material deviations or decisions affecting product behavior, data integrity, security/privacy, cost, or long-term maintenance require a proposal and user approval.

## Change management

When an open question is resolved:
1. record the decision in the relevant guide file;
2. update this file to remove or mark the resolved question;
3. label the decision DECIDED or APPROVED, as appropriate;
4. preserve relevant rationale and historical context where useful.

Do not add speculative questions merely to make this list longer. Keep it limited to genuine unresolved matters.
