import {
  LEVELS,
  QUESTION_TYPES,
  type CoreItemSummary,
  type CoreSubject,
  type CoreStudyItem,
} from "./model";

export type CoreSearchParams = Record<string, string | string[] | undefined>;
export interface CoreFilters {
  q: string;
  topic: string;
  level: string;
  kind: string;
}

export function parseCoreFilters(
  params: CoreSearchParams,
  subject: CoreSubject,
  publishedTopicIds?: readonly string[],
): CoreFilters {
  const scalar = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : "";
  const level = scalar(params.level);
  const kind = scalar(params.kind);
  const topic = scalar(params.topic);
  return {
    q: scalar(params.q).trim().slice(0, 200),
    topic:
      subject.topics.some((entry) => entry.id === topic) &&
      (!publishedTopicIds || publishedTopicIds.includes(topic))
        ? topic
        : "",
    level: LEVELS.some((entry) => entry === level) ? level : "",
    kind: QUESTION_TYPES.some((entry) => entry === kind) ? kind : "",
  };
}

export function filterStudyItems(
  items: readonly CoreItemSummary[],
  subject: CoreSubject,
  filters: CoreFilters,
) {
  const query = filters.q.normalize("NFKC").toLocaleLowerCase("en");
  return items
    .filter((item) => {
      const topic = subject.topics.find((topic) => topic.id === item.topicId);
      const haystack = [
        item.title,
        item.objective,
        topic?.title,
        topic?.subtopics.find((subtopic) => subtopic.id === item.subtopicId)
          ?.title,
      ]
        .join(" ")
        .normalize("NFKC")
        .toLocaleLowerCase("en");
      return (
        item.subject === subject.id &&
        (!query || haystack.includes(query)) &&
        (!filters.topic || item.topicId === filters.topic) &&
        (!filters.level || item.level === filters.level) &&
        (!filters.kind || item.kind === filters.kind)
      );
    })
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id, "en"));
}

export function subjectHref(subject: string, filters?: Partial<CoreFilters>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters ?? {}))
    if (value) query.set(key, value);
  return `/core-cs/${subject}${query.size ? `?${query}` : ""}`;
}

export function relatedPublishedItems(
  item: CoreStudyItem,
  items: readonly CoreStudyItem[],
) {
  return items.filter(
    (entry) =>
      entry.status === "published" && item.relatedIds.includes(entry.id),
  );
}
