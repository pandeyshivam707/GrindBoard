# Grindboard

A focused interview-preparation workspace for engineering students. Practice DSA, build a study habit, and remember what you learn. Phase 01 follows the supplied approved design and implements a functional dashboard with consistent local data.

## Setup

Requires Node.js 22+ (Node 24 tested), npm, and a modern browser. Public Demo works without credentials. Personal cloud workspaces require the public Supabase configuration described in [authentication setup](docs/authentication.md) and the Phase 03B/03C migrations. See [cloud persistence and deployment](docs/cloud-persistence.md); do not merge/deploy the application before applying the new transactional-function migration.

```sh
git clone https://github.com/pandeyshivam707/GrindBoard.git
cd GrindBoard
npm ci
npm run dev
```

Open `http://localhost:3000` on your development machine. `/` is the public product homepage; `/dashboard` opens the workspace. The dev server binds to `0.0.0.0`. Set `PORT` if 3000 is in use.

On Windows, install Node.js LTS, then use the same commands in PowerShell or Windows Terminal. No WSL or global framework installation is needed. If PowerShell blocks `npm.ps1`, use `npm.cmd ci` and `npm.cmd run dev` rather than changing machine execution policy.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For browser checks, first start the isolated local Supabase Auth/PostgREST stack and apply migrations per [database setup](docs/supabase-database.md). Install Chromium with `npx playwright install chromium`, then run `npm run test:e2e`. The suite starts a local app on 3100 and an Auth protocol double on 54329 forwarding ordinary JWT database requests to actual local PostgREST. It never sends emails or creates users in the hosted project. `npm run test:cloud` separately uses real local GoTrue sessions and repositories. Stop other dev servers for this checkout first. Captures are in `.cache/screenshots/`; failed traces are in `test-results/`.

If system Chromium is already installed in a managed cloud environment:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

Normally use Playwright's installed browser. PowerShell also supports an explicit browser path: `$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE = 'C:\path\to\chrome.exe'` followed by `npm run test:e2e`.

Calendar tests can be rerun under other time zones on Unix:

```sh
TZ=Asia/Kolkata npm test
TZ=America/New_York npm test
```

## Phase 01 functionality

- Shared responsive shell, all grouped navigation routes, persisted desktop collapse, accessible mobile drawer, breadcrumbs, local date, and workspace menu.
- Ctrl/Cmd+K search for pages, dashboard sections, and 26 curated DSA problems with real LeetCode URLs. A searched problem can be opened externally while the library remains a placeholder.
- Complete dashboard: unique solves, streaks, due/overdue reviews, weekly goals, task CRUD/completion/undo, responsive activity calendar, six topic progress bars, and review recording.
- Isolated fresh/demo workspaces, local name and goal settings, and explicitly confirmed reset.
- Nine honest placeholder modules and a minimal landing skeleton. No fake authentication, social activity, or unsupported retention claims.
- Strict TypeScript, Tailwind theme tokens, Lucide icons, accessible Radix/shadcn-style primitives, and locally bundled Inter (no Google Fonts build requests).

## Phase 01.5 public homepage

The public homepage pairs an editorial hero with optimized screenshots of the real Demo Workspace, three capability sections, a three-step workflow, accessible responsive navigation, and clear browser-local persistence information. The dashboard and its state/calculations remain unchanged. Landing styles live in `src/styles/landing.css`, loaded by the public page with page-specific selectors.

`public/images/README.md` documents the captured sample date and regeneration command. `scripts/capture-landing-preview.mjs` uses an isolated Playwright context and the existing Next.js image encoder to create lossless WebP previews, without introducing dependencies or changing personal workspace data. Homepage examples use the existing catalog and tested demo calculations. Run the focused homepage checks with `npm run test:e2e -- tests/e2e/landing.spec.ts`; the full existing dashboard suite remains required.

## Phase 02 Problems Tracker

Phase 02 adds `/problems`: search across original titles/topics/summaries, combined topic/difficulty/status/bookmark filters, sorting and pagination, solved/attempted/not-started progress, bookmarks, private notes, and accessible problem details. The uploaded JSON supplies 370 entries across 22 topics; all 26 legacy IDs and direct reference links survive. The 344 new entries have source-topic references only, with no guessed practice URLs. Original question variants and source difficulty labels are preserved. See `data-imports/phase-02/VALIDATION.md` for limitations and state compatibility.

Click a question's title or description to open details. Successfully saving Personal notes returns to the library with a saved confirmation (storage failures keep the draft open). Read study notes is the rightmost action when Markdown documents are linked. Problems-specific text is enlarged without changing dashboard typography, and the personal-question topic picker can always reopen all existing topics or accept a new one.

Run `node scripts/validate-grindboard-catalog.mjs` for row counts, topic totals, legacy ID coverage and exact CSV/JSON parity. Existing workspace data loads without reseeding or changing saved events, settings, or reviews. Quick notes, attempted state and bookmarks use an additive, default-empty `problemPreferences` field in the existing v1 schema. Dashboard solved/streak/goal calculations remain event-derived; total tracked problems and topic denominators expand to match the catalog. The topic card scrolls internally to show all 22 topics without stretching the dashboard.

## Phase 02.2 Markdown notes and Focus Reader

- From a problem's details, use **Study notes → Import Markdown**. Pick a UTF-8 `.md` or `.markdown` file, check the preview, edit the title or linked problems, then choose **Import note**. Cancel makes no storage change. Same-filename imports get separate UUIDs, never overwrite each other.
- **Create Markdown note** in a problem or **Create Note** in `/notes` opens a source editor with a Preview toggle. Save explicitly; successful save/import messages appear only after storage commits. Existing plain-text **Personal notes** remain separate and unchanged.
- `/notes` is a searchable, sortable library. A document can link to multiple curated or workspace-owned personal questions, including retained archived references, or remain general. Edit links in the editor; unlink from a problem with confirmation without deleting the document. Library deletion asks for confirmation and never changes solve history.
- **Open in Focus Mode** opens `/notes/[noteId]`, outside the sidebar/topbar shell. It supports headings, lists/checklists, quotes, tables, math, syntax-highlighted code with copy controls, an optional heading outline, refresh, print, and safe return navigation. Edit Markdown from its minimal toolbar. Individual Markdown download controls have been removed; original editable source and filenames remain stored.

Documents are stored in browser-local IndexedDB, isolated by Fresh/Demo, not in the existing progress localStorage payload. Notes include original Markdown, filename, timestamps and linked IDs; the versioned repository can enumerate them for a future complete workspace backup. No full workspace backup/restore, cloud sync, or Phase 02.1 link verification is implemented. Browser-data clearing removes local documents and progress. Do not clear browser data to update the application.

Limits: 512 KiB UTF-8 text per note; no binary/empty files. Raw HTML/JSX is not rendered or executed. Unsafe links are blocked; all images are omitted (relative image assets are not imported, remote images are not fetched). Common programming languages are highlighted; unknown languages remain plain code. Math uses KaTeX's supported syntax with untrusted commands disabled. Storage/quota failures leave drafts open with an error, not a saved confirmation. Corrupt records are retained and reported, not silently reset.

Catalog provenance is now subtle text in the collapsible About section; source-topic navigation is removed. All 370 IDs and original short summaries remain intact, along with existing practice links; no new URL research or difficulty verification was done.

See [Markdown notes architecture and file map](docs/markdown-notes.md). Run the focused checks with `npm run test:e2e -- tests/e2e/notes.spec.ts`; the full existing suite remains required.

## Problems refinements and personal questions

The compact progress banner separates curated, personal and overall progress. The library introduction explains the 370-question selection; About attributes the reported 667 mapped slots and 297 removed overlaps to DSA Tracker, not independent Grindboard research. Educational summaries are not full official statements. No source-topic buttons or guessed practice links are added.

Use **Add Problem** in the library header to create a personal question with title, an existing or new topic, difficulty, optional summary/HTTP(S) URL, initial status and quick notes. It appears under **My Questions** and supports the same tracking, bookmarks, quick notes, Markdown documents, search, tasks and reviews as curated questions. Edit metadata in its details without changing its `custom:<uuid>` ID. Curated metadata stays read-only.

**Archive question** requires confirmation and only hides it from active views. History, tasks, bookmarks, quick notes, study documents and revision schedules remain intact; use **Archived → Restore question** to bring it back. Permanent personal-question deletion is intentionally not provided. Up to 1,000 personal questions per workspace are supported, including archived records.

The BookOpen **Read study notes** action appears in a table row only when Markdown documents are linked: one opens directly, multiple open a keyboard-accessible chooser. The existing details icon still opens quick notes. Study Notes now appear above Personal Notes in details.

Progress rules: curated completion = curated solves / **370**; personal completion = personal solves / all retained personal questions; overall completion = all unique known solves / (370 + all retained personal questions). Personal/overall totals include archived questions so archiving never erases achievements or changes historical weekly-goal/streak/review activity. Active library counts exclude archived questions, and the banner explains archived totals when present. Dashboard cards show matching overall denominators plus a curated/personal breakdown when needed.

Progress payload **v2** keeps the existing `grindboard:workspace:v1` storage key, reads v1 without reseeding, defaults `customProblems` to an empty array, and preserves existing history and preferences. Valid old storage is not rewritten merely by loading it; the next explicit state change saves v2. IndexedDB notes need no database upgrade. Notes validate custom links against their own workspace, including archived questions; unresolved links never cause the original Markdown document to be deleted. See [custom-question model and migration](docs/custom-questions.md).

## Phase 03A accounts

Email/password registration, sign-in, verification callbacks, recovery/password update, session refresh and local sign-out now use Supabase Auth. `/login`, `/signup`, `/forgot-password`, `/reset-password`, and server-protected `/account` reuse Grindboard's design. Google OAuth is prepared but hidden unless explicitly enabled after provider setup. Settings and the existing workspace menus show verified account identity separately from local workspace preferences.

Progress and documents still stay on the device. Signing in opens an isolated local Fresh workspace for that verified account; Demo remains public and clearly labeled. Earlier unclaimed Fresh data and Markdown documents remain intact in their original storage, but are not silently assigned to the next account. No application tables, cloud sync, data upload or destructive migration is included. See [authentication setup and security boundaries](docs/authentication.md) before enabling accounts or deploying.

## Phase 03B database foundation

Version-controlled Supabase PostgreSQL migrations now define ten tables: profiles, personal settings, one shared curated-ID registry, custom questions, preferences/quick notes, tasks, authoritative study events, revision records, original Markdown documents and many-to-many note links. Private tables use owner RLS plus explicit column grants. Composite/generated-column foreign keys reject unknown or cross-user problem/document references without privileged lookup functions. Existing IDs, local dates and revision calculations are preserved.

Phase 03B hosted deployment to `shkbidttombdzfbplqed` (`grindboard-dev`) was subsequently confirmed by the owner's external verification, not by management access inside Codex Cloud. Never use the older production project as a fallback. Phase 03B itself did not switch application persistence.

## Phase 03C personal cloud workspaces

Authenticated personal progress, custom questions, quick notes, tasks, reviews, settings and original Markdown now use typed Supabase repositories and seven owner-scoped transactional functions. Existing reducers/calculations remain authoritative. Saves wait for server confirmation; stale versions fail safely and drafts remain open. Deterministic pagination and an account change watermark prevent partial-history statistics. Sign-out/account changes invalidate old requests and private in-memory snapshots. Public Demo stays browser-local.

Old account/legacy browser data is preserved without automatic import, deletion or upload. Personal cloud reset is disabled until a dedicated safe deletion workflow exists; confirmed Demo reset remains available. There is no offline write queue, live-collaboration promise or full JSON backup.

**Deployment pending:** the new `20261030105317_cloud_workspace_transactions.sql` migration is locally tested but must be applied to the verified development project before hosted Phase 03C can work. Hosted end-to-end/cross-device tests remain pending. See [cloud persistence](docs/cloud-persistence.md) for architecture, security, tests and exact owner deployment commands.

See [database architecture, ER diagram, limits, mappings, test results and deployment checklist](docs/supabase-database.md). For local PostgreSQL: `npm run db:start`, `npm run db:migrate`, `npm run db:catalog`, `npm run db:test`, `npm run db:test:concurrency`, `npm run db:types:check`, `npm run db:lint`, and `npm run db:advisors`. API tests additionally require the local Auth/PostgREST stack (`npm run db:test:api`). All database commands are explicitly local; the documented hosted deployment requires separate identity/schema verification. Supabase CLI 2.122.0 is pinned as a development dependency.

## Phase 04 Revision

`/revision` now provides a searchable due/overdue queue, truthful daily statistics, a guided recall session, linked Markdown readers, a seven-day outlook and paginated review history. Skips never record activity; explicit confirmed reviews reuse the existing scheduler and transactional cloud RPC. The dashboard opens the same review flow, while Demo remains local and separate. There are no database migrations or automatic deployment changes. See [Revision architecture, workflow and isolated verification](docs/revision.md).

## Phase 04.1 Mobile usability

Dashboard mobile text and task/review targets are larger. Problems rows restack into cards on narrow screens, keeping progress and all existing actions accessible without swiping a wide table. Solved, attempted and not-started problems have subtle green, amber and neutral treatments with textual status and icons. Mobile Revision sessions keep confirmation actions in a persistent footer with a separate scrollable body. Desktop composition and all data/persistence behavior remain unchanged. See [mobile UX decisions, breakpoints, accessibility and verification](docs/mobile-ux.md).

## Phase 05A.1–05A.3 Core CS learning and practice

`/core-cs` contains 25 learning previews: five each for OS, DBMS, Computer Networks, OOP and SQL. Every item includes an interview-ready answer, explanation, worked example, misconceptions, recall checklist, follow-ups and source references. Browse topics, search and filter with URL-backed controls; deep links and Back/Forward preserve the selected view. The original five articles, versions and deep links are preserved.

All 25 visible items are **learning previews with independent technical review pending**, not reviewer-approved publication claims. Draft items are excluded from counts/navigation. TypeScript and SQL examples have focused tests, including isolated PostgreSQL 17 verification. See [Core CS architecture, recall lifecycle and verification](docs/core-cs.md). The approved [Phase 05 plan](docs/phase-05-core-cs-plan.md) is preserved unchanged.

`/core-cs/recall` offers subject, topic or single-question practice: think, explicitly reveal, self-assess and continue. Skip/revisit and a session-only summary help identify gaps without pretending to grade answers. Scratch text and ratings stay in component memory and clear on close, refresh, account/sign-out or workspace changes. They never create DSA solve/revision events or cloud writes.

`/core-cs/sql/practice` adds five manual SQL exercises using the existing PostgreSQL 17 teaching fixtures. Examine schema/input tables, write SQL or predict rows, then explicitly compare with the authored reference and output. Student queries are **never executed, graded, sent to an API or saved**. Reset/navigation/account/workspace changes discard practice drafts.

Readers now offer **Add study task** and **Create study note**, opening the existing editable forms. Tasks default to Core CS with no DSA problem association; completion contributes general activity, not solves or revisions. General Markdown notes start with an original-understanding template and no DSA links. Optional source URLs use only a validated explicit `NEXT_PUBLIC_APP_URL`; missing/unsafe configuration leaves the task URL empty and the note without a fabricated link. Personal saves still require confirmed existing cloud transactions; Demo stays browser-local. There are no new dependencies, database schemas/RPCs, durable Core assessments/bookmarks or hosted configuration changes. See [Core CS integration and verification](docs/core-cs.md).

## Phase 05B Lite — saved Core CS concepts

Readers and subject rows now offer independent **Save concept** and **Needs practice** controls. `/core-cs/saved` collects flagged concepts with search, subject/status filters and Study/Recall links. These preferences never count as study, solved progress or recall assessment. Retired/unavailable IDs retain their flags without misleading study links.

Personal flags use the existing confirmed-only, account-owned Supabase snapshot and a version-checked mutation; Demo flags use the existing browser-local key with a backward-compatible v3 payload. No personal local fallback or automatic uncertain-write retry. The additive `20261103124706_core_concept_preferences.sql` migration and generated types are prepared/tested locally **only**. The owner must separately approve/apply it to the verified intended database **before** releasing this app version; otherwise personal loading fails safely with a setup message. See [Core CS persistence, security, upgrade evidence and verification](docs/core-cs-persistence.md).

## Phase 06 company placement roadmaps

`/roadmap` provides a seven-stage common software-placement foundation and five company paths: TCS, Infosys, Capgemini, JPMorgan Chase and Oracle. TCS separates NQT Foundation from Advanced/Digital/Prime preparation; Infosys separates general graduate preparation from Specialist Programmer/HackWithInfy contexts. Other paths are explicitly scoped to graduate technology or software development, not unrelated job families.

Ordered stages connect real curated DSA problems, published Core CS lessons, manual SQL comparison, recall and the existing Notes Library. **Add study task** opens the existing editable dialog; only an explicit confirmed save creates a task. Personal tasks use the existing account-owned transaction, Demo stays local, and reading does not create progress. There is no roadmap-specific persistence or migration.

Eight official pages were retrieved and reviewed on 2026-11-04 (Asia/Calcutta). Each path distinguishes published hiring information from preparation recommendations, conditional assessments and unavailable exact patterns. The TCS source is a historical 2026 drive; Oracle's interview advice is from 2024. Neither is represented as a current hiring announcement. Workload ranges are recommendations, not placement deadlines. See [company roadmap architecture, source caveats and verification](docs/company-roadmaps.md).

Run the focused browser journey with `npm run test:e2e -- tests/e2e/roadmaps.spec.ts`. Screenshots remain ignored artifacts under `.cache/company-roadmaps/`; the full existing test matrix is still required.

## Structure

```text
design-references/          Original approved PNGs and HTML/CSS; never runtime code
public/                    Original vector brand icon
src/
  app/                     Landing, workspace route group, metadata, 404
    (workspace)/
      dashboard/           Complete dashboard
      settings/            Real Phase 01 settings
      notes/               Markdown Notes Library
      core-cs/             Read-only curriculum, subject browsers and study reader
      roadmap/             Shared placement foundation and five company guides
      [module]/            Registered future-module placeholders
    (reader)/notes/[noteId]/ Full-page Focus Reader, no workspace shell
  components/
    layout/                Shared shell, sidebar, topbar, search, branding
    dashboard/             Tasks, activity, topics, and revisions
    settings/              Preferences and confirmed workspace/document reset
    notes/                 Library, safe Markdown, editor, reader and attached notes
    roadmaps/              Public guide composition and scoped existing-task actions
    ui/                    Small accessible primitives
  data/                    Navigation, problem catalog, workspace seeds
  features/workspace/      Typed actions, pure reducers, external store
  features/notes/          Document validation, outlines, batched lookups, async stores
  features/problems/       Workspace-aware catalogs, custom metadata and shared tracking
  features/roadmaps/       Typed guide validation and real learning-resource resolution
  hooks/                   Hydration-safe state and local clock
  lib/calculations/        Dates, statistics, streaks, and revision intervals
  lib/storage/             Progress repository and separate IndexedDB document repository
  lib/utils/               Safe practice URLs
  styles/                  Reference-derived tokens and responsive CSS
  types/                   Shared domain model
tests/e2e/                 Browser functional, visual, and accessibility checks
AGENTS.md                  Durable project conventions for future sessions
```

## Persistence and calculation rules

`grindboard:workspace:v1` remains the legacy discovery key; guest Demo uses `grindboard:public-demo:v1`. Payload v3 reads valid v1/v2 without rewriting on load and defaults Core organization flags only, alongside existing older upgrade defaults. An unreadable original is preserved in recovery before replacement; existing recovery copies are never overwritten. Demo review/flag storage failures remain unconfirmed; other historical local edits retain their in-memory warning behavior. Current authenticated personal data uses the cloud contract below, not these local payloads.

The demo opens initially for exploration and is explicitly labeled. Switch to **Fresh workspace** in a workspace menu or Settings to start personal preparation at zero. Relative demo dates are generated once at creation, persisted across refreshes, and regenerated only on explicit demo reset.

One completed task creates one stable dated event. A catalog-linked DSA task records a solve; general and unlinked DSA tasks count only as study activity. Solved counts and topic progress deduplicate problem IDs. Weekly goals count unique problems **first solved** that week; repeats do not inflate them. Undo retracts that action; re-completion records one event on its new local date. Deleting a completed checklist entry preserves its recorded history—undo first if completion was a mistake.

Dates follow the device's local calendar, with Monday as week start. Opening the app never creates activity. Streaks ending yesterday remain current until today ends. Calendar arithmetic handles DST, leap days, and year boundaries. The heatmap displays up to 33 complete weeks, reducing to 26/18/13 weeks when needed for readable cells. Future days are muted. Hover, focus, or tap a day for counts and a breakdown.

The first solve schedules a review in **1 day**. Completed due reviews advance to **3, 7, 14, 30 days**, then repeat 30 days. Next dates use the actual review day, even when overdue. Only one review per problem per local day is accepted. Dashboard review controls and the dedicated Revision page share the focused confirmation flow. This is a documented scheduling rule, not a scientifically measured retention model.

## Self-hosting considerations

```sh
npm ci
npm run build
npm run start
```

Use conventional Node.js hosting. Choose a supervisor, HTTPS/reverse proxy, access controls, and port after learning the college server's OS and permissions. `next.config.ts` enables standalone output. `npm run start` uses the portable `scripts/start.mjs` helper to copy static/public assets and launch that standalone server. Set `PORT` and `GRINDBOARD_HOST` as needed. Optional environment settings are in `.env.example`.

The current external application host is **Vercel**, at https://grindboard-five.vercel.app.
The newly created Render backup has been suspended and its authentication callback
permission removed. Its old Blueprint is no longer included.

The requested target is **college server primary → Vercel fallback**, behind one
public address, https://grindboard.app, whose DNS currently points to the college
Cloudflare tunnel. A free Cloudflare Worker router and 19 local tests are prepared
in infra/failover/. Automatic switching is not active: canonical app/Auth settings,
matching app releases, Cloudflare route deployment and real outage/recovery checks
remain pending. Run its focused checks with node --test infra/failover/worker.test.mjs. See [college-to-Vercel failover](docs/college-vercel-failover.md)
and [the current hosting record](docs/hosting-status.md).

The earlier phase descriptions above are historical. Current personal persistence uses the Phase 03C cloud contract once its required migration is deployed; Demo remains local. Confirmed personal records can be retrieved on another signed-in device by refresh. Browser-local legacy records are not automatically imported.

## Future work

Later phases can add analytics, deeper CS content, aptitude, communication, friends, separately approved roadmap progress, complete workspace backup and direct practice-link verification. Revision, Core CS learning and source-aware placement guides are now implemented. Authentication and personal cloud repositories retain their existing deployment/verification boundaries documented above. Extend existing components and repositories rather than rebuilding the dashboard. Read `AGENTS.md` before extending the app.

