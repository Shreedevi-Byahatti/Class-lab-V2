/**
 * Lesson 3, "Be the test designer": the questions a child can choose to test,
 * the checks that their drawing really is that kind, and what their own
 * results allow them to say.
 *
 * Only differences that SURVIVE the engine's preprocessing are offered
 * (embed() crops to the ink, stretches it to 32×32 and blurs it, so size,
 * position, stretch and a shaky line are mostly erased). Probed on 40
 * simulated children, 2026-10-10 (docs/ai-studio/g1-2/l3-l7-variety-outline.md):
 *   tiny circle         reaches the AI   (AI right 73/120)
 *   coloured-in circle  reaches the AI   (AI right 100/120)
 *   triangle with a gap reaches the AI   (AI right 120/120)
 * All three stay, whatever the result: all-matching is an honest finding.
 *
 * Nothing here is stored in a new record type. The chosen question lives in
 * the session until Lesson 3 writes its notebook EvidenceCard, a record both
 * the release and older code already keep (lib/doodle/schema.ts).
 */
import type { Stroke } from "../trainer/raster";
import { GRID } from "../trainer/engine";
import type { DoodleCard, EvidenceCard, Judgment, Trial } from "./types";

export type TestQuestionId = "tiny" | "coloured" | "gap";
export type TestQuestion = {
  id: TestQuestionId;
  /** notebook title, e.g. "Small circles" (never "Tiny": that is the coding lessons' mentor) */
  title: string;
  /** the choice card */
  card: string;
  shape: "circle" | "triangle";
  /** ReferencePicture kind for the choice card */
  picture: string;
  prompt: string;
  partnerPrompt: string;
  /** shown when a drawing is clearly not this kind */
  refuse: string;
  guestPack: string;
};

export const TEST_QUESTIONS: Record<TestQuestionId, TestQuestion> = {
  tiny: {
    id: "tiny", title: "Small circles", card: "Does it know small circles?", shape: "circle", picture: "tiny-circle",
    prompt: "Draw a small circle, as small as a coin.", partnerPrompt: "Partner: draw a small circle, as small as a coin.",
    refuse: "Too big. Draw it as small as a coin.", guestPack: "doodle-l3-guest-tiny",
  },
  coloured: {
    id: "coloured", title: "Coloured-in circles", card: "Does it know coloured-in circles?", shape: "circle", picture: "filled-circle",
    prompt: "Draw a circle. Colour it in.", partnerPrompt: "Partner: draw a circle. Colour it in.",
    refuse: "Colour it in, then check.", guestPack: "doodle-l3-guest-coloured",
  },
  gap: {
    id: "gap", title: "Triangles with a gap", card: "Does it know triangles with a gap?", shape: "triangle", picture: "gap-triangle",
    prompt: "Draw a triangle. Leave a gap.", partnerPrompt: "Partner: draw a triangle with a gap.",
    refuse: "Leave a gap, then check.", guestPack: "doodle-l3-guest-gap",
  },
};
export const QUESTION_ORDER: TestQuestionId[] = ["tiny", "coloured", "gap"];

/** The next-question choice that leads straight into Lesson 4. */
export const TURNED_NEXT = "Triangles that point a new way";
export const SAME_AGAIN_NEXT = "More of the same kind";
/** Lesson 4's opening line. It links the two lessons only when the saved
 *  question really is Lesson 4's (turned triangles); otherwise it names the
 *  child's question and says today's is a new one. */
export function bridgeLine(nextTry: string | undefined): string {
  if (nextTry === TURNED_NEXT) return "You asked about turned triangles. Today you test them.";
  if (nextTry) return `Your question, ${nextTry.toLowerCase()}, is in your notebook. Today: turned triangles.`;
  return "Today's question: turned triangles.";
}
export function nextQuestionOptions(chosen: TestQuestionId | null): string[] {
  return [...QUESTION_ORDER.filter((q) => q !== chosen).map((q) => TEST_QUESTIONS[q].title), TURNED_NEXT, ...(chosen ? [SAME_AGAIN_NEXT] : [])];
}

/* ── is this drawing really that kind? ────────────────────────────────────
 * "no" refuses the drawing with the question's `refuse` line. "unclear" is
 * never refused (the same rule as lib/doodle/direction.ts). Thresholds are
 * pinned by testQuestions.test.ts. */
export type KindCheck = "yes" | "no" | "unclear";

function bbox(strokes: Stroke[]) {
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const s of strokes) for (const [x, y] of s) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

/** Tiny = the drawing spans at most a quarter of the pad. Larger than that,
 *  the difference barely reaches the AI (probe 2026-10-10: a circle spanning
 *  0.30 of the pad is 0.87 similar to its full-size self, two ordinary circles
 *  0.92; at 0.20 it is 0.78 and the AI is right 85/120), so the test would not
 *  test what the child thinks it does. */
export const TINY_YES = 0.25;
export const TINY_NO = 0.3;
export function checkTiny(strokes: Stroke[]): KindCheck {
  const b = bbox(strokes);
  const span = Math.max(b.w, b.h);
  if (span <= TINY_YES) return "yes";
  if (span > TINY_NO) return "no";
  return "unclear";
}

/** Coloured in = ink covers most of the drawing's own box (a plain outline
 *  leaves its middle empty). Read from the same 32×32 pixels the AI gets. */
export function fillRatio(px: Float32Array, grid = GRID): number {
  let x0 = grid, y0 = grid, x1 = -1, y1 = -1;
  for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) if (px[y * grid + x] > 0.15) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return 0;
  let ink = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (px[y * grid + x] > 0.15) ink++;
  return ink / ((x1 - x0 + 1) * (y1 - y0 + 1));
}
export function checkColoured(px: Float32Array): KindCheck {
  const r = fillRatio(px);
  if (r >= COLOURED_YES) return "yes";
  if (r <= COLOURED_NO) return "no";
  return "unclear";
}
export const COLOURED_YES = 0.72;
export const COLOURED_NO = 0.6;

/** A gap = an open end: a stroke end that does not meet any other part of
 *  the drawing. Measured relative to the drawing's size. */
export function openEnd(strokes: Stroke[]): number {
  const b = bbox(strokes);
  const size = Math.max(b.w, b.h) || 1;
  const pts = strokes.flatMap((s, si) => s.map((p, pi) => ({ p, si, pi })));
  let worst = 0;
  for (const [si, s] of strokes.entries()) {
    if (s.length < 2) continue;
    for (const [end, near] of [[0, 1], [s.length - 1, s.length - 2]] as const) {
      const e = s[end];
      let best = Infinity;
      // the nearest point that is not this end's own neighbourhood
      for (const q of pts) {
        if (q.si === si && Math.abs(q.pi - end) <= Math.max(2, Math.abs(near - end) * 3)) continue;
        best = Math.min(best, Math.hypot(q.p[0] - e[0], q.p[1] - e[1]));
      }
      worst = Math.max(worst, best / size);
    }
  }
  return worst;
}
export function checkGap(strokes: Stroke[]): KindCheck {
  const g = openEnd(strokes);
  if (g >= GAP_YES) return "yes";
  if (g <= GAP_NO) return "no";
  return "unclear";
}
export const GAP_YES = 0.2;
export const GAP_NO = 0.1;

export function checkKind(q: TestQuestionId, strokes: Stroke[], px: Float32Array): KindCheck {
  return q === "tiny" ? checkTiny(strokes) : q === "coloured" ? checkColoured(px) : checkGap(strokes);
}

/* ── what the results allow ─────────────────────────────────────────────── */
const CLEAR_JUDGMENTS: Judgment[] = ["matches", "not-what-i-drew", "neither"];

export type Claim = { matched: number; clear: number; unsure: number; options: string[]; correct: number; sentence: string; feedback: string[] };
export const OVERCLAIM_FEEDBACK = "These tries cannot show that. Say only what happened.";
export const MISCOUNT_FEEDBACK = "Count the ✓ marks again.";

/** Three sentences about the child's own tries; exactly one fits them.
 *  Not-sure tries are shown but never counted. */
export function claimFor(trials: Pick<Trial, "judgment">[]): Claim {
  const clear = trials.filter((t) => CLEAR_JUDGMENTS.includes(t.judgment)).length;
  const matched = trials.filter((t) => t.judgment === "matches").length;
  const unsure = trials.filter((t) => t.judgment === "unclear").length;
  // each wrong sentence is either an overclaim (more than four tries can show)
  // or a miscount; its feedback says which, so the hint fits the mistake
  let right: string, wrong: [string, string][];
  const over = OVERCLAIM_FEEDBACK, count = MISCOUNT_FEEDBACK;
  if (clear === 0) { right = "We could not check any of them."; wrong = [["All of them matched.", count], ["None of them matched.", count]]; }
  else if (matched === clear) { right = `All ${clear} matched this time.`; wrong = [["It will always know them.", over], ["It never makes mistakes.", over]]; }
  else if (matched === 0) { right = `None of these ${clear} matched.`; wrong = [["It can never learn them.", over], ["All of them matched.", count]]; }
  else { right = `${matched} of these ${clear} matched.`; wrong = [["It knows every one.", over], ["It never knows them.", over]]; }
  // a fixed, data-independent order would leak the answer by position; this one depends on the results
  const correct = (matched + clear) % 3;
  const options = wrong.map(([o]) => o), feedback = wrong.map(([, f]) => f);
  options.splice(correct, 0, right); feedback.splice(correct, 0, "");
  return { matched, clear, unsure, options, correct, sentence: right, feedback };
}

/** The notebook line saved on the EvidenceCard (≤ 80 chars). */
export function noticedLine(title: string, c: Claim): string {
  const unsure = c.unsure ? `, ${c.unsure} not sure` : "";
  return `${title}: ${c.matched} of ${c.clear} matched${unsure}`.slice(0, 80);
}

/* ── who drew each try ──────────────────────────────────────────────────── */
export type Drawer = "me" | "partner" | "guest";
export const partnerTaskId = (taskId: string) => `${taskId}:partner`;
export function partnerTrialIds(evidence: Pick<EvidenceCard, "taskId" | "trialIds">[], taskId: string): Set<string> {
  return new Set(evidence.filter((e) => e.taskId === partnerTaskId(taskId)).flatMap((e) => e.trialIds));
}
export function whoDrew(t: Pick<Trial, "id" | "cardId">, card: Pick<DoodleCard, "source"> | undefined, partners: Set<string>): Drawer {
  if (card?.source === "prepared") return "guest";
  return partners.has(t.id) ? "partner" : "me";
}
export const DRAWER_LABEL: Record<Drawer, string> = { me: "Me", partner: "My partner", guest: "Concy's guest" };

/* ── the session's chosen question ──────────────────────────────────────── */
const key = (lessonId: string) => `ttm-test-question:${lessonId}`;
export function readChosenQuestion(lessonId: string): TestQuestionId | null {
  try { const v = sessionStorage.getItem(key(lessonId)); return v && v in TEST_QUESTIONS ? (v as TestQuestionId) : null; } catch { return null; }
}
export function saveChosenQuestion(lessonId: string, q: TestQuestionId): void {
  try { sessionStorage.setItem(key(lessonId), q); } catch { /* private mode: step 6 asks again */ }
}
/** The question a saved notebook line names, if any. */
export function questionFromNoticed(noticed: string | undefined): TestQuestionId | null {
  if (!noticed) return null;
  return QUESTION_ORDER.find((q) => noticed.startsWith(`${TEST_QUESTIONS[q].title}:`)) ?? null;
}
