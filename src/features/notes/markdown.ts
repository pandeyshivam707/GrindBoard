import { unified, type Plugin } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type { Root, Nodes, Heading } from "mdast";
import GithubSlugger from "github-slugger";

function text(node: Nodes): string {
  if ("value" in node) return typeof node.value === "string" ? node.value : "";
  return "children" in node ? node.children.map(text).join("") : "";
}
function headings(
  tree: Root,
  visit: (heading: Heading, id: string, slug: string) => void,
) {
  const slugger = new GithubSlugger();
  function walk(node: Nodes) {
    if (node.type === "heading") {
      const slug = slugger.slug(text(node)) || slugger.slug("section");
      // Prefix untrusted IDs to avoid clobbering DOM/browser properties.
      visit(node, `note-${slug}`, slug);
    }
    if ("children" in node) node.children.forEach(walk);
  }
  walk(tree);
}
export function markdownDocument(markdown: string, omitTitle?: string) {
  const outline: { id: string; depth: number; title: string }[] = [];
  let titleId: string | undefined;
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  headings(tree, (heading, id) => {
    if (
      heading === tree.children[0] &&
      heading.depth === 1 &&
      text(heading).trim() === omitTitle?.trim()
    )
      titleId = id;
    else outline.push({ id, depth: heading.depth, title: text(heading) });
  });
  return { outline, titleId };
}
export function markdownOutline(markdown: string, omitTitle?: string) {
  return markdownDocument(markdown, omitTitle).outline;
}
export const remarkHeadingIds: Plugin<[string?], Root> =
  (prefix = "note-") =>
  (tree) => {
    const anchors = new Map<string, string>();
    const ids = new Set<string>();
    headings(tree, (heading, id, slug) => {
      id = prefix === "note-" ? id : `${prefix}${slug}`;
      anchors.set(slug, id);
      ids.add(id);
      heading.data = {
        ...heading.data,
        hProperties: { ...heading.data?.hProperties, id },
      };
    });
    function linkAnchors(node: Nodes) {
      if (node.type === "link" && node.url.startsWith("#")) {
        try {
          const fragment = decodeURIComponent(node.url.slice(1));
          if (anchors.has(fragment)) node.url = `#${anchors.get(fragment)}`;
          else if (ids.has(fragment)) node.url = `#${fragment}`;
        } catch {
          /* Malformed fragments remain harmless text/fragment URLs. */
        }
      }
      if ("children" in node) node.children.forEach(linkAnchors);
    }
    linkAnchors(tree);
  };
export const remarkOmitRepeatedTitle: Plugin<[string?], Root> =
  (title) => (tree) => {
    const first = tree.children[0];
    if (
      title &&
      first?.type === "heading" &&
      first.depth === 1 &&
      text(first).trim() === title.trim()
    )
      tree.children.shift();
  };
export function safeMarkdownUrl(value: string): string {
  if (value.startsWith("#")) return value;
  try {
    const parsed = new URL(value);
    return ["https:", "http:", "mailto:"].includes(parsed.protocol)
      ? parsed.href
      : "";
  } catch {
    return "";
  }
}
