"use client";
import {
  createContext,
  useContext,
  useState,
  type ComponentProps,
} from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import type { ExtraProps } from "react-markdown";
import type { Nodes } from "hast";
import { Check, Copy } from "lucide-react";
import {
  remarkHeadingIds,
  remarkOmitRepeatedTitle,
  safeMarkdownUrl,
} from "@/features/notes/markdown";
import "katex/dist/katex.min.css";
import "@/styles/markdown.css";

function plainText(node: Nodes): string {
  if ("value" in node) return node.value;
  return "children" in node ? node.children.map(plainText).join("") : "";
}
function CodeBlock({ node, children }: ComponentProps<"pre"> & ExtraProps) {
  const [notice, setNotice] = useState("");
  const code = node?.children.find(
    (child) => child.type === "element" && child.tagName === "code",
  );
  const classes = code?.type === "element" ? code.properties.className : [];
  const language = Array.isArray(classes)
    ? classes
        .find((name) => String(name).startsWith("language-"))
        ?.toString()
        .slice(9)
    : undefined;
  return (
    <div className="markdown-code">
      <div className="markdown-code-toolbar">
        <span>{language || "text"}</span>
        <button
          type="button"
          onClick={async () => {
            try {
              if (!navigator.clipboard) throw new Error("Unavailable");
              await navigator.clipboard.writeText(
                code ? plainText(code).replace(/\r\n?/g, "\n") : "",
              );
              setNotice("Copied");
            } catch {
              setNotice("Copy unavailable. Select the code to copy it.");
            }
          }}
          aria-label="Copy code"
        >
          {notice === "Copied" ? <Check size={14} /> : <Copy size={14} />} Copy
        </button>
      </div>
      <pre tabIndex={0} aria-label={`${language || "Plain text"} code`}>
        {children}
      </pre>
      {notice && (
        <span className="markdown-copy-notice" role="status">
          {notice}
        </span>
      )}
    </div>
  );
}
const TaskLabel = createContext("Markdown task");
function MarkdownListItem({
  node,
  children,
  className,
}: ComponentProps<"li"> & ExtraProps) {
  const label = node
    ? node.children
        .filter(
          (child) =>
            !(child.type === "element" && ["ul", "ol"].includes(child.tagName)),
        )
        .map(plainText)
        .join("")
        .trim()
    : "Markdown task";
  return (
    <li className={className}>
      <TaskLabel.Provider value={label}>{children}</TaskLabel.Provider>
    </li>
  );
}
function MarkdownCheckbox({ checked }: ComponentProps<"input">) {
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled
      readOnly
      aria-label={useContext(TaskLabel) || "Markdown task"}
    />
  );
}
export function MarkdownView({
  markdown,
  omitTitle,
  anchorPrefix,
}: {
  markdown: string;
  omitTitle?: string;
  anchorPrefix?: string;
}) {
  return (
    <div className="markdown-body">
      <Markdown
        skipHtml
        remarkPlugins={[
          remarkGfm,
          remarkMath,
          [remarkHeadingIds, anchorPrefix],
          [remarkOmitRepeatedTitle, omitTitle],
        ]}
        rehypePlugins={[
          [rehypeKatex, { trust: false, throwOnError: false }],
          [rehypeHighlight, { detect: false, ignoreMissing: true }],
        ]}
        urlTransform={safeMarkdownUrl}
        components={{
          pre: CodeBlock,
          li: MarkdownListItem,
          input: MarkdownCheckbox,
          a: ({ href, children }) =>
            href ? (
              <a
                href={href}
                {...(!href.startsWith("#")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
          img: ({ alt }) => (
            <span className="markdown-image-note">
              [Image omitted{alt ? `: ${alt}` : ""} — standalone imports do not
              include image assets]
            </span>
          ),
          table: ({ node, children }) => (
            <div
              className="markdown-table-scroll"
              role="region"
              aria-label={`Markdown table, line ${node?.position?.start.line ?? 0}`}
              tabIndex={0}
            >
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
