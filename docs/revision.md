# Phase 04 — Revision

`/revision` replaces only the Revision placeholder, reusing the workspace shell, models, account controller, notes store and transactional `workspace_complete_review` RPC. No dependencies, database tables, migrations, persisted counters or session-history stores were added. This phase is for owner review: it does not deploy or modify hosted Supabase projects or the live server.

## Daily workflow

1. Solve a curated or personal DSA question in Problems, or complete a linked DSA task. The existing reducer schedules its first review for the following local calendar day. Attempting a question alone does not start a schedule.
2. Visit Revision. Start the complete actionable queue, or begin with a particular row. Title search, topic, difficulty and due-status filters use confirmed workspace data.
3. Recall the approach, correctness, complexity and edge cases before opening resources. These universal prompts are not generated solutions. Problem details, existing practice URLs and linked Markdown readers open in new tabs, keeping the session in place.
4. **Not yet** skips without changing events or dates. Each question is visited once unless explicitly returning with **Back to skipped problem**. Close/Escape never writes. Traversal is ephemeral; confirmed progress survives navigation and refresh.
5. **I reviewed this** explicitly confirms recalled/practised work. Success and the actual next date appear only after confirmation. The session advances and counts only its own successful writes, not another browser's reviews.

## Statistics and eligibility

All values are derived, never separately persisted:

| Statistic       | Definition                                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------------------- |
| Due today       | Resolvable, actively solved questions due exactly today, not reviewed today                                     |
| Overdue         | The same eligible set with due dates before today                                                               |
| Actionable      | Due today + overdue                                                                                             |
| Completed today | Revision events on this local date, including retained history for questions no longer solved                   |
| Upcoming        | Resolvable, actively solved questions scheduled strictly after today through today + 7 calendar days, inclusive |

Queue order is oldest due date, then title, then stable ID, with ten rows per page. History shows five rows per page and represents **review events, not unique solved questions**. Future activity does not count as today's completion. Unknown references are reported, not invented, repaired, deleted or backfilled. Archived personal questions remain resolvable and eligible under retained-solve rules, with an Archived label.

The existing schedule is **1 → 3 → 7 → 14 → 30 days**, repeating 30 days thereafter. Successful reviews advance from their actual date, even when overdue. The displayed current interval is a scheduling stage, not a claimed completed-review count; the actual event count appears separately. There are no confidence ratings or early reviews.

`revision.ts` remains the scheduling authority. Shared eligibility rejects invalid dates/stages, missing retained prior solves, same-day/future recorded reviews and future last-reviewed dates. The reducer also requires a real problem reference and preserves `revision:<problemId>:<date>` IDs. Review/event updates remain atomic in the existing RPC. Solve history is never rewritten by this feature.

## Notes and resources

`getProblem` resolves all 370 curated IDs and retained custom IDs. `indexStudyNotes` and the existing `ReadStudyNotes` chooser handle one or several documents. Focus Readers retain `/notes/<uuid>?from=<problemId>` navigation. Only actual links produce a notes indicator; loading/unavailable notes are not presented as an empty library. Retry reloads the existing notes store. Quick notes and add-notes remain in Problems. Revision never copies or edits Markdown source and adds no guessed practice URLs.

## Persistence, failures and concurrency

Personal reviews use the existing immutable verified credential, optimistic expected-version check and atomic RPC. No independent REST writes, offline queue, automatic mutation retries or local personal-data fallback are introduced.

Shared persistence state distinguishes ready/saving/saved, conflict, offline, expired authentication, permission denial, uncertain outcome and other failure. An uncertain response is not success: retain place and require a successful refresh before an explicit retry. Refresh can discover a review already saved elsewhere, removing it from eligibility without crediting this session. Solve retraction similarly removes current eligibility without deleting historical events. Rapid confirmation clicks are guarded immediately; reducer/RPC checks remain authoritative.

Sessions and operations bind account scope, workspace mode and local date. Account/sign-out/workspace changes unmount the session; late results cannot claim success or write into a different account. Existing store refresh handles cross-browser changes. The local clock updates on focus/visibility and every 30 seconds; confirmation also checks the actual date, preventing yesterday's submission during the tick gap. Start a new session after rollover.

Demo keeps existing isolated browser-local sample data, labeled separately from personal achievements. It never uploads sample activity. A rejected browser-storage review leaves the due record eligible without a saved message; an explicit retry is allowed after restoring storage. Other Demo storage semantics are unchanged.

## Architecture

- `src/app/(workspace)/revision/page.tsx`: explicit route and metadata; other placeholders remain untouched.
- `src/features/revision/selectors.ts`: pure queue, statistics, history and filtering.
- `src/features/revision/session.ts`: ephemeral traversal, skips and confirmed completions.
- `src/features/revision/use-review-session.ts`: session lifecycle, save locking, reconciliation and recovery state, separate from dialog presentation.
- `src/features/revision/complete-review.ts`: scope/date/eligibility checks and confirmed controller receipt.
- `src/components/revision/`: page, accessible Radix focus dialog, seven-day outlook and bounded history.
- `src/components/dashboard/revision-panel.tsx`: existing layout with shared eligibility/session flow.
- `src/styles/revision.css`: scoped responsive rules using the existing visual language.

## Isolated verification

Use Node 22+, Docker, the pinned CLI and Chromium. Start **local** Supabase Auth/PostgREST and apply existing migrations per `supabase-database.md`. Do not link/reset a hosted database. Suites fail closed on non-loopback targets.

```sh
npm run lint
npm run typecheck
npm test
TZ=Asia/Kolkata npm test
TZ=America/New_York npm test
node scripts/validate-grindboard-catalog.mjs
npm run db:catalog
npm run db:types:check
npm run test:cloud
npm run db:test
npm run db:test:api
npm run db:test:concurrency
npm run db:lint
npm run db:advisors
npm run test:e2e
npm run build
PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e
```

Managed environments can set `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium`. Browser tests use an Auth protocol double forwarding ordinary-JWT writes to real local PostgREST; `test:cloud`/`db:test:api` separately exercise actual local Auth. No service-role client proves isolation. Unit doubles are explicitly labeled, not evidence of cloud writes. Cleanup targets only test-created isolated accounts.

Ignored screenshot artifacts live in `.cache/screenshots/revision-<width>.png` and `revision-session-<width>.png`, covering 1600/1440/1280/768/390px. Axe runs against both page and dialog. The environment's internal container probe can report Auth unhealthy (wget HTTP 403); actual Auth health, signup and API checks must independently pass. Never bypass TLS verification.

## Owner review and deployment boundary

### Verification recorded in Codex Cloud

| Check | Result |
| --- | --- |
| Lint / strict TypeScript / production build | Passed |
| Unit tests | 168 passed; repeated under Asia/Kolkata and America/New_York |
| Real local Auth + typed cloud repositories | 9 passed, including review atomicity, conflicts, rollback and account isolation |
| Local pgTAP constraints / RLS / transaction regression | 272 assertions passed |
| Real local Auth/PostgREST API security checks | 57 passed, ordinary authenticated and anonymous clients |
| Authenticated database concurrency / isolation guards | 3 races and 6 isolation-rejection checks passed |
| Complete browser suite, local production bundle | 66 passed, including 11 Revision journeys |
| Axe / responsive overflow | Passed for page and session at 1600, 1440, 1280, 768 and 390px |
| Catalog / registry / generated types | 370 questions, 22 topics, 26 legacy IDs; schema types match |
| Local database lint / advisors | No schema errors or warning-level findings |

An earlier development-server run was interrupted by a source hot reload during the homepage axe check; the complete production-mode rerun passed without weakening that assertion. Initial contrast, dialog-test selector and sign-out-navigation issues were corrected and rechecked. No required suite was disabled. These results cover isolated local infrastructure, **not hosted Supabase or production-server verification**.

Review the feature branch/diff, particularly shared eligibility and persistence error handling. No new migration is needed. The owner can merge after review, then use the existing deployment workflow separately and verify account-owned reviews in an owner-approved environment. Hosted account flows, college-server behavior and production cross-device behavior were not tested by these isolated checks. No hosted configuration, merge or restart is part of this task.
