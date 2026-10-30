import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createCloudRepository } from "@/lib/cloud/repository";
import { createCustomProblem } from "@/features/problems/custom-model";
import { newNote } from "@/features/notes/model";
import type { Database } from "@/types/database.generated";
import type { WorkspaceAction } from "@/types/workspace";

// Never accepts a hosted URL or service-role key. Real local Auth + PostgREST.
const status = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "--output", "json"],
    { stdio: ["ignore", "pipe", "pipe"] },
  ).toString(),
);
const url = new URL(status.API_URL);
if (url.hostname !== "127.0.0.1" || url.port !== "54321")
  throw new Error("LOCAL integration tests only");
const clients: SupabaseClient<Database>[] = [],
  ids: string[] = [];
const client = () =>
  createClient<Database>(url.origin, status.PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
let a: SupabaseClient<Database>, b: SupabaseClient<Database>;
beforeAll(async () => {
  for (let i = 0; i < 2; i++) {
    const c = client();
    const result = await c.auth.signUp({
      email: `phase03c-${randomUUID()}@example.test`,
      password: randomUUID() + "-Tests!",
    });
    expect(result.error).toBeNull();
    expect(result.data.session).toBeTruthy();
    ids.push(result.data.user!.id);
    clients.push(c);
  }
  [a, b] = clients;
});
afterAll(() => {
  if (!ids.length) return;
  for (const id of ids)
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Unsafe cleanup ID");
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
const repoA = () => createCloudRepository(ids[0], async () => a);
const repoB = () => createCloudRepository(ids[1], async () => b);
describe("real local cloud repository", () => {
  it("initializes an empty account idempotently and never overwrites a saved profile name", async () => {
    const r = repoA();
    const first = await r.load();
    expect(first.workspace.events).toEqual([]);
    expect(first.workspace.tasks).toEqual([]);
    expect(first.workspace.weeklyGoal).toBe(15);
    expect(first.workspace.customProblems).toEqual([]);
    expect(
      (
        await a
          .from("profiles")
          .update({ display_name: "Keep my name" })
          .eq("id", ids[0])
      ).error,
    ).toBeNull();
    await repoA().load();
    expect(
      (await a.from("profiles").select("display_name").single()).data
        ?.display_name,
    ).toBe("Keep my name");
    expect((await repoB().load()).workspace.events).toEqual([]);
  });
  it("persists reducer transitions, stable IDs, solves/undo, tasks, reviews, settings, and archive without historical loss", async () => {
    const r = repoA();
    let { workspace } = await r.load();
    const apply = async (action: WorkspaceAction) => {
      workspace = (await r.mutate(action, workspace)).workspace;
    };
    const custom = createCustomProblem({
      title: "A private question",
      topic: "Arrays",
      difficulty: "Medium",
      description: "Original",
      url: "https://example.test",
    });
    await apply({
      type: "save-custom-problem",
      problem: custom,
      date: "2026-10-28",
      initialStatus: "solved",
      quickNotes: "Quick source",
    });
    expect(workspace.customProblems[0].id).toBe(custom.id);
    expect(workspace.customProblems[0].url).toBe("https://example.test/");
    expect(workspace.events).toHaveLength(1);
    expect(workspace.revisions[0].nextReviewOn).toBe("2026-10-29");
    await apply({
      type: "complete-review",
      problemId: custom.id,
      date: "2026-10-30",
    });
    expect(workspace.revisions[0].nextReviewOn).toBe("2026-11-02");
    expect(
      (
        await r.mutate(
          { type: "complete-review", problemId: custom.id, date: "2026-10-30" },
          workspace,
        )
      ).changed,
    ).toBe(false);
    await apply({ type: "problem-bookmark", problemId: custom.id });
    await apply({
      type: "save-task",
      id: "cloud-task",
      date: "2026-10-30",
      task: {
        title: "Practice",
        category: "DSA",
        problemId: "two-sum",
        url: "",
      },
    });
    await apply({ type: "toggle-task", id: "cloud-task", date: "2026-10-30" });
    expect(workspace.events.some((e) => e.id === "task:cloud-task")).toBe(true);
    await apply({ type: "toggle-task", id: "cloud-task", date: "2026-10-30" });
    expect(workspace.revisions.some((e) => e.problemId === "two-sum")).toBe(
      false,
    );
    await apply({ type: "toggle-task", id: "cloud-task", date: "2026-10-30" });
    await apply({ type: "delete-task", id: "cloud-task" });
    expect(workspace.events.some((e) => e.id === "task:cloud-task")).toBe(true);
    await apply({
      type: "archive-custom-problem",
      problemId: custom.id,
      archived: true,
      timestamp: new Date().toISOString(),
    });
    expect(workspace.customProblems[0].archived).toBe(true);
    expect(workspace.problemPreferences[custom.id].notes).toBe("Quick source");
    await apply({
      type: "archive-custom-problem",
      problemId: custom.id,
      archived: false,
      timestamp: new Date().toISOString(),
    });
    await apply({
      type: "problem-status",
      problemId: custom.id,
      status: "attempted",
      date: "2026-10-30",
    });
    expect(workspace.revisions.some((e) => e.problemId === custom.id)).toBe(
      false,
    );
    expect(
      workspace.events.some(
        (e) => e.kind === "revision" && e.problemId === custom.id,
      ),
    ).toBe(true);
    await apply({
      type: "problem-note",
      problemId: custom.id,
      notes: "Updated quick note",
    });
    await apply({ type: "settings", displayName: "Shivam", weeklyGoal: 25 });
    const device2 = await repoA().load();
    expect(device2.workspace).toEqual(workspace);
    expect((await repoB().load()).workspace.customProblems).toHaveLength(0);
  });
  it("saves exact Markdown and many-to-many links; detects stale notes and custom metadata", async () => {
    const r = repoA();
    const initial = await r.load();
    const custom = initial.workspace.customProblems[0];
    const markdown =
      "\ufeff# Unicode 🧠\r\n\r\n```ts\r\nconst n = 1;\r\n```\r\n\r\n$x^2$\r\n| a | b |\r\n| - | - |\r\n| 1 | 2 |\r\n";
    const draft = {
      ...newNote("fresh", ["two-sum", custom.id]),
      title: "Exact source",
      markdown,
      originalFilename: "original.md",
    };
    const saved = await r.notes.save(draft);
    expect(saved).toBeTruthy();
    if (!saved) throw new Error("No server receipt");
    expect(saved.markdown).toBe(markdown);
    expect(saved.linkedProblemIds).toHaveLength(2);
    const other = repoA();
    await other.load();
    expect((await other.notes.list("fresh")).notes[0].markdown).toBe(markdown);
    const edited = await other.notes.save(
      { ...saved, title: "Newer title" },
      saved.updatedAt,
    );
    if (!edited) throw new Error("No server receipt");
    await r.load();
    await expect(
      r.notes.save({ ...saved, markdown: "# Stale draft" }, saved.updatedAt),
    ).rejects.toMatchObject({ kind: "conflict" });
    await r.load();
    const unlinked = await r.notes.save(
      { ...edited, linkedProblemIds: [custom.id] },
      edited.updatedAt,
    );
    if (!unlinked) throw new Error("No server receipt");
    expect(unlinked.updatedAt > edited.updatedAt).toBe(true);
    expect(unlinked.markdown).toBe(markdown);
    const second = await r.notes.save({
      ...newNote("fresh", [custom.id]),
      title: "Second",
      markdown: "# Second source",
    });
    expect((await r.notes.list("fresh")).notes).toHaveLength(2);
    if (!second) throw new Error("No server receipt");
    await r.notes.remove(second);
    expect((await r.notes.list("fresh")).notes).toHaveLength(1);
    const oldWorkspace = (await r.load()).workspace;
    const c2 = repoA();
    const w2 = (await c2.load()).workspace;
    await c2.mutate(
      {
        type: "save-custom-problem",
        problem: {
          ...w2.customProblems[0],
          title: "New metadata",
          updatedAt: new Date(
            Date.parse(w2.customProblems[0].updatedAt) + 1000,
          ).toISOString(),
        },
        expectedUpdatedAt: w2.customProblems[0].updatedAt,
        date: "2026-10-30",
      },
      w2,
    );
    await expect(
      r.mutate(
        { type: "problem-bookmark", problemId: custom.id },
        oldWorkspace,
      ),
    ).rejects.toMatchObject({ kind: "conflict" });
  });
  it("rolls back failed document/link and task/event/revision transactions; rejects cross-user RPC references", async () => {
    const r = repoA();
    await r.load();
    const version = r.getVersion()!;
    const foreign = createCustomProblem({
      title: "B only",
      topic: "Arrays",
      difficulty: "Easy",
      description: "",
      url: "",
    });
    const rb = repoB();
    const bw = (await rb.load()).workspace;
    await rb.mutate(
      { type: "save-custom-problem", problem: foreign, date: "2026-10-30" },
      bw,
    );
    const id = randomUUID();
    const failed = await a.rpc("workspace_save_note", {
      p_expected_version: version,
      p_note_id: id,
      p_note: {
        title: "Must roll back",
        markdown: "# Private",
        originalFilename: null,
        createdAt: new Date().toISOString(),
      },
      p_links: [foreign.id],
    });
    expect(failed.error?.code).toBe("23503");
    expect(
      (await a.from("markdown_notes").select("id").eq("id", id)).data,
    ).toEqual([]);
    expect(
      (await a.from("profiles").select("updated_at").single()).data
        ?.updated_at &&
        new Date(
          (
            await a.from("profiles").select("updated_at").single()
          ).data!.updated_at,
        ).toISOString(),
    ).toBe(version);
    const failedTask = await a.rpc("workspace_save_task", {
      p_expected_version: version,
      p_task_id: "atomic-failure",
      p_operation: "save",
      p_change: {
        task: {
          id: "atomic-failure",
          title: "Rollback",
          category: "DSA",
          problemId: "binary-search",
          url: "",
          completedOn: "2026-10-30",
        },
        event: {
          id: "task:atomic-failure",
          kind: "solve",
          date: "2026-10-30",
          problemId: "binary-search",
          label: "Rollback",
        },
        revisions: [
          {
            problemId: "binary-search",
            lastReviewedOn: null,
            nextReviewOn: "2026-10-31",
            step: 99,
          },
        ],
        removedRevisions: [],
      },
    });
    expect(failedTask.error?.code).toBe("23514");
    expect(
      (await a.from("study_tasks").select("id").eq("id", "atomic-failure"))
        .data,
    ).toEqual([]);
    expect(
      (
        await a
          .from("study_events")
          .select("id")
          .eq("id", "task:atomic-failure")
      ).data,
    ).toEqual([]);
    const anonymous = client();
    expect(
      (await anonymous.rpc("workspace_initialize", { p_display_name: "" }))
        .error,
    ).toBeTruthy();
    expect(
      (await b.from("markdown_notes").select("*").eq("user_id", ids[0])).data,
    ).toEqual([]);
  });
  it("loads more than the API row limit without duplicates, and rejects a stale concurrent write without double-counting", async () => {
    const rows = Array.from({ length: 1005 }, (_, n) => ({
      id: `bulk:${String(n).padStart(4, "0")}`,
      kind: "task",
      date: "2026-10-01",
      problem_id: null,
      label: "History",
    }));
    expect((await a.from("study_events").insert(rows)).error).toBeNull();
    const r1 = repoA(),
      r2 = repoA();
    const w1 = (await r1.load()).workspace,
      w2 = (await r2.load()).workspace;
    expect(w1.events.filter((e) => e.id.startsWith("bulk:"))).toHaveLength(
      1005,
    );
    const results = await Promise.allSettled([
      r1.mutate(
        {
          type: "problem-status",
          problemId: "binary-search",
          status: "solved",
          date: "2026-10-30",
        },
        w1,
      ),
      r2.mutate(
        {
          type: "problem-status",
          problemId: "binary-search",
          status: "solved",
          date: "2026-10-30",
        },
        w2,
      ),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(
      (
        await a
          .from("study_events")
          .select("id")
          .eq("id", "problem:binary-search")
      ).data,
    ).toHaveLength(1);
    await expect(repoA().notes.clear("fresh")).rejects.toThrow(
      "reset is unavailable",
    );
  });
  it("atomically moves a completed task between questions and rolls back an existing note edit with invalid links", async () => {
    const r = repoA();
    let { workspace } = await r.load();
    const apply = async (action: WorkspaceAction) => {
      workspace = (await r.mutate(action, workspace)).workspace;
    };
    const custom = workspace.customProblems[0];
    await apply({
      type: "save-task",
      id: "move-task",
      date: "2026-10-30",
      task: {
        title: "Move association",
        category: "DSA",
        problemId: custom.id,
        url: "",
      },
    });
    await apply({ type: "toggle-task", id: "move-task", date: "2026-10-30" });
    expect(workspace.revisions.some((v) => v.problemId === custom.id)).toBe(
      true,
    );
    await apply({
      type: "save-task",
      id: "move-task",
      date: "2026-10-30",
      task: {
        title: "New association",
        category: "DSA",
        problemId: "valid-parentheses",
        url: "",
      },
    });
    expect(workspace.revisions.some((v) => v.problemId === custom.id)).toBe(
      false,
    );
    expect(
      workspace.revisions.some((v) => v.problemId === "valid-parentheses"),
    ).toBe(true);
    expect(
      workspace.events.find((e) => e.id === "task:move-task")?.problemId,
    ).toBe("valid-parentheses");
    await apply({
      type: "problem-status",
      problemId: "valid-parentheses",
      status: "not-started",
      date: "2026-10-30",
    });
    expect(
      workspace.tasks.find((t) => t.id === "move-task")?.completedOn,
    ).toBeNull();
    expect(workspace.events.some((e) => e.id === "task:move-task")).toBe(false);
    const note = (await r.notes.list("fresh")).notes[0];
    const result = await a.rpc("workspace_save_note", {
      p_expected_version: r.getVersion()!,
      p_note_id: note.id,
      p_expected_updated_at: note.updatedAt,
      p_note: {
        title: "Invalid replacement",
        markdown: "# Must roll back",
        createdAt: note.createdAt,
        originalFilename: note.originalFilename,
      },
      p_links: ["not-a-canonical-problem"],
    });
    expect(result.error?.code).toBe("23503");
    expect((await r.notes.list("fresh")).notes[0]).toEqual(note);
  });
});
