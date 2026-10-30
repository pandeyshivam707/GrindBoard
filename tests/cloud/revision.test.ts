import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createCloudRepository } from "@/lib/cloud/repository";
import { revisionOverview } from "@/features/revision/selectors";
import { createCustomProblem } from "@/features/problems/custom-model";
import type { Database } from "@/types/database.generated";

const status = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "--output", "json"],
    { stdio: ["ignore", "pipe", "pipe"] },
  ).toString(),
);
const origin = new URL(status.API_URL);
if (origin.hostname !== "127.0.0.1" || origin.port !== "54321")
  throw new Error(
    "Revision integration tests require isolated LOCAL Supabase.",
  );
const ids: string[] = [];
const clients: SupabaseClient<Database>[] = [];
beforeAll(async () => {
  for (let i = 0; i < 2; i++) {
    const client = createClient<Database>(
      origin.origin,
      status.PUBLISHABLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const result = await client.auth.signUp({
      email: `phase04-${randomUUID()}@example.test`,
      password: `${randomUUID()}-Tests!`,
    });
    if (result.error) throw new Error("Isolated local test signup failed");
    expect(result.data.session).toBeTruthy();
    ids.push(result.data.user!.id);
    clients.push(client);
  }
});
afterAll(() => {
  if (!ids.length) return;
  for (const id of ids)
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Unsafe test cleanup ID");
  // Only accounts created above; never fixtures, existing accounts, or a hosted DB.
  execFileSync(
    "docker",
    [
      "--host=unix:///var/run/docker.sock",
      "exec",
      "-i",
      "supabase_db_grindboard-phase03b",
      "psql",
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
});
const repo = (index = 0) =>
  createCloudRepository(ids[index], async () => clients[index]);

describe("Phase 04 real local Auth/PostgREST/transactional review contract", () => {
  it("records the existing RPC atomically, rejects a stale competing review, and persists exactly one event", async () => {
    const first = repo();
    let { workspace } = await first.load();
    workspace = (
      await first.mutate(
        {
          type: "problem-status",
          problemId: "two-sum",
          status: "solved",
          date: "2026-10-28",
        },
        workspace,
      )
    ).workspace;
    const otherBrowser = repo();
    const stale = await otherBrowser.load();
    const saved = await first.mutate(
      { type: "complete-review", problemId: "two-sum", date: "2026-10-30" },
      workspace,
    );
    expect(saved.changed).toBe(true);
    expect(saved.workspace.revisions[0]).toMatchObject({
      step: 1,
      lastReviewedOn: "2026-10-30",
      nextReviewOn: "2026-11-02",
    });
    await expect(
      otherBrowser.mutate(
        { type: "complete-review", problemId: "two-sum", date: "2026-10-30" },
        stale.workspace,
      ),
    ).rejects.toMatchObject({ kind: "conflict" });
    const reloaded = await repo().load();
    expect(
      reloaded.workspace.events.filter((event) => event.kind === "revision"),
    ).toHaveLength(1);
    expect(reloaded.workspace.revisions).toEqual(saved.workspace.revisions);
    expect(revisionOverview(reloaded.workspace, "2026-10-30")).toMatchObject({
      dueToday: 0,
      overdue: 0,
      completedToday: 1,
    });
    expect(
      (
        await first.mutate(
          { type: "complete-review", problemId: "two-sum", date: "2026-10-30" },
          saved.workspace,
        )
      ).changed,
    ).toBe(false);
  });
  it("does not complete a future review and preserves the whole transaction on invalid review data", async () => {
    const repository = repo();
    const before = await repository.load();
    expect(
      (
        await repository.mutate(
          { type: "complete-review", problemId: "two-sum", date: "2026-10-31" },
          before.workspace,
        )
      ).changed,
    ).toBe(false);
    const invalid = await clients[0].rpc("workspace_complete_review", {
      p_expected_version: before.version,
      p_problem_id: "two-sum",
      p_event: {
        id: "revision:two-sum:2026-11-02",
        kind: "revision",
        date: "2026-11-02",
        problemId: "two-sum",
        label: "Two Sum",
      },
      p_revision: {
        problemId: "two-sum",
        lastReviewedOn: "2026-11-02",
        nextReviewOn: "2026-11-01",
        step: 2,
      },
    });
    expect(invalid.error).not.toBeNull();
    const after = await repo().load();
    expect(after.workspace).toEqual(before.workspace);
    expect(after.version).toBe(before.version);
  });
  it("keeps archived custom revisions valid while denying all cross-account reads and review attempts", async () => {
    const owner = repo();
    let { workspace } = await owner.load();
    const custom = createCustomProblem({
      title: "Private recall",
      topic: "Arrays",
      difficulty: "Medium",
      description: "Original private question",
      url: "",
    });
    workspace = (
      await owner.mutate(
        {
          type: "save-custom-problem",
          problem: custom,
          initialStatus: "solved",
          date: "2026-10-28",
        },
        workspace,
      )
    ).workspace;
    workspace = (
      await owner.mutate(
        {
          type: "archive-custom-problem",
          problemId: custom.id,
          archived: true,
          timestamp: new Date().toISOString(),
        },
        workspace,
      )
    ).workspace;
    expect(revisionOverview(workspace, "2026-10-30").queue[0]).toMatchObject({
      archived: true,
      problem: { id: custom.id },
    });
    const saved = await owner.mutate(
      { type: "complete-review", problemId: custom.id, date: "2026-10-30" },
      workspace,
    );
    expect(
      saved.workspace.events.some(
        (event) => event.id === `revision:${custom.id}:2026-10-30`,
      ),
    ).toBe(true);
    const other = await repo(1).load();
    expect(other.workspace.events).toEqual([]);
    for (const table of [
      "study_events",
      "revision_records",
      "custom_problems",
    ] as const) {
      const result = await clients[1]
        .from(table)
        .select("*")
        .eq("user_id", ids[0]);
      expect(result.error).toBeNull();
      expect(result.data).toEqual([]);
    }
    const denied = await clients[1].rpc("workspace_complete_review", {
      p_expected_version: other.version,
      p_problem_id: custom.id,
      p_event: {
        id: `revision:${custom.id}:2026-10-30`,
        kind: "revision",
        date: "2026-10-30",
        problemId: custom.id,
        label: "Private recall",
      },
      p_revision: {
        problemId: custom.id,
        lastReviewedOn: "2026-10-30",
        nextReviewOn: "2026-11-02",
        step: 1,
      },
    });
    expect(denied.error).not.toBeNull();
    expect((await repo(1).load()).workspace.events).toEqual([]);
  });
});
