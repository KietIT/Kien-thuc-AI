import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { practice } from "../src/practice.ts";
import { topics, interviews, titles, findPages } from "../src/library.ts";

const read = (name) => readFileSync(name, "utf8");
const data = JSON.parse(read("dist/library.json"));
assert.deepEqual(data, JSON.parse(read("public/library.json")));
const pages = new Map(data.map((p) => [p.id, p]));
const images = readdirSync("dist/pages");
const lessons = readdirSync("dist/lessons").filter((f) => f.endsWith(".mp4"));
assert.equal(lessons.length, pages.size);
let duration = 0,
  bytes = 0,
  cues = 0;
const narration = new Set();
const timings = JSON.parse(read("src/lessonTimes.json"));
const detailed = new Set();
let longSeconds = 0,
  longBytes = 0;
assert.equal(images.length, 412);
assert.equal(pages.size, images.length);
const books = topics
  .flatMap((t) => t.books)
  .concat(interviews)
  .sort((a, b) => a - b);
assert.deepEqual(
  books,
  titles.map((_, i) => i),
);
assert.equal(new Set(data.map((p) => p.book)).size, 24);
for (const p of data) {
  const base = "dist/lessons/" + p.id;
  const l = JSON.parse(read(base + ".json"));
  const full = JSON.parse(read("dist/pilot/" + p.id + ".json"));
  assert.equal(full.id, p.id);
  assert(full.duration > l.duration, p.id);
  assert.deepEqual(timings[p.id], [
    Math.round(full.duration),
    Math.round(l.duration),
  ]);
  for (const [i, c] of full.cues.entries()) {
    assert(
      c.text &&
        c.chapter &&
        c.start === (i ? full.cues[i - 1].end : 0) &&
        c.end > c.start,
      p.id,
    );
    if (c.board) assert(c.board[c.step], p.id);
    if (c.illustration) assert(pages.has(c.illustration), p.id);
  }
  assert.deepEqual(
    full.cues.filter((c) => c.region != null).map((c) => c.region),
    [...p.regions.map((_, i) => i), -1],
  );
  assert.equal(full.cues.at(-1).end, full.duration);
  detailed.add(full.cues.map((c) => c.text).join(" "));
  const big = statSync("dist/pilot/" + p.id + ".mp4").size;
  assert(big > 20000 && big === statSync("public/pilot/" + p.id + ".mp4").size);
  longSeconds += full.duration;
  longBytes += big;
  assert(l.id === p.id && l.title === p.title && l.cues.length >= 2, p.id);
  if (p.title !== "Trang bìa") {
    assert(l.version && l.cues.filter((c) => c.board).length >= 6, p.id);
    for (const cue of l.cues) {
      assert(cue.chapter, p.id);
      if (cue.board) assert(cue.board[cue.step], p.id);
      if (cue.illustration) assert(pages.has(cue.illustration), p.id);
    }
  }
  assert.deepEqual(
    l.cues.filter((c) => c.region !== null).map((c) => c.region),
    [...p.regions.map((_, i) => i), -1],
    p.id,
  );
  assert(l.cues.at(-1).region === -1 && l.cues.at(-1).end === l.duration, p.id);
  for (const [i, c] of l.cues.entries()) {
    assert(
      c.text.trim() &&
        c.start === (i ? l.cues[i - 1].end : 0) &&
        c.end > c.start,
      p.id,
    );
  }
  narration.add(l.cues.map((c) => c.text).join(" "));
  const size = statSync(base + ".mp4").size;
  assert(
    size > 20000 && size === statSync("public/lessons/" + p.id + ".mp4").size,
    p.id,
  );
  duration += l.duration;
  bytes += size;
  cues += l.cues.length;
  assert(p.title && p.text.trim() && images.includes(p.id + ".png"), p.id);
  const img = readFileSync("dist/pages/" + p.id + ".png");
  const w = img.readUInt32BE(16),
    h = img.readUInt32BE(20);
  for (const [x, y, r, d] of p.regions)
    assert(x >= 0 && y >= 0 && x < r && y < d && r <= w && d <= h, p.id);
}
assert.equal(narration.size, pages.size);
assert.equal(detailed.size, pages.size);
for (const [id, q, a] of practice)
  assert(pages.has(id) && q.length > 5 && a.length > 10, id);
assert(findPages(data, "xac suat co dieu kien").some((p) => p.id === "07-07"));
console.log({
  pages: pages.size,
  videos: lessons.length + detailed.size,
  detailed: {
    count: detailed.size,
    seconds: Math.round(longSeconds),
    bytes: longBytes,
  },
  aiHandbook: lessons.filter((f) => f.startsWith("16-")).length,
  seconds: Math.round(duration),
  bytes,
  cues,
  books: books.length,
  practice: practice.length,
  sections: data.flatMap((p) => p.regions).length,
  edited: data.filter((p) => p.edited).length,
});
