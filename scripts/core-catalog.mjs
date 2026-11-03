// Trusted repository data only. No learner input, network access or emitted JS.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const dataRoot = resolve(root, "src/data/core-cs");
const cache = new Map();
function load(path) {
  assert(
    !relative(dataRoot, path).startsWith(".."),
    "Only trusted Core data imports are allowed",
  );
  if (cache.has(path)) return cache.get(path);
  const exports = {};
  cache.set(path, exports);
  vm.runInNewContext(
    ts.transpileModule(readFileSync(path, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    {
      exports,
      require: (specifier) => {
        assert(
          specifier.startsWith("./"),
          "Core data must remain dependency-free",
        );
        return load(resolve(dirname(path), `${specifier}.ts`));
      },
    },
    { timeout: 1000 },
  );
  return exports;
}
const items = load(resolve(dataRoot, "items.ts")).CORE_ITEMS;
export const publishedCoreIds = Array.from(items)
  .filter((item) => item.status === "published")
  .map((item) => item.id)
  .sort();
assert.equal(new Set(publishedCoreIds).size, publishedCoreIds.length);
publishedCoreIds.forEach((id) =>
  assert.match(id, /^core:(os|dbms|cn|oop|sql):[a-z0-9]+(?:-[a-z0-9]+)*$/),
);
const manifest = `${JSON.stringify(publishedCoreIds, null, 2)}\n`;
const manifestPath = resolve(dataRoot, "published-ids.json");
if (process.argv.includes("--write")) writeFileSync(manifestPath, manifest);
else
  assert.equal(
    readFileSync(manifestPath, "utf8"),
    manifest,
    "Regenerate the thin published-ID manifest with node scripts/core-catalog.mjs --write",
  );

// Retired registry IDs remain forever. New published IDs require an additive seed.
const sql = readdirSync(resolve(root, "supabase/migrations"))
  .filter((name) => /core_concept_preferences|core_study_item_ids/.test(name))
  .map((name) =>
    readFileSync(resolve(root, "supabase/migrations", name), "utf8"),
  )
  .join("\n");
const seeded = new Set(
  Array.from(
    sql.matchAll(/\('(core:[a-z]+:[a-z0-9-]+)'\)/g),
    (match) => match[1],
  ),
);
if (!process.argv.includes("--write")) {
  publishedCoreIds.forEach((id) =>
    assert(seeded.has(id), `Missing registry seed: ${id}`),
  );
  assert.equal(seeded.size >= publishedCoreIds.length, true);
  console.log(
    `PASS: ${publishedCoreIds.length} published Core IDs match the thin manifest and additive registry seeds (${seeded.size} retained IDs).`,
  );
}
