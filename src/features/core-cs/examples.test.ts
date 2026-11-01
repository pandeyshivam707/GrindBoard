import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import vm from "node:vm";
import ts from "typescript";
import path from "node:path";
import {
  DEPARTMENT_COUNTS,
  DEPARTMENT_COUNTS_SQL,
  EMPLOYEE_FIXTURE_SQL,
  NOTIFIER_TYPESCRIPT,
} from "@/data/core-cs/examples";

describe("original teaching examples (not a browser SQL runner)", () => {
  it("executes the portable LEFT JOIN subset in in-memory SQLite with NULL/empty/duplicate cases", () => {
    const db = new DatabaseSync(":memory:");
    const query = () =>
      db
        .prepare(DEPARTMENT_COUNTS_SQL)
        .all()
        .map((row) => ({ ...row }));
    try {
      db.exec("PRAGMA foreign_keys = ON");
      db.exec(EMPLOYEE_FIXTURE_SQL);
      expect(query()).toEqual(DEPARTMENT_COUNTS);
      expect(
        db
          .prepare("SELECT name FROM employees WHERE department_id IS NULL")
          .all()
          .map((row) => row.name),
      ).toEqual(["Kabir"]);
      expect(
        db
          .prepare("SELECT name FROM employees WHERE department_id = NULL")
          .all(),
      ).toEqual([]);
      expect(
        db
          .prepare(
            "SELECT COUNT(*) AS n, COUNT(e.id) AS ids, COUNT(e.salary) AS salaries FROM departments d LEFT JOIN employees e ON e.department_id=d.id WHERE d.id=30",
          )
          .get(),
      ).toMatchObject({ n: 1, ids: 0, salaries: 0 });
      expect(
        db
          .prepare(
            "SELECT COUNT(e.id) AS ids, COUNT(e.salary) AS salaries FROM departments d LEFT JOIN employees e ON e.department_id=d.id WHERE d.id=20",
          )
          .get(),
      ).toMatchObject({ ids: 1, salaries: 0 });
      db.exec("INSERT INTO departments VALUES (40, 'Engineering')");
      expect(query()).toEqual([
        ...DEPARTMENT_COUNTS,
        { id: 40, name: "Engineering", employee_count: 0 },
      ]);
      db.exec("INSERT INTO employees VALUES (5, 'Riya', 10, NULL)");
      expect(query()[0].employee_count).toBe(3);
      db.exec("DELETE FROM employees");
      expect(query().map((row) => row.employee_count)).toEqual([0, 0, 0, 0]);
    } finally {
      db.close();
    }
  });
  it("strictly typechecks and executes the stated TypeScript example without real sending", () => {
    const filename = path.resolve(".cache/core-cs-notifier-virtual.ts");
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
    const getSourceFile = host.getSourceFile.bind(host);
    host.getSourceFile = (file, languageVersion, onError, newFile) =>
      file === filename
        ? ts.createSourceFile(file, NOTIFIER_TYPESCRIPT, languageVersion, true)
        : getSourceFile(file, languageVersion, onError, newFile);
    expect(
      ts
        .getPreEmitDiagnostics(ts.createProgram([filename], options, host))
        .map((issue) =>
          ts.flattenDiagnosticMessageText(issue.messageText, "\n"),
        ),
    ).toEqual([]);
    const js = ts.transpileModule(NOTIFIER_TYPESCRIPT, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    }).outputText;
    expect(
      vm.runInNewContext(
        `${js}\nJSON.stringify(recorded)`,
        Object.create(null),
        { timeout: 1000 },
      ),
    ).toBe(JSON.stringify(["Review processes and threads"]));
  });
});
