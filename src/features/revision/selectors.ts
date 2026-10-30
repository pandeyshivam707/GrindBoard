import { getProblem } from "@/features/problems/catalog";
import { addDays, isDateKey } from "@/lib/calculations/dates";
import { firstSolveDates, reviewIsDue } from "@/lib/calculations/revision";
import type {
  Problem,
  RevisionRecord,
  StudyEvent,
  Workspace,
} from "@/types/workspace";

export interface ReviewItem {
  problem: Problem;
  record: RevisionRecord;
  completedReviews: number;
  archived: boolean;
}
export interface ReviewFilters {
  search: string;
  topic: string;
  difficulty: string;
  due: "all" | "overdue" | "today";
}
export const EMPTY_REVIEW_FILTERS: ReviewFilters = {
  search: "",
  topic: "",
  difficulty: "",
  due: "all",
};

export function revisionOverview(workspace: Workspace, today: string) {
  const solved = firstSolveDates(
    workspace.events.filter((event) => isDateKey(event.date)),
    today,
  );
  const history: StudyEvent[] = [];
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  const eventsByProblem = new Map<string, StudyEvent[]>();
  for (const event of workspace.events) {
    if (event.problemId) {
      const group = eventsByProblem.get(event.problemId) ?? [];
      group.push(event);
      eventsByProblem.set(event.problemId, group);
    }
    if (
      event.kind !== "revision" ||
      !isDateKey(event.date) ||
      event.date > today ||
      seen.has(event.id)
    )
      continue;
    seen.add(event.id);
    history.push(event);
    if (event.problemId)
      counts.set(event.problemId, (counts.get(event.problemId) ?? 0) + 1);
  }
  history.sort(
    (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
  );
  const scheduled: ReviewItem[] = [];
  let unresolved = 0;
  for (const record of workspace.revisions) {
    const problem = getProblem(workspace, record.problemId);
    if (!problem) {
      unresolved++;
      continue;
    }
    if (
      !solved.has(problem.id) ||
      !isDateKey(record.nextReviewOn) ||
      !Number.isInteger(record.step) ||
      record.step < 0 ||
      record.step > 4 ||
      (record.lastReviewedOn !== null &&
        (!isDateKey(record.lastReviewedOn) ||
          record.lastReviewedOn > today ||
          record.lastReviewedOn >= record.nextReviewOn))
    )
      continue;
    scheduled.push({
      problem,
      record,
      completedReviews: counts.get(problem.id) ?? 0,
      archived: workspace.customProblems.some(
        (custom) => custom.id === problem.id && custom.archived,
      ),
    });
  }
  scheduled.sort(
    (a, b) =>
      a.record.nextReviewOn.localeCompare(b.record.nextReviewOn) ||
      a.problem.title.localeCompare(b.problem.title, "en") ||
      a.problem.id.localeCompare(b.problem.id),
  );
  const queue = scheduled.filter(({ record }) =>
    reviewIsDue(record, eventsByProblem.get(record.problemId) ?? [], today),
  );
  const upcoming = scheduled.filter(
    ({ record }) =>
      record.nextReviewOn > today && record.nextReviewOn <= addDays(today, 7),
  );
  return {
    queue,
    scheduled,
    upcoming,
    history,
    unresolved,
    solvedCount: solved.size,
    dueToday: queue.filter(({ record }) => record.nextReviewOn === today)
      .length,
    overdue: queue.filter(({ record }) => record.nextReviewOn < today).length,
    completedToday: history.filter((event) => event.date === today).length,
    next: scheduled.find(({ record }) => record.nextReviewOn > today),
  };
}

export function filterReviewQueue(
  queue: readonly ReviewItem[],
  filters: ReviewFilters,
  today: string,
) {
  const search = filters.search.trim().toLocaleLowerCase();
  return queue.filter(
    ({ problem, record }) =>
      (!search || problem.title.toLocaleLowerCase().includes(search)) &&
      (!filters.topic || problem.topic === filters.topic) &&
      (!filters.difficulty || problem.difficulty === filters.difficulty) &&
      (filters.due === "all" ||
        (filters.due === "today"
          ? record.nextReviewOn === today
          : record.nextReviewOn < today)),
  );
}
