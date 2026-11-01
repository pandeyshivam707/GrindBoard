import Link from "next/link";
import type { CoreStudyItem, CoreSubject } from "@/features/core-cs/model";
import { publishedItems, studyItemHref } from "@/features/core-cs/catalog";
import { relatedPublishedItems, subjectHref } from "@/features/core-cs/filters";
import { MarkdownView } from "@/components/notes/markdown-view";
import { SystemDiagram } from "./system-diagram";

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
            <section id={`${prefix}answer`} className="core-answer">
              <h2>Interview answer</h2>
              <p>{item.shortAnswer}</p>
            </section>
            <section id={`${prefix}understand`}>
              <h2>Understand the idea</h2>
              <details className="core-prerequisites">
                <summary>Before you start</summary>
                <ul>
                  {item.prerequisites.map((entry) => (
                    <li key={entry}>{entry}</li>
                  ))}
                </ul>
              </details>
              <MarkdownView
                markdown={item.explanationMarkdown}
                anchorPrefix={`${prefix}explanation-`}
              />
            </section>
            <section id={`${prefix}examples`}>
              <h2>Worked examples</h2>
              {item.workedExamples.map((example, index) => (
                <div className="core-worked-example" key={example.title}>
                  <h3>{example.title}</h3>
                  {example.diagram && <SystemDiagram id={example.diagram} />}
                  <MarkdownView
                    markdown={example.markdown}
                    anchorPrefix={`${prefix}example-${index}-`}
                  />
                </div>
              ))}
            </section>
            <section id={`${prefix}misconceptions`}>
              <h2>Common misconceptions</h2>
              <dl className="core-misconceptions">
                {item.misconceptions.map((entry) => (
                  <div key={entry.claim}>
                    <dt>{entry.claim}</dt>
                    <dd>{entry.correction}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section id={`${prefix}recall`}>
              <h2>Recall checklist</h2>
              <p>
                Explain these points in your own words. This is a reading guide,
                not a recorded assessment.
              </p>
              <ul className="core-recall-list">
                {item.recallChecklist.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
            </section>
            <section id={`${prefix}followups`}>
              <h2>Follow-up questions</h2>
              <ol>
                {item.followups.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ol>
            </section>
            <section id={`${prefix}sources`}>
              <h2>Sources &amp; editorial status</h2>
              <p>
                Original GrindBoard teaching material, version{" "}
                {item.contentVersion}.{" "}
                {item.editorial.status === "review-pending"
                  ? "Independent technical review is pending. Source consultation is not reviewer approval; check the stated assumptions before relying on an answer."
                  : `Reviewed by ${item.editorial.reviewer} on ${item.editorial.reviewedOn}.`}
              </p>
              <ul className="core-source-list">
                {item.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {source.title}
                    </a>
                    <span>
                      {source.version}: {source.section}
                    </span>
                    <small>
                      {source.consultedOn
                        ? `Relevant source excerpts consulted ${source.consultedOn}; not a complete standards audit.`
                        : "Reference provided; source-section review remains outstanding."}
                    </small>
                  </li>
                ))}
              </ul>
            </section>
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
              <Link className="core-text-link" href="/notes">
                Open Notes Library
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
