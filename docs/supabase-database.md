# Phase 03B — account-owned PostgreSQL foundation

This is a database foundation, **not cloud persistence in the UI**. Dashboard,
Problems, Settings, Notes, Focus Reader, reducers, scheduling and browser storage
are unchanged. There is no data upload, Demo seed, ORM, attachment bucket, profile
UI replacement or derived-statistics table. Phase 03C will connect repositories.

## Target and verification status

### Subsequent owner verification and Phase 03C

The owner subsequently supplied external evidence that all three Phase 03B
migrations are deployed to `grindboard-dev` / `shkbidttombdzfbplqed`: 10 tables,
370 IDs, all RLS enabled, zero security findings, no performance warnings/errors
and 19 informational unused-index notices. This evidence is accepted as the
Phase 03C prerequisite; Codex did not personally execute hosted management checks.
The original inspection limitations recorded below remain historical, not a claim
that the owner has not deployed Phase 03B.

Phase 03C adds one new migration, seven scoped invoker RPCs and account change
watermark triggers. No tables or old migrations are rewritten. See
[cloud-persistence.md](cloud-persistence.md) for the current persistence contract
and owner deployment instructions. **The new migration is tested locally only;
hosted Phase 03C deployment/end-to-end verification remain pending.**

The ONLY permitted hosted target is **grindboard-dev**, reference
**`shkbidttombdzfbplqed`**, URL `https://shkbidttombdzfbplqed.supabase.co`.
Never use `grindboard-production`, create a project, reset a hosted database,
change Auth provider configuration, alter `auth.users`, or delete existing users.

On 2026-10-30, the configured public URL matched that reference. No management
token, database password/connection or Supabase connector was configured. A
read-only REST metadata probe returned 401. **The hosted project's display name,
complete public-table inventory, migration history, deployed schema and advisors
could not be inspected. Nothing was deployed and no hosted SQL was executed.**
Do not interpret a public-key REST response as proof that private tables are absent.

Verified locally with Supabase CLI **2.122.0**, Supabase PostgreSQL **17.11.0.006**,
Auth **2.197.0**, and PostgREST **16.5**. All three migrations applied to an isolated
local Supabase database. Confirm the hosted PostgreSQL version before deployment;
the schema uses PostgreSQL 12+ stored generated columns and was tested on 17.

## Architecture and relationships

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : "existing Auth identity"
  PROFILES ||--o| USER_SETTINGS : owns
  PROFILES ||--o{ CUSTOM_PROBLEMS : owns
  PROFILES ||--o{ PROBLEM_PREFERENCES : owns
  PROFILES ||--o{ STUDY_TASKS : owns
  PROFILES ||--o{ STUDY_EVENTS : owns
  PROFILES ||--o{ REVISION_RECORDS : owns
  PROFILES ||--o{ MARKDOWN_NOTES : owns
  MARKDOWN_NOTES ||--o{ NOTE_PROBLEM_LINKS : "owner + note ID"
  CURATED_PROBLEM_IDS ||--o{ PROBLEM_PREFERENCES : "curated reference"
  CUSTOM_PROBLEMS ||--o{ PROBLEM_PREFERENCES : "owner + custom ID"
  CURATED_PROBLEM_IDS ||--o{ STUDY_TASKS : "curated reference"
  CUSTOM_PROBLEMS ||--o{ STUDY_TASKS : "owner + custom ID"
  CURATED_PROBLEM_IDS ||--o{ STUDY_EVENTS : "curated reference"
  CUSTOM_PROBLEMS ||--o{ STUDY_EVENTS : "owner + custom ID"
  CURATED_PROBLEM_IDS ||--o{ REVISION_RECORDS : "curated reference"
  CUSTOM_PROBLEMS ||--o{ REVISION_RECORDS : "owner + custom ID"
  CURATED_PROBLEM_IDS ||--o{ NOTE_PROBLEM_LINKS : "curated reference"
  CUSTOM_PROBLEMS ||--o{ NOTE_PROBLEM_LINKS : "owner + custom ID"
```

All nine private tables use the verified Auth UUID as their ownership boundary.
There is one cloud personal preparation space per account, no cloud Fresh/Demo
column or duplicate workspace entity. Public Demo stays local. The shared registry
has exactly 370 IDs, without question metadata or per-user copies.

| Table                 | Primary key                    | Contents / ordinary client operations                                                                                   |
| --------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `profiles`            | `id`                           | Auth FK, display name (80 UTF-16 units), timestamps; select/insert/update display name                                  |
| `user_settings`       | `user_id`                      | Weekly goal 1–100 (default 15), workspace display name (40 units), timestamps; select/insert/update preferences         |
| `curated_problem_ids` | `id`                           | 370 exact catalog IDs; authenticated select only                                                                        |
| `custom_problems`     | `(user_id,id)`                 | `custom:<uuid>`, title/topic/difficulty/summary/URL, archived, timestamps; select/insert/update metadata, **no delete** |
| `problem_preferences` | `(user_id,problem_id)`         | Attempted, bookmarked, quick notes, update timestamp; own CRUD                                                          |
| `study_tasks`         | `(user_id,id)`                 | Stable text ID, title/category, nullable question, URL, nullable completion date; own CRUD                              |
| `study_events`        | `(user_id,id)`                 | Stable text ID, kind/date, nullable question, label; own CRUD                                                           |
| `revision_records`    | `(user_id,problem_id)`         | Last/next review dates and step 0–4; own CRUD                                                                           |
| `markdown_notes`      | `(user_id,id)`                 | UUID, title, original source, nullable filename, timestamps; own CRUD                                                   |
| `note_problem_links`  | `(user_id,note_id,problem_id)` | Owner-aware many-to-many links; select/insert/delete, no identity reassignment                                          |

The only new schema outside `public` is `grindboard_private`, containing small
security-invoker constraint/trigger helpers with an empty `search_path`. It is not
an exposed API schema. No views, privileged RPCs or security-definer helpers exist.

### Profile creation

No Auth signup trigger: a broken application/profile constraint must not block
signup. Existing Phase 03A users can insert/upsert their own profile after login;
`id` defaults to `auth.uid()` and RLS requires ownership. Phase 03C must ensure
that idempotent initialization before settings/data writes, without overwriting a
saved display name with empty metadata. Children reference profiles. No existing
Auth users are backfilled or changed in this phase. Local workspace display name
is separate from account display name. Sidebar collapse remains device-local.

## Problem references: generated columns and foreign keys

Every referencing row stores its existing `problem_id` unchanged. PostgreSQL
generates `curated_problem_id` for non-`custom:` IDs, or `custom_problem_id` for
`custom:` IDs. Clients cannot supply/forge these generated columns.

- Curated FK → `curated_problem_ids(id)` rejects unknown curated strings.
- Composite custom FK → `custom_problems(user_id,id)` rejects unknown and foreign
  custom questions, even through a direct API call.
- The source ID is not nullable except on tasks/events. A null source produces
  two null generated keys; their required domain checks still apply.
- A link additionally references `markdown_notes(user_id,id)`, never note UUID
  alone. Knowing another account's UUID is not authorization.
- Archive changes no keys and retains preferences, solves, tasks, schedules and
  notes. Authenticated users cannot rename IDs, transfer ownership, truncate a
  table or permanently delete a personal question.

This costs two small generated columns per referencing table, but avoids
polymorphic lookup triggers, security-definer lookups, a unified duplicated
problem catalog, and race-prone existence checks. Notes may link many questions;
questions may have many notes. Unlink deletes only the association. Note deletion
cascades only its own links, never questions/progress.

## Constraints, limits and timestamps

- Custom titles/topics/descriptions/URLs: 120/60/1,200/2,048 UTF-16 units, matching
  JavaScript/Zod rather than accidentally counting emoji as one unit. Difficulty
  is Easy/Medium/Hard. Empty optional description/URL stays `''`, not null.
- URL checks accept conventional absolute HTTP(S), no embedded credentials,
  backslashes, controls, invalid IP literals or invalid ports. They do not verify
  a link's destination/problem. WHATWG shorthand and percent-encoded hostnames
  are intentionally not accepted; Phase 03C should normalize valid input with
  `new URL(value).href` before persistence. Never invent practice URLs.
- Up to **1,000 retained custom problems per account**, archived included,
  enforced in SQL as well as the existing application. A security-invoker trigger
  locks that owner's profile before counting; concurrency tests cover the last slot.
- Quick notes: 10,000 UTF-16 units. Markdown title: 160; filename: 1–255 or null.
  Source: nonempty, permitted text controls only, **524,288 UTF-8 bytes** maximum.
  PostgreSQL UTF-8 text rejects NUL. CRLF, BOM, Unicode, formulas and code are not
  normalized. HTML rendering/image safety remains the existing renderer's job.
- Current task-array limit 1,000 and event-array limit 100,000 remain application
  validation limits, not database count triggers. The valid-reference and custom
  quota constraints imply at most 1,370 unique question links per note/revisions
  per account. No arbitrary global document quota is added.
- `created_at` / `updated_at` are millisecond-precision `timestamptz`, mapping to
  ISO instants. Inserts can preserve supplied original timestamps, subject to
  finite/time-order checks. Created timestamps/IDs/owners cannot be updated by
  clients. Update triggers advance `updated_at` by at least one millisecond;
  clients cannot write it directly. Phase 03C must use the prior timestamp as an
  optimistic-concurrency filter and consume the returned server timestamp.

### Calendar dates are not timestamps

Task `completed_on`, event `date`, and review `last_reviewed_on` / `next_review_on`
are SQL **DATE**, mapping directly to existing local `YYYY-MM-DD` strings. Do not
pass through `new Date(date).toISOString()` or attach a UTC offset. Finite date
bounds match the current calendar parser (years 0100–9999). Nullable dates stay
null. A task linked to any problem must be DSA; categories are the existing five.
Solve/revision events require a problem. Task/event IDs remain bounded text,
including `task:<taskId>`, `problem:<problemId>`, and
`revision:<problemId>:<local-date>`; they are never regenerated as UUIDs.

## Progress and revision contract

No solved boolean, counters, streaks, percentages or aggregate activity rows.
Retained `kind='solve'` events remain the source of truth. Distinct IDs allow
several legitimate action contributions to the same problem; existing
`firstSolveDates` deduplicates by problem and chooses its earliest date. Weekly
goals, streaks, heatmaps and topic totals keep using `lib/calculations` unchanged.
An event's `(user_id,id)` is unique. Deleting a task does not delete its event.

Revision steps are 0–4, last review is nullable, and next review must follow it.
SQL never calculates the 1/3/7/14/30-day intervals. Deferred constraint triggers
require a retained solve for every revision and prevent retracting the last solve
without also removing its revision. Activity mutations lock the owner's profile
so concurrent transactions cannot create a dangling revision. Only affected
problem IDs are checked. Both concurrent orderings are tested.

Phase 03C must save related reducer results atomically (tasks/events/revisions,
custom initial progress, document/link edits). Delete a revision before its last
solve when issuing separate statements, or use one transaction with deferred
checks. Direct unrelated REST calls are **not a transaction**. Scheduling, review
eligibility, stable review-event IDs and at-most-once-per-day behavior remain the
existing application rules; no alternative scheduler is introduced. Future RPCs
must be separately reviewed instead of enabling permissive policies to work
around transaction boundaries.

Custom-question and activity writes explicitly require **READ COMMITTED**, the
Supabase/PostgREST default. Statement triggers reject REPEATABLE READ and SERIALIZABLE
with SQLSTATE `25001` before writes: a parent lock alone cannot make a stale
snapshot see newly committed count/existence rows. Six rejection checks cover all
three guarded tables at both unsupported levels. Future RPCs must keep this
protocol; do not change transaction isolation without redesigning these checks.
For link-only edits, Phase 03C must CAS-update the parent note (a same-title update
is sufficient to fire its timestamp trigger) and modify links in one transaction.
Direct link DML alone does not advance the parent note's timestamp.

## RLS and grants

All tables have RLS. Private SELECT/DELETE policies use
`(select auth.uid()) = user_id` (profiles use `id`). INSERT has the corresponding
`WITH CHECK`; UPDATE has both `USING` and `WITH CHECK`. Grants remove all
PUBLIC/anon/authenticated defaults **only on these tables**, then allow necessary
operations and mutable columns. Owner/ID columns are not updateable. No private
policy uses `true`. Curated IDs have an authenticated read-only `true` policy;
ordinary clients cannot insert, edit, delete or truncate them. Anonymous visitors
get no database access; browser Demo already has the catalog.

Privileged PostgreSQL owners / service roles can bypass RLS by design. They are
never frontend credentials and are never the clients used to prove isolation.
Generated TypeScript describes shape, **not permissions**: it may show an Insert
type for a read-only table and updates for immutable columns. The grants win.

## Index rationale

Composite primary keys begin with owner ID. Additional indexes support custom
archive filtering, bookmarks (partial), event date ranges and problem history,
task completion/problem lookup, upcoming revisions, recently updated notes and
reverse problem-to-note lookup. Generated-column FK indexes support referential
checks and avoid unindexed-FK advisor findings. There are no per-field speculative
indexes, full-text engine or precomputed dashboard tables. Unused-index INFO
findings on a new empty schema are expected; revisit with real measurements.

## Migrations, generation and local verification

CLI-generated migration filenames (not invented migration history):

1. `20261030053246_cloud_foundation.sql`: tables, constraints, helpers, indexes,
   grants and RLS.
2. `20261030053609_curated_problem_ids.sql`: deterministic ID-only seed.
3. `20261030060137_guard_write_isolation.sql`: fail-closed write isolation protocol.

`scripts/database-catalog.mjs` generates the second migration and its independent
database assertion from the existing canonical JSON. `npm run db:catalog` checks
exact file parity, 370 IDs, 22 source topics and all 26 legacy IDs. Do not regenerate
an already deployed migration to change history: any future catalog change needs
a separately reviewed new CLI migration. The existing catalog validator remains
required and metadata is not copied into PostgreSQL.

```sh
npm ci
npm run db:start                  # isolated local PostgreSQL only
npm run db:migrate                # explicit --local, never a default remote target
npm run db:catalog
npm run db:test                   # pgTAP, explicit --local
npm run db:test:concurrency        # requires Docker local test container
npm run db:types
npm run db:types:check
npm run db:lint
npm run db:advisors
```

Docker is required for the CLI test stack; no CLI login is required locally.
If a managed environment has a read-only home directory, set **`SUPABASE_HOME`**
to a writable ignored cache directory. Do not move/redefine the system home.
Preserve the cloud proxy/CA settings. Here the regular image exceeded the Docker
unpacking space limit; the official **`SUPABASE_USE_SLIM_IMAGES=true`** runtime
worked. Both use the same Supabase PostgreSQL release. Do not use Docker prune,
change storage drivers or reset a hosted project to address this.

For API checks, start the local Auth/PostgREST/gateway as well:

```sh
npx supabase start --exclude realtime,storage-api,imgproxy,studio,edge-runtime,logflare,vector,supavisor,mailpit,postgres-meta
npm run db:test:api
```

If only `db:start` is already running, stop this project's **local** stack with
`npx supabase stop` (backup is retained), then start the full subset. Never use
`--all` or `--no-backup` on an unknown developer environment.

In this cloud runtime, the Auth container's internal wget readiness probe returned
403 while its gateway health endpoint returned 200. The local subset was started
with `--ignore-health-check` **only after diagnosing that probe discrepancy**;
the API suite independently requires actual Auth HTTP 200 and successful real
signups/sessions before any database checks. This is not a reason to disable
health checks or tests on a deployment. No hosted Auth configuration was changed.

### Results and test boundaries (2026-10-30)

- **212 pgTAP assertions pass**, against actual local Supabase PostgreSQL:
  table/type/RLS/grant structure, owner isolation, forged ownership, cross-user
  custom/document links, unknown IDs, uniqueness, text/UTF-16/UTF-8 limits,
  archival, timestamps, solve-backed revisions and 1,000-question quota.
- **57 local HTTP assertions pass**, using actual Supabase Auth sessions and
  PostgREST: A/B/anon reads/writes, known UUID attacks, cross-user associations,
  immutable catalog, exact Markdown, archive/unlink preservation. No service-role
  client is used to prove security. Only newly created synthetic local Auth users
  are removed during fixture cleanup; existing/hosted accounts are never touched.
- **Three concurrent transaction scenarios pass** under ordinary authenticated
  SQL roles: two inserts competing for the final custom slot, and both orderings
  of revision creation vs. last-solve retraction. PostgreSQL rejects the losing
  conflicting transaction, not merely a UI guard.
  Six additional checks reject unsupported transaction isolation before mutation.
- Local schema lint on `public,grindboard_private`: **no errors**. Local Supabase
  security/performance advisors at warning/error level: **no findings**. A broad
  lint of third-party `extensions` can report pgTAP's intentionally dynamic temp
  tables/functions; the project lint targets only application-owned schemas.
- Application lint, TypeScript, **129 unit tests**, **all 50 browser tests**, production
  build and existing catalog validation pass. Existing application code/tests are unchanged.
- Hosted constraint/RLS/API tests and hosted advisors: **not run**. No remote
  schema inventory or deployment is claimed from local results.

`supabase/tests/` uses transaction/rollback fixtures with realistic `authenticated`
roles and JWT claims. API tests obtain ordinary sessions from the local Auth
service; concurrency fixtures switch to `authenticated` for the operations under
test. Administrative SQL is used only to create/clean local fixtures, never as the
actor in isolation assertions. Do not run these fixture suites against a linked
hosted database (`test db --linked` is intentionally not a project command).

## Development deployment — manual until secure access is configured

Do this on a trusted computer with the CLI's normal secure login flow, or configure
an appropriately scoped **secret** `SUPABASE_ACCESS_TOKEN` / database connection
in cloud environment settings. Never paste tokens/passwords in chat, put them in
`NEXT_PUBLIC_` variables, add them to `.env.example`, or pass a password on the
command line. A publishable key is insufficient for SQL/migrations/advisors.

Cloud management access also needs `api.supabase.com` allowed and, if the CLI uses
a direct/pooler PostgreSQL connection, approved TCP access to that **verified dev
project's** connection host/port with CA-verified TLS. The current environment has
neither management credentials nor approved PostgreSQL TCP destinations. Do not
disable TLS/proxy enforcement or try another project as a fallback.

For a direct/pooler connection set `PGSSLMODE=verify-full` and `PGSSLROOTCERT` to
the project's trusted CA bundle from Supabase. CLI 2.122.0 propagates these TLS
settings; never replace them with disabled certificate verification.

```sh
npx supabase login
npx supabase projects list
# STOP unless the list confirms BOTH grindboard-dev AND shkbidttombdzfbplqed.
npx supabase link --project-ref shkbidttombdzfbplqed
npx supabase db query --linked --project-ref shkbidttombdzfbplqed --file supabase/preflight.sql
npx supabase migration list --linked --project-ref shkbidttombdzfbplqed
```

Inspect the preflight result: BEFORE the first Phase 03B deployment there must be
no application tables in public. Extension-owned tables are reported separately.
If there are unexpected tables or migration entries, **stop and reconcile the
schema/history**; never drop/reset it, repair history blindly, or use `--include-all`
to hide a mismatch. Do not modify the managed Auth schema or existing users.

After identity/schema/history checks and the local suites pass:

```sh
npx supabase db push --linked --project-ref shkbidttombdzfbplqed --skip-vault --dry-run
# Review: ONLY the three Phase 03B migrations (including the curated-ID seed).
# No extra role files, optional Demo seeds, Auth or vault configuration changes.
npx supabase db push --linked --project-ref shkbidttombdzfbplqed --skip-vault
npx supabase db query --linked --project-ref shkbidttombdzfbplqed --file supabase/verify.sql
npx supabase db advisors --linked --project-ref shkbidttombdzfbplqed --type all --level warn --fail-on warn
```

`--skip-vault` avoids unrelated configuration writes in the current CLI. Do not
run `config push`, `db reset`, a production command, or automatically merge the
GitHub PR. Verify 10 application tables, 370 exact IDs, the composite FKs, RLS and
column grants; preserve the actual command output for review without credentials.
Resolve application-relevant advisor warnings; report unrelated Auth/platform
settings rather than silently changing them. Re-run local tests on any schema fix.

## TypeScript mapping and Phase 03C handoff

`src/types/database.generated.ts` is generated by **the official CLI from the
actual migrated local schema**, then mechanically formatted by TypeScript's
printer (`scripts/database-types.mjs`). No handwritten schema types or casts
stand in for successful introspection. `db:types:check` detects drift. These types
are not imported into UI/repositories in this phase and do not imply API grants.

| Existing model                           | Database mapping                                                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `Workspace.mode`                         | Cloud repository accepts only Fresh; Demo remains local                                                              |
| `Workspace.displayName`, `weeklyGoal`    | `user_settings.workspace_display_name`, `weekly_goal`                                                                |
| `CustomProblem`                          | `custom_problems` snake-case fields; add `origin:'custom'`, `sourceTopicUrl:''` on decode; preserve text ID          |
| `ProblemPreference` map                  | Rows keyed by `problem_id`; map attempted/bookmarked/notes; ignore extra update timestamp in the legacy domain model |
| `StudyTask`                              | Text `id`, category, nullable `problem_id`, `url`, nullable `completed_on`                                           |
| `StudyEvent`                             | Text `id`, kind, local `date`, nullable `problem_id`, label; never add a solved boolean                              |
| `RevisionRecord`                         | `problem_id`, nullable `last_reviewed_on`, `next_review_on`, integer step; use existing scheduling functions         |
| `MarkdownNote`                           | `markdown_notes` plus all `note_problem_links` for that owner/note; add `workspace:'fresh'` on decode                |
| `createdAt`, `updatedAt`                 | ISO instants via `new Date(value).toISOString()`, not calendar-date conversion                                       |
| Absent optional URL                      | Empty string (not null), as in the current models                                                                    |
| Absent filename/date/problem association | Null, as in the current models                                                                                       |

Phase 03C must retain existing runtime validation, use the verified Auth identity,
initialize profiles idempotently, fetch all rows using pagination (API max rows
is 1,000), group note links without duplicating documents, and apply existing
calculations after mapping. Batch related writes atomically with optimistic
concurrency and retries, not a second set of SQL progress calculations. Existing
local namespaces, original Markdown, accounts and legacy unclaimed data remain
untouched until an explicit tested transition. Whole-workspace reset and permanent
question deletion are not interchangeable: no authenticated custom DELETE exists;
design any future explicit account/reset workflow separately. Do not silently
assign, upload or remove Demo/legacy data merely because the schema exists.

## Official guidance reviewed

- [Row Level Security and grants](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
- [Database/RLS testing](https://supabase.com/docs/guides/local-development/testing/overview)
- [Generated database types](https://supabase.com/docs/guides/api/rest/generating-types)
- [Upgrade/breaking-change notes](https://supabase.com/docs/guides/platform/upgrading)
- [CLI 2.122.0 release notes](https://github.com/supabase/cli/releases/tag/v2.122.0): TLS propagation, explicit target warning, service pinning and per-command token permissions.

Official docs source was read from the Supabase GitHub repository because the
docs site was not allowlisted. Current CLI `--help` was checked rather than relying
on older remote/local default behavior. PostgreSQL 17 removes the default pgjwt
extension; this design does not depend on pgjwt, extensions for JWT validation,
Prisma or a Vercel-specific service. Supabase Auth continues to own credentials.
