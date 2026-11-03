import type { CoreStudyItem } from "@/features/core-cs/model";
import { MarkdownView } from "@/components/notes/markdown-view";
import { SystemDiagram } from "./system-diagram";

/** Shared authored content; recall mounts this only after an explicit reveal. */
export function StudyContent({
  item,
  prefix,
}: {
  item: CoreStudyItem;
  prefix: string;
}) {
  return (
    <>
      <section id={`${prefix}answer`} className="core-answer">
        <h2 tabIndex={-1}>Interview answer</h2>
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
          Explain these points in your own words. This is a reading guide, not a
          recorded assessment.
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
          Original GrindBoard teaching material, version {item.contentVersion}.{" "}
          {item.editorial.status === "review-pending"
            ? "Independent technical review is pending. Source consultation is not reviewer approval; check the stated assumptions before relying on an answer."
            : `Reviewed by ${item.editorial.reviewer} on ${item.editorial.reviewedOn}.`}
        </p>
        <ul className="core-source-list">
          {item.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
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
    </>
  );
}
