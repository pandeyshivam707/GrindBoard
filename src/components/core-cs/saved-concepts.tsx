"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useWorkspace } from "@/hooks/use-workspace";
import { CORE_SUBJECTS } from "@/data/core-cs/subjects";
import type { CoreItemSummary } from "@/features/core-cs/model";
import { savedConcepts, type SavedFilters } from "@/features/core-cs/saved";
import { recallHref } from "@/features/core-cs/recall-selection";
import { CorePreferenceControls } from "./preference-controls";

export function SavedConcepts({
  items,
  filters,
}: {
  items: CoreItemSummary[];
  filters: SavedFilters;
}) {
  const { workspace, persistence, refresh, scopeVersion } = useWorkspace();
  return (
    <SavedScope
      key={`${scopeVersion}:${workspace?.mode ?? "loading"}`}
      {...{ items, filters, workspace, persistence, refresh }}
    />
  );
}
function SavedScope({
  items,
  filters,
  workspace,
  persistence,
  refresh,
}: {
  items: CoreItemSummary[];
  filters: SavedFilters;
} & Pick<
  ReturnType<typeof useWorkspace>,
  "workspace" | "persistence" | "refresh"
>) {
  const result = workspace
    ? savedConcepts(workspace.coreItemPreferences, items, filters)
    : null;
  const [notice, setNotice] = useState("");
  const count = useRef<HTMLParagraphElement>(null);
  const loading =
    !workspace && (!persistence || persistence.status === "loading");
  function confirmed() {
    setNotice("Preference updated.");
    // A removed row can disappear. Return keyboard focus to the result summary.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) count.current?.focus();
    });
  }
  return (
    <>
      <Link href="/core-cs" className="core-back-link">
        All Core CS subjects
      </Link>
      <header className="core-page-head">
        <h1>Saved concepts</h1>
        <p>Keep useful ideas close. Come back to what needs practice.</p>
      </header>
      <p className="core-context-note">
        {workspace?.mode === "demo"
          ? "Demo workspace. Preferences stay in this browser only."
          : "Personal preferences belong only to your account."}{" "}
        Saving a concept is not completed study or a recall assessment.
      </p>
      <section
        className="core-saved-panel panel"
        aria-labelledby="saved-list-title"
      >
        <div className="core-section-intro">
          <h2 id="saved-list-title">Your concept list</h2>
          <p>Bookmarks and Needs practice are independent. Both can apply.</p>
        </div>
        {!result ? (
          loading ? (
            <div
              className="core-saved-loading"
              role="status"
              aria-label="Loading saved concepts"
            >
              <p>Loading your preferences…</p>
              <div />
              <div />
              <div />
            </div>
          ) : (
            <div className="core-empty" role="alert">
              <h3>Preferences are unavailable</h3>
              <p>
                {persistence?.message ??
                  "Your account workspace could not be loaded. No empty personal list was substituted."}
              </p>
              <button
                type="button"
                className="button button-dark"
                onClick={() => void refresh()}
              >
                Refresh preferences
              </button>
              <Link className="core-text-link" href="/core-cs">
                Browse learning material
              </Link>
            </div>
          )
        ) : (
          <>
            {workspace?.mode === "fresh" &&
              !["ready", "saved"].includes(persistence?.status ?? "") && (
                <div className="core-preference-recovery" role="status">
                  <p>
                    {persistence?.status === "saving"
                      ? "Saving preference…"
                      : persistence?.message}
                  </p>
                  {persistence?.status !== "saving" && (
                    <button
                      className="core-text-link"
                      type="button"
                      onClick={() => void refresh()}
                    >
                      Refresh preferences
                    </button>
                  )}
                </div>
              )}
            <form
              key={JSON.stringify(filters)}
              className="core-saved-filters core-filters"
              action="/core-cs/saved"
              method="get"
              aria-label="Filter saved concepts"
            >
              <label className="core-search">
                <span>Search saved concepts</span>
                <input
                  type="search"
                  name="q"
                  defaultValue={filters.q}
                  maxLength={200}
                  placeholder="Title or topic"
                />
              </label>
              <label>
                <span>Subject</span>
                <select name="subject" defaultValue={filters.subject}>
                  <option value="">All subjects</option>
                  {CORE_SUBJECTS.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.shortTitle}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Show</span>
                <select name="status" defaultValue={filters.status}>
                  <option value="all">All flagged ({result.counts.all})</option>
                  <option value="bookmarked">
                    Bookmarked ({result.counts.bookmarked})
                  </option>
                  <option value="practice">
                    Needs practice ({result.counts.practice})
                  </option>
                </select>
              </label>
              <div className="core-filter-actions">
                <button type="submit" className="button button-dark">
                  Apply filters
                </button>
                <Link href="/core-cs/saved" className="core-text-link">
                  Clear filters
                </Link>
              </div>
            </form>
            <p
              ref={count}
              tabIndex={-1}
              className="core-results-count"
              role="status"
            >
              {result.entries.length} of {result.counts.all} flagged concepts
              {filters.q ? ` matching “${filters.q}”` : ""}
            </p>
            <p className="sr-only" role="status">
              {notice}
            </p>
            {!result.entries.length ? (
              <div className="core-empty">
                <h3>
                  {result.counts.all
                    ? "No matching concepts"
                    : "A place for ideas to revisit"}
                </h3>
                <p>
                  {result.counts.all
                    ? "Try another subject or clear your filters."
                    : "Use Save concept or Needs practice on a study article to add it here."}
                </p>
                <Link
                  className="core-text-link"
                  href={result.counts.all ? "/core-cs/saved" : "/core-cs"}
                >
                  {result.counts.all
                    ? "Show all flagged concepts"
                    : "Explore Core CS"}
                </Link>
              </div>
            ) : (
              <ul className="core-saved-list">
                {result.entries.map(({ id, item, subject, topic }) => (
                  <li key={id}>
                    <div className="core-saved-description">
                      <h3>
                        {item ? (
                          <Link href={`/core-cs/${item.subject}/${item.slug}`}>
                            {item.title}
                          </Link>
                        ) : (
                          "Concept currently unavailable"
                        )}
                      </h3>
                      <p>
                        {subject?.title}
                        {topic ? ` / ${topic.title}` : ""}
                      </p>
                      {!item && (
                        <>
                          <code>{id}</code>
                          <p>
                            Your flags are retained. You can remove them; study
                            and recall are unavailable until this article
                            returns.
                          </p>
                        </>
                      )}
                      {item && (
                        <nav
                          className="core-saved-links"
                          aria-label={`Study ${item.title}`}
                        >
                          <Link
                            className="core-text-link"
                            href={`/core-cs/${item.subject}/${item.slug}`}
                          >
                            Study
                          </Link>
                          <Link
                            className="core-text-link"
                            href={recallHref(item.subject, undefined, item.id)}
                          >
                            Practise recall
                          </Link>
                        </nav>
                      )}
                    </div>
                    <CorePreferenceControls
                      itemId={id}
                      title={item?.title ?? id}
                      unavailable={!item}
                      onConfirmed={confirmed}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  );
}
