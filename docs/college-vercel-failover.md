# College primary and Vercel fallback

## Requested behavior

Visitors use one public HTTPS address. An independent routing service monitors
the college origin and directs traffic to it while healthy. If that origin fails,
traffic goes to the existing Vercel application. After sustained recovery, traffic
returns to the college origin. Both app instances use the same approved Supabase
project. Render is not part of this target architecture.

## Inputs still required

1. Exact college origin: reachable HTTPS hostname or public IP, listening port,
   expected Host header, and whether access is campus-only or public. Never
   invent a target or confuse a local development URL with the college origin.
2. Confirmed public hostname. grindboard.app exists in the account but serves
   an older project; do not repoint it without a specific decision.
3. Administrative DNS/routing access for that hostname. A vercel.app address
   alone cannot be configured as a user-owned Cloudflare DNS zone.
4. Review of current routing-plan eligibility/cost before enabling paid services.
   No paid add-on or subscription is authorized by this document.

The college server need not be healthy to configure a known standby route, but
its correct identity, origin settings and eventual controlled outage/recovery
test are still required.

## Concrete routing configuration to apply after inputs are known

| Item | Intended value |
| --- | --- |
| Public host | Confirmed user-controlled hostname; pending |
| First origin/pool | Actual college origin; pending |
| Second origin/pool | Vercel project grindboard, currently reachable at grindboard-five.vercel.app |
| Policy | Ordered active/passive failover; college preferred |
| Health monitoring | HTTPS application response with expected status/content; bounded timeout |
| Recovery | Require sustained successful checks before returning to college |
| Shared state | Existing grindboard-dev Supabase project; no duplicate database |
| Render | Excluded; new service suspended |
| Current status | Not active |

Cloudflare Load Balancing supports ordered pools and automatic failback, but is a
paid add-on. Inspect the account's actual eligibility and quote before activating
it. Do not replace this with a scheduled chat reminder or browser-side redirect:
the routing decision must work before a request reaches a failed college server.

## Application and domain preparation

- Attach the final hostname to the intended Vercel project only after resolving
  the existing older-project attachment and preserving any required old site.
- Configure the college virtual host and both TLS paths for the same public host.
  Match Host/SNI behavior to the selected router. Origin addresses must not point
  back at the public load-balanced hostname and create routing loops.
- Both deployments need the same reviewed application release and approved
  Supabase project. Set NEXT_PUBLIC_APP_URL to the unchanged final public origin.
  Review installed Next.js multi-instance requirements for Server Actions,
  deployment skew, cache coordination and static assets.
- Review Vercel's supported reverse-proxy configuration and client-IP forwarding.
  Never add caching for authenticated/user-specific or Set-Cookie responses.
- Update Supabase Site URL and the narrow callback allowlist to the final public
  origin as part of the actual cutover. Keep localhost development entries.
  Do not guess allowed origins or claim email flows are verified.
- Health checks must be read-only and fast. A homepage 200 proves only liveness;
  verify critical app readiness separately. Shared Supabase failure affects both
  app hosts and is not repaired by switching between them.

## Controlled activation and verification

First verify both origins independently, including their supported public host,
TLS, static assets, login/session behavior and confirmed cloud reads. Establish
the routing configuration without changing live DNS prematurely.

Record the chosen check interval, timeout, failure/recovery thresholds and their
expected detection window for the actual plan. Test college unavailable → Vercel
and college recovered → college using controlled, reversible changes. Preserve
the Vercel direct address for independent verification.

Do not automatically replay an uncertain non-idempotent request after switching.
An outage can interrupt an in-flight save; refresh and reconcile confirmed
database state rather than blindly retrying. Do not promise zero downtime or
migration of unsaved browser drafts.

Only report automatic switching complete after a real public-host request is
observed on the expected origin during both outage and recovery tests. Until
then, use the working Vercel address directly.

## Official references

- https://developers.cloudflare.com/load-balancing/understand-basics/traffic-steering/steering-policies/standard-options/
- https://developers.cloudflare.com/load-balancing/get-started/enable-load-balancing/
- https://vercel.com/docs/security/reverse-proxy
- https://nextjs.org/docs/app/guides/self-hosting
