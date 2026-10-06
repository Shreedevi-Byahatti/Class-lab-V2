#!/usr/bin/env node
/**
 * build-m8-cassette — turn a recorded NoteTidy reply into the cassette lesson
 * 3 replays.
 *
 * No new model calls: the reply, the model id, the capture time and the exact
 * prompt all come from client/src/data/recordings/m8-notetidy-outputs.json,
 * which record-notetidy.mjs captured from gpt-4o-mini. Re-deriving a cassette
 * from an existing recording keeps the provenance validateCassette insists on
 * without spending again.
 *
 *   node scripts/build-m8-cassette.mjs
 */
import { readFile, writeFile } from "node:fs/promises";

const REC = new URL("../client/src/data/recordings/m8-notetidy-outputs.json", import.meta.url);
const OUT = new URL("../client/src/lib/agent/recordings/", import.meta.url);
const rec = JSON.parse(await readFile(REC, "utf8"));

// Lesson 3 asks the vague question on purpose: v1 is meant to work and be bad,
// so the child has something real to be dissatisfied with before they are
// asked what "good" would even mean.
// Pick the v1 reply with NO bullets at all. The vague prompt answered the same
// question in four different shapes across the recording — bullets, a numbered
// list, markdown, and for one note a flat paragraph — and the paragraph is the
// one that makes "your program cannot use this" undeniable rather than a
// matter of taste.
const bulletCount = (t) => (t.match(/^\s*[-*\d]+[.)]?\s+/gm) ?? []).length;
const pick = rec.runs.v1.find((r) => bulletCount(r.output) === 0) ?? rec.runs.v1[0];
const note = pick.note;
const turn = pick.output;

const cassette = {
  id: "m8-l3-first-tidy",
  lessonId: "m8-l3-rough-then-good",
  turns: [
    {
      id: "t1",
      response: { kind: "text", text: turn },
      recorded: {
        source: "model",
        model: rec.model,
        at: rec.at,
        prompt: `${rec.prompts.v1}\n\nNote: ${note}`,
      },
    },
  ],
};
await writeFile(new URL("m8-l3-first-tidy.json", OUT), JSON.stringify(cassette, null, 2) + "\n");
console.log(`wrote m8-l3-first-tidy.json — ${rec.model}, captured ${rec.at}`);
console.log(`  note:  ${note}`);
console.log(`  reply: ${turn.replace(/\n/g, " ").slice(0, 120)}...`);
