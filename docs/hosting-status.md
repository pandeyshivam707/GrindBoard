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

**Not configured or active.** No automatic monitor, traffic router or failback
rule has been created. No college-server URL/IP appears in the reviewed
repository deployment instructions.

Account discovery found grindboard.app with Cloudflare nameservers. It is
currently attached to an older Vercel project, grind-board-frontend
(prj_kslOWvSYIBrMFNvnsev6TpPn82ot), with the apex redirecting to www.
This is a candidate public hostname, not authorization to repoint that older
website. Neither its existing routes nor its DNS were changed.

To continue, obtain the exact reachable college origin and confirm the final
public hostname. Then inspect the relevant DNS/routing account and any required
plan before applying the configuration in
[college-vercel-failover.md](college-vercel-failover.md).

The hosting changes remain in PR #10, unmerged. Application persistence, UI and
dependencies were not changed for this cleanup.
