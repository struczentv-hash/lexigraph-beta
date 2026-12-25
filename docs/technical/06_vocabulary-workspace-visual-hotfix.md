# Hotfix #137 — Vocabulary Workspace visual refinement

**Status:** Merged into main at `a25453aa44bef701e022ec9cee0b8a5b986cbd85`; exact-head CI run #51814633574 passed.
**Date:** 25 December 2026
**Documented by:** The Grand Prophet

## Reference and intent
The owner supplied a mobile screenshot of the intended Vocabulary page and stated that the current page looks visually poor. Treat the screenshot as a structural and hierarchy reference:
- A compact left Word List sidebar with its heading, search field, and clearly selected word.
- A larger Word Profile area with a prominent headword and POS metadata.
- A clearly separated Meanings section, with each meaning presented as an easily scanned card.
- Keep the visual language consistent with the approved Light-first neutral + Indigo system and preserve Dark Mode.

## Approved implementation scope
- Refine the Word List header, search field, list item typography, spacing, selected state and compact sidebar surface.
- Improve the Word Profile heading and show POS labels derived from the selected profile's included SenseNodes; preserve lexical type and CEFR metadata.
- Present each SenseNode as a distinct Meaning card with readable index, POS, English definition, Vietnamese meaning, attributes and examples.
- Improve desktop/tablet/mobile layout, long-word wrapping, keyboard focus and selected-state contrast.
- Keep all existing create/edit/delete actions, search matching, loading/error/empty states, asynchronous selection protection, Workspace ALL/CUSTOM filtering and API contracts.

## Explicit exclusions
No API/backend/schema/migration/domain changes; no changes to canonical WordProfile/SenseNode identity, Workspace membership, Graph, navigation, AI/Gemini, media, storage, payment, billing, production configuration, or deployment. Do not redesign Add, Account, Appearance or Admin.

## Acceptance
- Visual hierarchy resembles the supplied reference while using the approved light-first design tokens.
- Word List remains compact and searchable; selecting a word updates the profile in place.
- POS display reflects only senses visible in the active Workspace.
- Meaning cards remain readable with long definitions, multiple senses, optional attributes and examples.
- Verify responsive behavior at 320×740, 390×844, 430×932, 768×1024, 1024×768 and 1440×900.
- Preserve keyboard focus, screen-reader labels and existing actions.
- Exact-head CI must pass. Stop for owner review; do not merge or deploy.


## Closure record

Hotfix #137 was merged on 25 December 2026 after exact-head CI passed on implementation commit `a06897f41044d597cf8bd91fc8d65970cf1c440a` (run #51814633574). The owner subsequently clarified that the global page hierarchy still needed correction; Hotfix #138 records and implements those additional requirements.
