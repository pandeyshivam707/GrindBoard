import { PROBLEMS } from "@/data/problems";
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
  if (firstSolveDates(workspace.events, today).has(id)) return "solved";
  return workspace.problemPreferences[id]?.attempted
    ? "attempted"
    : "not-started";
}
export interface ProblemFilters {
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
  const solved = firstSolveDates(workspace.events, today);
  const query = filters.query.trim().toLowerCase();
  const levels = { Easy: 0, Medium: 1, Hard: 2 };
  return PROBLEMS.filter((problem) => {
    const preference = workspace.problemPreferences[problem.id];
    const status = solved.has(problem.id)
      ? "solved"
      : preference?.attempted
        ? "attempted"
        : "not-started";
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
  }).sort((a, b) =>
    filters.sort === "title"
      ? a.title.localeCompare(b.title)
      : filters.sort === "difficulty"
        ? levels[a.difficulty] - levels[b.difficulty] ||
          a.title.localeCompare(b.title)
        : 0,
  );
}
