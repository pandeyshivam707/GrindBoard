import { isCustomProblem, workspaceProblems } from "./catalog";
import { firstSolveDates } from "@/lib/calculations/revision";
import type {
  DateKey,
  Difficulty,
  ProblemStatus,
  Workspace,
} from "@/types/workspace";

export function problemStatus(
  workspace: Workspace,
  id: string,
  today: DateKey,
): ProblemStatus {
  return problemStatusLookup(workspace, today)(id);
}
export function problemStatusLookup(
  workspace: Workspace,
  today: DateKey,
): (id: string) => ProblemStatus {
  const solved = firstSolveDates(workspace.events, today);
  return (id) =>
    solved.has(id)
      ? "solved"
      : workspace.problemPreferences[id]?.attempted
        ? "attempted"
        : "not-started";
}
export interface ProblemFilters {
  origin?: "all" | "curated" | "custom" | "archived";
  query: string;
  topic: string;
  difficulty: Difficulty | "";
  status: ProblemStatus | "";
  bookmarked: boolean;
  sort: "catalog" | "title" | "difficulty";
}
export function filterProblems(
  workspace: Workspace,
  filters: ProblemFilters,
  today: DateKey,
) {
  const statusFor = problemStatusLookup(workspace, today);
  const query = filters.query.trim().toLowerCase();
  const levels = { Easy: 0, Medium: 1, Hard: 2 };
  return workspaceProblems(workspace, filters.origin === "archived")
    .filter((problem) => {
      const personal = isCustomProblem(problem);
      if (filters.origin === "curated" && personal) return false;
      if (filters.origin === "custom" && !personal) return false;
      if (filters.origin === "archived" && !(personal && problem.archived))
        return false;
      const preference = workspace.problemPreferences[problem.id];
      const status = statusFor(problem.id);
      return (
        (!query ||
          [problem.title, problem.description, problem.topic].some((text) =>
            text.toLowerCase().includes(query),
          )) &&
        (!filters.topic || problem.topic === filters.topic) &&
        (!filters.difficulty || problem.difficulty === filters.difficulty) &&
        (!filters.status || status === filters.status) &&
        (!filters.bookmarked || preference?.bookmarked)
      );
    })
    .sort((a, b) =>
      filters.sort === "title"
        ? a.title.localeCompare(b.title)
        : filters.sort === "difficulty"
          ? levels[a.difficulty] - levels[b.difficulty] ||
            a.title.localeCompare(b.title)
          : 0,
    );
}
