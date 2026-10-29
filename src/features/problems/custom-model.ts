import { z } from "zod";
import { PROBLEM_BY_ID } from "@/data/problems";
import { isPracticeUrl } from "@/lib/utils/urls";
import { newUuid } from "@/lib/utils/ids";
import type { CustomProblem } from "@/types/workspace";

export const MAX_CUSTOM_PROBLEMS = 1000;
export const customIdSchema = z
  .string()
  .refine(
    (id) => id.startsWith("custom:") && z.uuid().safeParse(id.slice(7)).success,
    "Invalid personal question ID",
  );
export const problemReferenceSchema = z
  .string()
  .refine(
    (id) => !!PROBLEM_BY_ID[id] || customIdSchema.safeParse(id).success,
    "Unknown problem reference",
  );
export const customFieldsSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a problem title.").max(120),
  topic: z.string().trim().min(1, "Choose or enter a topic.").max(60),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  description: z.string().max(1200),
  url: z
    .string()
    .trim()
    .max(2048)
    .refine(
      (value) =>
        isPracticeUrl(value) &&
        (!value || (!new URL(value).username && !new URL(value).password)),
      "Use a complete http:// or https:// URL without embedded credentials, or leave it blank.",
    ),
});
export const customProblemSchema: z.ZodType<CustomProblem> = customFieldsSchema
  .extend({
    id: customIdSchema,
    origin: z.literal("custom"),
    sourceTopicUrl: z.literal(""),
    archived: z.boolean(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .refine(
    (problem) => Date.parse(problem.updatedAt) >= Date.parse(problem.createdAt),
  );
export function createCustomProblem(
  fields: z.infer<typeof customFieldsSchema>,
  now = new Date().toISOString(),
): CustomProblem {
  return {
    ...customFieldsSchema.parse(fields),
    id: `custom:${newUuid()}`,
    origin: "custom",
    archived: false,
    sourceTopicUrl: "",
    createdAt: now,
    updatedAt: now,
  };
}
