// Additive upgrade verification on the hard-coded isolated local stack only.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { localSql } from "../support/local-database.mjs";
import { publishedCoreIds } from "../../scripts/core-catalog.mjs";

const migration = "20261103124706_core_concept_preferences.sql";
const source = readFileSync(
  new URL(`../../supabase/migrations/${migration}`, import.meta.url),
  "utf8",
);
const id = randomUUID();
const custom = `custom:${randomUUID()}`;
const note = randomUUID();
const oldTables = [
  "profiles",
  "user_settings",
  "curated_problem_ids",
  "custom_problems",
  "problem_preferences",
  "study_tasks",
  "study_events",
  "revision_records",
  "markdown_notes",
  "note_problem_links",
];
function fingerprint() {
  return oldTables.map((table) =>
    localSql(
      `select md5(coalesce(string_agg(row_to_json(t)::text,E'\n' order by row_to_json(t)::text),'')) from public.${table} t;`,
    ),
  );
}
const security = () =>
  localSql(`select md5(string_agg(row_to_json(t)::text,E'\n' order by row_to_json(t)::text)) from (
  select schemaname,tablename,policyname,roles::text,cmd,qual,with_check from pg_policies where schemaname='public' and tablename not like 'core_%'
) t;`);
if (process.argv.includes("--apply")) {
  const pending = localSql(
    "select version from supabase_migrations.schema_migrations order by version",
  );
  assert(
    !pending.includes(migration.split("_")[0]),
    "Upgrade proof must run before the new migration is applied",
  );
  try {
    // Synthetic existing account, with every private old table represented.
    localSql(`insert into auth.users(id,email) values ('${id}','migration-${id}@example.test');
      begin; set local role authenticated; set local request.jwt.claims='{"sub":"${id}","role":"authenticated"}';
      select public.workspace_initialize('Preserve');
      insert into public.custom_problems(id,title,topic,difficulty,archived) values ('${custom}','Retained custom','Arrays','Easy',true);
      insert into public.problem_preferences(problem_id,attempted,bookmarked,notes) values ('${custom}',true,true,'Original quick note');
      insert into public.study_tasks(id,title,category,problem_id,completed_on) values ('migration-task','Preserve task','DSA','${custom}','2026-11-01');
      insert into public.study_events(id,kind,date,problem_id,label) values ('task:migration-task','solve','2026-11-01','${custom}','Preserve solve'),('revision:fixture','revision','2026-11-02','${custom}','Preserve review');
      insert into public.revision_records(problem_id,last_reviewed_on,next_review_on,step) values ('${custom}','2026-11-02','2026-11-05',1);
      insert into public.markdown_notes(id,title,markdown,original_filename) values ('${note}','Preserve source',E'# Exact source\r\n\r\nOriginal 🧠','original.md');
      insert into public.note_problem_links(note_id,problem_id) values ('${note}','${custom}'); commit;`);
    const before = fingerprint(),
      policies = security();
    execFileSync(
      process.execPath,
      ["node_modules/supabase/dist/supabase.js", "migration", "up", "--local"],
      { stdio: "inherit" },
    );
    assert.deepEqual(
      fingerprint(),
      before,
      "All ten existing tables remain byte-for-byte unchanged",
    );
    assert.equal(security(), policies, "Existing policies remain unchanged");
    console.log(
      "PASS: additive upgrade preserves all 10 old table contents, including exact Markdown, archived custom references, tasks, solve/review history, notes links and existing policies.",
    );
  } finally {
    localSql(`delete from auth.users where id='${id}';`);
  }
}
const seed = source.match(
  /insert into public\.core_study_item_ids\(id\) values[\s\S]+?on conflict \(id\) do nothing;/,
)?.[0];
assert(seed, "Additive seed is required");
const actual = localSql(
  `begin; ${seed} ${seed} select json_agg(id order by id) from public.core_study_item_ids; rollback;`,
)
  .split("\n")
  .find((line) => line.startsWith("["));
const ids = JSON.parse(actual);
publishedCoreIds.forEach((coreId) => assert(ids.includes(coreId)));
assert.equal(new Set(ids).size, ids.length);
console.log(
  `PASS: idempotent seed retains ${ids.length} unique registry IDs; all ${publishedCoreIds.length} published IDs present. No reset or hosted access.`,
);
