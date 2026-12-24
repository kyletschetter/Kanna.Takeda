// One-shot migration: pull SERIES / WORK / PRODUCTS / NOTES / COMMERCE out of
// data.ts and write them as src/content/site.json — the file the admin panel
// edits. Run once; kept for provenance and in case content is ever re-derived.
//   node tools/migrate-content.mjs

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = await readFile(root + "src/content/data.ts", "utf8");
const lines = src.split("\n");

function arrayBlock(name) {
  const s = lines.findIndex((l) => l.startsWith(`export const ${name}`));
  if (s < 0) throw new Error(`${name}: not found`);
  let e = s;
  while (!lines[e].startsWith("];")) e++;
  const block = lines.slice(s, e + 1).join("\n");
  return block.replace(new RegExp(`^export const ${name}[^=]*=`), "");
}

const commerceLine = lines.find((l) => l.startsWith("export const COMMERCE"));
if (!commerceLine) throw new Error("COMMERCE: not found");
// Parenthesize: a bare { ... } would eval as a block, not an object literal.
const commerce = eval(`(${commerceLine.replace(/^export const COMMERCE[^=]*=/, "").replace(/;$/, "")})`);

const site = {
  commerce,
  series: eval(arrayBlock("SERIES")),
  work: eval(arrayBlock("WORK")),
  products: eval(arrayBlock("PRODUCTS")),
  notes: eval(arrayBlock("NOTES")),
};

const out = JSON.stringify(site, null, 2) + "\n";
await writeFile(root + "src/content/site.json", out, "utf8");
console.log(
  `site.json written: ${site.series.length} series, ${site.work.length} works, ` +
    `${site.products.length} products, ${site.notes.length} notes`
);