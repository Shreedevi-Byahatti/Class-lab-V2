// Batch 8.7: balance where the correct option lands ON SCREEN in the M8 quizzes.
// ConceptBeats.tsx (~1719-1727) shows a non-balanced lesson's options in a
// seeded order fixed by (caption, beatIndex). So choose, per question, which
// JSON index holds the key, such that across a lesson's 8 questions:
//   screen slot A-D is used exactly twice each, never the same slot twice in a row,
//   JSON index 0-3 is also used exactly twice each (the reviewer's rule),
// changing as few questions as possible. Moving the key = swapping two options
// (each keeps its own feedback). Usage: node scripts/balance-quiz-screen.mjs [--write]
import { readFileSync, writeFileSync } from "node:fs";
const D = new URL("../client/src/data/projects/", import.meta.url).pathname;
const IDS = ["voice-l1-hatchs-voice", "voice-l2-say-what", "voice-l3-context", "voice-l4-check", "voice-l5-sounds-right", "voice-l6-rules", "voice-l7-break-repair", "voice-l8-learner"];
const WRITE = process.argv.includes("--write");
function order(caption, beatIndex, n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  const q = `${caption ?? ""}#${beatIndex}`;
  let seed = 2166136261;
  for (let k = 0; k < q.length; k++) seed = Math.imul(seed ^ q.charCodeAt(k), 16777619) >>> 0;
  for (let i = n - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function* perms(counts, len, prev, acc) {
  if (acc.length === len) { yield acc.slice(); return; }
  for (let s = 0; s < counts.length; s++) {
    if (!counts[s] || s === prev) continue;
    counts[s]--; acc.push(s);
    yield* perms(counts, len, s, acc);
    acc.pop(); counts[s]++;
  }
}
for (const id of IDS) {
  const path = D + id + ".json";
  const d = JSON.parse(readFileSync(path, "utf8"));
  const qs = [];
  for (const t of d.tasks) (t.theory?.beats ?? []).forEach((b, bi) => {
    if (b.type === "question" && b.options) qs.push({ b, ord: order(b.caption, bi, b.options.length), right: b.options.findIndex((o) => o.correct) });
  });
  if (qs.length !== 8 || qs.some((q) => q.b.options.length !== 4)) { console.log(id, "SKIP: expected 8 four-option questions"); continue; }
  const cur = qs.map((q) => q.ord.indexOf(q.right));
  let best = null;
  for (const target of perms([2, 2, 2, 2], 8, -1, [])) {
    const json = target.map((s, i) => qs[i].ord[s]);
    const c = [0, 0, 0, 0]; json.forEach((j) => c[j]++);
    if (c.some((x) => x !== 2)) continue;
    const kept = target.filter((s, i) => s === cur[i]).length;
    if (!best || kept > best.kept) best = { target, json, kept };
  }
  if (!best) { console.log(id, "NO SOLUTION"); continue; }
  qs.forEach((q, i) => {
    const to = best.json[i];
    if (to !== q.right) [q.b.options[q.right], q.b.options[to]] = [q.b.options[to], q.b.options[q.right]];
  });
  console.log(id.padEnd(24), "screen", cur.join(""), "->", best.target.join(""), " json", best.json.join(""), ` (${8 - best.kept} moved)`);
  if (WRITE) writeFileSync(path, JSON.stringify(d, null, 2) + "\n");
}
