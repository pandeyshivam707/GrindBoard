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

const expanded = {};
vm.runInNewContext(
  ts.transpileModule(
    readFileSync(
      new URL("../../src/data/core-cs/practice-examples.ts", import.meta.url),
      "utf8",
    ),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText,
  { exports: expanded },
  { timeout: 1000 },
);
const strip = (sql) => sql.replace(/;\s*$/, "");
const splitLastQuery = (sql) => [
  sql.slice(0, sql.lastIndexOf("SELECT")),
  strip(sql.slice(sql.lastIndexOf("SELECT"))),
];
const [normalSetup, normalQuery] = splitLastQuery(
  expanded.NORMALIZED_SCHEMA_SQL,
);
const [transferSetup, transferQuery] = splitLastQuery(expanded.TRANSFER_SQL);
const expandedOutput = localSql(`
BEGIN;
${EMPLOYEE_FIXTURE_SQL.replaceAll("CREATE TABLE", "CREATE TEMP TABLE")}
${expanded.LEARNERS_SCHEMA_SQL.replaceAll("CREATE TABLE", "CREATE TEMP TABLE")}
${capture("learners", "SELECT id,email,department_id FROM learners ORDER BY id")}
DO $$ BEGIN
  BEGIN INSERT INTO learners VALUES (1, 'other@example.test', 10); RAISE EXCEPTION 'duplicate primary key accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN INSERT INTO learners VALUES (4, 'mira@example.test', 10); RAISE EXCEPTION 'duplicate email accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN INSERT INTO learners VALUES (4, 'other@example.test', 999); RAISE EXCEPTION 'unknown parent accepted'; EXCEPTION WHEN foreign_key_violation THEN NULL; END;
  BEGIN INSERT INTO learners VALUES (NULL, 'other@example.test', 10); RAISE EXCEPTION 'null primary key accepted'; EXCEPTION WHEN not_null_violation THEN NULL; END;
END $$;
${normalSetup.replaceAll("CREATE TABLE", "CREATE TEMP TABLE")}
${capture("normalized", normalQuery)}
DO $$ BEGIN
  BEGIN INSERT INTO study_enrollments VALUES (1,10); RAISE EXCEPTION 'duplicate enrollment accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
DELETE FROM study_enrollments WHERE course_id=10;
${capture("course-retained", "SELECT id,title FROM study_courses WHERE id=10")}
${transferSetup.replaceAll("CREATE TABLE", "CREATE TEMP TABLE")}
${capture("transfer", transferQuery)}
DO $$ BEGIN
  BEGIN UPDATE teaching_accounts SET balance=balance-100 WHERE id=1; RAISE EXCEPTION 'negative balance accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
${capture("failed-transfer-unchanged", transferQuery)}
${capture("inner-join", strip(expanded.INNER_DEPARTMENTS_SQL))}
${capture("left-join", strip(expanded.LEFT_DEPARTMENTS_SQL))}
${capture("null-query", strip(expanded.NULL_EMPLOYEES_SQL))}
${capture("not-equal", "SELECT name FROM employees WHERE department_id <> 10 ORDER BY id")}
${capture("distinct-from", "SELECT name FROM employees WHERE department_id IS DISTINCT FROM 10 ORDER BY id")}
${capture("group-filter", strip(expanded.GROUP_FILTER_SQL))}
${capture("unknown-aggregate", "SELECT COUNT(*) AS n,COUNT(salary) AS known,AVG(salary) AS average FROM employees WHERE department_id=20")}
${capture("not-exists", strip(expanded.EMPTY_DEPARTMENTS_SQL))}
${capture("not-in-null", "SELECT id FROM departments WHERE id NOT IN (SELECT department_id FROM employees) ORDER BY id")}
${capture("second-salary", strip(expanded.SECOND_SALARY_SQL))}
INSERT INTO employees VALUES (5,'Noor',20,50000);
${capture("second-salary-tie", strip(expanded.SECOND_SALARY_SQL))}
${capture("rank-differences", "SELECT id,DENSE_RANK() OVER(ORDER BY salary DESC) AS dense,RANK() OVER(ORDER BY salary DESC) AS rank,ROW_NUMBER() OVER(ORDER BY salary DESC,id) AS position FROM employees WHERE salary IS NOT NULL ORDER BY id")}
DELETE FROM employees WHERE salary <> 60000 OR salary IS NULL;
${capture("one-distinct-salary", strip(expanded.SECOND_SALARY_SQL))}
DELETE FROM employees;
${capture("empty-exists", strip(expanded.EMPTY_DEPARTMENTS_SQL))}
${capture("empty-group", strip(expanded.GROUP_FILTER_SQL))}
${capture("empty-aggregate", "SELECT COUNT(*) AS n,AVG(salary) AS average FROM employees")}
ROLLBACK;
`);
const expandedCases = new Map(
  expandedOutput
    .split("\n")
    .filter((line) => line.startsWith("{") && line.includes('"check"'))
    .map((line) => {
      const result = JSON.parse(line);
      return [result.check, result.rows];
    }),
);
const joined = [
  { id: 10, department: "Engineering", employee: "Aarav" },
  { id: 10, department: "Engineering", employee: "Diya" },
  { id: 20, department: "Support", employee: "Meera" },
];
const expected = new Map([
  [
    "learners",
    [
      { id: 1, email: "mira@example.test", department_id: 10 },
      { id: 2, email: null, department_id: null },
      { id: 3, email: null, department_id: 20 },
    ],
  ],
  [
    "normalized",
    [
      { id: 1, name: "Mira", title: "OS" },
      { id: 1, name: "Mira", title: "DBMS" },
    ],
  ],
  ["course-retained", [{ id: 10, title: "OS" }]],
  [
    "transfer",
    [
      { id: 1, balance: 40 },
      { id: 2, balance: 60 },
    ],
  ],
  [
    "failed-transfer-unchanged",
    [
      { id: 1, balance: 40 },
      { id: 2, balance: 60 },
    ],
  ],
  ["inner-join", joined],
  [
    "left-join",
    [...joined, { id: 30, department: "Research", employee: null }],
  ],
  ["null-query", [{ id: 4, name: "Kabir" }]],
  ["not-equal", [{ name: "Meera" }]],
  ["distinct-from", [{ name: "Meera" }, { name: "Kabir" }]],
  [
    "group-filter",
    [
      {
        department_id: 10,
        headcount: 2,
        known_salaries: 2,
        average_salary: 60000,
      },
    ],
  ],
  ["unknown-aggregate", [{ n: 1, known: 0, average: null }]],
  ["not-exists", [{ id: 30, name: "Research" }]],
  ["not-in-null", []],
  ["second-salary", [{ name: "Kabir", salary: 50000 }]],
  [
    "second-salary-tie",
    [
      { name: "Kabir", salary: 50000 },
      { name: "Noor", salary: 50000 },
    ],
  ],
  [
    "rank-differences",
    [
      { id: 1, dense: 1, rank: 1, position: 1 },
      { id: 2, dense: 1, rank: 1, position: 2 },
      { id: 4, dense: 2, rank: 3, position: 3 },
      { id: 5, dense: 2, rank: 3, position: 4 },
    ],
  ],
  ["one-distinct-salary", []],
  [
    "empty-exists",
    [
      { id: 10, name: "Engineering" },
      { id: 20, name: "Support" },
      { id: 30, name: "Research" },
    ],
  ],
  ["empty-group", []],
  ["empty-aggregate", [{ n: 0, average: null }]],
]);
assert.equal(expandedCases.size, expected.size);
for (const [name, rows] of expected)
  assert.deepEqual(expandedCases.get(name), rows, name);
console.log(
  `PASS: ${expected.size} additional PostgreSQL teaching-result cases and 6 negative constraint checks. TEMP tables/ROLLBACK only; no app or hosted records changed. The two-connection isolation trace is explanatory, not a performed concurrency test.`,
);

// Load only these two checked-in data modules with explicit, allowlisted imports.
// No filesystem/user-supplied SQL or dynamically chosen module is accepted.
function teachingData(filename, imports) {
  const exports = {};
  const compiled = ts.transpileModule(
    readFileSync(new URL(`../../src/data/core-cs/${filename}.ts`, import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText;
  vm.runInNewContext(compiled, {
    exports,
    require: (name) => {
      if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected teaching-data import: ${name}`);
      return imports[name];
    },
  }, { timeout: 1000 });
  // Normalize vm-realm arrays before Node's prototype-sensitive deep equality.
  return JSON.parse(JSON.stringify(exports));
}
const { SQL_PRACTICE_FIXTURE: fixture } = teachingData("sql-fixture", { "./examples": constants });
const { SQL_EXERCISES: exercises } = teachingData("sql-exercises", { "./examples": constants, "./practice-examples": expanded });
assert.equal(fixture.setupSql, EMPLOYEE_FIXTURE_SQL);
assert.equal(exercises.length, 5);
// Names and queries below come solely from the trusted version-controlled modules.
const practiceOutput = localSql(`
BEGIN;
${EMPLOYEE_FIXTURE_SQL.replaceAll("CREATE TABLE", "CREATE TEMP TABLE")}
${fixture.tables.map((table) => capture(`fixture-${table.name}`, `SELECT * FROM ${table.name} ORDER BY id`)).join("\n")}
${exercises.map((exercise) => capture(exercise.id, strip(exercise.referenceSql))).join("\n")}
ROLLBACK;
`);
const practiceCases = new Map(practiceOutput.split("\n").filter((line) => line.startsWith("{") && line.includes('"check"')).map((line) => {
  const row = JSON.parse(line);
  return [row.check, row.rows];
}));
for (const table of fixture.tables) {
  const actual = practiceCases.get(`fixture-${table.name}`);
  assert.deepEqual(actual.map((row) => table.columns.map((column) => row[column.name])), JSON.parse(JSON.stringify(table.rows)), table.name);
  assert.deepEqual(Object.keys(actual[0]).sort(), table.columns.map((column) => column.name).sort());
}
for (const exercise of exercises) {
  const actual = practiceCases.get(exercise.id);
  assert.deepEqual(actual.map((row) => exercise.columns.map((column) => row[column])), JSON.parse(JSON.stringify(exercise.expectedRows)), exercise.id);
  assert.deepEqual(Object.keys(actual[0]).sort(), [...exercise.columns].sort());
}
assert.equal(practiceCases.size, 7);
console.log("PASS: all 5 practice reference outputs and both displayed input tables match actual isolated PostgreSQL results. Only trusted repository SQL was executed; TEMP tables rolled back.");
