/** The geometry check that stops a board saving a name that contradicts the drawing. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { strokesToPixels } from "../trainer/strokes";
import type { Stroke } from "../trainer/raster";
import { rasterize } from "../trainer/raster";
import { PACKS } from "../trainer/packs";
import { shapeLooks } from "./shapeLooks";

const looks = (s: Stroke[]) => shapeLooks(strokesToPixels(s));
const tri = (a: [number, number], b: [number, number], c: [number, number]): Stroke[] => [[a, b, c, a]];
const ring = (rx = 0.35, ry = 0.35, upTo = 1): Stroke[] => [Array.from({ length: 33 }, (_, i) => {
  const t = (i / 32) * Math.PI * 2 * upTo; return [0.5 + rx * Math.cos(t), 0.5 + ry * Math.sin(t)] as [number, number];
})];
const wobble = (s: Stroke[], amt = 0.03): Stroke[] => s.map((st) => st.flatMap((p, i) => {
  const q = st[i + 1]; if (!q) return [p];
  return [p, [(p[0] + q[0]) / 2 + (i % 2 ? amt : -amt), (p[1] + q[1]) / 2 + (i % 2 ? -amt : amt)] as [number, number]];
}));

test("the pad triangle that slipped through on staging is a triangle (child's thicker pen)", () => {
  // the same geometry as the staging play-through drawing (apex 0.18, base 0.756)
  assert.equal(looks(tri([0.5, 0.18], [0.82, 0.756], [0.18, 0.756])), "triangle");
  assert.equal(looks(tri([0.5, 0.05], [0.95, 0.95], [0.05, 0.95])), "triangle");
  assert.equal(looks(tri([0.5, 0.1], [0.4, 0.9], [0.6, 0.9])), "triangle");
});

test("drawn triangles look like triangles, whichever way they point", () => {
  assert.equal(looks(tri([0.5, 0.15], [0.15, 0.85], [0.85, 0.85])), "triangle");
  assert.equal(looks(tri([0.15, 0.15], [0.85, 0.15], [0.5, 0.85])), "triangle");
  assert.equal(looks(tri([0.15, 0.15], [0.15, 0.85], [0.85, 0.5])), "triangle");
  assert.equal(looks(tri([0.85, 0.15], [0.85, 0.85], [0.15, 0.5])), "triangle");
  // a very wobbly hand: no answer is fine (never refused), a wrong answer is not
  assert.notEqual(looks(wobble(tri([0.5, 0.15], [0.15, 0.85], [0.85, 0.85]))), "circle");
});

test("drawn circles look like circles", () => {
  assert.equal(looks(ring()), "circle");
  assert.equal(looks(wobble(ring())), "circle");
});

test("unsure means no answer: half a circle, a squiggle, a blank pad", () => {
  assert.equal(looks(ring(0.35, 0.35, 0.55)), null);
  assert.equal(looks([[[0.2, 0.5], [0.3, 0.45], [0.4, 0.55], [0.5, 0.45], [0.6, 0.55], [0.7, 0.5]]]), null);
  assert.equal(looks([]), null);
});

const all = Object.entries(PACKS).flatMap(([pid, p]) => p.cards.map((c) => ({ where: `${pid}:${c.id}`, ...c })));

test("no Teach the Machine drawing of another kind is called a circle or a triangle, at either pen", () => {
  // clouds, stars, hearts, the half shape (Blip's G3-5 rockets are a known
  // limit: this check runs only on the G1-2 drawing boards, see shapeLooks.ts)
  for (const c of all.filter((c) => c.where.startsWith("doodle") && c.classId !== "circle" && c.classId !== "triangle")) {
    assert.equal(shapeLooks(rasterize(c.doodle)), null, c.where);
    assert.equal(shapeLooks(strokesToPixels(c.doodle as Stroke[])), null, `${c.where} (pad pen)`);
  }
});

test("a child's tree, house, rocket or ice cream is not a triangle", () => {
  const kid: Record<string, Stroke[]> = {
    tree: [[[0.5, 0.1], [0.8, 0.65], [0.2, 0.65], [0.5, 0.1]], [[0.45, 0.65], [0.45, 0.9], [0.55, 0.9], [0.55, 0.65]]],
    house: [[[0.2, 0.45], [0.5, 0.15], [0.8, 0.45], [0.8, 0.9], [0.2, 0.9], [0.2, 0.45], [0.8, 0.45]]],
    rocket: [[[0.5, 0.1], [0.65, 0.4], [0.65, 0.75], [0.35, 0.75], [0.35, 0.4], [0.5, 0.1]], [[0.35, 0.6], [0.22, 0.82], [0.35, 0.75]], [[0.65, 0.6], [0.78, 0.82], [0.65, 0.75]]],
    icecream: [[[0.3, 0.4], [0.7, 0.4], [0.5, 0.92], [0.3, 0.4]], Array.from({ length: 17 }, (_, i) => { const t = Math.PI + (i / 16) * Math.PI; return [0.5 + 0.2 * Math.cos(t), 0.4 + 0.2 * Math.sin(t)] as [number, number]; })],
  };
  for (const [name, s] of Object.entries(kid)) {
    assert.equal(looks(s), null, `${name} (pad pen)`);
    assert.equal(shapeLooks(rasterize(s)), null, name);
  }
});

test("pack circles are never called triangles, pack triangles never circles", () => {
  for (const c of all.filter((c) => c.classId === "circle" && !["sneaky-card", "l6-wrong", "l6-redrawn"].includes(c.id))) assert.notEqual(shapeLooks(rasterize(c.doodle)), "triangle", c.where);
  for (const c of all.filter((c) => c.classId === "triangle")) assert.notEqual(shapeLooks(rasterize(c.doodle)), "circle", c.where);
});

test("the lesson cards a child is asked about are recognised", () => {
  // the L3 "triangle with a gap" is open on purpose: no answer, like half a circle
  for (const c of all.filter((c) => c.classId === "triangle" && !c.tag?.includes("gap"))) assert.equal(shapeLooks(rasterize(c.doodle)), "triangle", c.where);
  for (const c of all.filter((c) => c.tag?.includes("gap"))) assert.equal(shapeLooks(rasterize(c.doodle)), null, c.where);
  const plain = all.filter((c) => c.classId === "circle" && !c.tag && /^(doodle-practice|doodle-l1-teacher|doodle-l6-sneaky)$/.test(c.where.split(":")[0]) && c.id !== "sneaky-card");
  assert.ok(plain.length >= 10);
  for (const c of plain) assert.equal(shapeLooks(rasterize(c.doodle)), "circle", c.where);
  // the sneaky card is a triangle saved under Circle: geometry sees the triangle
  assert.equal(shapeLooks(rasterize(all.find((c) => c.id === "sneaky-card")!.doodle)), "triangle");
});
