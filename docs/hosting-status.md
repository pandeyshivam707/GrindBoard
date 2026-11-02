# Current hosting record — 2026-11-02

## Active external host

- Public origin: https://grindboard-five.vercel.app
- Vercel project: grindboard / prj_3UFGakkN7SPFjFJI3yxN59t6VzrW
- Production application commit: 057050866ef30fc2964a3c38b1deb49301670a66
- Verified production deployment: dpl_CoYC1EdPJdbn4cBpaddnu9PwRgEe (READY)
- Approved database/Auth project: grindboard-dev / shkbidttombdzfbplqed

Public homepages, Demo dashboards and enabled sign-in pages were inspected
after the initial deployments. GitHub CI on application commit 0570508 passed
lint, typecheck, unit/catalog checks and production build. Later commits in
the hosting PR update configuration/documentation; they do not assert that a
different application release has been promoted.

Read-only hosted checks confirmed all four migration-history records, including
the Phase 03C transactions migration, and all seven invoker workspace RPCs.
These observations supersede the old pending-migration wording in historical
phase documents. Ordinary-account writes, cross-device behavior, account
isolation and actual email delivery have not been tested in this setup.

## Render retirement

The user requested one external host with college-server failover.
The newly created grindboard-backup service
(srv-dbk2rnbbc2fs73e8kiv0) was **suspended**, not permanently deleted, in the
user-confirmed My Workspace. Both the dashboard and Render's service API
confirmed suspended state. The dashboard states suspended services are not billed.
Its retained configuration can be recovered; it is not an active backup.

Only this new service was suspended. Older Render and Vercel services remain
outside this cleanup. The Render Blueprint and obsolete two-cloud-host runbook
were removed from the hosting branch.

## Current authentication settings

The user approved the initial exact return-URL setup. Following Render retirement,
its unused callback entry was removed and the remaining configuration verified:

- Site URL: https://grindboard-five.vercel.app
- Redirect: https://grindboard-five.vercel.app/auth/callback**
- Redirect: http://localhost:3000/auth/callback**

Default email templates remain in use. No SMTP, password-policy, provider,
database-schema or Auth-user change was made. Saving URL settings does not prove
email delivery or signed-in application behavior.

## College-first failover status

**Prepared, not deployed or active.** The user confirmed grindboard.app and
provided screenshots showing both apex/www proxied DNS records pointing to
Cloudflare Tunnel grindboard-production. Older Vercel domain attachments do not
establish live routing. DNS and mail records have not been changed.

The user selected free plans. A dependency-free Cloudflare Worker Route router,
Wrangler configuration and separate CI workflow are now prepared in
infra/failover/. Its 19 local tests passed. Tests use mocked upstreams; actual
Cloudflare runtime, public-host outage/recovery and account flows are unverified.
No Worker or route has been deployed. The cloud browser remains at Cloudflare
sign-in, so dashboard changes require owner-side access.

Both app copies must use canonical https://grindboard.app and the same reviewed
release before activation. Main now includes newer Core CS work at 1b8cf8a;
the original Vercel deployment 0570508 is older. No college checkout was changed
or downgraded. Current Vercel env and saved Supabase Auth URL settings above
remain unchanged pending coordinated activation.

See [college-vercel-failover.md](college-vercel-failover.md) for exact setup,
free-plan limits, recovery timing, non-replay rules and rollback.
The hosting changes remain in PR #10, unmerged. Application persistence, UI and
dependencies have not been changed for this router.

