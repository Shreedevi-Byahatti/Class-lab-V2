import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAgreeFacts, countsLine, couldItSayFacts, makeExamplesFacts, readyCheckFacts, teachFacts, wrongNameFacts } from "./m8l2Notes";

const short = (lines: string[]) => lines.every((l) => l.length <= 160 && !l.includes("—")) && lines.length <= 6;

test("countsLine keeps first-seen order", () => {
  assert.equal(countsLine(["Circle", "Triangle", "Circle", "Triangle"]), "2 Circle, 2 Triangle");
});

const words = [{ word: "fish", box: "Never" }, { word: "Circle", box: "It could say it" }, { word: "house", box: "Never" }];
test("could-it-say: mid-way and finished", () => {
  const mid = couldItSayFacts({ cards: words, on: 2, finished: false });
  assert.deepEqual(mid, ["Now on word 2 of 3: “Circle”", "“fish”: Never"]);
  const fin = couldItSayFacts({ cards: words, on: 3, finished: true });
  assert.deepEqual(fin, ["Sorted all 3 words", "“fish”: Never", "“Circle”: It could say it", "“house”: Never", "Finished: every word is in its right box"]);
  assert.ok(short(mid) && short(fin));
});
test("could-it-say: wrong tries show with the box labels", () => {
  const w = [{ ...words[0] }, { ...words[1], wrong: ["Never"] }, { ...words[2], wrong: ["It could say it", "It could say it"] }];
  const mid = couldItSayFacts({ cards: w, on: 3, finished: false });
  assert.equal(mid[0], "Now on word 3 of 3: “house” (wrong tries so far: 'It could say it', 'It could say it')");
  assert.equal(mid[2], "“Circle”: It could say it (right after 1 wrong try: 'Never')");
  const fin = couldItSayFacts({ cards: w, on: 3, finished: true });
  assert.equal(fin[3], "“house”: Never (right after 2 wrong tries: 'It could say it', 'It could say it')");
  assert.ok(short(mid) && short(fin));
});

const cards = [{ named: "Circle", fits: true }, { named: "Circle", fits: true }, { named: "Triangle", fits: false }, { named: "Circle", fits: true }];
test("check-agree: sorting, then fixing with a wrong try, then finished", () => {
  assert.deepEqual(checkAgreeFacts({ cards, on: 3, sorted: false, fix: null }), ["Sorting the names: on card 3 of 4 (named Triangle)", "Sorted so far: 2 right"]);
  const stuck = checkAgreeFacts({ cards, on: 4, sorted: true, fix: { shown: "Triangle", picks: ["Triangle"], fixed: false } });
  assert.match(stuck[1], /not fixed yet, wrong tries: 'Triangle'/);
  const fin = checkAgreeFacts({ cards, on: 4, sorted: true, fix: { shown: "Triangle", picks: ["Triangle", "Circle"], fixed: true } });
  assert.equal(fin[0], "Sorted all 4 cards: 3 names fit, 1 needed fixing");
  assert.match(fin[1], /right after 1 wrong try: 'Triangle'/);
  assert.ok(short(stuck) && short(fin));
});

test("check-agree: wrong sort taps show with the box labels", () => {
  const w = cards.map((c, k) => (k === 2 ? { ...c, wrong: ["The name fits"] } : c));
  const mid = checkAgreeFacts({ cards: w, on: 4, sorted: false, fix: null });
  assert.equal(mid[2], "Card 3 (named Triangle): Fix the name (right after 1 wrong try: 'The name fits')");
  const fin = checkAgreeFacts({ cards: w, on: 4, sorted: true, fix: { shown: "Triangle", picks: ["Circle"], fixed: true } });
  assert.equal(fin[1], mid[2]);
  assert.ok(short(mid) && short(fin));
});

test("wrong-name: opened, mid-way, finished", () => {
  assert.equal(wrongNameFacts({ events: [], finished: false }).length, 1);
  const ev = [
    { kind: "ask" as const, cardSays: "Triangle", said: "Triangle" },
    { kind: "stick" as const, to: "Circle" },
    { kind: "ask" as const, cardSays: "Circle", said: "Circle" },
    { kind: "stick" as const, to: "Triangle" },
    { kind: "ask" as const, cardSays: "Triangle", said: "Triangle" },
  ];
  const mid = wrongNameFacts({ events: ev.slice(0, 2), finished: false });
  assert.equal(mid[1], "Put the Circle sticker on the triangle card (a wrong name)");
  const fin = wrongNameFacts({ events: ev, finished: true });
  assert.equal(fin.length, 6);
  assert.equal(fin[2], "Ask 2: card said Circle, the picture AI said Circle");
  assert.ok(short(fin));
});

test("make-examples: mid-way with a correction, then finished", () => {
  const mid = makeExamplesFacts({ made: ["Circle", "Triangle"], phase: "check", named: "Circle", tries: ["Drawing 3: said Fits for Circle, but it looked like a Triangle"], finished: false });
  assert.equal(mid[0], "Made 2 of 4 examples: 1 Circle, 1 Triangle");
  assert.equal(mid[1], "Drawing 3 is named Circle, checking if it fits");
  assert.equal(mid.length, 3);
  const fin = makeExamplesFacts({ made: ["Circle", "Triangle", "Circle", "Triangle"], phase: "draw", named: null, tries: ["a", "b", "c", "d"], finished: true });
  assert.equal(fin[0], "Made examples: 2 Circle, 2 Triangle");
  assert.ok(fin.includes("(1 earlier corrections not shown)"));
  assert.ok(short(mid) && short(fin));
  assert.equal(makeExamplesFacts({ made: [], phase: "draw", named: null, tries: [], finished: false })[0], "Made 0 of 4 examples");
});

const ready = [{ named: "Circle", truth: "Circle" }, { named: "Triangle", truth: "Triangle" }, { named: "Circle", truth: "Triangle" }];
test("ready-check: mid-way with a wrong try, then finished", () => {
  const ev = [{ card: 2, step: "fit" as const, said: "Fits", outcome: "wrong" as const }];
  const mid = readyCheckFacts({ cards: ready, i: 2, fixing: false, events: ev });
  assert.deepEqual(mid, ["Checked 2 of 3 examples", "Now on example 3 (named Circle): does the name fit?", "Example 3 (named Circle): tapped 'Fits' (wrong)"]);
  const fin = readyCheckFacts({ cards: ready, i: 3, fixing: false, events: [...ev, { card: 2, step: "name", said: "Circle", outcome: "wrong" }] });
  assert.equal(fin[0], "Checked all 3 examples");
  assert.equal(fin[1], "Fixed example 3: the name Circle became Triangle");
  assert.equal(fin[3], "Example 3 (named Circle): tapped 'Fits' (wrong)");
  assert.equal(fin[4], "Example 3 (named Circle): fixing, tapped Circle (wrong)");
  assert.ok(short(mid) && short(fin));
});

test("teach: not ready, mid-way, finished, restored", () => {
  const four = ["Circle", "Triangle", "Circle", "Triangle"];
  const base = { examples: four, needed: 4, restored: false, askedBefore: null, taught: false, askedAfter: null };
  assert.equal(teachFacts({ ...base, examples: ["Circle"] })[0], "Opened Teach with 1 example made of 4 (1 Circle)");
  const mid = teachFacts({ ...base, askedBefore: "I don't know yet" });
  assert.deepEqual(mid, ["Teaching 4 examples: 2 Circle, 2 Triangle", "Asked before teaching: it said I don't know yet"]);
  const fin = teachFacts({ ...base, askedBefore: "I don't know yet", taught: true, askedAfter: "Triangle" });
  assert.deepEqual(fin.slice(-2), ["Asked after teaching: it said Triangle", "Finished"]);
  const back = teachFacts({ ...base, restored: true, taught: true, askedAfter: "Triangle" });
  assert.equal(back[1], "Already taught on an earlier visit");
  assert.ok(short(mid) && short(fin) && short(back));
});
