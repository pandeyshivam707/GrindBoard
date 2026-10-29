import { PROBLEMS, PROBLEM_BY_ID, TOPICS } from "@/data/problems";
import type { CustomProblem, Problem, Workspace } from "@/types/workspace";

export function isCustomProblem(problem: Problem): problem is CustomProblem {
  return "origin" in problem && problem.origin === "custom";
}
// Reference resolution deliberately includes archived records. Never orphan history/notes.
export function getProblem(
  workspace: Pick<Workspace, "customProblems"> | null | undefined,
  id: string,
): Problem | undefined {
  return (
    PROBLEM_BY_ID[id] ??
    workspace?.customProblems.find((problem) => problem.id === id)
  );
}
export function workspaceProblems(
  workspace: Pick<Workspace, "customProblems"> | null | undefined,
  includeArchived = false,
): readonly Problem[] {
  return [
    ...PROBLEMS,
    ...(workspace?.customProblems ?? []).filter(
      (problem) => includeArchived || !problem.archived,
    ),
  ];
}
export function problemLabel(
  workspace: Pick<Workspace, "customProblems"> | null | undefined,
  id: string,
) {
  const problem = getProblem(workspace, id);
  return problem
    ? `${problem.title}${isCustomProblem(problem) && problem.archived ? " (archived)" : ""}`
    : `Unavailable question (${id})`;
}
export function workspaceTopics(
  workspace: Pick<Workspace, "customProblems">,
  includeArchived = false,
) {
  const names = new Set(
    workspaceProblems(workspace, includeArchived).map(
      (problem) => problem.topic,
    ),
  );
  return [
    ...TOPICS.filter((topic) => names.has(topic.name)),
    ...[...names]
      .filter((name) => !TOPICS.some((topic) => topic.name === name))
      .map((name) => ({ name, color: "#65a67b" })),
  ];
}
