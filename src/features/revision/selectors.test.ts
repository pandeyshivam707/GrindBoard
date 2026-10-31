import { describe, expect, it } from "vitest";
import { createWorkspace } from "@/data/workspaces";
import { workspaceReducer } from "@/features/workspace/reducer";
import { createCustomProblem } from "@/features/problems/custom-model";
import { addDays } from "@/lib/calculations/dates";
import { advanceRevision, reviewIsDue } from "@/lib/calculations/revision";
import {
  EMPTY_REVIEW_FILTERS,
  filterReviewQueue,
  revisionOverview,
} from "./selectors";
import {
  confirmReview,
  currentReview,
  revisitReview,
  skipReview,
  startReviewSession,
} from "./session";

const today = "2026-10-30";
function solved(ids = ["two-sum"], date = "2026-10-28") {
  return ids.reduce(
    (workspace, problemId) =>
      workspaceReducer(workspace, {
        type: "problem-status",
        problemId,
        status: "solved",
        date,
      }),
    createWorkspace("fresh", today),
  );
}

describe("revision overview contracts", () => {
  it("derives truthful empty states without inserting or backfilling data", () => {
    const workspace = createWorkspace("fresh", today);
    expect(revisionOverview(workspace, today)).toMatchObject({
      queue: [],
      upcoming: [],
      completedToday: 0,
      solvedCount: 0,
    });
    const withoutRecords = { ...solved(), revisions: [] };
    expect(revisionOverview(withoutRecords, today)).toMatchObject({
      queue: [],
      solvedCount: 1,
    });
    expect(withoutRecords.revisions).toEqual([]);
  });
  it("separates overdue, today and the exclusive seven-day future window", () => {
    const workspace = solved([
      "two-sum",
      "binary-search",
      "valid-anagram",
      "valid-parentheses",
      "contains-duplicate",
    ]);
    workspace.revisions.forEach((record, index) => {
      record.nextReviewOn = addDays(today, [-2, 0, 1, 7, 8][index]);
    });
    const overview = revisionOverview(workspace, today);
    expect(overview).toMatchObject({
      dueToday: 1,
      overdue: 1,
      completedToday: 0,
    });
    expect(overview.queue.map((item) => item.problem.id)).toEqual([
      "two-sum",
      "binary-search",
    ]);
    expect(overview.upcoming.map((item) => item.problem.id)).toEqual([
      "valid-anagram",
      "valid-parentheses",
    ]);
  });
  it("sorts by due date then title, never difficulty, without mutating records", () => {
    const workspace = solved(["two-sum", "valid-anagram", "binary-search"]);
    const before = structuredClone(workspace);
    expect(
      revisionOverview(workspace, today).queue.map(
        (item) => item.problem.title,
      ),
    ).toEqual(["Binary Search", "Two Sum", "Valid Anagram"]);
    expect(workspace).toEqual(before);
  });
  it("filters actual titles, topics, difficulties and due classifications", () => {
    const workspace = solved(["two-sum", "binary-search"]);
    workspace.revisions[1].nextReviewOn = today;
    const queue = revisionOverview(workspace, today).queue;
    expect(
      filterReviewQueue(
        queue,
        { ...EMPTY_REVIEW_FILTERS, search: "  BINARY  " },
        today,
      ),
    ).toHaveLength(1);
    expect(
      filterReviewQueue(
        queue,
        {
          ...EMPTY_REVIEW_FILTERS,
          topic: "Arrays",
          difficulty: "Easy",
          due: "overdue",
        },
        today,
      ).map((item) => item.problem.id),
    ).toEqual(["two-sum"]);
    expect(
      filterReviewQueue(
        queue,
        { ...EMPTY_REVIEW_FILTERS, due: "today" },
        today,
      ),
    ).toHaveLength(1);
    expect(
      filterReviewQueue(
        queue,
        { ...EMPTY_REVIEW_FILTERS, search: "not a real problem" },
        today,
      ),
    ).toEqual([]);
  });
  it("counts historical confirmed events even after a solve is retracted, excluding future events", () => {
    let workspace = solved();
    workspace = workspaceReducer(workspace, {
      type: "complete-review",
      problemId: "two-sum",
      date: today,
    });
    workspace = workspaceReducer(workspace, {
      type: "problem-status",
      problemId: "two-sum",
      status: "not-started",
      date: today,
    });
    workspace.events.push({
      id: "future",
      kind: "revision",
      date: "2027-01-01",
      problemId: "binary-search",
      label: "Future",
    });
    expect(revisionOverview(workspace, today)).toMatchObject({
      queue: [],
      completedToday: 1,
      solvedCount: 0,
    });
    expect(revisionOverview(workspace, today).history).toHaveLength(1);
  });
  it("resolves archived personal questions and retains references", () => {
    const custom = createCustomProblem({
      title: "My recall question",
      topic: "Personal",
      difficulty: "Hard",
      description: "Original",
      url: "",
    });
    let workspace = workspaceReducer(createWorkspace("fresh", today), {
      type: "save-custom-problem",
      problem: custom,
      date: "2026-10-28",
      initialStatus: "solved",
      quickNotes: "Private",
    });
    workspace = workspaceReducer(workspace, {
      type: "archive-custom-problem",
      problemId: custom.id,
      archived: true,
      timestamp: "2026-10-29T12:00:00.000Z",
    });
    expect(revisionOverview(workspace, today).queue[0]).toMatchObject({
      archived: true,
      problem: { id: custom.id, title: custom.title },
    });
    const reviewed = workspaceReducer(workspace, {
      type: "complete-review",
      problemId: custom.id,
      date: today,
    });
    expect(reviewed.events.at(-1)?.problemId).toBe(custom.id);
  });
  it("does not invent metadata or enable unresolved and future-only solve records", () => {
    const workspace = solved();
    workspace.revisions.push({
      problemId: "unknown",
      nextReviewOn: "2026-01-01",
      lastReviewedOn: null,
      step: 0,
    });
    workspace.events[0].date = "2026-11-01";
    const result = revisionOverview(workspace, today);
    expect(result.unresolved).toBe(1);
    expect(result.queue).toEqual([]);
  });
  it("derives large history in stable order, retaining unknown historical labels", () => {
    const workspace = createWorkspace("fresh", today);
    workspace.events = Array.from({ length: 10_000 }, (_, i) => ({
      id: `past-${String(i).padStart(5, "0")}`,
      kind: "revision",
      date: "2026-10-29",
      problemId: "missing",
      label: "Retained original label",
    }));
    const result = revisionOverview(workspace, today);
    expect(result.history).toHaveLength(10_000);
    expect(result.history[0].id).toBe("past-00000");
    expect(result.completedToday).toBe(0);
  });
});

describe("existing scheduler and completion guards", () => {
  it("creates the first review tomorrow and rejects early or duplicate reviews", () => {
    const workspace = solved(["two-sum"], today);
    expect(workspace.revisions[0].nextReviewOn).toBe("2026-10-31");
    expect(
      workspaceReducer(workspace, {
        type: "complete-review",
        problemId: "two-sum",
        date: today,
      }),
    ).toBe(workspace);
    const reviewed = workspaceReducer(workspace, {
      type: "complete-review",
      problemId: "two-sum",
      date: "2026-10-31",
    });
    expect(reviewed.revisions[0]).toMatchObject({
      nextReviewOn: "2026-11-03",
      step: 1,
    });
    expect(
      workspaceReducer(reviewed, {
        type: "complete-review",
        problemId: "two-sum",
        date: "2026-10-31",
      }),
    ).toBe(reviewed);
  });
  it("advances overdue reviews from the actual date and repeats 30 days", () => {
    let record = solved().revisions[0];
    for (const [date, next] of [
      ["2026-10-30", "2026-11-02"],
      ["2026-11-09", "2026-11-16"],
      ["2026-12-25", "2027-01-08"],
      ["2027-01-08", "2027-02-07"],
      ["2027-02-07", "2027-03-09"],
    ]) {
      record = advanceRevision(record, date);
      expect(record.nextReviewOn).toBe(next);
    }
    expect(record.step).toBe(4);
  });
  it.each(["invalid-date", "2026-02-30"])(
    "rejects invalid calendar date %s",
    (date) => {
      const workspace = solved();
      expect(
        workspaceReducer(workspace, {
          type: "complete-review",
          problemId: "two-sum",
          date,
        }),
      ).toBe(workspace);
    },
  );
  it("rejects future reviewed dates, invalid steps and reviews lacking retained solves", () => {
    const workspace = solved();
    const record = workspace.revisions[0];
    expect(
      reviewIsDue(
        { ...record, lastReviewedOn: "2026-11-01" },
        workspace.events,
        today,
      ),
    ).toBe(false);
    expect(reviewIsDue({ ...record, step: 8 }, workspace.events, today)).toBe(
      false,
    );
    expect(reviewIsDue(record, [], today)).toBe(false);
  });
  it.each([
    ["2028-02-28", "2028-02-29"],
    ["2026-12-31", "2027-01-01"],
    ["2026-03-08", "2026-03-09"],
    ["2026-11-01", "2026-11-02"],
  ])("preserves local calendar boundaries %s → %s", (date, due) => {
    expect(solved(["two-sum"], date).revisions[0].nextReviewOn).toBe(due);
  });
});

describe("ephemeral session traversal", () => {
  it("skips once without success, can revisit, and finishes without loops", () => {
    const eligible = new Set(["a", "b"]);
    let session = startReviewSession(["a", "b", "a"]);
    session = skipReview(session, currentReview(session, eligible)!);
    expect(currentReview(session, eligible)).toBe("b");
    expect(session.completed).toEqual([]);
    session = confirmReview(session, "b");
    expect(currentReview(session, eligible)).toBeUndefined();
    session = revisitReview(session);
    expect(currentReview(session, eligible)).toBe("a");
    expect(confirmReview(confirmReview(session, "a"), "a").completed).toEqual([
      "b",
      "a",
    ]);
  });
  it("reconciles eligibility changes without crediting other browsers' completions", () => {
    const session = startReviewSession(["a", "b"]);
    expect(currentReview(session, new Set(["b"]))).toBe("b");
    expect(session.completed).toEqual([]);
    expect(currentReview(session, new Set())).toBeUndefined();
  });
});
