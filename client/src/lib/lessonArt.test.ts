/**
 * lib/lessonArt.ts: the art placeholder's data (QA3-02).
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/lessonArt.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getCurricula } from "./catalog";
import { TRACKS } from "../data/tracks";
import { CURRICULUM_TINT, PLACEHOLDER_GLYPH, TRACK_TINT, placeholderLabel, tileFor, tintOf, tintOfTrack } from "./lessonArt";

test("every paid curriculum has its own tint, and an unknown one falls back to mauve", () => {
  const paid = getCurricula().filter((c) => c.audience === "paid").map((c) => c.id);
  assert.ok(paid.length >= 3);
  for (const id of paid) assert.match(tintOf(id), /^var\(--ctp-[a-z]+\)$/, id);
  assert.equal(new Set(paid.map(tintOf)).size, paid.length, "two paid curricula share a tint");
  assert.equal(tintOf(null), "var(--ctp-mauve)");
  assert.equal(tintOf("no-such-curriculum"), "var(--ctp-mauve)");
  for (const id of Object.keys(CURRICULUM_TINT)) assert.ok(paid.includes(id), `${id} is not a paid curriculum`);
});

// The sheet keys colour by TRACK (sheet-04 "Curriculum tracks"), not by grade
// band: both AI Studio tracks are purple, Coding Fundamentals is green. This
// replaces "every curriculum has its own tint" as the rule the pages follow
// (they call tintOfTrack); tintOf stays the fallback, tested above.
test("track colours follow the sheet's curriculum tracks, keyed by track", () => {
  assert.deepEqual(TRACK_TINT, {
    foundation: "var(--ctp-green)",
    languages: "var(--ctp-blue)",
    "ai-studio": "var(--ctp-mauve)",
    school: "var(--ctp-yellow)",
    genius: "var(--snap-pink)",
  });
  const byId = new Map(TRACKS.map((t) => [t.id, t]));
  for (const t of TRACKS) assert.ok(t.color, `${t.id} names no sheet colour`);
  assert.equal(tintOfTrack(byId.get("ai-studio"), "coding-g3-5-paid"), "var(--ctp-mauve)");
  assert.equal(tintOfTrack(byId.get("ai-studio-g6-8"), "coding-g6-8-paid"), "var(--ctp-mauve)");
  assert.equal(tintOfTrack(byId.get("coding-fundamentals"), "coding-g1-2-paid"), "var(--ctp-green)");
  // No track, or a track with no colour: the curriculum tint.
  assert.equal(tintOfTrack(undefined, "coding-g6-8-paid"), tintOf("coding-g6-8-paid"));
  assert.equal(tintOfTrack({}, "coding-g1-2-paid"), "var(--ctp-green)");
  assert.equal(tintOfTrack(null, null), "var(--ctp-mauve)");
});

test("the placeholder says the lesson number, and nothing for module art", () => {
  assert.equal(placeholderLabel(3), "Lesson 3");
  assert.equal(placeholderLabel(null), null);
  assert.equal(placeholderLabel(undefined), null);
  assert.equal(placeholderLabel(0), null);
});

test("the glyph is stroked path data in its own box", () => {
  assert.equal(PLACEHOLDER_GLYPH.viewBox, "0 0 24 24");
  assert.ok(PLACEHOLDER_GLYPH.paths.length > 0);
  for (const d of PLACEHOLDER_GLYPH.paths) assert.match(d, /^M[\d. lLMm-]+$/);
});

test("tileFor still names the -tile.webp beside a cover", () => {
  assert.equal(tileFor("/x/cover.png"), "/x/cover-tile.webp");
  assert.equal(tileFor("/x/cover.webp"), "/x/cover-tile.webp");
});
