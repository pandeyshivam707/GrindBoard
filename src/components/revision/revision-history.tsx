"use client";
import Link from "next/link";
import { useState } from "react";
import { problemLabel } from "@/features/problems/catalog";
import type { StudyEvent, Workspace } from "@/types/workspace";

const PAGE_SIZE = 5;

export function RevisionHistory({
  events,
  workspace,
}: {
  events: readonly StudyEvent[];
  workspace: Workspace;
}) {
  const [page, setPage] = useState(0);
  const lastPage = Math.max(0, Math.ceil(events.length / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, lastPage);
  return (
    <section
      className="panel revision-history"
      aria-labelledby="revision-history-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="revision-history-heading">Recently reviewed</h2>
          <p>Confirmed review events, not unique problems solved.</p>
        </div>
        <span className="subtle-chip">{events.length} reviews</span>
      </div>
      {events.length ? (
        <>
          <ol className="revision-history-list">
            {events
              .slice(
                currentPage * PAGE_SIZE,
                currentPage * PAGE_SIZE + PAGE_SIZE,
              )
              .map((event) => (
                <li key={event.id}>
                  <div>
                    <b>
                      {event.problemId
                        ? problemLabel(workspace, event.problemId)
                        : event.label || "Recorded review"}
                    </b>
                  </div>
                  <time dateTime={event.date}>{event.date}</time>
                  {event.problemId && (
                    <Link
                      className="text-button"
                      href={`/problems?problem=${encodeURIComponent(event.problemId)}`}
                    >
                      Details
                    </Link>
                  )}
                </li>
              ))}
          </ol>
          {lastPage > 0 && (
            <nav
              className="revision-pagination"
              aria-label="Review history pages"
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
        <p className="revision-empty-copy">
          Your confirmed reviews will appear here. Opening a problem or skipping
          one doesn’t add activity.
        </p>
      )}
    </section>
  );
}
