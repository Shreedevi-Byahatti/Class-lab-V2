/**
 * lib/lessonArt.ts: the art placeholder's data (QA3-02).
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/lessonArt.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getCurricula } from "./catalog";
import { CURRICULUM_TINT, PLACEHOLDER_GLYPH, placeholderLabel, tileFor, tintOf } from "./lessonArt";

test("every paid curriculum has its own tint, and an unknown one falls back to mauve", () => {
  const paid = getCurricula().filter((c) => c.audience === "paid").map((c) => c.id);
  assert.ok(paid.length >= 3);
  for (const id of paid) assert.match(tintOf(id), /^var\(--ctp-[a-z]+\)$/, id);
  assert.equal(new Set(paid.map(tintOf)).size, paid.length, "two paid curricula share a tint");
  assert.equal(tintOf(null), "var(--ctp-mauve)");
  assert.equal(tintOf("no-such-curriculum"), "var(--ctp-mauve)");
  for (const id of Object.keys(CURRICULUM_TINT)) assert.ok(paid.includes(id), `${id} is not a paid curriculum`);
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
