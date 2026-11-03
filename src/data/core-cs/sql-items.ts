import { learningPreview, reference } from "./authoring";
import { EMPLOYEE_FIXTURE_SQL } from "./examples";
import {
  EMPTY_DEPARTMENTS_SQL,
  GROUP_FILTER_SQL,
  NULL_EMPLOYEES_SQL,
  SECOND_SALARY_SQL,
} from "./practice-examples";

const pg = (page: string, section: string) =>
  reference(
    "PostgreSQL 17 documentation",
    `https://www.postgresql.org/docs/17/${page}.html`,
    section,
    "PostgreSQL 17; portable SQL except where noted",
  );

export const SQL_EXPANSION = [
  learningPreview({
    id: "core:sql:null-comparisons",
    subject: "sql",
    topicId: "query-basics",
    subtopicId: "null-predicates",
    slug: "null-comparisons",
    order: 1,
    title: "SELECT, WHERE and NULL comparisons",
    objective:
      "Use three-valued predicates without confusing missing values with zero.",
    prompt:
      "Why does WHERE department_id = NULL not find unassigned employees? Predict the effect of IS NULL, ordinary inequality and a NULL-aware comparison.",
    level: "Foundation",
    kind: "Query",
    prerequisites: ["SELECT chooses output columns and WHERE filters rows."],
    prerequisiteIds: [],
    shortAnswer:
      "NULL denotes missing or unknown information. Ordinary comparisons involving NULL produce unknown, not true or false, and WHERE keeps only true predicates. Use IS NULL or IS NOT NULL to test missingness. department_id <> 10 also excludes NULL departments. PostgreSQL supports IS DISTINCT FROM for a NULL-aware inequality and IS NOT DISTINCT FROM for equality. Do not replace NULL with a made-up sentinel unless the domain explicitly defines that meaning.",
    explanationMarkdown: `### Trace the predicate, not your intuition
SQL uses **three-valued logic** for predicates: true, false and unknown. For a NULL department_id, both equality to 10 and inequality to 10 are unknown. Even NULL = NULL is unknown. WHERE drops both false and unknown, so negating an unknown comparison does not make it true.

IS NULL is a dedicated missingness test. To ask for “not department 10, including unassigned,” state both parts: department_id <> 10 OR department_id IS NULL. IS DISTINCT FROM 10 expresses a NULL-aware difference in PostgreSQL 17; it is also standardized SQL, but availability and syntax in other systems should be checked rather than assumed.

### Missing is not a value chosen for convenience
A salary of zero means a known zero; a NULL salary means unknown or absent under the schema's meaning. COALESCE(salary, 0) produces a display/calculation value, but changes that distinction. Empty text, zero and NULL must not be conflated without a deliberate domain rule.

SELECT specifies the output expression list; WHERE applies a row condition before grouping in a simple query. There is no guaranteed output order without ORDER BY, and ordinary SQL output can contain duplicate rows. The exercise uses an integer department key, not PostgreSQL's special NaN rules or row-valued NULL comparisons. Always state the data types and exact predicate when reasoning about edge cases.`,
    workedExamples: [
      {
        title: "Find the unassigned employee",
        diagram: null,
        markdown: `PostgreSQL 17; run the fixture once in an isolated session:
\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
${NULL_EMPLOYEES_SQL}
\`\`\`
Expected row: (4, Kabir). Replacing IS NULL with = NULL returns no rows. Filtering department_id <> 10 returns only Meera, not Kabir. Filtering department_id IS DISTINCT FROM 10 returns Meera and Kabir, ordered by id if that ORDER BY is added. These are different questions, not interchangeable spellings.`,
      },
    ],
    misconceptions: [
      {
        claim: "NULL = NULL is true.",
        correction:
          "Ordinary equality produces unknown; use an appropriate NULL predicate or NULL-aware comparison.",
      },
      {
        claim: "Not equal to 10 automatically includes missing departments.",
        correction: "NULL <> 10 is unknown, which WHERE discards.",
      },
      {
        claim: "Replacing every NULL salary with zero is harmless.",
        correction:
          "It changes the meaning from unknown to known zero, affecting calculations and interpretation.",
      },
    ],
    recallChecklist: [
      "Evaluate equality and inequality for a NULL department.",
      "Explain which truth values WHERE retains.",
      "Write the unassigned-employee predicate.",
      "Distinguish zero, empty text and missing information.",
    ],
    followups: [
      "What does NOT unknown produce?",
      "How could a display default change the interpretation of an average?",
    ],
    relatedIds: [
      "core:sql:group-by-having",
      "core:sql:exists-not-exists",
      "core:dbms:join-semantics",
    ],
    sources: [
      pg(
        "functions-comparison",
        "9.2 ordinary comparisons, NULL predicates and IS DISTINCT FROM",
      ),
    ],
  }),
  learningPreview({
    id: "core:sql:group-by-having",
    subject: "sql",
    topicId: "aggregation",
    subtopicId: "group-filters",
    slug: "group-by-having",
    order: 2,
    title: "GROUP BY, HAVING and aggregate behavior",
    objective: "Choose whether to filter input rows or completed groups.",
    prompt:
      "Find departments with at least two employees. Explain WHERE versus HAVING, COUNT(*) versus COUNT(salary), and how NULL affects AVG.",
    level: "Foundation",
    kind: "Query",
    prerequisites: ["WHERE keeps rows whose predicate is true."],
    prerequisiteIds: ["core:sql:null-comparisons"],
    shortAnswer:
      "WHERE filters rows before grouping; GROUP BY forms groups; HAVING filters those groups using their aggregate results. COUNT(*) counts rows, while COUNT(salary) counts rows with a non-null salary. AVG(salary) averages non-null salaries, not all employee rows with unknowns replaced by zero. Ordinary aggregates such as AVG return NULL when there are no non-null input values; COUNT returns zero for empty input. The query must state whether it counts employees, known salaries or joined result rows.",
    explanationMarkdown: `### Separate three decisions
First choose the input rows. A WHERE salary > 50000 condition would discard unknown salaries and lower-paid employees before any headcount is computed. That changes the population. Next group rows by department_id. Finally HAVING COUNT(*) >= 2 keeps groups large enough, without pretending a row-level COUNT predicate belongs in WHERE.

SQL grouping treats NULL grouping keys as belonging to the same group. That does not make ordinary NULL = NULL true in a WHERE predicate. If several employees are unassigned they can form one NULL-key group; decide whether the business question should include it.

### Give every aggregate a denominator
COUNT(salary) is the count of known salaries. AVG(salary) divides the sum of non-null salaries by their count. AVG(COALESCE(salary, 0)) instead supplies zeros for unknowns and answers a different question. COUNT(DISTINCT salary) counts distinct known salary values, not employees, so equal salaries should not collapse a headcount.

Without GROUP BY, an aggregate over an empty input still produces one aggregate row: COUNT(*) is zero and AVG is NULL. With GROUP BY and no input rows there are no groups and therefore no output rows. Select grouped columns or valid aggregates explicitly; do not assume an unrelated name is well-defined for a whole group. PostgreSQL has limited functional-dependency allowances, but a portable teaching query should not rely on accidental leniency in another database.`,
    workedExamples: [
      {
        title: "A headcount is not a salary count",
        diagram: null,
        markdown: `PostgreSQL 17; use this shared fixture:
\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
${GROUP_FILTER_SQL}
\`\`\`
Expected group: department 10, headcount 2, known_salaries 2, average_salary 60000. Aarav and Diya share a salary but remain two employees. If the HAVING is removed, department 20 has headcount 1, known_salaries 0 and average_salary NULL; the unassigned group has headcount 1 and average_salary 50000. The local tests also check empty aggregate input and a NULL-key group.`,
      },
    ],
    misconceptions: [
      {
        claim: "HAVING and WHERE always filter the same population.",
        correction: "WHERE filters input rows; HAVING filters grouped results.",
      },
      {
        claim: "AVG treats a NULL salary as zero.",
        correction:
          "It ignores NULL salaries; COALESCE to zero changes the question.",
      },
      {
        claim: "COUNT(DISTINCT salary) counts employees.",
        correction:
          "It counts distinct non-null salary values, collapsing equal amounts.",
      },
    ],
    recallChecklist: [
      "Place a headcount threshold in HAVING.",
      "Predict all three aggregates for department 20.",
      "Explain why equal salaries still mean two employees.",
      "Distinguish empty aggregate input from no grouped rows.",
    ],
    followups: [
      "What changes if WHERE salary IS NOT NULL is added?",
      "When should unassigned employees be excluded explicitly?",
    ],
    relatedIds: ["core:sql:left-join-counts", "core:sql:salary-ranking"],
    sources: [
      pg("queries-table-expressions", "7.2.3 GROUP BY and HAVING"),
      pg("functions-aggregate", "9.21 count, average and empty inputs"),
    ],
  }),
  learningPreview({
    id: "core:sql:exists-not-exists",
    subject: "sql",
    topicId: "subqueries",
    subtopicId: "existence",
    slug: "exists-not-exists",
    order: 3,
    title: "EXISTS, NOT EXISTS and the NULL trap",
    objective:
      "Express presence or absence without multiplying rows or mishandling NULL.",
    prompt:
      "Find departments with no employees. Why can NOT IN return no rows when its subquery includes NULL, and how does a correlated NOT EXISTS express the intended test?",
    level: "Applied",
    kind: "Query",
    prerequisites: ["NULL can make a comparison unknown."],
    prerequisiteIds: ["core:sql:null-comparisons"],
    shortAnswer:
      "EXISTS asks whether a subquery returns any row; NOT EXISTS asks whether it returns none. A correlated subquery can test for employees matching each department without duplicating the department for multiple matches. NOT IN can become unknown for a candidate with no equal match if the right-hand set contains NULL, so WHERE discards it. NOT EXISTS avoids that particular trap by testing the existence of rows satisfying an explicit matching predicate, whose NULL behavior still needs to match the business rule.",
    explanationMarkdown: `### Ask a yes/no question directly
A **correlated** subquery refers to a value from the outer query. For each department d, the subquery asks whether an employee e satisfies e.department_id = d.id. If at least one row qualifies, EXISTS is true. The projected literal 1 is only a conventional placeholder: the existence of a row matters, not that number's value.

Several matching employees still produce one truth value for the outer department. There is no need to join all matches and add DISTINCT just to restore one row per department. This is a statement about query meaning, not a promise about the physical execution plan or speed; PostgreSQL may transform the query.

### Trace the failure of NOT IN
The fixture's department IDs from employees are 10, 10, 20 and NULL. For department 30, there is no equal concrete value, but comparison with the NULL member leaves the NOT IN result unknown. WHERE discards it. For 10 and 20 the equal match makes NOT IN false. The resulting empty set does not mean Research has employees.

NOT EXISTS instead checks whether any equality match is true. The unassigned employee's comparison is unknown and therefore not a matching row. This is correct for our non-null department IDs. If a different domain requires NULL to match NULL, define that explicitly with a NULL-aware predicate. Removing NULLs from a NOT IN subquery can be valid under appropriate assumptions, but should be an explained rule rather than a reflexive text replacement.`,
    workedExamples: [
      {
        title: "Research has no employee matches",
        diagram: null,
        markdown: `PostgreSQL 17:
\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
${EMPTY_DEPARTMENTS_SQL}
\`\`\`
Expected row: (30, Research). Contrast:
\`\`\`sql
SELECT id, name FROM departments
WHERE id NOT IN (SELECT department_id FROM employees)
ORDER BY id;
\`\`\`
That query returns no rows because Kabir has a NULL department. Duplicate department 10 values do not inflate the EXISTS result. If the employees input is empty, NOT EXISTS correctly returns all departments; the tests verify both cases.`,
      },
    ],
    misconceptions: [
      {
        claim:
          "NOT IN and NOT EXISTS are interchangeable for every nullable dataset.",
        correction:
          "A NULL on the NOT IN side can make an unmatched candidate's result unknown.",
      },
      {
        claim: "SELECT 1 limits the subquery to one row.",
        correction:
          "It selects a literal; EXISTS itself only cares whether any row exists.",
      },
      {
        claim: "EXISTS is guaranteed to be faster than every join.",
        correction:
          "Meaning is clear, but the actual plan and cost depend on the optimizer and data.",
      },
    ],
    recallChecklist: [
      "Trace NOT IN for department 30 with a NULL member.",
      "Explain which values correlate the subquery.",
      "Predict duplicate matches and empty input.",
      "State the matching rule for unassigned employees.",
    ],
    followups: [
      "When would IS NOT DISTINCT FROM change the intended relation?",
      "Why is selecting NULL inside EXISTS not the same as returning no rows?",
    ],
    relatedIds: ["core:dbms:join-semantics", "core:sql:left-join-counts"],
    sources: [pg("functions-subquery", "9.24 EXISTS, IN and NOT IN")],
  }),
  learningPreview({
    id: "core:sql:salary-ranking",
    subject: "sql",
    topicId: "aggregation",
    subtopicId: "window-ranking",
    slug: "salary-ranking",
    order: 4,
    title: "Second-highest salary, windows and ties",
    objective:
      "Define distinct salary rank and return all employees tied at the target.",
    prompt:
      "Return every employee earning the second-highest distinct non-null salary. Explain DENSE_RANK versus RANK and ROW_NUMBER, and what happens when there is only one distinct salary.",
    level: "Applied",
    kind: "Query",
    prerequisites: [
      "Salary can be NULL and several employees can share one salary.",
    ],
    prerequisiteIds: ["core:sql:null-comparisons", "core:sql:group-by-having"],
    shortAnswer:
      "Filter out NULL salaries, use DENSE_RANK over descending salary to assign one consecutive rank per distinct salary value, then filter rank 2 in an outer query. It returns every employee tied at that second distinct amount, or no rows if fewer than two distinct non-null salaries exist. RANK leaves gaps after ties and ROW_NUMBER assigns separate row positions, so neither is a direct substitute. Rank using salary alone; order the final result separately for deterministic display.",
    explanationMarkdown: `### Define what second means
“Second employee after sorting” and “second distinct salary” are different questions. For salaries 60000, 60000 and 50000, ROW_NUMBER gives positions 1, 2 and 3, while the second distinct salary is 50000. A **window function** computes a value across related rows without collapsing them into one aggregate row.

DENSE_RANK assigns equal ranks to **peers**, rows equal on the window's ordering expressions, without gaps between peer groups. RANK assigns 1, 1, 3 for this example. DENSE_RANK assigns 1, 1, 2. Adding id to the ranking ORDER BY would break the salary peer group and change the question. The outer ORDER BY id controls display without changing which salary values are tied.

### Keep the NULL rule explicit
PostgreSQL sorts NULLs first by default for descending order. This exercise excludes them before ranking, so an unknown salary cannot become the highest amount. NULLS LAST alone would still leave unknowns in the ranking population; excluding them expresses the requirement directly.

A common table expression makes the stages readable: compute salary_rank, then select rank 2. PostgreSQL 17 has no QUALIFY clause; filtering a window result in a separate query level is the appropriate pattern here. If there is one distinct known salary, return no rows rather than fabricate a zero or an employee. DENSE_RANK is standard SQL, but always check the target engine's syntax and NULL ordering defaults.`,
    workedExamples: [
      {
        title: "Keep all ties at the second distinct amount",
        diagram: null,
        markdown: `PostgreSQL 17:
\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
${SECOND_SALARY_SQL}
\`\`\`
Expected row: (Kabir, 50000). Aarav and Diya tie at rank 1; Meera's salary is unknown. Insert a fifth employee Noor with salary 50000 and the result must contain Kabir and Noor, in ID order. Restricting the input to salaries of 60000 leaves no second distinct amount. Tests cover those variants plus RANK and ROW_NUMBER to demonstrate their different meanings.`,
      },
    ],
    misconceptions: [
      {
        claim: "ROW_NUMBER = 2 always finds the second distinct salary.",
        correction:
          "It selects a row position and can land inside the highest-salary tie.",
      },
      {
        claim: "Adding ID to DENSE_RANK's ORDER BY only stabilizes display.",
        correction:
          "It changes peer groups; order the final result separately.",
      },
      {
        claim: "Unknown salaries cannot affect a descending rank.",
        correction:
          "PostgreSQL puts NULL first by default for DESC; exclude unknowns for this task.",
      },
    ],
    recallChecklist: [
      "Compute all three ranking functions for a tie.",
      "Explain why salary alone defines peers.",
      "State the no-second-salary result.",
      "Separate the ranking order from the display order.",
    ],
    followups: [
      "How would you find the second distinct salary within each department?",
      "What if the requirement asks for just the salary amount rather than every employee?",
    ],
    relatedIds: ["core:sql:group-by-having"],
    sources: [
      pg("functions-window", "9.22 row_number, rank, dense_rank and peers"),
      pg("queries-order", "7.5 NULL ordering defaults"),
    ],
  }),
];
