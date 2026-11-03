import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { CORE_ITEMS } from "@/data/core-cs/items";
import { CORE_SUBJECTS, getCoreSubject } from "@/data/core-cs/subjects";
import {
  itemSummary,
  publishedItems,
  publishedTopics,
  resolveStudyItem,
  studyItemHref,
} from "./catalog";
import {
  filterStudyItems,
  parseCoreFilters,
  relatedPublishedItems,
  subjectHref,
} from "./filters";
import {
  validateCurriculum,
  type CoreStudyItem,
  type CoreSubject,
} from "./model";
import { isNavigationActive, PAGES } from "@/data/navigation";

function copyItems(): CoreStudyItem[] {
  return structuredClone(CORE_ITEMS);
}
function osSubject(): CoreSubject {
  const subject = getCoreSubject("os");
  if (!subject) throw new Error("OS subject missing");
  return subject;
}

describe("Core CS authoring contract", () => {
  it("has 25 complete learning previews, five per subject, preserving the initial editorial IDs", () => {
    expect(validateCurriculum(CORE_SUBJECTS, CORE_ITEMS)).toEqual([]);
    expect(CORE_ITEMS.slice(0, 5).map((item) => item.id)).toEqual([
      "core:os:process-thread",
      "core:dbms:index-selection",
      "core:cn:https-request",
      "core:oop:composition-injection",
      "core:sql:left-join-counts",
    ]);
    expect(
      CORE_SUBJECTS.map((subject) => publishedItems(subject.id).length),
    ).toEqual([5, 5, 5, 5, 5]);
    expect(CORE_ITEMS).toHaveLength(25);
    expect(
      CORE_ITEMS.every(
        (item) =>
          item.editorial.status === "review-pending" &&
          item.editorial.reviewer === null &&
          item.editorial.reviewedOn === null,
      ),
    ).toBe(true);
  });
  it("preserves the original five article objects, including versions and metadata, byte-for-byte", () => {
    const digests = [
      "0ab2f9ad341c36fe2f25722ac29d878570e62efb520590344c271f4e4a961334",
      "8ebfc6b630f3c9ca37a65df579f22fa1eae9f8fbbc091143c1a897c3fcc97171",
      "73ecc19415b273150039af9a85ae236b1e02b17456b0514d07d7d76e903b179d",
      "585007cf8e9307b824012e73f0fa0148cfe419f1b90d35286e1b14f93549d806",
      "f469a0752f40ede2da415976d3f4c3f7eaa52c8fda15927898f1c6091586f41a",
    ];
    expect(
      CORE_ITEMS.slice(0, 5).map((item) =>
        createHash("sha256").update(JSON.stringify(item)).digest("hex"),
      ),
    ).toEqual(digests);
  });
  it("requires substantive explanations, worked examples, corrected misconceptions and observable rubrics", () => {
    for (const item of CORE_ITEMS) {
      expect(item.shortAnswer.length, item.id).toBeGreaterThan(150);
      expect(item.explanationMarkdown.length, item.id).toBeGreaterThan(600);
      expect(
        item.workedExamples.every((example) => example.markdown.length > 150),
        item.id,
      ).toBe(true);
      expect(item.misconceptions.length, item.id).toBeGreaterThanOrEqual(2);
      expect(item.recallChecklist.length, item.id).toBeGreaterThanOrEqual(3);
      expect(
        item.sources.every(
          (source) =>
            source.section &&
            source.version &&
            source.url.startsWith("https://"),
        ),
        item.id,
      ).toBe(true);
    }
  });
  it("rejects duplicate IDs, slugs and item ordering", () => {
    const items = copyItems();
    items.push(structuredClone(items[0]));
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /Duplicate item ID/,
    );
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /Duplicate os slug/,
    );
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /Duplicate os item order/,
    );
  });
  it("validates subject, topic and subtopic membership", () => {
    const items = copyItems();
    items[0].topicId = "not-a-topic";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /unknown topic\/subtopic/,
    );
    items[0].topicId = "processes";
    items[0].subtopicId = "other-subtopic";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /unknown topic\/subtopic/,
    );
    items[0].subtopicId = "execution-context";
    items[0].id = "core:sql:process-thread";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /mismatched subject prefix/,
    );
  });
  it("validates topic/subtopic uniqueness and all five subject definitions", () => {
    const subjects: CoreSubject[] = structuredClone(CORE_SUBJECTS);
    subjects[0].topics[0].subtopics.push(
      structuredClone(subjects[0].topics[0].subtopics[0]),
    );
    expect(validateCurriculum(subjects, CORE_ITEMS).join(" ")).toMatch(
      /Duplicate os\/processes subtopic/,
    );
    expect(validateCurriculum(subjects.slice(1), CORE_ITEMS).join(" ")).toMatch(
      /All five subjects/,
    );
  });
  it("rejects unsafe or malformed slugs and IDs", () => {
    const items = copyItems();
    items[0].slug = "../notes";
    items[0].id = "custom:pretend-core-item";
    expect(validateCurriculum(CORE_SUBJECTS, items).length).toBeGreaterThan(0);
  });
  it("requires complete content and HTTPS source metadata", () => {
    const items = copyItems();
    items[0].shortAnswer = " ";
    items[0].workedExamples = [];
    items[0].recallChecklist = [];
    items[0].sources[0].url = "javascript:alert(1)";
    expect(
      validateCurriculum(CORE_SUBJECTS, items).length,
    ).toBeGreaterThanOrEqual(4);
    items[0].sources[0].url = "https://user:password@example.com/source";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /credentials/,
    );
  });
  it("never confuses publication with reviewer approval", () => {
    const items = copyItems();
    items[0].editorial.status = "reviewed";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /real reviewer metadata/,
    );
    items[0].editorial.status = "review-pending";
    items[0].editorial.reviewer = "Not an approval";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /cannot claim reviewer approval/,
    );
  });
  it("rejects unresolved, self and unpublished cross-references", () => {
    const items = copyItems();
    items[0].relatedIds = ["core:os:unknown"];
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /invalid reference/,
    );
    items[0].relatedIds = [items[0].id];
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /invalid reference/,
    );
    items[0].relatedIds = [items[1].id];
    items[1].status = "draft";
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /references draft/,
    );
  });
  it("rejects prerequisite cycles", () => {
    const items = copyItems();
    items[0].prerequisiteIds = [items[1].id];
    items[1].prerequisiteIds = [items[0].id];
    expect(validateCurriculum(CORE_SUBJECTS, items).join(" ")).toMatch(
      /prerequisite cycle/,
    );
  });
});

describe("published-only resolution and browsing", () => {
  it("excludes drafts from counts, topics, subtopics and related navigation", () => {
    const items = copyItems().slice(0, 5);
    items[0].status = "draft";
    expect(publishedItems("os", items)).toEqual([]);
    expect(publishedTopics("os", items)).toEqual([]);
    expect(relatedPublishedItems(items[3], items)).toEqual([]);
  });
  it("resolves only exact subject/item deep links", () => {
    for (const item of CORE_ITEMS) {
      expect(resolveStudyItem(item.subject, item.slug)?.id).toBe(item.id);
      expect(studyItemHref(item)).toBe(`/core-cs/${item.subject}/${item.slug}`);
    }
    expect(resolveStudyItem("sql", "process-thread")).toBeUndefined();
    expect(resolveStudyItem("OS", "process-thread")).toBeUndefined();
    expect(resolveStudyItem("os", "../process-thread")).toBeUndefined();
    expect(getCoreSubject("recall")).toBeUndefined();
    expect(getCoreSubject("saved")).toBeUndefined();
  });
  it("sorts deterministically without mutating source data", () => {
    const items = copyItems().reverse();
    expect(publishedItems(undefined, items).map((item) => item.id)).toEqual(
      publishedItems().map((item) => item.id),
    );
    expect(items[0].subject).toBe("sql");
  });
  it("normalizes query input and safely ignores invalid/repeated filter values", () => {
    expect(
      parseCoreFilters(
        {
          q: "  thread  ",
          topic: "processes",
          kind: "Compare",
          level: "Foundation",
        },
        osSubject(),
      ),
    ).toEqual({
      q: "thread",
      topic: "processes",
      kind: "Compare",
      level: "Foundation",
    });
    expect(
      parseCoreFilters(
        { q: ["a", "b"], topic: "unknown", kind: "Fake", level: "Easy" },
        osSubject(),
      ),
    ).toEqual({ q: "", topic: "", kind: "", level: "" });
    expect(
      parseCoreFilters({ q: "x".repeat(201) }, osSubject()).q,
    ).toHaveLength(200);
    expect(
      parseCoreFilters({ topic: "processes" }, osSubject(), []).topic,
    ).toBe("");
  });
  it("searches title, objective, topic and subtopic, with real level/type filters", () => {
    const summaries = publishedItems().map(itemSummary);
    for (const q of ["shared resources", "execution context"])
      expect(
        filterStudyItems(
          summaries,
          osSubject(),
          parseCoreFilters({ q }, osSubject()),
        ),
      ).toHaveLength(1);
    expect(
      filterStudyItems(
        summaries,
        osSubject(),
        parseCoreFilters({ level: "Applied" }, osSubject()),
      ).map((item) => item.id),
    ).toEqual(["core:os:deadlock-starvation"]);
    for (const q of ["THREAD", "Processes"]) {
      expect(
        filterStudyItems(
          summaries,
          osSubject(),
          parseCoreFilters({ q }, osSubject()),
        ).map((item) => item.id),
      ).toEqual(["core:os:process-thread", "core:os:context-switching"]);
    }
    expect(
      filterStudyItems(
        summaries,
        osSubject(),
        parseCoreFilters({ kind: "Compare", topic: "processes" }, osSubject()),
      ),
    ).toHaveLength(1);
    expect(
      filterStudyItems(
        summaries,
        osSubject(),
        parseCoreFilters({ q: "unavailable" }, osSubject()),
      ),
    ).toEqual([]);
  });
  it("builds encoded filter URLs without arbitrary destinations", () => {
    expect(
      subjectHref("os", {
        q: "threads & stacks",
        topic: "processes",
        level: "",
        kind: "Compare",
      }),
    ).toBe("/core-cs/os?q=threads+%26+stacks&topic=processes&kind=Compare");
    expect(subjectHref("os")).toBe("/core-cs/os");
  });
  it("highlights Core nested routes only and preserves all registered modules", () => {
    expect(isNavigationActive("/core-cs/os/process-thread", "/core-cs")).toBe(
      true,
    );
    expect(isNavigationActive("/core-cs-other", "/core-cs")).toBe(false);
    expect(isNavigationActive("/problems/missing", "/problems")).toBe(false);
    expect(isNavigationActive("/dashboard", "/dashboard")).toBe(true);
    for (const route of [
      "/roadmap",
      "/analytics",
      "/aptitude",
      "/communication",
      "/friends",
    ])
      expect(PAGES.some((page) => page.href === route)).toBe(true);
  });
});
