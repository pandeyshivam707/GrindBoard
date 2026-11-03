import { z } from "zod";
import { PROBLEMS } from "@/data/problems";
import { isDateKey } from "@/lib/calculations/dates";
import { isPracticeUrl } from "@/lib/utils/urls";
import {
  customProblemSchema,
  problemReferenceSchema,
  MAX_CUSTOM_PROBLEMS,
} from "@/features/problems/custom-model";
import type { AppData } from "@/types/workspace";
import {
  coreItemIdSchema,
  coreItemPreferenceSchema,
} from "@/features/core-cs/model";

const ids = new Set(PROBLEMS.map((problem) => problem.id));
const date = z.string().refine(isDateKey, "Invalid calendar date");
const problemId = problemReferenceSchema;
const category = z.enum([
  "DSA",
  "Core CS",
  "Aptitude",
  "Communication",
  "General study",
]);
const task = z
  .strictObject({
    id: z.string().min(1).max(150),
    title: z.string().trim().min(1).max(120),
    category,
    problemId: problemId.nullable(),
    url: z.string().max(2048).refine(isPracticeUrl),
    completedOn: date.nullable(),
  })
  .refine((item) => !item.problemId || item.category === "DSA");
const event = z
  .strictObject({
    id: z.string().min(1).max(250),
    kind: z.enum(["task", "solve", "revision"]),
    date,
    problemId: problemId.nullable(),
    label: z.string().min(1).max(150),
  })
  .refine((item) => item.kind === "task" || item.problemId !== null);
const revision = z
  .strictObject({
    problemId,
    lastReviewedOn: date.nullable(),
    nextReviewOn: date,
    step: z.number().int().min(0).max(4),
  })
  .refine(
    (item) => !item.lastReviewedOn || item.nextReviewOn > item.lastReviewedOn,
  );
const workspace = z
  .strictObject({
    mode: z.enum(["fresh", "demo"]),
    displayName: z.string().max(40),
    weeklyGoal: z.number().int().min(1).max(100),
    tasks: z.array(task).max(1000),
    events: z.array(event).max(100_000),
    revisions: z.array(revision).max(PROBLEMS.length + MAX_CUSTOM_PROBLEMS),
    customProblems: z
      .array(customProblemSchema)
      .max(MAX_CUSTOM_PROBLEMS)
      .default([]),
    coreItemPreferences: z
      .record(coreItemIdSchema, coreItemPreferenceSchema)
      .default({}),
    // Additive v1 upgrade: preserve old events and schedules, default only new preferences.
    problemPreferences: z
      .record(
        problemId,
        z.strictObject({
          attempted: z.boolean(),
          bookmarked: z.boolean(),
          notes: z.string().max(10000),
        }),
      )
      .default({}),
  })
  .superRefine((value, context) => {
    const known = new Set([
      ...ids,
      ...value.customProblems.map((problem) => problem.id),
    ]);
    const references = [
      ...value.tasks.map((task) => task.problemId),
      ...value.events.map((event) => event.problemId),
      ...value.revisions.map((review) => review.problemId),
      ...Object.keys(value.problemPreferences),
    ];
    if (references.some((id) => id !== null && !known.has(id)))
      context.addIssue({
        code: "custom",
        message: "Unknown question in this workspace",
      });
    if (
      new Set(value.customProblems.map((problem) => problem.id)).size !==
      value.customProblems.length
    )
      context.addIssue({
        code: "custom",
        path: ["customProblems"],
        message: "Duplicate personal question ID",
      });
    for (const [field, keys] of [
      ["tasks", value.tasks.map((item) => item.id)],
      ["events", value.events.map((item) => item.id)],
      ["revisions", value.revisions.map((item) => item.problemId)],
    ] as const) {
      if (new Set(keys).size !== keys.length)
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Duplicate record",
        });
    }
    const solved = new Set(
      value.events
        .filter((item) => item.kind === "solve")
        .map((item) => item.problemId),
    );
    if (value.revisions.some((item) => !solved.has(item.problemId)))
      context.addIssue({
        code: "custom",
        path: ["revisions"],
        message: "Revision requires a solved problem",
      });
  });

export const appDataSchema: z.ZodType<AppData> = z
  .strictObject({
    version: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    activeWorkspace: z.enum(["fresh", "demo"]),
    sidebarCollapsed: z.boolean(),
    workspaces: z.strictObject({ fresh: workspace, demo: workspace }),
  })
  .refine(
    (data) =>
      data.workspaces.fresh.mode === "fresh" &&
      data.workspaces.demo.mode === "demo",
  )
  .transform((data) => ({ ...data, version: 3 as const }));

export function parseStoredData(raw: string): AppData | null {
  try {
    const result = appDataSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
// Shared validation contract for cloud mappings and integration-test projections.
export { workspace as workspaceSchema };
