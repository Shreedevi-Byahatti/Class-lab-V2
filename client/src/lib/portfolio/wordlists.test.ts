/**
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/wordlists.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WALL_ADJECTIVES, WALL_NOUNS, rollWallNames } from "./wordlists.ts";

test("every possible pair passes the server's wall-name check", () => {
  for (const a of WALL_ADJECTIVES) for (const b of WALL_NOUNS) {
    const n = `${a} ${b}`;
    assert.match(n, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
    assert.ok(n.length <= 32, n);
  }
});

test("rollWallNames gives distinct names", () => {
  let i = 0;
  const seq = [0, 0, 0.5, 0.5, 0.99, 0.99, 0, 0];
  const names = rollWallNames(3, () => seq[i++ % seq.length]);
  assert.equal(new Set(names).size, 3);
  assert.equal(rollWallNames(5).length, 5);
});

test("one set never repeats a word (QA2-18)", () => {
  for (let k = 0; k < 500; k++) {
    const names = rollWallNames(3);
    assert.equal(names.length, 3);
    const words = names.flatMap((x) => x.split(" "));
    assert.equal(new Set(words).size, words.length, names.join(", "));
  }
});
