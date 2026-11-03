# Free college-first failover for grindboard.app

**Prepared, tested locally, not deployed or active.** The user selected free plans.
No paid Load Balancing, database, KV namespace or other subscription is required
by this router. Cloudflare Workers Free currently allows 100,000 requests/day
across the account and 10 ms CPU per invocation. Assets count as requests too.
This is a quota-limited, best-effort fallback, not a zero-downtime guarantee.

## Known routing

| Item | Value |
| --- | --- |
| Public/canonical address | https://grindboard.app |
| Alternate public hostname | www.grindboard.app, redirected to the canonical host |
| College origin | Existing Cloudflare Tunnel grindboard-production |
| Standby app | https://grindboard-five.vercel.app |
| Data/Auth | Same existing grindboard-dev Supabase project |
| Router | infra/failover/worker.mjs |
| Render | Newly created backup suspended; excluded |

The owner's screenshots show both public DNS records pointing to the proxied
college tunnel. Older Vercel domain attachments do not describe current DNS.
Keep these two Tunnel DNS records and all MX/TXT mail records unchanged.

Install this as a **Worker Route**, not a Worker Custom Domain. A Route runs in
front of the existing DNS origin. Its fetch to the incoming hostname reaches the
tunnel origin; replacing that DNS with a Worker Custom Domain would break this
design. A separate college subdomain, tunnel token, public IP and inbound port
are unnecessary for this route-based design.

## Finish application preparation before activating routes

1. Review the current college release. Main advanced to 1b8cf8a after the original
   Vercel release 0570508 and includes Core CS. The hosting branch is older:
   do not replace the college checkout with it or silently downgrade the app.
   Merge/review infrastructure separately, and deploy the same chosen app release
   to college and Vercel. Keep static assets compatible during changes. Review
   Next.js self-hosting multi-instance guidance if introducing Server Actions or
   cross-instance caches; this router does not coordinate them.
2. On both app builds set NEXT_PUBLIC_APP_URL=https://grindboard.app.
   Keep the same existing approved Supabase URL/publishable key and auth options.
   Rebuild and restart the college app normally, and rebuild/redeploy Vercel;
   changing an env value alone does not update an existing deployment.
   Current Vercel still uses its direct URL: this step has NOT been applied.
   Do not weaken the application's same-origin auth checks or replace the
   browser Origin header in the router.
3. Set Supabase Auth Site URL to https://grindboard.app and add the permitted
   https://grindboard.app/auth/callback** return URL. Keep localhost development
   entries. Review existing direct-host entries before removal; do not change
   providers, users, SQL or email templates. Current saved Site URL remains
   https://grindboard-five.vercel.app; this step has NOT been applied.
4. Confirm the college tunnel serves a fresh HEAD /icon.svg with status 200 and
   Content-Type image/svg+xml. Confirm the Vercel direct host independently
   serves the same app and assets. Full (strict) TLS is required for proxy paths.
   This static check establishes app/tunnel liveness only; a shared Supabase
   outage cannot be solved by switching app hosts.
5. Confirm both deployments use host-only Supabase session cookies (the current
   code does), and all auth destinations use the canonical public origin. A
   direct Vercel login submission after the canonical change is expected to fail
   the same-origin check: sign in through grindboard.app.

These configuration steps must be completed before setting ENABLE_FAILOVER=true.
Neither the college environment nor its running release was inspected directly.
Cloudflare dashboard access is currently blocked at sign-in in the cloud browser;
owner-side dashboard work is required until access is available.

## Deploy using the normal Cloudflare dashboard

1. Open Workers & Pages in the account that owns grindboard.app. Create a Worker
   named grindboard-failover on the Free plan. Decline upgrades. Do not select
   a Custom Domain or change existing tunnel routes.
2. Open the Worker code editor and replace its starter code with the complete
   contents of [worker.mjs](../infra/failover/worker.mjs). Deploy the code.
   Keep invocation/request logs disabled so auth callback query strings are not
   retained in Worker logs. No secrets or credentials belong in this code.
3. After the preparation above, add the text variable ENABLE_FAILOVER=true under
   the Worker's Settings. Disable workers.dev and preview URLs; previews do not
   have the public hostname and this script rejects them.
4. Under Settings → Domains & Routes → Add → Route, select zone grindboard.app
   and add grindboard.app/*. Add www.grindboard.app/* the same way.
   Choose fail-open behavior for quota exhaustion if offered: this bypasses the
   Worker and reaches the original college tunnel, but then fallback is unavailable.
   Do not apply broad wildcard routes to auth/mail subdomains.

Alternatively, from a reviewed checkout with Cloudflare Wrangler v4 installed:
run node --test infra/failover/worker.test.mjs, authenticate to the correct
Cloudflare account in your own terminal, then deploy with
wrangler deploy --config infra/failover/wrangler.jsonc --env production.
That command activates the production routes; use it only after preparation.
The default config has failover disabled and no routes. Do not put API tokens
in chat, commit them, or install paid resources.

## Behavior and timing

- Requests prefer the college app. An anonymous HEAD /icon.svg checks liveness
  before the first routed request; it carries no browser cookies or authorization.
- Healthy checks are reused for 5 seconds per Worker isolate. Failed checks are
  reused for 10 seconds. Checks occur when traffic arrives, not on a schedule.
- Probe timeout is 1.5 seconds. College response-header timeout is 5 seconds;
  backup response-header timeout is 10 seconds. Streaming-body failures after
  headers cannot be repaired by transparently replaying a request.
- After an observed failure, an isolate needs two successful checks at least
  5 seconds apart before returning to college. New isolates start with a fresh
  check. Different regions/isolates can choose different origins temporarily;
  these are not globally synchronized thresholds.
- Safe GET/HEAD pages can fall back on gateway/connection failures. Ordinary
  application 400/401/403/404/429/500 responses stay with the app. A failed
  response containing Set-Cookie is preserved rather than discarded.
- POST/PATCH/DELETE, all /auth GETs and authenticated page requests are forwarded at most once. This includes
  one-time callback/confirmation links and SSR session refreshes. If the preflight says college is down,
  their first attempt goes to Vercel. If they fail after forwarding, refresh and
  reconcile state; the router never automatically repeats them.
- Browser Origin, cookies, request paths, query strings and bodies are preserved.
  Known Vercel-host redirects are rewritten to the public host; external OAuth
  redirects remain external. Personal responses are private/no-store. There is
  no Worker response cache, private data store or offline write queue.
- X-Grindboard-Origin: college or vercel on proxied responses identifies the
  selected host for verification. It is diagnostic, never an authorization input.
- No WebSocket upgrade support is included; the current app does not require it.

## Verification and rollback

Local Node tests: **19 passed** on 2026-11-02. They cover healthy/offline routing,
failure and recovery timing, concurrent probes, bounded probe cancellation,
canonical host rejection/redirect, request preservation, cookie preservation,
redirect handling and non-replay of mutations/auth links. These use mocked
upstreams, not Cloudflare's actual runtime, DNS, TLS or hosted accounts.
The separate GitHub workflow runs the router tests without app dependencies.
No application source/dependencies changed; the full app suite was not rerun.

Before calling this complete, verify all of the following on the actual public
host with ordinary account-owned test data:

1. With the app healthy, inspect X-Grindboard-Origin: college. Check homepage,
   navigation, assets, login/session, one confirmed cloud save and sign-out.
2. Briefly stop only the owner's Grindboard app or its own tunnel connector,
   not the shared college machine. Inspect X-Grindboard-Origin: vercel.
   Verify assets, existing session and a separate confirmed save.
3. Restart it and observe college selected again after successful recovery
   checks. Check login callback/recovery flows with an owner-owned test account.
4. Confirm mail DNS remains unchanged and check actual Worker usage/CPU limits.

No real outage/recovery, sign-in, email delivery or cloud-write test has been
performed for this router. Only after these tests should its status become active.

For immediate rollback, remove only the two Worker Routes or set
ENABLE_FAILOVER=false and redeploy. The original Tunnel DNS remains and traffic
returns to the college app. Vercel remains available at its direct address for
diagnostics; restoring direct-host login also requires the matching canonical
app/Auth URL configuration.

## Official references

- https://developers.cloudflare.com/workers/configuration/routing/routes/
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://vercel.com/docs/security/reverse-proxy
- https://supabase.com/docs/guides/auth/redirect-urls
- https://nextjs.org/docs/app/guides/self-hosting

