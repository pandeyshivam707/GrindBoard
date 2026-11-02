// Isolated verification of trusted repository teaching snippets, NOT a query runner.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
import ts from "typescript";
import { localSql } from "../support/local-database.mjs";

// Compile only this checked-in, import-free constants module; no emitted files.
const source = readFileSync(
  new URL("../../src/data/core-cs/examples.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const constants = {};
vm.runInNewContext(compiled, { exports: constants }, { timeout: 1000 });
const {
  EMPLOYEE_FIXTURE_SQL,
  DEPARTMENT_COUNTS_SQL,
  DEPARTMENT_COUNTS,
  INDEX_SELECTION_SQL,
} = constants;
assert.equal(typeof EMPLOYEE_FIXTURE_SQL, "string");
assert.equal(typeof DEPARTMENT_COUNTS_SQL, "string");
const query = DEPARTMENT_COUNTS_SQL.replace(/;\s*$/, "");
const capture = (label, sql) =>
  `SELECT jsonb_build_object('check', '${label}', 'rows', COALESCE((SELECT jsonb_agg(to_jsonb(result)) FROM (${sql}) result), '[]'::jsonb));`;
const output = localSql(`
BEGIN;
${EMPLOYEE_FIXTURE_SQL.replaceAll("CREATE TABLE", "CREATE TEMP TABLE")}
${capture("initial", query)}
${capture("null-department", "SELECT name FROM employees WHERE department_id IS NULL ORDER BY id")}
${capture("null-equality", "SELECT name FROM employees WHERE department_id = NULL ORDER BY id")}
${capture("count-types", "SELECT d.id, COUNT(*) AS rows, COUNT(e.id) AS employees, COUNT(e.salary) AS salaries FROM departments d LEFT JOIN employees e ON e.department_id=d.id GROUP BY d.id ORDER BY d.id")}
INSERT INTO departments VALUES (40, 'Engineering');
${capture("duplicate-name", query)}
INSERT INTO employees VALUES (5, 'Riya', 10, NULL);
${capture("extra-employee", query)}
${INDEX_SELECTION_SQL}
DELETE FROM employees;
${capture("empty-employees", query)}
ROLLBACK;
`);
const cases = new Map(
  output
    .split("\n")
    .filter((line) => line.startsWith("{") && line.includes('"check"'))
    .map((line) => {
      const result = JSON.parse(line);
      return [result.check, result.rows];
    }),
);
const expectedCounts = JSON.parse(JSON.stringify(DEPARTMENT_COUNTS));
assert.deepEqual(cases.get("initial"), expectedCounts);
assert.deepEqual(cases.get("null-department"), [{ name: "Kabir" }]);
assert.deepEqual(cases.get("null-equality"), []);
assert.deepEqual(cases.get("count-types"), [
  { id: 10, rows: 2, employees: 2, salaries: 2 },
  { id: 20, rows: 1, employees: 1, salaries: 0 },
  { id: 30, rows: 1, employees: 0, salaries: 0 },
]);
assert.deepEqual(cases.get("duplicate-name"), [
  ...expectedCounts,
  { id: 40, name: "Engineering", employee_count: 0 },
]);
assert.deepEqual(cases.get("extra-employee"), [
  { id: 10, name: "Engineering", employee_count: 3 },
  ...expectedCounts.slice(1),
  { id: 40, name: "Engineering", employee_count: 0 },
]);
assert.deepEqual(
  cases.get("empty-employees"),
  [...expectedCounts, { id: 40, name: "Engineering", employee_count: 0 }].map(
    (row) => ({ ...row, employee_count: 0 }),
  ),
);
assert.equal(cases.size, 7);
console.log(
  `PASS: 7 teaching-result cases and the index/EXPLAIN snippet on isolated local PostgreSQL ${localSql("SHOW server_version")}. TEMP tables rolled back; no application records changed. No plan-performance claim.`,
);
