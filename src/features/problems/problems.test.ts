import { describe, expect, it } from "vitest";
import raw from "@/data/grindboard-370.json";
import { PROBLEMS, PROBLEM_BY_ID, TOPICS } from "@/data/problems";
import { LEGACY_PROBLEMS } from "@/data/legacy-problems";
import { createAppData, createWorkspace } from "@/data/workspaces";
import { appReducer, workspaceReducer } from "@/features/workspace/reducer";
import {
  dashboardStats,
  topicProgress,
  aggregateActivity,
} from "@/lib/calculations/dashboard";
import {
  filterProblems,
  problemStatus,
  type ProblemFilters,
} from "./selectors";
import { parseStoredData } from "@/lib/storage/schema";
import {
  createLocalRepository,
  STORAGE_KEY,
  RECOVERY_KEY,
} from "@/lib/storage/repository";

const date = "2026-10-29";
const fresh = () => createWorkspace("fresh", date);
const status = (
  workspace: ReturnType<typeof fresh>,
  value: "solved" | "attempted" | "not-started",
  id = "two-sum",
) =>
  workspaceReducer(workspace, {
    type: "problem-status",
    problemId: id,
    status: value,
    date,
  });
const filters: ProblemFilters = {
  query: "",
  topic: "",
  difficulty: "",
  status: "",
  bookmarked: false,
  sort: "catalog",
};

describe("catalog import", () => {
  it("retains 370 unique IDs, 22 topics and every supplied metadata value", () => {
    expect(PROBLEMS).toHaveLength(370);
    expect(TOPICS).toHaveLength(22);
    expect(new Set(PROBLEMS.map((item) => item.id)).size).toBe(370);
    for (const row of raw) expect(PROBLEM_BY_ID[row.id]).toMatchObject(row);
    expect(PROBLEM_BY_ID.toString).toBeUndefined();
  });
  it("retains all 26 legacy IDs and practice links without inventing 344 links", () => {
    for (const old of LEGACY_PROBLEMS)
      expect(PROBLEM_BY_ID[old.id]?.url).toBe(old.url);
    expect(PROBLEMS.filter((item) => !item.url)).toHaveLength(344);
    expect(
      PROBLEMS.every(
        (item) => new URL(item.sourceTopicUrl).hostname === "dsatracker.tech",
      ),
    ).toBe(true);
  });
  it("keeps supplied variants separate instead of dropping a row", () => {
    expect(PROBLEM_BY_ID["binary-tree-inorder-traversal"]).toBeDefined();
    expect(
      PROBLEM_BY_ID["binary-tree-inorder-traversal-binary-trees"],
    ).toBeDefined();
  });
  it("preserves all pre-existing achievements while expanding available totals", () => {
    const demo = createWorkspace("demo", date);
    expect(dashboardStats(demo, date)).toMatchObject({
      solved: 14,
      total: 370,
      current: 12,
      weeklyGoal: 15,
    });
    const topics = topicProgress(demo, date);
    expect(topics.reduce((n, item) => n + item.total, 0)).toBe(370);
    expect(topics.reduce((n, item) => n + item.solved, 0)).toBe(14);
  });
});

describe("problem progress shares dashboard event history", () => {
  it("solving once records exactly one solve and schedules the existing first review", () => {
    const solved = status(fresh(), "solved", "n-th-tribonacci-number");
    expect(solved.events).toHaveLength(1);
    expect(aggregateActivity(solved.events).get(date)).toHaveLength(1);
    expect(dashboardStats(solved, date)).toMatchObject({
      solved: 1,
      weeklySolved: 1,
      current: 1,
    });
    expect(solved.revisions[0]).toMatchObject({
      problemId: "n-th-tribonacci-number",
      nextReviewOn: "2026-10-30",
      step: 0,
    });
    expect(status(solved, "solved", "n-th-tribonacci-number")).toBe(solved);
  });
  it("attempted and not-started do not falsely add solved progress or study streaks", () => {
    const attempted = status(fresh(), "attempted");
    expect(problemStatus(attempted, "two-sum", date)).toBe("attempted");
    expect(dashboardStats(attempted, date)).toMatchObject({
      solved: 0,
      current: 0,
    });
    expect(
      problemStatus(status(attempted, "not-started"), "two-sum", date),
    ).toBe("not-started");
  });
  it("repeated solve/downgrade transitions never inflate counts", () => {
    let workspace = fresh();
    for (let n = 0; n < 8; n++) {
      workspace = status(workspace, "solved");
      workspace = status(workspace, "attempted");
    }
    expect(workspace.events).toHaveLength(0);
    expect(workspace.revisions).toHaveLength(0);
    expect(dashboardStats(status(workspace, "solved"), date).solved).toBe(1);
  });
  it("recognizes completed Phase 01 tasks and reconciles them on explicit downgrade", () => {
    const demo = createWorkspace("demo", date);
    expect(status(demo, "solved")).toBe(demo);
    const undone = status(demo, "not-started");
    expect(
      undone.tasks.find((item) => item.problemId === "two-sum")?.completedOn,
    ).toBeNull();
    expect(undone.revisions.some((item) => item.problemId === "two-sum")).toBe(
      false,
    );
    expect(dashboardStats(undone, date).solved).toBe(13);
  });
  it("task completion/undo preserves an independent direct solve without double counting", () => {
    let workspace = status(fresh(), "solved");
    workspace = workspaceReducer(workspace, {
      type: "save-task",
      id: "t",
      date,
      task: {
        title: "Two Sum",
        category: "DSA",
        problemId: "two-sum",
        url: "",
      },
    });
    workspace = workspaceReducer(workspace, {
      type: "toggle-task",
      id: "t",
      date,
    });
    expect(dashboardStats(workspace, date).solved).toBe(1);
    workspace = workspaceReducer(workspace, {
      type: "toggle-task",
      id: "t",
      date,
    });
    expect(problemStatus(workspace, "two-sum", date)).toBe("solved");
    expect(workspace.events).toHaveLength(1);
  });
  it("keeps the existing review schedule when saving notes or bookmarks", () => {
    const solved = status(fresh(), "solved");
    const reviewed = workspaceReducer(solved, {
      type: "complete-review",
      problemId: "two-sum",
      date: "2026-10-30",
    });
    const changed = workspaceReducer(reviewed, {
      type: "problem-note",
      problemId: "two-sum",
      notes: "Remember the map.",
    });
    expect(changed.revisions).toEqual(reviewed.revisions);
    expect(changed.events).toEqual(reviewed.events);
    expect(changed.revisions[0].nextReviewOn).toBe("2026-11-02");
  });
  it("rejects unknown IDs and oversized notes without corrupting data", () => {
    const workspace = fresh();
    expect(status(workspace, "solved", "toString")).toBe(workspace);
    expect(
      workspaceReducer(workspace, {
        type: "problem-note",
        problemId: "two-sum",
        notes: "a".repeat(10001),
      }),
    ).toBe(workspace);
  });
});

describe("filters, workspaces, and persistence", () => {
  it("searches the supplied descriptions and combines all filters", () => {
    const workspace = workspaceReducer(
      status(fresh(), "attempted", "n-th-tribonacci-number"),
      { type: "problem-bookmark", problemId: "n-th-tribonacci-number" },
    );
    expect(
      filterProblems(
        workspace,
        {
          ...filters,
          query: "previous three",
          topic: "Dynamic Programming",
          difficulty: "Easy",
          status: "attempted",
          bookmarked: true,
        },
        date,
      ).map((item) => item.id),
    ).toEqual(["n-th-tribonacci-number"]);
    expect(
      filterProblems(
        workspace,
        { ...filters, query: "no-such-problem-1234" },
        date,
      ),
    ).toHaveLength(0);
    const sorted = filterProblems(
      workspace,
      { ...filters, sort: "title" },
      date,
    );
    expect(sorted.map((item) => item.title)).toEqual(
      sorted.map((item) => item.title).sort((a, b) => a.localeCompare(b)),
    );
  });
  it("isolates and resets notes, bookmarks, and status per workspace", () => {
    let data = appReducer(createAppData(date), {
      type: "switch-workspace",
      mode: "fresh",
    });
    data = appReducer(data, {
      type: "problem-note",
      problemId: "two-sum",
      notes: "My private notes",
    });
    data = appReducer(data, { type: "problem-bookmark", problemId: "two-sum" });
    expect(data.workspaces.demo.problemPreferences).toEqual({});
    expect(parseStoredData(JSON.stringify(data))).toEqual(data);
    const demo = data.workspaces.demo;
    data = appReducer(data, { type: "reset-workspace", mode: "fresh", date });
    expect(data.workspaces.fresh.problemPreferences).toEqual({});
    expect(data.workspaces.demo).toBe(demo);
  });
  it("loads real pre-Phase-02 v1 structure without losing or rewriting saved history", () => {
    const current = createAppData(date);
    const omitNewField = (workspace: ReturnType<typeof fresh>) => {
      const { problemPreferences, ...legacy } = workspace;
      expect(problemPreferences).toEqual({});
      return legacy;
    };
    const old = {
      ...current,
      workspaces: {
        fresh: omitNewField(current.workspaces.fresh),
        demo: omitNewField(current.workspaces.demo),
      },
    };
    const encoded = JSON.stringify(old);
    const values = new Map([[STORAGE_KEY, encoded]]);
    const repository = createLocalRepository({
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
      },
    });
    const loaded = repository.load();
    expect(loaded.warning).toBeNull();
    expect(loaded.data.workspaces.demo.events).toEqual(
      old.workspaces.demo.events,
    );
    expect(loaded.data.workspaces.demo.revisions).toEqual(
      old.workspaces.demo.revisions,
    );
    expect(loaded.data.workspaces.demo.tasks).toEqual(
      old.workspaces.demo.tasks,
    );
    expect(loaded.data.workspaces.demo.problemPreferences).toEqual({});
    expect(values.get(STORAGE_KEY)).toBe(encoded);
    expect(values.has(RECOVERY_KEY)).toBe(false);
    expect(dashboardStats(loaded.data.workspaces.demo, date).solved).toBe(14);
  });
});
