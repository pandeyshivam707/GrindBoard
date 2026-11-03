import type { SqlExercise } from "@/features/core-cs/sql-model";
import { DEPARTMENT_COUNTS, DEPARTMENT_COUNTS_SQL } from "./examples";
import {
  EMPTY_DEPARTMENTS_SQL,
  GROUP_FILTER_SQL,
  NULL_EMPLOYEES_SQL,
  SECOND_SALARY_SQL,
} from "./practice-examples";

/** Trusted reference material only, never student-supplied SQL. IDs are permanent. */
export const SQL_EXERCISES = [
  {
    id: "sql-practice:left-join-counts",
    itemId: "core:sql:left-join-counts",
    slug: "left-join-counts",
    datasetId: "departments-employees-v1",
    statement:
      "Return every department's ID, name and employee count, including departments with no employees. An employee without a department does not belong to a department group.",
    columns: ["id", "name", "employee_count"],
    ordering: "Order by department id ascending.",
    assumptions: [
      "Employee id is non-null and unique; salary may be NULL.",
      "A department can have zero, one or several employees.",
    ],
    referenceSql: DEPARTMENT_COUNTS_SQL,
    expectedRows: DEPARTMENT_COUNTS.map(({ id, name, employee_count }) => [
      id,
      name,
      employee_count,
    ]),
    steps: [
      "Start from departments and LEFT JOIN employees by department_id, retaining unmatched departments.",
      "Group by department id and name; use COUNT(e.id) to count only real employee matches.",
      "Order by department id. Research contributes a NULL-extended joined row, but zero non-null employee IDs.",
    ],
    edgeCases: [
      "COUNT(*) incorrectly counts the unmatched Research result as one. COUNT(salary) misses Meera, whose salary is unknown.",
      "Equal department names must not merge different department IDs; group by the identity as well.",
      "More employees with the same salary are still separate employees. With no employees, each department's count is zero.",
    ],
  },
  {
    id: "sql-practice:null-comparisons",
    itemId: "core:sql:null-comparisons",
    slug: "null-comparisons",
    datasetId: "departments-employees-v1",
    statement:
      "Return the id and name of employees who have no assigned department. Do not confuse an unknown department with department 0 or an unknown salary.",
    columns: ["id", "name"],
    ordering: "Order by employee id ascending.",
    assumptions: [
      "A NULL department_id represents an unassigned employee in this fixture.",
      "NULL salary and NULL department_id describe different missing facts.",
    ],
    referenceSql: NULL_EMPLOYEES_SQL,
    expectedRows: [[4, "Kabir"]],
    steps: [
      "Read employees directly; no join is needed to test its department_id.",
      "Use IS NULL. Ordinary equality with NULL produces unknown, which WHERE does not keep.",
      "Select only id and name, and order explicitly by id.",
    ],
    edgeCases: [
      "department_id = NULL does not find Kabir. NOT(department_id = NULL) does not fix it.",
      "department_id <> 10 excludes NULL departments too; it answers a different question.",
      "If all employees are assigned or the table is empty, return no rows, not a synthetic NULL employee.",
    ],
  },
  {
    id: "sql-practice:group-by-having",
    itemId: "core:sql:group-by-having",
    slug: "group-by-having",
    datasetId: "departments-employees-v1",
    statement:
      "For department_id groups containing at least two employee rows, return the department_id, headcount, count of known salaries and average known salary. Do not filter unknown salaries out before counting employees.",
    columns: ["department_id", "headcount", "known_salaries", "average_salary"],
    ordering:
      "Order by department_id ascending; if a qualifying NULL group exists, put it last (PostgreSQL's default ASC behavior).",
    assumptions: [
      "Each employee contributes one row, even when two employees earn the same salary.",
      "Unassigned employees may form a NULL department_id group. The threshold is based on employees, not known salaries.",
    ],
    referenceSql: GROUP_FILTER_SQL,
    expectedRows: [[10, 2, 2, 60000]],
    steps: [
      "Group the original employees by department_id without removing rows with unknown salaries.",
      "COUNT(*) measures employees, COUNT(salary) measures known salaries and AVG(salary) averages only non-null salaries.",
      "HAVING COUNT(*) >= 2 filters completed groups. WHERE would filter input rows instead.",
      "Order by the grouping key for a predictable reference display.",
    ],
    edgeCases: [
      "A group with two unknown salaries has headcount 2, known_salaries 0 and average_salary NULL.",
      "AVG(COALESCE(salary, 0)) changes the meaning by replacing unknown values with known zero.",
      "Equal salaries are not duplicate employees. COUNT(DISTINCT salary) is not a headcount.",
      "An empty employees table creates no GROUP BY results.",
    ],
  },
  {
    id: "sql-practice:exists-not-exists",
    itemId: "core:sql:exists-not-exists",
    slug: "exists-not-exists",
    datasetId: "departments-employees-v1",
    statement:
      "Return the id and name of every department with no matching employees. Treat an unassigned employee as unrelated to every department.",
    columns: ["id", "name"],
    ordering: "Order by department id ascending.",
    assumptions: [
      "Department IDs are non-null primary keys.",
      "The employee fixture deliberately contains a NULL department_id.",
    ],
    referenceSql: EMPTY_DEPARTMENTS_SQL,
    expectedRows: [[30, "Research"]],
    steps: [
      "For each department, correlate an employee subquery with e.department_id = d.id.",
      "NOT EXISTS keeps a department only when no employee satisfies that equality predicate.",
      "SELECT 1 is an existence-test convention, not a row limit. Multiple matching employees still produce one outer department row.",
      "Order the retained departments by id.",
    ],
    edgeCases: [
      "NOT IN over all employee department IDs returns no rows for this fixture because the subquery includes NULL.",
      "An empty employees table means every department qualifies.",
      "Duplicate employee matches cannot multiply the outer department. A different domain that treats NULL as equal needs an explicitly different matching rule.",
    ],
  },
  {
    id: "sql-practice:salary-ranking",
    itemId: "core:sql:salary-ranking",
    slug: "salary-ranking",
    datasetId: "departments-employees-v1",
    statement:
      "Return every employee's name and salary at the second-highest distinct, non-null salary. Keep all ties at that amount. If there are fewer than two distinct known salaries, return no rows.",
    columns: ["name", "salary"],
    ordering:
      "Order the final employee rows by employee id ascending (id need not be displayed).",
    assumptions: [
      "Unknown salaries do not participate in ranking.",
      "The ranking concerns distinct salary amounts, not the second row after sorting.",
    ],
    referenceSql: SECOND_SALARY_SQL,
    expectedRows: [["Kabir", 50000]],
    steps: [
      "Exclude NULL salaries before ranking; PostgreSQL DESC otherwise places NULLs first by default.",
      "Use DENSE_RANK over salary DESC so equal salaries share a rank and the next distinct value has no gap.",
      "Filter salary_rank = 2 in an outer query level; PostgreSQL 17 does not have QUALIFY.",
      "Order the output by employee id, separately from the window ordering. Adding id inside DENSE_RANK would break salary ties.",
    ],
    edgeCases: [
      "The two employees at 60000 share rank 1; Kabir at 50000 has rank 2.",
      "Another employee earning 50000 must also appear. An all-NULL or single-distinct-salary input returns no rows.",
      "RANK leaves gaps after ties; ROW_NUMBER counts positions. Neither directly substitutes for this distinct-salary requirement.",
    ],
  },
] satisfies SqlExercise[];
