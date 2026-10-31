"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, RefreshCcw } from "lucide-react";
import { RevisionSession } from "@/components/revision/revision-session";
import { revisionOverview } from "@/features/revision/selectors";
import { useWorkspace } from "@/hooks/use-workspace";
import { relativeDueDate } from "@/lib/calculations/dates";
import type { DateKey, RevisionRecord, Workspace } from "@/types/workspace";

export function RevisionPanel({
  workspace,
  today,
}: {
  workspace: Workspace;
  today: DateKey;
}) {
  const { scopeVersion } = useWorkspace();
  return (
    <RevisionPanelContent
      key={`${scopeVersion}:${workspace.mode}`}
      workspace={workspace}
      today={today}
    />
  );
}

function RevisionPanelContent({
  workspace,
  today,
}: {
  workspace: Workspace;
  today: DateKey;
}) {
  const { scopeVersion, persistence } = useWorkspace();
  const [review, setReview] = useState<RevisionRecord | null>(null);
  const [notice, setNotice] = useState("");
  const overview = revisionOverview(workspace, today);
  const records = overview.scheduled;
  const dueIds = new Set(overview.queue.map(({ problem }) => problem.id));
  const due = overview.queue.length;
  const [boundary, setBoundary] = useState("");
  const currentBoundary = `${scopeVersion}:${workspace.mode}`;
  return (
    <section
      className="panel revision-panel"
      id="reviews"
      aria-labelledby="reviews-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="reviews-heading">Coming up for revision</h2>
          <p>Recall, don’t relearn.</p>
        </div>
        <span className="subtle-chip">{due} due now</span>
      </div>
      {records.length ? (
        records.slice(0, 3).map(({ record, problem, archived }, index) => {
          const isDue = dueIds.has(problem.id);
          return (
            <div className="review-item" key={record.problemId}>
              <span
                className={`review-icon ${["orange-bg", "blue-bg", "mint-bg"][index]}`}
              >
                <RefreshCcw size={17} />
              </span>
              <div className="review-copy">
                <b>{problem.title}</b>
                <small>
                  {problem.topic} · {problem.difficulty}
                  {archived ? " · Archived" : ""}
                </small>
              </div>
              <span className={`review-when ${isDue ? "" : "muted"}`}>
                {relativeDueDate(record.nextReviewOn, today)}
              </span>
              <button
                className="review-action"
                disabled={
                  !isDue ||
                  (workspace.mode === "fresh" &&
                    !["ready", "saved"].includes(persistence?.status ?? ""))
                }
                aria-label={`Review ${problem.title}`}
                title={
                  isDue
                    ? "Record a completed review"
                    : "This review is not due yet"
                }
                onClick={() => {
                  setBoundary(currentBoundary);
                  setReview(record);
                }}
              >
                <Check size={15} />
              </button>
            </div>
          );
        })
      ) : (
        <div className="panel-empty revision-empty">
          <RefreshCcw size={24} strokeWidth={1.4} />
          <b>Make it stick, one review at a time.</b>
          <p>
            Solve a DSA problem.
            <br />
            Its first review will be due the next day.
          </p>
        </div>
      )}
      <div className="panel-foot">
        <span className="review-notice" role="status">
          {notice || "Practice today. Remember tomorrow."}
        </span>
        <Link href="/revision" className="link-label">
          View all <ArrowRight size={14} />
        </Link>
      </div>
      {review && boundary === currentBoundary && (
        <RevisionSession
          key={boundary}
          ids={[review.problemId]}
          onClose={() => setReview(null)}
          onConfirmed={(title) => {
            setNotice(`${title}: review recorded.`);
            setReview(null);
          }}
        />
      )}
    </section>
  );
}
