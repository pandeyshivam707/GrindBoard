import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import type { CoreSubject } from "@/features/core-cs/model";
import { LEVELS, QUESTION_TYPES } from "@/features/core-cs/model";
import {
  itemSummary,
  publishedItems,
  publishedTopics,
  studyItemHref,
} from "@/features/core-cs/catalog";
import {
  filterStudyItems,
  subjectHref,
  type CoreFilters,
} from "@/features/core-cs/filters";
import { SubjectNavigation } from "./subject-navigation";
import { CorePreferenceControls } from "./preference-controls";
import { recallHref } from "@/features/core-cs/recall-selection";
import {
  publishedSqlExercises,
  sqlPracticeHref,
} from "@/features/core-cs/sql-catalog";

export function SubjectBrowser({
  subject,
  filters,
}: {
  subject: CoreSubject;
  filters: CoreFilters;
}) {
  const all = publishedItems(subject.id).map(itemSummary);
  const results = filterStudyItems(all, subject, filters);
  const topics = publishedTopics(subject.id);
  return (
    <>
      <Link className="core-back-link" href="/core-cs">
        All Core CS subjects
      </Link>
      <header className="core-page-head">
        <h1>{subject.title}</h1>
        <p>{subject.description}</p>
        <div className="core-recall-entry-actions">
          {subject.id === "sql" && publishedSqlExercises().length > 0 && (
            <Link href={sqlPracticeHref()} className="core-text-link">
              Practice SQL
            </Link>
          )}
          {!!all.length && (
            <Link
              className="core-text-link"
              href={recallHref(subject.id, filters.topic)}
            >
              Practise recall
            </Link>
          )}
        </div>
      </header>
      <SubjectNavigation active={subject.id} />
      <div className="core-browser-layout">
        <nav className="core-topic-rail" aria-label="Subject topics">
          <h2>Topics</h2>
          <Link
            href={subjectHref(subject.id, { ...filters, topic: "" })}
            aria-current={!filters.topic ? "true" : undefined}
          >
            All topics <span>{all.length}</span>
          </Link>
          {topics.map((topic) => (
            <Link
              key={topic.id}
              href={subjectHref(subject.id, { ...filters, topic: topic.id })}
              aria-current={filters.topic === topic.id ? "true" : undefined}
            >
              {topic.title}
              <span>
                {all.filter((item) => item.topicId === topic.id).length}
              </span>
            </Link>
          ))}
        </nav>
        <section
          className="core-browser-main panel"
          aria-labelledby="core-items-title"
        >
          <div className="core-section-intro">
            <h2 id="core-items-title">Study items</h2>
            <p>Understand the reasoning, not just the definition.</p>
          </div>
          <form
            key={JSON.stringify(filters)}
            className="core-filters"
            action={subjectHref(subject.id)}
            method="get"
            aria-label="Filter study items"
          >
            <label className="core-search">
              <span>Search this subject</span>
              <span className="core-search-field">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  name="q"
                  defaultValue={filters.q}
                  placeholder="Title, topic or learning objective"
                  maxLength={200}
                />
              </span>
            </label>
            <details
              className="core-filter-options"
              open={!!(filters.topic || filters.level || filters.kind)}
            >
              <summary>Topics and filters</summary>
              <div className="core-filter-fields">
                <label>
                  <span>Topic</span>
                  <select name="topic" defaultValue={filters.topic}>
                    <option value="">All topics</option>
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Learning level</span>
                  <select name="level" defaultValue={filters.level}>
                    <option value="">All levels</option>
                    {LEVELS.map((level) => (
                      <option key={level}>{level}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Question type</span>
                  <select name="kind" defaultValue={filters.kind}>
                    <option value="">All types</option>
                    {QUESTION_TYPES.map((kind) => (
                      <option key={kind}>{kind}</option>
                    ))}
                  </select>
                </label>
              </div>
            </details>
            <div className="core-filter-actions">
              <button className="button button-dark" type="submit">
                Apply filters
              </button>
              <Link className="core-text-link" href={subjectHref(subject.id)}>
                Clear filters
              </Link>
            </div>
          </form>
          <p className="core-results-count" role="status">
            {results.length} of {all.length} published{" "}
            {all.length === 1 ? "study item" : "study items"}
            {filters.q ? ` matching “${filters.q}”` : ""}
          </p>
          {!results.length ? (
            <div className="core-empty">
              <h3>
                {all.length
                  ? "No matching study items"
                  : "No published study items yet"}
              </h3>
              <p>
                {all.length
                  ? "Try another search or clear the filters to see this subject's learning material."
                  : "This subject's material is still being prepared. Explore another subject for now."}
              </p>
              <Link
                className="core-text-link"
                href={all.length ? subjectHref(subject.id) : "/core-cs"}
              >
                {all.length ? "Show all study items" : "Explore subjects"}
              </Link>
            </div>
          ) : (
            topics.map((topic) => {
              const matched = results.filter(
                (item) => item.topicId === topic.id,
              );
              return matched.length ? (
                <section
                  className="core-topic-group"
                  key={topic.id}
                  aria-labelledby={`topic-${topic.id}`}
                >
                  <div className="core-topic-heading">
                    <h3 id={`topic-${topic.id}`}>{topic.title}</h3>
                    <p>{topic.description}</p>
                  </div>
                  {topic.subtopics.map((subtopic) => {
                    const items = matched.filter(
                      (item) => item.subtopicId === subtopic.id,
                    );
                    return items.length ? (
                      <div key={subtopic.id} className="core-subtopic">
                        <h4>{subtopic.title}</h4>
                        <ul>
                          {items.map((item) => (
                            <li key={item.id}>
                              <Link
                                className="core-study-row"
                                href={studyItemHref(item)}
                              >
                                <span>
                                  <strong>{item.title}</strong>
                                  <span className="core-row-objective">
                                    {item.objective}
                                  </span>
                                  <span className="core-item-meta">
                                    <span>{item.level}</span>
                                    <span>{item.kind}</span>
                                  </span>
                                </span>
                                <span className="core-study-action">
                                  Study{" "}
                                  <ArrowUpRight size={16} aria-hidden="true" />
                                </span>
                              </Link>
                              <CorePreferenceControls itemId={item.id} title={item.title} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null;
                  })}
                </section>
              ) : null;
            })
          )}
        </section>
      </div>
    </>
  );
}
