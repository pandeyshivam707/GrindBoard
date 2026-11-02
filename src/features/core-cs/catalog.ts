import { CORE_ITEMS } from "@/data/core-cs/items";
import { CORE_SUBJECTS, getCoreSubject } from "@/data/core-cs/subjects";
import {
  validateCurriculum,
  type CoreItemSummary,
  type CoreStudyItem,
  type CoreSubjectId,
} from "./model";

const errors = validateCurriculum(CORE_SUBJECTS, CORE_ITEMS);
if (errors.length)
  throw new Error(`Invalid Core CS curriculum:\n${errors.join("\n")}`);

export function publishedItems(
  subject?: CoreSubjectId,
  items: readonly CoreStudyItem[] = CORE_ITEMS,
): CoreStudyItem[] {
  return items
    .filter(
      (item) =>
        item.status === "published" && (!subject || item.subject === subject),
    )
    .sort(
      (a, b) =>
        (getCoreSubject(a.subject)?.order ?? 0) -
          (getCoreSubject(b.subject)?.order ?? 0) ||
        a.order - b.order ||
        a.id.localeCompare(b.id, "en"),
    );
}

export function resolveStudyItem(
  subject: string,
  slug: string,
): CoreStudyItem | undefined {
  return publishedItems().find(
    (item) => item.subject === subject && item.slug === slug,
  );
}

export function studyItemHref(item: Pick<CoreItemSummary, "subject" | "slug">) {
  return `/core-cs/${item.subject}/${item.slug}`;
}

export function publishedTopics(
  subject: CoreSubjectId,
  items: readonly CoreStudyItem[] = CORE_ITEMS,
) {
  const available = publishedItems(subject, items);
  return (
    getCoreSubject(subject)
      ?.topics.filter((topic) =>
        available.some((item) => item.topicId === topic.id),
      )
      .sort((a, b) => a.order - b.order)
      .map((topic) => ({
        ...topic,
        subtopics: topic.subtopics
          .filter((subtopic) =>
            available.some(
              (item) =>
                item.topicId === topic.id && item.subtopicId === subtopic.id,
            ),
          )
          .sort((a, b) => a.order - b.order),
      })) ?? []
  );
}

export function itemSummary(item: CoreStudyItem): CoreItemSummary {
  const {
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
  } = item;
  return {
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
  };
}
