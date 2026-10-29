import { describe, expect, it } from "vitest";
import { appReducer, workspaceReducer } from "./reducer";
import { createAppData, createWorkspace } from "@/data/workspaces";
import { dashboardStats } from "@/lib/calculations/dashboard";
import { addDays } from "@/lib/calculations/dates";
import type { Workspace } from "@/types/workspace";

const today = "2026-10-29";
function withTask(
  category: "DSA" | "Core CS" = "DSA",
  id = "one",
  original?: Workspace,
) {
  return workspaceReducer(original ?? createWorkspace("fresh", today), {
    type: "save-task",
    id,
    date: today,
    task: {
      title: "My task",
      category,
      problemId: category === "DSA" ? "two-sum" : null,
      url: "",
    },
  });
}
const toggle = (workspace: Workspace, id = "one", date = today) =>
  workspaceReducer(workspace, { type: "toggle-task", id, date });

describe("task lifecycle and accurate progress", () => {
  it("adds and edits a custom task", () => {
    const workspace = withTask("Core CS");
    const edited = workspaceReducer(workspace, {
      type: "save-task",
      id: "one",
      date: today,
      task: {
        title: "Explain deadlocks",
        category: "Core CS",
        problemId: null,
        url: "",
      },
    });
    expect(edited.tasks).toHaveLength(1);
    expect(edited.tasks[0].title).toBe("Explain deadlocks");
    expect(edited.events).toHaveLength(0);
  });
  it("counts one DSA completion as one event, one solve, and one revision", () => {
    const workspace = toggle(withTask());
    expect(workspace.events).toHaveLength(1);
    expect(workspace.events[0].kind).toBe("solve");
    expect(dashboardStats(workspace, today).solved).toBe(1);
    expect(workspace.revisions[0].nextReviewOn).toBe("2026-10-30");
  });
  it("undo retracts the action and repeated toggles cannot inflate progress", () => {
    let workspace = withTask();
    for (let i = 0; i < 10; i++) workspace = toggle(workspace);
    expect(workspace.events).toHaveLength(0);
    expect(workspace.revisions).toHaveLength(0);
    workspace = toggle(workspace);
    expect(workspace.events).toHaveLength(1);
    expect(dashboardStats(workspace, today).solved).toBe(1);
  });
  it("records a new local date on recompletion after undo", () => {
    const workspace = toggle(toggle(toggle(withTask())), "one", "2026-10-30");
    expect(workspace.events[0].date).toBe("2026-10-30");
  });
  it("counts non-DSA and unlinked DSA tasks as activity but not solved problems", () => {
    const workspace = toggle(withTask("Core CS"));
    expect(workspace.events[0].kind).toBe("task");
    expect(dashboardStats(workspace, today)).toMatchObject({
      solved: 0,
      current: 1,
    });
  });
  it("two tasks linked to one problem never double-count its progress", () => {
    let workspace = withTask("DSA", "two", withTask());
    workspace = toggle(toggle(workspace), "two");
    expect(dashboardStats(workspace, today).solved).toBe(1);
    expect(workspace.revisions).toHaveLength(1);
    workspace = toggle(workspace);
    expect(dashboardStats(workspace, today).solved).toBe(1);
  });
  it("editing a completed task reconciles its original action", () => {
    let workspace = toggle(withTask());
    workspace = workspaceReducer(workspace, {
      type: "save-task",
      id: "one",
      date: today,
      task: {
        title: "OS notes",
        category: "Core CS",
        problemId: null,
        url: "",
      },
    });
    expect(workspace.events).toHaveLength(1);
    expect(workspace.events[0].kind).toBe("task");
    expect(workspace.revisions).toHaveLength(0);
    expect(dashboardStats(workspace, today).solved).toBe(0);
  });
  it("deletes the checklist entry while preserving historical activity", () => {
    const workspace = workspaceReducer(toggle(withTask()), {
      type: "delete-task",
      id: "one",
    });
    expect(workspace.tasks).toHaveLength(0);
    expect(workspace.events).toHaveLength(1);
  });
  it("rejects empty titles, unsafe URLs, and invalid goal settings", () => {
    const workspace = createWorkspace("fresh", today);
    expect(
      workspaceReducer(workspace, {
        type: "save-task",
        id: "one",
        date: today,
        task: { title: " ", category: "DSA", problemId: null, url: "" },
      }),
    ).toBe(workspace);
    expect(
      workspaceReducer(workspace, {
        type: "save-task",
        id: "one",
        date: today,
        task: {
          title: "Unsafe",
          category: "DSA",
          problemId: null,
          url: "javascript:alert(1)",
        },
      }),
    ).toBe(workspace);
    expect(
      workspaceReducer(workspace, {
        type: "settings",
        displayName: "",
        weeklyGoal: 0,
      }),
    ).toBe(workspace);
  });
});

describe("deterministic revision scheduling", () => {
  it("uses intervals 1, 3, 7, 14, 30, then repeats 30", () => {
    let workspace = toggle(withTask());
    expect(workspace.revisions[0].nextReviewOn).toBe(addDays(today, 1));
    for (const interval of [3, 7, 14, 30, 30]) {
      const date = workspace.revisions[0].nextReviewOn;
      workspace = workspaceReducer(workspace, {
        type: "complete-review",
        problemId: "two-sum",
        date,
      });
      expect(workspace.revisions[0].lastReviewedOn).toBe(date);
      expect(workspace.revisions[0].nextReviewOn).toBe(addDays(date, interval));
    }
    expect(
      workspace.events.filter((event) => event.kind === "revision"),
    ).toHaveLength(5);
  });
  it("rejects early reviews and duplicate same-day submissions", () => {
    const initial = toggle(withTask());
    expect(
      workspaceReducer(initial, {
        type: "complete-review",
        problemId: "two-sum",
        date: today,
      }),
    ).toBe(initial);
    const reviewed = workspaceReducer(initial, {
      type: "complete-review",
      problemId: "two-sum",
      date: "2026-10-30",
    });
    expect(
      workspaceReducer(reviewed, {
        type: "complete-review",
        problemId: "two-sum",
        date: "2026-10-30",
      }),
    ).toBe(reviewed);
    expect(reviewed.events).toHaveLength(2);
  });
  it("schedules overdue reviews relative to the actual review day", () => {
    const workspace = workspaceReducer(toggle(withTask()), {
      type: "complete-review",
      problemId: "two-sum",
      date: "2026-11-10",
    });
    expect(workspace.revisions[0].nextReviewOn).toBe("2026-11-13");
  });
});

describe("workspace isolation and reset", () => {
  it("switches modes without copying demo progress into personal data", () => {
    const data = createAppData(today);
    const fresh = appReducer(data, { type: "switch-workspace", mode: "fresh" });
    expect(dashboardStats(fresh.workspaces.fresh, today).solved).toBe(0);
    expect(fresh.workspaces.demo).toBe(data.workspaces.demo);
  });
  it("resets only the selected workspace and preserves global sidebar preference", () => {
    let data = appReducer(createAppData(today), {
      type: "collapse-sidebar",
      collapsed: true,
    });
    data = appReducer(data, { type: "switch-workspace", mode: "fresh" });
    data = appReducer(data, {
      type: "settings",
      displayName: "Shivam",
      weeklyGoal: 25,
    });
    const demo = data.workspaces.demo;
    const reset = appReducer(data, {
      type: "reset-workspace",
      mode: "fresh",
      date: today,
    });
    expect(reset.workspaces.fresh).toEqual(createWorkspace("fresh", today));
    expect(reset.workspaces.demo).toBe(demo);
    expect(reset.sidebarCollapsed).toBe(true);
  });
  it("generates repeatable sample data only at creation or reset", () => {
    expect(createWorkspace("demo", today)).toEqual(
      createWorkspace("demo", today),
    );
    expect(createWorkspace("demo", "2026-10-30")).not.toEqual(
      createWorkspace("demo", today),
    );
  });
});
