// Guard for the 17 December Boost-X entry.
// Scoring happens on X; this program proves the handed-in list is
// well formed, rejects duplicates and below-floor ids, and mirrors
// the list unchanged into the output folder for the house to read.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const FLOOR = 2130763312912814529n;
const STATUS =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)\/?(?:[?#].*)?$/;

const src = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const file = join(src, "POSTS.json");

function fail(msg: string): never {
  console.error(`boost-x-dec17: ${msg}`);
  process.exit(1);
}

let doc: unknown;
try {
  doc = JSON.parse(readFileSync(file, "utf8"));
} catch {
  fail("POSTS.json is not readable JSON");
}
const posts =
  doc !== null && typeof doc === "object" && !Array.isArray(doc)
    ? (doc as { posts?: unknown }).posts
    : undefined;
if (!Array.isArray(posts)) fail("POSTS.json needs a posts array");
if (posts.length < 1 || posts.length > 4)
  fail(`expected 1-4 posts, got ${posts.length}`);

const authors = new Set<string>();
const ids = new Set<string>();
posts.forEach((value, i) => {
  if (typeof value !== "string" || value.trim() !== value || !value)
    fail(`posts[${i}] is not a clean URL`);
  const m = STATUS.exec(value);
  if (!m) fail(`posts[${i}] is not an X status URL`);
  authors.add(m[1].toLowerCase());
  if (ids.has(m[2])) fail(`status ${m[2]} duplicated`);
  ids.add(m[2]);
  if (BigInt(m[2]) < FLOOR) fail(`status ${m[2]} below pool floor`);
});
if (authors.size !== 1) fail(`posts span ${authors.size} accounts`);
if (authors.has("makefunai")) fail("posts must not be @makefunai's own");

mkdirSync(out, { recursive: true });
const dest = join(out, "POSTS.json");
copyFileSync(file, dest);
if (!readFileSync(dest).equals(readFileSync(file)))
  fail("mirrored POSTS.json differs");
console.log(
  `boost-x-dec17: ${posts.length} posts by @${[...authors][0]} validated`,
);
