import type { CoreItemSummary, CoreStudyItem, CoreSubject } from "./model";

/** Public content only. Never put answers, scratch text or ratings in route parameters. */
export type RecallQuestion = CoreItemSummary & {
  prompt: string;
  subjectTitle: string;
  topicTitle: string;
};
export type RecallSelection =
  | { kind: "choose" }
  | { kind: "invalid"; message: string }
  | { kind: "ready"; label: string; questions: RecallQuestion[] };

export function recallHref(subject?: string, topic?: string, item?: string) {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (topic) params.set("topic", topic);
  if (item) params.set("item", item);
  return `/core-cs/recall${params.size ? `?${params}` : ""}`;
}

export function selectRecall(
  params: Record<string, string | string[] | undefined>,
  subjects: readonly CoreSubject[],
  items: readonly CoreStudyItem[],
): RecallSelection {
  const invalid = (): RecallSelection => ({
    kind: "invalid",
    message:
      "That recall selection is not available. Choose a published subject or open recall from a study article.",
  });
  if (
    Object.keys(params).some(
      (key) => !["subject", "topic", "item"].includes(key),
    )
  )
    return invalid();
  const { subject, topic, item } = params;
  if (
    [subject, topic, item].some(
      (value) =>
        Array.isArray(value) ||
        (typeof value === "string" && (!value || value.length > 120)),
    )
  )
    return invalid();
  if (subject === undefined && topic === undefined && item === undefined)
    return { kind: "choose" };
  const selected = subjects.find((entry) => entry.id === subject);
  if (!selected) return invalid();
  const selectedTopic = selected.topics.find((entry) => entry.id === topic);
  if (topic !== undefined && !selectedTopic) return invalid();
  const available = items.filter(
    (entry) =>
      entry.status === "published" &&
      entry.subject === selected.id &&
      (!topic || entry.topicId === topic),
  );
  const matching = (
    item ? available.filter((entry) => entry.id === item) : available
  )
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id, "en"))
    .slice(0, 5);
  if (!matching.length) return invalid();
  return {
    kind: "ready",
    label: item
      ? matching[0].title
      : `${selected.title}${selectedTopic ? `: ${selectedTopic.title}` : ""}`,
    questions: matching.map(
      ({
        id,
        subject,
        topicId,
        subtopicId,
        slug,
        order,
        title,
        objective,
        level,
        kind,
        prompt,
      }) => ({
        id,
        subject,
        topicId,
        subtopicId,
        slug,
        order,
        title,
        objective,
        level,
        kind,
        prompt,
        subjectTitle: selected.shortTitle,
        topicTitle:
          selected.topics.find((entry) => entry.id === topicId)?.title ??
          selected.title,
      }),
    ),
  };
}
