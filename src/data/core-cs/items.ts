import type { CoreStudyItem } from "@/features/core-cs/model";
import { OS_EXPANSION } from "./os-items";
import { DBMS_EXPANSION } from "./dbms-items";
import { CN_EXPANSION } from "./cn-items";
import { OOP_EXPANSION } from "./oop-items";
import { SQL_EXPANSION } from "./sql-items";
import {
  DEPARTMENT_COUNTS_SQL,
  EMPLOYEE_FIXTURE_SQL,
  INDEX_SELECTION_SQL,
  NOTIFIER_TYPESCRIPT,
} from "./examples";

const pendingReview = {
  status: "review-pending",
  reviewer: null,
  reviewedOn: null,
} as const;

/** Published means visible in this learning preview, not independently reviewer-approved. */
export const CORE_ITEMS = [
  {
    id: "core:os:process-thread",
    subject: "os",
    topicId: "processes",
    subtopicId: "execution-context",
    slug: "process-thread",
    order: 0,
    title: "Process versus thread",
    objective: "Separate shared resources from per-thread execution state.",
    prompt:
      "What is the difference between a process and a thread, and what do threads share?",
    level: "Foundation",
    kind: "Compare",
    status: "published",
    contentVersion: 1,
    prerequisites: ["A running program uses memory and executes instructions."],
    prerequisiteIds: [],
    shortAnswer:
      "A process provides an execution and resource context, including a virtual address space. Threads inside that process share its address space and resources such as open file descriptors, but each thread has its own execution state, including registers, a program counter and a stack. Sharing makes communication convenient; concurrent access to mutable data still needs synchronization. Separate processes normally have separate address spaces, with explicit mechanisms available for sharing.",
    explanationMarkdown: `### Resources versus execution
A **program** is code and associated data. A **process** is a running instance with resources and an address space: the virtual addresses its execution can access. A **thread** is an execution flow within that process. Multiple threads can make progress concurrently; actual simultaneous execution depends on available processors and scheduling.

### Shared does not mean safely coordinated
In the POSIX model, threads share global data, heap memory and open file descriptors. Each has a stack and thread-specific attributes. Registers and the program counter describe where an execution flow is and what it is doing. A stack is logically associated with a thread, but is not a security boundary against other threads in the same address space.

A race can occur when an outcome depends on the timing of unsynchronized accesses. Protect the entire read-modify-write operation with an appropriate synchronization protocol, not just its final assignment. Every relevant access must obey that protocol.

### Where the comparison stops
Separate processes ordinarily provide address-space isolation. They can still communicate through pipes, sockets or explicitly shared memory. Threads are not always faster: coordination, contention, scheduling and workload matter. OS and runtime details differ; this article uses POSIX threads as its concrete resource-sharing reference.`,
    workedExamples: [
      {
        title: "Two updates, one lost increment",
        diagram: "thread-sharing",
        markdown: `This is a conceptual interleaving, **not executable C/C++**. Unsynchronized ordinary shared accesses in C/C++ can be undefined behavior, so this trace must not be treated as a prediction for such a program.

| Step | Thread A | Thread B | Shared counter |
| --- | --- | --- | --- |
| 1 | Reads 4 | | 4 |
| 2 | | Reads 4 | 4 |
| 3 | Calculates and stores 5 | | 5 |
| 4 | | Calculates and stores 5 | 5 |

The intended result was 6. A correctly applied mutex around each whole read-modify-write operation makes the second update observe the first. An atomic increment is another possible tool when its semantics fit the requirement.`,
      },
    ],
    misconceptions: [
      {
        claim: "Every thread has its own heap.",
        correction:
          "Threads in the same process normally share heap memory; their execution state and stacks are distinct.",
      },
      {
        claim: "Async automatically means a second OS thread.",
        correction:
          "An asynchronous callback can run on the same event-loop thread. The runtime and operation determine what work runs elsewhere.",
      },
      {
        claim: "A thread's stack cannot be accessed by another thread.",
        correction:
          "Separate stacks describe execution ownership, not isolation within the process's shared address space.",
      },
    ],
    recallChecklist: [
      "Name the resource boundary a process provides.",
      "Identify shared memory/resources and per-thread execution state.",
      "Explain the lost-update interleaving and a synchronization assumption.",
      "Distinguish concurrency from simultaneous execution.",
    ],
    followups: [
      "When would process isolation be more important than convenient shared memory?",
      "Why must every access to protected data follow the same locking protocol?",
    ],
    relatedIds: ["core:oop:composition-injection"],
    sources: [
      {
        title: "Linux man-pages: pthreads(7)",
        url: "https://man7.org/linux/man-pages/man7/pthreads.7.html",
        section: "DESCRIPTION: shared and per-thread attributes",
        version: "POSIX threads / Linux man-pages",
        consultedOn: "2026-11-01",
      },
    ],
    editorial: pendingReview,
  },
  {
    id: "core:dbms:index-selection",
    subject: "dbms",
    topicId: "access-paths",
    subtopicId: "index-selection",
    slug: "index-selection",
    order: 0,
    title: "Why a database may ignore an index",
    objective:
      "Explain access-path cost without assuming an index always wins.",
    prompt:
      "An index exists on a filtered column. Why might PostgreSQL still choose a sequential scan?",
    level: "Applied",
    kind: "Explain",
    status: "published",
    contentVersion: 1,
    prerequisites: [
      "Tables contain rows; WHERE selects rows matching a condition.",
    ],
    prerequisiteIds: [],
    shortAnswer:
      "An index is an alternative access path, not a promise of lower cost. PostgreSQL estimates the work of candidate plans. A small table, a condition matching much of the table, row-fetch costs or inaccurate selectivity estimates can make a sequential scan look cheaper. Indexes also consume space and add write-maintenance work. Inspect the actual query, statistics and plan before proposing a fix.",
    explanationMarkdown: `### Think in access paths
Without a useful index, a scan can examine the table and apply the filter. An index may locate candidate rows more selectively, but following those entries to table pages also has a cost. Some queries can use index-only scans, subject to index coverage and visibility checks; a row lookup is not inevitable for every indexed plan.

### Selectivity and estimates
**Selectivity** describes how much data matches a condition. When most rows match, reading a table sequentially may cost less than many index-driven accesses. On a very small table, a scan may simply involve little work. Data distribution, statistics, physical layout, cache assumptions and planner settings affect estimated cost. These are considerations, not an exhaustive promise about every query.

### Diagnose before changing the schema
Use PostgreSQL's EXPLAIN to inspect the chosen plan. EXPLAIN ANALYZE actually executes its statement: use a safe test environment, especially for mutations. Compare estimates with observations and check statistics. Do not force index usage just to make an interview answer look convincing; measure a representative workload.

An index's ordering does not replace an explicit ORDER BY in the query contract. Nor does indexing every column eliminate write overhead or guarantee faster reads.`,
    workedExamples: [
      {
        title: "A small employee table",
        diagram: null,
        markdown: `Assume a teaching table employees(id, department_id, salary). Consider:

\`\`\`sql
${INDEX_SELECTION_SQL}
\`\`\`

For four rows, a sequential scan would be unsurprising. For a much larger table and a rare department, an index-driven plan might be attractive. **No plan output or timings are claimed here.** The index can support a candidate access path; the optimizer still decides based on the query and estimates.

Compare this reasoning with the LEFT JOIN example in SQL practice: a query can be correct regardless of which valid plan executes it.`,
      },
    ],
    misconceptions: [
      {
        claim: "An unused index means the database is broken.",
        correction:
          "A scan may be the cheaper estimated plan. Check the workload and estimates before diagnosing a problem.",
      },
      {
        claim: "A primary key and an index are the same concept.",
        correction:
          "A primary key expresses identity/uniqueness and non-nullness; PostgreSQL uses a supporting unique index. Other indexes need not express that constraint.",
      },
      {
        claim: "Results arrive in index order automatically.",
        correction:
          "Without an explicit ORDER BY, the result order is not guaranteed.",
      },
    ],
    recallChecklist: [
      "Distinguish query correctness from access-path choice.",
      "Explain one low-selectivity and one small-table case.",
      "Name evidence to inspect before proposing an index.",
      "Mention space and write-maintenance trade-offs.",
    ],
    followups: [
      "How can inaccurate statistics affect estimated row counts?",
      "Which predicates might benefit from a composite B-tree index, and why do leading columns matter?",
    ],
    relatedIds: ["core:sql:left-join-counts"],
    sources: [
      {
        title: "PostgreSQL: Indexes",
        url: "https://www.postgresql.org/docs/17/indexes-intro.html",
        section: "11.1 Introduction",
        version: "PostgreSQL 17",
        consultedOn: "2026-11-01",
      },
      {
        title: "PostgreSQL: Using EXPLAIN",
        url: "https://www.postgresql.org/docs/17/using-explain.html",
        section: "14.1, estimates and EXPLAIN ANALYZE",
        version: "PostgreSQL 17",
        consultedOn: null,
      },
    ],
    editorial: pendingReview,
  },
  {
    id: "core:cn:https-request",
    subject: "cn",
    topicId: "web-requests",
    subtopicId: "https",
    slug: "https-request",
    order: 0,
    title: "What happens during an HTTPS request",
    objective:
      "Give each layer a clear job, then state where a simplified trace stops.",
    prompt:
      "Walk through a new HTTPS request. What do DNS, TCP, TLS and HTTP each contribute?",
    level: "Foundation",
    kind: "Trace",
    status: "published",
    contentVersion: 1,
    prerequisites: ["A browser requests a resource identified by a URL."],
    prerequisiteIds: [],
    shortAnswer:
      "For a common new HTTP/1.1 or HTTP/2 connection over TCP, the client obtains an address for the hostname, establishes a TCP connection, negotiates TLS and validates the server identity, then exchanges HTTP messages over the protected connection. DNS can be cached and existing connections reused. This is a simplified path, not a universal packet trace: HTTP/3 uses QUIC over UDP instead of TCP.",
    explanationMarkdown: `### Name resolution is not website authentication
The client needs an endpoint for a hostname. DNS resolution may use caches and recursive resolvers; it need not start from the DNS root for every request. DNS supplies naming information. Ordinary name resolution by itself is not a substitute for the server authentication performed when establishing HTTPS.

### Separate transport from protection
TCP provides a reliable ordered byte stream. It does not encrypt the application's bytes and does not preserve boundaries between application send calls. TLS negotiates protection and authenticates the server under its certificate/trust model, including checking the intended identity. Client-certificate authentication is optional, not assumed for an ordinary browser request.

### HTTP is the application protocol
HTTP describes requests, responses and their semantics. An application login session is a different concept from the network connection. A connection can be reused; multiple requests need not repeat every step. Proxies, redirects, protocol negotiation and connection racing can add detail.

### State your assumptions
This sequence describes a common fresh HTTP-over-TCP connection. TLS resumption/early data and HTTP/3 change details. QUIC incorporates TLS 1.3 for protection and runs over UDP. Do not claim every HTTPS request performs a TCP handshake or that a simple diagram captures a browser's exact packet timing.`,
    workedExamples: [
      {
        title: "A fresh connection, simplified",
        diagram: "https-request",
        markdown: `Suppose the browser has no reusable connection and needs an address for the requested hostname.

1. Resolve the hostname, possibly using cached DNS information.
2. Establish a TCP connection to a selected endpoint.
3. Negotiate TLS and validate the intended server identity.
4. Send the HTTP request and receive the response over the protected connection.

If name resolution succeeds but HTTPS fails, investigate the failing layer: reachability/transport, certificate identity and trust, TLS negotiation, then HTTP response behavior. Successful DNS alone does not prove the service is reachable or trusted.`,
      },
    ],
    misconceptions: [
      {
        claim: "TCP encrypts an HTTPS request.",
        correction:
          "TCP transports bytes. TLS provides the protection in this HTTP-over-TCP scenario.",
      },
      {
        claim: "One send call equals one receive call.",
        correction:
          "TCP is a byte stream. The application protocol needs its own message framing.",
      },
      {
        claim: "Every HTTPS request starts a new TCP connection.",
        correction: "Connections may be reused, and HTTP/3 uses QUIC over UDP.",
      },
    ],
    recallChecklist: [
      "Assign distinct responsibilities to DNS, transport, TLS and HTTP.",
      "Explain cache and connection-reuse caveats.",
      "Distinguish a connection from an application login session.",
      "State the HTTP/3 exception.",
    ],
    followups: [
      "Why can a valid DNS answer still lead to a certificate error?",
      "What must an application add when it needs message boundaries over TCP?",
    ],
    relatedIds: ["core:os:process-thread"],
    sources: [
      {
        title: "RFC 9110: HTTP Semantics",
        url: "https://www.rfc-editor.org/rfc/rfc9110.html",
        section: "4.2.2 https URI Scheme; 4.3.4 https Certificate Verification",
        version: "RFC 9110",
        consultedOn: "2026-11-01",
      },
      {
        title: "RFC 9293: TCP",
        url: "https://www.rfc-editor.org/rfc/rfc9293.html",
        section: "2.2 Key TCP Concepts",
        version: "RFC 9293",
        consultedOn: null,
      },
      {
        title: "RFC 9114: HTTP/3",
        url: "https://www.rfc-editor.org/rfc/rfc9114.html",
        section: "2 HTTP/3 Protocol Overview; 3 Connection Setup",
        version: "RFC 9114",
        consultedOn: null,
      },
    ],
    editorial: pendingReview,
  },
  {
    id: "core:oop:composition-injection",
    subject: "oop",
    topicId: "object-design",
    subtopicId: "composition",
    slug: "composition-injection",
    order: 0,
    title: "Composition and dependency injection",
    objective:
      "Make a dependency replaceable without contacting a real service in a test.",
    prompt:
      "How can composition and constructor injection make a notifier easier to test?",
    level: "Applied",
    kind: "Explain",
    status: "published",
    contentVersion: 1,
    prerequisites: ["Basic TypeScript classes, methods and interfaces."],
    prerequisiteIds: [],
    shortAnswer:
      "A notifier can have a sender instead of inheriting delivery behavior. Constructor injection supplies that sender through a small interface. A test can provide an implementation that records messages, while a real delivery adapter can be supplied elsewhere. This makes the dependency explicit and permits substitution; it does not automatically solve error handling or make inheritance universally wrong.",
    explanationMarkdown: `### Composition: has a dependency
The notifier delegates sending to a collaborator. That relationship is composition in the practical design sense used here: behavior is assembled from collaborating objects rather than inherited from a large delivery-service base class. It is not a claim about UML ownership or the collaborator's lifetime.

### Injection: supply the collaborator
The constructor receives a MessageSender. The notifier does not choose credentials, create a transport or contact a delivery service itself. The place composing the application decides which implementation to supply. No injection framework or service container is required for this example.

### Test behavior at the boundary
A recording implementation captures the text passed to send. The test can check that notify delegates the intended message without network activity. It does not prove that a real adapter delivers anything. If sending is asynchronous or can fail, model that contract explicitly; the synchronous void example intentionally leaves those production concerns out.

### TypeScript is not runtime validation
Interfaces are erased during compilation. Structural type checking helps establish that an implementation has the required shape; it does not validate untrusted runtime data. TypeScript private is a compile-time accessibility check, unlike JavaScript #private runtime fields. Inheritance is still useful when a subtype genuinely honors its base contract.`,
    workedExamples: [
      {
        title: "A recording sender",
        diagram: null,
        markdown: `TypeScript, strict mode. This original synchronous example performs no network or filesystem operations.

\`\`\`ts
${NOTIFIER_TYPESCRIPT}
\`\`\`

Expected recorded value: one string, Review processes and threads. Swapping the collaborator does not require changing Notifier. A thrown sender error would propagate here; decide whether that is the intended contract before adding a real adapter.`,
      },
    ],
    misconceptions: [
      {
        claim: "Dependency injection requires a framework.",
        correction:
          "Passing a collaborator to a constructor is injection; no container is required.",
      },
      {
        claim: "An interface checks incoming data at runtime.",
        correction:
          "TypeScript interfaces are compile-time constructs. Runtime input needs a separate validation boundary.",
      },
      {
        claim: "Composition means inheritance should never be used.",
        correction:
          "Choose based on the relationship and substitution contract, not an absolute slogan.",
      },
    ],
    recallChecklist: [
      "Identify who depends on whom.",
      "Distinguish composition from the act of injecting the collaborator.",
      "Describe exactly what the recording test proves and does not prove.",
      "Name one error/asynchrony concern omitted by this tiny example.",
    ],
    followups: [
      "How would the interface change if sending returned a Promise?",
      "When could inheritance be appropriate without violating substitutability?",
    ],
    relatedIds: ["core:os:process-thread"],
    sources: [
      {
        title: "TypeScript Handbook: Classes",
        url: "https://www.typescriptlang.org/docs/handbook/2/classes.html",
        section: "implements Clauses; Member Visibility; private and # fields",
        version: "Handbook / TypeScript 6.0.3 example",
        consultedOn: "2026-11-01",
      },
    ],
    editorial: pendingReview,
  },
  {
    id: "core:sql:left-join-counts",
    subject: "sql",
    topicId: "joins",
    subtopicId: "outer-join-counts",
    slug: "left-join-counts",
    order: 0,
    title: "Count employees with a LEFT JOIN",
    objective:
      "Retain empty departments and distinguish rows from non-null values.",
    prompt:
      "Return every department's ID, name and employee count, including departments with no employees. Order by department ID.",
    level: "Applied",
    kind: "Query",
    status: "published",
    contentVersion: 1,
    prerequisites: ["SELECT, a join condition and basic GROUP BY."],
    prerequisiteIds: [],
    shortAnswer:
      "Start from departments and LEFT JOIN employees on department ID. Group by the department ID and name, and count the non-null employee IDs with COUNT(e.id). An unmatched department contributes a null-extended row, so COUNT(*) would incorrectly count it as one employee. An employee whose department is NULL does not join to any department group. Use ORDER BY for deterministic output.",
    explanationMarkdown: `### Preserve the rows the question cares about
The left side is departments because every department must appear. A left join keeps an unmatched department and fills the employee-side columns with NULL. Grouping then combines each department's joined rows.

### Choose the expression you count
COUNT(*) counts input rows, including an unmatched department's null-extended row. COUNT(e.id) counts only non-null employee IDs. The employee primary key is non-null, so every matched employee contributes one. COUNT(e.salary) is different: a real employee can have a NULL salary and must still count as an employee.

### Watch predicates after the join
A condition such as WHERE e.salary > 0 can remove null-extended rows after joining, losing empty departments. Decide whether a condition belongs in ON (which rows match) or WHERE (which joined rows survive) according to the question. They are not interchangeable for outer joins.

### Describe the result, not the physical plan
The steps explain query semantics, not a promise that PostgreSQL physically executes clauses in that order. Rows are not guaranteed to arrive in department order without ORDER BY. This is a PostgreSQL 17 teaching example, not an executable practice service or an application schema.`,
    workedExamples: [
      {
        title: "Original teaching dataset",
        diagram: null,
        markdown: `All rows below are fictitious teaching data. Kabir has no department; Meera has no recorded salary. Research has no employees.

\`\`\`sql
${EMPLOYEE_FIXTURE_SQL}
\`\`\``,
      },
      {
        title: "Reference query and expected output",
        diagram: null,
        markdown: `\`\`\`sql
${DEPARTMENT_COUNTS_SQL}
\`\`\`

| id | name | employee_count |
| --- | --- | --- |
| 10 | Engineering | 2 |
| 20 | Support | 1 |
| 30 | Research | 0 |

This is the **reference query's expected output**, not a result from running a learner's query. There is no SQL execution in this stage. GROUP BY includes the department ID so two departments with the same name stay distinct.`,
      },
    ],
    misconceptions: [
      {
        claim: "COUNT(*) and COUNT(e.id) are equivalent after this LEFT JOIN.",
        correction:
          "COUNT(*) reports one for the unmatched Research row. COUNT(e.id) correctly reports zero employees.",
      },
      {
        claim: "COUNT(e.salary) counts employees.",
        correction:
          "It counts non-null salaries and would miss Meera. Choose a non-null employee identifier.",
      },
      {
        claim:
          "A WHERE filter on the employee side cannot affect empty departments.",
        correction:
          "A null-rejecting WHERE condition can remove the retained zero-match rows.",
      },
    ],
    recallChecklist: [
      "Explain why departments belongs on the left.",
      "Predict the null-extended Research row.",
      "Distinguish COUNT(*), COUNT(e.id) and COUNT(e.salary).",
      "Explain why the unassigned employee is absent from department counts.",
    ],
    followups: [
      "What changes when another empty department is added?",
      "How would you count only employees meeting a salary condition while still showing empty departments?",
    ],
    relatedIds: ["core:dbms:index-selection"],
    sources: [
      {
        title: "PostgreSQL: Table Expressions",
        url: "https://www.postgresql.org/docs/17/queries-table-expressions.html",
        section: "7.2.1.1 Joined Tables; 7.2.3 GROUP BY and HAVING",
        version: "PostgreSQL 17",
        consultedOn: "2026-11-01",
      },
      {
        title: "PostgreSQL: Aggregate Functions",
        url: "https://www.postgresql.org/docs/17/functions-aggregate.html",
        section: "9.21 count(*) and count(any)",
        version: "PostgreSQL 17",
        consultedOn: null,
      },
    ],
    editorial: pendingReview,
  },
  ...OS_EXPANSION,
  ...DBMS_EXPANSION,
  ...CN_EXPANSION,
  ...OOP_EXPANSION,
  ...SQL_EXPANSION,
] satisfies CoreStudyItem[];
