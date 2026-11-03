import { learningPreview, reference } from "./authoring";
import { EMPLOYEE_FIXTURE_SQL } from "./examples";
import {
  INNER_DEPARTMENTS_SQL,
  LEFT_DEPARTMENTS_SQL,
  LEARNERS_SCHEMA_SQL,
  NORMALIZED_SCHEMA_SQL,
  TRANSFER_SQL,
} from "./practice-examples";

const pg = (page: string, section: string) =>
  reference(
    "PostgreSQL 17 documentation",
    `https://www.postgresql.org/docs/17/${page}.html`,
    section,
    "PostgreSQL 17",
  );

export const DBMS_EXPANSION = [
  learningPreview({
    id: "core:dbms:keys-constraints",
    subject: "dbms",
    topicId: "relational-model",
    subtopicId: "constraints",
    slug: "keys-constraints",
    order: 1,
    title: "Primary keys, foreign keys and unique constraints",
    objective: "Separate row identity, uniqueness and referential integrity.",
    prompt:
      "How do primary keys, unique constraints and foreign keys differ? What happens when a nullable column participates in each?",
    level: "Foundation",
    kind: "Compare",
    prerequisites: ["A table contains rows and named columns."],
    prerequisiteIds: [],
    shortAnswer:
      "A primary key identifies each row and combines uniqueness with NOT NULL; a table has one primary key, possibly over multiple columns. A unique constraint prevents duplicate key values but, in PostgreSQL 17 by default, treats NULL values as distinct. A foreign key requires a non-null referencing value to match an eligible referenced key. None of these automatically makes every column required or proves a business workflow correct.",
    explanationMarkdown: `### Three different promises
A **candidate key** is a minimal set of attributes that uniquely identifies a row in the relational model. A schema chooses one as its primary key; other identifiers can be constrained separately. A surrogate integer ID does not remove the need to constrain business identifiers when the business requires uniqueness.

A **foreign key** constrains a relationship, not display order. In PostgreSQL its target must be an eligible unique or primary key, or a suitable non-partial unique index. A child table can contain many references to the same parent. Add a separate unique constraint if the relationship is one-to-one.

### NULL changes the contract
NULL represents missing or unknown information, not a regular value. A primary key rejects it. A nullable unique email permits multiple NULLs by default in PostgreSQL 17; \`UNIQUE NULLS NOT DISTINCT\` changes that behavior. A single-column foreign key permits NULL unless also declared NOT NULL. Composite foreign keys have additional MATCH rules: do not generalize the single-column example without examining them.

### Constraints versus application checks
A preliminary SELECT followed by INSERT is not a concurrency-safe uniqueness guarantee. Let the constraint reject competing inserts and handle the error. Choose delete/update referential actions intentionally; a foreign key does not always cascade. PostgreSQL does not automatically create an index on the referencing columns. That is a separate performance decision, not a missing integrity rule.`,
    workedExamples: [
      {
        title: "Optional department, optional unique email",
        diagram: null,
        markdown: `Use the shared PostgreSQL 17 fixture first:
\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
${LEARNERS_SCHEMA_SQL}
SELECT id, email, department_id FROM learners ORDER BY id;
\`\`\`
The three learner IDs are distinct. Both NULL emails are accepted, and learner 2 has no department. Inserting another ID 1, repeating \`mira@example.test\`, or referencing department 999 must fail. The database suite tests those failures in isolated savepoints. Empty string is not NULL: an empty email is still a concrete value unless another check rejects it.`,
      },
    ],
    misconceptions: [
      {
        claim: "A foreign key makes the child value unique.",
        correction:
          "Many children can reference one parent; uniqueness needs its own constraint.",
      },
      {
        claim: "UNIQUE and PRIMARY KEY treat NULL identically.",
        correction:
          "The primary key is NOT NULL. PostgreSQL's ordinary nullable UNIQUE permits multiple NULLs by default.",
      },
      {
        claim: "A client-side duplicate check is enough.",
        correction:
          "Concurrent clients can both pass it; a database constraint is the final integrity boundary.",
      },
    ],
    recallChecklist: [
      "State the two guarantees of a primary key.",
      "Predict both NULL email inserts.",
      "Distinguish a missing parent from a nullable relationship.",
      "Explain why checking before insertion can race.",
    ],
    followups: [
      "How would you require every learner to belong to a department?",
      "When might a composite key better express a relationship?",
    ],
    relatedIds: ["core:dbms:normalization", "core:dbms:join-semantics"],
    sources: [
      pg(
        "ddl-constraints",
        "5.5: unique, primary-key and foreign-key constraints",
      ),
    ],
  }),
  learningPreview({
    id: "core:dbms:normalization",
    subject: "dbms",
    topicId: "relational-model",
    subtopicId: "normalization",
    slug: "normalization",
    order: 2,
    title: "Normalization and update anomalies",
    objective:
      "Use functional dependencies to explain a useful table decomposition.",
    prompt:
      "Why can a student-enrollment table produce update, insertion and deletion anomalies? Explain a lossless decomposition and what normalization does not guarantee.",
    level: "Foundation",
    kind: "Explain",
    prerequisites: ["Rows can reference other tables through keys."],
    prerequisiteIds: ["core:dbms:keys-constraints"],
    shortAnswer:
      "Normalization organizes relations according to their dependencies to reduce avoidable redundancy and anomalies. If an enrollment row repeats a student's name and a course's title, those facts depend on only part of the enrollment key. Separate students, courses and enrollments, preserving keys and relationships. Rejoining should recover the intended facts without spurious rows. Normalization is not a promise that every query becomes faster or that all business rules are enforced.",
    explanationMarkdown: `### Find the dependency before naming a normal form
A **functional dependency** X → Y means equal X values determine equal Y values in all valid states, not merely in today's sample. Suppose student_id determines student_name and course_id determines course_title. An enrollment is uniquely identified by (student_id, course_id). Names and titles do not depend on that whole composite key.

Repeating the student name on every enrollment creates an **update anomaly**: changing one copy but not another creates disagreement. An **insertion anomaly** occurs if a course cannot be stored until someone enrolls. A **deletion anomaly** occurs if removing its last enrollment also removes the only record of the course title.

### What the decomposition buys
Store each student's name once, each course's title once and the enrollment pair separately. Foreign keys preserve valid references. Joining enrollments through unique parent keys recovers each intended enrollment without multiplying it. This example removes partial dependencies, a second-normal-form concern, and has no remaining problematic transitive dependencies under the stated assumptions.

First normal form requires attributes drawn from their declared domains rather than repeating column groups; “atomic” is relative to the chosen model, not a ban on every structured SQL type. Third normal form is more precisely defined using functional dependencies and keys than “no duplicate data.” Do not label an arbitrary split 3NF without examining its dependencies.

### Trade-offs are explicit
Normalization does not mean one table per column. Decompositions should be lossless and ideally preserve dependencies that can be enforced. Joins and indexes still need query design. Deliberate denormalization may serve measured access needs, but then duplicated facts need an explicit consistency strategy.`,
    workedExamples: [
      {
        title: "Keep a course even without enrollments",
        diagram: null,
        markdown: `PostgreSQL 17; each student can enroll in each course once:
\`\`\`sql
${NORMALIZED_SCHEMA_SQL}
\`\`\`
Expected ordered rows: (1, Mira, OS), (1, Mira, DBMS). Renaming Mira requires one student update. Removing enrollment (1, 10) does not remove course 10. The composite primary key prevents duplicate enrollments; it does not prevent multiple students sharing the same name.`,
      },
    ],
    misconceptions: [
      {
        claim: "Normalization removes all duplicate values.",
        correction:
          "Repeated foreign-key values are normal; the aim is controlling redundant facts according to dependencies.",
      },
      {
        claim: "Adding an ID automatically normalizes a table.",
        correction:
          "A surrogate key does not remove dependencies among the other attributes.",
      },
      {
        claim: "More tables always means better design.",
        correction:
          "A decomposition must preserve intended facts and be justified by dependencies and access needs.",
      },
    ],
    recallChecklist: [
      "State the assumed functional dependencies.",
      "Give an update, insertion and deletion anomaly.",
      "Explain why the join does not invent enrollments.",
      "Name one trade-off without claiming universal performance gains.",
    ],
    followups: [
      "What changes if a student can enroll again in another term?",
      "Which dependency would a course instructor's phone number introduce?",
    ],
    relatedIds: ["core:dbms:keys-constraints", "core:dbms:join-semantics"],
    sources: [
      reference(
        "Database Design – 2nd Edition",
        "https://opentextbc.ca/dbdesign/",
        "Functional Dependencies; Normalization",
        "Adrienne Watt / BCcampus open textbook; reference, independent review pending",
      ),
      pg(
        "ddl-constraints",
        "Keys and foreign-key constraints used by the example",
      ),
    ],
  }),
  learningPreview({
    id: "core:dbms:transactions-isolation",
    subject: "dbms",
    topicId: "transactions",
    subtopicId: "isolation",
    slug: "transactions-isolation",
    order: 3,
    title: "ACID, transactions and isolation anomalies",
    objective: "Separate atomic changes from concurrency guarantees.",
    prompt:
      "What does ACID mean, and why can two transactions still observe surprising results at Read Committed? Explain PostgreSQL 17 isolation caveats.",
    level: "Applied",
    kind: "Trace",
    prerequisites: [
      "An UPDATE changes rows; constraints reject invalid states.",
    ],
    prerequisiteIds: ["core:dbms:keys-constraints"],
    shortAnswer:
      "Atomicity commits related changes together or aborts them; consistency means correctly written transactions preserve required invariants; isolation controls interaction with concurrent work; durability concerns committed changes surviving failures under the configured guarantees. PostgreSQL 17 Read Committed uses a fresh snapshot per ordinary SELECT statement, so repeated reads may differ after another transaction commits. Stronger isolation offers stronger guarantees but can require transaction retries. ACID does not automatically validate business logic or coordinate external side effects.",
    explanationMarkdown: `### A transaction is a boundary, not magic
Use BEGIN and COMMIT to group database work. ROLLBACK aborts transactional changes; it does not undo an email or every database side effect such as sequence-number allocation. **Consistency** depends on constraints and correct transaction logic, not on the database discovering unstated business rules. **Durability** depends on the system's logging, storage and commit settings; this is not a promise against every hardware or operational failure.

### Name the anomaly
A **dirty read** observes uncommitted work. A **nonrepeatable read** sees a previously read row changed by a committed transaction. A **phantom** is a changed set of rows satisfying a repeated predicate. A **serialization anomaly** means successful concurrent outcomes cannot be explained by any serial ordering of those transactions.

PostgreSQL 17 defaults to Read Committed. For ordinary SELECT, each statement sees committed data as of its start, plus the transaction's own relevant changes. Read Uncommitted behaves as Read Committed in PostgreSQL. Repeatable Read uses a transaction snapshot and prevents phantoms here, but serialization anomalies can remain. Serializable prevents those outcomes among successfully committed transactions, potentially aborting work that the application must retry as a whole.

### Match the mechanism to the invariant
A check-then-write workflow can race even if both steps are in a transaction. Consider constraints, row locks or appropriate isolation, then handle errors deliberately. Never blindly retry a payment or external side effect whose outcome is uncertain. This lesson describes database principles, not a change to GrindBoard's existing persistence or retry contract.`,
    workedExamples: [
      {
        title: "One transfer, then a two-connection trace",
        diagram: null,
        markdown: `Run in an isolated PostgreSQL 17 session:
\`\`\`sql
BEGIN;
${TRANSFER_SQL}
COMMIT;
\`\`\`
The final balances are 40 and 60. An error before COMMIT must abort/roll back the transfer; independent auto-commits would not provide that atomic boundary.

Conceptual concurrency trace, using ordinary SELECT at Read Committed: A begins and reads balance 40. B adds 5 and commits. A reads again and sees 45. That is a nonrepeatable read, not a dirty read. The example suite verifies the transfer on isolated local PostgreSQL; this two-connection trace is explanatory, not a measured execution log.`,
      },
    ],
    misconceptions: [
      {
        claim: "BEGIN alone makes a check-then-write workflow serializable.",
        correction:
          "The isolation level and constraints determine concurrency guarantees.",
      },
      {
        claim:
          "PostgreSQL Repeatable Read allows phantoms because a generic SQL chart says so.",
        correction:
          "PostgreSQL provides a stronger guarantee here; serialization anomalies can still occur.",
      },
      {
        claim: "ROLLBACK reverses every external effect.",
        correction:
          "Emails, remote calls and sequence allocations are not ordinary transactional row changes.",
      },
    ],
    recallChecklist: [
      "Explain each ACID letter using a concrete boundary.",
      "Trace a nonrepeatable read without reading uncommitted data.",
      "State PostgreSQL's Repeatable Read caveat.",
      "Explain why a whole-transaction retry differs from blindly repeating an external side effect.",
    ],
    followups: [
      "How could a constraint protect a business invariant?",
      "Why must an application handle a Serializable transaction abort?",
    ],
    relatedIds: ["core:dbms:keys-constraints", "core:os:race-conditions"],
    sources: [
      reference(
        "PostgreSQL 17: Transaction Isolation",
        "https://www.postgresql.org/docs/17/transaction-iso.html",
        "13.2 isolation table and Read Committed snapshots; REL_17_STABLE source consulted",
        "PostgreSQL 17",
        "2026-11-02",
      ),
      pg("tutorial-transactions", "3.4 transaction boundaries"),
    ],
  }),
  learningPreview({
    id: "core:dbms:join-semantics",
    subject: "dbms",
    topicId: "query-semantics",
    subtopicId: "joins-and-null",
    slug: "join-semantics",
    order: 4,
    title: "INNER JOIN, LEFT JOIN and NULL",
    objective:
      "Predict row preservation, multiplication and post-join filtering.",
    prompt:
      "How do INNER JOIN and LEFT JOIN differ when a department has no employees? Why can moving a condition from ON to WHERE change the result?",
    level: "Foundation",
    kind: "Trace",
    prerequisites: ["Rows can refer to a department ID."],
    prerequisiteIds: ["core:dbms:keys-constraints"],
    shortAnswer:
      "An INNER JOIN emits matching row pairs. A LEFT JOIN emits those matches and one NULL-extended row for each unmatched left row. Multiple matches produce multiple result rows, not an automatic deduplication. ON determines matching; WHERE then keeps only rows whose predicate is true. A WHERE condition requiring a right-hand value can remove NULL-extended rows and defeat the intended left-row preservation.",
    explanationMarkdown: `### Think in pairs before counting
For each department, find every employee whose department_id equals its ID. Engineering with two employees produces two pairs. An inner join omits a department with no match. A left join includes it once with all right-side columns NULL. SQL results can contain duplicates unless a query explicitly removes or groups them.

**NULL extension** is a result-construction rule, not an employee row stored in the database. An employee with a NULL department_id does not match a department through ordinary equality: that comparison is unknown, not true.

### ON and WHERE answer different questions
To retain every department but attach only employees meeting a condition, place that condition in ON. A later WHERE e.salary > 80 keeps only joined rows with a known qualifying salary; the unmatched department's predicate is unknown and is discarded. Adding OR e.id IS NULL is not a universal repair: a department with only nonqualifying real employees has matched rows, not a synthetic unmatched row.

To identify no-match rows, test a non-nullable right-side key such as e.id after the left join, not a nullable salary or name. To count employees per department, COUNT(e.id) counts matches whereas COUNT(*) counts the NULL-extended result row too. The linked SQL lesson develops that aggregate distinction. This explanation uses PostgreSQL 17 with portable join semantics and explicit ordering; joins alone do not guarantee output order.`,
    workedExamples: [
      {
        title: "Three matched employees, one empty department",
        diagram: null,
        markdown: `Use the shared fixture:
\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
${INNER_DEPARTMENTS_SQL}
${LEFT_DEPARTMENTS_SQL}
\`\`\`
The inner result is (10, Engineering, Aarav), (10, Engineering, Diya), (20, Support, Meera). The left result adds (30, Research, NULL). Kabir has department_id NULL and does not attach to Research. Compare \`ON e.department_id = d.id AND e.salary > 55000\` with applying the salary test in WHERE; only the former preserves all three departments.`,
      },
    ],
    misconceptions: [
      {
        claim: "LEFT JOIN returns exactly one row per left row.",
        correction: "A left row with several matches emits several pairs.",
      },
      {
        claim: "ON and WHERE filters are always interchangeable.",
        correction:
          "With an outer join, WHERE may discard rows that ON would leave unmatched and preserve.",
      },
      {
        claim: "A NULL salary proves there was no employee.",
        correction:
          "A matched employee can have an unknown salary; test a non-nullable employee key.",
      },
    ],
    recallChecklist: [
      "List the inner and left results for the fixture.",
      "Explain the NULL-extended row.",
      "Predict the effect of a right-side WHERE predicate.",
      "Choose a safe no-match test and justify its nullability.",
    ],
    followups: [
      "What happens if two employees have identical names?",
      "Why does counting a non-null employee key retain a zero?",
    ],
    relatedIds: ["core:sql:left-join-counts", "core:sql:null-comparisons"],
    sources: [
      pg("queries-table-expressions", "7.2.1 joined tables and 7.2.2 WHERE"),
    ],
  }),
];
