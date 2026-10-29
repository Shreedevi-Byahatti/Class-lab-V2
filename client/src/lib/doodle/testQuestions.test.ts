/** Lesson 3's test questions: the drawing checks refuse only clear mismatches,
 *  the sentence options fit the child's real results, and the guest drawings
 *  are what they say they are. Simulated child hands, fixed seeds. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { vary, rng, type Doodle } from "../trainer/raster";
import { strokesToPixels } from "../trainer/strokes";
import { getPack, DOODLE_SHAPES } from "../trainer/packs";
import {
  checkColoured, checkGap, checkTiny, claimFor, nextQuestionOptions, noticedLine, partnerTrialIds,
  bridgeLine, questionFromNoticed, TEST_QUESTIONS, TURNED_NEXT, whoDrew,
} from "./testQuestions";

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const dense = (d: Doodle, n = 4): Doodle => d.map((s) => { const o: [number, number][] = []; for (let i = 0; i < s.length - 1; i++) for (let t = 0; t < n; t++) o.push([s[i][0] + (s[i + 1][0] - s[i][0]) * t / n, s[i][1] + (s[i + 1][1] - s[i][1]) * t / n]); o.push(s[s.length - 1]); return o; });
// a child's closed outline rarely closes exactly: it stops short or overshoots a little
const kid = (shape: Doodle, seed: number): Doodle => { const r = rng(seed); return dense(vary(shape, seed, KID_HAND)).map((s) => { const cut = Math.floor(s.length * (0.02 + r() * 0.05)); return r() < 0.5 ? s.slice(0, s.length - cut) : [...s, ...s.slice(1, 1 + cut)]; }); };
const scale = (d: Doodle, k: number): Doodle => d.map((s) => s.map(([x, y]) => [0.5 + (x - 0.5) * k, 0.5 + (y - 0.5) * k] as [number, number]));
const seeds = Array.from({ length: 60 }, (_, i) => 7000 + i);

test("tiny: pad-sized circles are refused, tiny ones never are", () => {
  for (const s of seeds) {
    assert.equal(checkTiny(kid(CIRCLE, s)), "no");
    assert.notEqual(checkTiny(scale(kid(CIRCLE, s), 0.3)), "no");
  }
});

test("coloured in: outlines are refused, coloured-in circles never are", () => {
  const colour = (d: Doodle): Doodle => {
    const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const cy = (y0 + y1) / 2, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
    const out: Doodle = [...d];
    for (let y = y0 + 0.03; y < y1 - 0.02; y += 0.05) { const t = Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)); out.push([[cx - rx * t * 0.95, y], [cx + rx * t * 0.95, y]]); }
    return out;
  };
  for (const s of seeds) {
    assert.equal(checkColoured(strokesToPixels(kid(CIRCLE, s))), "no");
    assert.equal(checkColoured(strokesToPixels(kid(TRIANGLE, s))), "no");
    assert.notEqual(checkColoured(strokesToPixels(colour(kid(CIRCLE, s)))), "no");
  }
});

test("gap: closed outlines (even sloppy ones, even in 3 strokes) are never called a gap; open ones never refused", () => {
  for (const s of seeds) {
    assert.notEqual(checkGap(kid(TRIANGLE, s)), "yes");
    assert.notEqual(checkGap(kid(CIRCLE, s)), "yes");
    const t = dense(vary(TRIANGLE, s, KID_HAND))[0];
    const n = Math.floor(t.length / 3);
    assert.notEqual(checkGap([t.slice(0, n + 1), t.slice(n, 2 * n + 1), t.slice(2 * n)]), "yes");
    assert.notEqual(checkGap([t.slice(0, Math.floor(t.length * 0.75))]), "no");
  }
});

test("Concy's guest drawings are the kind they are named", () => {
  for (const q of Object.values(TEST_QUESTIONS)) {
    const pack = getPack(q.guestPack)!;
    assert.equal(pack.cards.length, 2, q.id);
    for (const c of pack.cards) {
      assert.equal(c.classId, q.shape, c.id);
      const check = q.id === "tiny" ? checkTiny(c.doodle) : q.id === "coloured" ? checkColoured(strokesToPixels(c.doodle)) : checkGap(c.doodle);
      assert.equal(check, "yes", c.id);
    }
  }
});

test("the sentence options fit the real results, and only one is right", () => {
  const t = (...js: string[]) => js.map((judgment) => ({ judgment })) as Parameters<typeof claimFor>[0];
  const all = claimFor(t("matches", "matches", "matches", "matches"));
  assert.equal(all.sentence, "All 4 matched this time.");
  assert.equal(all.options[all.correct], all.sentence);
  const some = claimFor(t("matches", "not-what-i-drew", "matches", "unclear"));
  assert.deepEqual([some.matched, some.clear, some.unsure], [2, 3, 1]);
  assert.equal(some.sentence, "2 of these 3 matched.");
  assert.equal(noticedLine("Small circles", some), "Small circles: 2 of 3 matched, 1 not sure");
  const none = claimFor(t("not-what-i-drew", "not-what-i-drew"));
  assert.equal(none.sentence, "None of these 2 matched.");
  for (const c of [all, some, none]) assert.equal(new Set(c.options).size, 3);
  // the hint fits the mistake: an overclaim is told so; nobody is told to recount a sentence that is not a count
  assert.equal(all.feedback[all.options.indexOf("It never makes mistakes.")], "These tries cannot show that. Say only what happened.");
  assert.equal(none.feedback[none.options.indexOf("All of them matched.")], "Count the ✓ marks again.");
});

test("partner tries, guest cards and the child's own tries are told apart", () => {
  const partners = partnerTrialIds([{ taskId: "four-fair-tries:partner", trialIds: ["t3"] }, { taskId: "other", trialIds: ["t4"] }], "four-fair-tries");
  assert.equal(whoDrew({ id: "t3", cardId: "c3" }, { source: "child" }, partners), "partner");
  assert.equal(whoDrew({ id: "t4", cardId: "c4" }, { source: "child" }, partners), "me");
  assert.equal(whoDrew({ id: "t5", cardId: "c5" }, { source: "prepared" }, partners), "guest");
});

test("next questions offer the other questions and the bridge into Lesson 4", () => {
  const opts = nextQuestionOptions("tiny");
  assert.ok(!opts.includes("Small circles"));
  assert.ok(opts.includes(TURNED_NEXT));
  assert.equal(questionFromNoticed("Coloured-in circles: 1 of 4 matched"), "coloured");
  assert.equal(questionFromNoticed("Fresh drawings: 4 of 4 matched"), null);
});

test("Lesson 4's opening links to Lesson 3 only when the question fits", () => {
  assert.equal(bridgeLine(TURNED_NEXT), "You asked about turned triangles. Today you test them.");
  assert.equal(bridgeLine("Coloured-in circles"), "Your question, coloured-in circles, is in your notebook. Today: turned triangles.");
  assert.equal(bridgeLine(undefined), "Today's question: turned triangles.");
});
