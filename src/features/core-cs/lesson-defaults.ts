import type { CoreItemSummary } from "./model";
import type { TaskInput } from "@/types/workspace";
import type { NoteCreationDefaults } from "@/features/notes/model";

export type LessonIdentity = Pick<
  CoreItemSummary,
  "id" | "subject" | "slug" | "title"
>;
const bounded = (value: string, limit: number) =>
  value.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
const escapeMarkdown = (value: string) =>
  value.replace(/[\\`*_{}[\]()<>#!|]/g, "\\$&");

/** Recheck the safe source shape before putting it in editable defaults/Markdown. */
export function lessonSourceUrl(
  item: LessonIdentity,
  value: string | null,
): string | null {
  if (
    !value ||
    !/^(os|dbms|cn|oop|sql)$/.test(item.subject) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)
  )
    return null;
  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const placeholder = ["example.com", "example.org", "example.net"].some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    );
    if (
      (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      placeholder ||
      url.pathname !== `/core-cs/${item.subject}/${item.slug}` ||
      value.length > 2048
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function coreLessonDefaults(
  item: LessonIdentity,
  canonicalUrl: string | null,
): {
  task: Pick<TaskInput, "title" | "category" | "url">;
  note: NoteCreationDefaults;
} {
  const title = item.title.replace(/\s+/g, " ").trim();
  const source = lessonSourceUrl(item, canonicalUrl);
  return {
    task: {
      title: bounded(`Revise ${title}`, 120),
      category: "Core CS",
      url: source ?? "",
    },
    note: {
      title: bounded(`${title} — Study notes`, 160),
      markdown: `# ${escapeMarkdown(title)}\n\n${source ? `Source: [Core CS lesson](${source.replaceAll("(", "%28").replaceAll(")", "%29")})` : `Source: Core CS / ${escapeMarkdown(title)} (no canonical URL configured)`}\n\n## My understanding\n\n## Example\n\n## Questions to revisit\n`,
    },
  };
}
