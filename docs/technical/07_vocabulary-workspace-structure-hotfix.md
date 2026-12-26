# Hotfix #138 — Vocabulary Workspace structural refinement

**Status:** Implemented in PR #138; exact-head CI pending; stop for owner review.
**Date:** 25 December 2026
**Documented by:** The Grand Prophet

## Problem
Hotfix #137 improved individual visual details but did not fully implement the owner's required page hierarchy. The owner clarified that Search must be the topmost global row, Word List must remain the left column, and WordProfile must dominate the remaining workspace.

## Approved layout
- Global Search is a standalone full-width row at the top, above both columns. It searches Headword, Vietnamese meaning, and English definition.
- Below Search, keep a two-column workspace: compact Word List on the left; the selected WordProfile on the right, occupying most of the width.
- Do not put a second search field inside Word List.
- Keep this two-column arrangement on mobile (Option C). The list may become narrow and independently scrollable; WordProfile receives the majority of width.

## WordProfile hierarchy
- WordProfile is one dominant parent workspace, not merely a small header card next to a list.
- Headword is the primary heading.
- All Senses are child sections inside WordProfile and are rendered as accessible accordions.
- Accordion summary: sequence number, POS, English definition when present, and Vietnamese meaning. Expanded panel: attributes, examples, and existing Edit/Delete actions.
- WordProfile-level metadata (pronunciation, lexical type, CEFR band) and profile-level Edit/Delete actions appear after the complete Sense list.
- Existing create/edit forms, loading/error/empty states, and selection behavior are preserved.

## Functional preservation
- Preserve global filtering over headword, Vietnamese meaning, and English definition.
- Preserve Workspace ALL/CUSTOM filtering and canonical WordProfile/SenseNode data semantics.
- Preserve existing CRUD API calls, async stale-selection protection, and user-facing notices.
- No changes to backend, API, schema, migrations, domain semantics, Graph, navigation, AI/Gemini, media/storage, payments/billing, or production configuration.

## Responsive and accessibility requirements
- Verify 320×740, 390×844, 430×932, 768×1024, 1024×768, and 1440×900.
- Maintain left Word List/right WordProfile at every viewport; no vertical stacking or list collapse.
- Avoid unnecessary page-level horizontal overflow; constrain list width, allow its own vertical scrolling, and use min-width: 0/wrapping in the profile.
- Accordion triggers must be keyboard-operable buttons with aria-expanded and aria-controls; focus indicators must remain visible. Respect reduced-motion preferences.
- Check Light and Dark themes.

## Validation and release boundary
Run frontend tests, typecheck/build, and repository CI on the exact final head. Stop for owner review after CI. Do not merge or deploy. No production test is claimed.


## Implementation record

- PR #138: https://github.com/struczentv-hash/lexigraph-beta/pull/138
- Documentation baseline: `9c17285b4c5c54975294d61adf4efaa5178179b6`
- Implementation HEAD: `18d8b5857c17951fc6f13146559f1014ae2f6eb9`
- The page heading, profile editor and WordProfile content are grouped in the right-hand column, so the layout after the top Search row is exactly the left Word List plus the dominant right WordProfile.
- CI is not yet verified. No merge or deployment.
