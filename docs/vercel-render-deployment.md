# Vercel primary and Render manual backup

## Scope and current status

Both hosts run the complete existing Next.js application, using the same approved
Supabase project. The first stage provides two independent deployment addresses
and manual switching. It does not implement automatic failover, database
replication, offline writes or a college-server dependency.

Both hosts were deployed on 2026-11-02 from commit
`057050866ef30fc2964a3c38b1deb49301670a66`. Public homepage, Demo dashboard
and enabled sign-in forms were inspected in the browser on both origins.
See [the deployment record](hosting-status.md) for exact resources, verification
limits and saved authentication return URLs. No credentials belong in Git.

## Required database prerequisite

The latest repository deployment record is
[cloud-persistence.md](cloud-persistence.md). It records hosted Phase 03C migration
`20261030105317_cloud_workspace_transactions.sql` and hosted verification as
pending. Verify the actual migration history and application RPCs before
announcing working personal cloud persistence; do not infer status from a
successful app build or homepage response.

That record authorizes only `grindboard-dev` / `shkbidttombdzfbplqed`.
Use that same approved project on both hosts. Do not silently switch to the older
project named grindboard-production or create a database on Render. A project
name does not establish which database is ready. A future production-project
change needs its own data/migration plan.

Hosting setup must not automatically run SQL, reset databases, seed Demo records
or create test users in the hosted project. Follow the identity checks and
deployment procedure in the existing cloud-persistence document if the migration
is still missing.

## Environment settings

| Setting | Vercel primary | Render manual backup |
| --- | --- | --- |
| Node.js | Select 24.x in project settings | NODE_VERSION=24.x in Blueprint |
| NEXT_PUBLIC_SUPABASE_URL | Approved project's HTTPS origin | Same project |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Matching sb_publishable_ key | Same key |
| NEXT_PUBLIC_APP_URL | Actual HTTPS Vercel/custom origin | Actual HTTPS Render origin |
| NEXT_PUBLIC_AUTH_GOOGLE_ENABLED | false until separately configured | false |
| NEXT_PUBLIC_AUTH_PASSWORD_MIN_LENGTH | Match the project's actual policy | Same value; Blueprint defaults to 6 |
| NEXT_TELEMETRY_DISABLED | 1 | 1 |
| GRINDBOARD_HOST | Not needed by Vercel | 0.0.0.0 |

For this manual two-address stage, each instance needs its own exact public
origin so same-origin auth mutations work. If automatic failover later serves
both behind one unchanged public domain, configure that same public origin on
both instances instead.

Supply variables before building, and rebuild/redeploy after changes. Never put
a Supabase service-role/secret key, database password or management token in a
NEXT_PUBLIC_ variable, provider build command, committed file or PR.

Render supplies PORT automatically. Do not copy PORT=3000 from .env.example into
Render settings. The existing scripts/start.mjs copies public/static assets into
the standalone bundle, binds to GRINDBOARD_HOST and respects Render's PORT.

## Vercel primary

1. Connect Vercel to the GitHub account and grant access to GrindBoard.
2. Import pandeyshivam707/GrindBoard, with the repository root as Root Directory.
3. Use the Next.js framework preset and Node.js 24.x.
4. The committed vercel.json installs with npm ci --include=dev and builds with
   npm run build. Leave Output Directory at the framework default. Vercel uses
   its Next.js integration rather than the Render standalone start command.
5. Before publishing a verified personal workspace, complete the database
   prerequisite above. A Demo-only preview does not prove personal persistence.
6. Add the environment values. Set NEXT_PUBLIC_APP_URL to the actual assigned
   stable HTTPS address, then redeploy if that address was learned after the
   first build. Do not guess a domain or use VERCEL_URL without checking origins.
7. Select main as the production branch only once the reviewed hosting changes
   are merged. Keep previews separate from production configuration. Do not add
   broad Supabase redirect wildcards for all Vercel preview deployments.
8. Complete the hosted verification below before sharing the primary address.
   Review project Git deployment behavior separately from CI: an automatic Vercel
   build is not proof that GitHub checks passed.

No custom rewrite, second CDN, forced cache TTL or frontend/backend split is
required. Vercel Hobby is for personal, non-commercial use; review plan limits
before using this as an institutional or commercial service.

## Render backup

1. Connect Render to GitHub and grant access to GrindBoard.
2. Once this configuration is merged, create a Blueprint from main using
   render.yaml at the repository root. This creates one Node Web Service,
   not a Static Site, database or worker.
3. The Blueprint defaults to Free compute for initial testing and manual backup.
   It selects Frankfurt to keep the app relatively near the existing authorized
   European database. Choose a different region before service creation if
   needed; Render does not support changing a service's region in place.
4. During creation, fill the sync:false variables. NEXT_PUBLIC_APP_URL must
   match the actual Render HTTPS origin. If that is learned only after creation,
   update it and rebuild/redeploy before testing authentication.
5. Disable Blueprint Auto Sync in its dashboard as well. Service
   autoDeployTrigger: off controls code auto-deploys; it does not disable
   Blueprint configuration sync, initial creation or manually triggered deploys.
6. Manually deploy the same reviewed Git commit that is live on Vercel. Record
   both deployed SHAs. Rebuild with host-specific environment values; do not
   copy Vercel's provider-specific build artifacts to Render.
7. Complete the hosted verification below.

Free Render Web Services sleep after 15 minutes without inbound traffic and
typically take about one minute to wake. They also have usage limits. This is
a temporary/manual backup, not an always-on availability guarantee. If dependable
standby service is required, review and choose paid compute explicitly; this
Blueprint does not authorize or configure a paid upgrade.

The build includes development dependencies because TypeScript and build tooling
are needed. No database migration is part of build/start. The healthCheckPath
is the public homepage, a liveness signal only. It cannot detect missing RPCs,
invalid credentials, email failure, or a broken authenticated workspace.

## Authentication on two addresses

Review [authentication.md](authentication.md) before changing provider settings.

- Set Supabase Site URL to the actual primary public origin.
- Add only the exact primary and backup callback paths actually used, including
  their supported query suffixes, following the existing authentication guide.
  Do not enable arbitrary third-party or all-preview redirects.
- Log in separately at the Render address. Host-only cookies and PKCE verifiers
  do not transfer between the Vercel and Render hostnames.
- Email templates using {{ .SiteURL }} explicitly return to the primary host.
  Such links may be unusable during a primary outage. Do not claim backup signup
  or password recovery works until its actual email links are tested.
- Test each email flow using the browser that initiated it when using PKCE.
  Do not change email templates blindly to solve a hostname mismatch.
- A single public domain routed to either host is the later solution for keeping
  one cookie/storage origin and consistent email destinations during failover.

Confirmed cloud records are shared through the approved database. Demo data,
display preferences and untouched legacy browser records remain per origin.
Unsaved drafts are not transferred to the other host. Shared Supabase downtime
affects both deployments; this setup does not provide database/Auth failover.

## Hosted verification and manual switch

Use a designated ordinary account owned by the operator; do not run database
fixture suites or privileged isolation tests against hosted data.

Record the real URLs, Git SHAs and results in the release record:

- [ ] Primary public homepage, assets, Demo and direct route refresh work.
- [ ] Backup public homepage, assets, Demo and direct route refresh work.
- [ ] Both are running the same reviewed commit.
- [ ] Correct database/project and required hosted migrations verified.
- [ ] Login, session refresh and logout work independently on both origins.
- [ ] A confirmed task/note change on one host appears after refresh on the other.
- [ ] Signup confirmation and password-recovery email links were tested for each
      origin; limitations of primary-only templates are recorded.
- [ ] Signed-in responses stay private/no-store and carry correct HTTPS cookies.
- [ ] Manual fallback works while primary traffic is unavailable, without
      retrying uncertain writes or fabricating save success.

During an outage, share/open the saved Render address, allow a cold start on
Free compute, sign in there and refresh to inspect confirmed cloud data. Copy
any unsaved draft before changing origins. Do not clear browser data, copy auth
tokens, reapply migrations or retry an uncertain save automatically.

Before returning to Vercel, confirm it runs the expected release and that pending
save outcomes have been reconciled by refresh. For a rollback, restore the last
verified application release on each host; do not roll back database migrations
as part of an application rollback.

## Later automatic failover

An independent router/health-monitor service and domain control are required.
Neither connecting both hosts nor Render's service health check implements
cross-provider switching. Keep this work separate until both deployments pass
hosted checks.

Before enabling it, select paid always-on backup compute, configure one public
HTTPS origin on both hosts, align release versions, and review the installed
Next.js multi-instance requirements for caching, Server Actions keys and
deployment skew. Rebuilds on separate providers are not automatically identical
artifacts. Never cache auth/user-specific responses or automatically replay
non-idempotent requests after a timeout.

Vercel documents tradeoffs for proxies in front of its platform. Validate custom
hostname/TLS, routing, cookies, client-IP forwarding and recovery behavior with
the selected service before switching DNS. This preparation does not add a
Cloudflare proxy, change DNS or claim zero-downtime switching.

## Verification of this change

This change adds provider configuration and this runbook, and updates the README
hosting instructions. It does not change runtime application code or dependencies.
JSON/YAML parsing and configuration-contract checks can run without installing
the app. These are not provider schema/API validation or hosted verification.

Application lint/typecheck/unit/build and browser/database suites must be reported
separately. The existing GitHub CI runs the application quality/build checks on
pull requests; check its result before merge. Hosted verification remains pending
until actual deployments and ordinary-account checks complete.

## Provider references

- [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- [Render Next.js deployment](https://render.com/docs/deploy-nextjs-app)
- [Render Blueprint fields](https://render.com/docs/blueprint-spec)
- [Render Node.js version](https://render.com/docs/node-version)
- [Render Free service limits](https://render.com/docs/free)
- [Render Blueprint Auto Sync](https://render.com/docs/infrastructure-as-code)
- [Vercel reverse proxy guidance](https://vercel.com/docs/security/reverse-proxy)
