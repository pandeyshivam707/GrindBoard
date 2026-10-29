# Grindboard

A focused interview-preparation workspace for engineering students. Practice DSA, build a study habit, and remember what you learn. Phase 01 follows the supplied approved design and implements a functional dashboard with consistent local data.

## Setup

Requires Node.js 22+ (Node 24 tested), npm, and a modern browser. No database, login, API keys, or hosting provider is required.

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

For browser checks, install Chromium once with `npx playwright install chromium`, then run `npm run test:e2e`. The suite starts a dev server automatically or reuses port 3000 outside CI. It exercises navigation, tasks, persistence, workspaces, settings/reset, revisions, keyboard search, mobile behavior, accessibility, and overflow at 1600/1440/1280/768/390px. Captures are saved in `.cache/screenshots/`; failed traces are in `test-results/`.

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

Run `node scripts/validate-grindboard-catalog.mjs` for row counts, topic totals, legacy ID coverage and exact CSV/JSON parity. Existing workspace data loads without reseeding or changing saved events, settings, or reviews. Quick notes, attempted state and bookmarks use an additive, default-empty `problemPreferences` field in the existing v1 schema. Dashboard solved/streak/goal calculations remain event-derived; total tracked problems and topic denominators expand to match the catalog. The topic card scrolls internally to show all 22 topics without stretching the dashboard.

## Phase 02.2 Markdown notes and Focus Reader

- From a problem's details, use **Study notes → Import Markdown**. Pick a UTF-8 `.md` or `.markdown` file, check the preview, edit the title or linked problems, then choose **Import note**. Cancel makes no storage change. Same-filename imports get separate UUIDs, never overwrite each other.
- **Create Markdown note** in a problem or **Create Note** in `/notes` opens a source editor with a Preview toggle. Save explicitly; successful save/import messages appear only after storage commits. Existing plain-text **Personal notes** remain separate and unchanged.
- `/notes` is a searchable, sortable library. A document can link to multiple existing problems or remain general. Edit links in the editor; unlink from a problem with confirmation without deleting the document. Library deletion asks for confirmation and never changes solve history.
- **Open in Focus Mode** opens `/notes/[noteId]`, outside the sidebar/topbar shell. It supports headings, lists/checklists, quotes, tables, math, syntax-highlighted code with copy controls, an optional heading outline, refresh, print, and safe return navigation. Edit or download Markdown from its minimal toolbar.
- **Download** exports the current editable Markdown string, not HTML, without adding metadata or changing line endings. Imported filenames are sanitized for `.md` downloads.

Documents are stored in browser-local IndexedDB, isolated by Fresh/Demo, not in the existing progress localStorage payload. Notes include original Markdown, filename, timestamps and linked IDs; the versioned repository can enumerate them for a future complete workspace backup. No full workspace backup/restore, cloud sync, or Phase 02.1 link verification is implemented. **Download individual notes to keep copies.** Browser-data clearing removes local documents and progress.

Limits: 512 KiB UTF-8 text per note; no binary/empty files. Raw HTML/JSX is not rendered or executed. Unsafe links are blocked; all images are omitted (relative image assets are not imported, remote images are not fetched). Common programming languages are highlighted; unknown languages remain plain code. Math uses KaTeX's supported syntax with untrusted commands disabled. Storage/quota failures leave drafts open with an error, not a saved confirmation. Corrupt records are retained and reported, not silently reset.

Catalog provenance is now subtle text in the collapsible About section; source-topic navigation is removed. All 370 IDs and original short summaries remain intact, along with existing practice links; no new URL research or difficulty verification was done.

See [Markdown notes architecture and file map](docs/markdown-notes.md). Run the focused checks with `npm run test:e2e -- tests/e2e/notes.spec.ts`; the full existing suite remains required.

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
      [module]/            Registered future-module placeholders
    (reader)/notes/[noteId]/ Full-page Focus Reader, no workspace shell
  components/
    layout/                Shared shell, sidebar, topbar, search, branding
    dashboard/             Tasks, activity, topics, and revisions
    settings/              Preferences and confirmed workspace/document reset
    notes/                 Library, safe Markdown, editor, reader and attached notes
    ui/                    Small accessible primitives
  data/                    Navigation, problem catalog, workspace seeds
  features/workspace/      Typed actions, pure reducers, external store
  features/notes/          Document validation, outlines, download, async stores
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

`grindboard:workspace:v1` holds both isolated workspaces, the selected mode, and sidebar preference in this browser's localStorage. Schema validation rejects malformed data. An unreadable original is preserved in `grindboard:recovery:v1` before replacement; existing recovery copies are never overwritten. Storage failures show a warning and retain changes in memory.

The demo opens initially for exploration and is explicitly labeled. Switch to **Fresh workspace** in a workspace menu or Settings to start personal preparation at zero. Relative demo dates are generated once at creation, persisted across refreshes, and regenerated only on explicit demo reset.

One completed task creates one stable dated event. A catalog-linked DSA task records a solve; general and unlinked DSA tasks count only as study activity. Solved counts and topic progress deduplicate problem IDs. Weekly goals count unique problems **first solved** that week; repeats do not inflate them. Undo retracts that action; re-completion records one event on its new local date. Deleting a completed checklist entry preserves its recorded history—undo first if completion was a mistake.

Dates follow the device's local calendar, with Monday as week start. Opening the app never creates activity. Streaks ending yesterday remain current until today ends. Calendar arithmetic handles DST, leap days, and year boundaries. The heatmap displays up to 33 complete weeks, reducing to 26/18/13 weeks when needed for readable cells. Future days are muted. Hover, focus, or tap a day for counts and a breakdown.

The first solve schedules a review in **1 day**. Completed due reviews advance to **3, 7, 14, 30 days**, then repeat 30 days. Next dates use the actual review day, even when overdue. Only one review per problem per local day is accepted. Dashboard review controls work while the full Revision page remains a placeholder. This is a documented scheduling rule, not a scientifically measured retention model.

## Self-hosting considerations

```sh
npm ci
npm run build
npm run start
```

Use conventional Node.js hosting. Choose a supervisor, HTTPS/reverse proxy, access controls, and port after learning the college server's OS and permissions. `next.config.ts` enables standalone output for future packaging or containers. `npm run start` uses the portable `scripts/start.mjs` helper to copy static/public assets and launch that standalone server. Set `PORT` and `GRINDBOARD_HOST` as needed. No Vercel services are used. Optional environment settings are in `.env.example`. Production deployment is intentionally not configured in this phase.

Progress is local to the current browser/device. It does not sync across devices or survive clearing browser data. Accounts, a database, and backend APIs are not part of Phase 01.

## Future work

Later phases can add the roadmap, full revision workflow, analytics, CS fundamentals, aptitude, communication, friends, complete workspace backup, direct practice-link verification, and a real persistence/authentication backend. Extend existing components and replace the repository adapter rather than rebuilding the dashboard. Read `AGENTS.md` before extending the app.
