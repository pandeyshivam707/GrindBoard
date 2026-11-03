import { z } from "zod";

const text = z.string().trim().min(1);
export const sqlCellSchema = z.union([
  z.string(),
  z.number().finite(),
  z.null(),
]);
export type SqlCell = z.infer<typeof sqlCellSchema>;
export const sqlTableSchema = z
  .object({
    name: text,
    columns: z.array(z.object({ name: text, definition: text })).min(1),
    rows: z.array(z.array(sqlCellSchema)),
  })
  .superRefine((table, context) => {
    if (
      new Set(table.columns.map((column) => column.name)).size !==
      table.columns.length
    )
      context.addIssue({
        code: "custom",
        message: "Duplicate SQL table columns",
      });
    if (table.rows.some((row) => row.length !== table.columns.length))
      context.addIssue({
        code: "custom",
        message: "SQL fixture row/column mismatch",
      });
  });
export const sqlExerciseSchema = z
  .object({
    id: z.string().regex(/^sql-practice:[a-z0-9]+(?:-[a-z0-9]+)*$/),
    itemId: z.string().regex(/^core:sql:[a-z0-9]+(?:-[a-z0-9]+)*$/),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    datasetId: z.literal("departments-employees-v1"),
    statement: text,
    columns: z.array(text).min(1),
    ordering: text,
    assumptions: z.array(text).min(1),
    referenceSql: text,
    expectedRows: z.array(z.array(sqlCellSchema)),
    steps: z.array(text).min(2),
    edgeCases: z.array(text).min(2),
  })
  .superRefine((exercise, context) => {
    if (new Set(exercise.columns).size !== exercise.columns.length)
      context.addIssue({
        code: "custom",
        message: "Duplicate reference columns",
      });
    if (
      exercise.expectedRows.some(
        (row) => row.length !== exercise.columns.length,
      )
    )
      context.addIssue({
        code: "custom",
        message: "Reference row/column mismatch",
      });
  });
export type SqlTable = z.infer<typeof sqlTableSchema>;
export type SqlExercise = z.infer<typeof sqlExerciseSchema>;
export type SqlAttemptExercise = Pick<
  SqlExercise,
  | "id"
  | "itemId"
  | "slug"
  | "datasetId"
  | "statement"
  | "columns"
  | "ordering"
  | "assumptions"
> & { title: string; level: "Foundation" | "Applied" };

export const MAX_SQL_DRAFT = 10000;
export const MAX_SQL_PREDICTION = 5000;
export interface SqlAttempt {
  query: string;
  prediction: string;
  comparing: boolean;
}
export type SqlAttemptAction =
  | { type: "query" | "prediction"; value: string }
  | { type: "compare" | "edit" | "reset" };
export const emptySqlAttempt = (): SqlAttempt => ({
  query: "",
  prediction: "",
  comparing: false,
});
export function canCompareSql(attempt: SqlAttempt) {
  return !!(attempt.query.trim() || attempt.prediction.trim());
}
export function sqlAttemptReducer(
  attempt: SqlAttempt,
  action: SqlAttemptAction,
): SqlAttempt {
  switch (action.type) {
    case "query":
      return { ...attempt, query: action.value.slice(0, MAX_SQL_DRAFT) };
    case "prediction":
      return {
        ...attempt,
        prediction: action.value.slice(0, MAX_SQL_PREDICTION),
      };
    case "compare":
      return canCompareSql(attempt) ? { ...attempt, comparing: true } : attempt;
    case "edit":
      return { ...attempt, comparing: false };
    case "reset":
      return emptySqlAttempt();
  }
}
