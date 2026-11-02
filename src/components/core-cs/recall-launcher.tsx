"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useWorkspace } from "@/hooks/use-workspace";
import {
  recallHref,
  type RecallSelection,
} from "@/features/core-cs/recall-selection";
import { RecallDialog } from "./recall-dialog";

interface Props {
  selection: RecallSelection;
  subjects: { id: string; title: string; description: string; count: number }[];
}
export function RecallLauncher(props: Props) {
  const { scopeVersion, workspace } = useWorkspace();
  // Remounting discards all private component memory at every account/mode boundary.
  return (
    <ScopedLauncher
      key={`${scopeVersion}:${workspace?.mode ?? "unavailable"}`}
      {...props}
      mode={workspace?.mode}
    />
  );
}

function ScopedLauncher({
  selection,
  subjects,
  mode,
}: Props & { mode: "fresh" | "demo" | undefined }) {
  const [active, setActive] = useState(false);
  const startButton = useRef<HTMLButtonElement>(null);
  const close = () => {
    setActive(false);
    requestAnimationFrame(() => startButton.current?.focus());
  };
  return (
    <>
      <Link href="/core-cs" className="core-back-link">
        All Core CS subjects
      </Link>
      <header className="core-page-head">
        <h1>Core CS recall</h1>
        <p>Explain it first. Then compare your understanding.</p>
      </header>
      {selection.kind === "ready" ? (
        <section
          className="core-recall-ready panel"
          aria-labelledby="recall-ready-title"
        >
          <h2 id="recall-ready-title">{selection.label}</h2>
          <p>
            {selection.questions.length}{" "}
            {selection.questions.length === 1 ? "question" : "questions"}.
            Think, reveal the explanation, then assess your own answer.
          </p>
          <ol className="core-recall-preview">
            {selection.questions.map((question) => (
              <li key={question.id}>{question.title}</li>
            ))}
          </ol>
          <p>
            Scratch answers and ratings stay in this session only. Closing,
            refreshing, signing out or changing workspace clears them.
          </p>
          <div className="core-recall-entry-actions">
            <button
              type="button"
              ref={startButton}
              className="button button-dark"
              disabled={!mode}
              onClick={() => setActive(true)}
            >
              Start recall
            </button>
            <Link className="core-text-link" href={recallHref()}>
              Choose another subject
            </Link>
          </div>
          {mode === "demo" && (
            <p className="core-editorial-note">
              Demo workspace. These temporary ratings are not personal
              achievements.
            </p>
          )}
          <p className="core-editorial-note">
            Self-assessment is not grading. It never changes DSA progress or the
            Revision schedule.
          </p>
        </section>
      ) : (
        <>
          {selection.kind === "invalid" && (
            <p className="core-recall-notice" role="status">
              {selection.message}
            </p>
          )}
          <section
            className="core-subject-index panel"
            aria-labelledby="recall-choose-title"
          >
            <div className="core-section-intro">
              <h2 id="recall-choose-title">Choose a subject</h2>
              <p>
                Up to five published questions. Answers stay hidden until you
                reveal them.
              </p>
            </div>
            <ul>
              {subjects
                .filter((subject) => subject.count)
                .map((subject) => (
                  <li key={subject.id}>
                    <Link
                      className="core-recall-subject"
                      href={recallHref(subject.id)}
                    >
                      <span>
                        <strong>{subject.title}</strong>
                        <span>{subject.description}</span>
                      </span>
                      <span>{Math.min(subject.count, 5)} questions</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
          <p className="core-context-note">
            No saved recall history in this stage. Use this space to find gaps,
            not collect completion points.
          </p>
        </>
      )}
      {active && selection.kind === "ready" && mode && (
        <RecallDialog
          questions={selection.questions}
          mode={mode}
          onClose={close}
        />
      )}
    </>
  );
}
