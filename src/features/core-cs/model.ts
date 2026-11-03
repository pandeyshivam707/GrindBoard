import { z } from "zod";

export const SUBJECT_IDS = ["os", "dbms", "cn", "oop", "sql"] as const;
export const LEVELS = ["Foundation", "Applied"] as const;
export const QUESTION_TYPES = ["Explain", "Compare", "Trace", "Query"] as const;
export const DIAGRAM_IDS = ["thread-sharing", "https-request"] as const;
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
const order = z.number().int().nonnegative();
// Syntax, not publication: retained preferences may outlive an available article.
export const coreItemIdSchema = z.string().regex(
  /^core:(os|dbms|cn|oop|sql):[a-z0-9]+(?:-[a-z0-9]+)*$/,
);
export const coreItemPreferenceSchema = z.strictObject({
  bookmarked: z.boolean(),
  needsPractice: z.boolean(),
});
export type CoreItemPreference = z.infer<typeof coreItemPreferenceSchema>;
const sourceUrl = z
  .string()
  .url()
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "Sources must use HTTPS without credentials");

export const subjectSchema = z.object({
  id: z.enum(SUBJECT_IDS),
  title: text,
  shortTitle: text,
  description: text,
  order,
  topics: z
    .array(
      z.object({
        id: slug,
        title: text,
        description: text,
        order,
        subtopics: z.array(z.object({ id: slug, title: text, order })).min(1),
      }),
    )
    .min(1),
});

export const studyItemSchema = z.object({
  id: coreItemIdSchema,
  subject: z.enum(SUBJECT_IDS),
  topicId: slug,
  subtopicId: slug,
  slug,
  order,
  title: text,
  objective: text,
  prompt: text,
  level: z.enum(LEVELS),
  kind: z.enum(QUESTION_TYPES),
  status: z.enum(["draft", "published"]),
  contentVersion: z.number().int().positive(),
  prerequisites: z.array(text),
  prerequisiteIds: z.array(text),
  shortAnswer: text,
  explanationMarkdown: text,
  workedExamples: z
    .array(
      z.object({
        title: text,
        markdown: text,
        diagram: z.enum(DIAGRAM_IDS).nullable(),
      }),
    )
    .min(1),
  misconceptions: z.array(z.object({ claim: text, correction: text })).min(1),
  recallChecklist: z.array(text).min(2),
  followups: z.array(text).min(1),
  relatedIds: z.array(text),
  sources: z
    .array(
      z.object({
        title: text,
        url: sourceUrl,
        section: text,
        version: text,
        consultedOn: z.iso.date().nullable(),
      }),
    )
    .min(1),
  editorial: z
    .object({
      status: z.enum(["review-pending", "reviewed"]),
      reviewer: text.nullable(),
      reviewedOn: z.iso.date().nullable(),
    })
    .superRefine((value, context) => {
      if (value.status === "reviewed" && (!value.reviewer || !value.reviewedOn))
        context.addIssue({
          code: "custom",
          message: "Reviewed content needs real reviewer metadata",
        });
      if (
        value.status === "review-pending" &&
        (value.reviewer || value.reviewedOn)
      )
        context.addIssue({
          code: "custom",
          message: "Pending content cannot claim reviewer approval",
        });
    }),
});

export type CoreSubject = z.infer<typeof subjectSchema>;
export type CoreSubjectId = CoreSubject["id"];
export type CoreStudyItem = z.infer<typeof studyItemSchema>;
export type CoreItemSummary = Pick<
  CoreStudyItem,
  | "id"
  | "subject"
  | "topicId"
  | "subtopicId"
  | "slug"
  | "order"
  | "title"
  | "objective"
  | "level"
  | "kind"
>;

/** Validate authoring data, including drafts. Visibility and editorial approval are separate. */
export function validateCurriculum(
  subjectInput: unknown,
  itemInput: unknown,
): string[] {
  const subjects = z.array(subjectSchema).safeParse(subjectInput);
  const items = z.array(studyItemSchema).safeParse(itemInput);
  if (!subjects.success || !items.success)
    return [
      ...(!subjects.success
        ? subjects.error.issues.map(
            (issue) => `subjects.${issue.path.join(".")}: ${issue.message}`,
          )
        : []),
      ...(!items.success
        ? items.error.issues.map(
            (issue) => `items.${issue.path.join(".")}: ${issue.message}`,
          )
        : []),
    ];
  const errors: string[] = [];
  const unique = (values: readonly (string | number)[], label: string) => {
    if (new Set(values).size !== values.length)
      errors.push(`Duplicate ${label}`);
  };
  unique(
    subjects.data.map((subject) => subject.id),
    "subject ID",
  );
  unique(
    subjects.data.map((subject) => subject.order),
    "subject order",
  );
  if (
    SUBJECT_IDS.some(
      (id) => !subjects.data.some((subject) => subject.id === id),
    )
  )
    errors.push("All five subjects must be defined");
  unique(
    items.data.map((item) => item.id),
    "item ID",
  );
  const byId = new Map(items.data.map((item) => [item.id, item]));
  for (const subject of subjects.data) {
    unique(
      subject.topics.map((topic) => topic.id),
      `${subject.id} topic ID`,
    );
    unique(
      subject.topics.map((topic) => topic.order),
      `${subject.id} topic order`,
    );
    for (const topic of subject.topics) {
      unique(
        topic.subtopics.map((subtopic) => subtopic.id),
        `${subject.id}/${topic.id} subtopic ID`,
      );
      unique(
        topic.subtopics.map((subtopic) => subtopic.order),
        `${subject.id}/${topic.id} subtopic order`,
      );
    }
    const owned = items.data.filter((item) => item.subject === subject.id);
    unique(
      owned.map((item) => item.slug),
      `${subject.id} slug`,
    );
    unique(
      owned.map((item) => item.order),
      `${subject.id} item order`,
    );
  }
  for (const item of items.data) {
    if (!item.id.startsWith(`core:${item.subject}:`))
      errors.push(`${item.id}: mismatched subject prefix`);
    const subject = subjects.data.find(
      (subject) => subject.id === item.subject,
    );
    const topic = subject?.topics.find((topic) => topic.id === item.topicId);
    if (!topic?.subtopics.some((subtopic) => subtopic.id === item.subtopicId))
      errors.push(`${item.id}: unknown topic/subtopic`);
    unique(item.relatedIds, `${item.id} related reference`);
    unique(item.prerequisiteIds, `${item.id} prerequisite reference`);
    for (const id of [...item.relatedIds, ...item.prerequisiteIds]) {
      const target = byId.get(id);
      if (!target || id === item.id)
        errors.push(`${item.id}: invalid reference ${id}`);
      else if (item.status === "published" && target.status !== "published")
        errors.push(`${item.id}: published item references draft ${id}`);
    }
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const visit = (id: string): boolean => {
      if (visiting.has(id)) return true;
      if (visited.has(id)) return false;
      visiting.add(id);
      if (byId.get(id)?.prerequisiteIds.some(visit)) return true;
      visiting.delete(id);
      visited.add(id);
      return false;
    };
    if (visit(item.id)) errors.push(`${item.id}: prerequisite cycle`);
  }
  return errors;
}
