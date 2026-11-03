import Link from "next/link";
import {
  publishedSqlExercises,
  sqlPracticeHref,
} from "@/features/core-cs/sql-catalog";

export const metadata = {
  title: "SQL practice",
  description:
    "Write and predict SQL, then compare with authored PostgreSQL reference solutions. No query execution.",
};
export default function SqlPracticeIndex() {
  const exercises = publishedSqlExercises();
  return (
    <>
      <Link className="core-back-link" href="/core-cs/sql">
        Back to SQL learning
      </Link>
      <header className="core-page-head">
        <h1>SQL practice</h1>
        <p>Think through the data before opening the answer.</p>
      </header>
      <p className="core-sql-boundary">
        PostgreSQL 17 reference exercises. Write a query or predict its result,
        then compare. Nothing is executed, graded or saved automatically.
      </p>
      <section
        className="core-subject-index core-sql-index panel"
        aria-labelledby="sql-practice-index-title"
      >
        <div className="core-section-intro">
          <h2 id="sql-practice-index-title">Choose an exercise</h2>
          <p>
            {exercises.length} published learning-preview exercises. Independent
            technical review pending.
          </p>
        </div>
        {exercises.length ? (
          <ul>
            {exercises.map(({ exercise, item }) => (
              <li key={exercise.id}>
                <Link
                  className="core-recall-subject"
                  href={sqlPracticeHref(exercise.slug)}
                >
                  <span>
                    <strong>{item.title}</strong>
                    <span>{exercise.statement}</span>
                  </span>
                  <span>{item.level}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="core-empty">
            <h3>No published SQL exercises yet</h3>
            <p>
              Explore the other Core CS subjects while the material is being
              prepared.
            </p>
            <Link href="/core-cs" className="core-text-link">
              Browse Core CS
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
