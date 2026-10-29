import { describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { PROBLEMS, TOPICS } from "@/data/problems";
import { createAppData, createWorkspace } from "@/data/workspaces";
import { workspaceReducer, appReducer } from "@/features/workspace/reducer";
import {
  createLocalRepository,
  STORAGE_KEY,
  RECOVERY_KEY,
} from "@/lib/storage/repository";
import { parseStoredData } from "@/lib/storage/schema";
import { dashboardStats, topicProgress } from "@/lib/calculations/dashboard";
import {
  getProblem,
  workspaceProblems,
  workspaceTopics,
  problemLabel,
} from "./catalog";
import { createCustomProblem, customFieldsSchema } from "./custom-model";
import {
  filterProblems,
  problemStatus,
  type ProblemFilters,
} from "./selectors";
import { createNotesRepository } from "@/lib/storage/notes-repository";
import { newNote } from "@/features/notes/model";
import { indexStudyNotes } from "@/features/notes/selectors";
import { createNotesStore } from "@/features/notes/store";
import type { Workspace, ProblemStatus } from "@/types/workspace";

const date = "2026-10-29";
const fields = {
  title: "My map question",
  topic: "Arrays",
  difficulty: "Medium" as const,
  description: "A personal exercise.",
  url: "",
};
const custom = () => createCustomProblem(fields, "2026-10-29T10:00:00.000Z");
function add(
  workspace: Workspace,
  problem = custom(),
  initialStatus: ProblemStatus = "not-started",
) {
  return workspaceReducer(workspace, {
    type: "save-custom-problem",
    problem,
    date,
    initialStatus,
    quickNotes: "Old quick reminders",
  });
}
const filters: ProblemFilters = {
  query: "",
  topic: "",
  difficulty: "",
  status: "",
  bookmarked: false,
  sort: "catalog",
  origin: "all",
};

describe("personal catalog and shared tracking", () => {
  it("keeps 370 curated IDs/metadata and taxonomy unchanged while adding globally namespaced IDs", () => {
    const before = JSON.stringify(PROBLEMS),
      topics = JSON.stringify(TOPICS);
    const a = custom(),
      b = custom();
    expect(a.id).toMatch(/^custom:[0-9a-f-]{36}$/);
    expect(b.id).not.toBe(a.id);
    const workspace = add(createWorkspace("fresh", date), a);
    expect(workspaceProblems(workspace)).toHaveLength(371);
    expect(PROBLEMS).toHaveLength(370);
    expect(JSON.stringify(PROBLEMS)).toBe(before);
    expect(JSON.stringify(TOPICS)).toBe(topics);
  });
  it("validates field lengths, required topics and HTTP(S) URLs without generating links", () => {
    expect(custom().url).toBe("");
    for (const change of [
      { title: "" },
      { topic: "" },
      { title: "x".repeat(121) },
      { topic: "x".repeat(61) },
      { description: "x".repeat(1201) },
      { url: "javascript:alert(1)" },
      { url: "file:///tmp/x" },
      { url: "https://user:secret@example.com" },
    ])
      expect(
        customFieldsSchema.safeParse({ ...fields, ...change }).success,
      ).toBe(false);
  });
  it("rejects duplicate IDs and curated edits, and preserves IDs/references when metadata changes", () => {
    const problem = custom();
    let workspace = add(createWorkspace("fresh", date), problem, "solved");
    expect(add(workspace, problem)).toBe(workspace);
    expect(add(workspace, { ...problem, id: "two-sum" })).toBe(workspace);
    const original = workspace;
    workspace = workspaceReducer(workspace, {
      type: "save-custom-problem",
      problem: {
        ...problem,
        title: "Renamed question",
        topic: "My custom topic",
        updatedAt: "2026-10-29T10:00:00.001Z",
      },
      expectedUpdatedAt: problem.updatedAt,
      date,
    });
    expect(workspace.customProblems[0].id).toBe(problem.id);
    expect(workspace.events).toEqual(original.events);
    expect(workspace.revisions).toEqual(original.revisions);
    expect(workspace.problemPreferences).toEqual(original.problemPreferences);
    expect(
      workspaceTopics(workspace).some((t) => t.name === "My custom topic"),
    ).toBe(true);
    expect(PROBLEMS.some((p) => p.topic === "My custom topic")).toBe(false);
    expect(
      workspaceReducer(workspace, {
        type: "save-custom-problem",
        problem,
        expectedUpdatedAt: problem.updatedAt,
        date,
      }),
    ).toBe(workspace);
  });
  it("separates curated, personal and overall counts and uses the same solve event/review schedule", () => {
    const problem = custom();
    let workspace = add(createWorkspace("fresh", date), problem, "solved");
    expect(dashboardStats(workspace, date)).toMatchObject({
      solved: 1,
      total: 371,
      curatedSolved: 0,
      curatedTotal: 370,
      personalSolved: 1,
      personalTotal: 1,
      weeklySolved: 1,
      current: 1,
    });
    expect(workspace.revisions[0]).toMatchObject({
      problemId: problem.id,
      nextReviewOn: "2026-10-30",
      step: 0,
    });
    workspace = workspaceReducer(workspace, {
      type: "problem-status",
      problemId: "two-sum",
      status: "solved",
      date,
    });
    expect(dashboardStats(workspace, date)).toMatchObject({
      solved: 2,
      total: 371,
      curatedSolved: 1,
      personalSolved: 1,
      weeklySolved: 2,
    });
    expect(
      topicProgress(workspace, date).reduce((n, t) => n + t.solved, 0),
    ).toBe(2);
  });
  it("supports attempted/bookmark/quick notes and combined filters for custom questions", () => {
    const problem = custom();
    let workspace = add(createWorkspace("fresh", date), problem, "attempted");
    workspace = workspaceReducer(workspace, {
      type: "problem-bookmark",
      problemId: problem.id,
    });
    expect(problemStatus(workspace, problem.id, date)).toBe("attempted");
    expect(dashboardStats(workspace, date).solved).toBe(0);
    expect(
      filterProblems(
        workspace,
        {
          ...filters,
          origin: "custom",
          status: "attempted",
          bookmarked: true,
          query: "personal exercise",
          topic: "Arrays",
          difficulty: "Medium",
        },
        date,
      ).map((p) => p.id),
    ).toEqual([problem.id]);
    expect(workspace.problemPreferences[problem.id].notes).toBe(
      "Old quick reminders",
    );
    expect(
      filterProblems(workspace, { ...filters, origin: "curated" }, date),
    ).toHaveLength(370);
  });
  it("linked tasks, duplicate solves, undo and reviews work identically for custom IDs", () => {
    const problem = custom();
    let workspace = add(createWorkspace("fresh", date), problem);
    workspace = workspaceReducer(workspace, {
      type: "save-task",
      id: "task",
      date,
      task: {
        title: "Practice my question",
        category: "DSA",
        problemId: problem.id,
        url: "",
      },
    });
    workspace = workspaceReducer(workspace, {
      type: "toggle-task",
      id: "task",
      date,
    });
    expect(problemStatus(workspace, problem.id, date)).toBe("solved");
    expect(
      workspaceReducer(workspace, {
        type: "problem-status",
        problemId: problem.id,
        status: "solved",
        date,
      }),
    ).toBe(workspace);
    workspace = workspaceReducer(workspace, {
      type: "complete-review",
      problemId: problem.id,
      date: "2026-10-30",
    });
    expect(workspace.revisions[0].nextReviewOn).toBe("2026-11-02");
    workspace = workspaceReducer(workspace, {
      type: "toggle-task",
      id: "task",
      date,
    });
    expect(problemStatus(workspace, problem.id, date)).toBe("not-started");
    expect(workspace.revisions).toHaveLength(0);
    expect(workspace.events.some((e) => e.kind === "revision")).toBe(true);
  });
  it("archives/restores without erasing history, tasks, notes, references or earned progress", () => {
    const problem = custom();
    let workspace = add(createWorkspace("fresh", date), problem, "solved");
    const before = workspace;
    workspace = workspaceReducer(workspace, {
      type: "archive-custom-problem",
      problemId: problem.id,
      archived: true,
      timestamp: "2026-10-30T10:00:00.000Z",
    });
    expect(workspaceProblems(workspace)).toHaveLength(370);
    expect(getProblem(workspace, problem.id)).toBeDefined();
    expect(
      filterProblems(workspace, { ...filters, origin: "archived" }, date),
    ).toHaveLength(1);
    expect(dashboardStats(workspace, date)).toEqual(
      dashboardStats(before, date),
    );
    expect(workspace.events).toBe(before.events);
    expect(workspace.tasks).toBe(before.tasks);
    expect(workspace.revisions).toBe(before.revisions);
    expect(workspace.problemPreferences).toBe(before.problemPreferences);
    expect(problemLabel(workspace, problem.id)).toContain("archived");
    workspace = workspaceReducer(workspace, {
      type: "archive-custom-problem",
      problemId: problem.id,
      archived: false,
      timestamp: "2026-10-31T10:00:00.000Z",
    });
    expect(workspaceProblems(workspace)).toHaveLength(371);
    expect(workspace.customProblems[0].id).toBe(problem.id);
  });
  it("persists custom questions and tracking through the v2 schema and rejects dangling/cross-workspace references", () => {
    const problem = custom();
    const data = createAppData(date);
    data.workspaces.fresh = add(data.workspaces.fresh, problem, "solved");
    expect(parseStoredData(JSON.stringify(data))).toEqual(data);
    const duplicate = structuredClone(data);
    duplicate.workspaces.fresh.customProblems.push(problem);
    expect(parseStoredData(JSON.stringify(duplicate))).toBeNull();
    const cross = structuredClone(data);
    cross.workspaces.demo.events.push({
      id: "cross",
      kind: "solve",
      date,
      problemId: problem.id,
      label: "Unknown here",
    });
    expect(parseStoredData(JSON.stringify(cross))).toBeNull();
    const orphan = structuredClone(data);
    orphan.workspaces.fresh.customProblems = [];
    expect(parseStoredData(JSON.stringify(orphan))).toBeNull();
    const reset = appReducer(data, {
      type: "reset-workspace",
      mode: "fresh",
      date,
    });
    expect(reset.workspaces.fresh.customProblems).toEqual([]);
    expect(reset.workspaces.demo).toBe(data.workspaces.demo);
  });
  it("migrates real pre-custom v1 payloads without rewriting original storage or losing any history", () => {
    const current = createAppData(date);
    const omit = (workspace: Workspace) => {
      const { customProblems, ...old } = workspace;
      expect(customProblems).toEqual([]);
      return old;
    };
    const legacy = {
      ...current,
      version: 1,
      workspaces: {
        fresh: omit(current.workspaces.fresh),
        demo: omit(current.workspaces.demo),
      },
    };
    const encoded = JSON.stringify(legacy),
      values = new Map([[STORAGE_KEY, encoded]]);
    const repo = createLocalRepository(
      {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => {
          values.set(key, value);
        },
      },
      date,
    );
    const loaded = repo.load();
    expect(loaded.warning).toBeNull();
    expect(loaded.data.version).toBe(2);
    expect(loaded.data.workspaces.demo.events).toEqual(
      legacy.workspaces.demo.events,
    );
    expect(loaded.data.workspaces.demo.tasks).toEqual(
      legacy.workspaces.demo.tasks,
    );
    expect(loaded.data.workspaces.demo.revisions).toEqual(
      legacy.workspaces.demo.revisions,
    );
    expect(loaded.data.workspaces.demo.problemPreferences).toEqual(
      legacy.workspaces.demo.problemPreferences,
    );
    expect(values.get(STORAGE_KEY)).toBe(encoded);
    expect(values.has(RECOVERY_KEY)).toBe(false);
  });
});

describe("Markdown documents recognize real workspace-owned custom IDs", () => {
  it("creates, edits, indexes and reads the same document linked to curated and custom questions", async () => {
    const problem = custom();
    let fresh = add(createWorkspace("fresh", date), problem);
    const demo = createWorkspace("demo", date),
      factory = new IDBFactory();
    const repository = createNotesRepository(
      () => factory,
      undefined,
      (mode, id) => !!getProblem(mode === "fresh" ? fresh : demo, id),
    );
    const document = {
      ...newNote("fresh"),
      title: "My explanation",
      markdown: "# My explanation\r\n\nKeep **original** text.\r\n",
      linkedProblemIds: [problem.id, "two-sum"],
    };
    await repository.save(document);
    expect((await repository.readCollection("fresh")).documents[0]).toEqual(
      document,
    );
    const index = indexStudyNotes((await repository.list("fresh")).notes);
    expect(index.get(problem.id)).toEqual([document]);
    expect(index.get("two-sum")).toEqual([document]);
    fresh = workspaceReducer(fresh, {
      type: "archive-custom-problem",
      problemId: problem.id,
      archived: true,
      timestamp: "2026-10-30T10:00:00.000Z",
    });
    const edited = {
      ...document,
      title: "Still connected",
      updatedAt: new Date(Date.parse(document.updatedAt) + 1).toISOString(),
    };
    await repository.save(edited, document.updatedAt);
    expect((await repository.list("fresh")).notes).toEqual([edited]);
    await expect(
      repository.save({
        ...document,
        ...newNote("demo"),
        title: "Wrong mode",
        markdown: "Keep text",
        linkedProblemIds: [problem.id],
      }),
    ).rejects.toThrow("unavailable");
    await expect(
      repository.save({
        ...document,
        id: crypto.randomUUID(),
        linkedProblemIds: [`custom:${crypto.randomUUID()}`],
      }),
    ).rejects.toThrow("unavailable");
    fresh = { ...fresh, customProblems: [] };
    const recovered = await repository.list("fresh");
    expect(recovered.notes).toEqual([edited]);
    expect(recovered.warning).toContain("unavailable");
  });
  it("batches note loading for multiple subscribers instead of reading per row", async () => {
    const factory = new IDBFactory(),
      repository = createNotesRepository(() => factory);
    const list = vi.fn(repository.list),
      store = createNotesStore("fresh", { ...repository, list });
    const a = store.subscribe(() => {}),
      b = store.subscribe(() => {});
    await Promise.resolve();
    expect(list).toHaveBeenCalledTimes(1);
    await store.reload();
    a();
    b();
  });
});
