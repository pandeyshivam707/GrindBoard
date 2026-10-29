import fs from "node:fs";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const rows = JSON.parse(
  fs.readFileSync(new URL("src/data/grindboard-370.json", root), "utf8"),
);
const expected = {
  "Dynamic Programming": 51,
  Graph: 48,
  Arrays: 34,
  "Binary Trees": 32,
  Strings: 22,
  BST: 20,
  "Linked List": 17,
  Stack: 16,
  "Binary Search": 16,
  Greedy: 15,
  Heap: 13,
  Backtracking: 12,
  "Bit Manipulation": 11,
  Math: 11,
  Trie: 9,
  "Sliding Window": 8,
  Sorting: 7,
  Recursion: 7,
  Matrix: 6,
  "Two Pointers": 6,
  Intervals: 5,
  Queue: 4,
};
assert.equal(rows.length, 370);
const ids = new Set();
const counts = {};
for (const row of rows) {
  assert.match(row.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert(!ids.has(row.id), `Duplicate ID: ${row.id}`);
  ids.add(row.id);
  for (const field of [
    "title",
    "topic",
    "difficulty",
    "description",
    "sourceTopicUrl",
  ])
    assert.equal(typeof row[field], "string");
  assert(row.title.trim() && row.description.trim());
  assert(["Easy", "Medium", "Hard"].includes(row.difficulty));
  const url = new URL(row.sourceTopicUrl);
  assert.equal(url.protocol, "https:");
  assert.equal(url.hostname, "dsatracker.tech");
  assert(url.pathname.startsWith("/topic/"));
  counts[row.topic] = (counts[row.topic] ?? 0) + 1;
}
assert.deepEqual(counts, expected);
const legacy = fs.readFileSync(
  new URL("src/data/legacy-problems.ts", root),
  "utf8",
);
const legacyIds = [...legacy.matchAll(/\[\s*"([a-z0-9-]+)",\s*"/g)].map(
  (match) => match[1],
);
assert.equal(legacyIds.length, 26);
for (const id of legacyIds) assert(ids.has(id), `Missing legacy ID: ${id}`);
// A small quoted-CSV parser checks that JSON metadata and supplied summaries match the original CSV.
const csv = fs.readFileSync(
  new URL("data-imports/phase-02/grindboard-370.csv", root),
  "utf8",
);
const records = [];
let record = [];
let value = "";
let quoted = false;
for (let i = 0; i < csv.length; i++) {
  const char = csv[i];
  if (char === '"') {
    if (quoted && csv[i + 1] === '"') {
      value += '"';
      i++;
    } else quoted = !quoted;
  } else if (!quoted && char === ",") {
    record.push(value);
    value = "";
  } else if (!quoted && char === "\n") {
    record.push(value.replace(/\r$/, ""));
    records.push(record);
    record = [];
    value = "";
  } else value += char;
}
if (value || record.length) {
  record.push(value.replace(/\r$/, ""));
  records.push(record);
}
const header = records.shift();
assert.equal(records.length, 370);
records.forEach((columns, index) => {
  const row = Object.fromEntries(header.map((field, i) => [field, columns[i]]));
  for (const field of Object.keys(rows[index]))
    assert.equal(
      row[field],
      rows[index][field],
      `CSV mismatch ${row.id}: ${field}`,
    );
  assert.equal(row.practiceUrl, "");
});
console.log(
  `PASS: 370 entries, 22 topics, all 26 legacy IDs, valid source-link syntax, exact CSV/JSON metadata and summary parity. Root: ${fileURLToPath(root)}`,
);
console.log(
  "LIMITATIONS: 344 entries have no direct practice URL; source-topic URLs are references only. The separately indexed inorder traversal variant is retained. Source difficulties and descriptions are not independently audited problem statements.",
);
