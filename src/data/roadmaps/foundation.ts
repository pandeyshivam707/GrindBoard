import type { RoadmapStage, RoadmapTopic } from "@/features/roadmaps/model";

export const ROADMAP_TOPICS: RoadmapTopic[] = [
  {
    id: "programming",
    title: "Be fluent in one programming language",
    why: "Remove syntax friction so you can spend an interview reasoning about a solution.",
    checklist: [
      "Write functions using loops, collections and clear input/output contracts.",
      "Trace mutation, scope and references; explain a failing test before changing the code.",
      "Choose boundary cases and state time and space costs instead of guessing.",
    ],
    resources: [
      { kind: "problem", id: "contains-duplicate" },
      { kind: "notes" },
    ],
    task: {
      title: "Trace and test a collection-based function in my main language",
      category: "DSA",
    },
  },
  {
    id: "arrays-hashing",
    title: "Arrays, strings and hashing",
    why: "Build the habit of moving from a correct baseline to a justified improvement.",
    checklist: [
      "Explain a brute-force approach before choosing a hash map or set.",
      "Test duplicates, empty input and missing matches.",
      "Compare the memory tradeoff of an indexed lookup with a repeated scan.",
    ],
    resources: [
      { kind: "problem", id: "two-sum" },
      { kind: "problem", id: "contains-duplicate" },
    ],
    task: {
      title: "Explain a baseline and a hashing solution for Two Sum",
      category: "DSA",
    },
  },
  {
    id: "search-stack",
    title: "Search, stacks and linked structures",
    why: "Practise invariants and pointer reasoning, not memorised snippets.",
    checklist: [
      "State the sorted-input precondition and loop invariant for binary search.",
      "Explain why a stack suits nested delimiters.",
      "Draw pointer updates before reversing a linked list; handle an empty list.",
    ],
    resources: [
      { kind: "problem", id: "binary-search" },
      { kind: "problem", id: "valid-parentheses" },
      { kind: "problem", id: "reverse-linked-list" },
    ],
    task: {
      title: "Practise binary search and explain its loop invariant",
      category: "DSA",
    },
  },
  {
    id: "graphs-dp",
    title: "Traversal and dynamic programming",
    why: "Broaden coding preparation when the selected role needs deeper algorithmic reasoning.",
    checklist: [
      "Model visited state and traversal boundaries for a grid or graph.",
      "Define a recurrence, base cases and evaluation order before coding.",
      "Explain when recursion needs an explicit stack or memoisation.",
    ],
    resources: [
      { kind: "problem", id: "number-of-islands" },
      { kind: "problem", id: "climbing-stairs" },
    ],
    task: {
      title: "Explain traversal state and a dynamic-programming recurrence",
      category: "DSA",
    },
  },
  {
    id: "systems",
    title: "Operating systems and networks",
    why: "Connect program behaviour to processes, concurrency and an actual network request.",
    checklist: [
      "Compare processes and threads without claiming that threads never have isolation costs.",
      "Trace DNS, connection establishment, TLS and HTTP, noting caching and protocol differences.",
      "Use a project example to discuss a race, timeout or failed request.",
    ],
    resources: [
      { kind: "core", id: "core:os:process-thread" },
      { kind: "core", id: "core:cn:https-request" },
      { kind: "recall", subject: "os" },
      { kind: "recall", subject: "cn" },
    ],
    task: {
      title: "Explain a process versus a thread and trace an HTTPS request",
      category: "Core CS",
    },
  },
  {
    id: "databases",
    title: "DBMS and SQL reasoning",
    why: "Explain query results and data correctness, not just SQL syntax.",
    checklist: [
      "Predict LEFT JOIN rows, NULL behaviour and the difference between COUNT(*) and COUNT(column).",
      "Explain why a planner can prefer a scan to an index.",
      "Discuss a transaction anomaly and the isolation guarantees relevant to it.",
    ],
    resources: [
      { kind: "core", id: "core:dbms:index-selection" },
      { kind: "core", id: "core:dbms:transactions-isolation" },
      { kind: "sql-practice", slug: "left-join-counts" },
      { kind: "recall", subject: "dbms" },
    ],
    task: {
      title:
        "Practise LEFT JOIN counts and explain an index-selection tradeoff",
      category: "Core CS",
    },
  },
  {
    id: "oop-design",
    title: "OOP and small design decisions",
    why: "Use responsibilities and testability to explain a design rather than reciting definitions.",
    checklist: [
      "Compare composition with inheritance for a changing requirement.",
      "Explain dependency injection with a replaceable service and a test double.",
      "Discuss the simplest design that solves the problem before adding abstractions.",
    ],
    resources: [
      { kind: "core", id: "core:oop:composition-injection" },
      { kind: "core", id: "core:oop:composition-inheritance" },
      { kind: "recall", subject: "oop" },
    ],
    task: {
      title:
        "Explain composition and dependency injection using a project example",
      category: "Core CS",
    },
  },
  {
    id: "quant-reasoning",
    title: "Quantitative aptitude and logical reasoning",
    why: "Prepare deliberate calculation and constraint reasoning when the assessment asks for them.",
    checklist: [
      "Review percentages, ratios, averages, time/work and data interpretation; check units.",
      "State assumptions while solving arrangements, sequences and constraint puzzles.",
      "Keep an error log separating calculation mistakes from misunderstood conditions.",
    ],
    resources: [{ kind: "notes" }],
    task: {
      title: "Practise quantitative reasoning and review my calculation errors",
      category: "Aptitude",
    },
  },
  {
    id: "verbal",
    title: "Verbal ability and clear communication",
    why: "Make your reasoning understandable, whether in a written assessment or a discussion.",
    checklist: [
      "Summarise a technical passage without changing its meaning.",
      "Practise sentence clarity and explain a solution aloud with explicit assumptions.",
      "Ask a clarifying question, then give a structured answer instead of rushing.",
    ],
    resources: [{ kind: "notes" }],
    task: {
      title:
        "Practise a concise spoken explanation and review a verbal passage",
      category: "Communication",
    },
  },
  {
    id: "project-explanation",
    title: "Explain a project and its tradeoffs",
    why: "Show evidence of engineering decisions you actually made.",
    checklist: [
      "Describe the user problem, your contribution and a request or data flow.",
      "Walk through a bug, how you diagnosed it and what the fix changed.",
      "Discuss a concrete design alternative, tests and a limitation honestly.",
    ],
    resources: [
      { kind: "core", id: "core:oop:composition-injection" },
      { kind: "notes" },
    ],
    task: {
      title:
        "Rehearse my project architecture, a debugging story and a tradeoff",
      category: "General study",
    },
  },
  {
    id: "resume",
    title: "Make the resume defensible",
    why: "Prepare to explain every skill and claim without inventing impact numbers.",
    checklist: [
      "Check that project links work and distinguish personal work from team work.",
      "Back each skill with a small example you can explain or demonstrate.",
      "Tailor evidence to the actual job description; remove claims you cannot support.",
    ],
    resources: [{ kind: "notes" }],
    task: {
      title:
        "Review my resume claims against a graduate software job description",
      category: "General study",
    },
  },
  {
    id: "behavioral",
    title: "Prepare honest behavioral examples",
    why: "Communicate how you collaborate, learn and handle uncertainty.",
    checklist: [
      "Prepare a situation, your action, the outcome and what you learned.",
      "Use real examples of feedback, disagreement, responsibility and a setback.",
      "Prepare questions about the role and team; do not memorise a fictional story.",
    ],
    resources: [{ kind: "notes" }],
    task: {
      title: "Rehearse real examples of feedback, teamwork and a setback",
      category: "Communication",
    },
  },
];

export const FOUNDATION_STAGES: RoadmapStage[] = [
  {
    id: "programming-foundation",
    title: "Programming fundamentals",
    purpose: "Start with correct, testable code in a language you can explain.",
    topicIds: ["programming"],
    sessions: { min: 3, max: 5 },
  },
  {
    id: "dsa-foundation",
    title: "DSA problem-solving",
    purpose:
      "Build reliable patterns, then extend into traversal and recurrence reasoning.",
    topicIds: ["arrays-hashing", "search-stack", "graphs-dp"],
    sessions: { min: 8, max: 14 },
  },
  {
    id: "core-foundation",
    title: "Core CS and SQL",
    purpose:
      "Connect OS, networks, databases, SQL and OOP to practical examples.",
    topicIds: ["systems", "databases", "oop-design"],
    sessions: { min: 6, max: 10 },
  },
  {
    id: "reasoning-foundation",
    title: "Quantitative and logical reasoning",
    purpose:
      "Practise calculation, constraints and reviewing errors when relevant to your assessment.",
    topicIds: ["quant-reasoning"],
    sessions: { min: 4, max: 7 },
  },
  {
    id: "communication-foundation",
    title: "Verbal ability and communication",
    purpose: "Make your explanation as deliberate as your code.",
    topicIds: ["verbal"],
    sessions: { min: 3, max: 5 },
  },
  {
    id: "project-foundation",
    title: "Projects and resume",
    purpose:
      "Prepare evidence, a clear technical walkthrough and honest limitations.",
    topicIds: ["project-explanation", "resume"],
    sessions: { min: 3, max: 5 },
  },
  {
    id: "interview-foundation",
    title: "Behavioral and HR preparation",
    purpose:
      "Finish with real examples, a mock conversation and questions for the team.",
    topicIds: ["behavioral"],
    sessions: { min: 2, max: 4 },
  },
];
