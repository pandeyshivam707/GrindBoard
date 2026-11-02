"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState, type Dispatch } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { CoreStudyItem } from "@/features/core-cs/model";
import type { RecallQuestion } from "@/features/core-cs/recall-selection";
import {
  RECALL_RATINGS,
  recallReducer,
  recallSummary,
  startRecall,
  type RecallAction,
  type RecallSession,
} from "@/features/core-cs/recall-session";
import { StudyContent } from "./study-content";

interface SessionProps {
  questions: readonly RecallQuestion[];
  mode: "fresh" | "demo";
  onClose: () => void;
}
export function RecallDialog({ questions, mode, onClose }: SessionProps) {
  const [session, dispatch] = useReducer(
    recallReducer,
    questions.map((question) => question.id),
    startRecall,
  );
  const question = questions.find((entry) => entry.id === session.currentId);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Core CS recall"
      description="Think before revealing. Scratch answers and self-assessments are temporary; nothing is saved."
      className="core-cs core-recall-session"
    >
      {question ? (
        <RecallTurn
          key={question.id}
          question={question}
          questions={questions}
          mode={mode}
          session={session}
          dispatch={dispatch}
          onClose={onClose}
        />
      ) : (
        <RecallFinished
          questions={questions}
          session={session}
          dispatch={dispatch}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

type RevealState =
  | { status: "idle" | "loading" | "error" }
  | { status: "ready"; item: CoreStudyItem };
interface StateProps {
  session: RecallSession;
  dispatch: Dispatch<RecallAction>;
  onClose: () => void;
}

function RecallTurn({
  question,
  questions,
  mode,
  session,
  dispatch,
  onClose,
}: StateProps & SessionProps & { question: RecallQuestion }) {
  const [answer, setAnswer] = useState<RevealState>({ status: "idle" });
  const pending = useRef(false);
  const mounted = useRef(true);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    if (session.stage === "compare") {
      const answerHeading =
        body.current?.querySelector<HTMLElement>(".core-answer h2");
      answerHeading?.focus({ preventScroll: true });
      if (body.current && answerHeading)
        body.current.scrollTop =
          answerHeading.getBoundingClientRect().top -
          body.current.getBoundingClientRect().top -
          16;
    } else heading.current?.focus({ preventScroll: true });
  }, [session.stage]);
  async function reveal() {
    if (pending.current || answer.status === "ready") return;
    pending.current = true;
    setAnswer({ status: "loading" });
    try {
      // Load only public authored material. No answer is mounted before explicit reveal.
      const { CORE_ITEMS } = await import("@/data/core-cs/items");
      const item = CORE_ITEMS.find(
        (entry) => entry.id === question.id && entry.status === "published",
      );
      if (!item) throw new Error("Explanation unavailable");
      if (mounted.current) {
        setAnswer({ status: "ready", item });
        dispatch({ type: "revealed", id: question.id });
      }
    } catch {
      if (mounted.current) setAnswer({ status: "error" });
    } finally {
      if (mounted.current) pending.current = false;
    }
  }
  const comparing = answer.status === "ready" && session.stage === "compare";
  return (
    <>
      <div className="core-recall-body" ref={body}>
        <div className="core-recall-progress">
          <span>
            {mode === "demo" ? "Demo practice" : "Session-only practice"}
          </span>
          <span>
            {recallSummary(session).assessed} of {questions.length}{" "}
            self-assessed
          </span>
        </div>
        <div className="core-recall-question">
          <p>
            Question{" "}
            {questions.findIndex((entry) => entry.id === question.id) + 1} of{" "}
            {questions.length}
          </p>
          <h2 ref={heading} tabIndex={-1}>
            {question.title}
          </h2>
          <div className="core-item-meta">
            <span>{question.subjectTitle}</span>
            <span>{question.topicTitle}</span>
            <span>{question.level}</span>
          </div>
          <p className="core-recall-prompt">{question.prompt}</p>
        </div>
        {comparing ? (
          <>
            <p className="core-recall-compare-note">
              Compare with your own explanation. Check the assumptions, not just
              familiar words.
            </p>
            {session.scratch[question.id] && (
              <details className="core-recall-draft">
                <summary>Your scratch answer</summary>
                <p>{session.scratch[question.id]}</p>
              </details>
            )}
            <div className="core-article-content">
              <StudyContent
                item={answer.item}
                prefix={`recall-${question.subject}-${question.slug}-`}
              />
            </div>
          </>
        ) : (
          <>
            <section
              className="core-recall-think"
              aria-labelledby="recall-think-title"
            >
              <h3 id="recall-think-title">Think it through.</h3>
              <ul>
                <li>What is the central idea, in your own words?</li>
                <li>Can you trace a concrete example?</li>
                <li>Where do the assumptions or edge cases matter?</li>
              </ul>
            </section>
            <label className="core-recall-scratch">
              <span>Your answer (optional)</span>
              <textarea
                maxLength={5000}
                rows={5}
                value={session.scratch[question.id] ?? ""}
                onChange={(event) =>
                  dispatch({
                    type: "scratch",
                    id: question.id,
                    value: event.target.value,
                  })
                }
                placeholder="Explain aloud, or jot down your reasoning here."
              />
              <small>
                Up to 5,000 characters. Cleared when this session ends.
              </small>
            </label>
            {answer.status === "error" && (
              <p role="alert">
                The explanation could not load. Retry the reveal or skip; no
                assessment has been recorded.
              </p>
            )}
            <p role="status">
              {answer.status === "loading"
                ? "Loading public learning material."
                : ""}
            </p>
          </>
        )}
      </div>
      <footer className="core-recall-footer">
        {comparing && (
          <fieldset className="core-recall-ratings">
            <legend>How well did you explain it? (self-assessment)</legend>
            <div>
              {RECALL_RATINGS.map((rating) => (
                <label key={rating}>
                  <input
                    type="radio"
                    name="recall-rating"
                    value={rating}
                    checked={session.ratings[question.id] === rating}
                    onChange={() =>
                      dispatch({ type: "rate", id: question.id, rating })
                    }
                  />
                  <span>{rating}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="core-recall-action-row">
          <button
            className="button button-outline"
            type="button"
            onClick={(event) => {
              if (event.detail < 2) dispatch({ type: "skip", id: question.id });
            }}
          >
            Skip
          </button>
          {comparing ? (
            <button
              className="button button-dark"
              type="button"
              disabled={!session.ratings[question.id]}
              onClick={(event) => {
                if (event.detail < 2)
                  dispatch({ type: "next", id: question.id });
              }}
            >
              Next question
            </button>
          ) : (
            <button
              type="button"
              className="button button-dark"
              disabled={answer.status === "loading"}
              onClick={(event) => {
                if (event.detail < 2) void reveal();
              }}
            >
              {answer.status === "loading"
                ? "Loading explanation…"
                : answer.status === "error"
                  ? "Retry reveal"
                  : "Reveal explanation"}
            </button>
          )}
        </div>
        <SessionBottom onClose={onClose} />
      </footer>
    </>
  );
}

function RecallFinished({
  questions,
  session,
  dispatch,
  onClose,
}: StateProps & { questions: readonly RecallQuestion[] }) {
  const summary = recallSummary(session);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <div className="core-recall-body">
        <section
          className="core-recall-summary"
          aria-labelledby="recall-summary-title"
        >
          <h2 id="recall-summary-title" ref={heading} tabIndex={-1}>
            Session summary
          </h2>
          <p>
            These are self-reported ratings from this session, not scores or
            saved progress.
          </p>
          <dl className="core-recall-counts">
            <div>
              <dt>Distinct items attempted</dt>
              <dd>{summary.attempted}</dd>
            </div>
            <div>
              <dt>Self-assessed</dt>
              <dd>{summary.assessed}</dd>
            </div>
            {summary.counts.map(({ rating, count }) => (
              <div key={rating}>
                <dt>{rating}</dt>
                <dd>{count}</dd>
              </div>
            ))}
            <div>
              <dt>Skipped, unassessed</dt>
              <dd>{summary.skipped.length}</dd>
            </div>
          </dl>
          <p className="core-editorial-note">
            “Attempted” means you wrote a non-empty scratch answer or revealed
            an explanation. It is not proof of mastery.
          </p>
          {!!summary.skipped.length && (
            <>
              <h3>Skipped questions</h3>
              <ul>
                {questions
                  .filter((entry) => summary.skipped.includes(entry.id))
                  .map((entry) => (
                    <li key={entry.id}>{entry.title}</li>
                  ))}
              </ul>
            </>
          )}
          <h3>Review an explanation</h3>
          <ul className="core-recall-explanation-links">
            {questions.map((entry) => (
              <li key={entry.id}>
                <Link
                  className="core-text-link"
                  href={`/core-cs/${entry.subject}/${entry.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {entry.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <footer className="core-recall-footer">
        <div className="core-recall-entry-actions">
          {!!summary.skipped.length && (
            <button
              className="button button-outline"
              type="button"
              onClick={() => dispatch({ type: "revisit" })}
            >
              Return to skipped
            </button>
          )}
          <button
            className="button button-dark"
            type="button"
            onClick={() => dispatch({ type: "reset" })}
          >
            Start another session
          </button>
          <Link className="core-text-link" href="/core-cs">
            Return to Core CS
          </Link>
        </div>
        <SessionBottom onClose={onClose} />
      </footer>
    </>
  );
}

function SessionBottom({ onClose }: { onClose: () => void }) {
  return (
    <div className="core-recall-bottom">
      <span>Nothing is saved between sessions.</span>
      <button className="core-text-link" type="button" onClick={onClose}>
        Close without saving
      </button>
    </div>
  );
}
