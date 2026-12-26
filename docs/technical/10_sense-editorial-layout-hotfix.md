# Hotfix #141 — Sense editorial layout and metadata hierarchy

**Date:** 26 December 2026  
**Status:** Owner direction documented; implementation pending.  
**Base main:** `9876025a36a0f5bd3419fc35bd29d00c8d32db6c`.

## Owner direction

The Sense summary should no longer treat the Vietnamese meaning as a pill/bubble. It becomes a standalone, larger editorial headline. The row's reading order is numbered component → meaning → a rightmost metadata group. POS, Pronunciation and CEFR Band are separated from the meaning and aligned at the far right.

## Implementation requirements

- Render the Sense number at the leading edge.
- Render Vietnamese meaning as standalone text, not a chip, badge, bubble or bordered pill. Use a larger editorial typeface with robust Vietnamese glyph fallback, readable weight, line-height and wrapping.
- Render optional English definition below the Vietnamese meaning in a smaller but comfortably readable style.
- Place POS, WordProfile Pronunciation and WordProfile CEFR Band together in a right-aligned metadata group, distinct from the meaning. Pronunciation/CEFR values come from the existing WordProfile fields and are repeated in each Sense row for this visual hierarchy only. Omit missing values; never show placeholders.
- Strengthen the horizontal divider between the WordProfile title/header and Meaning Layer.
- Strengthen the Sense card border, with visible but restrained contrast in Light and Navy themes.
- Keep expand/collapse affordance visually distinct and keyboard accessible.
- On narrow screens, preserve reading order; metadata may wrap beneath the meaning but remains grouped and aligned to the right without horizontal overflow.

## Preserve
All #139/#140 behavior: no duplicate bottom Profile Information, optional metadata only when populated, no data duplication, POS semantics, larger highlighted Vietnamese meaning (now standalone), compact vertical rhythm, global Search, left Word List, mobile Option C, Light/Navy themes, Workspace filtering and CRUD/API behavior.

## Exclusions
No backend/API/schema/migration/domain/Graph/navigation/AI/Gemini/media/storage/payment/billing/production changes.

## Acceptance
- Meaning is standalone and visually dominant; no pill/bubble around it.
- Sense number leads; POS/Pronunciation/CEFR are grouped at the far right, separate from meaning.
- Divider and Sense border are clearly stronger than current styling without visual heaviness.
- Missing pronunciation/CEFR are omitted; long meaning and narrow screens wrap cleanly.
- Expanded details/actions remain readable and accessible.
- Exact-head CI passes. Stop for owner review; do not merge/deploy.


## Implementation record

- Documentation-first commit: `f042a2b4152d170f3a4d53c957f0d77a3cc8643c`.
- Implementation commit: `112e483e520072a253dcd975559b43b33af81666`.
- Vietnamese meaning is rendered without a bubble using a larger editorial serif stack; POS/Pronunciation/CEFR are grouped at the far right on wide screens and grouped beneath the meaning on narrow screens. WordProfile divider and Sense card outline are stronger.
- Exact-head CI pending; no merge or deployment.
