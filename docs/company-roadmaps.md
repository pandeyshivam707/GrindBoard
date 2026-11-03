# Company placement roadmaps (Phase 06)

## Purpose and scope

An original preparation navigator for Indian engineering students targeting campus recruitment and graduate software development. `/roadmap` provides the common foundation; `/roadmap/{company}` tailors the emphasis. It is not a vacancy feed, application tracker, company question bank, placement guarantee or new progress engine.

Phase 05B Lite was confirmed merged through PR #14 before branching. The implementation branch `phase-06-company-roadmaps` starts at `origin/main` **6f163235742eca3bd9a2408e8e388d43611c6958**. GitHub reported its Quality and Build check successful. The prior Core CS branch and history were preserved.

## Use the guides

1. Choose a company and read the target role and source context.
2. For TCS or Infosys, select a track and submit **View track**. Selection lives in the URL, not personal storage. Back/Forward and direct links work; unsupported or repeated track values show recovery instead of silently choosing something else.
3. Follow Foundation, Practice, Technical preparation and Interview readiness. Expand a stage for concrete checklists, actual resources and suggested tasks. Topic fragments reveal the containing disclosure.
4. **Add study task** opens the existing editable TaskDialog. Review its title, category and optional URL; cancel writes nothing. Saved tasks appear on the Dashboard and remain editable there.
5. Rehearse the mock-interview prompts and use the existing Notes Library for reflections. There is no new notes editor, automatic reflection document or roadmap completion state.

The common foundation covers programming; arrays/hashing, search/stack/linked structures and traversal/DP; OS/CN, DBMS/SQL and OOP; quantitative/logical reasoning; verbal communication; projects/resume; and behavioral/HR preparation. Aptitude and verbal material is a preparation checklist, not an implemented question bank or course. Session ranges and the suggested 25 to 45 minute session length are adjustable **GrindBoard recommendations**, not hiring timelines or measured learning outcomes.

## Companies and tracks

| Company / route | Preparation tracks and emphasis | Evidence boundary |
| --- | --- | --- |
| TCS `/roadmap/tcs` | `nqt-foundation`; `digital-prime`. Foundation numerical/verbal/reasoning areas versus additional Advanced quantitative/reasoning and coding preparation. | Historical 2026 NQT drive, with its registration period already past. Ninja, Digital and Prime are employer role opportunities, not outcomes of selecting a guide. Follow the current invitation for section instructions. |
| Infosys `/roadmap/infosys` | `graduate`: broad programming, reasoning, CS and explanations. `specialist`: deeper DSA/coding, relevant to Power Programmer / Specialist Programmer and HackWithInfy contexts. | Graduate portal, specialist hiring programme and 2026 competition are not interchangeable processes. No general-graduate round sequence or guaranteed competition interview is asserted. |
| Capgemini `/roadmap/capgemini` | `graduate-technology`: assessment fundamentals, programming, communication, technical and behavioral preparation. | India general hiring guidance and fresher FAQ. Language assessment and group discussion are conditional; no universal drive sequence is assumed. |
| JPMorgan Chase `/roadmap/jpmorgan-chase` | `software-engineering`: coding, graduate-appropriate design, project tradeoffs and behavioral examples. | Global cross-role hiring FAQ establishes conditional assessments, not a current India software-graduate pattern. Banking/operations preparation is out of scope. |
| Oracle `/roadmap/oracle` | `graduate-development`: coding/DSA, DBMS/SQL, OOP, systems and project reasoning. | Development is separate from consulting, sales and solution engineering. A 2024 interview-advice article is historical guidance, not a current graduate hiring policy. |

Every track includes original priorities, stage rationale and mock prompts. Shared topics are deliberately reused rather than pretending identical fundamentals are company-specific questions.

## Source consultation and content honesty

All eight primary pages below were retrieved successfully over TLS and their relevant body content reviewed on **2026-11-04 (Asia/Calcutta)**. Initial network-policy blocks were resolved before research or implementation; no blocked page was represented as verified. Raw retrieved HTML remains outside version-controlled content. Summaries are original, not copied question-bank passages.

| Source | Source type / relevant scope | Important limit |
| --- | --- | --- |
| [TCS All India NQT](https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring) | Official hiring page; published 2026 Foundation/Advanced and role distinctions | Historical drive, not a live recruitment announcement. Page section/FAQ wording must not be turned into a universal assessment rule. |
| [Infosys graduates](https://www.infosys.com/careers/graduates.html) | Official hiring page; graduate opportunities, training and programme entry points | No universal general-graduate assessment pattern established. |
| [Power Programmers](https://www.infosys.com/careers/power-programmers.html) | Official programme page; coding-intensive hiring and Specialist Programmer context | Numbered process sections are not counts of coding or interview rounds. |
| [HackWithInfy](https://www.infosys.com/careers/hackwithinfy.html) | Official programme page; 2026 competition and potential specialised-role interviews | Not current-registration advice, general graduate hiring or an offer promise. |
| [Capgemini India recruitment](https://www.capgemini.com/in-en/careers/join-capgemini/recruitment-process/) | Official hiring page; position-dependent process and fresher FAQ | Select-role assessments are conditional. No inferred current campus edition. |
| [JPMorgan Chase FAQs](https://www.jpmorganchase.com/careers/how-we-hire/faqs) | Official hiring page; applicant notification and conditional technical/skills assessments | Cross-role/global, not an India software-engineering blueprint. |
| [Oracle graduates](https://www.oracle.com/in/careers/students-grads/) | Official hiring page; career-family distinctions | Not a universal coding-test or hiring-sequence specification. |
| [Oracle technical interview guidance](https://blogs.oracle.com/jobsatoracle/ace-your-technical-interview) | Official interview guidance, published **2024-09-04** | General historical advice, not 2026 graduate policy or guaranteed questions. |

Each source stores its URL, type, company, relevant role/track, checked date, known publication date (otherwise `null`), temporal context and limitations. A checked date means the scoped summary was checked against the page, **not independent assurance of every employer claim or future process**. There is no Verified badge.

Claims use exactly:

- **Official hiring information**: a narrowly scoped primary-source summary, with matching company citations.
- **General preparation recommendation**: GrindBoard's own study advice, never implied employer requirements.
- **Role-dependent**: conditional assessments or opportunities.
- **Not independently verified**: an exact current pattern unavailable from these sources.

No invented marks, cutoffs, salaries, eligibility rules, assessment dates, question frequencies, selection probabilities or fixed round counts. Numeric workload ranges are kept in explicitly recommended stage fields. The validator includes a numerical-claim tripwire, but regex is not a factual verifier: editorial source review remains mandatory.

## Content model and file map

Public static hierarchy: **Company → Track → ordered Stage → shared Topic → typed Resource**. Sources support scoped claims; topics contain why/checklist/resources/task suggestions. Stable lower-kebab-case editorial IDs and slugs are version-controlled, not generated from titles.

| File / directory | Responsibility |
| --- | --- |
| `src/data/roadmaps/identities.ts` | Lightweight company names/slugs for shell breadcrumbs; no curriculum or validators imported into Topbar. |
| `src/data/roadmaps/sources.ts` | Eight reviewed primary sources and scope/temporal limitations. |
| `src/data/roadmaps/foundation.ts` | Twelve reusable topics and seven common stages. |
| `src/data/roadmaps/companies.ts` | Five companies, seven tracks, source-labelled claims, four-stage sequences and mock prompts. |
| `src/features/roadmaps/model.ts` | Strict Zod contracts, URL-backed track selection and safe configured-origin task links. |
| `src/features/roadmaps/catalog.ts` | Cross-definition validation, real resource resolution and public selectors; imported by server composition. |
| `src/app/(workspace)/roadmap/` | Explicit overview/company routes, metadata, loading and not-found handling. Unknown company slugs do not resolve. |
| `src/components/roadmaps/` | Server guide composition plus small account/mode-scoped task islands and public fragment/disclosure enhancement. |
| `src/styles/roadmaps.css` | Roadmap-scoped native GrindBoard styles; existing global palette, fonts and shell unchanged. |
| `src/features/roadmaps/catalog.test.ts` | Content, evidence, routing, resource-integrity and URL-default tests. |
| `tests/e2e/roadmaps.spec.ts` | Real local task persistence, failures/isolation, navigation, responsive, keyboard, scaling and axe checks. |

Validation runs when the catalog loads and in unit tests. It rejects duplicate IDs/URLs/stages/tracks/claims, missing companies/topics, wrong stage order, invalid effort ranges, unused/mis-scoped sources, impossible source dates, unsupported source hosts, credentials and malformed/unknown learning targets. Source pages are not fetched at runtime or build time.

## Existing integrations and persistence

- **DSA:** resources resolve against the unchanged 370-entry curated catalog. Seven selected practice problems use the supported `/problems?problem=<canonical-id>` convention; no invented topic filters, direct practice URLs or claims that these are company-asked questions. Personal problems/archival/history remain untouched.
- **Core CS:** references resolve only to published lessons from the existing 25-item curriculum. OS/CN, DBMS and OOP lessons use their existing canonical IDs; recall uses the supported subject parameters. Existing learning-preview/editorial caveats remain visible.
- **SQL:** LEFT JOIN/count practice uses the existing manual-comparison route. No query execution or new SQL editor is introduced.
- **Tasks:** editable creation-only defaults flow into `TaskDialog`, `save-task`, the existing reducer and `workspace_save_task`. IDs, expected versions, credentials, transactional receipt validation and store abort guards are unchanged. DSA defaults have no implicit `problemId`; users can deliberately choose an existing problem in the established dialog. Non-linked tasks do not manufacture solves or revision records.
- **Task URL:** only an explicitly configured valid `NEXT_PUBLIC_APP_URL` (HTTPS or explicit HTTP loopback) plus the known roadmap/track/topic fragment. No credentials, unsafe origin, placeholder domain or inferred preview/request hostname. Missing/unsafe configuration leaves the editable URL blank.
- **Confirmed saves:** task success appears only after the dialog's successful callback. Pending, conflict, offline/session/permission/uncertain states use existing persistence errors and recovery, not a new retry queue or personal local fallback. The dialog retains failed drafts. Account or Fresh/Demo changes remount the task island; a late old-account receipt cannot announce success in another scope.
- **Demo:** tasks use the existing isolated browser-local Demo repository. Storage failure does not produce a durable-save notice. No Demo activity is uploaded to an account.
- **Notes:** ordinary navigation to `/notes`; original Markdown, links, Focus Reader and notes persistence are unchanged.

No database migration, generated-type change, new table/RPC, auth modification, dependency, localStorage key, automatic task creation or roadmap completion counter. The existing revision scheduler and all dashboard calculations remain authoritative. Hosted Supabase, college server, Cloudflare and deployment configuration were not accessed or changed.

## Design and accessibility

The approved dashboard/roadmap references inform the restrained bordered index and vertical study progression. Their illustrative progress percentages are deliberately not reproduced. Forest sidebar, lime selection, off-white canvas, Inter, existing shell dimensions and mobile navigation remain unchanged. Topic details use semantic native disclosures; resources are actual links; task creation reuses the accessible dialog and focus return. Controls have at least 44px targets, instant visible focus and no decorative motion.

Hallmark was used in **app scope**, not to deal a new theme. Static findings prompted spacing/focus cleanup; screenshot review prompted shorter mobile track labels and quick links to the study stages. App-scale natural heading wrapping is explicitly retained rather than imposing marketing display balancing. The static sweep reports **0 FAIL / 0 WARN / 1 ANSWERED**. Its own render tier could not launch Chromium because this container's SUID/crashpad configuration is incompatible with its fixed launch options; this is not claimed as a rendered Hallmark pass. Actual Playwright Chromium screenshots and axe checks provide the rendered evidence. The finish review is in-thread, not an independent/subagent review.

## Verification record

Run only against the isolated loopback stack; `tests/support/local-database.mjs` fails closed on non-loopback API targets. Browser suites use a loopback Auth protocol double and actual local PostgreSQL/PostgREST writes with ordinary authenticated JWTs. `test:cloud` separately uses real local GoTrue sessions. None of these results establish hosted deployment or live hiring-process behaviour.

Verification against the implementation branch:

| Command | Actual result |
| --- | --- |
| `npm ci` | Passed; no application dependency or lockfile changes. Existing ESLint deprecation notice only. |
| `npm run lint` | Passed with zero warnings. |
| `npm run typecheck` | Passed. |
| `npm test` | **269 passed / 24 files**, including 14 roadmap content/integration-contract tests. |
| `node scripts/validate-grindboard-catalog.mjs` | Passed: 370 problems, 22 topics, all 26 legacy IDs and exact metadata/summary parity. |
| `npm run db:catalog` | Passed: unchanged canonical 370-ID registry and fixtures. |
| `node scripts/core-catalog.mjs` | Passed: 25 published/retained Core IDs match manifest and seeds. |
| `npm run test:cloud` | **13 passed / 3 files**, using actual local GoTrue and database repositories. |
| `npm run test:e2e -- --reporter=line` | **123 passed** in development mode; a final **11/11** focused rerun additionally verifies the text-scaling polish, including Demo quota failure. |
| `npm run build` with isolated test-only public configuration | Passed: optimized Next.js build and all 44 generated pages; explicit Roadmap routes present. |
| `PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e -- --reporter=line` | **123 passed** against the rebuilt production bundle in **12.8 minutes**. |
| `npm run db:test` | **334 assertions passed / 4 pgTAP files**, unchanged schema/constraints/RLS. |
| `npm run db:test:api` | **76 real local Auth/PostgREST checks passed**, including normal authenticated and anonymous roles, no privileged RLS bypass. |
| `npm run db:test:concurrency` | Passed: five authenticated races and six non-default-isolation rejection checks. |
| `npm run db:types:check` | Passed: generated types match local schema; no type regeneration/edit. |
| `npm run db:lint` | Passed: no schema errors in public/private schemas. |
| `npm run db:advisors` | Passed: no local warning-level security/performance findings. |

The focused browser suite initially exposed a mobile link target and disclosure deep-link issue, both fixed. Two initial test issues (breadcrumb whitespace expectation and waiting for sign-out navigation) were corrected without weakening the behavior assertions. The first production attempt was deliberately interrupted for a small enlarged-text stage-number fix and is not counted as a suite pass. After that fix, all 11 focused development journeys passed, including a single-line ordinal regression at 200% text; the rebuilt production bundle then passed all 123 browser tests in 12.8 minutes. No regression tests were disabled or skipped.

Reproduce the required checks:

```sh
npm ci
npm run lint
npm run typecheck
npm test
node scripts/validate-grindboard-catalog.mjs
npm run db:catalog
node scripts/core-catalog.mjs
npm run test:cloud
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
# Use isolated test-only public configuration when building the browser-test app.
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54329 \
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_grindboard_isolated_tests_only \
NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100 \
NEXT_TELEMETRY_DISABLED=1 npm run build
PLAYWRIGHT_USE_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

Use Playwright's installed Chromium normally; the explicit executable above is for this managed environment. Where the managed home directory is read-only, prefix CLI/database/browser commands with `SUPABASE_HOME=/workspace/.cache/supabase-home` (a writable CLI cache), and npm with `npm_config_cache=/workspace/.npm`; never repurpose `HOME` or commit credentials. Initial browser startup without this CLI cache failed before tests, then succeeded after setting it. The existing local Auth container's health probe is marked unhealthy, but its real `/auth/v1/health`, GoTrue sessions and transaction suites work; no hosted fallback was used.

## Updating guidance safely

1. Open the primary source with TLS; confirm company, role, geography, edition and publication date. A reachable URL alone is insufficient.
2. Rewrite only the scoped original summary. Record genuinely consulted `checkedOn`, known publication date and important limits. If a page is unavailable, retain its previous check date and explicitly mark the affected claim unavailable; do not pretend it was freshly checked.
3. Keep recommendation, conditional and unavailable-pattern labels separate. Never promote a numeric heading or navigation step into a round count. Do not treat interview advice as policy.
4. Preserve stable IDs, URL slugs and saved task fragments. Check every new DSA/Core/SQL/recall target through the resolver; do not paste arbitrary internal URLs. Any new official domain needs reviewed schema/host support.
5. Run the content and application checks, compare desktop/mobile captures with the approved shell, and submit a separate reviewed PR. Never silently deploy or merge a content refresh.

## Limits and later decisions

No persistent roadmap progress, aptitude question bank, communication course, company question scraping, vacancy alerts, applications, social functionality or interview chatbot. Workload is a starting recommendation, not a promise of readiness. Company pages change; the current invitation always takes precedence. Source review was performed by this implementation task, not independent employer/reviewer endorsement. The Core CS learning previews still require their separately documented technical review. Any future roadmap-specific completion model or database change requires separate approval. Phase 06 is prepared for owner review only, with no merge or deployment performed.
