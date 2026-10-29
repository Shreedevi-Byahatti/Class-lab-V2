/**
 * The web-app piece's frame document (webWall.ts).
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/webWall.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WALL_CSP, wallDoc } from "./webWall.ts";

const files = [
  { name: "index.html", language: "html", text: '<!doctype html>\n<html>\n<head><title>T</title><link rel="stylesheet" href="style.css" /></head>\n<body><ul id="list"></ul><script src="script.js"></script></body></html>' },
  { name: "style.css", language: "css", text: "body { color: red; }" },
  { name: "script.js", language: "javascript", text: 'list.textContent = "</script><img src=x>";' },
];

test("the policy comes first, before any of the child's markup", () => {
  for (const run of [false, true]) {
    const d = wallDoc(files, run);
    assert.ok(d.startsWith(`<!doctype html><meta http-equiv="Content-Security-Policy" content="${WALL_CSP}">`));
    assert.equal(d.match(/<!doctype/gi)?.length, 1, "the child's doctype is dropped, so the page stays in standards mode");
    assert.ok(d.indexOf("Content-Security-Policy") < d.indexOf("<html>"));
  }
  assert.match(WALL_CSP, /default-src 'none'/);
  assert.match(WALL_CSP, /form-action 'none'/);
  assert.doesNotMatch(WALL_CSP, /https?:|\*/);
});

test("the still has no script at all; the running app has the shim, then the child's code", () => {
  const still = wallDoc(files, false);
  assert.doesNotMatch(still, /<script/i);
  assert.match(still, /body \{ color: red; \}/, "the look is kept");
  const run = wallDoc(files, true);
  assert.ok(run.indexOf('"localStorage"') < run.indexOf("list.textContent"), "storage is swapped before the child's script runs");
  assert.match(run, /<\\\/script><img src=x>/, "a closing tag inside the child's code cannot end its script early");
});
