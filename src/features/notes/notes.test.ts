import { describe, expect, it, vi } from "vitest";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  MAX_NOTE_BYTES,
  markdownError,
  newNote,
  noteSchema,
  readMarkdownFile,
  safeMarkdownFilename,
} from "./model";
import { markdownOutline, safeMarkdownUrl } from "./markdown";
import {
  createNotesRepository,
  NOTES_STORE,
  noteStorageMessage,
} from "@/lib/storage/notes-repository";
import { createNotesStore } from "./store";
import { MarkdownView } from "@/components/notes/markdown-view";
import { createAppData } from "@/data/workspaces";
import { appReducer } from "@/features/workspace/reducer";
import { parseStoredData } from "@/lib/storage/schema";
import { dashboardStats } from "@/lib/calculations/dashboard";

function note(workspace: "fresh" | "demo" = "fresh") {
  return {
    ...newNote(workspace),
    title: "Hash maps",
    markdown: "# Hash maps\r\n\r\nUse `Map`.\r\n",
    linkedProblemIds: ["two-sum"],
  };
}
const setup = () => {
  const factory = new IDBFactory();
  return { factory, repository: createNotesRepository(() => factory) };
};

describe("Markdown file boundaries and original source", () => {
  it("imports UTF-8, CRLF, Unicode, and BOM without rewriting the source", async () => {
    const source =
      "\uFEFF# Two Sum\r\n\r\n**नमस्ते**\r\n```js\r\nconst x = 1;\r\n```\r\n";
    const result = await readMarkdownFile(
      new File([source], "my-note.md", { type: "text/markdown" }),
    );
    expect(result).toEqual({
      title: "Two Sum",
      markdown: source,
      originalFilename: "my-note.md",
    });
  });
  it("falls back to the filename and accepts .markdown", async () => {
    expect(
      await readMarkdownFile(
        new File(["Some explanation"], "Linked Lists.markdown"),
      ),
    ).toMatchObject({ title: "Linked Lists" });
  });
  it("rejects unsupported formats, MIME types, empty and whitespace-only files", async () => {
    for (const file of [
      new File(["hello"], "test.txt"),
      new File(["hello"], "test.md", { type: "image/png" }),
      new File([], "test.md"),
      new File([" \n\t"], "test.md"),
    ])
      await expect(readMarkdownFile(file)).rejects.toThrow();
  });
  it("does not trust an extension: rejects binary, invalid UTF-8 and oversized content", async () => {
    for (const file of [
      new File([new Uint8Array([0, 1, 2])], "binary.md"),
      new File([new Uint8Array([255, 254])], "invalid.md"),
      new File(["a".repeat(MAX_NOTE_BYTES + 1)], "large.md"),
    ])
      await expect(readMarkdownFile(file)).rejects.toThrow();
    expect(markdownError("🟢".repeat(MAX_NOTE_BYTES / 2))).toContain(
      "too large",
    );
  });
  it("uses safe Markdown filenames without altering Markdown content", () => {
    expect(
      safeMarkdownFilename({ title: "../../CON", originalFilename: null }),
    ).toBe("-..-CON.md");
    expect(safeMarkdownFilename({ title: "CON", originalFilename: null })).toBe(
      "study-note.md",
    );
    expect(
      safeMarkdownFilename({
        title: "Changed title",
        originalFilename: "source.markdown",
      }),
    ).toBe("source.md");
  });
  it("validates note identity, links, workspace, timestamps, and content", () => {
    const original = note();
    expect(noteSchema.safeParse(original).success).toBe(true);
    for (const change of [
      { id: "toString" },
      { workspace: "other" },
      { linkedProblemIds: ["invented"] },
      { linkedProblemIds: ["two-sum", "two-sum"] },
      { updatedAt: "invalid" },
      { markdown: "" },
    ])
      expect(noteSchema.safeParse({ ...original, ...change }).success).toBe(
        false,
      );
  });
});

describe("safe Markdown presentation", () => {
  it("supports imported GitHub-style heading links with safe prefixed IDs and duplicate slugs", () => {
    const source =
      "[Jump](#basic-idea)\n\n## Basic idea\n\n## Basic idea\n\n## constructor";
    const html = renderToStaticMarkup(
      createElement(MarkdownView, { markdown: source }),
    );
    expect(html).toContain('href="#note-basic-idea"');
    expect(html).toContain('id="note-basic-idea"');
    expect(html).toContain('id="note-basic-idea-1"');
    expect(html).toContain('id="note-constructor"');
    expect(html).not.toContain('id="constructor"');
    const preview = renderToStaticMarkup(
      createElement(MarkdownView, {
        markdown: source,
        anchorPrefix: "preview-note-",
      }),
    );
    expect(preview).toContain('href="#preview-note-basic-idea"');
    expect(preview).toContain('id="preview-note-basic-idea"');
    expect(preview).not.toContain('id="note-basic-idea"');
  });
  it("omits only a repeated reader title without changing source or later anchors", () => {
    const source = "# A title\n\n## A section\n\nDetails.";
    const html = renderToStaticMarkup(
      createElement(MarkdownView, { markdown: source, omitTitle: "A title" }),
    );
    expect(html).not.toContain("<h1");
    const outline = markdownOutline(source, "A title");
    expect(outline).toHaveLength(1);
    expect(html).toContain(`id="${outline[0].id}"`);
    expect(source.startsWith("# A title")).toBe(true);
  });
  it("renders GFM, all heading levels, fenced code highlighting and math", () => {
    const source =
      "# One\n## Two\n### Three\n#### Four\n##### Five\n###### Six\n\n**bold** *italic* `inline`\n\n- [x] done\n- todo\n\n1. ordered\n\n> quote\n\n| Pattern | Cost |\n| --- | --- |\n| map | O(n) |\n\n```js\nconst answer = 42;\n```\n\n---\n\n$x^2$";
    const html = renderToStaticMarkup(
      createElement(MarkdownView, { markdown: source }),
    );
    for (const markup of [
      "<h1",
      "<h2",
      "<h3",
      "<h4",
      "<h5",
      "<h6",
      "<strong",
      "<em",
      "<ol",
      "<ul",
      "<table",
      "<blockquote",
      "<hr",
      "hljs-keyword",
      "katex",
      'type="checkbox"',
      'aria-label="Copy code"',
    ])
      expect(html).toContain(markup);
  });
  it("drops scripts, raw HTML, unsafe links, and all remote or relative images", () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownView, {
        markdown:
          '<script>window.hacked = true</script>\n\n<img src=x onerror="alert(1)">\n\n[bad](javascript:alert%281%29) [good](https://example.com)\n\n![relative](./picture.png) ![remote](https://example.com/tracker.png)',
      }),
    );
    expect(html).not.toMatch(/<script|<img|onerror=|href="javascript:/);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Image omitted");
  });
  it("restricts URL protocols and gives duplicate headings unique matching anchors", () => {
    for (const url of [
      "javascript:alert(1)",
      "data:text/html,x",
      "//evil.test/x",
      "./x",
      "file:///tmp/file",
    ])
      expect(safeMarkdownUrl(url)).toBe("");
    expect(safeMarkdownUrl("#heading-0")).toBe("#heading-0");
    const source = "# A\n\n## A\n\n## **Bold** `code`";
    const outline = markdownOutline(source);
    expect(new Set(outline.map((item) => item.id)).size).toBe(3);
    expect(outline[2].title).toBe("Bold code");
    const html = renderToStaticMarkup(
      createElement(MarkdownView, { markdown: source }),
    );
    for (const item of outline) expect(html).toContain(`id="${item.id}"`);
  });
});

describe("transactional browser-local document repository", () => {
  it("rolls back a failed native write and preserves the previously saved document", async () => {
    const { repository } = setup();
    const original = note();
    await repository.save(original);
    const put = vi
      .spyOn(IDBObjectStore.prototype, "put")
      .mockImplementationOnce(() => {
        throw new DOMException("Full", "QuotaExceededError");
      });
    try {
      await expect(
        repository.save(
          { ...original, markdown: "Unsaved edit" },
          original.updatedAt,
        ),
      ).rejects.toMatchObject({ name: "QuotaExceededError" });
    } finally {
      put.mockRestore();
    }
    expect((await repository.list("fresh")).notes).toEqual([original]);
  });
  it("round-trips original Markdown and exposes a versioned enumerable collection for a future backup", async () => {
    const { repository } = setup();
    const original = note();
    await repository.save(original);
    expect(await repository.readCollection("fresh")).toEqual({
      version: 1,
      workspace: "fresh",
      documents: [original],
    });
  });
  it("keeps same-filename imports separate and Fresh/Demo documents isolated", async () => {
    const { repository } = setup();
    const a = { ...note(), originalFilename: "same.md" };
    const b = { ...note(), originalFilename: "same.md" };
    const demo = note("demo");
    await repository.save(a);
    await repository.save(b);
    await repository.save(demo);
    expect((await repository.list("fresh")).notes).toHaveLength(2);
    expect((await repository.list("demo")).notes).toEqual([demo]);
    await repository.clear("fresh");
    expect((await repository.list("fresh")).notes).toEqual([]);
    expect((await repository.list("demo")).notes).toEqual([demo]);
  });
  it("edits links without duplicating/deleting the document or rewriting its source", async () => {
    const { repository } = setup();
    const original = note();
    await repository.save(original);
    const edited = {
      ...original,
      title: "Updated",
      linkedProblemIds: ["two-sum", "contains-duplicate"],
      updatedAt: new Date(Date.parse(original.updatedAt) + 1).toISOString(),
    };
    await repository.save(edited, original.updatedAt);
    const unlinked = {
      ...edited,
      linkedProblemIds: [],
      updatedAt: new Date(Date.parse(edited.updatedAt) + 1).toISOString(),
    };
    await repository.save(unlinked, edited.updatedAt);
    expect((await repository.list("fresh")).notes).toEqual([unlinked]);
    await repository.remove(unlinked);
    expect((await repository.list("fresh")).notes).toEqual([]);
  });
  it("rejects stale edits, stale deletes and new-ID collisions instead of overwriting", async () => {
    const { repository } = setup();
    const original = note();
    await repository.save(original);
    await expect(repository.save(original)).rejects.toThrow("changed");
    const edited = {
      ...original,
      markdown: "New content",
      updatedAt: new Date(Date.parse(original.updatedAt) + 1).toISOString(),
    };
    await repository.save(edited, original.updatedAt);
    await expect(
      repository.save({ ...original, markdown: "Stale" }, original.updatedAt),
    ).rejects.toThrow("changed");
    await expect(repository.remove(original)).rejects.toThrow("changed");
    expect((await repository.list("fresh")).notes).toEqual([edited]);
  });
  it("preserves corrupt records, displays a warning, and refuses incomplete collection reads", async () => {
    const { repository, factory } = setup();
    await repository.save(note());
    await new Promise<void>((resolve, reject) => {
      const request = factory.open("grindboard:markdown-notes", 1);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(NOTES_STORE, "readwrite");
        tx.objectStore(NOTES_STORE).put({
          id: "corrupt",
          workspace: "fresh",
          markdown: 2,
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
    const result = await repository.list("fresh");
    expect(result.notes).toHaveLength(1);
    expect(result.warning).toContain("preserved");
    await expect(repository.readCollection("fresh")).rejects.toThrow(
      "preserved",
    );
  });
  it("reports unavailable storage without treating it as an empty successful import", async () => {
    const repository = createNotesRepository(() => {
      throw new Error("Denied");
    });
    await expect(repository.save(note())).rejects.toThrow("Denied");
    expect(
      noteStorageMessage(new DOMException("Full", "QuotaExceededError")),
    ).toContain("not saved");
    expect(noteStorageMessage(new Error("Denied"))).toContain("unavailable");
  });
  it("does not publish a saved document until the persistence promise succeeds", async () => {
    const { repository } = setup();
    let finish: (() => void) | undefined;
    const store = createNotesStore("fresh", {
      ...repository,
      save: () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    });
    const original = note();
    const saving = store.save(original);
    await Promise.resolve();
    expect(store.getSnapshot()).toBeNull();
    finish?.();
    await saving;
    expect(store.getSnapshot()?.notes).toEqual([original]);
  });
  it("failed saves and wrong-workspace actions do not mutate a notes snapshot", async () => {
    const { repository } = setup();
    const store = createNotesStore("fresh", {
      ...repository,
      save: async () => {
        throw new DOMException("Full", "QuotaExceededError");
      },
    });
    await expect(store.save(note())).rejects.toThrow("Full");
    expect(store.getSnapshot()).toBeNull();
    await expect(store.save(note("demo"))).rejects.toThrow("Wrong workspace");
    expect(store.getSnapshot()).toBeNull();
  });
  it("does not change Phase 02 quick notes, events, bookmarks, tasks, or revisions", async () => {
    const { repository } = setup();
    let data = createAppData("2026-10-29");
    data = appReducer(data, {
      type: "problem-note",
      problemId: "two-sum",
      notes: "Old plain text",
    });
    const encoded = JSON.stringify(data);
    const before = dashboardStats(data.workspaces.demo, "2026-10-29");
    const document = note("demo");
    await repository.save(document);
    await repository.remove(document);
    expect(JSON.stringify(data)).toBe(encoded);
    expect(parseStoredData(encoded)).toEqual(data);
    expect(dashboardStats(data.workspaces.demo, "2026-10-29")).toEqual(before);
    expect(data.workspaces.demo.problemPreferences["two-sum"].notes).toBe(
      "Old plain text",
    );
  });
});
