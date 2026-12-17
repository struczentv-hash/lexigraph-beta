# The Ongoing

**Updated at:** 17 December 2026  
**Vers:** 1.5.44  
**Current phase:** PR #115 is merged. The owner selected Neon Object Storage as Lexigraph's target media provider under the binding no-payment-method policy. Provider selection is recorded; provisioning, code migration, credentials, and deployment remain unapproved pending region/usage verification and egress-safety design. PR #113 M3–M6 is merged. PR #114 was found open/unmerged, then closed as superseded by PR #115 without merging; its full code is carried in PR #115, which targets `main` from the PR #114 code head. M8 live R2 and rendered desktop/mobile QA remain unverified. The owner has requested J/M9 execution; no production resource, credential, migration, or deployment has yet been changed. Do not enable paid upgrades or incur paid overage.
**Baseline:** `main` at PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d` (includes PRs #110–113).  
**Project baseline:** Phase 2.6.7/2.6.8 and UI-1.1 through UI-1.6 are merged. PR #111 M0/M1, PR #112 M2, and PR #113 M3–M6 are merged; PR #114 was closed as superseded by PR #115 (not merged). PR #115 carries the complete M7/M8 implementation line, reconciles current documentation, hardens account-deletion worker leases, and prepares J/M9. M8 live R2 and rendered desktop/mobile QA remain open. The owner requested J/M9, but production execution remains gated on those external QA results and protected environment configuration. UI-1.0 rendered responsive/accessibility/contrast/visual/deployment QA remains open.

This is the concise source of truth for verified project status, approved constraints, and remaining implementation work.\n\n**Documented by:** The Grand Prophet

### PR #113 — Media System M3–M6 implementation (merged 16 December 2026)
- Branch: `feat/media-m3-m6-complete-system`, based on `a8cbdefccaf7b95d152b96e04ea3b1b9844e2fa4` (PR #112 merge).
- Scope: M3 Upload, Verification & Quota Engine; M4 Avatar System; M5 Background System; M6 Admin Media Management.
- Backend: authenticated upload intent/completion/cancel, private signed read URLs, content verification through Sharp, account/background reservations, monthly best-effort R2 budget meter, selected avatar/background persistence, system library publication, ADMIN media overrides, and a retryable 72-hour object-deletion queue. M3 deletion jobs use the claimed `updatedAt` as a fencing token, preventing stale workers from overwriting reclaimed jobs. A scheduled ListObjectsV2 sweep removes old unreferenced managed objects under `users/` and `system/`, after a 20-minute age guard; each list request is charged to the Class A meter.
- Safety: newly uploaded bytes remain in a staging key until verification. After bounded decode and metadata sanitation, the backend writes a verified copy to a new server-generated key before setting the asset ACTIVE; the browser's still-valid PUT URL therefore cannot overwrite the ACTIVE object. Images are not resized, cropped, or recompressed.
- Frontend: Profile & Media area with avatar initials fallback, upload preview, personal/system libraries, background scope/settings/Shuffle/reset, and ADMIN target-user controls.
- Validation status: root `package-lock.json` synchronization completed in commit `9125606`. Code-head CI passed on `c486b21c9596c9c9d8c63226829507eb13b86bc6` (push run `49721664383`, pull_request run `49721672976`), including frontend/backend checks, 244 unit tests across 35 files, Prisma validation/migration checks, and PostgreSQL verification. This does not validate real R2 ListBucket permissions, direct browser-to-R2 transfers, or live UI behavior; live R2 testing still requires a separately approved test bucket and credentials.
- PR #113 merged at `f6b61d5bc9e372c0f37e000d7695297f98ad197d`; main-push CI run `49730059323` passed. Live R2 and rendered UI validation remain outstanding.


### UI-1.7 production smoke check — owner-reported (13 December 2026)
- Owner checked the production UI and reported no visible errors.
- Record this as a successful general visual smoke check only. No viewport matrix, browser/device details, screenshots, screen-reader run, contrast measurements, USER/ADMIN scenario matrix, or deployment commit identifier were supplied; those specific QA gates remain open and are not inferred as passed.
- PR #108 documentation reconciliation merged at `6142db3e998a5e4c15cf4fab328475df4a4c9270`; merge-commit CI run #49086591835 completed successfully.

### Media System — M0–M6 merged; M7 + M8 approved
- Resolved the remaining M0 gates: R2 Standard-only with 50% internal allocations of free-tier allowances; 80% warning / stop new URL issuance at 100%; documented best-effort limitation because R2 has no hard spending cap and presigned URLs can be replayed; explicit account-level usage reconciliation and residual-risk approval before provisioning; selective System Media delivery via published-record-only presigned GET; seven-day restore-request deadline; atomic per-slot replacement reservation; EXIF stripping; no automatic resize/recompression in the initial release.
- PR #111 merged: optional NestJS R2 Storage module, validated environment configuration, UUID-based managed object keys, and native Node.js AWS SigV4 presigned PUT/GET generation. Default URL lifetime is five minutes, maximum 15 minutes; PUT binds the allowed image Content-Type.
- PR #112 merged: Prisma metadata models for MediaAsset, BackgroundPreference, MediaUploadReservation, and MediaDeletionJob; User avatar reference; ownership/visibility/lifecycle enums; and PostgreSQL checks/triggers enforcing object-key namespace, asset metadata, owner scope, and selected-media integrity.
- PR #113 implementation branch adds M3 upload-intent/reservation/completion flow, 4 MB and 150 MB limits, five-background cap, monthly best-effort R2 operation/storage guard, bounded Sharp decoding, lossless EXIF/XMP/IPTC/text metadata stripping with orientation preservation, staging-to-final object-key rotation, and 72-hour deletion queue processing.
- PR #113 also adds M4 Avatar selection/initial fallback/profile library, M5 application/workspace/panel background preferences with inheritance/Shuffle/settings, and M6 ADMIN USER-media inspection/override and explicit system-asset promotion/publication. Frontend adds Profile & Media UI, upload preview, media settings and short-lived signed URL refresh.
- PR #113 is merged to main. Exact-head PR and push CI passed as recorded above; no live R2 transfer, production migration, or production deployment has been performed.
- PR #111 added unit tests for disabled/partial configuration, key namespace validation, allowed image types, expiry, and deterministic URL signing. PR #112 relies on CI Prisma validation and migration/constraint verification.
- R2 remains disabled until test/production credentials are configured. The owner approved a separate non-production test bucket; no Cloudflare account connector or test credentials are currently available in this session.

### Media System architecture decisions documented — 15 December 2026
- Updated PR #110's documentation to reflect the latest approved decisions: one private R2 bucket with logical System/User Media separation; presigned URL transfer; ADMIN full control over USER avatars/backgrounds; ADMIN may explicitly promote their uploaded asset as a system default.
- Recorded limits of 4 MB/image, 150 MB/account, and up to five uploaded backgrounds per USER; JPEG/PNG/WebP; preview before upload; no duplicate detection.
- Recorded versioned short-cache avatar URLs, short-lived private background URLs, 72-hour old-object deletion grace period, seven-day account-deletion media retention, and pending restore-request pause pending ADMIN approval.
- Recorded a best-effort read/operation budget guard alongside storage/upload limits; it cannot guarantee a zero-dollar invoice because direct presigned URLs are replayable and R2 has no hard spending cap.
- Resolved the restore-request pause to a maximum of seven days; after approval, rejection, or expiry, the deletion flow proceeds according to the documented recovery decision.
- Resolved image processing to losslessly strip EXIF and nonessential metadata while preserving orientation only; no automatic resize, crop, or recompression in the initial release.
- PR #110 itself was documentation-only. The later PR #111/#112 foundations and PR #113 implementation branch are recorded separately below.

- PR #110 merged to `main` at `fd7747905ae1acc4dc07c2713020c93546fa3d4b`. Main-push CI run #49440547216 was still in progress at the time of this update; do not record it as passed until it completes. R2 pricing/billing verification and explicit provisioning approval remain required.

### Phase 2.6.7 + 2.6.8 — PR #99 merged (13 December 2026)
- PR #99 adds authenticated `GET /api/change-history` with cursor pagination. USER requests are restricted to their own owner ID; ADMIN can inspect all recorded account activity or filter by a specific user.
- Manual create/update/delete mutations now write ChangeHistory in the same Prisma transaction for WordProfiles, SenseNodes, SenseExamples, MeaningBonds, WordformBonds, Clusters, and Cluster memberships. Deletion snapshots are retained without changing existing cascade behavior or adding a migration.
- AIProposal activation continues to attach its proposal ID to AI-created graph history. The new History workspace displays action, entity, timestamp, rationale, owner for ADMIN, and before/after snapshots.
- GraphWorkspace refreshes when the browser tab regains focus or becomes visible.
- The PostgreSQL-backed HTTP E2E now covers history ownership, ADMIN visibility, created/updated/deleted events, deletion snapshot retention, and cursor pagination. Existing engine/atomicity tests and database/API E2E checks remain in the CI pipeline.
- **Status:** PR #99 merged at `c9cd07559643cc0426aa2c370b35aeca335eb1d6`; main-push CI run #49044883809 passed. No schema/migration, production database, production deployment, Gemini/provider, or paid-service change was included.


### Historical UI-1.0 QA record — Appearance sign-in persistence issue (12 December 2026; resolved 13 December 2026)
- Historical finding: Appearance appeared correct after Save but returned to the default after sign-out/sign-in. This issue was resolved after the production migration was applied on 13 December 2026; the owner then confirmed that Appearance persisted after Logout → Login.
- Source review found that `src/App.tsx` silently replaced any failed `GET /users/me/appearance` request with `DEFAULT_APPEARANCE`, masking the underlying API/load error. A targeted fix now surfaces a visible warning instead of silently hiding the failure. This warning does not itself prove that the database lost or retained the saved value.
- Added a service round-trip regression test: a saved preference must be returned by the subsequent read for the same account. The later production Render/Neon verification is recorded in the 13 December update below.

### Historical UI-1.0 QA progress — PR #95 (12 December 2026; superseded by 13 December production verification)
- PR #93 merged to `main` at `a742b9b7f58a660f785edf7fe86714410a1d8fe9`; main-push Lexigraph CI run #1027 (run ID `48988215495`) completed successfully. All frontend, backend, Prisma, migration-on-CI-database, domain, and HTTP E2E steps passed.
- Owner-reported manual check: selected Light Mode, saved preferences, reloaded the page, and confirmed Light Mode remained active. At that time, this verified only one real browser persistence path; subsequent sign-out/sign-in verification is recorded below. It is not evidence for cross-account isolation, all viewports, or accessibility.
- Source review confirms `AppearanceController` applies `AuthGuard` and derives the target user ID from the authenticated request for both GET and PATCH. `AppearanceService` reads/writes by that ID; unit tests cover safe defaults, normalization, and persistence against the supplied owner ID. This is source/test evidence, not a production cross-account penetration test.
- Runtime code updates the browser `theme-color` meta element for Dark/Light. Actual browser chrome behavior remains unverified.
- PR #94 merged to `main` at `eaa74cbc53d4870437ad20d5722915d9668360bf`; main-push Lexigraph CI run #1032 completed successfully, including frontend/backend builds, Prisma migration checks against the CI database, and Phase 2.5.4 HTTP E2E.
- Follow-up source audit found and corrected a custom HEX live-preview defect: valid six-digit values now invoke the preview callback immediately; invalid/incomplete values remain draft-only. Added pure-function regression coverage for valid normalization and invalid/incomplete rejection. This is source/test evidence only; rendered browser verification remains open.
- Historical next-QA note (superseded): sign-out/sign-in persistence and production migration were then open. Current remaining QA: account isolation, reset behavior, responsive layouts, keyboard/focus, assistive technology, composited contrast, visual regression, and Cloudflare production deployment evidence.

### Latest verified UI-1.0 status — PR #92 (12 December 2026)
- PR #92 merged to `main` at `f7287dd9b81d53d41bd9d5e94bf181519aee7398`.
- The Theme Engine now includes typed Dark/Light preferences, accent presets and validated custom HEX, runtime theme application, Appearance settings, live preview/reset, and authenticated per-account persistence through `GET/PATCH /api/users/me/appearance`.
- Backend persistence uses an additive nullable JSONB field on `User`; API ownership is derived from the authenticated session.
- The exact main-push Lexigraph CI run #1012 (run ID `48980985706`) completed successfully, including frontend/backend checks, tests, Prisma schema/migration checks, and migration application against the CI test database.
- **Production caveat:** CI migration application is not evidence that the new appearance migration has been applied to Neon production. No production migration or deployment is claimed by this document update.
- **Still open:** browser-rendered QA, complete WCAG contrast/compositing review, keyboard and assistive-technology checks, responsive viewport evidence, and verification of the merged main commit's Cloudflare production deployment.
- Background image upload is not part of PR #92. No storage provider is approved; do not enable R2 or any service with possible overage charges without explicit approval.

### Cloudflare Worker deployment and configuration alignment (12 December 2026)
- Owner-provided Wrangler build log confirms `tsc -b && vite build`, static asset upload, Worker upload, trigger deployment, and overall Cloudflare build completed successfully. Deployed Worker: `lexigraph-beta`; URL: `https://lexigraph-beta.struczentv.workers.dev`; Version ID: `8a6e7090-3f7b-434e-a14b-261557e98df3`.
- The log exposed a configuration warning: `wrangler.jsonc` named the Worker `lexigraph-beta-frontend`, while Cloudflare Workers Builds expected `lexigraph-beta` and overrode the configured name. PR aligns the Wrangler `name` with the existing production Worker. This removes the mismatch; it does not change the Worker identity or hosting architecture.
- PR #90 merged at `6cd068300044ab808f1ff159f0ff7b022ef35341` from exact head `a16caa25d272b7c8560e2d61159be1b84f75e859`. Its Cloudflare bot reported the preview as `Deployed` for that exact head (`https://86cacbe6-lexigraph-beta.struczentv.workers.dev`); Netlify Deploy Preview and exact-head Lexigraph CI also succeeded. The fix adds the top-level `"previews": {}` block and aligns the Worker name. This confirms the PR preview, not a new production deployment of the merged main commit.

### Historical UI-1.0 source audit at PR #85 (12 December 2026; superseded by PR #92)
- `src/styles.css`: 149 root-level semantic color tokens are present. PR #85 added 51 roles and migrated the remaining non-token HEX/RGB/RGBA declarations while preserving their values and the three legacy Import fallback behaviors. The post-merge source scan found no HEX/RGB/HSL literals outside token declarations in this stylesheet. A scan of `src/App.tsx`, `src/GraphWorkspace.tsx`, `src/VocabularyWorkspace.tsx`, `src/ImportWorkspace.tsx`, and `src/PrototypeWorkspace.tsx` found no direct HEX/RGB/HSL literals; Graph SVG elements use CSS classes rather than inline color literals. `index.html` still has a fixed `theme-color` meta value (`#0b1020`), which must be synchronized when runtime theme switching is implemented. Contrast, focus, keyboard, responsive, and rendered visual regression audits remain outstanding.
- `src/App.tsx`: `PrototypeWorkspace` is still imported, routed, and rendered; Appearance/theme state and preference persistence are absent from the app shell.
- `apps/api/prisma/schema.prisma`: `User` has no theme/appearance preference field or relation. Existing account API routes do not expose appearance preferences.
- `src/GraphWorkspace.tsx`, `src/VocabularyWorkspace.tsx`, and `src/ImportWorkspace.tsx` are separate workspace components; their current styling is coupled to the global stylesheet. Graph relationship colors need a dedicated semantic audit during token migration.
- `wrangler.jsonc` uses Workers Static Assets with `./dist` and SPA fallback; the configured Worker name is aligned with the existing production Worker `lexigraph-beta`.
- PR #80 corrected the stale document title to `Lexigraph · English Vocabulary Map`. The HTML `theme-color` meta value remains fixed to the initial Dark Navy color and will need a runtime update only when theme switching is implemented.
- PR #79 merged successfully (merge commit `6ba76de7fbba587af0a8753cddec9903dd3685f5`); Lexigraph CI passed on exact head SHA `0a5de7fb16f2213edef845be1300b7ed8a6378dc`. Netlify deploy preview succeeded. Cloudflare preview build reported failed/not deployed; the PR was documentation-only and did not change production.
- PR #80 merged as `18d8bc254df02a103d1f41e80b2eb1a4e1e823e7`; Lexigraph CI completed successfully on exact head SHA `439bc46c7b590ab7a325b78575cfb8fe1a799b67`, and the Netlify deploy preview passed. The PR introduced 27 semantic CSS tokens while preserving the Dark Navy baseline.
- PR #81 merged as `6bd02ca73034ac3fda0d806623cab1850deb270e`; Lexigraph CI passed on exact head SHA `4d0d4e137b747a7a00bef9813f5c318f6565544c`, and the Netlify deploy preview passed. It added 8 shared-shell tokens.
- PR #82 merged at `b2c9dbc31bd350059de6de98a0d9ed0797ec973d`; Lexigraph CI passed on exact head SHA `dbaec59bb28d93aacfa1e82e1f62db1eddc674ad`; added 11 form/feedback tokens.
- PR #83 merged at `52209521af250c7cd2b8df2b471078607bbc0bb5`; Lexigraph CI passed on exact head SHA `5c0f1f1da13197455b23c964beff797049596e2b`, and Netlify Deploy Preview passed; added Graph/Vocabulary-specific semantic roles.
- PR #84 merged at `87674da1ea89a4efc3d71214bc43c1a11ff47d4f`; Lexigraph CI passed on exact head SHA `63819b946d9f17c34b6fb2e1f62db1eddc674ad`, and Netlify Deploy Preview passed; added Import workspace semantic roles.
- PR #85 merged at `afd2379d13324ad6ab6e8aed61fc9ed810c36785` from head SHA `8938dd5105353fe7c65fb0d688231473801765c0`. Lexigraph CI passed on the exact PR head and again on the main push. Netlify Deploy Preview passed. Cloudflare's PR preview reported Failed / Not deployed on the PR head; a successful production Cloudflare deployment after merge has not yet been independently verified.

### Latest production Appearance verification — 13 December 2026
- Owner-provided Render build/deploy log for main commit `41718d8f534fd2d00621f010c56768d787edc3e9` shows `npm ci`, `npm run api:build`, and `npm run api:prisma:migrate:deploy` completed successfully.
- Prisma found 12 migrations and successfully applied `20261212010000_user_appearance_preferences` to the Neon database identified in the Render log. The API then started successfully; Nest mapped both authenticated Appearance GET and PATCH routes, and Prisma reported PostgreSQL connection ready.
- Owner manually confirmed Appearance now persists after Save, Reload, and Logout → Login. Owner also confirmed Light Mode works successfully. Record these as owner-confirmed production checks, not as independent cross-account security or complete accessibility/responsive acceptance.
- Render Build Command is now `npm ci && npm run api:build && npm run api:prisma:migrate:deploy`; Start Command remains `npm run start --workspace @lexigraph/api`. Keep the migration command in the build pipeline so future pending migrations are applied before API startup. Never use `migrate reset` or `db push` for this workflow.

## 1. Current verified status

### Application and infrastructure
- React + TypeScript + Vite frontend; NestJS + TypeScript API; Prisma 7; PostgreSQL on Neon.
- Production frontend is deployed as Cloudflare Workers Static Assets at [lexigraph-beta.struczentv.workers.dev](https://lexigraph-beta.struczentv.workers.dev/).
- Backend is hosted on Render at `https://lexigraph-beta.onrender.com`; readiness endpoint: `/api/health/ready`.
- Production frontend-to-API connection was confirmed by the owner after correcting the Render CORS allowlist.
- Neon production: the owner confirmed the backup branch was created before migration deployment. Render build logs on 12 December 2026 confirmed the 12 migrations present at that deployment successfully applied, including migrations #7–#11. Do not rerun or reset the migration sequence.
- No paid service, credit purchase, or upgrade is authorized.

### Authentication and account management — production acceptance
The owner has now confirmed these real production flows:
- First ADMIN account was created successfully through the bootstrap flow.
- ADMIN login succeeds.
- ADMIN successfully created a USER account.
- USER successfully logged in.
- USER was confirmed unable to access ADMIN privileges.

PR #47 fixed the Prisma advisory-lock query used by first-ADMIN bootstrap. PR #48 fixed the analogous Prisma `void` deserialization issue in login session creation and added a regression test. Both are merged to `main`; the owner confirmed successful ADMIN creation, login, USER creation, and USER login after deployment.

**Not yet verified:** password change, refresh/logout behavior, ADMIN password reset, last-ADMIN protections through production UI/API, and complete cross-account data isolation.

### Domain, AI, and workspace foundations already merged
- Phase 2.1–2.3: authenticated domain APIs for WordProfile, SenseNode, SenseExample, WordformBond, MeaningBond, Cluster, and ClusterMembership.
- Phase 2.4.1: shared global CalibrationExamples, including the 60 approved scored examples from Rounds 1–4.
- Phase 2.4.2: AIJobs queue with idempotency, safe concurrent claiming, leases, stale-claim recovery, retry/backoff, and user-scoped visibility.
- Phase 2.4.3: Gemini analysis provider, typed contracts, source-sense mapping, AIProposal persistence/lifecycle, worker integration, and lease-fencing/runtime-validation hotfixes (PRs #50–#55). The provider default model is `gemini-3.5-flash-lite` after the compatibility update; Gemini remains disabled until free-tier-only eligibility and billing safety are independently confirmed.
- Phase 2.5.1: persistent vocabulary workspace (PR #56): user-facing WordProfile and SenseNode CRUD, sense examples, and authenticated ADMIN/USER workspace access.
- Phase 2.5.2: graph visualization and interactive MeaningBond, WordformBond, and Cluster management (PR #57).
- CEFR assignment/filtering: optional manual CEFR (A1–C2) and Standard/Custom graph filters (PR #58); Custom mode expands exactly one hop.
- Phase 2.5.3: Import & AI Review workflow (PR #62): authenticated import, AIJobs status, and AIProposal APIs/UI for supported lexical types. UI coverage is narrower than the full batch/sense capacity of the API; see the Phase 2.6 roadmap.
- Phase 2.5.4: account isolation and role authorization E2E (PR #63). The script covers cross-user access/mutation, ADMIN/USER permissions, password operations, session revocation, logout, AIJobs/AIProposals, Bonds, and Clusters. CI passed on the exact PR head SHA for both push and pull_request events.
- Phase 2.6.1: Same Word Connection navigation and Directional Attribute authoring (PR #67): graph navigation between senses in one WordProfile; create/edit/clear/reverse controls for the three approved dimensions; endpoint reversal swaps LESS/GREATER semantics and preserves EQUAL; backend ownership checks and regression tests.
- Phase 2.6.2: Wordform Engine verification (PR #68): pure deterministic verifier with Level 4→3→2→1→0 precedence, evidence/status assessments, uncertainty handling, rejection of substring-only resemblance, and re-verification of candidates before AIProposal activation. Analysis schema is version 1.1.
- Phase 2.6.3: Similarity calibration evaluation (PR #70): deterministic offline evaluator and repeat-run metrics; full 60-example benchmark remains pending until a laptop is available.
- Phase 2.6.4: Antonym quality and review (PR #72): strict GRADABLE / COMPLEMENTARY / CONVERSE validation, fixed Antonym Strength 0, and readable AI classification metadata in proposal and graph review.
- Phase 2.6.5: AI Cluster Engine (PR #73): user-scoped Cluster context; validated CREATE, REPARENT, MOVE, MERGE and SPLIT operations; atomic AIProposal activation; ownership/hierarchy/membership revalidation; ChangeHistory linkage. CI passed on the exact final PR head. No schema/migration or provider activation.

**Current product distinction:** Phase 2.5 implementation is complete and merged. Automated CI coverage from PR #63 is not equivalent to production acceptance. Production checks still outstanding include cross-account isolation through the deployed app, password/session lifecycle, refresh reuse detection, and last-ADMIN protections. Production Neon migrations present at the 12 December/13 December deployment (12 migrations total) were confirmed applied through the Render build migration log.

## 2. Approved product and architecture constraints
- Frontend: React/TypeScript/Vite; backend: NestJS/TypeScript; Prisma 7; PostgreSQL.
- Production frontend: Cloudflare Workers Static Assets (one Worker); do not redirect this project to Cloudflare Pages.
- Production API: Render; database: Neon.
- Initial AI provider: Gemini, using backend-only credentials. No Ollama. Any backup provider remains deferred.
- No paid AI provider, paid fallback, hosting upgrade, or credit purchase without explicit approval.
- Supported lexical types: `WORD`, `PHRASE`, `IDIOM`; grammar structures are not supported.
- WordProfile pronunciation stores AmE IPA only. SenseNode requires POS and Vietnamese meaning; English definition is optional.
- CEFR band is an optional WordProfile attribute with values `A1`, `A2`, `B1`, `B2`, `C1`, `C2`; users assign it manually. AI assignment is deferred.
- Domain records must enforce user ownership in backend services and database constraints, not only in the UI.
- Preserve approved WordformBond, MeaningBond, Cluster, similarity calibration, conservative deduplication, ChangeHistory, and AI lifecycle semantics in the numbered guides. Directional Attributes support `INTENSITY`, `FORMALITY`, and `SPECIFICITY`; `CONNOTATION` and `CONTEXTUAL_SCOPE` are not approved. The matching database constraint migration `20261212000000_restrict_directional_dimensions` is merged in PR #60 and was included in the 11 migrations confirmed applied on Neon by Render build logs on 12 December 2026.
- AI proposes changes; backend validation enforces invariants; valid proposals auto-activate; invalid proposals are rejected.
- AIJobs and AIProposals are separate concepts. Quota exhaustion or temporary provider unavailability must leave work pending for later retry.

## 3. Phase roadmap

### Phase 2.0 — Documentation closeout
**COMPLETED** (PR #35).

### Phase 2.1 — Core Domain APIs
**COMPLETED** (PRs #37–38).

### Phase 2.2 — WordformBond and MeaningBond APIs
**COMPLETED** (PR #38).

### Phase 2.3 — Cluster and ClusterMembership APIs
**COMPLETED** (PR #39).

### Phase 2.4 — AI foundation and workflow
**COMPLETED** (PRs #41–#54).
- **2.4.1 Global CalibrationExamples — COMPLETED** (PR #41).
- **2.4.2 AIJobs Queue — COMPLETED** (PRs #42–43; final merge to main).
- **2.4.3 Gemini analysis and proposal lifecycle — COMPLETED**: Gemini provider (PR #50), analysis contracts (PR #51), source-sense mapping (PR #52), AIProposal persistence/lifecycle (PR #53), and AIJobs worker integration (PR #54).
  - Worker handles `ANALYZE_IMPORT`, user-scoped graph context, shared calibration examples, lease-fenced graph activation, proposal reuse, and retry/backoff.
  - Keep production Gemini disabled until free-tier-only eligibility and billing safety are independently confirmed.

### Phase 2.5 — Persistent Graph Workspace and end-to-end integration
**COMPLETED** (PRs #56–#63).
- **2.5.1 Vocabulary workspace — COMPLETED** (PR #56).
- **2.5.2 Graph visualization and relationships — COMPLETED** (PR #57).
- **CEFR band assignment and filtering — COMPLETED** (PR #58); its production migration was successfully applied on Neon as migration #10 on 12 December 2026.
- **2.5.3 Import & AI Review — COMPLETED** (PR #62): authenticated import/review surface and AIJobs/AIProposal integration. Gemini remains disabled; UI does not yet expose the full batch capacity or a complete visual proposal diff.
- **2.5.4 Account isolation and role authorization E2E — COMPLETED** (PR #63): CI validates owner scoping, role restrictions, cross-user access attempts, password operations, session revocation, logout, and graph/AI resource ownership. Production UI acceptance remains separate.

### Phase 2.6 — Linguistic Engines and workflow completeness
**Historical status at the PR #75 baseline (12 December 2026):** Phase 2.6.0–2.6.6 were complete and merged; 2.6.7 and 2.6.8 were then planned. This statement is superseded by the PR #99 implementation update at the top of this document.
- **2.6.0 — Documentation baseline and implementation-gap roadmap — COMPLETED (PR #64):** synchronize PR #63 status, distinguish CI from production acceptance, record remaining engine/UI gaps, and define acceptance criteria. Documentation-only; no code or production changes.
- **2.6.1 — Relationship authoring completeness: COMPLETED (PR #67).** Same Word Connection navigation; Directional Attribute create/edit/clear/reverse; endpoint inversion semantics; backend ownership enforcement and tests.
- **2.6.2 — Wordform Engine verification: COMPLETED (PR #68).** Dedicated verifier, Level 4→3→2→1→0 precedence, evidence/uncertainty handling, non-persistence of unsupported cases, activation-time re-verification, and analysis schema v1.1. The verifier checks internal consistency of supplied assessments; it does not independently authenticate external dictionary sources or prove etymological claims.
- **2.6.3 — Similarity calibration evaluation — COMPLETED (PR #70):** deterministic offline evaluator, coverage/data-quality diagnostics, descriptive score-error metrics, repeat-run consistency, separate Confidence reporting, and canonical-dedup preservation regression coverage. No provider calls, thresholds, fixed weights, automatic tuning, schema changes, or production database changes.
- **2.6.4 — Antonym quality and review — COMPLETED (PR #72):** validates all three internal subtype values through analysis parsing, API writes, and proposal activation; keeps Antonym label, Antonym Filter, and Strength 0; adds readable proposal/graph metadata.
- **2.6.5 — AI Cluster Engine — COMPLETED (PR #73):** batch analysis carries user-owned Cluster context; CREATE, REPARENT, MOVE, MERGE, and SPLIT are validated and revalidated before atomic activation, preserving ownership, hierarchy, canonical SenseNodes, Bonds, and ChangeHistory.
- **2.6.6 — Batch Import and Proposal Review UX — COMPLETED (PR #76, delivered to main through PR #75):** multi-item/multi-sense batch editor, local validation, idempotent retry behavior, AIJob lifecycle visibility, and structured AIProposal review.
- **2.6.7 — ChangeHistory and graph synchronization:** user-facing history and consistent graph refresh.
- **2.6.8 — Regression and integration closeout:** cross-engine tests and acceptance evidence.

See [13 — Implementation Gap Audit & Phase 2.6 Roadmap](docs/13_IMPLEMENTATION_GAP_AND_PHASE_2_6_ROADMAP.md) for the status matrix, dependencies, open questions, and acceptance criteria. See [Development History](docs/DEVELOPMENT_HISTORY.md) for the consolidated record of completed work. See [Development Roadmap](docs/14_DEVELOPMENT_ROADMAP.md) for engineering next steps and [UI Rework Roadmap](docs/15_UI_REWORK_ROADMAP.md) for the approved frontend redesign.

## 4. Next implementation order
1. **PR #115 closeout** — finish exact-head CI, reconcile code/documentation status, and keep all M7/M8/J work in this single PR. PR #114 is closed as superseded by the consolidated PR #115 (not merged).
2. **M8 external QA** — create/configure the isolated non-production R2 test bucket and credentials, run the live R2 workflow, then complete rendered desktop/mobile USER/ADMIN media and account-lifecycle QA. Record evidence against the exact tested commit.
3. **J / M9 production rollout** — after M8 external QA passes, configure the protected `lexigraph-production` environment, review production migrations and backup readiness, then run the manual main-only workflow with exact confirmations. Do not run it from a feature branch.
4. **UI-1.0 remaining QA** — continue responsive, accessibility, keyboard/focus, contrast/compositing, visual regression, and production evidence. Keep this distinct from media release acceptance.
5. **Production account/session acceptance** — verify two-user isolation, password change/reset, refresh rotation/reuse detection, logout revocation, and last-ADMIN protection against the deployed environment.
6. **Similarity benchmark** — run the offline 60-example evaluation when a laptop is available.
7. Keep Gemini disabled unless free-tier-only eligibility and billing safety are independently confirmed; never use paid fallback or automatic paid upgrades.

Automated CI passing does not establish production migration status, rendered UI acceptance, or live R2 integration. The M9 workflow deliberately blocks until M8 external QA is confirmed PASSED.

## 5. Operating rules
- Each implementation/documentation unit uses its own branch and PR.
- Inspect every CI check; fix failures and rerun until checks finish.
- Never report checks as passed while queued, pending, or in progress.
- Wait for the owner to merge unless explicit merge authorization is given.
- After merge, verify PR state and `main` HEAD.
- Do not claim tests/builds ran unless they actually ran.
- Do not alter approved product semantics, production data, or paid-service settings without explicit approval.

- **1.4.5 — 12 Dec 2026:** Recorded PR #75 main merge at `346187092db3a572a9755ec50c88e39cf73adc7a`, including Phase 2.6.6 delivery from PR #76; advanced the next phase to 2.6.7 and recorded the Gemini default model compatibility update.
- **1.4.3 — 12 Dec 2026:** Recorded PR #73 as merged at `22bf8a860a91f927e3c6c87e597db26cbda6d808`; closed Phase 2.6.5, advanced the next increment to Phase 2.6.6, and added the consolidated Development Roadmap (`docs/14_DEVELOPMENT_ROADMAP.md`).
- **1.4.2 — 12 Dec 2026:** Recorded PR #72 as merged; advanced the main baseline to `2ecda54d911ddba6c0fb63b74cf5089691deb06f`, closed Phase 2.6.4, and started Phase 2.6.5 AI Cluster Engine.
- **1.4.1 — 12 Dec 2026:** Recorded PR #71 documentation closeout as merged; advanced baseline to `8bf246784842cb2dd582620ea49e6f50c1e30343` and started Phase 2.6.4 Antonym quality/review.
- **1.4.0 — 12 Dec 2026:** Recorded PR #70 as merged; closed Phase 2.6.3, advanced the baseline to merge commit `a6e504462c69c870d4dcdb33945a38124bc064dd`, and set Phase 2.6.4 Antonym quality/review as the next increment.
- **1.3.9 — 12 Dec 2026:** Recorded PR #69 as the current main baseline; documented the Phase 2.6.3 evaluation contract and offline, provider-free evaluation workflow.
- **1.3.6 — 12 Dec 2026:** Added the consolidated Development History covering merged repository work from PR #1 through PR #64; updated the main baseline to PR #64 and marked Phase 2.6.0 complete.
- **1.3.5 — 12 Dec 2026:** Recorded PR #63 and completion of Phase 2.5.3/2.5.4; corrected the baseline to merge commit 25f3feb; separated automated CI from production acceptance; and published the Phase 2.6.0 implementation-gap audit and roadmap.
- **1.3.4 — 12 Dec 2026:** Recorded PR #60 merge, synchronized the main baseline, and updated the Directional Attribute migration status to merged but not confirmed applied on Neon.
- **1.3.3 — 12 Dec 2026:** Corrected Directional Attribute scope to `INTENSITY`, `FORMALITY`, and `SPECIFICITY`; clarified migration-by-migration Neon status; synchronized the baseline after PR #59; and recorded outstanding implementation and acceptance work.
- **1.3.2 — 11 Dec 2026:** Recorded PR #58 merge; synchronized the roadmap and product status with CEFR assignment/filtering, noted that production migration application remains unverified, and corrected the next implementation sequence.
- **1.3.1 — 11 Dec 2026:** Recorded PR #57 merge and Phase 2.5.2 graph workspace completion; documented approved CEFR band assignment and Standard/Custom graph-filter behavior.

## 6. Changed history

- **1.5.17 — 12 Dec 2026:** Recorded PR #95 merge at `9878af645f162c01a1a03cddbe6563110a5548d9`, successful PR-head CI #1043 and main-push CI #1044, and successful Netlify/Cloudflare preview deployment reports. Clarified that these previews do not establish production deployment and that rendered custom HEX QA remains open.

- **1.5.16 — 12 Dec 2026:** Recorded PR #94 merge at `eaa74cbc53d4870437ad20d5722915d9668360bf` and successful main-push CI #1032. Follow-up source audit identified and corrected the custom HEX live-preview defect; valid values now preview immediately, invalid/incomplete values remain unapplied, and regression tests cover both paths.

- **1.5.15 — 12 Dec 2026:** Recorded PR #93 merge at `a742b9b7f58a660f785edf7fe86714410a1d8fe9`, main-push CI #1027 success, owner-reported Light Mode Save + Reload success, and source-level review of authenticated owner-scoped Appearance API behavior. Updated the QA checklist to distinguish verified evidence from remaining manual and production checks.
- **1.5.14 — 12 Dec 2026:** Updated the UI-1.0 QA checklist to test the merged Appearance/Theme Engine, corrected stale Light Mode sequencing instructions, and aligned the roadmap status and next-step order. PR #93 CI passed; awaiting owner merge.
- **1.5.13 — 12 Dec 2026:** Recorded PR #92 merge at `f7287dd9b81d53d41bd9d5e94bf181519aee7398`, the merged per-account Theme Engine, and successful main-push Lexigraph CI run #1012. Clarified that CI used its test database and does not confirm the new migration on Neon production. Updated the next order to documentation sync, rendered UI QA, and the separately gated background-storage workstream.

- **2.6.4 implementation — 12 Dec 2026:** Merged PR #72: strict Antonym subtype validation, fixed Strength 0, proposal review metadata, and graph classification detail.
- **2.6.3 implementation — 12 Dec 2026:** Merged PR #70: deterministic calibration evaluator and offline CLI, coverage/data-quality diagnostics, error metrics, repeat-run consistency, separate Confidence reporting, and canonical-dedup regression coverage. CI passed on the merged PR; no actual 60-example benchmark has been run yet.
- **2.6.2 implementation — 12 Dec 2026:** Added deterministic Wordform verification, precedence/evidence/uncertainty checks, activation-time re-verification, and analysis schema v1.1 (PR #68).
- **2.6.1 implementation — 12 Dec 2026:** Added graph-level Same Word Connection navigation, Directional Attribute authoring, clearing, and endpoint reversal with direction inversion (PR #67); merged after CI passed.
- **1.3.8 — 12 Dec 2026:** Recorded merged PRs #67–#68 and advanced the next phase to Similarity calibration evaluation.
- **1.3.7 — 12 Dec 2026:** Recorded PR #65 as the current main baseline and prepared the detailed implementation scope for Phases 2.6.1 and 2.6.2 before code changes.
- **1.2.7 — 11 Dec 2026:** Recorded successful production ADMIN/USER bootstrap and login verification; updated Cloudflare/Render/Neon deployment state; corrected Phase 2.4.1/2.4.2 completion and remaining Phase 2.4.3/2.5 roadmap.

- **1.5.1 — 12 Dec 2026:** Verified PR #81 merge and exact-head CI success; began form/feedback semantic tokenization with 11 exact-value tokens while preserving rendered colors.
- **1.4.8 — 12 Dec 2026:** Synchronized the live baseline to PR #78 merge commit `11b7b76d3f8eafe0fa7536b89e417bfc1a345b59`; corrected the current phase and recorded the source audit findings before UI-1.0 implementation.
- **1.4.7 — 12 Dec 2026:** Expanded the UI Rework roadmap with the owner's approved Background Image Scope C: application-wide, per-workspace (Vocabulary, Graph, Import), and individual panel/card backgrounds. Added UI-1.0A–UI-1.0C upload/storage, editor/preview, persistence, authorization, inheritance, and security requirements. No storage provider, quota, paid service, or system-wide ADMIN override was approved.

### UI-1.0 implementation update — 12 December 2026
- PR #82 merged at `b2c9dbc31bd350059de6de98a0d9ed0797ec973d`; Lexigraph CI passed on exact PR head SHA `dbaec59bb28d93aacfa1e82e1f62db1eddc674ad`.
- PR #83 merged at `52209521af250c7cd2b8df2b471078607bbc0bb5`; Lexigraph CI passed on exact PR head SHA `5c0f1f1da13197455b23c964beff797049596e2b`, and Netlify Deploy Preview passed. Graph Similarity, Antonym, Wordform, and selected-node relationship colors remain distinct.
- PR #84 merged at `87674da1ea89a4efc3d71214bc43c1a11ff47d4f`; it added 8 Import workspace semantic tokens while preserving existing values. Exact-head Lexigraph CI and Netlify Deploy Preview passed.
- These slices do not introduce Light Mode, theme controls, persistence, API/schema/migration changes, background storage, AI/provider changes, or production deployment.

### User Guide — technical direction recorded (12 December 2026)
- The owner will write and maintain the end-user Guide; the Guide should teach users through clear, step-by-step instructions. The assistant must not take over authorship of the actual user-facing guide articles.
- Keep three concerns separate: **Guide Content** (owner-authored source), **Guide Renderer** (turns the source into consistent step-by-step UI), and **Guide UI** (navigation, search, progress, and responsive reading experience).
- Content should be version-controlled in the repository and kept separate from developer documentation and the development history. Markdown files are a candidate source format, but the authoring format/editor has not yet been selected.
- A step may eventually support a title, instruction text, optional image, and optional Tip/Warning/Example callout. The exact schema and component syntax remain undecided.
- The Guide must describe shipped behavior only and be updated alongside relevant product/UI changes. USER and ADMIN access, including any role-specific sections, remains to be specified in the detailed scope.
- Search, table of contents, Previous/Next navigation, progress indication, contextual help, and article-versus-wizard presentation are candidates for the Guide UI; none is approved as a final interaction design yet.
- No Guide UI, renderer, article content, authoring editor, database/API work, or new dependency has been implemented or authorized.


### Historical UI-1.0 next implementation focus at PR #85 (superseded by PR #92)
- PR #85 completes the current semantic-token migration in `src/styles.css`: 149 root-level color tokens and no non-token HEX/RGB/HSL literals remain in that stylesheet.
- The post-merge scan found no direct HEX/RGB/HSL literals in the five main React workspace/app components; Graph SVG colors are assigned through CSS classes. `index.html` retains the initial Dark Navy `theme-color` meta value for now.
- Next, complete the visual/accessibility audit: calculate text and control contrast for the existing Dark Navy tokens, inspect keyboard-visible focus states, test responsive layouts, and perform rendered visual regression checks across auth, navigation, Vocabulary, Graph, Import, and admin views. Preserve distinct Graph relationship colors.
- This was the planned sequence at the PR #85 baseline and is superseded by PR #92, which implemented Light Mode, the Appearance editor, and account-level persistence. The remaining visual/accessibility and production deployment checks are still open.

- **1.5.6 — 12 Dec 2026:** Recorded PR #85 merge at `afd2379d13324ad6ab6e8aed61fc9ed810c36785`; confirmed exact-head Lexigraph CI and main-push CI success, recorded the failed Cloudflare PR preview, and updated the post-merge source/theme audit. The next UI-1.0 gate is contrast, focus, responsive, visual-regression, and deployment verification.


### UI-1.0 accessibility and contrast audit — preliminary source-level fixes (12 December 2026)
- PR #86 merged at `77ea46bc00dae2fe53687656b89dd8edc48c3713`; this is the baseline for the next UI-1.0 slice.
- Source inspection found that `:focus-visible` styling was absent globally and graph nodes explicitly suppressed outlines despite being keyboard-operable. Added a consistent visible focus outline and a distinct focus stroke for SVG graph nodes.
- The graph canvas container previously used `role="img"` around interactive SVG descendants, which could flatten/hide the child button semantics from assistive technology. Moved the accessible group label to the SVG and retained the keyboard-operable node buttons.
- Keyboard Space/Enter activation now prevents the default Space scroll behavior while selecting a graph node.
- The `--color-text-placeholder` token measured 3.63:1 against the input surface, below the WCAG AA 4.5:1 target for normal text. Adjusted it to `#8a97ad`, measured at 5.88:1 against `#111a2d`.
- Preliminary contrast calculations for selected primary, secondary, muted, supporting, form-label, input, status, and Graph relationship tokens met 4.5:1 against the tested solid base surfaces. This is not a full contrast certification: translucent surfaces, all token pairings, disabled states, small Graph labels, and rendered UI still require review.
- Responsive CSS breakpoints exist across auth/admin, Vocabulary, Graph, and Import workspaces (including 980/900/850/680/600/560px thresholds). Source inspection is not a substitute for rendered mobile/desktop testing.
- Browser-based visual regression, keyboard traversal with assistive technology, Cloudflare production deployment of the merged main commit, and end-to-end viewport testing remain unverified.

- **1.5.7 — 12 Dec 2026:** Recorded the preliminary UI-1.0 contrast/accessibility audit and PR #87's focus-visible, Graph keyboard semantics, and placeholder-contrast fixes. Rendered responsive and assistive-technology verification remain open.
- **12 Dec 2026:** PR #90 merged at `6cd068300044ab808f1ff159f0ff7b022ef35341`; exact-head Lexigraph CI, Netlify Deploy Preview, and Cloudflare preview deployment succeeded. Main-production deployment and manual UI-1.0 QA remain open.
- **1.5.11 — 12 Dec 2026:** Recorded PR #90 merge, exact-head Lexigraph CI and Netlify success, and Cloudflare preview deployment success after aligning the Worker name and adding the required `previews` block. Production deployment of the resulting merged main commit remains a separate verification item.


### UI-1.0 — PR #87 merged and responsive QA protocol prepared (12 December 2026)
- PR #87 merged at `0a158f744772dcc5ba1f1da3419229c5de32c393`; exact-head Lexigraph CI and Netlify Deploy Preview passed.
- Added global `:focus-visible` indication, Graph SVG node focus styling, corrected interactive Graph ARIA grouping, Space-key default prevention, and placeholder contrast adjustment.
- Source inspection confirms responsive breakpoints and workspace stacking rules; this is not browser-rendered verification.
- Added `docs/16_UI_1_0_RESPONSIVE_VISUAL_QA.md` with viewport matrix (320/390/430/768/1024/1440px), USER/ADMIN checks, workspace-specific tests, keyboard/assistive-technology checks, contrast requirements, visual regression checks, and Cloudflare deployment verification.
- UI-1.0 remains open until the checklist is executed and evidence is recorded. The former sequencing restriction on Light Mode and Appearance persistence was superseded by PR #92; those features are now merged, while QA remains outstanding.


### UI-1.0 Theme Engine implementation — PR #92 merged (12 December 2026)
- PR #92 merged to `main` at `f7287dd9b81d53d41bd9d5e94bf181519aee7398`.
- Adds authenticated, owner-scoped appearance preferences through `GET/PATCH /api/users/me/appearance`; ownership is derived from the authenticated session.
- Adds nullable JSONB appearance preferences to User with a safe Dark Navy fallback; implements Dark/Light mode, accent presets/custom HEX validation, runtime theme switching, live preview, reset, and the Appearance page.
- Existing Graph Similarity, Antonym, Wordform, and selected-node colors remain distinct from the user accent.
- Exact main-push Lexigraph CI run #1012 (run ID `48980985706`) completed successfully. Its Prisma migration checks/application used the CI test database.
- **Production migration caveat:** this CI result does not prove that the appearance migration has been applied to Neon production. No production migration is asserted here.
- **Remaining:** complete rendered UI, contrast/compositing, keyboard/focus, assistive-technology, responsive viewport, and Cloudflare production deployment verification. Use `docs/16_UI_1_0_RESPONSIVE_VISUAL_QA.md` and record evidence.
- Background image upload/editor is not included in PR #92. No storage provider or paid service has been selected; UI-1.0A–UI-1.0C remain gated on a documented cost and security decision.


### UI-1.1 Navigation Cleanup — PR #100 merged (13 December 2026)
- Removed the retired Import Prototype navigation entry, page state, page title mapping, and component render from the authenticated app shell.
- Deleted the obsolete `src/PrototypeWorkspace.tsx` prototype-only workspace.
- Kept the production Import & AI Review workflow and all other navigation entries unchanged.
- No API, schema, migration, provider, production-data, or deployment changes.


### UI-1.2 Vocabulary Redesign — implementation in PR (13 December 2026)
- The compact library row now shows only the English headword and its meaning count; lexical type, CEFR, IPA, and other metadata are not shown in the list.
- The selected Word Profile remains in the adjacent detail pane with existing fields and CRUD operations preserved.
- Mobile list layout switches to one column at narrow widths; the existing split view stacks responsively below 900px.
- No API, database/schema, migration, AI provider, or production data changes.


### UI-1.2 Vocabulary Redesign — PR #101 merged (13 December 2026)
- PR #101 merged to `main` at `7485b48da7c1e2f7ddd88baab52eb97fb8c75f5f`; exact-head CI run #49048560362 passed.
- Vocabulary library rows now show only the English headword and meaning count. The complete Word Profile detail pane and existing CRUD/API behavior remain available.
- Narrow mobile library rows use a single column. No API, database/schema, migration, AI provider, or dependency changes.
- Main-push CI for the merge commit is run #49048946725 and was still in progress when UI-1.3 work began.

### UI-1.3 Unified Import — implementation in progress
- One Add Vocabulary navigation entry groups Manual Entry and AI Batch Import as sibling modes.
- Manual Entry continues to use the existing WordProfile/SenseNode/SenseExample APIs; AI Batch Import continues to use the existing AIJobs/AIProposals pipeline.
- The two workflows remain separate in validation, persistence, processing, and backend lifecycle. No extra AI/provider call, approval gate, schema, migration, or dependency is introduced.


### UI-1.3 Unified Import — PR #102 merged (13 December 2026)
- PR #102 merged to `main` at `5e40b44c4bce0f770c238cc9f10816173d6e5c55`; exact-head CI run #49049173028 passed.
- Navigation now has one Add vocabulary entry with Manual Entry and AI Batch Import tabs. The original WordProfile/SenseNode CRUD and AIJobs/AIProposals workflows remain independent.
- No API, database/schema, migration, AI provider, production data, or dependency changes.
- Main-push CI for the merge commit was run #49049470950; it was still running when UI-1.4 work began.

### UI-1.4 Graph Focus Mode — implementation in progress
- Added a viewport-level focus state to the Graph workspace, with an explicit exit control.
- Focus mode suppresses nonessential stats, relationship-management panels, clusters, and selected-meaning details while expanding the graph canvas.
- The normal workspace remains unchanged when focus mode is off. No persistence or backend changes.


### UI-1.4 Graph Focus Mode — PR #103 merged (13 December 2026)
- PR #103 merged to `main` at `d5ccc26f2792377b3bda1be6a5a075b49d36aee4`; exact-head Lexigraph CI run #49049599261 passed.
- Graph Focus Mode adds an explicit focus/exit control, expands the graph canvas to the viewport, and suppresses nonessential panels while preserving graph controls and selections.
- No API, database/schema, migration, provider, production-data, or dependency changes.

### UI-1.5 Bond Management — PR #104 merged (13 December 2026)
- PR #104 merged to `main` at `355ceca345fdc43939c7cedf50a95b105f0f49b8`; exact-head CI run #49050262927 passed and main-push CI run #49052802649 passed.
- Bond Management now separates Meaning Bonds, Wordform Bonds, and Directional Attributes into dedicated tabs with category-specific filtering.
- Existing relationship APIs, validation, strength/level/evidence behavior, directional reversal, and Clusters remain unchanged.
- No API, database/schema, migration, provider, production-data, or dependency changes.

### UI-1.6 Account & Admin UI — PR #105 merged (13 December 2026)
- Refreshes first-time ADMIN setup and sign-in with a responsive two-column introduction and focused form layout.
- Reworks ADMIN Overview into an account-control dashboard with clear account directory, single-ADMIN, and USER-creation policy information.
- Improves User Management with account search, role filtering, clearer account identity, loading/empty states, and more explicit create/details/password-reset sections.
- Reorganizes Account Settings password changes and explains session revocation behavior.
- Preserves existing authentication, refresh-token, setup, user-management, and password endpoints; no role or authorization changes.
- No API, database/schema, migration, provider, production-data, or dependency changes.


### UI-1.6 Account & Admin UI — PR #105 merged (13 December 2026)
- PR #105 merged to `main` at `0ecd475b181c2e3bc22274c3ea62a8ca45d0abfa`; exact-head CI run #49053578228 passed and main-push CI run #49060160785 passed.
- Refreshes first-time setup/sign-in, ADMIN Overview, User Management, and Account Settings.
- Preserves setup/login/refresh-token flows, ADMIN/USER authorization, single-ADMIN policy, USER-only account creation, pagination, password verification, and session revocation.
- No backend/API, database/schema, migration, provider, production-data, or dependency changes.

### UI-1.7 Final QA & Documentation — in progress
- PR #106 merged at `9e817134521965cda096f7d1e33277b23ed41b48`; main-push CI run #49071405897 passed.
- PR #107 merged at `7a415abb209724114b9795d4ff5ed9d3a4585f69`; exact-head CI run #49071943262 and main-push CI run #49075218867 passed.
- Adds roving keyboard focus to Bond Management tabs (Arrow Left/Right, Home/End) and explicit accessible names to interactive SVG meaning nodes.
- Source-level checks are recorded; manual screen-reader, responsive, contrast, USER/ADMIN browser, and production deployment checks remain open.
- Reconcile roadmap, implementation history, README, and QA checklist with merged PRs #100–#105.
- Perform source-level review and CI validation for the completed UI phases; do not represent unperformed browser, screen-reader, contrast, or production deployment checks as passed.
- Keep UI-1.0 manual QA gates open. Media architecture is now decided and documented; implementation remains gated on R2 free-tier/billing verification, read/request/egress protection, restore-request SLA, quota-reservation design, and explicit provisioning approval.


### Media System architecture decisions — PR #110 merged (15 December 2026)
- PR #110 merged to `main` at `fd7747905ae1acc4dc07c2713020c93546fa3d4b`. See `docs/17_MEDIA_SYSTEM_TECHNICAL_SPEC.md` for the full source of truth.
- Open gates before implementation: verify R2 free-tier and billing controls; define read/request/egress budget protection; define the maximum pending restore-request duration; design safe concurrent replacement quota reservations; decide EXIF metadata handling and compression/resizing.
- No code, schema, migration, bucket, paid resource, or deployment was created by this documentation update.


### PR #113 — follow-up audit update (16 December 2026)
- Approved panel-key policy A implemented: only `page-content` and `content-card` are accepted. API validation and PostgreSQL CHECK constraint now enforce the same allowlist; migration removes unsupported legacy panel rows before tightening the constraint.
- Public MediaAsset responses now use an explicit safe-field serializer rather than removing only the object key, preventing internal hashes and relation data from escaping.
- Corrected Media System specification statements: root lockfile synchronization was completed in commit `9125606`; CI status must be reported against the exact latest PR head; frontend refresh behavior is event-driven rather than periodic.
- No production migration, R2 bucket provisioning, production credentials, or deployment was performed. CI for the new commit is pending.


### PR #113 — signed URL cache and additional service regression coverage (16 December 2026)
- Added an in-memory frontend read-URL cache keyed by `assetId:version`; cached URLs are reused until 30 seconds before expiry, and the cache is cleared when account identity changes.
- Test-coverage reconciliation on 16 December found that an earlier summary overstated service coverage. The suite now explicitly tests upload input guards, cross-account completion denial, panel-key validation, ADMIN-to-ADMIN preference restrictions, expired-reservation rejection/cleanup queueing, idempotent completion with safe-field serialization, unpublished system-avatar rejection, quota boundaries, background count, and replacement credit.
- Exact-head CI passed on commit `3d3307c52839dff6994c550f0ccc9b055dba6472`: push run `49676144310` and pull_request run `49676154658` both succeeded. This is the latest verified code head before this documentation update.
- PR #113 remains Draft and unmerged. No production migration, R2 provisioning, production credentials, or deployment was performed.


### PR #113 — quota boundary regression coverage (16 December 2026)
- Added upload-intent tests proving the 150 MiB account quota accepts an exact-boundary upload and rejects a request that would exceed it by one byte. These tests use valid UUID fixtures.
- Added background-count tests proving the fifth uploaded background is accepted and a sixth is rejected.
- Added replacement quota-credit coverage proving the old asset's committed size is credited during replacement.
- Exact-head CI passed on commit `009dd54298999e7fe5d66e45efc08fefad40fb17`: push run `49676774733` and pull_request run `49676782511` both succeeded. PR #113 remains Draft and unmerged; no R2 provisioning, production migration, credentials, or deployment was performed.

### PR #113 — final audit checkpoint (16 December 2026)
- Removed the remaining fixed 120-second signed-URL refresh loop in `MediaWorkspace.tsx`; read URLs are cached by asset ID and version, reused until 30 seconds before expiry, and refreshed after media changes or when the page becomes visible. The cache is cleared when account identity changes.
- JPEG metadata sanitation now removes COM comment segments. Added real JPEG comment-removal/decoding and WebP sanitation/decoding tests. Invalid background scope keys/settings now raise HTTP 400 (`BadRequestException`) instead of surfacing as generic server errors.
- Added quota regression tests for the exact 150 MiB boundary, one-byte-over rejection, the fifth/sixth background boundary, and replacement quota credit. The checked-in MediaService test suite still does not include expiry-cleanup or idempotent-completion tests; do not claim those are covered.
- Exact-head CI passed on `f066bb33c6ef332c9b5aa9c917cd9fcf51c1cec8`: push run `49717698331` and pull_request run `49717706575`; 35 test files and 238 tests passed, plus frontend/backend builds, Prisma checks, migration application, PostgreSQL verification, and API readiness checks.
- Remaining review items: (1) the deletion worker reclaims PROCESSING jobs after 10 minutes without a unique lease/fencing token; a late worker can race with a reclaimed worker and overwrite a completed job status; (2) if best-effort staging-object deletion fails, a still-valid/replayed PUT URL can recreate an untracked staging object, and no orphan sweeper currently reconciles it. Lease/schema or orphan-tracking changes need review before relying on R2 cost controls.
- PR #113 remains Draft and unmerged. No R2 bucket, production credentials, production migration, deployment, or paid service was provisioned.

### PR #113 — MediaService lifecycle test completion and remaining storage risks (16 December 2026)
- Added MediaService regression tests for expired upload reservation rejection and deletion-job queueing, idempotent completion of an already-active asset with safe response-field checks, and rejection of unpublished system avatars.
- Exact-head CI passed on `f066bb33c6ef332c9b5aa9c917cd9fcf51c1cec8`: push run `49717698331`, pull_request run `49717706575`; 35 test files and 238 tests passed.
- Remaining storage risks are explicitly recorded: the 10-minute PROCESSING-job reclaim is not lease-fenced; best-effort staging cleanup can leave an untracked object if the still-valid PUT URL is replayed, and an orphan sweeper is not implemented.
- PR #113 remains Draft and unmerged. No R2 bucket, production credentials, production migration, deployment, or paid service was provisioned.

### PR #113 — D/M3 lifecycle and storage hardening (16 December 2026)
- Deletion worker uses the `updatedAt` timestamp returned by its PROCESSING claim as a fencing token. Every completion, defer, and failure update compares `(job id, PROCESSING, updatedAt)` and advances `updatedAt`; a reclaimed job invalidates the old worker's token. No schema migration was needed.
- Added signed ListObjectsV2 URLs restricted to the `users/` and `system/` prefixes. The maintenance sweep compares listed keys with current MediaAsset object keys from non-DELETED rows and deletes only unreferenced managed objects older than 20 minutes. This exceeds the 15-minute maximum presigned PUT lifetime by a five-minute safety margin. It scans up to five 1,000-key pages per run, resumes pagination in process memory, runs at most every 15 minutes, and meters each list request as Class A. Failed sweep attempts are throttled too, preventing repeated Class A consumption if bucket-list permission is missing.
- Added tests for deletion lease fencing/stale-worker rejection, orphan selection and age/reference protection, ListObjectsV2 signing restrictions, sweep throttling, successful verified upload finalization, and reserved-size mismatch rejection/cleanup.
- Important replay edge case: the sweep deliberately excludes MediaAsset rows already marked DELETED from its reference set. A still-valid staging PUT URL can recreate an object after the deletion job finishes; excluding DELETED rows lets the age-guarded sweep remove that replayed object rather than protecting it forever.
- Exact code-head CI passed on `c486b21c9596c9c9d8c63226829507eb13b86bc6`: push run `49721664383`, pull_request run `49721672976`; 35 test files and 244 tests passed, plus frontend/backend builds, Prisma validation/migration checks, PostgreSQL verification, and API readiness checks.
- Remaining M3 release gate: real R2 ListBucket permission/signature behavior and real browser PUT/GET/DELETE must be validated against a separately approved test bucket. The deployment R2 API token must permit bucket listing as well as managed-object read/write/delete. No bucket or credentials have been provisioned.
- PR #113 remains Draft and unmerged. No production migration, production credentials, bucket provisioning, deployment, or paid service was performed.


### M7 + M8 — approved scope and execution boundary (16 December 2026)
- Owner approved full account/data purge after seven-day retention. Scope includes all USER-owned vocabulary, senses/examples, bonds, clusters, AI jobs/proposals, ChangeHistory, sessions, appearance/preferences, and user-owned Media. Shared CalibrationExample and system-owned media remain untouched. Username stays reserved until purge completes.
- Recovery is ADMIN-assisted: USER contacts ADMIN; ADMIN creates and decides the request. Pending requests pause purge for at most seven days; rejection/expiry resumes deletion. Approval is allowed only before purge begins and while data/media remain recoverable. Restored accounts must sign in again; old sessions are never revived.
- Owner approved a separate non-production R2 test bucket. This session has no Cloudflare provisioning connector or test credentials; live bucket creation and transfer tests are blocked pending access. Mocked tests and CI harness can proceed.
- Started branch `feat/media-m7-m8-deletion-recovery-integration-qa` from PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d`. No production bucket, credentials, migration, or deployment is authorized.


### PR #114 — M7 implementation and M8 test checkpoint (16 December 2026)
- PR: https://github.com/struczentv-hash/lexigraph-beta/pull/114
- Branch: `feat/media-m7-m8-deletion-recovery-integration-qa`; current code checkpoint before documentation reconciliation: `516d6c57474d27928a44962ca4bb349104ef7f3f`.
- M7 backend: seven-day retention request; immediate session revocation; login, refresh, and authenticated-request blocking; ADMIN-only recovery request creation/list/approval/rejection; seven-day maximum pause after the original deletion deadline; durable SKIP LOCKED purge worker with retries; owner-scoped media cleanup coordinated with the M3 deletion queue; ADMIN protection; preserved global CalibrationExample and system-owned media; username remains unique until final USER-row purge. Recovery decision records deliberately survive the final USER purge.
- M7 UI: USER account settings include a username-confirmed deletion request. ADMIN User Management can create recovery requests and review/approve/reject pending requests.
- M8 code: auth/deletion/recovery unit tests and PostgreSQL checks for ADMIN protection, deletion-job cascade, recovery-audit retention, shared CalibrationExample preservation, and username reuse. Added `npm run api:verify-r2-live`; the harness refuses to run unless `R2_TEST_BUCKET_ISOLATED=true` and `R2_TEST_BUCKET_CONFIRM` exactly matches the configured bucket name.
- Exact code-head CI passed on `516d6c57474d27928a44962ca4bb349104ef7f3f`: push run `49737239180` (#1319), PR run `49737245568` (#1320); 37 test files/253 tests passed, plus frontend/backend TypeScript/build, Prisma validation/migration synchronization, PostgreSQL constraints, and PostgreSQL-backed HTTP E2E. The HTTP E2E now exercises USER deletion, immediate access/login/refresh revocation, ADMIN recovery listing/creation, seven-day pause, rejection/resume, approval, audit persistence, and fresh sign-in after recovery.
- Not yet verified: actual R2 test-bucket CORS/PUT/GET/DELETE/ListObjectsV2/expiry behavior, ListObjectsV2 pagination under multiple pages, missing-permission behavior, signed URL replay against the backend finalization path, and rendered desktop/mobile USER/ADMIN workflows. The live harness has not been run because no isolated R2 test bucket or credentials are available in this session.
- PR #114 was not merged and is now closed as superseded by PR #115. No production bucket, production credentials, production migration, deployment, or paid service has been provisioned.


### PR #114 — HTTP lifecycle E2E added (16 December 2026)
- Latest code head: `516d6c57474d27928a44962ca4bb349104ef7f3f`.
- Push CI #1319 (`49737239180`) and PR CI #1320 (`49737245568`) passed. Unit suite: 37 test files / 253 tests passed.
- PostgreSQL-backed HTTP E2E now verifies the full USER deletion and ADMIN recovery path: seven-day timestamp persistence, immediate access/login/refresh revocation, username reservation, ADMIN-only recovery listing/creation, pause deadline, rejection resuming the original schedule, approval restoring the account, audit actor/decision persistence, and the requirement to sign in again after recovery.
- Login and deletion now share a per-account advisory lock with an in-transaction deletion-state recheck; recovery decisions and purge-start are serialized on the USER row. Cancelled M3 media deletion jobs are reactivated when account purge clears all media references.
- Remaining external gates are unchanged: live isolated R2 execution and rendered desktop/mobile QA. PR #114 is closed as superseded by PR #115 (not merged) and is superseded by the consolidated PR #115; J/M9 is requested and prepared but remains gated on those external QA results.


### Isolated R2 live-QA workflow prepared
- Added `.github/workflows/r2-live-qa.yml`, restricted to the PR #115 feature branch on push plus manual dispatch. It skips safely until all dedicated test-bucket secrets and the CORS origin variable are configured.
- The live harness now also rejects bucket names without a `test`, `testing`, `sandbox`, `staging`, `nonprod`, or `dev` marker, and still requires exact-name confirmation.
- Required GitHub Actions secrets: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_TEST_BUCKET_NAME`, `R2_TEST_BUCKET_CONFIRM`. Required repository variable: `R2_TEST_CORS_ORIGIN`. Never paste R2 secrets into chat.
- No bucket or credentials have been created by this workflow. The live test remains pending until the owner creates an isolated bucket and configures these secrets.


### R2 workflow access control
- The isolated R2 job now targets the GitHub Environment `lexigraph-r2-test`. Configure that environment with a required reviewer and place all R2 credentials there as environment secrets; configure `R2_TEST_CORS_ORIGIN` as an environment variable.
- The latest workflow run `49737932167` (#1) completed successfully by taking the safe-skip path because no test-bucket secrets are configured. This is not a live R2 test pass.


## PR #115 — Main audit, M7/M8 consolidation, and M9 production rollout
- GitHub verification on 16 December 2026 found PR #114 still `open` with `merged=false`; `main` remains at PR #113 merge commit `f6b61d5bc9e372c0f37e000d7695297f98ad197d`. PR #114's implementation is carried forward in PR #115, whose base is `main`; PR #114 was subsequently closed as superseded, not merged.
- Main-vs-PR114 review found stale project status in README, Development Roadmap, Media System Technical Specification, and Production Progress & Handover. PR #115 reconciles the current source-of-truth status and preserves historical entries as history rather than current deployment evidence.
- Code audit hardened AccountDeletionJob worker claims with the existing `updatedAt` timestamp as a fencing token, matching the M3 MediaDeletionJob approach. All stale-worker cleanup, retry, and defer transitions now require the exact PROCESSING claim timestamp. No schema migration is needed.
- J/M9 production rollout is documented and wired to a manual, main-only, protected GitHub Environment workflow. It requires exact `DEPLOY` confirmation and `PASSED` confirmation for M8 live R2 and desktop/mobile QA; it validates production configuration, applies migrations, triggers Render, deploys Cloudflare Workers, and runs post-deploy smoke checks.
- Owner requested J/M9 execution in this turn. The production workflow has not been run: GitHub Environment secrets, Cloudflare/Render access, production R2 bucket configuration, and M8 external QA evidence are not available in this session. No production database, bucket, credentials, or deployment has been changed.


### PR #115 — Production R2 preflight hardening

- Before production migration, the rollout workflow builds the API and runs `npm run api:verify-production-r2`. This read-only preflight creates a short-lived signed PUT URL without uploading an object, checks the exact Worker-origin PUT CORS response, and performs one bounded ListObjectsV2 request under `users/` to verify bucket-list permission. It does not print object keys or credentials and does not upload/delete objects; the ListObjectsV2 request is one Class A operation outside the app meter.


### PR #114 superseded by PR #115 — 16 December 2026
- GitHub verified PR #114 was open/unmerged while main remained at PR #113's merge commit. Its complete implementation was carried into PR #115; PR #114 was subsequently closed as superseded, not merged.
- Added a supersession comment to PR #114 and closed it without merging, so PR #115 is the single active review target as requested. PR #114 is closed, not merged; its code remains present in PR #115.


### Card-free Media System provider assessment — 17 December 2026

- Owner selected policy A: no service requiring a payment card/payment method, no pay-as-you-go, no automatic billing or paid upgrade. R2 remains disabled; do not add a card, provision a bucket, or add production credentials.
- Completed a first-party documentation review of Neon Object Storage, Cloudinary Free, and ImageKit Free. Full comparison and source links are in docs/18_CARD_FREE_MEDIA_STORAGE_ASSESSMENT.md.
- Neon Object Storage is the owner-selected provider: 5 GB per Free project, S3-compatible presigned PUT/GET, ListObjectsV2, private buckets, Singapore region support, and Neon states its Free plan requires no credit card. It is compatible in principle with the existing media flow.
- Critical caveat: Neon Free's 5 GB monthly public network transfer is shared across Postgres, Object Storage and Functions; exceeding it suspends project compute and returns HTTP 402 until reset. A transfer guard and provider-specific integration tests are required before implementation.
- Cloudinary Free is no-card but has a shared 25-credit soft quota and possible account disablement after repeated overuse. ImageKit is not approved because no-card activation was not explicitly confirmed in the reviewed official docs. Postgres BYTEA is only a fallback due to database coupling and limited 1 GB Free database storage.
- This initial assessment was documentation-only. Subsequently, the owner created and confirmed the Neon bucket `lexigraph` and created a storage credential; the owner supplied the S3 endpoint and Singapore region. No payment method, application code, schema, migration, production data, Render/GitHub secret, or deployment was changed.
- **Next:** verify bucket privacy, exact credential permissions, Neon Free plan status and current shared transfer usage; design fail-closed egress controls; then prepare a focused provider-adapter implementation only after separate explicit owner approval.

## Changed History

- 17 December 2026 — Vers 1.5.44: recorded binding card-free storage policy and owner selection of Neon Object Storage; documented free-tier egress suspension risk; retained R2 unconfigured; no code or production changes.


### Neon Object Storage setup checkpoint — 17 December 2026
- Owner confirms Neon Object Storage bucket `lexigraph` was created and is valid.
- Owner supplied S3 endpoint: `https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech`; region: `ap-southeast-1` (Singapore).
- Owner confirms a storage credential was created. No Access Key ID or Secret Access Key was shared or recorded. Verify the credential's exact read/write scope and the bucket's private access setting before implementation.
- This supersedes the earlier assessment statement that no bucket or credential existed. It does not authorize adding secrets to Render/GitHub, changing application code, migrating data, applying migrations, or deploying.
- The next technical gate is a no-card/Free-plan and current-usage check plus a fail-closed shared-egress design. Neon Free's 5 GB monthly public transfer remains shared across Postgres, Object Storage and Functions; never upgrade or add a payment method to bypass the limit.

## Changed History

- 17 December 2026 — Vers 1.5.45: recorded owner-created Neon bucket `lexigraph`, supplied S3 endpoint/region, and owner-created credential; documented remaining privacy/scope/egress verification gates; no code or production changes.
