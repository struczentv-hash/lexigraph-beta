# Hotfix #139 — WordProfile header and Sense hierarchy refinement

**Date:** 26 December 2026  
**Status:** Owner-approved scope; implementation in progress.  
**Base:** `main` at `3780af893f799f66e650363450c47c4e9b47d99a` (PR #138 merge).

## Problem
The owner reviewed the merged PR #138 screen and identified duplicated WordProfile identity: the top header identifies the word, while a second bottom panel repeats the label and profile-level fields. Vietnamese meaning also lacks sufficient visual priority.

## Approved implementation
- Remove the bottom Profile information panel completely.
- Move pronunciation and CEFR Band into the top WordProfile header, alongside the Headword.
- Keep POS attached to each Sense only; do not aggregate POS at profile level.
- Make Vietnamese meaning the strongest text in every Sense summary and expanded content. Increase font size, weight and contrast; retain English definition as supporting text.
- Move WordProfile edit/delete actions into the top header so removing the bottom panel does not remove profile actions.

## Preservation
- Global Search remains the first row.
- Word List remains left; WordProfile remains the largest right-hand region.
- Mobile retains two-column Option C.
- Preserve Sense accordions, examples, attributes, per-Sense actions, existing search, Workspace filtering, canonical data and API contracts.
- Light-first neutral + Indigo and Dark Mode remain.

## Exclusions
No backend/API/schema/migration/domain, Graph/navigation, AI/Gemini, media/storage, payment/billing, production configuration, migration, or deployment changes.

## Acceptance
1. No bottom Profile information panel and no repeated profile label.
2. Headword, pronunciation, CEFR Band appear together at the top.
3. POS appears per Sense, never as a profile aggregate.
4. Vietnamese meaning is visibly dominant over English definition.
5. Profile edit/delete and Sense edit/delete actions remain available.
6. Exact-head CI passes. Stop for owner review; do not merge or deploy.
