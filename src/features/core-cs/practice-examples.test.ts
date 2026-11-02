import { describe, expect, it } from "vitest";
import vm from "node:vm";
import path from "node:path";
import ts from "typescript";
import { DatabaseSync } from "node:sqlite";
import { CORE_ITEMS } from "@/data/core-cs/items";
import { EMPLOYEE_FIXTURE_SQL } from "@/data/core-cs/examples";
import * as snippets from "@/data/core-cs/practice-examples";

function checkedJavascript(source: string) {
  const filename = path.resolve(".cache/core-cs-example-virtual.ts");
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    types: [],
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, version, onError, newFile) =>
    file === filename
      ? ts.createSourceFile(file, source, version, true)
      : original(file, version, onError, newFile);
  expect(
    ts
      .getPreEmitDiagnostics(ts.createProgram([filename], options, host))
      .map((issue) => ts.flattenDiagnosticMessageText(issue.messageText, "\n")),
  ).toEqual([]);
  return ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  }).outputText;
}
function execute(source: string, expression: string) {
  return JSON.parse(
    vm.runInNewContext(
      `${source}\nJSON.stringify(${expression})`,
      { TextDecoder, TextEncoder },
      { timeout: 1000 },
    ),
  );
}

describe("expanded original teaching examples", () => {
  it.each([
    ["ENCAPSULATION_TYPESCRIPT", "reservations", [true, false, 0]],
    ["POLYMORPHISM_TYPESCRIPT", "replies", ["Hello, Mira", "Hi, Mira"]],
    ["SUBSTITUTION_TYPESCRIPT", "area", 75],
    ["OVERLOAD_TYPESCRIPT", "descriptions", ["text:hi", "number:7"]],
    ["FRAMING_TYPESCRIPT", "messages", ["hello"]],
  ] as const)(
    "strictly checks and executes %s using the stated ES2022 environment",
    (name, expression, expected) => {
      const source = snippets[name];
      expect(
        CORE_ITEMS.some((item) =>
          item.workedExamples.some((example) =>
            example.markdown.includes(source),
          ),
        ),
      ).toBe(true);
      expect(execute(checkedJavascript(source), expression)).toEqual(expected);
    },
  );
  it("checks split/coalesced/empty/multibyte framing and rejects malformed input", () => {
    const js = checkedJavascript(snippets.FRAMING_TYPESCRIPT);
    expect(
      execute(js, "decodeFrames([new Uint8Array([0,0,0,1,65,0,0,0,1,66])])"),
    ).toEqual(["A", "B"]);
    expect(
      execute(
        js,
        "decodeFrames([new Uint8Array([0,0,0,0,0,0,0,2,195]),new Uint8Array([169])])",
      ),
    ).toEqual(["", "é"]);
    expect(execute(js, "decodeFrames([])")).toEqual([]);
    for (const expression of [
      "decodeFrames([new Uint8Array([0,0,0])])",
      "decodeFrames([new Uint8Array([0,0,0,2,65])])",
      "decodeFrames([new Uint8Array([0,0,4,1])])",
      "decodeFrames([new Uint8Array([0,0,0,1,255])])",
    ])
      expect(() => execute(js, expression)).toThrow();
  });
  it("protects the seat invariant against invalid initial counts", () => {
    const js = checkedJavascript(snippets.ENCAPSULATION_TYPESCRIPT);
    for (const value of ["-1", "1.5", "NaN", "Infinity"])
      expect(() => execute(js, `new SeatPool(${value})`)).toThrow();
  });
  it("executes the portable SQL query subset with NULLs, duplicates, ties and empty sets", () => {
    const db = new DatabaseSync(":memory:");
    const rows = (query: string) =>
      db
        .prepare(query)
        .all()
        .map((row) => ({ ...row }));
    try {
      db.exec("PRAGMA foreign_keys = ON");
      db.exec(EMPLOYEE_FIXTURE_SQL);
      expect(rows(snippets.NULL_EMPLOYEES_SQL)).toEqual([
        { id: 4, name: "Kabir" },
      ]);
      expect(rows(snippets.GROUP_FILTER_SQL)).toEqual([
        {
          department_id: 10,
          headcount: 2,
          known_salaries: 2,
          average_salary: 60000,
        },
      ]);
      expect(rows(snippets.EMPTY_DEPARTMENTS_SQL)).toEqual([
        { id: 30, name: "Research" },
      ]);
      expect(
        rows(
          "SELECT id FROM departments WHERE id NOT IN (SELECT department_id FROM employees)",
        ),
      ).toEqual([]);
      expect(rows(snippets.SECOND_SALARY_SQL)).toEqual([
        { name: "Kabir", salary: 50000 },
      ]);
      db.exec("INSERT INTO employees VALUES (5, 'Noor', 20, 50000)");
      expect(rows(snippets.SECOND_SALARY_SQL)).toEqual([
        { name: "Kabir", salary: 50000 },
        { name: "Noor", salary: 50000 },
      ]);
      db.exec("DELETE FROM employees WHERE salary <> 60000 OR salary IS NULL");
      expect(rows(snippets.SECOND_SALARY_SQL)).toEqual([]);
      db.exec("DELETE FROM employees");
      expect(rows(snippets.EMPTY_DEPARTMENTS_SQL)).toHaveLength(3);
      expect(rows(snippets.GROUP_FILTER_SQL)).toEqual([]);
      expect(
        rows("SELECT COUNT(*) AS n, AVG(salary) AS average FROM employees"),
      ).toEqual([{ n: 0, average: null }]);
    } finally {
      db.close();
    }
  });
});
