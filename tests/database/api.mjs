// Real LOCAL Supabase Auth + PostgREST. Never uses a service-role client.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
const executable = process.execPath;
const status = JSON.parse(
  execFileSync(
    executable,
    ["node_modules/supabase/dist/supabase.js", "status", "--output", "json"],
    {
      stdio: ["ignore", "pipe", "pipe"],
    },
  ).toString(),
);
const url = new URL(status.API_URL);
assert(
  ["127.0.0.1", "localhost"].includes(url.hostname) && url.port === "54321",
  "API tests must target the isolated local stack",
);
const key = status.ANON_KEY;
assert(key, "Local anonymous API key is required");
const client = () =>
  createClient(url.origin, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(10000) }),
    },
  });
const ids = [];
const a = client(),
  b = client(),
  anon = client();
let checks = 0;
function ok(result, label) {
  assert.equal(
    result.error,
    null,
    `${label}: ${result.error?.code ?? ""} ${result.error?.message ?? ""}`,
  );
  checks++;
  return result.data;
}
function denied(result, label, code) {
  assert(result.error, label);
  if (code) assert.equal(result.error.code, code, label);
  checks++;
}
const custom = `custom:${randomUUID()}`,
  note = randomUUID();
try {
  assert.equal(
    (
      await fetch(url.origin + "/auth/v1/health", {
        headers: { apikey: key },
        signal: AbortSignal.timeout(10000),
      })
    ).status,
    200,
    "actual Auth health must pass independently of container probe",
  );
  checks++;
  for (const account of [a, b]) {
    const result = await account.auth.signUp({
      email: `database-api-${randomUUID()}@example.test`,
      password: randomUUID() + "-Local-Test!",
    });
    assert.equal(result.error, null, "local signup must succeed");
    if (result.data.user) ids.push(result.data.user.id);
    assert(
      result.data.session,
      "local test Auth must auto-confirm; never enable this on the hosted project",
    );
    ok(
      await account.from("profiles").insert({ display_name: "API test" }),
      "own profile",
    );
    ok(
      await account.from("user_settings").insert({ weekly_goal: 15 }),
      "own settings",
    );
  }
  ok(
    await a.from("custom_problems").insert({
      id: custom,
      title: "API question",
      topic: "Arrays",
      difficulty: "Easy",
    }),
    "A creates custom question",
  );
  ok(
    await a
      .from("problem_preferences")
      .insert({ problem_id: custom, bookmarked: true, notes: "Private A" }),
    "A creates quick notes",
  );
  ok(
    await a.from("study_tasks").insert({
      id: "task-api",
      title: "Practice",
      category: "DSA",
      problem_id: custom,
    }),
    "A creates task",
  );
  ok(
    await a.from("study_events").insert({
      id: "task:task-api",
      kind: "solve",
      date: "2026-10-30",
      problem_id: custom,
      label: "Practice",
    }),
    "A creates solve",
  );
  ok(
    await a
      .from("revision_records")
      .insert({ problem_id: custom, next_review_on: "2026-10-31", step: 0 }),
    "A creates revision",
  );
  const source = "\ufeff# Original\r\n\r\n```ts\r\nconst n = 1;\r\n```";
  ok(
    await a.from("markdown_notes").insert({
      id: note,
      title: "Source",
      markdown: source,
      original_filename: "source.md",
    }),
    "A creates original source",
  );
  ok(
    await a.from("note_problem_links").insert([
      { note_id: note, problem_id: custom },
      { note_id: note, problem_id: "two-sum" },
    ]),
    "A links custom and curated questions",
  );
  assert.equal(
    ok(
      await a.from("markdown_notes").select("markdown").eq("id", note).single(),
      "A reads own source",
    ).markdown,
    source,
  );
  checks++;
  for (const table of [
    "custom_problems",
    "problem_preferences",
    "study_tasks",
    "study_events",
    "revision_records",
    "markdown_notes",
    "note_problem_links",
  ]) {
    assert.deepEqual(
      ok(await b.from(table).select("*"), `B cannot enumerate ${table}`),
      [],
    );
    checks++;
    denied(await anon.from(table).select("*"), `anonymous ${table}`, "42501");
  }
  assert.equal(
    ok(await b.from("profiles").select("id"), "B only sees B profile").length,
    1,
  );
  checks++;
  assert.deepEqual(
    ok(
      await b.from("markdown_notes").select("*").eq("id", note),
      "B knows A note UUID",
    ),
    [],
  );
  checks++;
  assert.deepEqual(
    ok(
      await b
        .from("markdown_notes")
        .update({ title: "Stolen" })
        .eq("id", note)
        .select("id"),
      "B cannot update A note",
    ),
    [],
  );
  checks++;
  assert.deepEqual(
    ok(
      await b.from("markdown_notes").delete().eq("id", note).select("id"),
      "B cannot delete A note",
    ),
    [],
  );
  checks++;
  denied(
    await b
      .from("problem_preferences")
      .insert({ user_id: ids[0], problem_id: "two-sum" }),
    "foreign owner insert",
    "42501",
  );
  const bNote = randomUUID();
  ok(
    await b
      .from("markdown_notes")
      .insert({ id: bNote, title: "B source", markdown: "# B" }),
    "B creates own source",
  );
  denied(
    await b.from("markdown_notes").update({ user_id: ids[0] }).eq("id", bNote),
    "owner reassignment",
    "42501",
  );
  denied(
    await b
      .from("note_problem_links")
      .insert({ note_id: note, problem_id: "two-sum" }),
    "foreign note association",
    "23503",
  );
  denied(
    await b
      .from("note_problem_links")
      .insert({ note_id: bNote, problem_id: custom }),
    "foreign custom association",
    "23503",
  );
  denied(
    await b.from("study_events").insert({
      id: "stolen",
      kind: "solve",
      date: "2026-10-30",
      problem_id: custom,
      label: "Stolen",
    }),
    "foreign solve reference",
    "23503",
  );
  denied(
    await b.from("curated_problem_ids").insert({ id: "invented" }),
    "immutable shared registry",
    "42501",
  );
  ok(
    await a.from("custom_problems").update({ archived: true }).eq("id", custom),
    "archive with links and solve history",
  );
  assert.equal(
    ok(await a.from("note_problem_links").select("*"), "links retained").length,
    2,
  );
  checks++;
  denied(
    await a.from("custom_problems").delete().eq("id", custom),
    "no permanent question deletion",
    "42501",
  );
  ok(
    await a
      .from("note_problem_links")
      .delete()
      .eq("note_id", note)
      .eq("problem_id", custom),
    "unlink only association",
  );
  assert.equal(
    ok(
      await a.from("markdown_notes").select("markdown").eq("id", note).single(),
      "note retained after unlink",
    ).markdown,
    source,
  );
  checks++;
  const coreId = "core:os:process-thread";
  const accountVersion = () => a.from("profiles").select("updated_at").single();
  const version = ok(await accountVersion(), "Core account version").updated_at;
  ok(await a.rpc("workspace_save_core_preference", { p_expected_version: version, p_core_item_id: coreId, p_bookmarked: true, p_needs_practice: true }), "Core owner RPC");
  const preference = ok(await a.from("core_item_preferences").select("bookmarked,needs_practice").single(), "read own Core flags");
  assert.deepEqual(preference, { bookmarked: true, needs_practice: true }); checks++;
  assert.deepEqual(ok(await b.from("core_item_preferences").select("*").eq("user_id", ids[0]), "Core cross-user filtered read"), []); checks++;
  assert.deepEqual(ok(await b.from("core_item_preferences").delete().eq("user_id", ids[0]).select(), "Core cross-user deletion filtered"), []); checks++;
  denied(await b.from("core_item_preferences").insert({ user_id: ids[0], core_item_id: coreId }), "Core forged owner", "42501");
  denied(await anon.from("core_item_preferences").select("*"), "Core anonymous read", "42501");
  denied(await a.from("core_item_preferences").update({ user_id: ids[1] }).eq("core_item_id", coreId), "Core owner reassignment", "42501");
  denied(await a.from("core_study_item_ids").insert({ id: "core:os:forged" }), "Core registry immutable", "42501");
  denied(await a.rpc("workspace_save_core_preference", { p_expected_version: version, p_core_item_id: coreId, p_bookmarked: false, p_needs_practice: false }), "Core stale version", "PT409");
  const freshVersion = ok(await accountVersion(), "Core advanced watermark").updated_at;
  assert.notEqual(freshVersion, version); checks++;
  denied(await a.rpc("workspace_save_core_preference", { p_expected_version: freshVersion, p_core_item_id: "core:os:unknown", p_bookmarked: true, p_needs_practice: false }), "unknown Core reference", "23503");
  ok(await a.from("core_item_preferences").update({ bookmarked: false }).eq("core_item_id", coreId), "direct owned Core update");
  assert.notEqual(ok(await accountVersion(), "direct Core watermark").updated_at, freshVersion); checks++;
  console.log(
    `PASS: ${checks} real local Auth/PostgREST checks; ordinary authenticated and anonymous clients, no privileged RLS bypass.`,
  );
} finally {
  // Fixture lifecycle only. All data/security checks above use normal client roles.
  // Exact synthetic users in the CLI-named LOCAL Docker database, never a remote URL.
  if (ids.length)
    execFileSync(
      "docker",
      [
        process.platform === "win32"
          ? "--host=npipe:////./pipe/docker_engine"
          : "--host=unix:///var/run/docker.sock",
        "exec",
        "-i",
        "supabase_db_grindboard-phase03b",
        "psql",
        "-X",
        "-q",
        "-U",
        "postgres",
        "-d",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
      ],
      {
        input: `delete from auth.users where id in (${ids.map((id) => `'${id}'`).join(",")});`,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
}
