/**
 * webPreview: the phone preview's shim, storage seed and the shipped file.
 * Pure string work, so it runs under `node --import tsx --test` with no DOM.
 * The browser behaviour itself (guard, storage in a sandbox) is proven by the
 * 3-engine playthrough; this pins the contracts the page relies on.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  appendBodyScript,
  assembleDoc,
  injectStorageSeed,
  parseStorageSnapshot,
  PREVIEW_STORAGE_MAX_VALUE,
  STORAGE_SEED_MARK,
  type WebFile,
} from "./webPreview";

const files: WebFile[] = [
  { name: "index.html", language: "html", text: "<!doctype html><html><head></head><body><ul id=\"list\"></ul></body></html>" },
  { name: "style.css", language: "css", text: "li{color:red}" },
  { name: "script.js", language: "javascript", text: "console.log('hi');" },
];

test("the preview doc carries the guard, the storage stand-in and ONE seed marker", () => {
  const doc = assembleDoc(files);
  assert.equal(doc.split(STORAGE_SEED_MARK).length - 1, 1);
  assert.match(doc, /defineProperty\(window,"localStorage"/);
  assert.match(doc, /send\("reload"/);
});

test("the shipped file carries none of the preview machinery", () => {
  const doc = assembleDoc(files, { shim: false });
  assert.ok(!doc.includes(STORAGE_SEED_MARK));
  assert.ok(!doc.includes("localStorage"));
  assert.ok(!doc.includes("__classlab"));
  assert.ok(doc.includes("console.log('hi');"));
});

test("a seed can never end the script it sits in", () => {
  const doc = injectStorageSeed(assembleDoc(files), { "planner:x": '[{"text":"<!--<script></script>"}]', "k\u2028": "v" });
  assert.ok(!doc.includes(STORAGE_SEED_MARK));
  const shimEnd = doc.indexOf("</script>");
  const seedAt = doc.indexOf("planner:x");
  assert.ok(seedAt > 0 && seedAt < shimEnd, "seed sits inside the shim script");
  assert.ok(!doc.slice(0, shimEnd).includes("<!--"), "no raw < from the seed before the shim closes");
  assert.ok(doc.includes("\\u003c!--\\u003cscript>"));
  assert.ok(doc.includes("\\u2028"));
});

test("an unseeded doc still has a valid empty store", () => {
  // The marker itself is `/*…*/{}`, so the grader's and tests' docs run as-is.
  assert.match(STORAGE_SEED_MARK, /\{\}$/);
});

test("storage snapshots from the frame are validated, not trusted", () => {
  assert.deepEqual(parseStorageSnapshot('{"a":"1"}'), { a: "1" });
  assert.equal(parseStorageSnapshot("not json"), null);
  assert.equal(parseStorageSnapshot("[1,2]"), null);
  assert.equal(parseStorageSnapshot('{"a":1}'), null);
  assert.equal(parseStorageSnapshot(JSON.stringify({ a: "x".repeat(PREVIEW_STORAGE_MAX_VALUE + 1) })), null);
});

test("the grader's probe runs after the child's own script", () => {
  const doc = appendBodyScript(assembleDoc(files), "window.__probe=1;");
  assert.ok(doc.indexOf("console.log('hi');") < doc.indexOf("window.__probe=1;"));
  assert.ok(doc.indexOf("window.__probe=1;") < doc.lastIndexOf("</body>"));
});
