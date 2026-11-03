import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CORE_ITEMS } from "@/data/core-cs/items";
import { createWorkspace } from "@/data/workspaces";
import { workspaceReducer } from "@/features/workspace/reducer";
import { dashboardStats } from "@/lib/calculations/dashboard";
import { newNote, noteSchema } from "@/features/notes/model";
import { MarkdownView } from "@/components/notes/markdown-view";
import { canonicalCoreLessonUrl } from "./canonical-url";
import { coreLessonDefaults, lessonSourceUrl } from "./lesson-defaults";

const item = CORE_ITEMS[0];
const origin = "https://study.grindboard.test";
const source = `${origin}/core-cs/os/process-thread`;
describe("configured canonical Core lesson URLs", () => {
  it("uses only an explicit HTTPS origin and an exact published allowlisted lesson", () => {
    expect(canonicalCoreLessonUrl(origin, "os", "process-thread")).toBe(source);
    expect(canonicalCoreLessonUrl(`${origin}/`, "os", "process-thread")).toBe(
      source,
    );
    expect(
      canonicalCoreLessonUrl("http://127.0.0.1:3100", "os", "process-thread"),
    ).toBe("http://127.0.0.1:3100/core-cs/os/process-thread");
    expect(
      canonicalCoreLessonUrl("http://[::1]:3100", "os", "process-thread"),
    ).toBe("http://[::1]:3100/core-cs/os/process-thread");
    for (const [subject, slug] of [
      ["OS", "process-thread"],
      ["os", "../process-thread"],
      ["sql", "process-thread"],
      ["unknown", "id"],
    ])
      expect(canonicalCoreLessonUrl(origin, subject, slug)).toBeNull();
  });
  it("does not infer preview URLs, accept placeholders, credentials, paths or unsafe protocols", () => {
    for (const value of [
      undefined,
      "",
      "not a url",
      "javascript:alert(1)",
      "//study.grindboard.test",
      "http://study.grindboard.test",
      `${origin}/preview`,
      `${origin}?next=evil`,
      `${origin}#preview`,
      "https://user:password@study.grindboard.test",
      "https://example.com",
      "https://preview.example.org",
      "https://example.net",
    ])
      expect(canonicalCoreLessonUrl(value, "os", "process-thread")).toBeNull();
    expect(coreLessonDefaults(item, null).task.url).toBe("");
    expect(coreLessonDefaults(item, null).note.markdown).not.toContain(
      "https://",
    );
  });
  it("rechecks the exact source path before seeding editable Markdown or tasks", () => {
    expect(lessonSourceUrl(item, source)).toBe(source);
    for (const value of [
      "https://example.com/core-cs/os/process-thread",
      `${source}?preview=1`,
      `${source}#answer`,
      `${origin}/core-cs/os/other`,
      `javascript:${source}`,
      "https://user:password@study.grindboard.test/core-cs/os/process-thread",
    ]) {
      expect(lessonSourceUrl(item, value)).toBeNull();
      expect(coreLessonDefaults(item, value).task.url).toBe("");
      expect(coreLessonDefaults(item, value).note.markdown).toContain(
        "no canonical URL configured",
      );
    }
  });
});

describe("Core study defaults reuse existing task and note contracts", () => {
  it("seeds editable bounded content, not IDs, whole answers or hidden relationships", () => {
    const defaults = coreLessonDefaults(item, source);
    expect(defaults.task).toEqual({
      title: `Revise ${item.title}`,
      category: "Core CS",
      url: source,
    });
    expect(defaults.note.title).toBe(`${item.title} — Study notes`);
    expect(defaults.note.markdown).toContain(
      `Source: [Core CS lesson](${source})`,
    );
    expect(defaults.note.markdown).toContain("## My understanding");
    expect(defaults.note.markdown).not.toContain(item.shortAnswer);
    expect(defaults.note).not.toHaveProperty("linkedProblemIds");
    const long = coreLessonDefaults({ ...item, title: "🙂".repeat(200) }, null);
    expect(long.task.title.length).toBeLessThanOrEqual(120);
    expect(long.note.title!.length).toBeLessThanOrEqual(160);
    expect(long.task.title).not.toMatch(/[\uD800-\uDBFF]$/);
  });
  it("creates normal Core CS tasks and task activity without adding solves, revisions or goal changes", () => {
    const date = "2026-11-03";
    const original = createWorkspace("fresh", date);
    const defaults = coreLessonDefaults(item, source);
    const created = workspaceReducer(original, {
      type: "save-task",
      id: "core-test-task",
      date,
      task: { ...defaults.task, problemId: null },
    });
    expect(created.tasks[0]).toMatchObject({
      ...defaults.task,
      problemId: null,
      completedOn: null,
    });
    expect(created.events).toEqual(original.events);
    const completed = workspaceReducer(created, {
      type: "toggle-task",
      id: "core-test-task",
      date,
    });
    expect(completed.events).toEqual([
      {
        id: "task:core-test-task",
        kind: "task",
        problemId: null,
        date,
        label: defaults.task.title,
      },
    ]);
    expect(dashboardStats(completed, date)).toMatchObject({
      current: 1,
      solved: 0,
    });
    expect(completed.revisions).toEqual(original.revisions);
    expect(completed.weeklyGoal).toBe(original.weeklyGoal);
  });
  it("uses UUIDs, mode and timestamps from newNote; the seed never becomes a DSA relationship", () => {
    const defaults = coreLessonDefaults(item, source);
    const notes = [
      newNote("demo", [], defaults.note),
      newNote("fresh", [], defaults.note),
    ];
    expect(notes[0].id).not.toBe(notes[1].id);
    expect(notes.map((note) => note.workspace)).toEqual(["demo", "fresh"]);
    for (const note of notes) {
      expect(noteSchema.safeParse(note).success).toBe(true);
      expect(note.linkedProblemIds).toEqual([]);
      expect(note.originalFilename).toBeNull();
      expect(note.createdAt).toBe(note.updatedAt);
      expect(
        noteSchema.safeParse({ ...note, linkedProblemIds: [item.id] }).success,
      ).toBe(false);
    }
    expect(newNote("demo")).toMatchObject({
      title: "",
      markdown: "",
      linkedProblemIds: [],
    });
    expect(newNote("demo", ["two-sum"])).toMatchObject({
      title: "",
      markdown: "",
      linkedProblemIds: ["two-sum"],
    });
  });
  it("preserves exact supplied Markdown bytes, including CRLF/BOM, and safely renders visible provenance", () => {
    const markdown = "\uFEFF# My explanation\r\n\r\n**Original** notes.\r\n";
    expect(newNote("fresh", [], { title: "Mine", markdown }).markdown).toBe(
      markdown,
    );
    const seed = coreLessonDefaults(
      { ...item, title: "Topic [unsafe](javascript:bad) <script>" },
      source,
    );
    const html = renderToStaticMarkup(
      createElement(MarkdownView, { markdown: seed.note.markdown! }),
    );
    expect(html).toContain(`href="${source}"`);
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain("<script>");
    expect(seed.note.markdown).toContain("\\[unsafe\\]");
  });
});
