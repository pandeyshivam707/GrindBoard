import { describe, expect, it } from "vitest";
import {
  aggregateActivity,
  calculateStreaks,
  dashboardStats,
  topicProgress,
} from "./dashboard";
import { createWorkspace } from "@/data/workspaces";
import { PROBLEMS } from "@/data/problems";
import type { StudyEvent } from "@/types/workspace";

const today = "2026-10-29";
const event = (
  id: string,
  date: string,
  kind: StudyEvent["kind"] = "task",
  problemId: string | null = null,
): StudyEvent => ({ id, date, kind, problemId, label: "Study" });

describe("dashboard calculations", () => {
  it("starts fresh workspaces at zero", () => {
    expect(dashboardStats(createWorkspace("fresh", today), today)).toEqual({
      solved: 0,
      total: 370,
      curatedSolved: 0,
      curatedTotal: 370,
      personalSolved: 0,
      personalTotal: 0,
      weeklySolved: 0,
      weeklyGoal: 15,
      weeklyPercentage: 0,
      due: 0,
      overdue: 0,
      current: 0,
      longest: 0,
    });
  });
  it("counts unique solved problems and excludes general study and revisions", () => {
    const workspace = createWorkspace("fresh", today);
    workspace.events = [
      event("1", today, "solve", "two-sum"),
      event("2", today, "solve", "two-sum"),
      event("3", today),
      event("4", today, "revision", "two-sum"),
    ];
    expect(dashboardStats(workspace, today).solved).toBe(1);
    expect(aggregateActivity(workspace.events).get(today)).toHaveLength(4);
  });
  it("deduplicates event IDs in daily activity and ignores future activity", () => {
    const same = event("one-action", today);
    const days = aggregateActivity(
      [same, same, event("tomorrow", "2026-10-30")],
      today,
    );
    expect(days.get(today)).toHaveLength(1);
    expect(days.has("2026-10-30")).toBe(false);
  });
  it("calculates unique first solves within a Monday-based week", () => {
    const workspace = createWorkspace("fresh", today);
    workspace.weeklyGoal = 4;
    workspace.events = [
      event("old", "2026-10-25", "solve", "two-sum"),
      event("repeat", today, "solve", "two-sum"),
      event("monday", "2026-10-26", "solve", "binary-search"),
      event("today", today, "solve", "valid-anagram"),
      event("future", "2026-10-30", "solve", "coin-change"),
    ];
    expect(dashboardStats(workspace, today)).toMatchObject({
      solved: 3,
      weeklySolved: 2,
      weeklyGoal: 4,
      weeklyPercentage: 50,
    });
  });
  it("derives due and overdue counts from revision dates", () => {
    const workspace = createWorkspace("demo", today);
    workspace.revisions = [
      {
        problemId: "two-sum",
        step: 0,
        lastReviewedOn: null,
        nextReviewOn: "2026-10-28",
      },
      {
        problemId: "binary-search",
        step: 0,
        lastReviewedOn: null,
        nextReviewOn: today,
      },
      {
        problemId: "valid-anagram",
        step: 0,
        lastReviewedOn: null,
        nextReviewOn: "2026-10-30",
      },
    ];
    expect(dashboardStats(workspace, today)).toMatchObject({
      due: 2,
      overdue: 1,
    });
  });
  it("keeps topic counts synchronized with total solved count", () => {
    const workspace = createWorkspace("demo", today);
    const topics = topicProgress(workspace, today);
    expect(topics.reduce((sum, topic) => sum + topic.solved, 0)).toBe(
      dashboardStats(workspace, today).solved,
    );
    expect(topics.reduce((sum, topic) => sum + topic.total, 0)).toBe(
      PROBLEMS.length,
    );
    expect(
      topics.every(
        (topic) =>
          topic.percentage === Math.round((topic.solved / topic.total) * 100),
      ),
    ).toBe(true);
  });
  it("does not silently cap weekly goal achievements at 100 percent", () => {
    const workspace = createWorkspace("demo", today);
    workspace.weeklyGoal = 1;
    expect(dashboardStats(workspace, today).weeklyPercentage).toBeGreaterThan(
      100,
    );
  });
});

describe("activity streaks", () => {
  it("preserves yesterday's streak until today ends", () => {
    expect(
      calculateStreaks(
        [event("1", "2026-10-27"), event("2", "2026-10-28")],
        today,
      ),
    ).toEqual({ current: 2, longest: 2 });
  });
  it("breaks the current streak after an entire missed day", () => {
    expect(
      calculateStreaks(
        [event("1", "2026-10-26"), event("2", "2026-10-27")],
        today,
      ),
    ).toEqual({ current: 0, longest: 2 });
  });
  it("handles duplicates, out-of-order records, and future records", () => {
    const events = [
      event("3", today),
      event("1", "2026-10-27"),
      event("2", "2026-10-28"),
      event("4", today),
      event("5", "2026-10-31"),
    ];
    expect(calculateStreaks(events, today)).toEqual({ current: 3, longest: 3 });
  });
  it("handles a year boundary without a UTC-hour assumption", () => {
    expect(
      calculateStreaks(
        [event("1", "2026-12-31"), event("2", "2027-01-01")],
        "2027-01-01",
      ),
    ).toEqual({ current: 2, longest: 2 });
  });
});
