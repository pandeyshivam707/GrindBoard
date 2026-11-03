import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { CORE_SUBJECTS } from "@/data/core-cs/subjects";
import { publishedItems, studyItemHref } from "@/features/core-cs/catalog";
import { recallHref } from "@/features/core-cs/recall-selection";

export function CoreOverview() {
  const firstItem = publishedItems("os")[0] ?? publishedItems()[0];
  const reviewPending = publishedItems().some(
    (item) => item.editorial.status === "review-pending",
  );
  return (
    <>
      <header className="core-page-head">
        <h1>Core CS</h1>
        <p>Understand the concepts. Practise explaining them.</p>
      </header>
      <div className="core-overview-layout">
        <section
          className="core-subject-index panel"
          aria-labelledby="core-subjects-title"
        >
          <div className="core-section-intro">
            <h2 id="core-subjects-title">Choose a foundation</h2>
            <p>Five subjects. Start with one question worth understanding.</p>
          </div>
          <ul>
            {CORE_SUBJECTS.map((subject) => {
              const items = publishedItems(subject.id);
              return (
                <li key={subject.id}>
                  <Link
                    className="core-subject-entry"
                    href={`/core-cs/${subject.id}`}
                  >
                    <span className="core-subject-abbr" aria-hidden="true">
                      {subject.id.toUpperCase()}
                    </span>
                    <div className="core-subject-copy">
                      <h3>{subject.title}</h3>
                      <p>{subject.description}</p>
                    </div>
                    <span className="core-subject-count">
                      {items.length}{" "}
                      {items.length === 1 ? "study item" : "study items"}
                    </span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <aside
          className="core-orientation"
          aria-labelledby="core-orientation-title"
        >
          <BookOpen size={23} aria-hidden="true" />
          <h2 id="core-orientation-title">Read for understanding.</h2>
          <p>
            Start with an interview answer, work through an example, then
            explain the idea in your own words.
          </p>
          <ol>
            <li>Separate the idea from the terminology.</li>
            <li>Trace an example and its assumptions.</li>
            <li>Use the recall checklist to find gaps.</li>
          </ol>
          <div className="core-recall-entry-actions">
            {firstItem && (
              <Link
                className="button button-dark"
                href={studyItemHref(firstItem)}
              >
                Start learning
              </Link>
            )}
            <Link className="core-text-link" href={recallHref()}>
              Practise recall
            </Link>
            <Link className="core-text-link" href="/core-cs/saved">Saved concepts</Link>
          </div>
          <p className="core-editorial-note">
            {reviewPending
              ? "Learning preview. Independent technical review is pending; references and caveats accompany every article."
              : "Source references and editorial review details accompany every article."}
          </p>
        </aside>
      </div>
      <p className="core-context-note">
        These are learning materials, not solved-problem statistics. Reading
        does not change your DSA progress or revision schedule.
      </p>
    </>
  );
}
