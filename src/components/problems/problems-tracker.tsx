"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  ExternalLink,
  Search,
  StickyNote,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useLocalClock } from "@/hooks/use-local-clock";
import { PROBLEMS } from "@/data/problems";
import {
  getProblem,
  workspaceProblems,
  workspaceTopics,
  isCustomProblem,
} from "@/features/problems/catalog";
import { useNotes } from "@/hooks/use-notes";
import { CustomProblemDialog } from "./custom-problem-dialog";
import { ReadStudyNotes } from "./read-study-notes";
import { indexStudyNotes } from "@/features/notes/selectors";
import { ProblemsProgressBanner } from "./progress-banner";
import {
  filterProblems,
  problemStatusLookup,
  type ProblemFilters,
} from "@/features/problems/selectors";
import { dashboardStats } from "@/lib/calculations/dashboard";
import { ProblemDetails, STATUS_LABELS } from "./problem-details";
import { ProblemStatusIcon } from "./problem-status-icon";
import "@/styles/problems.css";
import type { Difficulty, ProblemStatus, Workspace } from "@/types/workspace";

const INITIAL_FILTERS: ProblemFilters = {
  origin: "all",
  query: "",
  topic: "",
  difficulty: "",
  status: "",
  bookmarked: false,
  sort: "catalog",
};
const PAGE_SIZE = 15;
export function ProblemsTracker({ selectedId }: { selectedId?: string }) {
  const { workspace } = useWorkspace();
  const { today } = useLocalClock();
  const [savedNote, setSavedNote] = useState<{
    mode: Workspace["mode"];
    title: string;
  } | null>(null);
  useEffect(() => {
    if (!savedNote) return;
    const timeout = window.setTimeout(() => setSavedNote(null), 7000);
    return () => window.clearTimeout(timeout);
  }, [savedNote]);
  return workspace && today ? (
    <>
      <Tracker
        key={workspace.mode}
        workspace={workspace}
        today={today}
        selectedId={selectedId}
        onNoteSaved={(title) => setSavedNote({ mode: workspace.mode, title })}
      />
      {savedNote?.mode === workspace.mode && (
        <div className="problem-save-feedback">
          <CheckCircle2 size={20} aria-hidden="true" />
          <p role="status">Personal notes saved for {savedNote.title}.</p>
          <button
            type="button"
            aria-label="Dismiss saved notification"
            onClick={() => setSavedNote(null)}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </>
  ) : null;
}
function Tracker({
  workspace,
  today,
  selectedId,
  onNoteSaved,
}: {
  workspace: Workspace;
  today: string;
  selectedId?: string;
  onNoteSaved: (title: string) => void;
}) {
  const { dispatch, persistence } = useWorkspace();
  const pending =
    workspace.mode === "fresh" &&
    ["saving", "loading"].includes(persistence?.status ?? "");
  const router = useRouter();
  const [filters, setFilters] = useState<ProblemFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { snapshot: notesSnapshot } = useNotes(workspace.mode);
  const studyNotes = useMemo(
    () => indexStudyNotes(notesSnapshot?.notes ?? []),
    [notesSnapshot?.notes],
  );
  const catalog = workspaceProblems(workspace);
  const statusFor = problemStatusLookup(workspace, today);
  const personal = workspace.customProblems.filter(
    (problem) => !problem.archived,
  );
  const archived = workspace.customProblems.length - personal.length;
  const topics = workspaceTopics(workspace, filters.origin === "archived");
  const [openId, setOpenId] = useState<string | null>(
    selectedId && getProblem(workspace, selectedId) ? selectedId : null,
  );
  const [lastSelectedId, setLastSelectedId] = useState(selectedId);
  const [pendingUrlClear, setPendingUrlClear] = useState<string | null>(null);
  // URL cleanup must not remount the library or erase newly entered filters.
  // A new deep link still selects its question; clearing an older link must
  // not close a different question the user has opened in the meantime.
  if (selectedId !== lastSelectedId) {
    setLastSelectedId(selectedId);
    if (selectedId) {
      setOpenId(getProblem(workspace, selectedId) ? selectedId : null);
    } else if (
      openId === lastSelectedId &&
      pendingUrlClear !== lastSelectedId
    ) {
      setOpenId(null);
    }
    setPendingUrlClear(null);
  }
  const results = filterProblems(workspace, filters, today);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = results.slice(start, start + PAGE_SIZE);
  const stats = dashboardStats(workspace, today);
  const bookmarked = catalog.filter(
    (problem) => workspace.problemPreferences[problem.id]?.bookmarked,
  ).length;
  const attempted = catalog.filter(
    (problem) => statusFor(problem.id) === "attempted",
  ).length;
  const activeSolved = catalog.filter(
    (problem) => statusFor(problem.id) === "solved",
  ).length;
  const update = (changes: Partial<ProblemFilters>) => {
    setFilters((previous) => ({ ...previous, ...changes }));
    setPage(1);
  };
  const openProblem = openId ? getProblem(workspace, openId) : undefined;
  const closeProblem = () => {
    setOpenId(null);
    if (selectedId) {
      setPendingUrlClear(selectedId);
      router.replace("/problems", { scroll: false });
    }
  };
  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Your question bank
          </div>
          <h1>
            Problems worth <em>solving.</em>
          </h1>
          <p>Curated questions, clear progress, zero distractions.</p>
        </div>
        <span className="subtle-chip">
          {workspace.mode === "demo"
            ? "Demo workspace · sample progress"
            : "Personal workspace · cloud-backed"}
        </span>
      </div>
      {selectedId && !getProblem(workspace, selectedId) && (
        <p className="problem-link-notice" role="status">
          No catalog problem matches this link. Browse or search the library
          below.
        </p>
      )}
      <ProblemsProgressBanner stats={stats} archived={archived} />
      <section
        className="panel problems-library"
        aria-labelledby="library-heading"
      >
        <div className="panel-head">
          <div>
            <h2 id="library-heading">
              Problem library <span className="count">{catalog.length}</span>
            </h2>
            <p>Find your next challenge · {topics.length} topics</p>
          </div>
          <div className="problem-library-tools">
            <button
              className="button button-dark"
              onClick={() => setAdding(true)}
            >
              <Plus size={15} />
              Add Problem
            </button>
            <label className="problem-sort">
              <span className="sr-only">Sort problems</span>
              <select
                aria-label="Sort problems"
                value={filters.sort}
                onChange={(event) =>
                  update({ sort: event.target.value as ProblemFilters["sort"] })
                }
              >
                <option value="catalog">Catalog order</option>
                <option value="title">Title A–Z</option>
                <option value="difficulty">Difficulty: easy first</option>
              </select>
            </label>
          </div>
        </div>
        <p className="problem-collection-intro">
          370 carefully selected DSA questions spanning Striver A2Z, Love Babbar
          450, and Apna College, organized into 22 topics to reduce repetitive
          practice.
        </p>
        <div className="problem-filters">
          <label className="problem-search">
            <Search size={16} />
            <input
              aria-label="Search problems"
              placeholder="Search titles, topics, or task summaries…"
              value={filters.query}
              onChange={(event) => update({ query: event.target.value })}
            />
            {filters.query && (
              <button
                aria-label="Clear search"
                onClick={() => update({ query: "" })}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button
            type="button"
            className="problem-filter-toggle button button-outline"
            aria-expanded={filtersOpen}
            aria-controls="problem-filter-options"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filters
            {[filters.topic, filters.difficulty, filters.status].filter(Boolean)
              .length > 0 &&
              ` (${[filters.topic, filters.difficulty, filters.status].filter(Boolean).length})`}
          </button>
          <div
            id="problem-filter-options"
            className="problem-filter-options"
            data-expanded={filtersOpen}
          >
            <select
              aria-label="Filter by topic"
              value={filters.topic}
              onChange={(event) => update({ topic: event.target.value })}
            >
              <option value="">All topics</option>
              {topics.map((topic) => (
                <option key={topic.name}>{topic.name}</option>
              ))}
            </select>
            <select
              aria-label="Filter by difficulty"
              value={filters.difficulty}
              onChange={(event) =>
                update({ difficulty: event.target.value as Difficulty | "" })
              }
            >
              <option value="">All difficulties</option>
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(event) =>
                update({ status: event.target.value as ProblemStatus | "" })
              }
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div
          className="problem-tabs"
          role="group"
          aria-label="Quick problem filters"
        >
          {[
            {
              label: "All problems",
              count: catalog.length,
              active:
                filters.origin === "all" &&
                !filters.status &&
                !filters.bookmarked,
              changes: {
                origin: "all" as const,
                status: "" as const,
                bookmarked: false,
              },
            },
            {
              label: "Curated",
              count: PROBLEMS.length,
              active:
                filters.origin === "curated" &&
                !filters.status &&
                !filters.bookmarked,
              changes: {
                origin: "curated" as const,
                status: "" as const,
                bookmarked: false,
              },
            },
            {
              label: "My Questions",
              count: personal.length,
              active:
                filters.origin === "custom" &&
                !filters.status &&
                !filters.bookmarked,
              changes: {
                origin: "custom" as const,
                status: "" as const,
                bookmarked: false,
              },
            },
            {
              label: "Attempted",
              count: attempted,
              active: filters.status === "attempted" && !filters.bookmarked,
              changes: {
                origin: "all" as const,
                status: "attempted" as const,
                bookmarked: false,
              },
            },
            {
              label: "Solved",
              count: activeSolved,
              active: filters.status === "solved" && !filters.bookmarked,
              changes: {
                origin: "all" as const,
                status: "solved" as const,
                bookmarked: false,
              },
            },
            {
              label: "Bookmarked",
              count: bookmarked,
              active: filters.bookmarked,
              changes: {
                origin: "all" as const,
                status: "" as const,
                bookmarked: !filters.bookmarked,
              },
            },
            {
              label: "Archived",
              count: archived,
              active:
                filters.origin === "archived" &&
                !filters.status &&
                !filters.bookmarked,
              changes: {
                origin: "archived" as const,
                status: "" as const,
                bookmarked: false,
              },
            },
          ].map((tab) => (
            <button
              key={tab.label}
              aria-pressed={tab.active}
              onClick={() => update(tab.changes)}
            >
              {tab.label}
              <span>{tab.count}</span>
            </button>
          ))}
          <button
            className="problem-clear"
            onClick={() => {
              setFilters(INITIAL_FILTERS);
              setPage(1);
            }}
          >
            Reset filters
          </button>
        </div>
        {notesSnapshot?.error && (
          <p className="problem-link-notice" role="alert">
            Study note shortcuts are unavailable. Open question details to retry
            note storage. {notesSnapshot.error}
          </p>
        )}
        <p className="problem-result-count" role="status">
          {results.length} {results.length === 1 ? "problem" : "problems"} match
          your filters
        </p>
        <div
          className="problem-table-scroll"
          role="region"
          aria-label="Problem results"
          tabIndex={0}
        >
          <table className="problem-table" role="table">
            <caption className="sr-only">
              Catalog problems with original summaries and your workspace
              progress
            </caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col">#</th>
                <th scope="col">Problem</th>
                <th scope="col">Topic</th>
                <th scope="col">Level</th>
                <th scope="col">Progress</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visible.map((problem, index) => {
                const preference = workspace.problemPreferences[problem.id];
                const status = statusFor(problem.id);
                return (
                  <tr
                    key={problem.id}
                    role="row"
                    className={`problem-state--${status}`}
                  >
                    <td role="cell" className="problem-row-index">
                      {String(start + index + 1).padStart(2, "0")}
                    </td>
                    <td role="cell" className="problem-title-cell">
                      <div className="problem-title-target">
                        <button
                          className="problem-title-button"
                          aria-describedby={`problem-summary-${problem.id}${isCustomProblem(problem) ? ` problem-origin-${problem.id}` : ""}`}
                          onClick={() => setOpenId(problem.id)}
                        >
                          <span className="problem-row-title">
                            {problem.title}
                          </span>
                        </button>
                        {isCustomProblem(problem) && (
                          <span
                            className="problem-origin problem-origin-inline"
                            id={`problem-origin-${problem.id}`}
                          >
                            {problem.archived ? "Archived" : "Personal"}
                          </span>
                        )}
                        <span
                          className="problem-row-summary"
                          id={`problem-summary-${problem.id}`}
                        >
                          {problem.description}
                        </span>
                      </div>
                    </td>
                    <td role="cell" className="problem-topic-cell">
                      {problem.topic}
                    </td>
                    <td role="cell" className="problem-level-cell">
                      <span
                        className={`tag ${problem.difficulty.toLowerCase()}`}
                      >
                        {problem.difficulty}
                      </span>
                    </td>
                    <td role="cell" className="problem-progress-cell">
                      <div className="problem-progress-control">
                        <ProblemStatusIcon status={status} />
                        <select
                          className={`problem-status ${status}`}
                          aria-label={`Status for ${problem.title}`}
                          value={status}
                          disabled={pending}
                          onChange={(event) =>
                            dispatch({
                              type: "problem-status",
                              problemId: problem.id,
                              status: event.target.value as ProblemStatus,
                              date: today,
                            })
                          }
                        >
                          {Object.entries(STATUS_LABELS).map(
                            ([value, label]) => (
                              <option value={value} key={value}>
                                {label}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                    </td>
                    <td role="cell" className="problem-actions-cell">
                      <div className="problem-row-actions">
                        <button
                          aria-label={`${preference?.bookmarked ? "Remove bookmark for" : "Bookmark"} ${problem.title}`}
                          aria-pressed={preference?.bookmarked ?? false}
                          disabled={pending}
                          onClick={() =>
                            dispatch({
                              type: "problem-bookmark",
                              problemId: problem.id,
                            })
                          }
                        >
                          <Bookmark
                            size={16}
                            fill={
                              preference?.bookmarked ? "currentColor" : "none"
                            }
                          />
                        </button>
                        <button
                          aria-label={`Notes for ${problem.title}`}
                          onClick={() => setOpenId(problem.id)}
                        >
                          <StickyNote
                            size={16}
                            fill={preference?.notes ? "#e1eed6" : "none"}
                          />
                        </button>
                        {problem.url && (
                          <a
                            href={problem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Practice ${problem.title} (new tab)`}
                          >
                            <ExternalLink size={15} />
                          </a>
                        )}
                        <ReadStudyNotes
                          problemId={problem.id}
                          title={problem.title}
                          notes={studyNotes.get(problem.id) ?? []}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!results.length && (
            <div className="problem-empty">
              <Search size={26} />
              <h3>No problems found</h3>
              <p>
                Try a different title, topic, or summary, or reset your filters.
              </p>
              <button
                className="button button-outline"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setPage(1);
                }}
              >
                Show all problems
              </button>
            </div>
          )}
        </div>
        <div className="problem-pagination">
          <span>
            {results.length
              ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, results.length)} of ${results.length}`
              : "0 results"}
          </span>
          <nav aria-label="Problem pagination">
            <button
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {currentPage} of {pageCount}
            </span>
            <button
              aria-label="Next page"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </nav>
        </div>
      </section>
      <details className="problem-attribution">
        <summary>About this question bank</summary>
        <p>
          This 370-question selection draws on the Striver A2Z, Love Babbar 450,
          and Apna College preparation sheets. The original consolidated index,
          assembled by DSA Tracker, reports eliminating 297 overlapping entries
          from 667 mapped problem slots. Those are the source curator’s reported
          consolidation figures, not independent research by Grindboard.
          Grindboard provides its own tracking, personal notes, and
          custom-question features. Short task descriptions are educational
          summaries, not complete official problem statements. Grindboard is not
          affiliated with the sheet creators or listed platforms and does not
          currently offer role-specific roadmaps.
        </p>
        <p>
          {PROBLEMS.filter((problem) => !problem.url).length} entries have no
          direct practice URL. Existing Phase 01 practice links are retained,
          not newly verified. Difficulties follow the supplied index and have
          not been independently verified. Separately indexed variants,
          including the two inorder traversal entries, are retained. Source
          references are retained internally for auditing.
        </p>
      </details>
      {adding && (
        <CustomProblemDialog
          onClose={() => setAdding(false)}
          onCreated={(problem) => {
            setFilters({ ...INITIAL_FILTERS, origin: "custom" });
            setPage(1);
            setOpenId(problem.id);
          }}
        />
      )}
      {openProblem && (
        <ProblemDetails
          key={`${workspace.mode}:${openProblem.id}`}
          problem={openProblem}
          workspace={workspace}
          today={today}
          onClose={closeProblem}
          onNoteSaved={() => {
            onNoteSaved(openProblem.title);
            closeProblem();
          }}
        />
      )}
    </>
  );
}
