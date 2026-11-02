# Core CS foundation — Phase 05A.1

Implementation branch: `phase-05a1-core-cs-foundation`, based on `origin/main` commit `face0fe15bc40bef9fce8c2057a56b858e23a43a` (PR #9). The approved [Phase 05 plan](phase-05-core-cs-plan.md) was carried across unchanged; SHA-256 `63733b3e4595976b3456273233dc0032c2c8532160ee15843366faff67cf6a32`.

This implements the curriculum foundation, overview, subject browsing and study reader **only**. It does not authorize merge, production deployment, hosted Supabase access or production-server changes.

## Screens and routes

| Screen | Route / behavior |
| --- | --- |
| Overview | `/core-cs`: five subject entries, actual published counts and a suggested first reading. No achievement or mastery statistics. |
| Subject browser | `/core-cs/os`, `/core-cs/dbms`, `/core-cs/cn`, `/core-cs/oop`, `/core-cs/sql`: published topic/subtopic groups, search and learning-level/type filters. |
| Study reader | `/core-cs/<subject>/<slug>`: question, concise answer, explanation, examples, misconceptions, static checklist, follow-ups, related articles and sources. |
| Missing material | Unknown subjects, cross-subject slugs and unavailable articles use the Core not-found boundary. Reserved future `recall`/`saved` paths are not implemented. |

GET form parameters are `q`, `topic`, `level`, `kind`. Queries are trimmed/bounded to 200 characters; repeated/malformed values normalize safely. Filters use URL state, not personal storage. A form key based on normalized filters prevents old uncontrolled field values surviving Clear/Back/Forward. Native forms, selects and disclosures require no custom keyboard implementation; the existing client workspace shell still requires JavaScript as before. A Core-only loading boundary keeps asynchronous route/not-found rendering within the existing shell.

The desktop topic rail becomes unnecessary on narrow screens: the same form's native topic select is in `Topics and filters`. Search and Apply/Clear stay visible. Advanced filters open automatically when a topic/level/type is active. No duplicate mobile inputs or separate filtered-result pipeline exists.

Readers stay in the workspace shell, with a readable article measure and a quiet desktop outline. A native on-page disclosure replaces that outline when space narrows. There is no overlay masquerading as the Markdown Focus Reader and no second notes system. Normal Notes Library links are navigation only.

## Content inventory and identity

| Permanent editorial ID | Subject / slug |
| --- | --- |
| `core:os:process-thread` | OS / `process-thread` |
| `core:dbms:index-selection` | DBMS / `index-selection` |
| `core:cn:https-request` | CN / `https-request` |
| `core:oop:composition-injection` | OOP / `composition-injection` |
| `core:sql:left-join-counts` | SQL / `left-join-counts` |

IDs are explicitly allocated, not generated from titles or routes. Titles may change without changing identity; changing a slug needs an intentional compatibility decision. Core IDs never enter the 370-item DSA catalog, retained custom questions, solve/revision events or DSA-only note associations.

The schema covers subject/topic/subtopic/order, title/objective/prompt, level/type, publication state, original prose, worked examples, known diagram IDs, misconceptions, recall rubric, follow-ups, prerequisites, related IDs, content version, source metadata and independent review metadata. Zod and strict TypeScript provide the authoring contract. Cross-reference validation catches missing/self/draft targets, prerequisite cycles, mismatched subject IDs, duplicate IDs/slugs/order and incomplete required sections. Runtime catalog initialization and CI-covered unit tests reject invalid authoring data.

`publishedItems`, `publishedTopics` and exact resolution are the only user-facing catalog entry points. Topic/subtopic lists contain published material only, and related links exclude drafts. The initial slice contains exactly five visible items; future ideas in the broader planning document are not counted or advertised as available lessons. Draft behavior is tested with complete synthetic authoring records rather than adding fake future articles.

## Editorial status: visible is not verified

The five items have `status: published` **for learning-preview visibility**, and separately `editorial.status: review-pending`, with reviewer/date null. UI copy says independent technical review is pending. There is no Verified badge, invented reviewer or fabricated retention/interview-frequency claim. Publication visibility must not be interpreted as expert approval.

The planning examples were expanded into original teaching explanations. Notable caveats:

- OS uses POSIX resource sharing, distinguishes concurrency from simultaneous execution and warns that a conceptual lost-update trace is not a valid prediction of unsynchronized ordinary C/C++ accesses (which can be undefined behavior).
- DBMS separates correctness from access-path cost, explains selectivity/maintenance/coverage caveats and does not claim measured performance or a particular chosen plan. EXPLAIN ANALYZE executes its statement and must be used safely.
- CN explicitly scopes the sequence to a fresh HTTP/1.1 or HTTP/2 connection over TCP, distinguishes DNS/transport/TLS/HTTP and notes caches, reuse and the HTTP/3/QUIC exception.
- OOP distinguishes practical composition, constructor injection and structural compile-time typing; does not imply framework injection, runtime interface validation or asynchronous delivery guarantees.
- SQL defines original fictitious fixture rows, NULL/zero-match semantics, deterministic ordering and count-expression differences. It shows a **reference** result, not output from executing a student's query.

### Source evidence and outstanding review

On 1 November 2026, relevant excerpts were retrieved from official upstream/mirrored sources using ordinary TLS verification:

- [Linux man-pages pthreads source](https://raw.githubusercontent.com/mkerrisk/man-pages/master/man7/pthreads.7): shared process attributes and per-thread attributes. The reader links the canonical man7 page; Linux/POSIX scope is explicit.
- [PostgreSQL 17 index introduction](https://raw.githubusercontent.com/postgres/postgres/REL_17_STABLE/doc/src/sgml/indices.sgml): selective access and overhead.
- [PostgreSQL 17 table expressions](https://raw.githubusercontent.com/postgres/postgres/REL_17_STABLE/doc/src/sgml/queries.sgml): left join null-extension and grouping.
- [PostgreSQL 17 EXPLAIN source](https://raw.githubusercontent.com/postgres/postgres/REL_17_STABLE/doc/src/sgml/perform.sgml): plan structure, estimated costs and platform/statistics variation.
- [HTTP working-group RFC 9110 XML](https://raw.githubusercontent.com/httpwg/http-core/main/rfc9110.xml): HTTPS URI scheme and certificate identity verification.
- [TypeScript Handbook Classes source](https://raw.githubusercontent.com/microsoft/TypeScript-Website/v2/packages/documentation/copy/en/handbook-v2/Classes.md): interface checks and TypeScript private versus JavaScript private fields.

This is **not** a full standards/errata or independent expert audit. Sources marked as reference-only in the reader (including TCP/HTTP/3 and specific PostgreSQL sections where applicable) still need section-level review; even consulted excerpts do not approve every statement in an article. An owner-selected human technical reviewer should check the entire five-item slice before release, including language/runtime caveats and citations. No separate curriculum license has been invented from Hallmark's MIT license. Content licensing and final publication approval remain owner decisions.

## Architecture and file map

| Path | Responsibility |
| --- | --- |
| `src/data/core-cs/subjects.ts` | Small public subject/topic hierarchy, also safe for breadcrumbs. |
| `src/data/core-cs/items.ts` | Five original read-only study items and editorial/source metadata. |
| `src/data/core-cs/examples.ts` | Exact shared TypeScript/SQL teaching snippets and expected rows. |
| `src/features/core-cs/model.ts` | Zod-derived domain types and cross-record content validator. |
| `src/features/core-cs/catalog.ts` | Published-only ordering, topics, summaries, links and exact resolution. |
| `src/features/core-cs/filters.ts` | Pure query normalization, filtering and safe internal URL construction. |
| `src/components/core-cs/*` | Overview, subject navigation/browser, reader and fixed semantic system diagrams. |
| `src/app/(workspace)/core-cs/*` | Explicit server routes, metadata, async params, loading/not-found boundaries. |
| `src/styles/core-cs.css` | Scoped native-brand layouts, reading scale and responsive states. |
| `src/data/navigation.ts`, Sidebar, Topbar | Core-only prefix recognition and breadcrumbs; other routes unchanged. |
| `src/app/(workspace)/[module]/page.tsx` | Excludes only the newly implemented Core placeholder. |
| `src/features/core-cs/*.test.ts` | Content, filtering, resolution, safety and worked-example unit tests. |
| `tests/e2e/core-cs.spec.ts` | Navigation, filters/history, reading, no data mutation, mobile, keyboard and axe. |
| `tests/database/core-cs-examples.mjs` | Reproducible loopback-only PostgreSQL checks using TEMP tables and ROLLBACK. |

Server routes/catalog selectors do not import workspace/notes hooks, personal repositories or Supabase clients. The manifest is read-only, not per-user storage. The browser receives only rendered content; no account data is placed in module-global SSR caches. Markdown rendering reuses the unchanged `MarkdownView` safety boundary (HTML skipped, unsafe links blocked, no image fetching). Each block gets a unique anchor prefix. Diagrams are first-party semantic HTML with readable captions, not raw SVG/HTML supplied through Markdown.

## Visual and Hallmark review

Used the installed Hallmark v2.0.0 app-screen, responsive, interaction and finishing guidance. Preserved the actual Inter/Georgia system, forest/lime/off-white tokens, white bordered surfaces, 250px desktop sidebar and 78px topbar. No theme deal, scaffold, global overflow clipping, typography rewrite or marketing hero was introduced. The signature is an explanation with a traceable example, not a question-count dashboard.

The overview uses five compact subject rows and a restrained reading guide. Browsers group study items under real curriculum topics rather than adding Solved controls. Reading uses 16px prose with 1.75 line height, a bounded article surface, fixed-source diagrams, readable code and semantic tables. Sources and pending editorial status remain part of the content, not hidden marketing disclaimers. Filters have visible labels, dark-green immediate focus rings, native keyboard behavior and non-overlapping touch targets.

Screenshots belong only under ignored `.cache/core-cs/`; browser traces under ignored `test-results/`. Assess all requested widths and intermediate transitions, compare the shell with `design-references/dashboard.png`, and record actual checks below. Hallmark house preferences that conflict with the approved brand are not permission to alter unrelated screens. A static linter result is not full visual/accessibility certification.

## Verification commands and boundaries

```sh
npm run lint
npm run typecheck
npm test
node scripts/validate-grindboard-catalog.mjs
npm run db:catalog
```

Unit SQL checks use Node's in-memory SQLite (available in the project's current Node 22 CI/Node 24 cloud runtime) for the portable subset; they do not claim PostgreSQL equivalence. The TypeScript example is strictly checked with installed TypeScript 6.0.3 and executed against a recording sender, without emitting files or sending notifications.

For the declared PostgreSQL dialect, start only the documented isolated local stack from [database setup](supabase-database.md). Then run:

```sh
node tests/database/core-cs-examples.mjs
npm run test:cloud
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

In this environment set `SUPABASE_HOME=/workspace/.cache/supabase-home` for local CLI/test commands and `SUPABASE_USE_SLIM_IMAGES=true` for stack startup. The regular image exhausted Docker unpacking space. The slim stack's internal GoTrue wget probe returned 403 while its loopback gateway health returned HTTP 200; the documented local-only `--ignore-health-check` workaround was used only after diagnosis. Actual local Auth/PostgREST tests remain required and are not disabled. No daemon/storage-driver/prune, hosted project or repository configuration changes are part of the workaround.

The new PostgreSQL check uses the existing fail-closed local database helper; exact teaching snippets create only TEMP tables, run seven result cases, parse the index/EXPLAIN example and ROLLBACK. It does not read private application rows, execute hosted SQL or assert a performance plan.

For build and local production-mode browser verification, explicitly use the isolated configuration, not hosted public variables:

```sh
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54329 \
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_grindboard_isolated_tests_only \
NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true \
NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100 \
NEXT_TELEMETRY_DISABLED=1 npm run build
PLAYWRIGHT_USE_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

GitHub's Actions API preflight returned `Forbidden`. `origin/main` was fetched and confirmed, but remote main CI could not be verified through that API. Existing CI is unchanged and covers lint/typecheck/unit/catalog/build, not browser/cloud tests; check the PR's actual CI before merge. Final executed results and limitations must be recorded before handoff, not inferred from old phases.

## Future integration points — not implemented

**05A.2: guided recall.** Use stable published IDs and item rubrics to add an answer-hidden session. Reuse only generic ephemeral traversal helpers where appropriate; never the DSA solve-gated review RPC or a new persistent progress engine. Define scope invalidation, skip behavior, unique self-reports and explicit session-only copy before adding controls.

**05A.3: deliberate practice/integrations.** Add a manual SQL writing/prediction/comparison surface (no Run button without an approved execution design). Optional creation-only task defaults and general-note seeding can reuse the existing dialogs/repositories after separate authorization. Current source links are plain navigation/provenance, not structured Core note associations. Preserve canonical-origin rules and confirmed save/CAS/account guards.

Durable bookmarks, Needs practice flags, structured note links and recall history are separate 05B/05C decisions in the planning document. Do not add Core IDs to DSA tables to obtain these capabilities. No migrations, personal storage, automatic backfill or telemetry is justified by this foundation stage.

## Executed verification — 1 November 2026

| Check | Actual result |
| --- | --- |
| `npm run lint` | Passed, zero warnings. |
| `npm run typecheck` | Passed. |
| `npm test` | 192 passed across 18 files, including 21 new Core CS tests. |
| Focused tests under temporary Node 22.23.4 | All 21 Core CS tests passed; no application dependency or runtime configuration change. |
| `node scripts/validate-grindboard-catalog.mjs` | Passed: 370 questions, 22 topics, all 26 legacy IDs and exact CSV/JSON parity. Existing 344 missing direct-practice URLs remain unchanged. |
| `npm run db:catalog` | Passed: registry migration/fixture parity. This is a file check, not a hosted database test. |
| `node tests/database/core-cs-examples.mjs` | Passed: seven result cases and the index/EXPLAIN snippet on local PostgreSQL 17.11, using TEMP tables and ROLLBACK. |
| `npm run test:cloud` | Nine passed against actual isolated local GoTrue/PostgREST. |
| `npm run build` with the loopback-only configuration above | Passed, including the new Core CS routes. |
| Full production-mode `npm run test:e2e` | 79 passed in 6.8 minutes, zero skipped/flaky tests. |
| Final production-mode Core CS browser rerun | Seven passed after the final 44px minimum subject-link width adjustment; both target width and height are now asserted. |
| Hallmark static app-screen sweep | Six files; zero FAIL, zero REFLEX, zero open WARN, one answered finish preference (existing natural heading wrapping). |
| Hallmark's own render launcher | Unavailable: Chromium crashpad/SUID-sandbox launch failure. No sandbox/binary configuration changes were made. Playwright supplied the actual rendered evidence instead. |

Development diagnostics found an uncontrolled search field retaining stale text through Clear/Back/Forward; the normalized form key fixes it. A Core-specific loading boundary resolved a not-found hydration warning, with explicit browser-error assertions retained. The full regression run initially exposed the obsolete Core placeholder expectation and a pre-existing Problems test navigating away before a save receipt (trace showed an aborted response). Only that route assertion was updated; the Problems test now waits for actual successful RPC responses and confirmed enabled/value states before navigation. All original progress, revision, note and persistence assertions remain, and the subsequent full suite passed. No DSA implementation or persistence rule was changed to make a test pass.

Final screenshots are ignored local artifacts:

- `.cache/core-cs/overview-<width>.png`, `subject-<width>.png`, `reader-<width>.png` at 320, 390, 430, 768, 1024, 1100, 1280, 1440 and 1600px.
- `.cache/core-cs/reader-viewport-<width>.png` at those same widths.
- `.cache/core-cs/sql-reader-<width>.png` and `oop-reader-<width>.png` at 320, 390 and 1440px.
- `.cache/core-cs/reader-text-scaling-390.png` for the targeted 125% text-style override, not a claim of native browser/OS zoom coverage.

Inspected representative phone/tablet/desktop captures against the approved shell. The in-thread Hallmark finishing review led to compact advanced filters, a bounded 65ch prose measure, meaningful topic navigation and consistent control states/spacing. Browser checks cover bounds/no page overflow, visible 44px targets, native filters/history, keyboard disclosure/navigation, mobile drawer focus, reduced motion, real clipboard copying, unchanged personal/Demo records and axe scans of overview/browser/reader plus the code reader. These are automated Chromium checks and an in-thread visual review, not independent design approval or full WCAG certification.

Remaining release gates: owner review of the five learning previews and their unreviewed source sections; actual GitHub CI/PR status (API preflight was Forbidden); real-device/browser and manual assistive-technology checks where needed. No hosted Supabase or production functionality was tested or changed, no migrations/deployment/configuration changes exist, and no merge is authorized by this handoff.
