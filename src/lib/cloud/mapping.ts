import { z } from "zod";
import { workspaceSchema } from "@/lib/storage/schema";
import { noteSchema } from "@/features/notes/model";
import type { Database } from "@/types/database.generated";
import type { Workspace } from "@/types/workspace";
import type { MarkdownNote } from "@/types/notes";
import { CloudError } from "./errors";

export type Table = keyof Database["public"]["Tables"];
export type Row<T extends Table> = Database["public"]["Tables"][T]["Row"];
export type WorkspaceRows = {
  settings: Row<"user_settings">;
  custom: Row<"custom_problems">[];
  preferences: Row<"problem_preferences">[];
  tasks: Row<"study_tasks">[];
  events: Row<"study_events">[];
  revisions: Row<"revision_records">[];
  corePreferences: Row<"core_item_preferences">[];
};
export const isoTimestamp = (value: string) =>
  z.iso.datetime().parse(new Date(value).toISOString());
export function mapWorkspace(rows: WorkspaceRows): Workspace {
  const candidate = {
    mode: "fresh",
    displayName: rows.settings.workspace_display_name,
    weeklyGoal: rows.settings.weekly_goal,
    coreItemPreferences: Object.fromEntries(
      rows.corePreferences.map((p) => {
        isoTimestamp(p.updated_at);
        return [p.core_item_id, { bookmarked: p.bookmarked, needsPractice: p.needs_practice }];
      }),
    ),
    customProblems: rows.custom.map((p) => ({
      id: p.id,
      title: p.title,
      topic: p.topic,
      difficulty: p.difficulty,
      description: p.description,
      url: p.url,
      origin: "custom",
      sourceTopicUrl: "",
      archived: p.archived,
      createdAt: isoTimestamp(p.created_at),
      updatedAt: isoTimestamp(p.updated_at),
    })),
    problemPreferences: Object.fromEntries(
      rows.preferences.map((p) => [
        p.problem_id,
        { attempted: p.attempted, bookmarked: p.bookmarked, notes: p.notes },
      ]),
    ),
    tasks: rows.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      problemId: t.problem_id,
      url: t.url,
      completedOn: t.completed_on,
    })),
    events: rows.events.map((e) => ({
      id: e.id,
      kind: e.kind,
      date: e.date,
      problemId: e.problem_id,
      label: e.label,
    })),
    revisions: rows.revisions.map((r) => ({
      problemId: r.problem_id,
      lastReviewedOn: r.last_reviewed_on,
      nextReviewOn: r.next_review_on,
      step: r.step,
    })),
  };
  // Reuse the existing domain schema, including collection limits, reference
  // ownership, duplicate IDs and solve/revision checks. Never discard bad rows.
  const parsed = workspaceSchema.safeParse(candidate);
  if (!parsed.success)
    throw new CloudError(
      "error",
      "Cloud data could not be validated completely. No partial progress is displayed or overwritten. Refresh or contact the project owner.",
    );
  return parsed.data;
}

export function mapNote(
  row: Row<"markdown_notes">,
  links: readonly string[],
): MarkdownNote {
  const parsed = noteSchema.safeParse({
    id: row.id,
    workspace: "fresh",
    title: row.title,
    markdown: row.markdown,
    originalFilename: row.original_filename,
    createdAt: isoTimestamp(row.created_at),
    updatedAt: isoTimestamp(row.updated_at),
    linkedProblemIds: [...links],
  });
  if (!parsed.success)
    throw new CloudError(
      "error",
      "A cloud Markdown document could not be read completely. Its original source is preserved on the server; no partial collection was substituted.",
    );
  return parsed.data;
}

export interface Page<T> {
  data: T[] | null;
  count: number | null;
  error: unknown;
}
export async function readAllPages<T>(
  read: (start: number, end: number) => PromiseLike<Page<T>>,
  key: (row: T) => string,
): Promise<T[]> {
  const rows: T[] = [],
    keys = new Set<string>();
  let expected: number | undefined;
  do {
    const page = await read(rows.length, rows.length + 199);
    if (page.error) throw page.error;
    if (
      !page.data ||
      page.count === null ||
      page.count < 0 ||
      !Number.isSafeInteger(page.count)
    )
      throw new CloudError(
        "error",
        "The cloud response was incomplete. Refresh before viewing final progress.",
      );
    expected ??= page.count;
    if (page.count !== expected)
      throw new CloudError(
        "conflict",
        "Cloud data changed while loading. Refresh to load a complete snapshot.",
      );
    if (
      (!page.data.length && rows.length < expected) ||
      rows.length + page.data.length > expected
    )
      throw new CloudError(
        "error",
        "Cloud history was incomplete. No final statistics were calculated. Retry loading.",
      );
    for (const row of page.data) {
      const id = key(row);
      if (keys.has(id))
        throw new CloudError(
          "conflict",
          "Cloud data changed between pages. Refresh to load a complete snapshot.",
        );
      keys.add(id);
      rows.push(row);
    }
  } while (rows.length < expected);
  return rows;
}
