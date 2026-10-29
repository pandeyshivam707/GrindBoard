import raw from "./grindboard-370.json";
import { LEGACY_PROBLEMS } from "./legacy-problems";
import type { Problem } from "@/types/workspace";

// Preserve supplied metadata verbatim. Never derive new practice URLs from IDs.
const imported = raw as readonly Omit<Problem, "url">[];
const legacyOrder = new Map(
  LEGACY_PROBLEMS.map((problem, index) => [problem.id, index]),
);
export const PROBLEMS: readonly Problem[] = [...imported]
  .sort((a, b) => (legacyOrder.get(a.id) ?? 26) - (legacyOrder.get(b.id) ?? 26))
  .map((problem) => ({
    ...problem,
    url: LEGACY_PROBLEMS.find((old) => old.id === problem.id)?.url ?? "",
  }));
export const PROBLEM_BY_ID: Readonly<Record<string, Problem | undefined>> =
  Object.assign(
    Object.create(null),
    Object.fromEntries(PROBLEMS.map((problem) => [problem.id, problem])),
  );
const colors = [
  "#2c9a62",
  "#477ad3",
  "#65a67b",
  "#8e9e78",
  "#d57751",
  "#d9a16a",
];
export const TOPICS = [
  ...new Set(PROBLEMS.map((problem) => problem.topic)),
].map((name, index) => ({ name, color: colors[index % colors.length] }));
