import { addDays } from "./dates";
import type { DateKey, RevisionRecord, StudyEvent } from "@/types/workspace";

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export function firstSolveDates(
  events: readonly StudyEvent[],
  today?: DateKey,
): Map<string, DateKey> {
  const dates = new Map<string, DateKey>();
  for (const event of events) {
    if (
      event.kind !== "solve" ||
      !event.problemId ||
      (today && event.date > today)
    )
      continue;
    const previous = dates.get(event.problemId);
    if (!previous || event.date < previous)
      dates.set(event.problemId, event.date);
  }
  return dates;
}

export function synchronizeRevisions(
  events: readonly StudyEvent[],
  previous: readonly RevisionRecord[],
): RevisionRecord[] {
  const solved = firstSolveDates(events);
  return Array.from(
    solved,
    ([problemId, date]) =>
      previous.find((record) => record.problemId === problemId) ?? {
        problemId,
        lastReviewedOn: null,
        nextReviewOn: addDays(date, REVIEW_INTERVALS[0]),
        step: 0,
      },
  );
}

export function advanceRevision(
  record: RevisionRecord,
  date: DateKey,
): RevisionRecord {
  const step = Math.min(record.step + 1, REVIEW_INTERVALS.length - 1);
  return {
    ...record,
    step,
    lastReviewedOn: date,
    nextReviewOn: addDays(date, REVIEW_INTERVALS[step]),
  };
}
