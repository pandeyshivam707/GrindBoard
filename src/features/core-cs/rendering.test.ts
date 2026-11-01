import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarkdownView } from "@/components/notes/markdown-view";
import { SystemDiagram } from "@/components/core-cs/system-diagram";

describe("safe Core CS presentation reuses the existing Markdown boundary", () => {
  it("omits raw HTML, unsafe links and remote image loading", () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownView, {
        markdown:
          "<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n\n![remote](https://example.com/private.png)\n\n[safe](https://example.com/source)",
        anchorPrefix: "core-test-",
      }),
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<img");
    expect(html).toContain("Image omitted");
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it("isolates duplicate heading IDs and rewrites fragment links", () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownView, {
        markdown: "### Example\n\n### Example\n\n[First](#example)",
        anchorPrefix: "core-os-example-",
      }),
    );
    expect(html).toContain('id="core-os-example-example"');
    expect(html).toContain('id="core-os-example-example-1"');
    expect(html).toContain('href="#core-os-example-example"');
  });
  it("formats code and renders trusted diagrams with equivalent text", () => {
    const code = renderToStaticMarkup(
      createElement(MarkdownView, { markdown: "```sql\nSELECT 1;\n```" }),
    );
    expect(code).toContain("Copy code");
    expect(code).toContain("sql code");
    for (const id of ["thread-sharing", "https-request"] as const) {
      const html = renderToStaticMarkup(createElement(SystemDiagram, { id }));
      expect(html).toContain("<figure");
      expect(html).toContain("aria-label");
      expect(html).toContain("<figcaption");
      expect(html).not.toContain("<svg");
    }
  });
});
