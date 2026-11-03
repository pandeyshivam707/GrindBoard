import { PROBLEM_BY_ID } from "./problems";
import { addDays, localDateKey } from "@/lib/calculations/dates";
import {
  advanceRevision,
  synchronizeRevisions,
} from "@/lib/calculations/revision";
import type {
  AppData,
  DateKey,
  StudyTask,
  Workspace,
  WorkspaceMode,
} from "@/types/workspace";

export function createWorkspace(
  mode: WorkspaceMode,
  today: DateKey,
): Workspace {
  const workspace: Workspace = {
    mode,
    displayName: "",
    weeklyGoal: 15,
    tasks: [],
    events: [],
    revisions: [],
    problemPreferences: {},
    customProblems: [],
    coreItemPreferences: {},
  };
  if (mode === "fresh") return workspace;

  // Fixed sample actions, relative to creation day; never randomized during rendering.
  for (let offset = 13; offset < 231; offset++) {
    if (offset % 7 === 0 || offset % 5 === 0) continue;
    const date = addDays(today, -offset);
    for (let session = 0; session < 1 + (offset % 4); session++) {
      workspace.events.push({
        id: `demo-study:${date}:${session}`,
        kind: "task",
        date,
        problemId: null,
        label: "Sample study task",
      });
    }
  }
  for (let offset = 1; offset <= 11; offset++) {
    const date = addDays(today, -offset);
    workspace.events.push({
      id: `demo-recent:${date}`,
      kind: "task",
      date,
      problemId: null,
      label: "Sample interview preparation",
    });
  }

  const solved: [string, number][] = [
    ["two-sum", 0],
    ["valid-parentheses", 0],
    ["contains-duplicate", 1],
    ["binary-search", 3],
    ["valid-anagram", 5],
    ["reverse-linked-list", 8],
    ["number-of-islands", 10],
    ["climbing-stairs", 17],
    ["maximum-subarray", 28],
    ["invert-binary-tree", 45],
    ["merge-two-sorted-lists", 75],
    ["best-time-to-buy-and-sell-stock", 110],
    ["search-insert-position", 155],
    ["house-robber", 207],
  ];
  workspace.tasks = [
    {
      id: "demo-two-sum",
      title: "Two Sum",
      category: "DSA",
      problemId: "two-sum",
      completedOn: today,
    },
    {
      id: "demo-substring",
      title: "Longest Substring",
      category: "DSA",
      problemId: "longest-substring-without-repeating-characters",
      completedOn: null,
    },
    {
      id: "demo-parentheses",
      title: "Valid Parentheses",
      category: "DSA",
      problemId: "valid-parentheses",
      completedOn: today,
    },
    {
      id: "demo-search",
      title: "Binary Search",
      category: "DSA",
      problemId: "binary-search",
      completedOn: null,
    },
  ].map((task) => ({
    ...task,
    url: PROBLEM_BY_ID[task.problemId]!.url,
  })) as StudyTask[];

  for (const [problemId, offset] of solved) {
    const task = workspace.tasks.find(
      (task) => task.problemId === problemId && task.completedOn,
    );
    workspace.events.push({
      id: task ? `task:${task.id}` : `demo-solve:${problemId}`,
      kind: "solve",
      date: addDays(today, -offset),
      problemId,
      label: PROBLEM_BY_ID[problemId]!.title,
    });
  }
  workspace.revisions = synchronizeRevisions(workspace.events, []);
  workspace.revisions = workspace.revisions.map((initial, index) => {
    let record = initial;
    const cutoff = addDays(today, -(index % 4));
    while (record.nextReviewOn < cutoff) {
      const date = record.nextReviewOn;
      workspace.events.push({
        id: `revision:${record.problemId}:${date}`,
        kind: "revision",
        date,
        problemId: record.problemId,
        label: PROBLEM_BY_ID[record.problemId]!.title,
      });
      record = advanceRevision(record, date);
    }
    return record;
  });
  return workspace;
}

export function createAppData(today: DateKey = localDateKey()): AppData {
  return {
    version: 3,
    activeWorkspace: "demo",
    sidebarCollapsed: false,
    workspaces: {
      fresh: createWorkspace("fresh", today),
      demo: createWorkspace("demo", today),
    },
  };
}
