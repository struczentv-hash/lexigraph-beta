# Hotfix #140 — Vocabulary Workspace spacing and Sense alignment

**Date:** 26 December 2026  
**Status:** Owner-approved visual scope; implementation pending.  
**Base:** `main` at `d8b0b17ad52028d0f8ca58cf7e2e931dc7f973bb`.

## Owner feedback
The supplied screenshots show excess vertical whitespace above the WordProfile and between its sections. The Sense summary looks asymmetrical: index, POS and Vietnamese meaning do not feel like one balanced title row. Supporting content (POS, examples/empty state, actions) looks too small and visually detached.

## Required implementation
- Tighten the vertical rhythm above the WordProfile and between its header, Meaning Layer and Sense list so the profile moves upward without collapsing the hierarchy.
- Align Sense number, POS and Vietnamese meaning on a shared visual centerline. Use consistent spacing and balanced proportions; handle long/wrapping meanings responsively.
- Keep Vietnamese meaning as the primary highlighted element.
- Improve supporting-content scale and grouping: POS, optional English definition, examples, empty-example state, attributes, and Edit/Delete actions should be readable and visibly anchored to the Sense.
- In expanded state, avoid a large empty region; group example content and actions with intentional spacing and balanced padding.

## Preserve
No duplicate bottom Profile Information panel. Optional pronunciation/CEFR render only when populated. POS belongs to each Sense. Preserve global Search, left Word List, dominant WordProfile, mobile two-column Option C, Light/Navy Appearance, existing search, Workspace filtering, canonical data and all actions/API contracts.

## Exclusions
No backend/API/schema/migration/domain/Graph/navigation/AI/Gemini/media/storage/payment/billing/production changes.

## Acceptance
1. No excessive blank band above or within the WordProfile.
2. Sense index, POS and meaning are aligned and balanced.
3. Vietnamese meaning remains dominant; supporting details are readable, not tiny or floating.
4. Expanded content and action row are grouped and proportionate.
5. No responsive overflow or clipped controls; Light and Navy remain usable.
6. Exact-head CI passes. Stop for owner review; do not merge/deploy.


## Implementation record

- Documentation-first commit: `2cf1646d4a6c9a23439bff782395b0c88fae385e`.
- Implementation commit: `80aa1eaa0f470d65077140d8e95940e22cdb7a0a`.
- Reduced excess vertical spacing, centered Sense index/POS/meaning/expand control, increased supporting content readability, and visually grouped empty examples and action buttons.
- Exact-head CI pending; no merge or deployment.
