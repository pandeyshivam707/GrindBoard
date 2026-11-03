import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CORE_ITEMS } from "@/data/core-cs/items";
import { SQL_EXERCISES } from "@/data/core-cs/sql-exercises";
import { SQL_PRACTICE_FIXTURE } from "@/data/core-cs/sql-fixture";
import { SqlDataTable } from "@/components/core-cs/sql-data-table";
import {
  publishedSqlExercises,
  resolveSqlExercise,
  sqlAttemptExercise,
  sqlPracticeHref,
  validateSqlExercises,
} from "./sql-catalog";
import {
  canCompareSql,
  emptySqlAttempt,
  MAX_SQL_DRAFT,
  MAX_SQL_PREDICTION,
  sqlAttemptReducer,
  sqlExerciseSchema,
  sqlTableSchema,
} from "./sql-model";

describe("SQL practice publishing and shared references", () => {
  it("maps exactly five stable exercises to existing SQL lessons in editorial order", () => {
    expect(validateSqlExercises(SQL_EXERCISES, CORE_ITEMS)).toEqual([]);
    const entries = publishedSqlExercises();
    expect(entries.map(({ exercise }) => exercise.slug)).toEqual([
      "left-join-counts",
      "null-comparisons",
      "group-by-having",
      "exists-not-exists",
      "salary-ranking",
    ]);
    for (const { exercise, item } of entries) {
      expect(exercise.id).toBe(`sql-practice:${item.slug}`);
      expect(exercise.itemId).toBe(item.id);
      expect(
        item.workedExamples.some((example) =>
          example.markdown.includes(exercise.referenceSql),
        ),
      ).toBe(true);
      expect(resolveSqlExercise(exercise.slug)?.item.id).toBe(item.id);
      expect(sqlPracticeHref(exercise.slug)).toBe(
        `/core-cs/sql/practice/${item.slug}`,
      );
      expect(item.editorial).toMatchObject({
        status: "review-pending",
        reviewer: null,
        reviewedOn: null,
      });
    }
  });
  it("inherits publication status, rejects malformed deep links and sorts without changing data", () => {
    const items = structuredClone(CORE_ITEMS).reverse();
    items.find((item) => item.id === "core:sql:left-join-counts")!.status =
      "draft";
    expect(publishedSqlExercises(items)).toHaveLength(4);
    expect(resolveSqlExercise("left-join-counts", items)).toBeUndefined();
    for (const slug of [
      "../salary-ranking",
      "Salary-Ranking",
      "not-published",
      "core:sql:left-join-counts",
      "process-thread",
    ])
      expect(resolveSqlExercise(slug)).toBeUndefined();
    expect(publishedSqlExercises(items)[0].exercise.slug).toBe(
      "null-comparisons",
    );
    expect(publishedSqlExercises([])).toEqual([]);
    expect(sqlPracticeHref()).toBe("/core-cs/sql/practice");
  });
  it("validates uniqueness, lesson membership, row widths and substantive reference content", () => {
    expect(
      validateSqlExercises(
        [...SQL_EXERCISES, SQL_EXERCISES[0]],
        CORE_ITEMS,
      ).join(" "),
    ).toMatch(/Duplicate SQL exercise/);
    const examples = structuredClone(SQL_EXERCISES);
    examples[0].itemId = "core:os:process-thread";
    examples[0].referenceSql = "SELECT made_up";
    expect(validateSqlExercises(examples, CORE_ITEMS).join(" ")).toMatch(
      /invalid SQL lesson reference/,
    );
    expect(validateSqlExercises(examples, CORE_ITEMS).join(" ")).toMatch(
      /differs from its lesson/,
    );
    expect(
      sqlExerciseSchema.safeParse({ ...SQL_EXERCISES[0], expectedRows: [[1]] })
        .success,
    ).toBe(false);
    expect(
      sqlExerciseSchema.safeParse({ ...SQL_EXERCISES[0], datasetId: "unknown" })
        .success,
    ).toBe(false);
    expect(
      sqlTableSchema.safeParse({
        name: "t",
        columns: [{ name: "id", definition: "int" }],
        rows: [[1, 2]],
      }).success,
    ).toBe(false);
  });
  it("passes only prompt material to the mounted attempt, not reference answers or rubrics", () => {
    for (const { exercise, item } of publishedSqlExercises()) {
      const prompt = sqlAttemptExercise(exercise, item);
      expect(Object.keys(prompt).sort()).toEqual([
        "assumptions",
        "columns",
        "datasetId",
        "id",
        "itemId",
        "level",
        "ordering",
        "slug",
        "statement",
        "title",
      ]);
      expect(JSON.stringify(prompt)).not.toContain(exercise.referenceSql);
    }
  });
  it("checks every displayed cell and exact reference output against the portable SQL subset", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA foreign_keys=ON");
      db.exec(SQL_PRACTICE_FIXTURE.setupSql);
      for (const table of SQL_PRACTICE_FIXTURE.tables) {
        expect(sqlTableSchema.safeParse(table).success).toBe(true);
        const statement = db.prepare(`SELECT * FROM ${table.name} ORDER BY id`);
        expect(statement.columns().map((column) => column.name)).toEqual(
          table.columns.map((column) => column.name),
        );
        expect(
          statement
            .all()
            .map((row) => table.columns.map((column) => row[column.name])),
        ).toEqual(table.rows);
      }
      for (const exercise of SQL_EXERCISES) {
        const statement = db.prepare(exercise.referenceSql);
        expect(statement.columns().map((column) => column.name)).toEqual(
          exercise.columns,
        );
        expect(
          statement
            .all()
            .map((row) => exercise.columns.map((column) => row[column])),
        ).toEqual(exercise.expectedRows);
      }
    } finally {
      db.close();
    }
  });
  it("renders semantic tables with escaped values and an explicit NULL, never arbitrary HTML", () => {
    const html = renderToStaticMarkup(
      createElement(SqlDataTable, {
        caption: "Synthetic input",
        columns: ["id", "value"],
        rows: [
          [1, null],
          [2, "<script>bad()</script>"],
        ],
      }),
    );
    expect(html).toContain("<caption>Synthetic input</caption>");
    expect(html).toContain('scope="col"');
    expect(html).toContain("NULL");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("ephemeral manual SQL attempts", () => {
  it("requires a query or prediction, explicitly reveals and hides without grading", () => {
    let attempt = emptySqlAttempt();
    expect(canCompareSql(attempt)).toBe(false);
    expect(sqlAttemptReducer(attempt, { type: "compare" })).toBe(attempt);
    attempt = sqlAttemptReducer(attempt, {
      type: "prediction",
      value: "Three departments, including the empty one",
    });
    expect(attempt.comparing).toBe(false);
    attempt = sqlAttemptReducer(attempt, { type: "compare" });
    expect(attempt.comparing).toBe(true);
    expect(sqlAttemptReducer(attempt, { type: "edit" })).toEqual({
      ...attempt,
      comparing: false,
    });
  });
  it("bounds query and prediction, preserves drafts across compare/edit and clears all on reset", () => {
    let attempt = sqlAttemptReducer(emptySqlAttempt(), {
      type: "query",
      value: "x".repeat(12000),
    });
    attempt = sqlAttemptReducer(attempt, {
      type: "prediction",
      value: "y".repeat(6000),
    });
    expect(attempt.query).toHaveLength(MAX_SQL_DRAFT);
    expect(attempt.prediction).toHaveLength(MAX_SQL_PREDICTION);
    const compare = sqlAttemptReducer(attempt, { type: "compare" });
    expect(sqlAttemptReducer(compare, { type: "edit" })).toEqual(attempt);
    expect(sqlAttemptReducer(compare, { type: "reset" })).toEqual(
      emptySqlAttempt(),
    );
    expect(
      canCompareSql({ query: " \n", prediction: "\t", comparing: false }),
    ).toBe(false);
  });
});
