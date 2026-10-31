"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  RefreshCcw,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { ReadStudyNotes } from "@/components/problems/read-study-notes";
import { indexStudyNotes } from "@/features/notes/selectors";
import { useReviewSession } from "@/features/revision/use-review-session";
import { useNotes } from "@/hooks/use-notes";
import { REVIEW_INTERVALS } from "@/lib/calculations/revision";
import "@/styles/revision.css";

export function RevisionSession({
  ids,
  onClose,
  onConfirmed,
}: {
  ids: readonly string[];
  onClose: () => void;
  onConfirmed?: (title: string) => void;
}) {
  const {
    workspace,
    persistence,
    refresh,
    session,
    message,
    failure,
    saving,
    current,
    invalidScope,
    expired,
    personalBusy,
    needsRefresh,
    blocked,
    unavailable,
    disabled,
    complete,
    skip,
    back,
  } = useReviewSession(ids, onConfirmed);
  const { snapshot: notes, store: notesStore } = useNotes(
    workspace?.mode ?? "demo",
  );
  const noteIndex = useMemo(
    () => indexStudyNotes(notes?.notes ?? []),
    [notes?.notes],
  );
  const body = useRef<HTMLDivElement>(null);
  const currentId = current?.problem.id;
  // Traversal and save messages must not leave the next prompt/error scrolled
  // out of view. This changes presentation only, never session or save state.
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [currentId, message]);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Revision session"
      description="Recall the solution before opening your notes. Progress is saved only when you confirm a review."
      className="revision-session"
    >
      <div className="revision-session-body" ref={body}>
        <div className="revision-session-progress">
          <span>
            {workspace?.mode === "demo" ? "Demo session" : "Focused practice"}
          </span>
          <b>
            {session.completed.length} of {session.ids.length} completed
          </b>
        </div>
        <progress
          aria-label="Confirmed session reviews"
          max={Math.max(1, session.ids.length)}
          value={session.completed.length}
        />
        <div
          role={failure ? "alert" : "status"}
          aria-live="polite"
          className={`revision-message ${failure ? "is-error" : ""}`}
        >
          {message}
        </div>
        {expired || invalidScope ? (
          <p role="status">
            {invalidScope
              ? "Your account or workspace changed."
              : "A new calendar day has started."}{" "}
            Close this session and start the current queue. Saved progress is
            retained.
          </p>
        ) : current ? (
          <>
            <div className="revision-session-heading">
              <span className="eyebrow">
                Problem {session.ids.indexOf(current.problem.id) + 1} of{" "}
                {session.ids.length}
              </span>
              <h2>{current.problem.title}</h2>
              <p>
                {current.problem.topic} <span aria-hidden="true">·</span>{" "}
                {current.problem.difficulty}
                {current.archived && " · Archived personal question"}
              </p>
            </div>
            <div className="revision-recall">
              <h3>Think it through.</h3>
              <p>Explain it aloud, sketch an approach, or practise again.</p>
              <ul>
                <li>What is the core approach?</li>
                <li>Why does this approach work?</li>
                <li>What is the time complexity?</li>
                <li>What are the important edge cases?</li>
              </ul>
            </div>
            <div className="revision-resource-links">
              <Link
                className="button button-outline"
                href={`/problems?problem=${encodeURIComponent(current.problem.id)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open problem <ExternalLink size={14} />
              </Link>
              {current.problem.url && (
                <a
                  className="button button-outline"
                  href={current.problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Practise <ExternalLink size={14} />
                </a>
              )}
              {notes?.loading || !notes ? (
                <span>Checking linked notes…</span>
              ) : notes.error ? (
                <button
                  className="text-button"
                  onClick={() => void notesStore.reload()}
                >
                  Notes unavailable · Retry
                </button>
              ) : (noteIndex.get(current.problem.id)?.length ?? 0) > 0 ? (
                <ReadStudyNotes
                  problemId={current.problem.id}
                  title={current.problem.title}
                  notes={noteIndex.get(current.problem.id) ?? []}
                  newTab
                  showLabel
                />
              ) : (
                <Link
                  className="link-label"
                  href={`/problems?problem=${encodeURIComponent(current.problem.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {workspace?.problemPreferences[current.problem.id]?.notes
                    ? "Open personal notes"
                    : "Add notes in Problems"}{" "}
                  <ArrowRight size={14} />
                </Link>
              )}
            </div>
            <small className="revision-muted">
              Resources open in a new tab. Opening them never records a review.
            </small>
            <div className="revision-confirmation">
              <b>I’ve recalled or practised this problem.</b>
              <p>
                Confirm below to schedule the next review automatically. Current
                interval: {REVIEW_INTERVALS[current.record.step]}{" "}
                {REVIEW_INTERVALS[current.record.step] === 1 ? "day" : "days"};
                the final 30-day interval repeats.
              </p>
            </div>
            {(blocked || needsRefresh) && !saving && (
              <div className="revision-recovery">
                <p>
                  {persistence?.message ??
                    "Refresh to reconcile the latest confirmed state before retrying."}
                </p>
                <button
                  className="button button-outline"
                  disabled={personalBusy}
                  onClick={() => void refresh()}
                >
                  Refresh review queue
                </button>
                {["session", "permission"].includes(
                  persistence?.status ?? "",
                ) && (
                  <Link className="link-label" href="/login?next=%2Frevision">
                    Sign in again
                  </Link>
                )}
              </div>
            )}
          </>
        ) : saving ? (
          <p role="status">Waiting for review confirmation…</p>
        ) : (
          <div className="revision-session-finished">
            <span
              className={`revision-finished-icon ${session.completed.length ? "" : "revision-neutral-icon"}`}
            >
              {session.completed.length ? (
                <Check size={24} />
              ) : (
                <RefreshCcw size={24} />
              )}
            </span>
            <h2>
              {session.completed.length
                ? "A little more remembered."
                : "You’ve reached the end of this session."}
            </h2>
            <p>
              {session.completed.length} confirmed review
              {session.completed.length === 1 ? "" : "s"}.{" "}
              {session.skipped.length
                ? "Skipped problems weren’t recorded as reviewed. Return when you’re ready."
                : "Return to the queue to see the latest schedule."}
            </p>
            <button className="button button-dark" onClick={onClose}>
              Back to workspace <ArrowRight size={16} />
            </button>
          </div>
        )}
        {!expired && !invalidScope && !saving && unavailable.length > 0 && (
          <p className="revision-muted" role="status">
            {unavailable.length} original problem
            {unavailable.length === 1 ? " is" : "s are"} no longer due or
            eligible. The queue has been reconciled; these changes were not
            counted as session completions.
          </p>
        )}
      </div>
      <div className="revision-session-footer">
        {current && !expired && !invalidScope && (
          <div className="dialog-actions revision-session-actions">
            <button
              type="button"
              className="button button-outline"
              disabled={saving}
              onClick={skip}
            >
              Not yet
            </button>
            <button
              type="button"
              className="button button-dark"
              disabled={disabled}
              onClick={() => void complete()}
            >
              <Check size={16} />
              {saving ? "Saving review…" : "I reviewed this"}
            </button>
          </div>
        )}
        <div className="revision-session-bottom">
          <button
            className="text-button"
            disabled={
              saving || !session.skipped.length || expired || invalidScope
            }
            onClick={back}
          >
            <ArrowLeft size={14} /> Back to skipped problem
          </button>
          <button className="text-button" onClick={onClose}>
            Close session
          </button>
        </div>
      </div>
    </Dialog>
  );
}
