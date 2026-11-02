import { describe, expect, it } from "vitest";
import { CORE_ITEMS } from "@/data/core-cs/items";
import { CORE_SUBJECTS } from "@/data/core-cs/subjects";
import { selectRecall, recallHref } from "./recall-selection";
import {
  RECALL_RATINGS,
  recallReducer,
  recallSummary,
  startRecall,
} from "./recall-session";

describe("public recall selection", () => {
  it("chooses only published subject items, ordered deterministically, up to five", () => {
    for (const subject of CORE_SUBJECTS) {
      const selection = selectRecall(
        { subject: subject.id },
        CORE_SUBJECTS,
        [...CORE_ITEMS].reverse(),
      );
      expect(selection.kind).toBe("ready");
      if (selection.kind !== "ready") throw Error("Expected selection");
      expect(selection.questions).toHaveLength(5);
      expect(selection.questions.map((question) => question.order)).toEqual([
        0, 1, 2, 3, 4,
      ]);
      for (const question of selection.questions) {
        expect(question.subject).toBe(subject.id);
        for (const key of [
          "shortAnswer",
          "explanationMarkdown",
          "misconceptions",
          "recallChecklist",
          "workedExamples",
        ])
          expect(question).not.toHaveProperty(key);
      }
    }
  });
  it("supports chooser, topic and one-item launches", () => {
    expect(selectRecall({}, CORE_SUBJECTS, CORE_ITEMS)).toEqual({
      kind: "choose",
    });
    const topic = selectRecall(
      { subject: "os", topic: "synchronization" },
      CORE_SUBJECTS,
      CORE_ITEMS,
    );
    expect(
      topic.kind === "ready" && topic.questions.map((item) => item.slug),
    ).toEqual(["race-conditions", "deadlock-starvation"]);
    const one = selectRecall(
      { subject: "os", item: "core:os:virtual-memory" },
      CORE_SUBJECTS,
      CORE_ITEMS,
    );
    expect(
      one.kind === "ready" && one.questions.map((item) => item.slug),
    ).toEqual(["virtual-memory"]);
    expect(recallHref("os", undefined, "core:os:process-thread")).toBe(
      "/core-cs/recall?subject=os&item=core%3Aos%3Aprocess-thread",
    );
  });
  it.each([
    { subject: "unknown" },
    { subject: ["os", "sql"] },
    { topic: "processes" },
    { subject: "os", topic: "not-a-topic" },
    { subject: "os", topic: ["processes"] },
    { subject: "os", item: "core:sql:left-join-counts" },
    { subject: "os", item: "missing" },
    { subject: "os", item: ["core:os:process-thread"] },
    { subject: "os", topic: "memory", item: "core:os:process-thread" },
    { subject: "os", scratch: "private" },
    { subject: "" },
    { subject: "x".repeat(121) },
  ])("rejects malformed or inconsistent public parameters: %j", (params) => {
    expect(selectRecall(params, CORE_SUBJECTS, CORE_ITEMS).kind).toBe(
      "invalid",
    );
  });
  it("excludes drafts from selections and rejects direct draft launches", () => {
    const items = structuredClone(CORE_ITEMS);
    items[0].status = "draft";
    const selection = selectRecall({ subject: "os" }, CORE_SUBJECTS, items);
    expect(selection.kind === "ready" && selection.questions.length).toBe(4);
    expect(
      selectRecall({ subject: "os", item: items[0].id }, CORE_SUBJECTS, items)
        .kind,
    ).toBe("invalid");
  });
});

describe("ephemeral recall transitions", () => {
  it("deduplicates and bounds sessions without making an assessment on visit", () => {
    const state = startRecall(["a", "b", "a", "c", "d", "e", "f"]);
    expect(state.traversal.ids).toEqual(["a", "b", "c", "d", "e"]);
    expect(recallSummary(state)).toMatchObject({
      attempted: 0,
      assessed: 0,
      skipped: [],
    });
    expect(
      recallReducer(state, { type: "rate", id: "a", rating: "Can explain" }),
    ).toBe(state);
    expect(recallReducer(state, { type: "next", id: "a" })).toBe(state);
  });
  it("bounds scratch data, counts distinct attempts and requires explicit reveal before a rating", () => {
    let state = startRecall(["a"]);
    state = recallReducer(state, {
      type: "scratch",
      id: "a",
      value: "x".repeat(6000),
    });
    expect(state.scratch.a).toHaveLength(5000);
    state = recallReducer(state, {
      type: "scratch",
      id: "a",
      value: "new answer",
    });
    state = recallReducer(state, { type: "revealed", id: "a" });
    expect(state.attempted).toEqual(["a"]);
    for (const rating of RECALL_RATINGS)
      state = recallReducer(state, { type: "rate", id: "a", rating });
    expect(recallSummary(state)).toMatchObject({
      attempted: 1,
      assessed: 1,
      counts: [{ count: 0 }, { count: 0 }, { count: 1 }],
    });
    state = recallReducer(state, { type: "next", id: "a" });
    expect(state.currentId).toBeUndefined();
    expect(recallReducer(state, { type: "next", id: "a" })).toBe(state);
  });
  it("skips without assessing, ends without loops and deliberately revisits each skipped item", () => {
    let state = startRecall(["a", "b"]);
    state = recallReducer(state, { type: "skip", id: "a" });
    state = recallReducer(state, { type: "skip", id: "b" });
    expect(state.currentId).toBeUndefined();
    expect(recallSummary(state)).toMatchObject({
      attempted: 0,
      assessed: 0,
      skipped: ["a", "b"],
    });
    state = recallReducer(state, { type: "revisit" });
    expect(state.currentId).toBe("b");
    state = recallReducer(state, { type: "revealed", id: "b" });
    state = recallReducer(state, {
      type: "rate",
      id: "b",
      rating: "Partly explained",
    });
    state = recallReducer(state, { type: "next", id: "b" });
    expect(state.currentId).toBeUndefined();
    expect(state.traversal.skipped).toEqual(["a"]);
    state = recallReducer(state, { type: "revisit" });
    expect(state.currentId).toBe("a");
    expect(state.stage).toBe("think");
  });
  it("does not retain a tentative rating on skip or let stale clicks advance the next question", () => {
    let state = startRecall(["a", "b"]);
    state = recallReducer(state, { type: "revealed", id: "a" });
    state = recallReducer(state, {
      type: "rate",
      id: "a",
      rating: "Needs practice",
    });
    state = recallReducer(state, { type: "skip", id: "a" });
    expect(state.ratings).toEqual({});
    expect(recallReducer(state, { type: "skip", id: "a" })).toBe(state);
    expect(recallReducer(state, { type: "revealed", id: "a" })).toBe(state);
    expect(
      recallReducer(state, { type: "rate", id: "a", rating: "Can explain" }),
    ).toBe(state);
  });
  it("starts a clean independent session and clears all scratch and ratings on restart", () => {
    let state = startRecall(["a"]);
    state = recallReducer(state, {
      type: "scratch",
      id: "a",
      value: "private reasoning",
    });
    state = recallReducer(state, { type: "revealed", id: "a" });
    state = recallReducer(state, {
      type: "rate",
      id: "a",
      rating: "Can explain",
    });
    expect(recallReducer(state, { type: "reset" })).toEqual(startRecall(["a"]));
    expect(startRecall(["a"]).scratch).toEqual({});
    expect(startRecall([]).currentId).toBeUndefined();
  });
});
