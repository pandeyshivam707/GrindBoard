# Hosting deployment record — 2026-11-02

## Live application hosts

| Role | Public origin | Provider resource | Deployed application commit |
| --- | --- | --- | --- |
| Primary | https://grindboard-five.vercel.app | Vercel project grindboard / prj_3UFGakkN7SPFjFJI3yxN59t6VzrW | 057050866ef30fc2964a3c38b1deb49301670a66 |
| Manual backup | https://grindboard-backup.onrender.com | Render grindboard-backup / srv-dbk2rnbbc2fs73e8kiv0 | 057050866ef30fc2964a3c38b1deb49301670a66 |

Vercel production deployment `dpl_CoYC1EdPJdbn4cBpaddnu9PwRgEe` reached
`READY`. Render's final environment-configured deployment
`dep-dbk2s27dnq4s73edhvrg` reached `live`.

Render was created directly through its service API in the user-confirmed
workspace My Workspace (`tea-d9nhbme7bikc73buuin0`), on Free compute in
Frankfurt with code auto-deploy disabled. It currently tracks
`hosting/vercel-render-backup`. The first deployment was followed by a rebuild
after setting its actual public origin. The service uses TCP health checks;
the committed Blueprint's optional homepage HTTP check has not been applied.

Vercel uses the existing Hobby account, a separate new project, Next.js
integration, project Node.js setting 24.x and runtime region dub1.
The existing package engine remains unbounded (>=22), so provider engine
selection should be checked before future upgrades. This record does not claim
an independently measured runtime Node version.

The existing older Vercel and Render projects were not modified. No paid
upgrade, domain purchase, DNS change, database migration, user creation or
automatic cross-provider router was performed.

## Shared application configuration

Both deployments use the approved grindboard-dev project
`shkbidttombdzfbplqed`, its existing enabled modern publishable key, Google auth
disabled and their own exact HTTPS NEXT_PUBLIC_APP_URL. Credentials were stored
in provider environment settings, not in this repository.

Read-only hosted inspection confirmed:
- All four migration-history records are present, including
  `20261030105317_cloud_workspace_transactions`.
- All seven public workspace RPC functions are present and are not
  SECURITY DEFINER.

This current hosted observation supersedes the older pending-migration status
in the historical phase documents. It does not prove ordinary-account
authorization, cloud writes, cross-device behavior or email delivery.

## Completed verification

- GitHub CI on deployed commit 0570508 passed its lint, typecheck, unit tests,
  catalog checks and production build.
- Provider build/deploy success was checked on both hosts.
- Browser inspection showed both public homepages and rendered Demo dashboards.
- Both sign-in pages rendered enabled email/password forms without an
  authentication-configuration error.

No signed-in test, hosted write, account isolation test, confirmation email or
password-reset email was performed. Hosted fixture suites were not run.
Render's final rebuild reached live after the browser smoke check; its final
sign-in page was checked again afterward. Full local/browser/database suites
were not rerun in the preparation workspace.

## Authentication return URLs — saved and verified

After the user completed the dashboard CAPTCHA and explicitly approved the
concrete URL changes, Authentication > URL Configuration was updated in
grindboard-dev on 2026-11-02:

- Site URL: `https://grindboard-five.vercel.app`
- Allowed redirect: `https://grindboard-five.vercel.app/auth/callback**`
- Allowed redirect: `https://grindboard-backup.onrender.com/auth/callback**`
- Allowed redirect: `http://localhost:3000/auth/callback**`

The three callback entries were saved, then the Site URL was saved separately.
A fresh dashboard reload confirmed the Site URL and all three persisted entries.
No broad preview-domain wildcard, unrelated destination, provider toggle,
password-policy change, email-template change or SMTP setup was added.

The email templates page reports use of default templates and no custom SMTP
configuration for template editing. Template source was not edited. The app
password-minimum setting remains 6; the actual provider password policy was
not inspected.

## Remaining hosted account/email verification

Saving redirect configuration does not prove delivery to an inbox or a successful
signed-in application session. No confirmation/reset email, signed-in cloud
write, cross-device read or hosted account-isolation test has been performed.

Verify with an operator-owned ordinary account: sign-in, refresh/logout,
confirmation/recovery links, a confirmed cloud change and its refreshed read
on the other host. Do not announce these flows as verified based only on the
public-page smoke test, saved URL settings or management SQL.

## Operating the manual backup

Open the saved Render URL and sign in separately if the primary is unavailable.
The free service can sleep and needs time to wake. Cloud-confirmed personal
records use the same database; Demo state and unsaved drafts are per origin.
Both apps still depend on the same Supabase service.

Automatic switching has not been implemented. For that next stage, use a
single public domain and an independent router, review Vercel proxy requirements,
and choose suitable always-on backup compute.

The hosting preparation remains in PR #10. Deployed application code is the
recorded commit, not an assertion that subsequent documentation commits or main
have been deployed. Align the Render tracking branch and both release SHAs
when the hosting PR is merged.
