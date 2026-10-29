import { customProblemSchema, MAX_CUSTOM_PROBLEMS } from "./custom-model";
import { problemReducer } from "./reducer";
import { isDateKey } from "@/lib/calculations/dates";
import type { Workspace, WorkspaceAction } from "@/types/workspace";

type CustomAction = Extract<
  WorkspaceAction,
  { type: "save-custom-problem" | "archive-custom-problem" }
>;
export function customProblemReducer(
  workspace: Workspace,
  action: CustomAction,
): Workspace {
  if (action.type === "archive-custom-problem") {
    const old = workspace.customProblems.find(
      (problem) => problem.id === action.problemId,
    );
    if (
      !old ||
      old.archived === action.archived ||
      !Number.isFinite(Date.parse(action.timestamp))
    )
      return workspace;
    const updatedAt = new Date(
      Math.max(Date.parse(action.timestamp), Date.parse(old.updatedAt) + 1),
    ).toISOString();
    return {
      ...workspace,
      customProblems: workspace.customProblems.map((problem) =>
        problem.id === old.id
          ? { ...problem, archived: action.archived, updatedAt }
          : problem,
      ),
    };
  }
  const parsed = customProblemSchema.safeParse(action.problem);
  if (
    !parsed.success ||
    !isDateKey(action.date) ||
    (action.initialStatus &&
      !["not-started", "attempted", "solved"].includes(action.initialStatus)) ||
    (action.quickNotes?.length ?? 0) > 10000
  )
    return workspace;
  const problem = parsed.data;
  const old = workspace.customProblems.find((item) => item.id === problem.id);
  if (old) {
    if (
      action.expectedUpdatedAt !== old.updatedAt ||
      problem.createdAt !== old.createdAt ||
      problem.updatedAt <= old.updatedAt
    )
      return workspace;
    return {
      ...workspace,
      customProblems: workspace.customProblems.map((item) =>
        item.id === old.id ? { ...problem, archived: old.archived } : item,
      ),
    };
  }
  if (
    action.expectedUpdatedAt ||
    problem.archived ||
    workspace.customProblems.length >= MAX_CUSTOM_PROBLEMS
  )
    return workspace;
  let result: Workspace = {
    ...workspace,
    customProblems: [...workspace.customProblems, problem],
  };
  if (action.initialStatus)
    result = problemReducer(result, {
      type: "problem-status",
      problemId: problem.id,
      status: action.initialStatus,
      date: action.date,
    });
  if (action.quickNotes)
    result = problemReducer(result, {
      type: "problem-note",
      problemId: problem.id,
      notes: action.quickNotes,
    });
  return result;
}
