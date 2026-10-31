# Phase 04.1 — Mobile usability and problem status

Presentation-only work on `improvement/mobile-ux`, based on main `089344e`. No application dependencies, authentication, reducers, calculations, repositories, RPCs, catalog records, database migrations, CI or production configuration change.

## Before and after

The fresh 390px baseline reproduced 8–9px Dashboard metadata, a 1,000px-wide Problems table hiding actions offscreen, and the Revision confirmation button starting at y=840 in an 844px viewport. These were usability defects, not reasons to replace Grindboard's brand.

- Dashboard titles are 14px, metadata 12px, with wrapped long titles and separate, measured 44px task/review targets. The checkbox remains visually compact inside an actual clickable 44px label. The All tasks dialog uses the same mobile row rules. Topic progress has a small scrolling cue. Activity data and the heatmap interaction are unchanged; calendar labels are slightly larger.
- Problems retains one semantic table and one copy of every control. At widths up to 1,100px, CSS grids restack its existing rows into compact cards. Explicit table/rowgroup/row/cell roles preserve semantics across the display change; visually hidden column headers remain available to assistive technology. There are no duplicate IDs, hidden desktop controls or separately calculated mobile results.
- Mobile cards expose the existing title/details hit area, original summary, topic, difficulty, named status selector and action row. Bookmark, quick notes, valid external practice links and the rightmost linked-Markdown chooser retain the original handlers. Custom edit/archive/restore still live in the existing details dialog.
- Narrow-screen filters use a labeled disclosure; search stays visible. Quick filters form a horizontally scrollable strip, rather than several tall wrapped rows. This strip can scroll independently; the question data and actions do **not** require horizontal scrolling. The small-screen banner retains all four overall counts and makes the curated/personal progress breakdown expandable. Attribution remains intact.
- Solved rows/cards are pale mint, attempted rows/cards pale cream/amber, and not-started rows neutral. Existing status-select colors are reused. A check-circle, clock or neutral circle supplements the **textual selected status**. The same icon/control treatment appears in details. All appearances follow `problemStatusLookup` / `problemStatus`, never optimistic component state. Hover, focus-within and disabled states remain distinct.
- The existing Radix Revision dialog has header, scrollable body and footer siblings. Up to 768px, flex layout reserves space for Skip/Confirm and Back/Close, includes the bottom safe area, and keeps recovery/recall text scrollable rather than overlaying it. Traversal and new save messages reset body scrolling so the next prompt/error is not hidden above the viewport. Close/Escape/focus restoration and all existing review guards remain intact.

Desktop keeps its 250px sidebar, 78px topbar, four statistics cards, two-column dashboard and original six Problems columns/action order. Above 768px the Revision dialog retains its previous scrolling layout. The optional reordering of Revision overview history/upcoming sections was not taken: that would require a separate composition change and is unnecessary for the confirmation fix.

## Hallmark guidance

Used the installed responsive, interaction and finishing guidance for touch targets, readable mobile text, named controls, contrast, reflow and non-overlapping dialog actions. Did **not** apply its house-style typography replacements, marketing-layout rules, card bans, OKLCH rewrite or new theme scaffold. Inter, italic Georgia, uppercase introductory labels, forest green, lime and off-white remain approved design. `docs/hallmark-audit.md` remains the original historical audit, not a claim of post-change verification.

## File map

| File | Responsibility |
| --- | --- |
| `src/components/dashboard/dashboard.tsx` | A page-scoping wrapper for mobile rules; no metric changes. |
| `src/components/dashboard/tasks-panel.tsx` | Native checkbox label with a larger mobile hit area, also in All tasks. |
| `src/components/dashboard/topic-panel.tsx` | Mobile-only hint for the existing topic scroll region. |
| `src/components/problems/problems-tracker.tsx` | Filter disclosure, explicit responsive-table semantics, confirmed row classes and icons. Same result pipeline and handlers. |
| `src/components/problems/progress-banner.tsx` | Mobile breakdown disclosure; existing values remain unchanged. |
| `src/components/problems/problem-status-icon.tsx` | Decorative icon for each supplied authoritative status. No progress logic. |
| `src/components/problems/problem-details.tsx` | Same status icon/select styling inside the existing details flow. |
| `src/components/revision/revision-session.tsx` | Body/footer separation and scroll reset for traversal/messages. Same session hook and actions. |
| `src/styles/globals.css` | Scoped Dashboard/All tasks mobile sizing, targets and long-text reflow. |
| `src/styles/problems.css` | Single-table card reflow, compact mobile chrome, shared status surfaces and control states. |
| `src/styles/revision.css` | Scoped mobile flex dialog, safe-area footer and independent scroll body. |
| `src/components/problems/problem-status-icon.test.ts` | Three status-icon presentation cases. |
| `tests/e2e/mobile-ux.spec.ts` | Six focused, real-workflow responsive/accessibility/persistence tests. |
| `tests/e2e/custom-problems.spec.ts` | Replaces the obsolete horizontal-swipe-hint assertion with stronger onscreen/no-horizontal-scroll checks; retains the Focus Reader journey. |
| `AGENTS.md`, `README.md`, `docs/mobile-ux.md` | Lasting responsive contract, feature overview and implementation/verification notes. |

## Preservation contract

Only ephemeral filter/progress-disclosure booleans were added. No new progress, review or note state exists. Mobile and desktop operate on the same existing filtered, sorted and paginated rows. Fresh remains server-confirmed and account-owned; Demo remains local. Failed, pending or uncertain status mutations must leave the previous status tint intact. Review saves still go through `useReviewSession` and `workspace_complete_review`, with the same version, account, local-date, duplicate-write and uncertainty protections. No hosted Supabase or production-server access is needed or authorized.

## Verification and artifacts

Run the normal project checks:

```bash
npm ci
npm run lint
npm run typecheck
npm test
node scripts/validate-grindboard-catalog.mjs
npm run db:catalog
npm run build
```

With the isolated **local** Supabase/Auth/PostgREST stack already started (see `docs/cloud-persistence.md`):

```bash
npm run test:cloud
npm run test:e2e
PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e
```

The browser fixture uses an Auth protocol double and **real local PostgreSQL/PostgREST writes with ordinary authenticated JWTs**. `test:cloud` separately verifies real local GoTrue authentication and repositories. Never aim fixture suites at hosted development or production projects. In Codex Cloud, pass `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium` when using the installed system browser, and a writable `SUPABASE_HOME` / npm cache where required. Never disable TLS validation or application security to make tests run.

For the production-mode browser run, build with the same isolated public configuration used by Playwright (not a hosted `.env`):

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54329 \
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_grindboard_isolated_tests_only \
NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true \
NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100 \
NEXT_TELEMETRY_DISABLED=1 npm run build
PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e
```

New `tests/e2e/mobile-ux.spec.ts` covers nine widths (320, 360, 390, 430, 768, 1024, 1280, 1440, 1600), live status changes and refresh, all three status appearances, actual rendered contrast, action bounds, no page overflow, mobile filters/sort/pagination/bookmarks/quick notes/multiple Markdown documents/custom archive/restore, Dashboard tasks and menus, long text at 125% title/metadata sizing, persistent Revision actions on short viewports, scroll-body last-line visibility, keyboard focus containment/return, nonmutating skips, confirmed review persistence and failed-write reconciliation. Existing account-switch/conflict/offline/duplicate-completion suites remain unchanged. A three-case unit test covers decorative status-icon mapping.

Screenshots are intentionally ignored, not committed:

- `.cache/mobile-ux/before/`: fresh 390px and 1600px Dashboard, Problems, Revision and session baselines.
- `.cache/mobile-ux/comparison/`: clean local production-build captures at the same 390px and 1600px widths with unchanged default Demo progress. Captured as a public Demo visitor (the baseline was a signed-in Demo visitor); account avatars differ, not the progress data.
- `.cache/mobile-ux/after/`: Dashboard, three-status Problems and Revision captures at all nine widths; short-viewport sessions at 320–768px; long-task/text-scaling capture. Problems status examples use an isolated Fresh account; Dashboard/Revision use labeled Demo data, so their counts intentionally differ.
- `.cache/screenshots/`: existing regression-suite captures, including Revision desktop and mobile.
- `test-results/`: failure traces, when a run fails.

The final task report records actual command results. Passing axe or computed text contrast does not certify all WCAG criteria, screen-reader/browser combinations, real-device keyboards or OS text-size settings. The 125% check is a targeted text-size override, not a claim of native browser/OS zoom testing. Dense heatmap cells remain the existing calendar, not new 44px controls. Existing catalog limitations (344 questions without verified direct practice links) are unchanged.

## Review and release boundary

Review the diff and ignored before/after artifacts, then verify the PR's existing GitHub Actions quality/build result. If API access prevents PR creation or CI inspection, use the supplied comparison link and verify CI manually. Do not recommend merging before it is green. Owner review, merge and any later deployment are separate actions; this task must not execute them.

## Verified results — 31 October 2026

| Check | Final result |
| --- | --- |
| `npm ci` | Passed with `npm_config_cache=/workspace/.npm` after the default home cache was not writable/usable. No dependency or lockfile changes. |
| `npm run lint` | Passed, zero warnings. |
| `npm run typecheck` | Passed. |
| `npm test` | 171 passed across 15 files. |
| `node scripts/validate-grindboard-catalog.mjs` | Passed: 370 questions, 22 topics, all 26 legacy IDs, exact metadata parity. |
| `npm run db:catalog` | Passed: canonical registry and existing pgTAP fixture match. This is a catalog-file check, not a database test run. |
| `npm run test:cloud` | 9 passed across 2 files, actual isolated local GoTrue/PostgREST. |
| `npm run test:e2e` | 72 passed in development mode; zero skipped, unexpected or flaky tests. |
| `npm run build` | Passed with loopback-only test configuration. |
| `PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e` | 72 passed against that local production build; zero skipped, unexpected or flaky tests. |

Browser runs used the documented writable Supabase home and system Chromium overrides. All nine widths were captured and inspected. Targeted mobile Dashboard task/review controls, checkbox labels, Problems table status/actions and session controls have measured 44px-or-larger targets. The existing smaller visual checkbox remains inside its clickable label, verified by clicking outside the checkbox itself. Status-control text contrast measured 6.46:1 (solved), 5.73:1 (attempted), 5.21:1 (neutral); topic text on the row surfaces measured at least 5.10:1. These are rendered text measurements, not a full accessibility certification. Axe, keyboard containment/return, no-overlap and no-page-overflow checks passed in the browser suites.

Initial development iterations found a timing error in the new archive test and an obsolete existing assertion requiring the old swipe hint. The new test now waits for confirmed dialog closure; the existing test now requires no horizontal scrolling and onscreen note actions, retaining all reader-navigation assertions. The final complete suites above pass without disabling tests. The original unrelated landing-image loading recommendation remains a non-failing development warning.

No hosted tests, pgTAP database suite, security advisors or concurrency suite were rerun for this presentation-only change; no schema/RLS/RPC files changed. No production service was accessed or deployed. GitHub API preflight returned `Forbidden`; remote PR creation and Actions verification must be reported separately from the completed local checks. Real-device Safari/Firefox, OS text scaling and manual screen-reader verification remain outside the available Chromium checks.
