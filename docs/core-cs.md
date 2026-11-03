# Core CS learning and practice — Phase 05A.1–05A.3

Implementation branch: `phase-05a1-core-cs-foundation`, based on `origin/main` commit `face0fe15bc40bef9fce8c2057a56b858e23a43a` (PR #9). The approved [Phase 05 plan](phase-05-core-cs-plan.md) was carried across unchanged; SHA-256 `63733b3e4595976b3456273233dc0032c2c8532160ee15843366faff67cf6a32`.

Phase 05A.2 continues on the **same branch**, fast-forwarded to `origin/main` merge `1b8cf8ae466eedb58f091abbb15d073fe3c2d4e1` (merged PR #11). It expands the foundation to 25 learning previews and adds ephemeral guided recall. It does not authorize merge, deployment, hosted Supabase access or production-server changes. The original plan remains historical and unchanged.

Phase 05A.3 continues on that same branch, safely fast-forwarded to fetched `origin/main` merge `0bcf42f63464ef34458105412142bd6b0acceb11` (merged PR #12). It adds manual SQL comparison and explicit task/general-note composition using the existing persistence paths. Historical verification records below remain labeled by phase; the current implementation/verification record is at the end.

## Screens and routes

| Screen | Route / behavior |
| --- | --- |
| Overview | `/core-cs`: five subject entries, actual published counts and a suggested first reading. No achievement or mastery statistics. |
| Subject browser | `/core-cs/os`, `/core-cs/dbms`, `/core-cs/cn`, `/core-cs/oop`, `/core-cs/sql`: published topic/subtopic groups, search and learning-level/type filters. |
| Study reader | `/core-cs/<subject>/<slug>`: question, concise answer, explanation, examples, misconceptions, static checklist, follow-ups, related articles and sources. |
| Recall | `/core-cs/recall`: choose a subject, then start at most five published questions; optional validated `subject`, `topic`, `item` selection. |
| SQL practice | `/core-cs/sql/practice`: five published exercises; `/core-cs/sql/practice/<exercise>`: schema, data, temporary attempt and explicitly revealed reference. |
| Saved concepts | `/core-cs/saved`: independent bookmark/Needs practice flags, account-aware loading/recovery, URL search/subject/status filters and available Study/Recall links. See `core-cs-persistence.md`. |
| Missing material | Unknown subjects, cross-subject slugs and unavailable articles use the Core not-found boundary. Unavailable Saved references retain removal controls without article links. Invalid recall parameters show a safe chooser, never an empty session. |

GET form parameters are `q`, `topic`, `level`, `kind`. Queries are trimmed/bounded to 200 characters; repeated/malformed values normalize safely. Filters use URL state, not personal storage. A form key based on normalized filters prevents old uncontrolled field values surviving Clear/Back/Forward. Native forms, selects and disclosures require no custom keyboard implementation; the existing client workspace shell still requires JavaScript as before. A Core-only loading boundary keeps asynchronous route/not-found rendering within the existing shell.

The desktop topic rail becomes unnecessary on narrow screens: the same form's native topic select is in `Topics and filters`. Search and Apply/Clear stay visible. Advanced filters open automatically when a topic/level/type is active. No duplicate mobile inputs or separate filtered-result pipeline exists.

Readers stay in the workspace shell, with a readable article measure and a quiet desktop outline. A native on-page disclosure replaces that outline when space narrows. There is no overlay masquerading as the Markdown Focus Reader and no second notes system. Normal Notes Library links remain navigation only; explicit **Create study note** now opens the existing composer as described under Phase 05A.3.

## Content inventory and identity

| Permanent editorial ID | Subject / slug |
| --- | --- |
| `core:os:process-thread` | OS / `process-thread` |
| `core:dbms:index-selection` | DBMS / `index-selection` |
| `core:cn:https-request` | CN / `https-request` |
| `core:oop:composition-injection` | OOP / `composition-injection` |
| `core:sql:left-join-counts` | SQL / `left-join-counts` |

IDs are explicitly allocated, not generated from titles or routes. Titles may change without changing identity; changing a slug needs an intentional compatibility decision. Core IDs never enter the 370-item DSA catalog, retained custom questions, solve/revision events or DSA-only note associations.

Phase 05A.2 adds the following four permanent slugs per subject (ID = `core:<subject>:<slug>`), ordered after the preserved original:

| Subject | New articles |
| --- | --- |
| OS | `context-switching`, `race-conditions`, `deadlock-starvation`, `virtual-memory` |
| DBMS | `keys-constraints`, `normalization`, `transactions-isolation`, `join-semantics` |
| CN | `tcp-framing`, `tcp-udp`, `dns-resolution`, `http-retries` |
| OOP | `encapsulation-abstraction`, `runtime-polymorphism`, `composition-inheritance`, `overriding-overloading` |
| SQL | `null-comparisons`, `group-by-having`, `exists-not-exists`, `salary-ranking` |

These are original instructional explanations, not copied question-bank entries. New records default to version 1 and pending review. The five original article objects retain their exact serialized SHA-256 digests in CI-covered tests, protecting all content, versions, IDs and source metadata rather than just titles.

The schema covers subject/topic/subtopic/order, title/objective/prompt, level/type, publication state, original prose, worked examples, known diagram IDs, misconceptions, recall rubric, follow-ups, prerequisites, related IDs, content version, source metadata and independent review metadata. Zod and strict TypeScript provide the authoring contract. Cross-reference validation catches missing/self/draft targets, prerequisite cycles, mismatched subject IDs, duplicate IDs/slugs/order and incomplete required sections. Runtime catalog initialization and CI-covered unit tests reject invalid authoring data.

`publishedItems`, `publishedTopics` and exact resolution own browsing. Recall projects only published content into answer-free questions. Topic/subtopic lists contain published material only, and related links exclude drafts. The current inventory is exactly 25 visible items, five per subject. Future ideas in the broader plan are not counted as lessons. Draft behavior is tested with complete synthetic authoring records rather than adding fake future articles.

## Editorial status: visible is not verified

All 25 items have `status: published` **for learning-preview visibility**, and separately `editorial.status: review-pending`, with reviewer/date null. UI copy says independent technical review is pending. There is no Verified badge, invented reviewer or fabricated retention/interview-frequency claim. Publication visibility must not be interpreted as expert approval.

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
| `src/data/core-cs/items.ts` | Preserved five original articles plus the subject expansion manifests. |
| `src/data/core-cs/{os,dbms,cn,oop,sql}-items.ts`, `authoring.ts` | Twenty new original learning previews; explicit pending-review defaults. |
| `src/data/core-cs/examples.ts` | Exact shared TypeScript/SQL teaching snippets and expected rows. |
| `src/features/core-cs/model.ts` | Zod-derived domain types and cross-record content validator. |
| `src/features/core-cs/catalog.ts` | Published-only ordering, topics, summaries, links and exact resolution. |
| `src/features/core-cs/filters.ts` | Pure query normalization, filtering and safe internal URL construction. |
| `src/features/core-cs/recall-selection.ts`, `recall-session.ts` | Strict public selection, answer-free projection and bounded ephemeral traversal/ratings. |
| `src/components/core-cs/recall-{launcher,dialog}.tsx`, `study-content.tsx` | Scope-keyed lifecycle, guided dialog and shared safe explanation rendering. |
| `src/data/core-cs/practice-examples.ts` | Exact expanded TypeScript/SQL snippets; never an application query API. |
| `src/components/core-cs/*` | Overview, subject navigation/browser, reader and fixed semantic system diagrams. |
| `src/app/(workspace)/core-cs/*` | Explicit server routes, metadata, async params, loading/not-found boundaries. |
| `src/styles/core-cs.css` | Scoped native-brand layouts, reading scale and responsive states. |
| `src/data/navigation.ts`, Sidebar, Topbar | Core-only prefix recognition and breadcrumbs; other routes unchanged. |
| `src/app/(workspace)/[module]/page.tsx` | Excludes only the newly implemented Core placeholder. |
| `src/features/core-cs/*.test.ts` | Content, filtering, resolution, safety and worked-example unit tests. |
| `tests/e2e/core-cs.spec.ts` | Navigation, filters/history, reading, no data mutation, mobile, keyboard and axe. |
| `tests/e2e/core-cs-recall.spec.ts` | Reveal gating, self-reports, skip/revisit, unchanged persisted data, scope boundaries and responsive/focus checks. |
| `tests/database/core-cs-examples.mjs` | Reproducible loopback-only PostgreSQL checks using TEMP tables and ROLLBACK. |

Server routes/catalog selectors do not import workspace/notes hooks, personal repositories or Supabase clients. The manifest is read-only, not per-user storage. Recall's client launcher reads the existing workspace scope only to discard private in-memory state. No account data enters module-global SSR caches. Markdown rendering reuses the unchanged `MarkdownView` safety boundary (HTML skipped, unsafe links blocked, no image fetching). Each block gets a unique anchor prefix. Diagrams are first-party semantic HTML with readable captions, not raw SVG/HTML supplied through Markdown.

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

Unit SQL checks use Node's in-memory SQLite (available in the project's current Node 22 CI/Node 24 cloud runtime) for the portable subset; they do not claim PostgreSQL equivalence. The TypeScript examples are strictly checked with installed TypeScript 6.0.3 and executed in bounded test VMs using ES2022 (TextDecoder/TextEncoder for byte framing), without emitted files, sending notifications or opening network sockets.

For the declared PostgreSQL dialect, start only the documented isolated local stack from [database setup](supabase-database.md). Then run:

```sh
node tests/database/core-cs-examples.mjs
npm run test:cloud
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

In this environment set `SUPABASE_HOME=/workspace/.cache/supabase-home` for local CLI/test commands and `SUPABASE_USE_SLIM_IMAGES=true` for stack startup. The regular image exhausted Docker unpacking space. The slim stack's internal GoTrue wget probe returned 403 while its loopback gateway health returned HTTP 200; the documented local-only `--ignore-health-check` workaround was used only after diagnosis. Actual local Auth/PostgREST tests remain required and are not disabled. No daemon/storage-driver/prune, hosted project or repository configuration changes are part of the workaround.

The PostgreSQL check uses the existing fail-closed local database helper. Exact teaching snippets create only TEMP tables: seven original and 21 additional result cases, six expected constraint failures, the index/EXPLAIN example and ROLLBACK. Cases include NULL equality/distinctness, empty aggregates, duplicate employees/salaries, no second distinct salary, ties, ranking differences, outer joins, nullable uniqueness, FKs and retained normalized parents. It does not read private application rows, execute hosted SQL or assert a performance plan. The two-connection isolation trace is explanatory, not a performed concurrency test.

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

**05A.2 is now implemented**, as detailed below. Its recall experience is temporary, not a new persistence or revision engine.

**05A.3: deliberate practice/integrations.** Add a manual SQL writing/prediction/comparison surface (no Run button without an approved execution design). Optional creation-only task defaults and general-note seeding can reuse the existing dialogs/repositories after separate authorization. Current source links are plain navigation/provenance, not structured Core note associations. Preserve canonical-origin rules and confirmed save/CAS/account guards.

Phase 05B Lite now adds only independent durable bookmarks/Needs practice flags and Saved concepts, documented in [Core CS persistence](core-cs-persistence.md). Structured note links and recall history still require separate approval. Never add Core IDs to DSA tables to obtain these capabilities. No automatic backfill or telemetry is introduced.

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

## Guided recall — Phase 05A.2

Entry points are **Practise recall** on the overview and subject browser (retaining the selected topic), and **Test my recall** on a reader. `/core-cs/recall` without selection shows the five available subjects. A ready screen lists only the chosen question titles and explains the temporary lifecycle before the explicit **Start recall** action.

Selection accepts single, bounded public `subject`, optional `topic` and optional permanent `item` values. Reject unknown/repeated/malformed/inconsistent parameters and direct draft references; no arbitrary destination, scratch text or rating is accepted. Sort by editorial order and stable ID, cap at five distinct published items. This is not randomized or adaptive selection.

```mermaid
flowchart LR
  Public[Published curriculum] --> Select[Validated public selection]
  Select --> Think[Think / optional scratch]
  Think -->|Explicit reveal| Compare[Shared explanation + rubric]
  Compare --> Rate[One current self-report per item]
  Rate --> Next[Next question or session summary]
  Think -->|Skip: unassessed| Next
  Next -->|Deliberate return to skipped| Think
```

### Stages and count semantics

- **Think:** full question, subject/topic and universal prompts. Optional scratch is bounded to 5,000 characters per item. Neither answers nor rubrics/corrections/examples are mounted, even as hidden DOM. The server passes an answer-free question projection. Explicit reveal dynamically imports public authored content; this is a learning interaction, not a secrecy mechanism for publicly readable articles.
- **Compare:** reuse `StudyContent`, the reader's safe Markdown, diagrams, examples, misconceptions and rubric. Move focus/scroll to the interview answer without moving the persistent footer over content. Loading or failure cannot enable assessment. Show failure honestly and offer retry/skip; offline loading is not promised.
- **Self-assess:** exactly **Needs practice**, **Partly explained**, **Can explain**. These are native radio controls, not automated grading. Replacing a tentative choice replaces that item's rating, never increments an independent counter. **Next question** requires a revealed explanation and a selected rating.
- **Skip:** no assessment; discard any tentative current rating. Reach the end once, without automatic loops. **Return to skipped** deliberately reopens the most recently skipped question, with the answer hidden again. Assessments of other questions do not inflate or disappear.
- **Summary:** distinct attempted items, current self-assessed items, each rating count and remaining skipped titles. An attempted item means non-empty scratch was entered or an explanation was revealed, not a measured practice/retention outcome. A viewed card alone is not an attempt. All-skipped sessions say **Session summary**, not “mastered” or “completed learning.” Explanation links open ordinary readers in new tabs; restart clears the session; returning to Core CS unmounts it.

### Lifecycle, isolation and accessibility

Only component memory holds scratch, traversal and ratings. No localStorage/IndexedDB keys, cookies, URLs, telemetry, study events, RPCs or database records are added. The launcher keys its subtree to the existing monotonic workspace scope version and mode. Account changes, sign-out, unavailable scope or Fresh/Demo switching unmount the session; AuthProvider's existing identity remount remains unchanged. Close, refresh, navigation and restart also discard scratch and ratings. Late content imports check the mounted turn before updating, and reducer actions carry the current ID, rejecting stale transitions. A double-click cannot carry through Next into the next question's Reveal action.

Use the current Radix Dialog, not a new modal system. Flex header and reserved footer surround the independently scrollable body at every width. Respect safe-area padding, short viewports and reduced motion, maintain approximately 44px visible controls and native radio semantics, contain keyboard focus and explicitly restore focus to Start recall on close. No nested dialog, full-screen shell replacement, body overflow workaround, new font/theme or animation dependency is introduced.

The pure `startReviewSession`, `currentReview`, `skipReview` and `revisitReview` functions supply traversal mechanics only. Core recall does **not** use `useReviewSession`, `confirmReview`, DSA eligibility, the workspace reducer or `workspace_complete_review`. DSA, Revision, Notes, Auth and cloud modules are unchanged except the Core-only breadcrumb addition in Topbar. The original plan and all Supabase migrations/dependencies/deployment files remain unchanged.

### Expanded technical verification and editorial boundary

PostgreSQL 17 is the declared SQL baseline. Explanations distinguish PostgreSQL's nullable UNIQUE defaults, transaction isolation guarantees, descending NULL order and lack of QUALIFY from more portable SQL. TypeScript examples distinguish erased signatures/interfaces from runtime behavior; the Java example explicitly uses Java 17 method-selection/dispatch rules. Context-switch, mutex and paging examples state their conceptual OS assumptions rather than claiming measured kernel behavior. DNS describes ordinary TTL caching with negative/stale-answer caveats, not a promise of simultaneous propagation. HTTP retry guidance does not weaken GrindBoard's existing uncertain-write contract.

Additional relevant upstream excerpts consulted on 2 November 2026:

- Linux man-pages `tcp.7` and `udp.7`: byte streams, record boundaries and datagram reliability/reordering properties.
- HTTP Working Group RFC 9110 XML, sections 9.2.1–9.2.2: safe methods, idempotency and intended effects.
- PostgreSQL `REL_17_STABLE` `mvcc.sgml`: anomaly definitions, implementation-specific isolation table and Read Committed snapshots; `ddl.sgml`: UNIQUE/PRIMARY KEY and nullable uniqueness excerpts; `func.sgml`: EXISTS/IN/NOT IN behavior.
- TypeScript Handbook source, “More on Functions”: overload signatures, implementation signature and the single implementation body. Prior Phase 05A.1 source checks remain documented above.

This is not a full source/errata audit or independent approval. Source entries conservatively retain `consultedOn: null` when section-level review is incomplete. OSTEP/Linux memory/locking sections, normalization dependencies, DNS RFC updates, behavioral-subtyping paper and Java JLS sections still need complete editorial review; attempted Linux kernel source retrieval was rate-limited and attempted auxiliary textbook/document paths were unavailable. No failed retrieval is marked reviewed. The Java compiler is not installed here, so its expected trace has not been compiled/executed; the TypeScript counterparts are tested. All 25 articles must retain pending independent review until a genuine reviewer approves them.

### Phase 05A.2 verification record — 2 November 2026

Current executed checks: `npm ci`; lint and typecheck; 222 unit tests in 20 files (51 Core CS); nine actual local GoTrue/PostgREST cloud tests; 370-question validator and `db:catalog`; PostgreSQL 17.11 example suite (28 result cases, six negative constraints). Focused recall browser rerun: six passed after correcting double-click answer exposure and focus restoration, retaining the original assertions. The previous Core keyboard search now correctly expects two matching published articles instead of one.

Final results for this phase (not inferred from Phase 05A.1):

| Command / check | Actual result |
| --- | --- |
| `npm ci` | Passed; no dependency/lockfile changes. |
| `npm run lint` | Passed, zero warnings. |
| `npm run typecheck` | Passed. |
| `npm test` | 222 passed across 20 files; 51 Core CS tests. |
| `node scripts/validate-grindboard-catalog.mjs` | Passed: 370 questions / 22 topics / all 26 legacy IDs / CSV-JSON parity. Existing 344 missing direct practice URLs remain unchanged. |
| `npm run db:catalog` | Passed; version-controlled registry/fixture parity, not a hosted check. |
| `node tests/database/core-cs-examples.mjs` | Passed on local PostgreSQL 17.11: 28 result cases, six negative constraints, index/EXPLAIN parsing; TEMP/ROLLBACK only. |
| `npm run test:cloud` | Nine passed against actual isolated local GoTrue/PostgREST. |
| `npm run build` with the loopback configuration above | Passed; includes `/core-cs/recall`. |
| `npm run test:e2e` with isolated fixtures | 87 passed, zero skipped/flaky, 13.3 minutes. |
| `PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e` with isolated fixtures | 87 passed, zero skipped/flaky, 8.4 minutes. Includes explicit failed-chunk retry and late-load guards. |
| GitHub Actions / remote main | Latest fetched main remains `1b8cf8a`; Actions API returns Forbidden. Actual remote CI status is unverified; owner must check the new PR. |

The project toolchain is Next.js 16.4.3, React 19.3.1 and TypeScript 6.0.3; this phase ran under Node.js 24.19.0 (supported Node 22+). Browser authentication uses the documented protocol double plus real isolated PostgreSQL/PostgREST persistence; `test:cloud` separately uses real local GoTrue. None of these results proves hosted Auth/email/OAuth or production deployment.

Screenshots are ignored artifacts: `.cache/core-cs-recall/before/` contains six fresh Phase 05A.1 overview/browser/reader captures at 390/1600px; `.cache/core-cs-recall/after/` contains think/compare states at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1600px, plus a 320×568 text-scaled summary. Comparison screens were visually inspected at all nine widths. Fresh overview/browser/reader/answer captures at 390/768/1600px accompany them; the desktop overview was recaptured after correcting action spacing. Current overview/browser/readers are also under `.cache/core-cs/`.

Hallmark static sweep of the five overview/recall/shared-content/style files: zero FAIL, zero WARN, one answered existing heading-wrap preference. Its render launcher failed with the environment's Chromium crashpad/SUID sandbox error; no sandbox or browser-binary changes were made. Actual Chromium rendering, axe, keyboard/focus, content/footer bounds and screenshot checks use Playwright. The in-thread finish review preserved the brand and reading measure, corrected the overview's adjacent-action spacing and confirmed that the explanation can scroll to its last source without the footer covering it. This is automated evidence and in-thread review, not an independent accessibility audit or real-device certification.

No hosted Supabase, production server, Cloudflare or Tailscale access is authorized or performed. No merge or deployment is part of this delivery. Owner review of all learning previews, actual PR CI and real-device/assistive-technology checks remain release gates.

## Manual SQL practice and reader integrations — Phase 05A.3

### File responsibilities

| Files | Responsibility |
| --- | --- |
| `src/app/(workspace)/core-cs/sql/practice/page.tsx`, `practice/[exercise]/page.tsx` | Published exercise index, validated deep links, metadata/not-found and answer-free props. |
| `src/components/core-cs/sql-practice.tsx`, `sql-data-table.tsx` | Ephemeral attempt/reveal/load lifecycle; one accessible schema/result table implementation. |
| `src/data/core-cs/sql-exercises.ts`, `sql-fixture.ts` | Five authored mappings, instructional material and tested display projection of the existing fixture. |
| `src/features/core-cs/sql-model.ts`, `sql-catalog.ts` | Typed/validated data, publication/resolution and pure attempt/reset state. |
| `src/features/core-cs/canonical-url.ts`, `lesson-defaults.ts` | Explicit origin/path validation, bounded task/default note content, no persistence. |
| `src/components/core-cs/lesson-actions.tsx`, `study-reader.tsx`, `subject-browser.tsx` | Account/mode-scoped existing form composition and contextual Learn/Practice/actions. |
| `src/components/dashboard/task-dialog.tsx` | Backward-compatible creation defaults and confirmed-save callback; existing editing/dispatch retained. |
| `src/features/notes/model.ts`, `src/hooks/use-note-composer.tsx` | Optional creation-only title/Markdown defaults; existing identities, imports, edits and saves retained. |
| `src/components/layout/topbar.tsx`, `src/styles/core-cs.css` | Core-only Practice breadcrumb and scoped responsive workbench/form polish. |
| `src/features/core-cs/sql.test.ts`, `lesson-defaults.test.ts` | New publishing/fixture/reducer/source/defaults and safe-rendering unit checks. |
| `tests/database/core-cs-examples.mjs` | Existing isolated PostgreSQL tests plus exact practice-output/input-table parity. |
| `tests/e2e/core-cs-sql.spec.ts`, `core-cs-actions.spec.ts` | SQL privacy/reveal/recovery/responsiveness and actual local task/note integration/isolation journeys. |
| `README.md`, `AGENTS.md`, this document | Current functionality, invariants and verification boundaries. Original planning document untouched. |

### SQL learning flow and publication contract

The SQL subject's **Practice SQL** action opens the exercise index; the same action on a SQL article opens its corresponding exercise directly. The existing reader is **Learn mode** and may show its normal explanation. **Practice mode** starts with the prompt, schemas, synthetic input tables and required output columns/order, not an answer.

| Stable exercise ID | Existing item ID / preserved Learn route |
| --- | --- |
| `sql-practice:left-join-counts` | `core:sql:left-join-counts` / `/core-cs/sql/left-join-counts` |
| `sql-practice:null-comparisons` | `core:sql:null-comparisons` / `/core-cs/sql/null-comparisons` |
| `sql-practice:group-by-having` | `core:sql:group-by-having` / `/core-cs/sql/group-by-having` |
| `sql-practice:exists-not-exists` | `core:sql:exists-not-exists` / `/core-cs/sql/exists-not-exists` |
| `sql-practice:salary-ranking` | `core:sql:salary-ranking` / `/core-cs/sql/salary-ranking` |

Practice URLs are `/core-cs/sql/practice/<the same slug>`. Definitions in `data/core-cs/sql-exercises.ts` reference existing exported queries in `examples.ts` and `practice-examples.ts`. They do not duplicate authoritative SQL in components. `sql-fixture.ts` is a display projection of the original departments/employees fixture, with its original setup SQL reused. Both the displayed cells and each expected output are checked against the canonical SQL, including actual isolated PostgreSQL results. No application/user rows are used as teaching data.

`sql-model.ts` validates IDs, shared dataset identity, required instructional content and table/result row widths. `sql-catalog.ts` rejects duplicate IDs/slugs/item mappings, missing/mismatched lessons and reference SQL absent from the linked worked example. Availability and ordering inherit the article's publication status and editorial order; draft/unknown exercises do not resolve or inflate counts. The five exercises do not add five more articles to the existing 25-item inventory. All original article objects/versions/editorial metadata remain unchanged and independent review is still pending.

The server route passes an answer-free `SqlAttemptExercise` projection. Only an explicit **Compare with reference**, after a nonempty query **or** prediction, dynamically loads the trusted public reference material. No reference query/output/explanation is initially mounted in the DOM or accessible reading order. This is an active-recall interface, not access control for publicly readable answers. Reference results describe the authored query, never the student's query.

- The query is a normal multiline, monospaced textarea capped at 10,000 characters. Prediction is optional, capped at 5,000; a prediction alone is a valid attempt. Blank/whitespace-only comparison reports an accessible error and focuses the query.
- Comparison reveals the reference query, exact expected output, reasoning and edge cases. No string equality, correctness badge, grade, timing or automatic completion is calculated. Logically equivalent SQL may differ in spelling.
- **Edit attempt** hides the reference and retains both input fields. **Reset exercise** clears inputs, errors, loaded comparison and pending load state. A late chunk cannot resurrect a reset answer.
- Loading/error states retain the draft and permit deliberate retry. No automatic mutation/retry or successful-save claim exists for SQL practice.
- Navigation, refresh, exercise change, account/sign-out and workspace-mode changes remount/discard the attempt. Drafts use component memory only: no new localStorage/IndexedDB keys, cookies, URL parameters, telemetry or cloud records. The student's SQL/prediction is never sent to any API or query execution service.

PostgreSQL 17 is the authoring baseline. Teaching verification checks NULL equality, missing departments, duplicate employees, aggregate NULLs, `NOT IN`'s NULL trap, empty sets, dense ranking/ties and absence of a second distinct salary. Window ordering and final output ordering are explicitly different; PostgreSQL's descending NULL default is not hidden. Only hardcoded, version-controlled reference SQL runs in automated local tests, with TEMP tables/ROLLBACK. **There is no arbitrary SQL runner, sandbox, grading API or Supabase query endpoint.**

### Explicit task creation

Every study reader offers **Test my recall**, **Add study task**, **Create study note**, and **Open Notes Library**; SQL adds **Practice SQL**. Opening an article never creates activity or a saved object.

`LessonActions` is a small scope/mode/item-keyed client island; the article stays a server component. **Add study task** opens the existing `TaskDialog` with `task:null` and creation-only defaults: `Revise <lesson title>` (120-character bound), category `Core CS`, and an optional safe source URL. It does not fabricate a saved task or supply a Core ID as `problemId`. The existing form owns its UUID, captured expected account version, editing controls, validation and dispatch. Existing task fields take precedence over defaults during editing, so Dashboard editing behaves as before. Students can change title, category and URL normally.

The unchanged `save-task` dispatch and `workspace_save_task` transaction persist personal tasks. `problemId` is null unless the student deliberately changes to DSA and chooses a genuine DSA question in the normal form. An ordinary Core CS completion creates the existing `task:<uuid>` study event with `kind:task` / null problem, not a solve or revision; it can affect general activity/streak but not DSA solved count, DSA weekly-goal progress or revision scheduling. No task table, domain, reducer branch or progress counter is added.

Success notice and close happen only after accepted persistence and no save warning; failed/conflicting/uncertain saves retain the form and edits. The current TaskDialog recovery contract remains: preserve/copy the draft, reconcile the workspace and close/reopen before retrying a stale form; uncertain saves are never automatically replayed. The opener regains keyboard focus on close. Saved tasks appear through the ordinary Dashboard and remain editable there.

### General Markdown note creation

**Create study note** calls `useNoteComposer(mode, undefined, defaults)`; it still owns editor state and lazy-loads the same `NoteEditor`. `newNote` accepts only optional title/Markdown seeds and supplies its usual UUID, selected mode, timestamps and null original filename. Core-created notes start with **`linkedProblemIds:[]`**, not `core:*` or a hidden relationship.

Suggested content contains an editable heading, optional visible **Core CS lesson** source link, and empty **My understanding**, **Example**, **Questions to revisit** sections. It does not copy the published answer, SQL attempt or recall scratch. Everything is editable; close/cancel creates no document. A missing canonical origin produces an honest plain-text source label, not an example/preview URL. Markdown-special title characters and source destinations are escaped safely.

The existing note store validates 512 KiB/text/reference limits and confirms the normal transaction before closing/announcing a save. Personal notes use the existing authenticated `workspace_save_note` path; Demo notes use the existing IndexedDB transaction path. Errors/conflicts retain drafts and the existing refresh/review recovery UI. There is no personal local fallback, new storage/schema field, second editor, structured Core link or new RPC. Students may still manually associate real DSA questions using the unchanged editor; no Core association is inferred from a source link.

Saved documents open through `/notes` and the existing shell-free Focus Reader. General notes return to Notes Library, not a fabricated Core `from` parameter. Notes Library cannot automatically discover a note's Core lesson; the source Markdown is optional visible provenance only. Blank Library creation, DSA-linked creation/import, original CRLF/BOM Markdown handling and concurrent-edit semantics remain unchanged.

### Canonical links and account isolation

`StudyReader` reads only explicit **public** `NEXT_PUBLIC_APP_URL` on the server and calls the pure `canonicalCoreLessonUrl` validator. It accepts an origin (HTTPS, or explicitly configured loopback HTTP), rejects credentials/paths/query/hash and placeholder example domains, then resolves an exact **published** Core route. There is no request-host/window-origin fallback, hardcoded production hostname, privileged configuration import or environment/configuration change. A second shape/path check protects the editable seed. Operators must configure the permanent canonical origin intentionally; a temporary preview request is never inferred as provenance. Next.js public variables are build-time values, so review canonical configuration when the owner later builds/deploys; this task does not change it.

Workspace loading and personal cloud failures disable creation with honest status/recovery messages, not fake success/zero statistics. Forms remain present while their save is pending or failed. Existing authenticated operation credentials, expected versions, notes stores and workspace dispatch remain authoritative. Account/scope or Fresh/Demo changes unmount the Core action island and its forms; bound repository operations reject stale identities and late responses cannot announce success or populate the next account. An A write already committed before sign-out remains A's data, never B's. Demo remains browser-local and separate even during a cloud outage.

```mermaid
flowchart LR
  Lesson[Published lesson] -->|Explicit action| Task[Existing TaskDialog]
  Lesson -->|Explicit action| Note[Existing useNoteComposer / NoteEditor]
  Lesson -->|SQL only| Attempt[Ephemeral SQL attempt]
  Task --> Existing[Existing account-bound repositories]
  Note --> Existing
  Existing -->|Fresh: confirmed RPC| Cloud[Existing account-owned tables]
  Existing -->|Demo: existing local storage| Demo[Isolated browser Demo]
  Attempt -->|Explicit compare| Reference[Public authored reference]
```

### Responsive design and accessibility

The existing forest/lime/off-white shell, typography and article measure are preserved. Practice uses a quiet two-column problem/data and attempt/comparison layout when space permits, stacking in reading order at <=1100px. Semantic input/output tables have captions, header scopes, explicit NULL labels and named focusable local overflow regions, not separate mobile copies. Textareas use at least 16px editable text, natural Tab navigation and bounded widths. Controls wrap into rows without page overflow; no heavy code editor or decorative motion is added.

Reader actions are compact, wrapping text links/buttons with 44px targets. Portalled task/note dialogs receive Core-reader-only input legibility, focus and touch-target styling through a scoped `body:has(.core-lesson-tools)` selector; other Dashboard/Problems/Library dialogs are not restyled. Existing dialog max-height/scrolling contains content on short viewports; buttons remain reachable. Keyboard reveal moves to the reference heading, edit/reset returns to the query, and dialog close restores the relevant action. No shared shell/scroll-lock workaround or new theme is introduced.

### Remaining scope and release gates

This completes the approved Phase 05A learning/recall/manual-practice and explicit task/general-note workflow, not every idea in the historical plan. Optional recall-summary-to-task shortcuts are deliberately omitted: open the ordinary reader instead, keeping recall temporary and avoiding nested dialogs. Durable bookmarks/Needs Practice, structured Core-note relationships, saved recall history, Core scheduling, arbitrary SQL execution and grading remain later, separately approved work. No new schema/migrations, RPCs, application dependencies or deployment/authentication configuration is needed for this MVP.

Owner review of the 25 learning previews and source caveats remains necessary. Chromium automation is not native mobile-keyboard, Safari/Firefox, screen-reader or OS zoom certification. Hosted Auth/cloud behavior, GitHub CI and deployment must not be inferred from isolated local verification. The production server, hosted Supabase projects, Cloudflare, Tailscale and production data remain untouched.

### Phase 05A.3 verification record — 3 November 2026

Executed on Node.js 24.19.0, Next.js 16.4.3, React 19.3.1, TypeScript 6.0.3 and isolated PostgreSQL 17.11. No result below is inferred from an earlier phase.

| Command / check | Actual result |
| --- | --- |
| `npm ci` | Passed; package manifest/lockfile unchanged. Temporary formatting tooling is outside application dependencies. |
| `npm run lint` | Passed, zero warnings. |
| `npm run typecheck` | Passed; production build also typechecked. |
| `npm test` | 237 passed in 22 files, including 15 new SQL/defaults tests. |
| `node scripts/validate-grindboard-catalog.mjs` | Passed: 370 questions, 22 topics, all 26 legacy IDs and exact CSV/JSON parity. The existing 344 missing direct practice URLs remain unchanged. |
| `npm run db:catalog` | Passed: version-controlled registry/fixture parity, not a hosted database claim. |
| `node tests/database/core-cs-examples.mjs` | Passed on local PostgreSQL 17.11: 28 existing result cases, five practice reference outputs, two displayed input tables, six negative constraints and index/EXPLAIN parsing. TEMP/ROLLBACK only; no app records changed. |
| `npm run test:cloud` | Nine passed against actual isolated local GoTrue/PostgREST, rerun after final formatting. |
| `npm run test:e2e` | Full development suite completed successfully (101 tests). |
| Final focused development browser rerun | 14 passed in 2.6 minutes, including new SQL-load failure/retry and late-reset guards. No skipped/flaky tests. |
| `npm run build` with the documented loopback configuration | Passed, including both new practice routes. No hosted environment used. |
| `PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e` | 101 passed in 9.3 minutes, zero skipped/flaky tests. Includes actual local saves, cross-browser retrieval, conflict/failure/account-scope guards and all existing feature regressions. |
| Hallmark app-screen sweep | Zero FAIL, zero WARN; one previously answered heading-wrapping preference. Render tier unavailable because Chromium crashpad/SUID launcher failed. |
| GitHub main / CI | Fresh fetch confirms `0bcf42f`; Actions API returned Forbidden. Remote CI is unverified. |

Browser authentication uses the existing loopback protocol double; task/note/conflict writes reach actual isolated PostgreSQL/PostgREST with ordinary authenticated JWTs. The separate cloud suite uses real local GoTrue. Neither is a live hosted Auth/email/OAuth verification. Local test keys/configuration are fixtures, not production credentials. No fixture/reset suite was directed at a hosted project.

Initial diagnostics were resolved before the final runs: a lint cleanup-ref warning; a PostgreSQL test-harness cross-realm-array equality issue (normalized trusted module exports, retaining strict equality); two new browser locators that accidentally matched Next's route announcer / used an incorrect guest label; and a new cloud checkbox test that wrongly expected instant state from `check()`. It now clicks and waits for confirmed state, then asserts actual task/event/solve/revision data. No existing test assertion was deleted or weakened. The subsequent focused runs passed. Tests explicitly simulate load/write failures; those are expected negative cases, not evidence of successful persistence.

Ignored screenshots: `.cache/core-cs-practice/sql-{320,360,390,430,768,1024,1280,1440,1600}.png`, matching `task-*.png` and `note-*.png`, `sql-attempt-{390,1600}.png`, `note-short-390.png`, `sql-200-percent.png`, and `sql-text-scaling.png`. The production run refreshes the same artifacts. Tables/code may scroll locally; automated assertions check no page overflow, control bounds/44px targets, >=16px editable text, sufficient note editing height, keyboard restoration and axe scans at 390/1600. Short-height and CSS 200%/text-scale checks are simulations, not real-device keyboard/OS zoom certification.

Hallmark's in-thread finish review preserved the established app system, shortened the retry control to **Edit attempt**, restored the Core note editor's normal writing height after a scoped CSS collision, increased SQL prose to the reader's 16px size and kept schema names intact on 320px layouts. Full-page captures are taken from the page origin so fixed chrome is not misplaced by a scrolled Chromium screenshot. No browser sandbox/binary, global theme or unrelated interface was changed to obtain a pass. Final visual review and test evidence are in-thread, not independent editorial/accessibility approval.

Final production-mode captures were inspected at all nine requested widths. The complete staged diff contains 26 source/test/documentation files and no generated screenshots/caches, dependencies, authentication/configuration changes, migrations or hosted operations. The original planning-document checksum remains unchanged. No functional test failure remains. Owner PR/CI and editorial review, followed by separately authorized merge/deployment, remain the handoff; this phase requires no new database migration.

## Phase 05B Lite — current organization workflow

The historical Phase 05A records above remain intact. The current phase adds only
independent bookmark/Needs practice flags and `/core-cs/saved`, not persistent
recall assessments or structured Core note links. The original 25 previews,
temporary recall, SQL comparison and existing task/general-note flows remain.

See [Core CS persistence](core-cs-persistence.md) for the authoritative schema,
RLS/grants, account watermark/CAS contract, Demo payload v3 upgrade, unavailable-ID
retention, local verification and new migration prerequisite. The owner must
separately approve/apply that migration before releasing this app version; no
hosted development or production deployment is part of Phase 05B Lite.
