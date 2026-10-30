"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  RefreshCcw,
  Search,
} from "lucide-react";
import { PersistenceStatus } from "@/components/layout/persistence-status";
import { RevisionSession } from "./revision-session";
import { RevisionUpcoming } from "./revision-upcoming";
import { RevisionHistory } from "./revision-history";
import { indexStudyNotes } from "@/features/notes/selectors";
import {
  EMPTY_REVIEW_FILTERS,
  filterReviewQueue,
  revisionOverview,
  type ReviewFilters,
} from "@/features/revision/selectors";
import { useLocalClock } from "@/hooks/use-local-clock";
import { useNotes } from "@/hooks/use-notes";
import { useWorkspace } from "@/hooks/use-workspace";
import { relativeDueDate } from "@/lib/calculations/dates";
import { REVIEW_INTERVALS } from "@/lib/calculations/revision";
import type { Workspace } from "@/types/workspace";
import "@/styles/revision.css";

export function RevisionPage() {
  const { workspace, scopeVersion, persistence } = useWorkspace();
  const { today } = useLocalClock();
  if (
    !workspace ||
    !today ||
    (workspace.mode === "fresh" &&
      persistence?.status === "loading" &&
      !persistence.version)
  )
    return (
      <div className="revision-loading">
        <h1>Revision</h1>
        <p
          role={
            persistence && persistence.status !== "loading" ? "alert" : "status"
          }
        >
          {persistence && persistence.status !== "loading"
            ? "Your revision schedule could not be loaded. Recover your workspace below; no empty progress is assumed."
            : "Loading your confirmed revision schedule…"}
        </p>
        <PersistenceStatus loading />
      </div>
    );
  return (
    <RevisionContent
      key={`${scopeVersion}:${workspace.mode}`}
      workspace={workspace}
      today={today}
    />
  );
}

function RevisionContent({
  workspace,
  today,
}: {
  workspace: Workspace;
  today: string;
}) {
  const { persistence } = useWorkspace();
  const { snapshot: notes } = useNotes(workspace.mode);
  const noteIndex = useMemo(
    () => indexStudyNotes(notes?.notes ?? []),
    [notes?.notes],
  );
  const overview = useMemo(
    () => revisionOverview(workspace, today),
    [workspace, today],
  );
  const [filters, setFilters] = useState<ReviewFilters>(EMPTY_REVIEW_FILTERS);
  const [page, setPage] = useState(0);
  const [sessionIds, setSessionIds] = useState<string[] | null>(null);
  const filtered = filterReviewQueue(overview.queue, filters, today);
  const lastPage = Math.max(0, Math.ceil(filtered.length / 10) - 1);
  const currentPage = Math.min(page, lastPage);
  const topics = [
    ...new Set(overview.queue.map(({ problem }) => problem.topic)),
  ].sort();
  const difficulties = ["Easy", "Medium", "Hard"].filter((level) =>
    overview.queue.some(({ problem }) => problem.difficulty === level),
  );
  const busy =
    workspace.mode === "fresh" &&
    !["ready", "saved"].includes(persistence?.status ?? "");
  const update = (value: Partial<ReviewFilters>) => {
    setFilters((old) => ({ ...old, ...value }));
    setPage(0);
  };
  const cards = [
    {
      label: "Due today",
      value: overview.dueToday,
      detail: "Scheduled for today, not yet reviewed",
      icon: <Clock3 size={18} />,
      style: "mint",
    },
    {
      label: "Overdue",
      value: overview.overdue,
      detail: "Earlier due dates, still ready to review",
      icon: <RefreshCcw size={18} />,
      style: "orange",
    },
    {
      label: "Completed today",
      value: overview.completedToday,
      detail: "Confirmed reviews on this local date",
      icon: <Check size={18} />,
      style: "mint",
    },
    {
      label: "Upcoming",
      value: overview.upcoming.length,
      detail: "Tomorrow through the next seven days",
      icon: <BookOpen size={18} />,
      style: "blue",
    },
  ];
  return (
    <div className="revision-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" /> Recall. Practise. Remember.
            {workspace.mode === "demo" && (
              <span className="demo-indicator">Demo workspace</span>
            )}
          </div>
          <h1>Revision</h1>
          <p>Remember what you’ve learned, one review at a time.</p>
        </div>
        <button
          className="button button-dark"
          disabled={!overview.queue.length || busy}
          onClick={() =>
            setSessionIds(overview.queue.map(({ problem }) => problem.id))
          }
        >
          Start reviewing <ArrowRight size={17} />
        </button>
      </div>
      {workspace.mode === "demo" && (
        <p className="revision-demo-note">
          Demo workspace · Sample reviews stay in this browser, separate from
          your personal account.
        </p>
      )}
      <div
        className="stat-grid revision-stat-grid"
        aria-label="Revision summary"
      >
        {cards.map((card) => (
          <div className="stat-card" key={card.label}>
            <div className="stat-top">
              {card.label}
              <span className={`stat-symbol ${card.style}`}>{card.icon}</span>
            </div>
            <div
              className="stat-number"
              data-testid={`revision-${card.label.toLowerCase().replaceAll(" ", "-")}`}
            >
              {card.value}
            </div>
            <div className="stat-foot">{card.detail}</div>
          </div>
        ))}
      </div>
      <div className="revision-layout">
        <div className="revision-main">
          <section
            className="panel revision-queue"
            aria-labelledby="revision-queue-heading"
          >
            <div className="panel-head">
              <div>
                <h2 id="revision-queue-heading">
                  Your review queue{" "}
                  <span className="subtle-chip">{overview.queue.length}</span>
                </h2>
                <p>
                  Overdue first, then today. One deliberate review at a time.
                </p>
              </div>
              <RefreshCcw size={19} aria-hidden="true" />
            </div>
            {overview.queue.length > 0 ? (
              <>
                <div className="revision-filters">
                  <label className="revision-search">
                    <Search size={17} aria-hidden="true" />
                    <span className="sr-only">Search review titles</span>
                    <input
                      type="search"
                      placeholder="Search problem titles…"
                      value={filters.search}
                      onChange={(event) =>
                        update({ search: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    <span className="sr-only">Review topic</span>
                    <select
                      aria-label="Review topic"
                      value={filters.topic}
                      onChange={(event) =>
                        update({ topic: event.target.value })
                      }
                    >
                      <option value="">All topics</option>
                      {topics.map((topic) => (
                        <option key={topic}>{topic}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="sr-only">Review difficulty</span>
                    <select
                      aria-label="Review difficulty"
                      value={filters.difficulty}
                      onChange={(event) =>
                        update({ difficulty: event.target.value })
                      }
                    >
                      <option value="">All difficulties</option>
                      {difficulties.map((level) => (
                        <option key={level}>{level}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="sr-only">Review due status</span>
                    <select
                      aria-label="Review due status"
                      value={filters.due}
                      onChange={(event) =>
                        update({
                          due:
                            event.target.value === "today"
                              ? "today"
                              : event.target.value === "overdue"
                                ? "overdue"
                                : "all",
                        })
                      }
                    >
                      <option value="all">All due</option>
                      <option value="overdue">Overdue</option>
                      <option value="today">Due today</option>
                    </select>
                  </label>
                </div>
                <div className="revision-results">
                  <span role="status">
                    {filtered.length} of {overview.queue.length} actionable
                    problems
                  </span>
                  <button
                    className="text-button"
                    onClick={() => {
                      setFilters(EMPTY_REVIEW_FILTERS);
                      setPage(0);
                    }}
                  >
                    Clear filters
                  </button>
                </div>
                {filtered.length ? (
                  <ol className="revision-queue-list">
                    {filtered
                      .slice(currentPage * 10, currentPage * 10 + 10)
                      .map(
                        ({ problem, record, completedReviews, archived }) => (
                          <li key={problem.id}>
                            <span className="revision-row-icon">
                              <RefreshCcw size={19} />
                            </span>
                            <div className="revision-problem-copy">
                              <Link
                                href={`/problems?problem=${encodeURIComponent(problem.id)}`}
                              >
                                {problem.title}
                              </Link>
                              <p>
                                {problem.topic}{" "}
                                <span aria-hidden="true">·</span>{" "}
                                <span
                                  className={`tag ${problem.difficulty.toLowerCase()}`}
                                >
                                  {problem.difficulty}
                                </span>
                                {archived && (
                                  <span className="subtle-chip">Archived</span>
                                )}
                              </p>
                              <small>
                                {completedReviews} completed{" "}
                                {completedReviews === 1 ? "review" : "reviews"}{" "}
                                · {REVIEW_INTERVALS[record.step]}-day interval
                                {record.step === 4 ? " (repeats)" : ""}
                              </small>
                              {notes &&
                                !notes.loading &&
                                !notes.error &&
                                (noteIndex.get(problem.id)?.length ?? 0) >
                                  0 && (
                                  <span className="revision-notes-indicator">
                                    <BookOpen size={13} />
                                    {
                                      noteIndex.get(problem.id)?.length
                                    } linked{" "}
                                    {noteIndex.get(problem.id)?.length === 1
                                      ? "note"
                                      : "notes"}
                                  </span>
                                )}
                              {workspace.problemPreferences[problem.id]
                                ?.notes && (
                                <span className="revision-notes-indicator">
                                  Personal notes in Problems
                                </span>
                              )}
                            </div>
                            <div className="revision-row-actions">
                              <span
                                className={`revision-due ${record.nextReviewOn < today ? "is-overdue" : ""}`}
                              >
                                <time dateTime={record.nextReviewOn}>
                                  {relativeDueDate(record.nextReviewOn, today)}
                                </time>
                              </span>
                              <button
                                className="button button-outline"
                                disabled={busy}
                                aria-label={`Review ${problem.title}`}
                                onClick={() =>
                                  setSessionIds([
                                    problem.id,
                                    ...filtered
                                      .filter(
                                        (item) =>
                                          item.problem.id !== problem.id,
                                      )
                                      .map((item) => item.problem.id),
                                  ])
                                }
                              >
                                Review <ArrowRight size={14} />
                              </button>
                            </div>
                          </li>
                        ),
                      )}
                  </ol>
                ) : (
                  <div className="revision-empty">
                    <Search size={25} />
                    <h3>No matching problems</h3>
                    <p>
                      Try a different title or clear the filters to see your
                      full due queue.
                    </p>
                  </div>
                )}
                {lastPage > 0 && (
                  <nav
                    className="revision-pagination"
                    aria-label="Review queue pages"
                  >
                    <button
                      className="button button-outline"
                      disabled={!currentPage}
                      onClick={() => setPage(currentPage - 1)}
                    >
                      Previous
                    </button>
                    <span>
                      Page {currentPage + 1} of {lastPage + 1}
                    </span>
                    <button
                      className="button button-outline"
                      disabled={currentPage === lastPage}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <div className="revision-empty">
                <span className="revision-finished-icon">
                  {overview.completedToday ? (
                    <Check size={25} />
                  ) : (
                    <BookOpen size={25} />
                  )}
                </span>
                <h3>
                  {!overview.solvedCount
                    ? "Start with a problem worth remembering."
                    : overview.completedToday
                      ? "Today’s queue is clear."
                      : "Nothing due. Keep your momentum."}
                </h3>
                <p>
                  {!overview.solvedCount
                    ? "Solve a DSA problem to start its revision schedule. The first review is due the next local calendar day."
                    : overview.next
                      ? `Your next review is scheduled for ${overview.next.record.nextReviewOn}. No need to review early.`
                      : "Solved problems enter the existing schedule automatically. No schedule is created or backfilled by this page."}
                </p>
                {overview.completedToday > 0 && (
                  <p>{overview.completedToday} confirmed reviews today.</p>
                )}
                <Link className="button button-outline" href="/problems">
                  Explore Problems <ArrowRight size={15} />
                </Link>
              </div>
            )}
            {overview.unresolved > 0 && (
              <p className="revision-data-note" role="status">
                {overview.unresolved} saved revision reference
                {overview.unresolved === 1 ? " is" : "s are"} unavailable.
                History is preserved; unavailable problems cannot be reviewed.
              </p>
            )}
          </section>
          <RevisionHistory events={overview.history} workspace={workspace} />
        </div>
        <aside className="revision-side">
          <RevisionUpcoming items={overview.upcoming} today={today} />
          <section className="revision-guide">
            <span className="eyebrow">A little, often</span>
            <h2>
              Recall, <em>don’t relearn.</em>
            </h2>
            <p>
              Try the approach before reaching for your notes. A review is a
              chance to practise, not a box to tick.
            </p>
            <div
              className="revision-intervals"
              aria-label="Review intervals in days"
            >
              {REVIEW_INTERVALS.map((days) => (
                <span key={days}>
                  {days}
                  <small>days</small>
                </span>
              ))}
            </div>
            <p className="revision-muted">
              Intervals advance from the day you review. After the last stage,
              30-day reviews repeat.
            </p>
          </section>
        </aside>
      </div>
      {sessionIds && (
        <RevisionSession ids={sessionIds} onClose={() => setSessionIds(null)} />
      )}
    </div>
  );
}
