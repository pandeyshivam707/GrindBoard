// Isolated Supabase Auth protocol double. Never loaded by the application.
import { createServer } from "node:http";
import { createHmac, randomUUID } from "node:crypto";
import { localStatus, localSql } from "./local-database.mjs";

// Auth remains a protocol double for deterministic email/OAuth/session tests.
// Database requests go to REAL local PostgREST with ordinary authenticated JWTs.
// Separate API tests obtain actual GoTrue sessions; no service-role API client.
const fixtureIds = new Set();
function provision(record) {
  if (fixtureIds.has(record.id)) return;
  if (!/^[0-9a-f-]{36}$/.test(record.id)) throw new Error("Invalid fixture ID");
  const existing = localSql(`select email from auth.users where id='${record.id}'`);
  const fixtureEmail = `fixture-${record.id}@example.test`;
  if (existing && existing !== fixtureEmail)
    throw new Error("Refusing to adopt a non-fixture Auth user.");
  if (existing) {
    // Recover ONLY our exact local fixture namespace after an interrupted test
    // runner. No hosted URL, arbitrary account ID, or user data is accepted.
    localSql(`delete from public.profiles where id='${record.id}'`);
  } else localSql(`insert into auth.users(id,email) values('${record.id}','${fixtureEmail}')`);
  fixtureIds.add(record.id);
}

const port = 54329;
const key = "sb_publishable_grindboard_isolated_tests_only";
const defaultId = "00000000-0000-4000-8000-000000000001";
const users = new Map();
const sessions = new Map();
const flows = new Map();
function user(email, id = randomUUID()) {
  return {
    id,
    email,
    password: "Test-password-123",
    aud: "authenticated",
    role: "authenticated",
    created_at: new Date().toISOString(),
    email_confirmed_at: "2026-01-01T00:00:00Z",
    user_metadata: { display_name: "Test Student" },
    app_metadata: { provider: "email", providers: ["email"] },
    identities: [
      { id, user_id: id, provider: "email", identity_data: { sub: id, email } },
    ],
  };
}
users.set("student@example.test", user("student@example.test", defaultId));
users.set(
  "other@example.test",
  user("other@example.test", "00000000-0000-4000-8000-000000000002"),
);
users.get("other@example.test").user_metadata.display_name = "Other Student";
users.set(
  "recovery@example.test",
  user("recovery@example.test", "00000000-0000-4000-8000-000000000003"),
);
users.set(
  "refresh@example.test",
  user("refresh@example.test", "00000000-0000-4000-8000-000000000004"),
);
let refreshCount = 0;
function publicUser(record) {
  const rest = { ...record };
  delete rest.password;
  return rest;
}
function session(record, lifetime = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: record.id,
      session_id: randomUUID(),
      aud: "authenticated",
      role: "authenticated",
      exp: now + lifetime,
      iat: now,
      email: record.email,
    }),
  ).toString("base64url");
  const signature = createHmac(
    "sha256",
    localStatus.JWT_SECRET,
  )
    .update(`${header}.${payload}`)
    .digest("base64url");
  const value = {
    access_token: `${header}.${payload}.${signature}`,
    refresh_token: randomUUID(),
    expires_in: lifetime,
    expires_at: now + lifetime,
    token_type: "bearer",
    user: publicUser(record),
  };
  sessions.set(value.access_token, { value, record });
  sessions.set(value.refresh_token, { value, record });
  return value;
}
const server = createServer(async (request, response) => {
  response.setHeader("Content-Type", "application/json");
  response.setHeader(
    "Access-Control-Allow-Origin",
    request.headers.origin || "http://127.0.0.1:3100",
  );
  response.setHeader(
    "Access-Control-Allow-Headers",
    "authorization, apikey, content-type, x-client-info, x-supabase-api-version, prefer, range, range-unit, accept-profile, content-profile, x-upsert",
  );
  response.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, PATCH, DELETE, PUT, OPTIONS");
  response.setHeader("Access-Control-Expose-Headers", "content-range, range-unit, preference-applied");
  const send = (status, value) => {
    response.writeHead(status);
    response.end(JSON.stringify(value));
  };
  if (request.method === "OPTIONS") return send(200, {});
  const url = new URL(request.url, `http://127.0.0.1:${port}`);
  if (url.pathname === "/auth/v1/authorize") {
    response.writeHead(302, {
      Location: `${url.searchParams.get("redirect_to")}&error=access_denied`,
    });
    return response.end();
  }
  if (url.pathname === "/health") return send(200, { isolated: true });
  if (url.pathname === "/__test/reset" && request.method === "POST") {
    // Only fixture IDs created by THIS process. Never reset the database/users.
    for (const id of fixtureIds) localSql(`delete from public.profiles where id='${id}'`);
    return send(200, {});
  }
  if (url.pathname === "/__test/stats") return send(200, { refreshCount });
  if (url.pathname === "/__test/revoke" && request.method === "POST") {
    let text = "";
    for await (const chunk of request) text += chunk;
    const { userId } = JSON.parse(text);
    for (const [key, value] of sessions)
      if (value.record.id === userId) sessions.delete(key);
    return send(200, {});
  }
  if (url.pathname === "/__test/flow" && request.method === "POST") {
    let text = "";
    for await (const chunk of request) text += chunk;
    const body = JSON.parse(text);
    const token = randomUUID();
    flows.set(token, {
      email: body.email || "student@example.test",
      type: body.type || "recovery",
      used: false,
    });
    return send(200, { token });
  }
  if (request.headers.apikey !== key)
    return send(401, {
      message: "Isolated test service requires its own test key",
      code: "bad_key",
    });
  let body = {};
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    let text = "";
    for await (const chunk of request) text += chunk;
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      return send(400, { message: "Invalid JSON" });
    }
  }
  const invalid = (code = "invalid_credentials") =>
    send(400, {
      error_code: code,
      code,
      msg: "Request failed",
      message: "Request failed",
    });
  const token = request.headers.authorization?.replace(/^Bearer /, "");
  const active = sessions.get(token);
  if (url.pathname.startsWith("/rest/v1/")) {
    if (!active) return send(401, { code: "PGRST301", message: "Sign in again" });
    const headers = { apikey: localStatus.PUBLISHABLE_KEY, authorization: `Bearer ${token}` };
    for (const name of ["content-type", "accept", "prefer", "range", "range-unit", "accept-profile", "content-profile"])
      if (request.headers[name]) headers[name] = request.headers[name];
    const upstream = await fetch(localStatus.API_URL + url.pathname + url.search, {
      method: request.method, headers,
      ...(["GET", "HEAD"].includes(request.method) ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(20000),
    });
    for (const name of ["content-type", "content-range", "range-unit", "preference-applied"])
      if (upstream.headers.has(name)) response.setHeader(name, upstream.headers.get(name));
    response.writeHead(upstream.status);
    return response.end(await upstream.text());
  }
  if (url.pathname === "/__test/workspace") {
    const id = url.searchParams.get("userId") ?? defaultId;
    if (!fixtureIds.has(id)) return send(404, {});
    const rows = (table) => JSON.parse(localSql(`select coalesce(json_agg(t),'[]') from public.${table} t where user_id='${id}'`));
    const settings = rows("user_settings")[0];
    return send(200, { version: 3, activeWorkspace: "fresh", workspaces: { fresh: {
      mode: "fresh", displayName: settings?.workspace_display_name ?? "", weeklyGoal: settings?.weekly_goal ?? 15,
      tasks: rows("study_tasks").map((t) => ({ id: t.id, title: t.title, category: t.category, problemId: t.problem_id, url: t.url, completedOn: t.completed_on })),
      events: rows("study_events").map((e) => ({ id: e.id, kind: e.kind, date: e.date, problemId: e.problem_id, label: e.label })),
      revisions: rows("revision_records").map((r) => ({ problemId: r.problem_id, lastReviewedOn: r.last_reviewed_on, nextReviewOn: r.next_review_on, step: r.step })),
      problemPreferences: Object.fromEntries(rows("problem_preferences").map((p) => [p.problem_id, { attempted: p.attempted, bookmarked: p.bookmarked, notes: p.notes }])),
      coreItemPreferences: Object.fromEntries(rows("core_item_preferences").map((p) => [p.core_item_id, { bookmarked: p.bookmarked, needsPractice: p.needs_practice }])),
      customProblems: rows("custom_problems").map((p) => ({ id: p.id, title: p.title, topic: p.topic, difficulty: p.difficulty, description: p.description, url: p.url, archived: p.archived, origin: "custom", sourceTopicUrl: "", createdAt: p.created_at, updatedAt: p.updated_at })),
    } } });
  }
  if (url.pathname === "/__test/notes") {
    if (!fixtureIds.has(defaultId)) return send(404, {});
    const notes = JSON.parse(localSql(`select coalesce(json_agg(t),'[]') from public.markdown_notes t where user_id='${defaultId}'`));
    const links = JSON.parse(localSql(`select coalesce(json_agg(t),'[]') from public.note_problem_links t where user_id='${defaultId}'`));
    return send(200, notes.map((n) => ({ id: n.id, workspace: "fresh", title: n.title, markdown: n.markdown,
      originalFilename: n.original_filename, createdAt: n.created_at, updatedAt: n.updated_at,
      linkedProblemIds: links.filter((l) => l.note_id === n.id).map((l) => l.problem_id) })));
  }
  if (url.pathname === "/auth/v1/settings")
    return send(200, {
      external: { email: true, google: true },
      mailer_autoconfirm: false,
    });
  if (url.pathname === "/auth/v1/token") {
    if (url.searchParams.get("grant_type") === "refresh_token") {
      refreshCount++;
      const current = sessions.get(body.refresh_token);
      if (!current) return invalid("refresh_token_not_found");
      return send(200, session(current.record));
    }
    if (url.searchParams.get("grant_type") === "pkce")
      return invalid("flow_state_not_found");
    const record = users.get(body.email);
    if (body.email === "unconfirmed@example.test")
      return invalid("email_not_confirmed");
    if (!record || body.password !== record.password) return invalid();
    provision(record);
    return send(
      200,
      session(record, record.email === "refresh@example.test" ? -60 : 3600),
    );
  }
  if (url.pathname === "/auth/v1/signup") {
    let record = users.get(body.email);
    if (!record) {
      record = user(body.email);
      record.password = body.password;
      record.user_metadata.display_name =
        body.data?.display_name || "New student";
      record.email_confirmed_at = null;
      users.set(body.email, record);
    }
    return send(200, { ...publicUser(record), identities: [] });
  }
  if (url.pathname === "/auth/v1/recover") {
    if (body.email === "unavailable@example.test")
      return send(503, {
        code: "unexpected_failure",
        message: "Service unavailable",
      });
    return send(200, {});
  }
  if (url.pathname === "/auth/v1/verify") {
    const flow = flows.get(body.token_hash);
    if (!flow || flow.used || flow.type !== body.type)
      return invalid("otp_expired");
    flow.used = true;
    const record = users.get(flow.email);
    if (!record) return invalid("otp_expired");
    record.email_confirmed_at = new Date().toISOString();
    provision(record);
    return send(200, session(record));
  }
  if (url.pathname === "/auth/v1/user") {
    if (!active || active.value.expires_at <= Math.floor(Date.now() / 1000))
      return send(401, { message: "Invalid session", code: "bad_jwt" });
    if (request.method === "PUT") {
      if (body.password) active.record.password = body.password;
    }
    return send(200, publicUser(active.record));
  }
  if (url.pathname === "/auth/v1/logout") {
    if (active) {
      sessions.delete(active.value.access_token);
      sessions.delete(active.value.refresh_token);
    }
    response.writeHead(204);
    return response.end();
  }
  return send(404, { error: "Unknown test endpoint" });
});
server.listen(port, "127.0.0.1", () =>
  console.log(`Isolated Auth test service ready on 127.0.0.1:${port}`),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => {
    server.closeAllConnections();
    server.close(() => {
    for (const id of fixtureIds) localSql(`delete from auth.users where id='${id}'`);
    process.exit(0);
    });
  });
