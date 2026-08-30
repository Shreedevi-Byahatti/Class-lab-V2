/**
 * probabilityEngine — shared, deterministic machinery for the G7 probability
 * stage ("Is This Coin Lying to You?").
 *
 * TWO RULES GOVERN EVERYTHING IN HERE.
 *
 * 1. **Scripted, not rolled.** Every trial the lesson TEACHES from is fixed in
 *    advance. A live roll can hand a class the exact opposite of the intended
 *    concept — a 20-spin round landing on 14 kills "results vary", a bottle cap
 *    landing 5/5 kills "two outcomes is not 50-50" — with no recovery and no
 *    second take. `scriptedSequence` builds a fixed run that hits a target count
 *    exactly, spread so it never reads as a pattern.
 *
 * 2. **One honest exception.** `liveSequence` is genuinely random, and the Lab
 *    offers it AFTER the scripted rounds. Without it the lesson asks the child
 *    to believe "identical runs give different answers" on the word of a
 *    recording that gives the same answer every time. The child needs to be able
 *    to check, or we are teaching trust dressed as evidence.
 */

/** A deterministic 32-bit PRNG (mulberry32). Same seed, same run, forever. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable 32-bit hash of a string, so a scene can seed itself from its own
 *  config instead of a magic number. */
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

/**
 * A run of `n` trials containing EXACTLY `hits` successes, shuffled by a fixed
 * seed so the order looks unremarkable while the total is guaranteed.
 *
 * The guarantee is the point. The lesson quotes these totals in its own text
 * ("we got 12"), so a run that merely *tends* toward 12 would leave the board
 * and the caption disagreeing in front of a class.
 */
export function scriptedSequence(n: number, hits: number, seed: number): boolean[] {
  const out = new Array<boolean>(n);
  for (let i = 0; i < n; i++) out[i] = i < hits;
  const rnd = seeded(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A genuinely random run at probability `p`. Used ONLY by the Lab's optional
 *  "run three more of your own", where varying results are the whole point. */
export function liveSequence(n: number, p: number): boolean[] {
  return Array.from({ length: n }, () => Math.random() < p);
}

/** The bottle cap's ten drops. Fixed, and deliberately NOT front-loaded: three
 *  ups in a row at the start would have a child calling the result before the
 *  tally means anything. 4 up / 6 down sits close to the 40-drop set (14/40) the
 *  scene reveals next, so the small sample corroborates the large one instead of
 *  arguing with it. */
export const CAP_DROPS: boolean[] = [false, true, false, false, true, false, true, false, false, true];

/** Percentage to one decimal place, without the trailing ".0" on whole numbers. */
export function pct(hits: number, n: number): string {
  if (!n) return "0%";
  const v = (hits / n) * 100;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
}

/** Palette. Blue is the spinner's "hit" colour throughout, and the same blue
 *  means the same thing in every scene — the child is asked to compare across
 *  scenes, so a colour that drifts would be a bug in the teaching. */
export const PB = {
  blue: "#3b82f6",
  blueDim: "#bfdbfe",
  white: "#f8fafc",
  ink: "#1e293b",
  sub: "#64748b",
  line: "#cbd5e1",
  good: "#16a34a",
  warn: "#d97706",
  bad: "#dc2626",
  board: "#f1f5f9",
  card: "#ffffff",
} as const;

/** Running percentage after each trial, as a 0-100 array. This is the shape the
 *  Lab is really teaching: a number thrashing wildly and then flattening against
 *  a line. A table of end-totals cannot show it, because the child never watches
 *  the estimate fight its way there. */
export function runningPct(seq: boolean[]): number[] {
  const out = new Array<number>(seq.length);
  let hits = 0;
  for (let i = 0; i < seq.length; i++) {
    if (seq[i]) hits++;
    out[i] = (hits / (i + 1)) * 100;
  }
  return out;
}

/** Thin a series to at most `max` points for drawing. A 1,000-point polyline is
 *  both slow and unreadable; the shape survives the thinning, and the shape is
 *  the whole point. The LAST point is always kept, so the line ends exactly on
 *  the round's real final percentage rather than near it. */
export function thin(series: number[], max = 240): Array<{ i: number; v: number }> {
  const n = series.length;
  if (n <= max) return series.map((v, i) => ({ i, v }));
  const step = n / max;
  const out: Array<{ i: number; v: number }> = [];
  for (let k = 0; k < max; k++) {
    const i = Math.min(n - 1, Math.floor(k * step));
    out.push({ i, v: series[i] });
  }
  out.push({ i: n - 1, v: series[n - 1] });
  return out;
}

/** Where the pointer stops for one spin. Deterministic from the trial index, so
 *  a replayed round lands the pointer in the same places -- the run is scripted
 *  and the animation must not quietly disagree with it. */
export function spinAngle(hit: boolean, p: number, i: number): number {
  const r = seeded(0x9e3779b9 ^ (i * 2654435761))();
  const blueArc = p * 360;
  return hit ? r * blueArc : blueArc + r * (360 - blueArc);
}

/** A run with an exact overall hit count whose OPENING is deliberately cold.
 *
 *  The Inspector's third case is an honest game that looks rigged early: a child
 *  who accuses after twenty spins is wrong, and finding that out is the point of
 *  the whole lesson. A plain shuffle cannot be trusted to produce that opening,
 *  and a live random run cannot be trusted to produce it at all, so the two
 *  halves are built separately and each shuffled within itself. The total is
 *  exact, so the game really does have the rate it claims.
 */
export function coldOpening(n: number, hits: number, window: number, windowHits: number, seed: number): boolean[] {
  const w = Math.min(window, n);
  const head = scriptedSequence(w, Math.min(windowHits, w), seed);
  const tail = scriptedSequence(n - w, Math.max(0, hits - windowHits), seed ^ 0x9e3779b9);
  return [...head, ...tail];
}

/** 95% Wilson score interval for `k` successes in `n` trials.
 *
 *  The Inspector used to grade a verdict on a hand-authored spin count
 *  (`confidentAt`), which never looked at what the child had actually seen. That
 *  produced two opposite lies: it called a correct accusation "a guess" when the
 *  evidence was overwhelming (2 of 20 against a 40% claim, p = 0.004), and it
 *  called a careful reader "wrong" for saying a cabinet looked honest when their
 *  own 300 spins could not reject the claim (23% against 25%, p = 0.47).
 *
 *  The interval is the right object: if the claim sits inside it, this evidence
 *  cannot reject the claim, and "the claim checks out" is the supported call.
 *  Wilson rather than the normal approximation because n is small early on and
 *  p sits near the tails on the rigged cabinets. */
export function wilson95(k: number, n: number): [number, number] {
  if (n <= 0) return [0, 1];
  const z = 1.959964, p = k / n;
  const d = 1 + (z * z) / n;
  const centre = p + (z * z) / (2 * n);
  const halfWidth = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (centre - halfWidth) / d), Math.min(1, (centre + halfWidth) / d)];
}
