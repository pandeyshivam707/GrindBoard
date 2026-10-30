# Phase 03C — personal cloud persistence

## Deployment status and target

The only authorized hosted target is **grindboard-dev**, reference
**`shkbidttombdzfbplqed`**, `https://shkbidttombdzfbplqed.supabase.co`.
The owner supplied external verification of the three deployed Phase 03B
migrations: 10 tables, 370 IDs, all tables RLS-enabled, zero security findings,
no performance warnings/errors and 19 informational unused-index notices. This
evidence is accepted as the Phase 03B prerequisite; it was **not personally run
from Codex Cloud**.

Phase 03C adds `20261030105317_cloud_workspace_transactions.sql`. It has been
applied to isolated **local** Supabase only. Hosted deployment and hosted
end-to-end/cross-device verification of Phase 03C are pending. Do not call this
release fully deployed until the owner applies that migration and verifies it.
Missing functions fail closed with a setup message; they never fall back to
saving personal activity in localStorage. Public Demo remains available.

## Repository and store architecture

`src/lib/cloud/repository.ts` is the typed Supabase boundary. It uses generated
database types and the existing official SSR browser client for session handling.
For each cloud operation it obtains the SDK session credential, verifies that
credential with `auth.getUser(token)`, checks the expected account UUID and creates
a request client bound to that immutable JWT. Reading `getSession()` alone never
grants access. An account change aborts old requests; a previously dispatched A
request can never acquire B's token from a shared mutable SDK session.

`features/workspace/cloud-store.ts` replaces the personal persistence adapter,
not the domain reducer. The controller exposes the existing `useWorkspace()`
interface plus persistence status and refresh. It runs existing reducer
transitions, waits for a transactional receipt, then publishes confirmed data.
Calculations in `lib/calculations`, stable IDs, local dates and review intervals
are unchanged. There is no second set of SQL progress calculations.

`features/notes/store.ts` selects the cloud notes repository for Fresh and the
original IndexedDB adapter for Demo. It publishes returned server timestamps,
not proposed client timestamps. It remains one batched subscription/index per
workspace, not a query per Problems row. Reader routes use the same account-bound
stores without rendering the workspace shell.

## Ownership, Demo and old local data

- One authenticated UUID owns one personal cloud workspace. There is no remote
  Demo entity, duplicate workspace table or copied 370-question metadata table.
- Profiles and settings are initialized lazily and idempotently. Existing profile
  names are never overwritten by empty login metadata. A new account starts with
  no history/questions/documents and weekly goal 15.
- Demo uses `grindboard:public-demo:v1` and Demo records in
  `grindboard:markdown-notes`. The original local demo calculations/reset remain.
- Old `grindboard:account:<uuid>:workspace:v1` and account IndexedDB databases,
  unclaimed legacy workspace/recovery bytes and legacy Fresh documents are **not
  read into personal state, uploaded, rewritten or deleted**. There is no automatic
  import, merge or backup wizard. Clearing browser data still deletes Demo data,
  but not confirmed cloud records.
- A new device-local `grindboard:cloud:<uuid>:view:v1` holds only selected mode and
  sidebar collapse, never private preparation records. Cloud data is in memory
  only on this client; no persistent personal cache/offline queue is introduced.
- Sign-out/account changes clear private workspace snapshots, dispose note
  stores, abort requests and reject old scope-bound operations, including A→B→A.
  Workspace-bound dispatch also rejects drafts from a different selected mode.
- RLS remains the final ownership boundary, not a title, email or metadata label.

## Domain mappings and sources of truth

The original ten-table ER diagram and mapping table remain in
[supabase-database.md](supabase-database.md). This phase adds functions/triggers,
not application tables. Custom IDs stay `custom:<uuid>`; note IDs remain UUIDs;
task/event IDs retain their prefixes. Curated metadata remains in the repository.
Generated/composite FKs continue to validate curated/custom and note ownership.

`mapping.ts` validates complete rows using existing workspace/note schemas.
`DATE` strings map directly to local `YYYY-MM-DD` values, never UTC conversions.
Only timestamp instants use ISO normalization. Optional URLs remain empty strings;
filenames, dates and optional problem links retain null. Original Markdown,
Unicode, CRLF, BOM, math, tables, code and filename are preserved, not rendered
HTML. The existing 512 KiB limit and safe renderer remain.

Solve events are authoritative. Dashboard totals, unique solves, streaks, weekly
goals, heatmaps and topic completion still use the existing TypeScript utilities.
Task deletion preserves recorded events; undo retracts the stable task event.
Explicit status downgrade clears only the affected solve contributions/tasks and
removes the corresponding revision, preserving past review activity. Review
eligibility, daily deduplication and 1/3/7/14/30 intervals remain reducer-owned.

## Transactions, functions and permission review

All new functions use **SECURITY INVOKER**, an empty search path, verified
`auth.uid()`, explicit own-row scopes and the existing RLS/column grants.
PUBLIC/anon execution is revoked only for the new functions; authenticated users
receive necessary execution. No service-role client, security-definer function,
dynamic client-supplied SQL or broader policy is introduced.

| RPC | Atomic scope |
| --- | --- |
| `workspace_initialize` | Own profile/settings creation without replacing existing values |
| `workspace_save_settings` | Own display preference and weekly goal |
| `workspace_save_problem` | One question's metadata/archive, preference, solve/revision changes and affected task unchecks |
| `workspace_save_task` | One task, its stable `task:<id>` event and revisions for its old/new problem only |
| `workspace_complete_review` | One eligible problem review event and its supplied next schedule |
| `workspace_save_note` | One CAS-protected original document and its complete association set |
| `workspace_delete_note` | One CAS-protected document; its own associations cascade |

JSON payloads are small, explicitly scoped transition records with allowed-key
checks and concrete SQL column lists, not an unrestricted workspace replacement
RPC. They cannot supply owners, arbitrary table names or generated FK columns.
Problem/task event IDs and affected revision scopes are checked. SQL persists the
reducer's schedule; it never implements an alternate interval algorithm. Failed
FK/constraint/link writes roll back the entire document or activity change.

## Concurrency, versions and uncertain outcomes

`profiles.updated_at` additionally serves as an account change watermark, **not a
derived progress statistic**. New BEFORE-row invoker triggers on all eight child
tables lock/touch the owner's profile, including direct RLS-protected API writes.
The existing timestamp trigger advances it monotonically. Reads use this marker
to detect changes between pages/tables. Writes require READ COMMITTED throughout.
Existing Phase 03B isolation guards are retained.

Every mutation first locks the profile and compares the expected account version.
A stale snapshot fails with `PT409`/HTTP 409; no state is published as saved.
Markdown and custom metadata additionally compare their server-managed previous
`updated_at`. Link-only changes CAS-update the note in the same transaction.
Settings/task forms retain their initial version so a background refresh cannot
make an old form silently overwrite newer data. Quick notes also compare the
original note text after a refresh. Drafts remain open on failure/conflict. The
Markdown editor can refresh and display the latest saved source without replacing
the draft; adopting that reviewed version for the next save requires an explicit
button. Other stale forms can be copied and reopened against the current record.

This intentionally conservative account-wide CAS can reject unrelated concurrent
edits, rather than silently losing them. It serializes normal personal writes;
it is not live collaborative editing. Large batch writes incur per-row watermark
updates. Revisit granularity only with measured requirements and equivalent
snapshot guarantees; do not remove the version/READ COMMITTED protocol casually.

Mutation/event/note/task IDs remain stable. Writes are **not automatically
retried**, especially after a network-uncertain commit. The UI asks for refresh to
check what reached the server. A repeated request with its old account version
cannot duplicate a solve or overwrite a newer edit. Reads alone may retry.

## Loading, pagination, refresh and failures

Cloud records load in deterministic primary-key order with exact counts and
pages of at most 200 rows, honoring even a lower server response cap. Only two
collections load concurrently. Duplicate rows, inconsistent counts, early empty
pages and failed pages reject the load. The account watermark is checked before
and after the complete read; changed snapshots retry up to three times. No final
Dashboard statistics are published from a partial load.

Confirmed data remains readable during refresh where the verified session permits
it. Initial load shows a concise indicator instead of fake zero progress. The
public Demo can be opened if cloud setup/loading fails. Explicit refresh retrieves
complete data. Navigation/focus/periodic checks first compare the watermark, so
unchanged history is not fetched every minute. Notes invalidate after actual
workspace refreshes, not every local bookmark/status change, and have their own
refresh control/focus reload. No Realtime or instantaneous sync promise exists.

The online-first UI waits for server confirmation, disables conflicting controls
while saving, retains editor text on errors and never displays an invented green
"Synced" badge. Network/uncertain writes, offline state, expired/invalid sessions,
permissions, setup failures and stale edits have safe actionable messages without
SQL traces or credentials. No local personal fallback, offline replay engine or
automatic overwrite is implemented. Existing Auth may hide confirmed private
data if the server cannot revalidate the identity; this is a security boundary,
not evidence that data was deleted. Rate limits require retry after waiting, not
an uncontrolled automatic write loop.

Personal cloud reset is disabled with an explanation. Phase 03B intentionally
forbids permanent individual custom DELETE, and this phase does not add a
privileged deletion bypass. Demo reset still requires confirmation and clears
documents before resetting progress; a failed document clear stops that reset.
Account deletion, attachments, direct-link research and full JSON backup remain
out of scope.

## Local verification

Start the local stack per [database instructions](supabase-database.md), then:

```sh
npm run db:migrate
npm run db:catalog
node scripts/validate-grindboard-catalog.mjs
npm run db:types:check
npm run db:test
npm run db:test:concurrency
npm run db:test:api
npm run test:cloud
npm run db:lint
npm run db:advisors
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

Browser tests now require **local PostgreSQL/PostgREST** as well as their loopback
Auth protocol double. The double signs ordinary local authenticated JWTs and
forwards database requests to actual local PostgREST/RLS/RPCs, never a service
role. It owns only named, loopback test fixtures and can recover those exact
fixtures after an interrupted runner. The separate cloud/API integration suites
sign up synthetic accounts through actual local GoTrue. Administrative SQL is
used only for local fixture provisioning/cleanup; isolation assertions always use
ordinary authenticated/anonymous actors. Never point fixture suites at hosted
data or run `db reset` to deploy.

### Verified results — 2026-10-30

- Application lint, TypeScript and production build: pass.
- Unit tests: **139 pass**, including pagination, confirmed writes, delayed
  account-switch responses, old-data preservation and Demo independence.
- Production standalone browser suite: **55 pass**, including separate browser
  contexts for one account and another account, held A-save responses after
  switching to B, draft-preserving failures/conflicts, server-version review,
  API-unavailable Demo and all existing UI/accessibility/responsive scenarios.
- Actual local Auth/PostgREST foundation suite: **57 assertions pass**.
- Actual local Auth/PostgREST cloud repository suite: **6 scenarios pass**,
  covering initialization, transitions, exact source, pagination over 1,000 rows,
  conflicts, atomic rollback, association changes and account isolation.
- pgTAP: **272 assertions pass** across foundation, catalog and transactions.
- Concurrency: three ordinary-role races plus six unsupported-isolation rejection
  checks pass; the repository suite additionally races same-version solve RPCs.
- Generated types match the migrated schema. Application-schema SQL lint passes.
  Local security/performance advisors: **no warning/error findings**.
- Catalog checks pass: **370 canonical IDs / 22 topics / all 26 legacy IDs**.
  Original metadata and the three Phase 03B migrations are unchanged.
- Captures inspected include `.cache/screenshots/cloud-dashboard-1600.png`,
  `cloud-dashboard-390.png`, `cloud-note-save-failed-1600.png` and
  `cloud-note-conflict-1600.png`. Existing suites capture all five requested
  widths. Screenshots are ignored generated test artifacts, not source assets.
- Hosted Phase 03C migration, API/RLS/advisor runs and physical-device/cloud
  cross-device testing: **pending owner deployment**, not inferred from local tests.

## Owner deployment (trusted computer only)

Management credentials are not required to implement app code, but are required
for this deployment. Use the existing verified local-computer workflow, without
putting a token/password in chat, source, command arguments or NEXT_PUBLIC_. Keep
TLS certificate verification enabled and verify the project before SQL.

```sh
git fetch origin
git switch phase-03-cloud-persistence
npm ci
npx supabase login
npx supabase projects list
# Confirm BOTH grindboard-dev and shkbidttombdzfbplqed, never production.
npx supabase link --project-ref shkbidttombdzfbplqed
npx supabase migration list --linked --project-ref shkbidttombdzfbplqed
npx supabase db query --linked --project-ref shkbidttombdzfbplqed --file supabase/verify.sql
npx supabase db push --linked --project-ref shkbidttombdzfbplqed --skip-vault --dry-run
# Expect ONLY 20261030105317_cloud_workspace_transactions.sql pending.
# STOP on any unexpected object/history mismatch. Never reset/repair blindly.
npx supabase db push --linked --project-ref shkbidttombdzfbplqed --skip-vault
npx supabase migration list --linked --project-ref shkbidttombdzfbplqed
npx supabase db query --linked --project-ref shkbidttombdzfbplqed --file supabase/verify-cloud.sql
npx supabase db advisors --linked --project-ref shkbidttombdzfbplqed --type all --level warn --fail-on warn
```

For direct/pooler connections use `PGSSLMODE=verify-full` and the trusted project
CA in `PGSSLROOTCERT`, as documented for Phase 03B. Do not push Auth configuration,
vault/role changes, demo seeds or the old production project.

After deployment, start the app with the same dev URL/publishable key and real
canonical app origin. With explicitly isolated ordinary test accounts A/B:
verify empty A; solve/bookmark/add a task/custom question; create/import/edit a
linked note; refresh and sign into A on a second browser/device; verify the same
source, records and goal. In B, try A's known note/custom IDs and confirm denial.
Make stale note/custom edits in two sessions, verify draft-preserving conflicts,
sign out during a slow request and confirm no previous-account data reappears.
Verify public Demo remains independent and personal reset stays disabled.
Do not claim hosted success from local tests or the owner's Phase 03B evidence.

## Official guidance

Reviewed the installed Next.js 16 authentication/client boundaries and current
official Supabase SSR client and database-function guidance from its GitHub docs
source (the docs website is not allowlisted). Functions remain invoker-scoped,
search paths pinned, explicit grants restricted, typed SDK calls and official
session handling retained. No extra state library, ORM or animation dependency.
