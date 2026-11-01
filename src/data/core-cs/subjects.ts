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
        subtopics: [{ id: "https", title: "HTTPS connections", order: 0 }],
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
    ],
  },
] satisfies CoreSubject[];

export function getCoreSubject(id: string): CoreSubject | undefined {
  return CORE_SUBJECTS.find((subject) => subject.id === id);
}
