# Phase 03A — Supabase accounts, not cloud progress

## Current Phase 03C integration

The sections below describe Phase 03A's original implementation. Phase 03C now
replaces **personal** browser-local repositories with typed, account-owned cloud
repositories. Demo and the Auth/session security boundaries remain. Old account
and unclaimed browser bytes are preserved without adoption, deletion or upload.
See [cloud persistence](cloud-persistence.md) for atomic RPCs, JWT-bound requests,
account-switch invalidation, pagination, safe save/conflict states and deployment.
The owner externally verified Phase 03B on `grindboard-dev`; Codex did not perform
those hosted checks. Phase 03C's new migration and hosted end-to-end verification
are still pending owner deployment; a public publishable key cannot deploy SQL.

Browser regression tests now use actual local PostgreSQL/PostgREST behind their
loopback Auth protocol double, and require the local Supabase stack. Independent
`npm run test:cloud` / `npm run db:test:api` suites use real local GoTrue sessions.
None of these local results proves hosted email delivery, Google consent or
hosted cross-device persistence.

## Boundaries and project selection

This phase uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the running environment. There is no named-project lookup, hardcoded project reference, automatic project creation, service-role key, application SQL schema, RLS migration or progress upload. Do not use the older `grindboard-production` project. Supabase Auth owns passwords and sessions; Grindboard never stores passwords in its workspace models.

Pinned official packages: `@supabase/supabase-js` 2.118.0 and `@supabase/ssr` 0.12.7, with Next.js 16.4.3 / React 19.3.1. Implementation follows the current official [SSR client guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [advanced SSR/cache guidance](https://supabase.com/docs/guides/auth/server-side/advanced-guide), [password flows](https://supabase.com/docs/guides/auth/passwords), and the installed Next.js Proxy/cookies/Route Handler documentation. Official Supabase documentation source was consulted in the Supabase GitHub repository when the docs website was not allowlisted.

## Configuration

Copy `.env.example` to your private `.env.local` on your development computer and replace placeholders. In Codex Cloud use environment settings, not committed files or chat:

| Variable                               | Meaning                                                                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | The new project's HTTPS origin, without a path or credentials. Local Supabase supports loopback HTTP.                                                |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | That same project's `sb_publishable_…` key. Never a secret or service-role key.                                                                      |
| `NEXT_PUBLIC_APP_URL`                  | Exact canonical application origin, e.g. `http://localhost:3000` or the eventual HTTPS college-server origin. Required for non-loopback deployments. |
| `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED`      | `false` by default. Set `true` only after Google provider setup works.                                                                               |
| `NEXT_PUBLIC_AUTH_PASSWORD_MIN_LENGTH` | Supabase project's configured minimum, default 6. This is not a replacement for provider-side policy.                                                |

Missing/invalid configuration produces a clear auth-page message and disabled submission, not a fake session or an unrelated build failure. Demo remains usable. Public configuration is passed from the server to the browser client at runtime; never add private keys to this public projection. All deployed instances must agree on project and canonical app origin.

Codex Cloud must allow the exact configured project hostname in restricted network settings. Node 24 requests behind this cloud environment's HTTP proxy need `NODE_USE_ENV_PROXY=1` at Node startup; preserve inherited proxy and CA trust. For example, `NODE_USE_ENV_PROXY=1 npm run dev`. This flag is unnecessary on conventional hosts without that proxy. Never disable TLS checks or bypass network policy.

## Email authentication and confirmation

In the NEW Supabase project's Authentication settings:

1. Enable email/password sign-in and registration as desired. Keep email confirmation enabled for hosted production use.
2. Set the Site URL to the exact application origin.
3. Add redirect URLs for the origins you actually use. Local development can allow `http://localhost:3000/**` and, only when used, `http://127.0.0.1:3000/**`. Nondefault ports need their own entries.
4. Production should allow only the actual HTTPS application origin and auth callbacks. The callback URL carries a `next` query; configure entries covering `/auth/callback` and its query strings (for example `https://<actual-domain>/auth/callback**`), not arbitrary third-party origins.
5. Configure production SMTP, sender identity, email templates, rate limits and password policy in Supabase. Default hosted email delivery has restrictions and is not proof that arbitrary recipients can receive email.

Default Supabase PKCE email links return through `/auth/callback?code=…&next=…`. Open them in the browser that initiated signup/recovery, which has the SDK-managed PKCE verifier. The callback exchanges the one-time code, copies all session cookies to the redirect response and discards the code from the final URL.

For token-hash email templates/cross-browser verification, supported template links are:

```html
<!-- Confirm signup; default destination after this template is the dashboard. -->
<a
  href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/dashboard"
  >Confirm email</a
>
<!-- Password recovery -->
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery"
  >Reset password</a
>
```

`/auth/confirm` accepts only signup/email/recovery types and calls Supabase `verifyOtp`; recovery always goes to `/reset-password`. Expired, invalid and reused links fail with a fresh-link prompt. Pending signup never claims email verification or grants an account-local workspace. Recovery requests use neutral account-existence wording; provider/network failures are not reported as successful delivery.

Password updates require a freshly server-validated Supabase user (from recovery or an already valid authenticated session) and use `updateUser`. No custom JWT, reset-token store or password table exists. A successful update ends the local session and returns to sign-in; remote sign-out failures are distinguished from the password update result.

## Google OAuth

1. Create a Web Application OAuth client in Google Cloud, with an appropriately configured consent screen and authorized test users while unpublished.
2. In Google's authorized redirect URIs enter the NEW Supabase project's exact callback: `https://<project-ref>.supabase.co/auth/v1/callback`. This is Supabase's callback, not Grindboard's.
3. Enter Google's client ID and secret in Supabase's Google provider settings. Never put the Google secret in Grindboard or a `NEXT_PUBLIC_` variable.
4. Enable that provider, ensure Supabase's allowed application redirect URLs include the real `/auth/callback`, then set `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true` and restart the app.
5. Test both successful consent and cancellation before calling the provider live-ready.

Grindboard uses official SSR PKCE handling and `exchangeCodeForSession`. Callback errors are reduced to static messages, never raw provider descriptions or arbitrary external redirects. When the flag is false, Google is hidden rather than presenting a button that cannot work.

## Session and request security

`src/proxy.ts` refreshes sessions with fresh `auth.getUser()` checks and propagates refreshed request/response cookies. Server-protected `/account` and password updates independently validate users again at their server entry points. Root layout verification is request-deduplicated using React `cache`, not shared across requests. No server client, user or token lives in a server-global singleton.

Use a canonical HTTPS app URL behind a trusted reverse proxy; Secure cookies follow it even if the internal hop is HTTP. Supabase SSR cookies intentionally remain available to its browser SDK, as official guidance requires; do not claim they are HttpOnly. They are host-only, `SameSite=Lax`, `Path=/`, and Secure on HTTPS. SDK code, not Grindboard's storage adapters, owns tokens/verifiers.

Auth mutations require same-origin JSON POSTs; there is no GET logout. Redirects use an internal-route allowlist, remove unknown query parameters and reject protocols, double slashes, backslashes, controls and encoded separators. User metadata is only display text, never an authorization role. The browser receives a minimal verified account projection, not raw tokens/claims.

All auth/user-specific responses are private/no-store. Do not configure a CDN/reverse proxy to cache `Set-Cookie` responses or override this with a positive minimum cache TTL. Forward cookies and all response `Set-Cookie` headers. Default Next.js dev request logging excludes confirmation/callback URLs; deployment access logs also need sensitive-query redaction. Never log passwords or tokens. Provider rate limits are authoritative; no pretend client-side rate limiter is used.

## Local data ownership and sign-out

The existing adapters, payload v2, IDs, review rules and Markdown schema are unchanged. Storage is namespaced outside those schemas:

| Scope                 | Progress key                                     | Markdown database                                    |
| --------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| Unclaimed legacy      | `grindboard:workspace:v1`, existing recovery key | `grindboard:markdown-notes` Fresh records            |
| Public guest Demo     | `grindboard:public-demo:v1`                      | Existing Demo records in `grindboard:markdown-notes` |
| Verified account UUID | `grindboard:account:<uuid>:workspace:v1`         | `grindboard:account:<uuid>:markdown-notes`           |

Legacy Fresh data is preserved byte-for-byte, not silently assigned to an account. Public Demo can copy only old Demo data and cannot switch to Fresh. A signed-in account starts with a zeroed Fresh workspace; Demo remains separately labeled. Each account gets its own original Markdown documents, custom-question resolver and settings. Neither sign-out nor a different login deletes older account/legacy data. Scoped resets affect only the selected account/workspace and preserve other scopes.

This is browser-local namespace isolation, **not encryption or server-backed tenant storage**. Someone with access to this browser profile/developer tools can inspect local storage and IndexedDB. Do not use a shared browser profile for sensitive preparation notes. Browser-data clearing still removes local work. No automatic legacy-account migration/import, complete JSON backup or cloud synchronization is included; those require a later explicit workflow in Phase 03C.

UI identity is revalidated from the server after SDK events, account-change broadcasts and focus/periodic checks. Scope-bound note actions refuse work after an account switch; drafts cannot accidentally save into the next account's database. UI remounts on identity changes. Unavailable verification fails closed to public Demo rather than continuing to display an old private account.

## Development, tests and deployment

Run normal checks: `npm run lint`, `npm run typecheck`, `npm test`, `node scripts/validate-grindboard-catalog.mjs`, `npm run build`.

Browser checks use an isolated, loopback-only Supabase Auth protocol double on 54329 and an app on 3100. No real project writes, emails or Google consent are performed. Existing workspace scenarios sign in through normal app forms and use account-scoped test storage; their assertions remain enabled. The public landing tests remain anonymous. Stop any other dev process for this checkout before dev browser tests.

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
# After build, exercise standalone production code with the same isolated Auth service:
PLAYWRIGHT_USE_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e
```

Use Playwright's installed Chromium normally; the executable override is optional. Standard Node/standalone hosting remains supported: set runtime variables, `npm ci`, `npm run build`, `npm run start`, configure HTTPS and a process supervisor. No Vercel dependencies or deployment are introduced. Add the eventual college-server HTTPS domain to Supabase's Site URL/allowed redirects and Google setup when known; do not invent one now.

### Live verification boundary

On 2026-10-29 (UTC) the environment-selected project's Auth health and settings endpoints returned HTTP 200 with its publishable key. Email was enabled, confirmation required and Google disabled. These are read-only configuration/connectivity checks, **not** proof of successful real signup, inbox delivery, reset, Google consent or a restored real-user session. Those flows require a controlled test account/inbox and configured provider. No real users were created or emailed automatically, and no application tables were created.
