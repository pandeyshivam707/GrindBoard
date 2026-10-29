import type { Problem } from "@/types/workspace";

export const TOPICS = [
  { name: "Arrays & Hashing", color: "#2c9a62" },
  { name: "Binary Search", color: "#477ad3" },
  { name: "Strings", color: "#65a67b" },
  { name: "Linked Lists", color: "#8e9e78" },
  { name: "Trees & Graphs", color: "#d57751" },
  { name: "Dynamic Programming", color: "#d9a16a" },
] as const;

const rows: [string, string, Problem["difficulty"], number][] = [
  ["two-sum", "Two Sum", "Easy", 0],
  ["contains-duplicate", "Contains Duplicate", "Easy", 0],
  [
    "best-time-to-buy-and-sell-stock",
    "Best Time to Buy and Sell Stock",
    "Easy",
    0,
  ],
  ["product-of-array-except-self", "Product of Array Except Self", "Medium", 0],
  ["top-k-frequent-elements", "Top K Frequent Elements", "Medium", 0],
  ["binary-search", "Binary Search", "Easy", 1],
  ["search-insert-position", "Search Insert Position", "Easy", 1],
  [
    "search-in-rotated-sorted-array",
    "Search in Rotated Sorted Array",
    "Medium",
    1,
  ],
  [
    "find-minimum-in-rotated-sorted-array",
    "Find Minimum in Rotated Sorted Array",
    "Medium",
    1,
  ],
  ["valid-parentheses", "Valid Parentheses", "Easy", 2],
  [
    "longest-substring-without-repeating-characters",
    "Longest Substring Without Repeating Characters",
    "Medium",
    2,
  ],
  ["valid-anagram", "Valid Anagram", "Easy", 2],
  ["group-anagrams", "Group Anagrams", "Medium", 2],
  ["minimum-window-substring", "Minimum Window Substring", "Hard", 2],
  ["reverse-linked-list", "Reverse Linked List", "Easy", 3],
  ["merge-two-sorted-lists", "Merge Two Sorted Lists", "Easy", 3],
  ["linked-list-cycle", "Linked List Cycle", "Easy", 3],
  ["reorder-list", "Reorder List", "Medium", 3],
  ["invert-binary-tree", "Invert Binary Tree", "Easy", 4],
  ["maximum-depth-of-binary-tree", "Maximum Depth of Binary Tree", "Easy", 4],
  ["number-of-islands", "Number of Islands", "Medium", 4],
  ["course-schedule", "Course Schedule", "Medium", 4],
  ["climbing-stairs", "Climbing Stairs", "Easy", 5],
  ["maximum-subarray", "Maximum Subarray", "Medium", 5],
  ["house-robber", "House Robber", "Medium", 5],
  ["coin-change", "Coin Change", "Medium", 5],
];

export const PROBLEMS: readonly Problem[] = rows.map(
  ([id, title, difficulty, topic]) => ({
    id,
    title,
    difficulty,
    topic: TOPICS[topic].name,
    url: `https://leetcode.com/problems/${id}/`,
  }),
);

export const PROBLEM_BY_ID = Object.fromEntries(
  PROBLEMS.map((problem) => [problem.id, problem]),
) as Record<string, Problem | undefined>;
