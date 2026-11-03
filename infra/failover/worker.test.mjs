import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "./worker.mjs";

const enabled = { ENABLE_FAILOVER: "true" };
const probeOK = () => new Response(null, { headers: { "Content-Type": "image/svg+xml" } });
const request = (path = "/dashboard", init) => new Request(`https://grindboard.app${path}`, init);
function fixture(steps, options = {}) {
  const calls = [];
  const router = createRouter({ ...options, fetcher: async (req, init) => {
    calls.push({ request: req, init });
    assert.ok(steps.length, `Unexpected request: ${req.method} ${req.url}`);
    const step = steps.shift();
    if (step instanceof Error) throw step;
    return typeof step === "function" ? step(req, init) : step;
  } });
  return { calls, run: (req = request(), env = enabled) => router.fetch(req, env) };
}

test("healthy college is used and health probe never receives browser credentials", async () => {
  const f = fixture([probeOK(), new Response("college")]);
  const r = await f.run(request("/notes?q=private", { headers: { Cookie: "sb-session=secret", Authorization: "Bearer token" } }));
  assert.equal(await r.text(), "college");
  assert.equal(r.headers.get("X-Grindboard-Origin"), "college");
  assert.equal(f.calls[0].request.url, "https://grindboard.app/icon.svg");
  assert.equal(f.calls[0].request.method, "HEAD");
  assert.equal(f.calls[0].request.headers.get("Cookie"), null);
  assert.equal(f.calls[0].request.headers.get("Authorization"), null);
  assert.equal(r.headers.get("Cache-Control"), "private, no-store, max-age=0");
});

test("offline tunnel chooses Vercel before forwarding and preserves path, query, cookies and Origin", async () => {
  const f = fixture([new Response(null, { status: 530 }), new Response("backup")]);
  const r = await f.run(request("/notes?next=%2Fdashboard", { headers: {
    Cookie: "sb-session=private", Origin: "https://grindboard.app", "X-Forwarded-Host": "evil.example",
  } }));
  assert.equal(r.headers.get("X-Grindboard-Origin"), "vercel");
  const sent = f.calls[1].request;
  assert.equal(sent.url, "https://grindboard-five.vercel.app/notes?next=%2Fdashboard");
  assert.equal(sent.headers.get("Cookie"), "sb-session=private");
  assert.equal(sent.headers.get("Origin"), "https://grindboard.app");
  assert.equal(sent.headers.get("X-Forwarded-Host"), "grindboard.app");
  assert.equal(f.calls[1].init.redirect, "manual");
  assert.equal(f.calls[1].init.cf.cacheTtl, undefined);
  assert.deepEqual(f.calls[1].init.cf.cacheTtlByStatus, { "100-599": -1 });
  assert.equal(f.calls[0].init.cf.cacheTtl, undefined);
  assert.deepEqual(f.calls[0].init.cf.cacheTtlByStatus, { "100-599": -1 });
});

test("a wrong content type or redirect does not count as a healthy application", async () => {
  for (const response of [new Response("error"), new Response(null, { status: 302, headers: { Location: "/login" } })]) {
    const f = fixture([response, new Response("backup")]);
    assert.equal((await f.run()).headers.get("X-Grindboard-Origin"), "vercel");
  }
});

test("a safe page request can fall back after a college gateway failure", async () => {
  const f = fixture([probeOK(), new Response("unavailable", { status: 502 }), new Response("backup")]);
  assert.equal(await (await f.run()).text(), "backup");
  assert.equal(f.calls.length, 3);
});

test("application 400/401/403/404/429/500 responses do not trigger replay", async () => {
  for (const status of [400, 401, 403, 404, 429, 500]) {
    const f = fixture([probeOK(), new Response("app error", { status })]);
    assert.equal((await f.run()).status, status);
    assert.equal(f.calls.length, 2);
  }
});

test("POST/PATCH/DELETE and auth code GETs are never replayed after a connection failure", async () => {
  for (const req of [request("/auth/action", { method: "POST", body: "{}" }),
    request("/api/item", { method: "PATCH", body: "{}" }), request("/api/item", { method: "DELETE" }),
    request("/auth/callback?code=private"), request("/auth/confirm?token_hash=private"), request("/auth/session")]) {
    const f = fixture([probeOK(), new Error("connection lost")]);
    const result = await f.run(req);
    assert.equal(result.status, 503);
    assert.match(await result.text(), /could not be confirmed/);
    assert.equal(f.calls.length, 2);
  }
});

test("a mutation gateway response is preserved without sending the body again", async () => {
  const f = fixture([probeOK(), new Response("uncertain save", { status: 503 })]);
  const result = await f.run(request("/auth/action", { method: "POST", body: "{}" }));
  assert.equal(result.status, 503);
  assert.equal(await result.text(), "uncertain save");
  assert.equal(f.calls.length, 2);
});

test("authenticated page requests are not replayed because SSR may refresh a session", async () => {
  for (const headers of [{ Cookie: "preference=lime; sb-project-auth-token=private" }, { Authorization: "Bearer private" }]) {
    const f = fixture([probeOK(), new Error("lost response")]);
    assert.equal((await f.run(request("/account", { headers }))).status, 503);
    assert.equal(f.calls.length, 2);
  }
});

test("when the probe fails a mutation goes to the backup exactly once", async () => {
  const f = fixture([new Error("offline"), async req => {
    assert.equal(req.method, "POST");
    assert.equal(await req.text(), '{"operation":"login"}');
    return new Response("saved");
  }]);
  assert.equal(await (await f.run(request("/auth/action", { method: "POST", body: '{"operation":"login"}' }))).text(), "saved");
  assert.equal(f.calls.length, 2);
  assert.equal(new URL(f.calls[1].request.url).hostname, "grindboard-five.vercel.app");
});

test("a response with Set-Cookie is never discarded and replayed", async () => {
  const headers = new Headers();
  headers.append("Set-Cookie", "sb-a=one; Path=/; Secure; HttpOnly; SameSite=Lax");
  headers.append("Set-Cookie", "sb-b=two; Path=/; Secure; SameSite=Lax");
  const f = fixture([probeOK(), new Response("error", { status: 503, headers })]);
  const r = await f.run();
  assert.equal(r.status, 503);
  assert.equal(r.headers.getSetCookie().length, 2);
  assert.equal(f.calls.length, 2);
});

test("backup cookies stay separate, internal redirects stay public, external redirects are preserved", async () => {
  for (const [location, expected] of [
    ["https://grindboard-five.vercel.app/login?next=%2Faccount", "https://grindboard.app/login?next=%2Faccount"],
    ["https://accounts.google.com/oauth?state=abc", "https://accounts.google.com/oauth?state=abc"],
  ]) {
    const headers = new Headers({ Location: location });
    headers.append("Set-Cookie", "sb-a=one; Path=/; Secure");
    headers.append("Set-Cookie", "sb-b=two; Path=/; Secure");
    const f = fixture([new Error("offline"), new Response(null, { status: 302, headers })]);
    const r = await f.run();
    assert.equal(r.headers.get("Location"), expected);
    assert.equal(r.headers.getSetCookie().length, 2);
  }
});

test("failure is cached briefly, then two spaced successes recover the college", async () => {
  let clock = 0;
  const f = fixture([new Error("offline"), new Response("backup1"), new Response("backup2"),
    probeOK(), new Response("backup3"), probeOK(), new Response("college")], { now: () => clock });
  assert.equal(await (await f.run()).text(), "backup1");
  clock = 9999;
  assert.equal(await (await f.run()).text(), "backup2");
  clock = 10000;
  assert.equal(await (await f.run()).text(), "backup3");
  clock = 15000;
  assert.equal(await (await f.run()).text(), "college");
  assert.equal(f.calls.filter(c => c.request.method === "HEAD").length, 3);
});

test("concurrent requests share only the in-flight health check", async () => {
  let release;
  const probe = new Promise(resolve => { release = resolve; });
  const f = fixture([() => probe, new Response("a"), new Response("b")]);
  const a = f.run();
  const b = f.run(request("/problems"));
  release(probeOK());
  const results = await Promise.all([a, b]);
  assert.equal(f.calls.filter(c => c.request.method === "HEAD").length, 1);
  assert.equal(results.length, 2);
});

test("a stalled probe is aborted before the backup is selected", async () => {
  const f = fixture([(_req, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true });
  }), new Response("backup")], { probeTimeout: 5 });
  assert.equal(await (await f.run()).text(), "backup");
});

test("both origins unavailable returns an uncached error without leaking upstream details", async () => {
  const f = fixture([new Error("offline"), new Error("private credentials")]);
  const r = await f.run();
  assert.equal(r.status, 503);
  assert.equal(r.headers.get("Cache-Control"), "private, no-store");
  assert.doesNotMatch(await r.text(), /credentials/);
});

test("HEAD fallback and error responses have no body", async () => {
  const f = fixture([new Error("offline"), new Error("offline")]);
  const r = await f.run(request("/", { method: "HEAD" }));
  assert.equal(await r.text(), "");
});

test("www canonical redirect preserves the path and query without contacting an origin", async () => {
  const f = fixture([]);
  const r = await f.run(new Request("https://www.grindboard.app/notes?next=%2Fdashboard"));
  assert.equal(r.status, 308);
  assert.equal(r.headers.get("Location"), "https://grindboard.app/notes?next=%2Fdashboard");
  assert.equal(f.calls.length, 0);
});

test("unknown hosts and cross-host form submissions are rejected", async () => {
  const f = fixture([]);
  assert.equal((await f.run(new Request("https://evil.example/"))).status, 421);
  assert.equal((await f.run(new Request("https://www.grindboard.app/auth/action", { method: "POST", body: "{}" }))).status, 421);
});

test("default configuration passes through to college without enabling failover", async () => {
  const f = fixture([new Response("college")]);
  assert.equal(await (await f.run(request(), {})).text(), "college");
  assert.equal(f.calls.length, 1);
});
