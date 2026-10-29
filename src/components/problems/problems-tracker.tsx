"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  ExternalLink,
  Search,
  StickyNote,
  X,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useLocalClock } from "@/hooks/use-local-clock";
import { PROBLEMS, PROBLEM_BY_ID, TOPICS } from "@/data/problems";
import {
  filterProblems,
  problemStatus,
  type ProblemFilters,
} from "@/features/problems/selectors";
import { dashboardStats } from "@/lib/calculations/dashboard";
import { ProblemDetails, STATUS_LABELS } from "./problem-details";
import "@/styles/problems.css";
import type { Difficulty, ProblemStatus, Workspace } from "@/types/workspace";

const INITIAL_FILTERS: ProblemFilters = {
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
  return workspace && today ? (
    <Tracker
      key={selectedId ?? "catalog"}
      workspace={workspace}
      today={today}
      selectedId={selectedId}
    />
  ) : null;
}
function Tracker({
  workspace,
  today,
  selectedId,
}: {
  workspace: Workspace;
  today: string;
  selectedId?: string;
}) {
  const { dispatch } = useWorkspace();
  const router = useRouter();
  const [filters, setFilters] = useState<ProblemFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(
    selectedId && PROBLEM_BY_ID[selectedId] ? selectedId : null,
  );
  const results = filterProblems(workspace, filters, today);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = results.slice(start, start + PAGE_SIZE);
  const stats = dashboardStats(workspace, today);
  const bookmarked = Object.values(workspace.problemPreferences).filter(
    (entry) => entry.bookmarked,
  ).length;
  const attempted = Object.entries(workspace.problemPreferences).filter(
    ([id, entry]) =>
      entry.attempted && problemStatus(workspace, id, today) !== "solved",
  ).length;
  const update = (changes: Partial<ProblemFilters>) => {
    setFilters((previous) => ({ ...previous, ...changes }));
    setPage(1);
  };
  const openProblem = openId ? PROBLEM_BY_ID[openId] : undefined;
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
            : "Personal workspace · browser-local"}
        </span>
      </div>
      {selectedId && !PROBLEM_BY_ID[selectedId] && (
        <p className="problem-link-notice" role="status">
          No catalog problem matches this link. Browse or search the library
          below.
        </p>
      )}
      <section className="problems-banner" aria-label="Catalog progress">
        <div>
          <span>Your practice, your pace</span>
          <h2>
            Patterns over memorization<span>.</span>
          </h2>
          <p>A good session is one where something finally clicks.</p>
          <div className="problems-banner-stats">
            <span>
              <b>{PROBLEMS.length}</b>Curated
            </span>
            <span>
              <b>{stats.solved}</b>Solved
            </span>
            <span>
              <b>{Math.round((stats.solved / PROBLEMS.length) * 100)}%</b>
              Complete
            </span>
          </div>
        </div>
        <CodeXml size={72} strokeWidth={1.1} aria-hidden="true" />
      </section>
      <section
        className="panel problems-library"
        aria-labelledby="library-heading"
      >
        <div className="panel-head">
          <div>
            <h2 id="library-heading">
              Problem library <span className="count">{PROBLEMS.length}</span>
            </h2>
            <p>Find your next challenge · {TOPICS.length} topics</p>
          </div>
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
          <select
            aria-label="Filter by topic"
            value={filters.topic}
            onChange={(event) => update({ topic: event.target.value })}
          >
            <option value="">All topics</option>
            {TOPICS.map((topic) => (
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
        <div
          className="problem-tabs"
          role="group"
          aria-label="Quick problem filters"
        >
          {[
            {
              label: "All problems",
              count: PROBLEMS.length,
              active: !filters.status && !filters.bookmarked,
              changes: { status: "" as const, bookmarked: false },
            },
            {
              label: "Attempted",
              count: attempted,
              active: filters.status === "attempted" && !filters.bookmarked,
              changes: { status: "attempted" as const, bookmarked: false },
            },
            {
              label: "Solved",
              count: stats.solved,
              active: filters.status === "solved" && !filters.bookmarked,
              changes: { status: "solved" as const, bookmarked: false },
            },
            {
              label: "Bookmarked",
              count: bookmarked,
              active: filters.bookmarked,
              changes: { bookmarked: !filters.bookmarked },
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
          <table className="problem-table">
            <caption className="sr-only">
              Catalog problems with original summaries and your local progress
            </caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Problem</th>
                <th scope="col">Topic</th>
                <th scope="col">Level</th>
                <th scope="col">Progress</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((problem, index) => {
                const preference = workspace.problemPreferences[problem.id];
                const status = problemStatus(workspace, problem.id, today);
                return (
                  <tr key={problem.id}>
                    <td className="problem-row-index">
                      {String(start + index + 1).padStart(2, "0")}
                    </td>
                    <td>
                      <button
                        className="problem-title-button"
                        onClick={() => setOpenId(problem.id)}
                      >
                        {problem.title}
                      </button>
                      <p
                        className="problem-row-summary"
                        title={problem.description}
                      >
                        {problem.description}
                      </p>
                    </td>
                    <td>{problem.topic}</td>
                    <td>
                      <span
                        className={`tag ${problem.difficulty.toLowerCase()}`}
                      >
                        {problem.difficulty}
                      </span>
                    </td>
                    <td>
                      <select
                        className={`problem-status ${status}`}
                        aria-label={`Status for ${problem.title}`}
                        value={status}
                        onChange={(event) =>
                          dispatch({
                            type: "problem-status",
                            problemId: problem.id,
                            status: event.target.value as ProblemStatus,
                            date: today,
                          })
                        }
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option value={value} key={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="problem-row-actions">
                        <button
                          aria-label={`${preference?.bookmarked ? "Remove bookmark for" : "Bookmark"} ${problem.title}`}
                          aria-pressed={preference?.bookmarked ?? false}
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
        <summary>About this question catalog and its links</summary>
        <p>
          This question bank brings together commonly practiced DSA problems
          from preparation resources including Striver A2Z, Love Babbar 450, and
          Apna College. The initial consolidated topic index was assembled with
          reference to DSA Tracker. Grindboard provides concise, independently
          written summaries and personal tracking features, rather than
          reproducing full official problem statements. Unaffiliated with the
          listed platforms and resources.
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
      {openProblem && (
        <ProblemDetails
          key={`${workspace.mode}:${openProblem.id}`}
          problem={openProblem}
          workspace={workspace}
          today={today}
          onClose={() => {
            setOpenId(null);
            if (selectedId) router.replace("/problems", { scroll: false });
          }}
        />
      )}
    </>
  );
}
