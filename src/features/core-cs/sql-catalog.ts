import { SQL_EXERCISES } from "@/data/core-cs/sql-exercises";
import { SQL_PRACTICE_FIXTURE } from "@/data/core-cs/sql-fixture";
import { CORE_ITEMS } from "@/data/core-cs/items";
import { publishedItems } from "./catalog";
import {
  sqlExerciseSchema,
  sqlTableSchema,
  type SqlAttemptExercise,
  type SqlExercise,
} from "./sql-model";
import type { CoreStudyItem } from "./model";

export function validateSqlExercises(
  exercises: readonly SqlExercise[],
  items: readonly CoreStudyItem[],
): string[] {
  const errors: string[] = [];
  for (const field of ["id", "itemId", "slug"] as const)
    if (
      new Set(exercises.map((entry) => entry[field])).size !== exercises.length
    )
      errors.push(`Duplicate SQL exercise ${field}`);
  for (const exercise of exercises) {
    const result = sqlExerciseSchema.safeParse(exercise);
    if (!result.success) errors.push(`${exercise.id}: ${result.error.message}`);
    const item = items.find((entry) => entry.id === exercise.itemId);
    if (!item || item.subject !== "sql" || item.slug !== exercise.slug)
      errors.push(`${exercise.id}: invalid SQL lesson reference`);
    if (
      item &&
      !item.workedExamples.some((example) =>
        example.markdown.includes(exercise.referenceSql),
      )
    )
      errors.push(`${exercise.id}: reference SQL differs from its lesson`);
  }
  for (const table of SQL_PRACTICE_FIXTURE.tables) {
    const result = sqlTableSchema.safeParse(table);
    if (!result.success) errors.push(`${table.name}: ${result.error.message}`);
  }
  return errors;
}
const errors = validateSqlExercises(SQL_EXERCISES, CORE_ITEMS);
if (errors.length)
  throw new Error(`Invalid SQL practice material:\n${errors.join("\n")}`);

export function publishedSqlExercises(
  items: readonly CoreStudyItem[] = CORE_ITEMS,
) {
  return publishedItems("sql", items).flatMap((item) => {
    const exercise = SQL_EXERCISES.find((entry) => entry.itemId === item.id);
    return exercise ? [{ exercise, item }] : [];
  });
}
export function resolveSqlExercise(
  slug: string,
  items: readonly CoreStudyItem[] = CORE_ITEMS,
) {
  return publishedSqlExercises(items).find(
    (entry) => entry.exercise.slug === slug,
  );
}
export function sqlPracticeHref(slug?: string) {
  return `/core-cs/sql/practice${slug ? `/${slug}` : ""}`;
}
export function sqlAttemptExercise(
  exercise: SqlExercise,
  item: CoreStudyItem,
): SqlAttemptExercise {
  const {
    id,
    itemId,
    slug,
    datasetId,
    statement,
    columns,
    ordering,
    assumptions,
  } = exercise;
  return {
    id,
    itemId,
    slug,
    datasetId,
    statement,
    columns,
    ordering,
    assumptions,
    title: item.title,
    level: item.level,
  };
}
