import { PROBLEMS } from "@/data/problems";
import { addDays, daysBetween, startOfWeek } from "./dates";
import { firstSolveDates } from "./revision";
import {
  getProblem,
  workspaceProblems,
  workspaceTopics,
} from "@/features/problems/catalog";
import type { DateKey, StudyEvent, Workspace } from "@/types/workspace";

export function aggregateActivity(
  events: readonly StudyEvent[],
  today?: DateKey,
): Map<DateKey, StudyEvent[]> {
  const seen = new Set<string>();
  const days = new Map<DateKey, StudyEvent[]>();
  for (const event of events) {
    if (seen.has(event.id) || (today && event.date > today)) continue;
    seen.add(event.id);
    days.set(event.date, [...(days.get(event.date) ?? []), event]);
  }
  return days;
}

export function calculateStreaks(
  events: readonly StudyEvent[],
  today: DateKey,
) {
  const days = [...aggregateActivity(events, today).keys()].sort();
  let longest = 0;
  let run = 0;
  let previous: string | undefined;
  for (const day of days) {
    run = previous && daysBetween(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  const latest = days.at(-1);
  const current = latest && latest >= addDays(today, -1) ? run : 0;
  return { current, longest };
}

export function dashboardStats(workspace: Workspace, today: DateKey) {
  const solved = new Map(
    [...firstSolveDates(workspace.events, today)].filter(
      ([id]) => !!getProblem(workspace, id),
    ),
  );
  const curatedSolved = PROBLEMS.filter((problem) =>
    solved.has(problem.id),
  ).length;
  const personalSolved = workspace.customProblems.filter((problem) =>
    solved.has(problem.id),
  ).length;
  const weekStart = startOfWeek(today);
  const weeklySolved = [...solved.values()].filter(
    (day) => day >= weekStart && day <= today,
  ).length;
  const due = workspace.revisions.filter(
    (record) => record.nextReviewOn <= today,
  );
  return {
    solved: solved.size,
    total: PROBLEMS.length + workspace.customProblems.length,
    curatedSolved,
    curatedTotal: PROBLEMS.length,
    personalSolved,
    personalTotal: workspace.customProblems.length,
    weeklySolved,
    weeklyGoal: workspace.weeklyGoal,
    weeklyPercentage: Math.round((weeklySolved / workspace.weeklyGoal) * 100),
    due: due.length,
    overdue: due.filter((record) => record.nextReviewOn < today).length,
    ...calculateStreaks(workspace.events, today),
  };
}

export function topicProgress(workspace: Workspace, today: DateKey) {
  const solved = firstSolveDates(workspace.events, today);
  return workspaceTopics(workspace, true).map((topic) => {
    const problems = workspaceProblems(workspace, true).filter(
      (problem) => problem.topic === topic.name,
    );
    const completed = problems.filter((problem) =>
      solved.has(problem.id),
    ).length;
    return {
      ...topic,
      total: problems.length,
      solved: completed,
      percentage: Math.round((completed / problems.length) * 100),
    };
  });
}
