import { addDays, isDateKey } from "./dates";
import type { DateKey, RevisionRecord, StudyEvent } from "@/types/workspace";

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

/** Eligibility only: scheduling remains in advanceRevision/synchronizeRevisions. */
export function reviewIsDue(
  record: RevisionRecord,
  events: readonly StudyEvent[],
  today: DateKey,
): boolean {
  return (
    isDateKey(today) &&
    isDateKey(record.nextReviewOn) &&
    Number.isInteger(record.step) &&
    record.step >= 0 &&
    record.step < REVIEW_INTERVALS.length &&
    record.nextReviewOn <= today &&
    (record.lastReviewedOn === null ||
      (isDateKey(record.lastReviewedOn) &&
        record.lastReviewedOn < today &&
        record.lastReviewedOn < record.nextReviewOn)) &&
    events.some(
      (event) =>
        event.kind === "solve" &&
        event.problemId === record.problemId &&
        isDateKey(event.date) &&
        event.date < today,
    ) &&
    !events.some(
      (event) =>
        event.problemId === record.problemId &&
        event.kind === "revision" &&
        event.date >= today,
    )
  );
}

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
