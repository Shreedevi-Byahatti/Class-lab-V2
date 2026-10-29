/**
 * lib/modulePageView.ts: the module page's hero sentence, one-line row
 * summaries and "Sort by" control (sheet frame 02).
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/modulePageView.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SORTS, firstSentence, sortRows, storySentence } from "./modulePageView";
import cf from "../data/modules/coding-fundamentals.json";
import haw from "../data/modules/how-ai-works.json";
import type { LessonState } from "./modules";

test("storySentence: the manifest subtitle with its emoji removed, otherwise verbatim", () => {
  assert.equal(
    storySentence(cf.subtitle),
    "A 10-lesson coding adventure for Grades 1-2, from your very first command to drawing your own creations. Join Tiny the mouse in a giant night-garden.",
  );
  const h = storySentence(haw.subtitle);
  assert.ok(h && h.startsWith("Nine lessons for Grades 3-5."));
  assert.ok(h && !/\p{Extended_Pictographic}/u.test(h), "no emoji left");
  assert.equal(storySentence("Gears ⚙️ turn."), "Gears turn.");
  assert.equal(storySentence(""), null);
  assert.equal(storySentence(undefined), null);
  assert.equal(storySentence("🎨"), null);
});

test("firstSentence: the sheet's one short line, cut at a sentence end", () => {
  assert.equal(firstSentence("Tiny found Pib, now to get home! Then more."), "Tiny found Pib, now to get home!");
  assert.equal(firstSentence("Drop Day."), "Drop Day.");
  assert.equal(firstSentence("No full stop here"), "No full stop here");
  assert.equal(firstSentence("Is it 3.5 or 4? Count."), "Is it 3.5 or 4?");
});

const row = (n: number, title: string, state: LessonState, current = false) => ({ n, title, state, current });

test("sortRows: Recommended keeps course order, Status puts now first, Title is A-Z", () => {
  const rows = [
    row(1, "Tiny's Signal", "done"),
    row(2, "The Giant Kitchen", "done"),
    row(3, "Across", "inprogress", true),
    row(4, "Dodge", "next"),
    row(5, "Crumbs", "todo"),
    row(6, "Leaves", "locked"),
    row(7, "Home at Last", "coming"),
  ];
  const ns = (k: Parameters<typeof sortRows>[1]) => sortRows(rows, k).map((x) => x.n);
  assert.deepEqual(ns("recommended"), [1, 2, 3, 4, 5, 6, 7]);
  assert.notEqual(sortRows(rows, "recommended"), rows, "a copy, never the input");
  assert.deepEqual(ns("status"), [3, 4, 5, 1, 2, 6, 7]);
  assert.deepEqual(ns("title"), [3, 5, 4, 7, 6, 2, 1]);
  assert.deepEqual(SORTS.map((s) => s.label), ["Recommended", "Status", "Title A-Z"]);
});
