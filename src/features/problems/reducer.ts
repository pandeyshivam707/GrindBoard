import { PROBLEM_BY_ID } from "@/data/problems";
import {
  firstSolveDates,
  synchronizeRevisions,
} from "@/lib/calculations/revision";
import type { Workspace, WorkspaceAction } from "@/types/workspace";

type Action = Extract<
  WorkspaceAction,
  { type: "problem-status" | "problem-bookmark" | "problem-note" }
>;
export function problemReducer(
  workspace: Workspace,
  action: Action,
): Workspace {
  const problem = PROBLEM_BY_ID[action.problemId];
  if (!problem) return workspace;
  const old = workspace.problemPreferences[problem.id] ?? {
    attempted: false,
    bookmarked: false,
    notes: "",
  };
  if (action.type === "problem-note" && action.notes.length > 10000)
    return workspace;
  if (action.type === "problem-note" || action.type === "problem-bookmark") {
    const preference =
      action.type === "problem-note"
        ? { ...old, notes: action.notes }
        : { ...old, bookmarked: !old.bookmarked };
    return {
      ...workspace,
      problemPreferences: {
        ...workspace.problemPreferences,
        [problem.id]: preference,
      },
    };
  }
  if (!["solved", "attempted", "not-started"].includes(action.status))
    return workspace;
  const alreadySolved = firstSolveDates(workspace.events).has(problem.id);
  if (action.status === "solved" && alreadySolved) return workspace;
  let events = workspace.events;
  let tasks = workspace.tasks;
  if (action.status === "solved") {
    events = [
      ...events,
      {
        id: `problem:${problem.id}`,
        kind: "solve",
        date: action.date,
        problemId: problem.id,
        label: problem.title,
      },
    ];
  } else if (alreadySolved) {
    // Explicit downgrade retracts solve contributions, including completed linked tasks.
    // Past reviews remain historical activity; only the now-unsolved schedule is removed.
    events = events.filter(
      (event) => !(event.kind === "solve" && event.problemId === problem.id),
    );
    tasks = tasks.map((task) =>
      task.category === "DSA" && task.problemId === problem.id
        ? { ...task, completedOn: null }
        : task,
    );
  }
  return {
    ...workspace,
    tasks,
    events,
    revisions: synchronizeRevisions(events, workspace.revisions),
    problemPreferences: {
      ...workspace.problemPreferences,
      [problem.id]: { ...old, attempted: action.status === "attempted" },
    },
  };
}
