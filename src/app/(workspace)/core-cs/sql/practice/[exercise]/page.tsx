import { notFound } from "next/navigation";
import {
  publishedSqlExercises,
  resolveSqlExercise,
  sqlAttemptExercise,
  sqlPracticeHref,
} from "@/features/core-cs/sql-catalog";
import { SqlPractice } from "@/components/core-cs/sql-practice";

interface Props {
  params: Promise<{ exercise: string }>;
}
export function generateStaticParams() {
  return publishedSqlExercises().map(({ exercise }) => ({
    exercise: exercise.slug,
  }));
}
export async function generateMetadata({ params }: Props) {
  const selected = resolveSqlExercise((await params).exercise);
  return {
    title: selected
      ? `Practice: ${selected.item.title}`
      : "SQL exercise not found",
  };
}
export default async function SqlExercisePage({ params }: Props) {
  const selected = resolveSqlExercise((await params).exercise);
  if (!selected) notFound();
  const exercises = publishedSqlExercises();
  const index = exercises.findIndex(
    (entry) => entry.exercise.id === selected.exercise.id,
  );
  return (
    <SqlPractice
      exercise={sqlAttemptExercise(selected.exercise, selected.item)}
      adjacent={{
        previous:
          index > 0
            ? sqlPracticeHref(exercises[index - 1].exercise.slug)
            : null,
        next:
          index + 1 < exercises.length
            ? sqlPracticeHref(exercises[index + 1].exercise.slug)
            : null,
      }}
    />
  );
}
