import type { CoreSubject } from "@/features/core-cs/model";

export const CORE_SUBJECTS = [
  {
    id: "os",
    title: "Operating Systems",
    shortTitle: "OS",
    order: 0,
    description:
      "Understand how programs share processors, memory and resources.",
    topics: [
      {
        id: "processes",
        title: "Processes & threads",
        order: 0,
        description:
          "Separate a program's resources from the execution taking place inside it.",
        subtopics: [
          { id: "execution-context", title: "Execution context", order: 0 },
          {
            id: "context-switching",
            title: "Switching & scheduling",
            order: 1,
          },
        ],
      },
      {
        id: "synchronization",
        title: "Synchronization",
        order: 1,
        description: "Protect shared invariants and reason about liveness.",
        subtopics: [
          { id: "critical-sections", title: "Critical sections", order: 0 },
          { id: "liveness", title: "Deadlock & starvation", order: 1 },
        ],
      },
      {
        id: "memory",
        title: "Memory management",
        order: 2,
        description:
          "Translate addresses and distinguish different kinds of page fault.",
        subtopics: [
          { id: "paging", title: "Virtual memory & paging", order: 0 },
        ],
      },
    ],
  },
  {
    id: "dbms",
    title: "Database Management Systems",
    shortTitle: "DBMS",
    order: 1,
    description:
      "Reason about data, access paths and the trade-offs behind a database query.",
    topics: [
      {
        id: "access-paths",
        title: "Indexes & access paths",
        order: 0,
        description:
          "Understand why the cheapest access path depends on the query and the data.",
        subtopics: [
          { id: "index-selection", title: "Index selection", order: 0 },
        ],
      },
      {
        id: "relational-model",
        title: "Relational design",
        order: 1,
        description:
          "Express valid identities, relationships and dependencies.",
        subtopics: [
          { id: "constraints", title: "Keys & constraints", order: 0 },
          { id: "normalization", title: "Normalization", order: 1 },
        ],
      },
      {
        id: "transactions",
        title: "Transactions",
        order: 2,
        description: "Separate atomicity from concurrency guarantees.",
        subtopics: [
          { id: "isolation", title: "Isolation & anomalies", order: 0 },
        ],
      },
      {
        id: "query-semantics",
        title: "Query semantics",
        order: 3,
        description:
          "Predict matching and missing rows before optimizing queries.",
        subtopics: [{ id: "joins-and-null", title: "Joins & NULL", order: 0 }],
      },
    ],
  },
  {
    id: "cn",
    title: "Computer Networks",
    shortTitle: "Networks",
    order: 2,
    description:
      "Connect DNS, transport, TLS and HTTP to a request you can explain.",
    topics: [
      {
        id: "web-requests",
        title: "A web request",
        order: 0,
        description:
          "Follow a request across layers without confusing their responsibilities.",
        subtopics: [
          { id: "https", title: "HTTPS connections", order: 0 },
          { id: "http-semantics", title: "HTTP methods & retries", order: 1 },
        ],
      },
      {
        id: "transport",
        title: "Transport protocols",
        order: 1,
        description:
          "Choose stream or datagram properties and frame application messages.",
        subtopics: [
          { id: "byte-streams", title: "TCP message framing", order: 0 },
          { id: "transport-choice", title: "TCP & UDP", order: 1 },
        ],
      },
      {
        id: "naming",
        title: "Naming & resolution",
        order: 2,
        description: "Follow delegations and reason about cached records.",
        subtopics: [
          { id: "resolution-caching", title: "DNS & caching", order: 0 },
        ],
      },
    ],
  },
  {
    id: "oop",
    title: "Object-Oriented Programming",
    shortTitle: "OOP",
    order: 3,
    description:
      "Use objects and interfaces to make dependencies explicit and code easier to test.",
    topics: [
      {
        id: "object-design",
        title: "Object relationships",
        order: 0,
        description:
          "Choose useful boundaries instead of defaulting to inheritance.",
        subtopics: [
          { id: "composition", title: "Composition & injection", order: 0 },
          {
            id: "encapsulation",
            title: "Encapsulation & abstraction",
            order: 1,
          },
          {
            id: "substitutability",
            title: "Behavioral substitutability",
            order: 2,
          },
        ],
      },
      {
        id: "polymorphism",
        title: "Polymorphism",
        order: 1,
        description:
          "Separate interface contracts, dispatch and overload selection.",
        subtopics: [
          {
            id: "interfaces-dispatch",
            title: "Interfaces & dispatch",
            order: 0,
          },
          {
            id: "method-dispatch",
            title: "Overriding & overloading",
            order: 1,
          },
        ],
      },
    ],
  },
  {
    id: "sql",
    title: "SQL practice",
    shortTitle: "SQL",
    order: 4,
    description:
      "Read a small dataset, write a query and explain exactly which rows it returns.",
    topics: [
      {
        id: "joins",
        title: "Joins & aggregation",
        order: 0,
        description:
          "Keep zero-match rows and count what the question actually asks for.",
        subtopics: [
          { id: "outer-join-counts", title: "Outer-join counts", order: 0 },
        ],
      },
      {
        id: "query-basics",
        title: "Predicates & NULL",
        order: 1,
        description: "State which rows qualify when information is missing.",
        subtopics: [
          { id: "null-predicates", title: "NULL comparisons", order: 0 },
        ],
      },
      {
        id: "aggregation",
        title: "Groups & windows",
        order: 2,
        description:
          "Choose the right population, denominator and ranking rule.",
        subtopics: [
          { id: "group-filters", title: "GROUP BY & HAVING", order: 0 },
          { id: "window-ranking", title: "Salary ranking & ties", order: 1 },
        ],
      },
      {
        id: "subqueries",
        title: "Subqueries",
        order: 3,
        description: "Express existence and absence without multiplying rows.",
        subtopics: [
          { id: "existence", title: "EXISTS & NOT EXISTS", order: 0 },
        ],
      },
    ],
  },
] satisfies CoreSubject[];

export function getCoreSubject(id: string): CoreSubject | undefined {
  return CORE_SUBJECTS.find((subject) => subject.id === id);
}
