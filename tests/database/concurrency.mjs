// LOCAL Docker PostgreSQL only. No remote URL, credentials or service-role client.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
const container = "supabase_db_grindboard-phase03b";
function query(sql) {
  const child = spawn(
    "docker",
    [
      process.platform === "win32"
        ? "--host=npipe:////./pipe/docker_engine"
        : "--host=unix:///var/run/docker.sock",
      "exec",
      "-i",
      container,
      "psql",
      "-X",
      "-qAt",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-v",
      "VERBOSITY=sqlstate",
    ],
    { stdio: ["pipe", "pipe", "pipe"] },
  );
  let stdout = "",
    stderr = "",
    readyResolve,
    readyReject;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  // The readiness promise is used only when an explicit lock marker is requested.
  ready.catch(() => {});
  child.stdout.on("data", (data) => {
    stdout += data;
    if (stdout.includes("LOCKED")) readyResolve();
  });
  child.stderr.on("data", (data) => {
    stderr += data;
  });
  const done = new Promise((resolve, reject) => {
    child.on("error", (error) => {
      readyReject(error);
      reject(error);
    });
    child.on("close", (code) => {
      readyReject(new Error("Transaction ended before lock marker"));
      resolve({ code, stdout, stderr });
    });
  });
  child.stdin.end(sql);
  return { ready, done };
}
async function success(sql) {
  const result = await query(sql).done;
  assert.equal(result.code, 0, result.stderr);
  return result.stdout.trim();
}
const owners = [randomUUID(), randomUUID()];
const context = (id) =>
  `set local role authenticated; set local request.jwt.claims='{"sub":"${id}","role":"authenticated"}';`;
const question = (n) =>
  `custom:00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
async function race(first, second) {
  const holding = query(first);
  await holding.ready;
  const competing = query(second);
  assert.equal((await holding.done).code, 0, "first transaction commits");
  const result = await competing.done;
  assert.notEqual(
    result.code,
    0,
    "concurrent conflicting transaction must fail",
  );
  assert.match(
    result.stderr,
    /23514/,
    "database constraint, not a UI guard, rejects the race",
  );
}
try {
  await success(
    `insert into auth.users(id,email) values ${owners.map((id, i) => `('${id}','race-${id}-${i}@example.test')`).join(",")};`,
  );
  for (const id of owners)
    await success(
      `begin; ${context(id)} insert into public.profiles default values; commit;`,
    );
  for (const isolation of ["repeatable read", "serializable"]) {
    for (const statement of [
      `insert into public.custom_problems(id,title,topic,difficulty) values ('${question(1000)}','Isolation fixture','Arrays','Easy')`,
      `insert into public.study_events(id,kind,date,problem_id,label) values ('isolation-fixture','solve','2026-10-30','two-sum','Isolation fixture')`,
      `insert into public.revision_records(problem_id,next_review_on) values ('two-sum','2026-10-31')`,
    ]) {
      const denied = await query(
        `begin isolation level ${isolation}; ${context(owners[0])} ${statement}; commit;`,
      ).done;
      assert.notEqual(
        denied.code,
        0,
        "unsupported snapshot isolation fails closed",
      );
      assert.match(
        denied.stderr,
        /25001/,
        "write protocol is enforced explicitly",
      );
    }
  }
  await success(`begin; ${context(owners[0])} insert into public.custom_problems(id,title,topic,difficulty)
    select 'custom:00000000-0000-4000-8000-'||lpad(to_hex(n),12,'0'),'Race fixture','Arrays','Easy' from generate_series(1,999) n; commit;`);
  await race(
    `begin; ${context(owners[0])} insert into public.custom_problems(id,title,topic,difficulty) values ('${question(1000)}','Last slot','Arrays','Easy'); select 'LOCKED'; select pg_sleep(0.7); commit;`,
    `begin; ${context(owners[0])} insert into public.custom_problems(id,title,topic,difficulty) values ('${question(1001)}','Overflow','Arrays','Easy'); commit;`,
  );
  assert.equal(
    await success(
      `begin; ${context(owners[0])} select count(*) from public.custom_problems; commit;`,
    ),
    "1000",
  );
  await success(
    `begin; ${context(owners[1])} insert into public.study_events(id,kind,date,problem_id,label) values ('problem:two-sum','solve','2026-10-30','two-sum','Solve'); commit;`,
  );
  await race(
    `begin; ${context(owners[1])} insert into public.revision_records(problem_id,next_review_on) values ('two-sum','2026-10-31'); select 'LOCKED'; select pg_sleep(0.7); commit;`,
    `begin; ${context(owners[1])} delete from public.study_events where id='problem:two-sum'; commit;`,
  );
  await success(
    `begin; ${context(owners[1])} delete from public.revision_records; commit;`,
  );
  await race(
    `begin; ${context(owners[1])} delete from public.study_events where id='problem:two-sum'; select 'LOCKED'; select pg_sleep(0.7); commit;`,
    `begin; ${context(owners[1])} insert into public.revision_records(problem_id,next_review_on) values ('two-sum','2026-10-31'); commit;`,
  );
  const coreOwner = owners[1];
  let coreVersion = await success(`begin; ${context(coreOwner)} select updated_at::text from public.profiles; commit;`);
  const holding = query(`begin; ${context(coreOwner)} select public.workspace_save_core_preference('${coreVersion}','core:os:process-thread',true,false); select 'LOCKED'; select pg_sleep(0.7); commit;`);
  await holding.ready;
  const competing = query(`begin; ${context(coreOwner)} select public.workspace_save_core_preference('${coreVersion}','core:os:process-thread',false,true); commit;`);
  assert.equal((await holding.done).code, 0);
  const conflict = await competing.done;
  assert.notEqual(conflict.code, 0); assert.match(conflict.stderr, /PT409/);
  assert.equal(await success(`begin; ${context(coreOwner)} select bookmarked and not needs_practice from public.core_item_preferences; commit;`), "t");
  coreVersion = await success(`begin; ${context(coreOwner)} select updated_at::text from public.profiles; commit;`);
  const direct = query(`begin; ${context(coreOwner)} update public.core_item_preferences set needs_practice=true; select 'LOCKED'; select pg_sleep(0.7); commit;`);
  await direct.ready;
  const staleRpc = query(`begin; ${context(coreOwner)} select public.workspace_save_core_preference('${coreVersion}','core:os:process-thread',false,false); commit;`);
  assert.equal((await direct.done).code, 0);
  const stale = await staleRpc.done; assert.notEqual(stale.code, 0); assert.match(stale.stderr, /PT409/);
  console.log("PASS: five authenticated concurrency races (including Core RPC/RPC and direct-DML/RPC) and six non-default-isolation rejection checks.");
} finally {
  // Only these newly created synthetic local users; never pre-existing accounts.
  await success(
    `delete from auth.users where id in (${owners.map((id) => `'${id}'`).join(",")});`,
  );
}
