/**
 * Plain-English lines for the teacher panel: what a child did on Teach the Machine Lesson 2's boards
 * (components/concepts/DoodleM8L2Activities). Pure functions over plain data (no React, no store). Each board
 * passes its whole current picture on every action, so a part is replaced in place (lib/doodle/noteBoardPart).
 * Same rules as boardSummary: labels the child saw, never ids; US English; no em dashes; short facts.
 */
import { answerLine } from "./boardSummary";

const q = (s: string) => `'${s}'`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2 Circle, 2 Triangle": names in the order they first appear. */
export function countsLine(names: string[]): string {
  const order: string[] = [];
  const n: Record<string, number> = {};
  for (const x of names) { if (!(x in n)) { order.push(x); n[x] = 0; } n[x]++; }
  return order.map((x) => `${n[x]} ${x}`).join(", ");
}

/** The box labels a child tapped wrongly before the right one, in order. */
const triesNote = (wrong: string[] | undefined) => (wrong?.length ? ` (right after ${plural(wrong.length, "wrong try", "wrong tries")}: ${wrong.map(q).join(", ")})` : "");

/** m8l2-could-it-say: three words sorted one at a time; `on` is the 1-based word on screen; `wrong` are a word's wrong box taps. */
export function couldItSayFacts(d: { cards: { word: string; box: string; wrong?: string[] }[]; on: number; finished: boolean }): string[] {
  const n = d.cards.length;
  const line = (c: { word: string; box: string; wrong?: string[] }) => `“${c.word}”: ${c.box}${triesNote(c.wrong)}`;
  if (d.finished) return [`Sorted all ${n} words`, ...d.cards.map(line), "Finished: every word is in its right box"];
  const on = Math.min(Math.max(d.on, 1), n);
  const cur = d.cards[on - 1];
  const lines = [`Now on word ${on} of ${n}: “${cur.word}”${cur.wrong?.length ? ` (wrong tries so far: ${cur.wrong.map(q).join(", ")})` : ""}`];
  return lines.concat(d.cards.slice(0, on - 1).map(line));
}

/** m8l2-check-agree: sort four named cards (fits / fix), then fix the one wrong name. */
export function checkAgreeFacts(d: {
  cards: { named: string; fits: boolean; wrong?: string[] }[];
  on: number;
  sorted: boolean;
  fix: { shown: string; picks: string[]; fixed: boolean } | null;
}): string[] {
  const n = d.cards.length;
  // only the cards that took wrong taps (the first three), so the record stays short
  const missed = d.cards
    .map((c, k) => (c.wrong?.length ? `Card ${k + 1} (named ${c.named}): ${c.fits ? "The name fits" : "Fix the name"}${triesNote(c.wrong)}` : ""))
    .filter(Boolean).slice(0, 3);
  if (!d.sorted) {
    const on = Math.min(Math.max(d.on, 1), n);
    return [`Sorting the names: on card ${on} of ${n} (named ${d.cards[on - 1].named})`, `Sorted so far: ${on - 1} right`, ...missed];
  }
  const fits = d.cards.filter((c) => c.fits).length;
  const lines = [`Sorted all ${n} cards: ${fits} names fit, ${n - fits} needed fixing`, ...missed];
  const f = d.fix;
  if (!f) return lines;
  const what = `Fixing the wrong name (${f.shown})`;
  if (f.fixed) lines.push(answerLine(what, f.picks), `Finished: all ${n} names checked`);
  else if (f.picks.length) lines.push(`${what}: not fixed yet, wrong tries: ${f.picks.map(q).join(", ")}`);
  else lines.push(`${what}: not fixed yet`);
  return lines;
}

export type StickerEvent =
  | { kind: "ask"; cardSays: string; said: string }   // asked while the triangle card showed `cardSays`
  | { kind: "stick"; to: string };                    // changed the triangle card's sticker

/** m8l2-wrong-name: the asks and sticker taps, in order. */
export function wrongNameFacts(d: { events: StickerEvent[]; finished: boolean }): string[] {
  if (!d.events.length) return ["Looking at a new triangle: has not asked the picture AI yet"];
  let asks = 0;
  const lines = d.events.map((e) => {
    if (e.kind === "stick") return `Put the ${e.to} sticker on the triangle card${e.to === "Triangle" ? " (fixed it)" : " (a wrong name)"}`;
    asks++;
    return `Ask ${asks}: card said ${e.cardSays}, the picture AI said ${e.said}`;
  });
  if (d.finished) lines.push("Finished: saw that the right name teaches it right");
  return lines;
}

/** m8l2-make-examples: `made` are the saved examples' names in order; `tries` are the corrections so far. */
export function makeExamplesFacts(d: {
  made: string[];
  phase: "draw" | "name" | "check";
  named: string | null;
  tries: string[];
  finished: boolean;
}): string[] {
  const total = 4;
  const lines = [d.made.length ? `Made ${d.finished ? "" : `${d.made.length} of ${total} `}examples: ${countsLine(d.made)}` : `Made 0 of ${total} examples`];
  if (d.finished) lines.push("Finished: every name checked");
  else {
    const k = d.made.length + 1;
    lines.push(d.phase === "draw" ? `Now drawing example ${k}`
      : d.phase === "name" ? `Drawing ${k} is done, choosing its name`
      : `Drawing ${k} is named ${d.named ?? "?"}, checking if it fits`);
  }
  const shown = d.tries.slice(-3);
  if (d.tries.length > shown.length) lines.push(`(${d.tries.length - shown.length} earlier corrections not shown)`);
  return lines.concat(shown);
}

export type ReadyEvent = { card: number; step: "fit" | "name"; said: string; outcome: "wrong" | "unsure" };

/** m8l2-ready-check: check each example; the one with a wrong name is fixed. */
export function readyCheckFacts(d: {
  cards: { named: string; truth: string }[];
  i: number;
  fixing: boolean;
  events: ReadyEvent[];
}): string[] {
  const n = d.cards.length;
  const done = d.i >= n;
  const bad = d.cards.findIndex((c) => c.named !== c.truth);
  const lines: string[] = [];
  if (done) {
    lines.push(`Checked all ${n} examples`);
    if (bad >= 0) lines.push(`Fixed example ${bad + 1}: the name ${d.cards[bad].named} became ${d.cards[bad].truth}`);
    lines.push("Finished: every name checked");
  } else {
    lines.push(`Checked ${d.i} of ${n} examples`);
    const c = d.cards[d.i];
    lines.push(d.fixing ? `Example ${d.i + 1} (named ${c.named}): found the name does not fit, now fixing it` : `Now on example ${d.i + 1} (named ${c.named}): does the name fit?`);
  }
  const shown = d.events.slice(-3);
  if (d.events.length > shown.length) lines.push(`(${d.events.length - shown.length} earlier tries not shown)`);
  for (const e of shown) {
    const c = d.cards[e.card];
    const what = e.step === "name" ? `fixing, tapped ${e.said}` : `tapped ${q(e.said)}`;
    lines.push(`Example ${e.card + 1} (named ${c.named}): ${what}${e.outcome === "wrong" ? " (wrong)" : " (not sure)"}`);
  }
  return lines;
}

/** m8l2-teach: ask, press Teach, ask again. */
export function teachFacts(d: {
  examples: string[];
  needed: number;
  restored: boolean;
  askedBefore: string | null;
  taught: boolean;
  askedAfter: string | null;
}): string[] {
  const have = d.examples.length;
  if (have < d.needed) {
    return [`Opened Teach with ${plural(have, "example")} made of ${d.needed}${have ? ` (${countsLine(d.examples)})` : ""}`, "Not finished: needs to make the rest first"];
  }
  const lines = [`Teaching ${have} examples: ${countsLine(d.examples)}`];
  if (d.restored) lines.push("Already taught on an earlier visit");
  else lines.push(d.askedBefore ? `Asked before teaching: it said ${d.askedBefore}` : "Has not asked it yet");
  if (d.taught && !d.restored) lines.push("Pressed Teach: it learned the examples");
  if (d.askedAfter) lines.push(`Asked after teaching: it said ${d.askedAfter}`, "Finished");
  return lines;
}
