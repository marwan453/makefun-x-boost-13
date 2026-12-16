// Validate the four X-boost quote posts and copy POSTS.json to the output dir.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const raw = readFileSync(join(botDir, "POSTS.json"));
const data = JSON.parse(raw.toString("utf8"));

if (!Array.isArray(data.posts) || data.posts.length !== 4) {
  throw new Error("POSTS.json must list exactly 4 posts");
}
const seen = new Set<string>();
for (const url of data.posts) {
  const m = /^https:\/\/x\.com\/bangdemarwan12\/status\/(\d+)$/.exec(url);
  if (!m) throw new Error(`unexpected post URL: ${url}`);
  if (seen.has(m[1])) throw new Error(`duplicate post id: ${m[1]}`);
  seen.add(m[1]);
}

// The details array must describe the same four posts, in order, each tied
// to a distinct pool post and carrying the quote text that was posted.
if (!Array.isArray(data.details) || data.details.length !== data.posts.length) {
  throw new Error("POSTS.json details must match the posts list");
}
const quoted = new Set<string>();
data.details.forEach((d: any, i: number) => {
  if (d.post !== data.posts[i]) throw new Error(`details[${i}] post mismatch`);
  if (!/^\d+$/.test(d.quotes ?? "")) throw new Error(`details[${i}] quotes id missing`);
  if (quoted.has(d.quotes)) throw new Error(`details[${i}] quotes a pool post twice`);
  quoted.add(d.quotes);
  if (!d.story || !d.text?.includes("@makefunai") || !d.text?.includes("make.fun")) {
    throw new Error(`details[${i}] story/text incomplete`);
  }
});

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "POSTS.json");
writeFileSync(outPath, raw);
const copied = readFileSync(outPath);
if (!copied.equals(raw)) throw new Error("copied POSTS.json differs from the original");
console.log(
  `validated ${data.posts.length} posts, verified details, and copied POSTS.json (${raw.length} bytes)`,
);
