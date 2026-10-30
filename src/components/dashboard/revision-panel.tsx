"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ExternalLink, RefreshCcw } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { getProblem } from "@/features/problems/catalog";
import { useWorkspace } from "@/hooks/use-workspace";
import { relativeDueDate } from "@/lib/calculations/dates";
import { advanceRevision } from "@/lib/calculations/revision";
import type { DateKey, RevisionRecord, Workspace } from "@/types/workspace";

export function RevisionPanel({
  workspace,
  today,
}: {
  workspace: Workspace;
  today: DateKey;
}) {
  const { dispatch, persistence } = useWorkspace();
  const [review, setReview] = useState<RevisionRecord | null>(null);
  const [notice, setNotice] = useState("");
  const records = [...workspace.revisions].sort(
    (a, b) =>
      a.nextReviewOn.localeCompare(b.nextReviewOn) ||
      a.problemId.localeCompare(b.problemId),
  );
  const due = records.filter((record) => record.nextReviewOn <= today).length;
  const problem = review ? getProblem(workspace, review.problemId) : null;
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
        records.slice(0, 3).map((record, index) => {
          const problem = getProblem(workspace, record.problemId);
          if (!problem) return null;
          const isDue = record.nextReviewOn <= today;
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
                </small>
              </div>
              <span className={`review-when ${isDue ? "" : "muted"}`}>
                {relativeDueDate(record.nextReviewOn, today)}
              </span>
              <button
                className="review-action"
                disabled={!isDue}
                aria-label={`Review ${problem.title}`}
                title={
                  isDue
                    ? "Record a completed review"
                    : "This review is not due yet"
                }
                onClick={() => setReview(record)}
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
            Complete a task linked to a catalog problem.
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
      {review && problem && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setReview(null);
          }}
          title={`Review ${problem.title}`}
          description="Try recalling the approach and explaining the solution before recording your review."
        >
          <div className="review-dialog-body">
            <span className={`tag ${problem.difficulty.toLowerCase()}`}>
              {problem.difficulty}
            </span>
            <span>{problem.topic}</span>
            <p>
              After this review, your next review is due{" "}
              {relativeDueDate(
                advanceRevision(review, today).nextReviewOn,
                today,
              ).toLowerCase()}
              . One review per problem per local day is recorded.
            </p>
            {problem.url && (
              <a
                className="link-label"
                href={problem.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open practice problem <ExternalLink size={14} />
              </a>
            )}
            <Link
              href={`/problems?problem=${encodeURIComponent(problem.id)}`}
              className="link-label"
            >
              Open question and notes <ArrowRight size={14} />
            </Link>
          </div>
          <div className="dialog-actions">
            <button
              className="button button-outline"
              onClick={() => setReview(null)}
            >
              Not yet
            </button>
            <button
              className="button button-dark"
              disabled={workspace.mode === "fresh" && ["saving", "loading"].includes(persistence?.status ?? "")}
              onClick={async () => {
                const accepted = await dispatch({
                  type: "complete-review",
                  problemId: review.problemId,
                  date: today,
                });
                if (!accepted) return;
                setNotice(`${problem.title}: review recorded.`);
                setReview(null);
              }}
            >
              <Check size={16} />I reviewed this
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
