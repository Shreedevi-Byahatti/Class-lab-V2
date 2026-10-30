/**
 * lib/modulePageView.ts: the module page's hero sentence, one-line row
 * summaries and "Sort by" control (sheet frame 02).
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/modulePageView.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SORTS, firstSentence, heroStory, rowLine, sortRows, storySentence } from "./modulePageView";
import agent from "../data/modules/build-an-ai-agent.json";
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

test("heroStory: the overlay's story first; else the subtitle without its count-and-grade sentence", () => {
  const story = "Night falls in the giant garden and Pib is lost. Command Tiny room by room and light the signal home.";
  assert.equal(heroStory(story, cf.subtitle), story);
  // No story: the leading "A 10-lesson ... for Grades 1-2" sentence goes (the meta row says "9 lessons").
  assert.equal(heroStory(null, cf.subtitle), "Join Tiny the mouse in a giant night-garden.");
  const h = heroStory(undefined, haw.subtitle);
  assert.ok(h && h.startsWith("A blank little bot washes up behind school"), h ?? "null");
  assert.ok(h && !/\bNine lessons\b/.test(h));
  // A later sentence that mentions classes but no grade is story, not a count: kept.
  const a = heroStory(null, agent.subtitle);
  assert.ok(a && a.startsWith("You have called APIs for twelve classes."), a ?? "null");
  assert.equal(heroStory(null, "Ten classes for Grades 6-8."), null);
  assert.equal(heroStory("  ", null), null);
});

test("rowLine: the authored blurb (never cut), else the summary's first sentence", () => {
  assert.equal(rowLine("Learn what a command is and how Tiny follows it.", "Long summary. More."), "Learn what a command is and how Tiny follows it.");
  assert.equal(rowLine(undefined, "Long summary. More."), "Long summary.");
  assert.equal(rowLine(null, ""), "");
  // Every Coding Fundamentals row has a blurb that fits the row (<= 60 chars).
  for (const l of cf.lessons) {
    assert.ok(l.blurb && l.blurb.length <= 60, `row ${l.n}: ${l.blurb}`);
  }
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
