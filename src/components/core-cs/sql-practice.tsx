"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState } from "react";
import { useWorkspace } from "@/hooks/use-workspace";
import { SQL_PRACTICE_FIXTURE } from "@/data/core-cs/sql-fixture";
import {
  canCompareSql,
  emptySqlAttempt,
  MAX_SQL_DRAFT,
  MAX_SQL_PREDICTION,
  sqlAttemptReducer,
  type SqlAttemptExercise,
  type SqlExercise,
} from "@/features/core-cs/sql-model";
import { MarkdownView } from "@/components/notes/markdown-view";
import { SqlDataTable } from "./sql-data-table";

export function SqlPractice({
  exercise,
  adjacent,
}: {
  exercise: SqlAttemptExercise;
  adjacent: { previous: string | null; next: string | null };
}) {
  const { scopeVersion, workspace } = useWorkspace();
  return (
    <ScopedSqlPractice
      key={`${scopeVersion}:${workspace?.mode ?? "unavailable"}:${exercise.id}`}
      exercise={exercise}
      adjacent={adjacent}
      demo={workspace?.mode === "demo"}
    />
  );
}

function ScopedSqlPractice({
  exercise,
  adjacent,
  demo,
}: {
  exercise: SqlAttemptExercise;
  adjacent: { previous: string | null; next: string | null };
  demo: boolean;
}) {
  const [attempt, dispatch] = useReducer(
    sqlAttemptReducer,
    undefined,
    emptySqlAttempt,
  );
  const [reference, setReference] = useState<SqlExercise | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const comparison = useRef<HTMLHeadingElement>(null);
  const live = useRef(true);
  const request = useRef(0);
  const pending = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    if (attempt.comparing) comparison.current?.focus();
  }, [attempt.comparing]);

  async function compare() {
    if (!canCompareSql(attempt)) {
      setError(
        "Write a query or predict the rows before comparing. Your attempt is not executed or graded.",
      );
      input.current?.focus();
      return;
    }
    if (pending.current) return;
    setError("");
    if (reference) {
      dispatch({ type: "compare" });
      return;
    }
    pending.current = true;
    setLoading(true);
    const operation = ++request.current;
    try {
      // Import trusted public reference material only; never send the student's text.
      const { SQL_EXERCISES } = await import("@/data/core-cs/sql-exercises");
      const result = SQL_EXERCISES.find(
        (entry) => entry.id === exercise.id && entry.itemId === exercise.itemId,
      );
      if (!result) throw new Error("Reference unavailable");
      if (live.current && request.current === operation) {
        setReference(result);
        dispatch({ type: "compare" });
      }
    } catch {
      if (live.current && request.current === operation)
        setError(
          "The reference could not load. Your draft is still here; retry comparison when available.",
        );
    } finally {
      if (live.current && request.current === operation) {
        pending.current = false;
        setLoading(false);
      }
    }
  }
  function reset() {
    request.current++;
    pending.current = false;
    setLoading(false);
    setError("");
    setReference(null);
    dispatch({ type: "reset" });
    input.current?.focus();
  }
  return (
    <>
      <Link href="/core-cs/sql/practice" className="core-back-link">
        All SQL exercises
      </Link>
      <header className="core-page-head">
        <h1>SQL practice</h1>
        <p>Write, predict, then compare your reasoning.</p>
      </header>
      <p className="core-sql-boundary">
        Manual practice. Your SQL is never executed or graded. Drafts stay in
        this session and clear on refresh, navigation or an account/workspace
        change.{demo && " Demo workspace; no personal progress is recorded."}
      </p>
      <div className="core-sql-layout">
        <section
          className="core-sql-problem"
          aria-labelledby="sql-exercise-title"
        >
          <h2 id="sql-exercise-title">{exercise.title}</h2>
          <div className="core-item-meta">
            <span>PostgreSQL 17</span>
            <span>{exercise.level}</span>
            <span>Practice mode</span>
          </div>
          <p>{exercise.statement}</p>
          <h3>Required output</h3>
          <p>
            Columns: <code>{exercise.columns.join(", ")}</code>
          </p>
          <p>{exercise.ordering}</p>
          <ul>
            {exercise.assumptions.map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
          <section aria-labelledby="sql-schema-title">
            <h3 id="sql-schema-title">Schema and sample data</h3>
            <p>
              Original synthetic teaching data, not application records. NULL
              means missing information.
            </p>
            {SQL_PRACTICE_FIXTURE.tables.map((table) => (
              <div className="core-sql-fixture" key={table.name}>
                <h4>{table.name}</h4>
                <dl className="core-sql-schema">
                  {table.columns.map((column) => (
                    <div key={column.name}>
                      <dt>
                        <code>{column.name}</code>
                      </dt>
                      <dd>{column.definition}</dd>
                    </div>
                  ))}
                </dl>
                <SqlDataTable
                  caption={`${table.name} sample input`}
                  columns={table.columns.map((column) => column.name)}
                  rows={table.rows}
                />
              </div>
            ))}
          </section>
          <Link
            href={`/core-cs/sql/${exercise.slug}`}
            className="core-text-link"
          >
            Read the lesson (Learn mode)
          </Link>
        </section>
        <section
          className="core-sql-workspace panel"
          aria-labelledby="sql-attempt-title"
        >
          <h2 id="sql-attempt-title">Your approach</h2>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void compare();
            }}
          >
            <label className="core-sql-field" htmlFor="sql-query">
              Your SQL query
            </label>
            <textarea
              id="sql-query"
              ref={input}
              className="core-sql-input"
              spellCheck={false}
              rows={10}
              maxLength={MAX_SQL_DRAFT}
              value={attempt.query}
              placeholder={"SELECT ...\nFROM ...\nWHERE ...;"}
              aria-describedby="sql-query-help sql-attempt-error"
              aria-invalid={!!error && !canCompareSql(attempt)}
              onChange={(event) => {
                dispatch({ type: "query", value: event.target.value });
                setError("");
              }}
            />
            <p id="sql-query-help" className="core-editorial-note">
              Up to 10,000 characters. Tab moves to the next control; there is
              no execution shortcut.
            </p>
            <label className="core-sql-field" htmlFor="sql-prediction">
              Predict the result (optional)
            </label>
            <textarea
              id="sql-prediction"
              className="core-sql-prediction"
              rows={3}
              maxLength={MAX_SQL_PREDICTION}
              value={attempt.prediction}
              placeholder="Columns and rows you expect, and why."
              onChange={(event) => {
                dispatch({ type: "prediction", value: event.target.value });
                setError("");
              }}
            />
            <p className="core-editorial-note">
              Up to 5,000 characters. A prediction alone is enough to compare.
            </p>
            <p
              id="sql-attempt-error"
              className="form-error core-sql-error"
              role={error ? "alert" : undefined}
            >
              {error}
            </p>
            <div className="core-sql-actions">
              <button
                type="submit"
                className="button button-dark"
                disabled={loading}
              >
                {loading ? "Loading reference…" : "Compare with reference"}
              </button>
              <button type="button" className="core-text-link" onClick={reset}>
                Reset exercise
              </button>
            </div>
            <p role="status" className="core-editorial-note">
              {loading
                ? "Loading the authored reference. Your attempt is not sent."
                : "Reference results describe the authored query, not your query."}
            </p>
          </form>
          {attempt.comparing && reference && (
            <section
              className="core-sql-comparison"
              aria-labelledby="sql-comparison-title"
            >
              <h2 id="sql-comparison-title" ref={comparison} tabIndex={-1}>
                Reference solution
              </h2>
              <p>
                Compare your approach. Different SQL can be equivalent; this
                screen does not judge correctness.
              </p>
              <MarkdownView
                markdown={`\`\`\`sql\n${reference.referenceSql}\n\`\`\``}
                anchorPrefix={`sql-${exercise.slug}-reference-`}
              />
              <h3>Expected output</h3>
              <p>For the reference query and this sample dataset.</p>
              <SqlDataTable
                caption="Expected reference output"
                columns={reference.columns}
                rows={reference.expectedRows}
              />
              <h3>Why it works</h3>
              <ol>
                {reference.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <h3>Common mistakes and edge cases</h3>
              <ul>
                {reference.edgeCases.map((edge) => (
                  <li key={edge}>{edge}</li>
                ))}
              </ul>
              <button
                className="button button-outline"
                type="button"
                onClick={() => {
                  dispatch({ type: "edit" });
                  input.current?.focus();
                }}
              >
                Edit attempt
              </button>
              <p className="core-editorial-note">
                Learning preview. Independent technical review pending; the
                related lesson lists sources and caveats.
              </p>
            </section>
          )}
        </section>
      </div>
      <nav className="core-sql-next" aria-label="SQL practice navigation">
        {adjacent.previous && (
          <Link className="core-text-link" href={adjacent.previous}>
            Previous exercise
          </Link>
        )}
        {adjacent.next && (
          <Link className="core-text-link" href={adjacent.next}>
            Next exercise
          </Link>
        )}
        <Link href="/core-cs/sql" className="core-text-link">
          Back to SQL learning
        </Link>
      </nav>
    </>
  );
}
