> Archived QA record. Current UI roadmap and reusable QA method are in [UI Rework](../roadmap/03_ui-rework.md); open gates are in [The Opened](../The_Opened.md).

# UI-1.0 Responsive & Visual QA Checklist

**Status:** In progress; owner-confirmed production checks passed for Dark/Light, Save, Reload, and Logout → Login after the Appearance migration. Owner also reports a general production UI check with no visible errors (13 December 2026); detailed viewport/device, assistive-technology, contrast, USER/ADMIN regression, and deployment-identity evidence remains open. Remaining manual checks are open.  
**Baseline:** PR #97 merge commit `41718d8f534fd2d00621f010c56768d787edc3e9`. Theme Engine implementation is in PR #92. Owner-provided Render logs confirm the Appearance migration was applied and the API started successfully; Cloudflare production deployment verification remains open.  
**Scope:** UI-1.0 Design System & Theme Foundation closeout gate.  
**Rule:** A source-code breakpoint or successful build is not evidence that a rendered layout passes.

## 1. Viewport matrix

Run each workspace at these CSS viewport sizes (width × height):

| Class | Viewport | Main purpose |
|---|---:|---|
| Small phone | 320 × 740 | Minimum supported width; detect clipped controls and page-level horizontal overflow |
| Typical phone | 390 × 844 | Primary mobile layout |
| Large phone | 430 × 932 | Wider mobile layout and spacing |
| Tablet portrait | 768 × 1024 | Transition between mobile and desktop structures |
| Small laptop | 1024 × 768 | Dense workspace and sidebar behavior |
| Desktop | 1440 × 900 | Full workspace and panel alignment |

Record browser/device, viewport, role (USER/ADMIN), route/workspace, result, and screenshot for every failure.

## 2. Appearance and Theme Engine checks

- [ ] Appearance page is reachable for both USER and ADMIN accounts.
- [ ] Dark and Light modes render consistently across authentication, shared navigation, Vocabulary, Graph, Import, and admin surfaces.
- [ ] Switching modes updates the rendered page without requiring a full reload.
- [ ] All accent presets render correctly; Graph Similarity, Antonym, Wordform, and selected-node colors remain semantically distinct.
- [ ] Valid custom HEX values are accepted; malformed values are rejected without breaking the current theme.
- [ ] While typing a valid custom HEX value, the live theme preview updates immediately; incomplete/invalid values must not apply to the active preview.
- [ ] Live Preview and Reset behave correctly; resetting returns to the approved Dark Navy default.
- [x] Save succeeds and selected mode/accent survive a page reload. Owner confirmed Dark/Light Appearance persistence after Save + Reload (13 December 2026).
- [x] Saved preferences survive sign-out and subsequent sign-in to the same account. Owner confirmed Logout → Login retains the selected Appearance after the production migration was applied (13 December 2026).
- [ ] USER and ADMIN preferences are isolated; changing one account's theme does not affect another account.
- [ ] Missing or malformed preference data falls back safely to the default theme.
- [ ] API/network failures are visible and do not falsely report that preferences were saved.
- [ ] Verify the browser tab theme-color follows the active theme if dynamic synchronization has been implemented; otherwise record it as a remaining issue.

### Latest implementation update — PR #95

- PR #95 merged at `9878af645f162c01a1a03cddbe6563110a5548d9`; PR-head CI run #1043 and main-push CI run #1044 completed successfully.
- Valid custom six-digit HEX input now triggers the preview callback immediately. Invalid/incomplete input remains draft-only. Pure-function regression tests cover both behaviors.
- Netlify Deploy Preview and Cloudflare Worker preview reported successful deployment for the PR head. These are preview deployments, not proof that the merged main commit is deployed to production.
- The checklist item for rendered custom HEX behavior remains open until manually verified in the browser.

## 3. Source-level verification (not a substitute for manual/browser QA)

- [x] Sign-in no longer silently converts a failed Appearance GET request into the default without explanation; it displays a warning while keeping the account session usable. This is diagnostic behavior, not proof of production persistence.
- [x] Appearance service round-trip regression test verifies that a saved preference is returned by the next read for the same user ID.
- [x] Bond Management tabs use roving keyboard focus with Arrow Left/Right and Home/End navigation; the selected tab exposes its active panel.
- [x] Interactive SVG meaning nodes expose an accessible name containing the headword, part of speech, and Vietnamese meaning; their visible focus styling is defined in CSS.
- [x] PR #107 exact-head CI run #49071943262 passed; merge-commit CI run #49075218867 passed.

- [x] `AppearanceController` is protected by `AuthGuard`; GET/PATCH derive the user ID from the authenticated request rather than accepting a client-supplied user ID.
- [x] `AppearanceService` reads and updates the `User` row by the authenticated user ID. Service tests cover safe defaults, normalization, and owner-ID persistence.
- [x] `src/App.tsx` resets local appearance to the default on sign-out/session expiration and loads the signed-in account's saved appearance after login.
- [x] Runtime theme application updates the document `theme-color` meta value for Dark/Light mode; browser chrome behavior still requires manual verification.
- [ ] Production cross-account isolation and live Render/Neon persistence are not established by source review or CI alone.
- [x] Source correction: valid six-digit custom HEX text input now invokes the live preview callback immediately; incomplete/invalid values remain draft-only and do not alter the active theme. Pure-function regression tests cover valid normalization and invalid/incomplete rejection. Rendered browser verification remains open.

## 4. Workspace checks

### Shared shell and navigation
- [ ] No page-level horizontal overflow at any viewport.
- [ ] Header, account controls, navigation, and content remain visible and operable.
- [ ] Navigation wraps/collapses without overlap or clipped labels.
- [ ] USER and ADMIN navigation states are both checked.
- [ ] Long usernames and long navigation labels do not break layout.

### Vocabulary
- [ ] Library and detail panels stack correctly at narrow widths.
- [ ] Search, word list, profile actions, and sense cards remain usable.
- [ ] Long headwords, definitions, Vietnamese meanings, and examples wrap safely.
- [ ] Forms have no clipped labels, inputs, or action buttons.
- [ ] Sticky library behavior does not trap or obscure content on mobile.

### Graph
- [ ] Stats, toolbar, filters, management panels, and cluster forms fit their layout.
- [ ] Graph canvas horizontal scrolling is contained within the canvas; it must not create page-level horizontal overflow.
- [ ] Nodes and labels remain readable at mobile scale.
- [ ] Selected-node panel and relation controls remain accessible.
- [ ] Graph node focus indicator is visible while tabbing.
- [ ] Similarity, Antonym, Wordform, and selected-node visual distinctions remain clear.

### Import & AI Review
- [ ] Batch cards and proposal review sections stack without overflow.
- [ ] Nested sense cards and JSON details wrap or scroll within their own region.
- [ ] Long words, validation errors, and AI job statuses do not push controls off-screen.
- [ ] Form actions remain reachable without horizontal scrolling.

### Admin
- [ ] Sidebar navigation becomes usable at mobile widths.
- [ ] Account tables, reset forms, and detail grids do not force page-level horizontal overflow.
- [ ] Destructive actions remain visually distinct and reachable.

## 5. Keyboard and assistive-technology checks

- [ ] Tab order follows the visible reading and interaction order.
- [ ] Every interactive control has a visible focus indicator.
- [ ] Enter and Space activate the expected controls without accidental page scrolling.
- [ ] Graph nodes expose button semantics and an accessible name.
- [ ] Focus is not hidden behind sticky headers, overlays, or scroll containers.
- [ ] Disabled controls are distinguishable from enabled controls and are not accidentally focusable.
- [ ] Check with at least one screen reader/browser combination before declaring accessibility review complete.

## 6. Visual regression checks

For each workspace and viewport:
- [ ] No overlapping text, controls, cards, or panels.
- [ ] No unexpected clipping, truncation, or unintended nested scrollbars.
- [ ] Spacing, borders, shadows, and semantic colors are consistent.
- [ ] Error, success, warning, selected, hover, focus, and disabled states are inspected.
- [ ] Screenshots are compared against the approved Dark Navy baseline.
- [ ] USER and ADMIN views are both covered where their content differs.

## 7. Contrast audit completion

- [ ] Test all normal text against the actual composited background; target WCAG AA 4.5:1.
- [ ] Test large text; target 3:1.
- [ ] Test meaningful UI boundaries, icons, and graphical objects; target 3:1 where WCAG non-text contrast applies.
- [ ] Composite translucent surfaces over their real parent/background before calculating.
- [ ] Include placeholder, muted, status, selected, hover, focus, and disabled states.
- [ ] Document any applicable WCAG exception rather than treating disabled-state contrast as a blanket exemption.
- [ ] Verify Graph relation colors remain distinguishable without relying on color alone (legend/pattern/line style).

## 8. Deployment and persistence verification

- [x] Confirm the Appearance migration is present in Neon production. Owner-provided Render logs show `20261212010000_user_appearance_preferences` applied successfully (13 December 2026).
- [x] Confirm Render is running the backend version that includes the Appearance endpoints. Render logs show both GET/PATCH routes mapped and NestJS startup successful.
- [ ] Verify authenticated GET/PATCH /api/users/me/appearance requests use the current user's session and cannot read or modify another account's preferences.

### Cloudflare deployment verification

PR #90's Cloudflare preview was reported `Deployed` for exact PR head `a16caa25d272b7c8560e2d61159be1b84f75e859` at `https://86cacbe6-lexigraph-beta.struczentv.workers.dev`. This is preview evidence only; the production Worker must still be checked against the merged main commit.

- [ ] Confirm the Cloudflare Worker deployment for the current main commit.
- [ ] Open the production URL and verify the deployed asset build/version corresponds to the expected main commit.
- [ ] Check SPA fallback and direct navigation/reload on each workspace route.
- [ ] Check browser console/network errors and API connectivity.
- [ ] Record deployment ID, commit/build identifier, date, and result.

## 9. Exit criteria

UI-1.0 is not complete until:
1. The viewport matrix has been run and failures are fixed or explicitly accepted.
2. Keyboard and assistive-technology checks are recorded.
3. Contrast checks include actual composited surfaces and interactive states.
4. Visual regression evidence is recorded for USER and ADMIN.
5. Cloudflare production deployment is verified.

Light Mode and per-account Appearance preferences were implemented in PR #92; these checks verify their rendered behavior and persistence. UI-1.0 remains open until all applicable gates above pass and evidence is recorded. Dynamic browser `theme-color` synchronization must be verified or recorded as a remaining issue.


### Production persistence evidence — 13 December 2026
- Owner-provided Render log for main commit `41718d8f534fd2d00621f010c56768d787edc3e9` confirms `prisma migrate deploy` applied `20261212010000_user_appearance_preferences`; all 12 migrations then present were applied successfully.
- NestJS started successfully, mapped Appearance GET/PATCH routes, and Prisma reported the PostgreSQL connection ready.
- Owner manually confirmed Dark/Light Appearance works and persists across Save, Reload, and Logout → Login. Mark only those checks complete; this does not establish cross-account isolation or full viewport/accessibility acceptance.


## 10. UI-1.6 Account & Admin UI regression checks

These checks cover the merged UI-1.6 presentation while preserving the existing backend contracts. Mark a box only after the corresponding browser scenario has actually been exercised.

### First-time setup and sign-in
- [ ] Initial setup status is checked correctly when no ADMIN exists.
- [ ] Initial ADMIN setup remains available only under the existing one-time setup condition.
- [ ] Existing ADMIN and USER login flows still work.
- [ ] Refresh-token/session behavior and post-login routing remain unchanged.
- [ ] Form validation, server errors, loading states, and keyboard focus are usable at phone and desktop widths.

### ADMIN Overview and User Management
- [ ] ADMIN-only navigation and routes are hidden/blocked for USER sessions.
- [ ] ADMIN can create USER accounts but cannot create a second ADMIN.
- [ ] Search and role filters clearly apply to the currently loaded page(s); pagination/load-more remains available.
- [ ] Loading, empty, API-error, and successful states are distinguishable.
- [ ] Account details and password-reset controls target the selected account.
- [ ] Narrow layouts do not cause page-level horizontal overflow or hide destructive-action context.

### Account Settings
- [ ] Current/new/confirmation password fields have clear labels and appropriate autocomplete behavior.
- [ ] New password confirmation and current-password verification behave correctly.
- [ ] Successful password change revokes active sessions and returns the user to sign-in.
- [ ] Failure states do not clear or misrepresent the user's current session.

## 11. UI-1.7 evidence record

### Owner-reported production smoke check — 13 December 2026
- [x] Owner checked the production UI and reported no visible errors.
- Scope limitation: this is a general smoke-check result only. The specific viewport matrix, browser/device records, screenshots, screen-reader/browser combination, measured contrast pairs, USER/ADMIN test scenarios, and exact deployed main commit were not supplied. Do not mark those detailed gates complete based on this statement.

| Evidence category | Current status | Evidence rule |
|---|---|---|
| Repository CI | Passed for PR #105 and PR #108 exact heads and merge commits | Record exact run IDs; CI is not browser QA |
| Responsive rendered layouts | Open | Test every viewport in Section 1 and record screenshots/results |
| Keyboard and screen reader | Open | Perform keyboard pass and at least one screen-reader/browser combination |
| Contrast and compositing | Open | Measure actual rendered foreground/background pairs and interactive states |
| USER/ADMIN browser regression | Open | Exercise the UI-1.6 scenarios above with both roles |
| Cloudflare production deployment | Open | Verify production Worker corresponds to merged main commit |
| Background image customization | Deferred/gated | Requires provider/cost/security decision before implementation |

Do not mark UI-1.0 or UI-1.7 complete solely because source review or automated CI passes.
