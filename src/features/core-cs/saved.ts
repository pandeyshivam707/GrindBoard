import { CORE_SUBJECTS } from "@/data/core-cs/subjects";
import {
  coreItemIdSchema,
  type CoreItemPreference,
  type CoreItemSummary,
} from "./model";
import type { CoreSearchParams } from "./filters";

export interface SavedFilters {
  q: string;
  subject: string;
  status: "all" | "bookmarked" | "practice";
}
export function parseSavedFilters(params: CoreSearchParams): SavedFilters {
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 200) : "",
    subject: CORE_SUBJECTS.some((s) => s.id === params.subject)
      ? String(params.subject)
      : "",
    status:
      params.status === "bookmarked" || params.status === "practice"
        ? params.status
        : "all",
  };
}
export function savedConcepts(
  preferences: Readonly<Record<string, CoreItemPreference>>,
  available: readonly CoreItemSummary[],
  filters: SavedFilters,
) {
  const byId = new Map(available.map((item) => [item.id, item]));
  const all = Object.entries(preferences)
    .filter(
      ([id, flags]) =>
        coreItemIdSchema.safeParse(id).success &&
        (flags.bookmarked || flags.needsPractice),
    )
    .map(([id, flags]) => {
      const item = byId.get(id);
      const subject = CORE_SUBJECTS.find((s) => s.id === id.split(":")[1]);
      const topic = subject?.topics.find((t) => t.id === item?.topicId);
      return { id, flags, item, subject, topic };
    })
    .sort(
      (a, b) =>
        (a.item?.title ?? a.id).localeCompare(b.item?.title ?? b.id, "en") ||
        a.id.localeCompare(b.id, "en"),
    );
  const query = filters.q.normalize("NFKC").toLocaleLowerCase("en");
  return {
    counts: {
      all: all.length,
      bookmarked: all.filter((e) => e.flags.bookmarked).length,
      practice: all.filter((e) => e.flags.needsPractice).length,
    },
    entries: all.filter((entry) => {
      const text = [
        entry.item?.title,
        entry.topic?.title,
        entry.topic?.subtopics.find((t) => t.id === entry.item?.subtopicId)
          ?.title,
        !entry.item ? entry.id : "",
      ]
        .join(" ")
        .normalize("NFKC")
        .toLocaleLowerCase("en");
      return (
        (!filters.subject || entry.subject?.id === filters.subject) &&
        (filters.status === "all" ||
          (filters.status === "bookmarked"
            ? entry.flags.bookmarked
            : entry.flags.needsPractice)) &&
        (!query || text.includes(query))
      );
    }),
  };
}
