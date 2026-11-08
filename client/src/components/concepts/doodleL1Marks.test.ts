/** Lesson 1 review (P1): no mark means two things, verdicts are words, and the
 *  final check's Q2 picture shows what its question says. Reads the source
 *  and the SVG as text: the components import CSS, which node cannot load. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), "utf8");
const play = here("../../lib/blockly/stages/DoodlePlay.tsx");
const lessons = here("./DoodlePictureLessons.tsx");
const svg = here("../../../public/tiny/doodle/diagrams/l1-check-the-name.svg");

test("no '?' glyph is drawn as a picture: the empty AI window and Not sure differ", () => {
  for (const [name, src] of [["DoodlePlay", play], ["DoodlePictureLessons", lessons]] as const) {
    assert.doesNotMatch(src, />\?</, `${name} draws a bare "?"`);
    assert.doesNotMatch(src, /(['"])\?\1|\? →|→ \?/, `${name} uses "?" as a picture`);
  }
  assert.match(play, /"No answer"/, "the empty AI window says so in words");
  assert.match(play, /kind === "unsure"/, "Not sure has its own picture");
  assert.match(play, /ShapePicture kind=\{k \?\? "unsure"\}/, "the Not sure choice uses it");
});

test("verdicts are words, never a bare = or ≠", () => {
  for (const src of [play, lessons]) {
    assert.doesNotMatch(src, /≠/);
    assert.doesNotMatch(src, /aria-hidden>=</);
  }
  for (const word of ["✓ Match", "✗ No match", "Not sure", "Neither"]) assert.ok(play.includes(`"${word}"`), word);
});

test("final check Q2 picture: the child drew a CIRCLE, the AI says TRIANGLE, and no answer is given away", () => {
  const box = (x: number) => (x < 300 ? "left" : "right");
  const circle = /<circle cx="(\d+)"/.exec(svg);
  const triangle = /<path d="m(\d+) \d+-73 117h146Z"/.exec(svg);
  assert.ok(circle && triangle, "one circle drawing and one triangle drawing");
  assert.equal(box(Number(circle![1])), "left", "the circle is the child's drawing (left)");
  assert.equal(box(Number(triangle![1])), "right", "the triangle is the AI's answer (right)");
  assert.match(svg, />You drew</);
  assert.match(svg, />AI says</);
  assert.match(svg, /You drew a circle\. The AI says Triangle\./, "the accessible title matches the question");
  assert.doesNotMatch(svg, /#d35353/, "no red cross: the child decides if it matches");
});
