import Link from "next/link";
import type { CoreStudyItem, CoreSubject } from "@/features/core-cs/model";
import { publishedItems, studyItemHref } from "@/features/core-cs/catalog";
import { relatedPublishedItems, subjectHref } from "@/features/core-cs/filters";
import { StudyContent } from "./study-content";
import { LessonActions } from "./lesson-actions";
import { CorePreferenceControls } from "./preference-controls";
import { canonicalCoreLessonUrl } from "@/features/core-cs/canonical-url";
import {
  publishedSqlExercises,
  sqlPracticeHref,
} from "@/features/core-cs/sql-catalog";

const SECTIONS = [
  ["answer", "Interview answer"],
  ["understand", "Understand the idea"],
  ["examples", "Worked examples"],
  ["misconceptions", "Common misconceptions"],
  ["recall", "Recall checklist"],
  ["followups", "Follow-up questions"],
  ["sources", "Sources & editorial status"],
] as const;

export function StudyReader({
  item,
  subject,
}: {
  item: CoreStudyItem;
  subject: CoreSubject;
}) {
  const topic = subject.topics.find((topic) => topic.id === item.topicId);
  const subtopic = topic?.subtopics.find(
    (subtopic) => subtopic.id === item.subtopicId,
  );
  const related = relatedPublishedItems(item, publishedItems());
  const prefix = `core-${item.subject}-${item.slug}-`;
  return (
    <>
      <Link className="core-back-link" href={`/core-cs/${subject.id}`}>
        Back to {subject.shortTitle}
      </Link>
      <div className="core-reader-layout">
        <aside className="core-reader-outline">
          <nav aria-label="On this page">
            <h2>On this page</h2>
            {SECTIONS.map(([id, label]) => (
              <a key={id} href={`#${prefix}${id}`}>
                {label}
              </a>
            ))}
          </nav>
          <Link className="core-text-link" href="/notes">
            Notes Library
          </Link>
        </aside>
        <article
          className="core-article panel"
          aria-labelledby="core-article-title"
        >
          <header className="core-article-head">
            <nav className="core-topic-context" aria-label="Study context">
              <Link href={subjectHref(subject.id, { topic: item.topicId })}>
                {topic?.title}
              </Link>
              <span aria-hidden="true">/</span>
              <span>{subtopic?.title}</span>
            </nav>
            <h1 id="core-article-title">{item.title}</h1>
            <div className="core-item-meta">
              <span>{item.level}</span>
              <span>{item.kind}</span>
              <span>{subject.shortTitle}</span>
            </div>
            <p className="core-article-prompt">{item.prompt}</p>
            <p className="core-editorial-note">
              {item.editorial.status === "review-pending"
                ? "Learning preview. Independent technical review pending."
                : "Editorial review details and source references are provided below."}
            </p>
            <LessonActions
              item={{
                id: item.id,
                subject: item.subject,
                slug: item.slug,
                title: item.title,
              }}
              canonicalUrl={canonicalCoreLessonUrl(
                process.env.NEXT_PUBLIC_APP_URL,
                item.subject,
                item.slug,
              )}
              practiceHref={
                publishedSqlExercises().some(
                  (entry) => entry.item.id === item.id,
                )
                  ? sqlPracticeHref(item.slug)
                  : null
              }
            />
            <CorePreferenceControls itemId={item.id} title={item.title} />
          </header>
          <details className="core-mobile-outline">
            <summary>On this page</summary>
            <nav aria-label="Article sections">
              {SECTIONS.map(([id, label]) => (
                <a key={id} href={`#${prefix}${id}`}>
                  {label}
                </a>
              ))}
            </nav>
          </details>
          <div className="core-article-content">
            <StudyContent item={item} prefix={prefix} />
            {!!related.length && (
              <section
                className="core-related"
                aria-labelledby={`${prefix}related`}
              >
                <h2 id={`${prefix}related`}>Connect the ideas</h2>
                {related.map((entry) => (
                  <Link key={entry.id} href={studyItemHref(entry)}>
                    {entry.title}
                    <span>{entry.objective}</span>
                  </Link>
                ))}
              </section>
            )}
            <footer className="core-article-footer">
              <Link className="core-text-link" href={`/core-cs/${subject.id}`}>
                Browse {subject.shortTitle}
              </Link>
              <a className="core-text-link" href="#core-article-title">
                Back to top
              </a>
            </footer>
          </div>
        </article>
      </div>
    </>
  );
}
