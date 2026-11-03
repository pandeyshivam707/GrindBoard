# Core CS organization — Phase 05B Lite

## Scope and user workflow

This phase adds **Save concept**, **Needs practice**, and `/core-cs/saved` to the
existing 25 Core CS learning previews. Reader and subject-row controls expose
independent pressed states. Saved concepts supports URL-backed title/topic
search, subject selection, All flagged / Bookmarked / Needs practice, stable
title/ID ordering, and direct Study / single-item recall links.

These are organization preferences, **not** completed study, verified learning,
mastery, recall history or review scheduling. An item can have either flag, both
or neither. Temporary recall self-assessments never set these flags. Opening an
article/recall session writes nothing. Existing Tasks and general Markdown Notes
actions remain unchanged; no structured Core note associations are added.

## Schema and ownership

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : owns
  PROFILES ||--o{ CORE_ITEM_PREFERENCES : owns
  CORE_STUDY_ITEM_IDS ||--o{ CORE_ITEM_PREFERENCES : validates
  CORE_STUDY_ITEM_IDS {
    text id PK
  }
  CORE_ITEM_PREFERENCES {
    uuid user_id PK,FK
    text core_item_id PK,FK
    boolean bookmarked
    boolean needs_practice
    timestamptz updated_at
  }
```

- `core_study_item_ids` contains only permanent `core:<subject>:<editorial-key>`
  identities. The subject prefix is one of os/dbms/cn/oop/sql. Articles, titles,
  Markdown, source metadata and editorial decisions remain repository-owned.
- `core_item_preferences` has a composite `(user_id,core_item_id)` primary key,
  owner FK to `profiles`, registry FK, non-null independent booleans and finite
  server-managed millisecond `timestamptz`. Missing rows mean both false.
  Both-false rows are retained, not converted into progress/history.
- Account deletion cascades preferences through the existing ownership FK.
  Registry IDs cannot be deleted while referenced. This phase exposes no account
  deletion or editorial registry editor.
- The owner-first PK serves account collection reads. One additional
  `core_item_id` index covers the other FK. With 25 items there is no need for
  flag-specific indexes, materialized counters, a search service or event tables.

### RLS and grants

Both exposed tables enable RLS. All PUBLIC/anon/authenticated default grants are
revoked before narrow grants are assigned. Authenticated users may SELECT their
preferences, INSERT only owner/ID/flag columns, UPDATE only the two booleans, and
DELETE their rows. SELECT/DELETE/UPDATE USING and INSERT/UPDATE WITH CHECK use
`(select auth.uid()) = user_id`. Ownership, item identity and timestamps cannot
be reassigned through UPDATE; clients cannot provide INSERT timestamps.

The ID registry grants authenticated SELECT only. Its shared read policy may use
`true`; private preference policies never do. Anonymous users receive neither
private-table access nor mutation-RPC execution. No view, new security-definer
function or service-role browser credential is introduced. Generated TypeScript
shapes describe PostgreSQL columns, **not** grants: a typed request can still be
correctly rejected by PostgreSQL.

### Registry generation and retirement

The CLI-created migration seeds all 25 published IDs in deterministic order with
`ON CONFLICT (id) DO NOTHING`. `scripts/core-catalog.mjs` loads only trusted
checked-in authoring modules in a bounded VM, then checks published IDs against
the SQL seed and `src/data/core-cs/published-ids.json`. That generated thin client
manifest avoids importing all article answers into the workspace reducer.
Unit tests independently compare it with the real validated published catalog.

```bash
node scripts/core-catalog.mjs
# After an intentional publication change, regenerate the thin ID manifest:
node scripts/core-catalog.mjs --write
# Add newly published identities through a NEW reviewed additive seed migration.
```

Never derive IDs from titles, reseed per account, remove existing registry IDs,
or rewrite the committed migration to publish future material. Retire an article
deliberately by unpublishing it in the curriculum while retaining its registry
ID and preferences. A currently unavailable ID appears honestly in Saved with
its subject/ID and removal controls, **without** manufactured title, Study or
Recall links. Restoring publication under the same identity restores navigation.
Syntactically valid retained IDs survive domain loading even when no article is
available. New unknown IDs cannot be set by the reducer and the database FK
rejects unregistered IDs independently of the UI.

## Personal persistence and concurrency

`Workspace.coreItemPreferences` extends the existing complete account snapshot.
There is no second authenticated store, local personal cache or offline queue.
`mapWorkspace` validates all preference rows and timestamps; count-checked,
deterministically paginated reads share the existing before/after account
watermark. Failure to read the collection fails the **whole personal snapshot**
closed, not a fabricated empty preference list or partial progress report.

The typed `core-item-preference` action changes only the preference map. It does
not alter DSA preferences, events, tasks, custom questions, revisions or notes.
`workspace_save_core_preference(expected_version,core_item_id,bookmarked,
needs_practice)` is a small SECURITY INVOKER RPC with an empty search path. It:

1. Reuses `grindboard_private.lock_workspace` to lock the verified caller's
   profile under READ COMMITTED and reject a stale expected version with PT409.
2. Upserts only that owner's one ID/flag pair; FKs and RLS still apply.
3. Returns the server's new account version in the existing receipt format.

The existing `mark_workspace_changed` trigger is attached to INSERT/UPDATE/DELETE
on the new relation. Therefore direct permitted API writes also lock/touch the
profile watermark. The existing monotonic `touch_updated_at` trigger manages row
timestamps. No duplicate version engine is added. The SQL does not calculate any
study dates; Core timestamps are instants, not DSA local calendar date keys.

The existing cloud controller publishes the reducer result only after a valid
receipt. A local pending ref plus controller serialization blocks rapid clicks.
An error, conflict, offline state, expired session, denied permission or uncertain
outcome leaves the last confirmed flags visible and blocks further Core writes
until explicit workspace refresh/reconciliation. No automatic retry occurs.
Refresh is a read, never an implicit replay. A committed write with a lost
response may become visible **only after** reconciliation.

Each operation continues to use the existing freshly verified, immutable account
JWT. Account/sign-out changes abort old scopes and clear personal snapshots.
UI controls remount at account-scope/mode/item boundaries, ignoring late callbacks.
Demo never receives account flags. Another device retrieves confirmed preferences
through the existing refresh/focus/navigation checks, not a new realtime promise.

## Demo and backward compatibility

Progress payload **v3** reads valid v1/v2/v3 data and defaults only the new Core
preference map to `{}` (plus existing older upgrade defaults). The existing
`grindboard:public-demo:v1`, `grindboard:workspace:v1` and recovery discovery keys
remain unchanged. Merely loading valid old bytes does not rewrite them; the next
explicit successful state change writes v3. Existing recovery bytes are never
overwritten. Invalid flags/IDs fail parsing and use existing preservation logic.

Core preference writes in Demo are confirmed only after localStorage succeeds.
A quota/disabled/recovery-protection failure retains old visible flags and
original bytes and shows the normal storage warning. Other historical local edit
semantics are unchanged. IndexedDB notes keep their existing schema and original
source; no note import, copy, rewrite or database upgrade is involved. Existing
account-local legacy records remain unclaimed and untouched.

The additive upgrade proof creates one isolated synthetic existing account with
records in every private preexisting table, hashes all ten preexisting tables and
existing policies, applies only the new local migration, verifies identical hashes,
then cleans up only that exact synthetic account. It also reruns the seed twice
inside ROLLBACK. Unit/browser tests preserve Demo tasks/events/revisions/preferences
and recovery sentinel bytes across the v1/v2 → v3 upgrade. Existing IndexedDB
notes regression coverage remains intact; the Core upgrade never opens/migrates it.

## Migration and owner rollout prerequisite

New migration: `supabase/migrations/20261103124706_core_concept_preferences.sql`.
It depends on the already committed Phase 03B foundation and Phase 03C transaction
helpers. It does not change old migrations, Auth users/providers/configuration,
old tables, DSA catalog IDs or policies. DB types were generated from local
PostgreSQL using the pinned CLI, not handwritten.

**No hosted development/production connection or deployment is authorized in this
task.** Before deploying this app version, the owner must separately approve the
migration, verify the intended hosted project/URL and existing history, inspect a
non-destructive preview, apply the approved pending migration and verify grants,
RLS and advisors. Do not reset a hosted database or use another project as fallback.

Without the migration, the existing workspace shell reports a useful incomplete
setup error mentioning Phase 05B and offers Retry / refresh workspace or local
Demo. Personal pages remain hidden until the complete account snapshot can load.
It never substitutes empty flags or local personal persistence. Apply the
migration **before** releasing this application version to avoid blocking personal
workspace reads. Hosted cross-device results are not claimed by local tests.

## Local verification

Use the existing isolated Docker Supabase stack, local GoTrue/PostgREST and browser
Auth protocol double as documented in `docs/cloud-persistence.md`. No fixture suite
accepts a hosted target; cleanup affects only newly created synthetic accounts.

```bash
npm ci
node scripts/core-catalog.mjs
node scripts/validate-grindboard-catalog.mjs
npm run db:catalog
# On an existing pre-05B isolated local schema, runs migration up --local:
node tests/database/core-cs-migration.mjs --apply
# On an already upgraded local stack, check idempotent seed only:
node tests/database/core-cs-migration.mjs
npm run db:types:check
npm run db:test
npm run db:test:concurrency
npm run db:test:api
npm run db:advisors
npm run test:cloud
node tests/database/core-cs-examples.mjs
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e
```

Cloud tests obtain real local Auth JWTs, exercise ordinary RLS-protected APIs,
test CAS races and deliberately drop an actually committed RPC receipt. Browser
tests forward database operations to actual local PostgREST with authenticated
JWTs; deterministic Auth/session screens still use the existing protocol double.
Advisors describe the isolated local database only, not a hosted deployment.

Screenshots stay ignored in `.cache/core-cs-persistence/`. The responsive suite
covers 320/360/390/430/768/1024/1280/1440/1600px, 44px controls, keyboard use,
horizontal overflow and axe WCAG A/AA checks for Saved/reader/subject screens.
Hallmark is used for focused app-state/layout review, preserving existing shell,
forest/lime/off-white tokens, Inter and approved conventions rather than applying
its marketing/theme preferences.

## Limits and future work

No durable recall assessments, mastery percentages, Core revision scheduler,
structured note linking, SQL execution/grading, notifications, analytics, new
authentication providers or general-purpose workspace RPC. Independent technical
review of the unchanged 25 learning previews is still pending. Applying any
migration to hosted infrastructure and verifying real hosted account/device
behavior require separate owner approval.

## Official documentation consulted

Reviewed on 3 November 2026 against the installed CLI 2.122.0 and current official
Supabase documentation sources. In particular, grants and RLS must both be
configured, invoker functions still need explicit execution grants, and existing
project default privileges must not be assumed secure. The CLI release warns
about an upcoming default-target change; all mutation/test commands here select
`--local` explicitly rather than relying on a default.

- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Database functions and privileges](https://supabase.com/docs/guides/database/functions)
- [Database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
- [Generating TypeScript types](https://supabase.com/docs/guides/api/rest/generating-types)
- [Pinned CLI release/changelog](https://github.com/supabase/cli/releases/tag/v2.122.0)

Documentation was read from the official Supabase GitHub sources/release page;
no hosted project connection was used for this research.

## Implementation file map

| Area | Files / responsibility |
| --- | --- |
| Screens | `src/app/(workspace)/core-cs/saved/page.tsx`, `src/components/core-cs/saved-concepts.tsx`, `preference-controls.tsx`; available-only public metadata, filters, scope-keyed confirmed controls and recovery. |
| Existing Core entry points | `overview.tsx`, `subject-navigation.tsx`, `subject-browser.tsx`, `study-reader.tsx`; Saved navigation and shared preference controls only. `src/components/layout/topbar.tsx` adds the Saved breadcrumb. |
| Core contracts/selectors | `src/features/core-cs/model.ts`, `preferences.ts`, `saved.ts`; strict scalar schema, independent reducer, default flags, deterministic selection/counts and unavailable references. |
| Thin identity manifest | `src/data/core-cs/published-ids.json`, `scripts/core-catalog.mjs`; generated published IDs without bundling answers into workspace state. |
| Existing state boundary | `src/types/workspace.ts`, `src/data/workspaces.ts`, `src/lib/storage/schema.ts`, `src/features/workspace/{reducer,store,cloud-store}.ts`; v3 backward-compatible defaults, typed dispatch and confirmed-only failure handling. |
| Existing cloud boundary | `src/lib/cloud/{mapping,repository,errors}.ts`, generated `src/types/database.generated.ts`; complete account reads, one scalar mutation, safe setup error and generated contracts. |
| Database | The one additive migration and `supabase/tests/core_preferences_test.sql`; two tables, grants/RLS, account watermark reuse, invoker RPC and permission/constraint tests. |
| Upgrade/API verification | `tests/database/core-cs-migration.mjs`, extended `tests/database/{api,concurrency}.mjs`, `tests/cloud/core-preferences.test.ts`, `tests/support/local-database.d.mts`; isolated upgrade proof, actual JWT API/CAS tests and helper declarations. |
| Unit/regression coverage | `src/features/core-cs/preferences.test.ts`, extended `src/features/workspace/cloud-store.test.ts`, version expectation in `src/features/problems/custom-problems.test.ts`; old history assertions remain. |
| Browser fixtures/coverage | `tests/e2e/core-cs-preferences.spec.ts`, updated `tests/e2e/{core-cs.spec,fixtures}.ts`, `tests/support/auth-server.mjs`; new authorized route/controls, strict projections of real local DB data and browser journeys. |
| Styling/docs | `src/styles/core-cs.css`, `README.md`, `AGENTS.md`, `docs/core-cs.md`, this document. No global theme, app dependencies or deployment settings changed. |

## Executed verification — 3 November 2026

Environment: Node 24.19.0, Next 16.4.3, React 19.3.1, TypeScript 6.0.3,
Supabase CLI 2.122.0 and isolated PostgreSQL 17.11. These are current-phase
executions, not results copied from Phase 05A.

| Command / check | Result |
| --- | --- |
| `npm ci` | Passed; manifests/lockfile unchanged. Locked ESLint version emits its existing deprecation notice. |
| `npm run lint` | Passed, zero warnings. |
| `npm run typecheck` | Passed. |
| `npm test` | 255 passed, 23 files. |
| DSA validator and `npm run db:catalog` | Passed: 370 questions / 22 topics / 26 unchanged legacy IDs, metadata/seed parity. Existing 344 missing direct practice URLs are unchanged. |
| `node scripts/core-catalog.mjs` | Passed: 25 published IDs, thin manifest and additive SQL seeds agree. |
| `node tests/database/core-cs-migration.mjs --apply` | Passed on the existing local schema: all ten preexisting tables and old policies unchanged; only the new pending migration applied. |
| Same upgrade script without `--apply` | Passed: seed rerun twice in ROLLBACK retains 25 unique IDs. |
| `npm run db:types:check` | Passed against actual locally migrated PostgreSQL; types generated with `npm run db:types`. |
| `npm run db:test` | 334 pgTAP assertions passed in four files, including structure, positive/negative owner/anonymous/grant tests. |
| `npm run db:test:concurrency` | Five authenticated races passed, including Core RPC/RPC and direct-write/RPC CAS; six existing non-default-isolation rejection checks passed. |
| `npm run db:test:api` | 76 actual local GoTrue/PostgREST API checks passed, including independent Core preferences and denied cross-user/anonymous/registry/ownership operations. |
| `npm run db:lint` | No schema errors. |
| `npm run db:advisors` | No warnings/issues at the configured warning threshold, local only. |
| `npm run test:cloud` | 13 passed in three files against real local GoTrue/PostgREST; includes concurrency and lost receipt after actual commit. |
| `npm run test:e2e` | 112 passed in 15.0 minutes in development mode, including all 11 new preference journeys and 27 new screen/width axe scans. No tests skipped. |
| `npm run build` | Passed using explicit loopback-only Auth/app configuration, including `/core-cs/saved`. No hosted credentials/connection used for the build. |
| `PLAYWRIGHT_USE_PRODUCTION=1 npm run test:e2e` | 112 passed in 10.4 minutes against the optimized local build, zero skipped/disabled tests. Includes all 11 new preference journeys and 27 screen/width axe scans with zero violations. |
| `node tests/database/core-cs-examples.mjs` | Existing 28 SQL result cases, six negative constraints, five practice outputs/two input tables and index/EXPLAIN parsing passed on PostgreSQL 17.11. TEMP/ROLLBACK only. |
| Hallmark app-screen sweep | Zero FAIL / zero WARN / one previously answered heading-wrap preference. Render tier did not run: no `puppeteer-core` available. Actual Chromium/Playwright screenshots, overflow/target checks and axe scans provide separate browser evidence, not a Hallmark render pass. |

Initial new-test diagnostics were fixed, not suppressed: implicit select labels
needed role-based locators; sign-out tests needed to await the existing home
redirect; single-item recall uses the existing **Next question** action; the
missing-migration test correctly exercises the existing shell's fail-closed
recovery instead of assuming child pages mount. One direct API negative test
needed an exact row filter to reach column authorization rather than PostgREST's
safe-update guard. Assertions still verify actual original data and denied access.

In-thread Hallmark/visual review caught clipped mobile Saved filter labels;
the scoped narrow layout now stacks complete native selects. No theme, shell,
curriculum content or unrelated UI was redesigned. Native mobile browsers,
manual screen-reader/OS zoom testing and hosted behavior remain unverified.

Production captures replaced the development screenshots at all nine requested
widths. Representative files are `saved-1600.png`, `saved-390.png`,
`subject-1440.png` and `reader-390.png` under ignored
`.cache/core-cs-persistence/`; no browser chrome or development-tools overlay is
included. The source/type/schema/dependency/plan preservation checks and
`git diff --check` also passed. Existing Auth, Problems, Dashboard, Revision,
Markdown Notes and Focus Reader regression assertions remain active.

GitHub's repository API returned `Forbidden` from this managed environment;
remote Actions status is therefore unverified. This does not establish whether
Git transport push is permitted. PR creation/push outcomes are reported in the
handoff; no merge, deployment or GitHub comments/reviews are performed.
