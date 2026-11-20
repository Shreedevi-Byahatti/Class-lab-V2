/**
 * Plain-English lines for the teacher panel: what a child chose on a Teach the
 * Machine board. Pure functions over plain data (no React, no store), so they can
 * be unit-tested. The board components pass what they already track and hand the
 * result to store.noteBoard (which clamps it to 12 lines of 160 chars).
 *
 * Rules: use the labels the child saw on the buttons, never ids; US English; no
 * em dashes; short facts.
 */

const q = (s: string) => `'${s}'`;
const times = (n: number) => (n === 1 ? "1 time" : `${n} times`);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One multiple-choice question: every label the child tapped, in order; the last one was right. */
export function answerLine(question: string, picks: string[]): string {
  if (!picks.length) return `${question}: not answered`;
  const right = picks[picks.length - 1];
  if (picks.length === 1) return `${question}: ${right} (right on the first try)`;
  const wrong = picks.slice(0, -1);
  return `${question}: ${right} (right after ${plural(wrong.length, "wrong try", "wrong tries")}: ${wrong.map(q).join(", ")})`;
}

/** sort: the child names 4 pictures Circle or Triangle, then says why names matter. */
export function sortSummary(d: {
  named: { picture: number; name: string }[];
  wrongNames: number;
  explanation: string[];
}): string[] {
  const lines = [`Named ${d.named.length} of 4 pictures: ${d.named.map((n) => `Picture ${n.picture} ${n.name}`).join(", ")}`];
  lines.push(d.wrongNames ? `Tapped the wrong name ${times(d.wrongNames)} before it fit` : "Every name fit on the first tap");
  if (d.explanation.length) lines.push(answerLine("Why do teaching pictures need names?", d.explanation));
  return lines;
}

/** list: the Tricky List tour. Each entry says what the AI said and the status shown. */
export function tourSummary(d: {
  owner: "their own" | "Concy's";
  opened: { said: string | null; status: string }[];
  total: number;
  isSample: boolean;
}): string[] {
  const lines = [`Opened ${d.opened.length} of ${plural(d.total, "tricky drawing")} on ${d.owner} Tricky List`];
  if (d.isSample) lines.push("Their own list was empty, so they saw Concy's example");
  d.opened.slice(0, 8).forEach((e, i) => lines.push(`Drawing ${i + 1}: AI said ${e.said ?? "nothing"}, shown as ${e.status}`));
  return lines;
}

/** practice identity / jobs: each puzzle's question with the labels picked. */
export function puzzleSummary(d: { items: { question: string; picks: string[] }[] }): string[] {
  return d.items.map((i) => answerLine(i.question, i.picks));
}

/** practice predict: the child's guess, the AI's answer, and how they compared. */
export function predictSummary(d: { prediction: string | null; answer: string; comparePicks: string[] }): string[] {
  const lines = [`Predicted: ${d.prediction ?? "Not sure"}`, `The AI said: ${d.answer}`];
  if (d.comparePicks.length) lines.push(answerLine("Did the AI choose your prediction?", d.comparePicks));
  return lines;
}

/** practice trace: the shelf with teaching pictures and a new picture's guess. */
export function shelfSummary(d: { groupsOpened: string[]; aiSaid: string; similarName: string }): string[] {
  return [
    `Looked closely at the groups: ${d.groupsOpened.join(", ")}`,
    `Asked the AI to guess a new picture: it said ${d.aiSaid}`,
    `It matched a similar example named ${d.similarName}`,
  ];
}

/** practice debug (part 1): "Can this AI make a mistake?" */
export function checkTogetherSummary(d: { aiSaid: string; picks: string[] }): string[] {
  return [`Asked the AI about a downward triangle: it said ${d.aiSaid}`, answerLine("Does the AI answer fit the drawing?", d.picks)];
}

/** practice debug (part 2) and the first-teaching name boards: pick the right name. */
export function nameDecisionSummary(d: { kind: "missing" | "repair" | "debug"; shown: string; picks: string[] }): string[] {
  const prompt = d.kind === "missing" ? "Name missing from the teaching example" : `Teaching example showed the wrong name ${d.shown}`;
  return [answerLine(prompt, d.picks)];
}

export type ReferenceStep = { prompt: string; picks: string[] };
/** practice referenceActivity: generic over its step, order, evidence and hypothesis kinds. */
export function referenceSummary(d: {
  title: string;
  steps?: ReferenceStep[];
  order?: { final: string[]; wrongTaps: number };
  selectedLabels?: string[];
  checkTaps?: number;
  inspected?: string;
  hypothesis?: string;
  reason?: string;
}): string[] {
  // the board's title is already the step's name in the panel; no "Activity:" line
  const lines: string[] = [];
  if (d.inspected) lines.push(`Inspected: ${d.inspected}`);
  if (d.hypothesis) lines.push(`Chose to test: ${d.hypothesis}`);
  if (d.reason) lines.push(`Because: ${d.reason}`);
  // the same question asked of several pictures: number them, or the teacher
  // cannot tell which answer was for which (doodle-l7 s1)
  const steps = d.steps ?? [];
  const repeated = new Set(steps.map((s) => s.prompt)).size < steps.length;
  steps.forEach((s, i) => lines.push(answerLine(repeated ? `Picture ${i + 1}, ${s.prompt}` : s.prompt, s.picks)));
  if (d.selectedLabels?.length) lines.push(`Kept: ${d.selectedLabels.join(", ")}${d.checkTaps && d.checkTaps > 1 ? ` (checked ${times(d.checkTaps)})` : ""}`);
  if (d.order) {
    lines.push(`Final order: ${d.order.final.map((v, i) => `${i + 1}. ${v}`).join(", ")}`);
    if (d.order.wrongTaps) lines.push(`Wrong taps while ordering: ${d.order.wrongTaps}`);
  }
  return lines;
}

/** practice world-plan: what each shape will do, in which world. */
export function worldPlanSummary(d: { sides: { shape: string; world: string; action: string }[] }): string[] {
  return d.sides.map((s) => `${s.shape}: in ${s.world}, ${s.action}`);
}

/** sneaky: the card the child moved and the AI's answers before and after. */
export function sneakySummary(d: {
  movedFrom: string;
  movedTo: string;
  before: string[];
  after: string[];
  truth: string[];
}): string[] {
  const right = (said: string[]) => said.filter((s, i) => s === d.truth[i]).length;
  return [
    `Found the sneaky card: it was named ${d.movedFrom}, moved to ${d.movedTo}`,
    `Before: the AI was right on ${right(d.before)} of ${d.truth.length} test pictures (said ${d.before.join(", ")})`,
    `After teaching again: right on ${right(d.after)} of ${d.truth.length} (said ${d.after.join(", ")})`,
  ];
}

/** check: per-card answers on the tray check. `answer` is a tray label or "out". */
export function checkSummary(d: { practice: boolean; cards: { was: string; answer: string }[] }): string[] {
  const moved = d.cards.filter((c) => c.answer !== "out" && c.answer !== c.was);
  const out = d.cards.filter((c) => c.answer === "out");
  const lines = [`Checked ${d.cards.length} cards${d.practice ? " (Concy's practice trays)" : ""}: moved ${moved.length}, took out ${out.length}, kept ${d.cards.length - moved.length - out.length}`];
  d.cards.forEach((c, i) => {
    if (c.answer === "out") lines.push(`Card ${i + 1} (was ${c.was}): taken out, not a clear shape`);
    else if (c.answer !== c.was) lines.push(`Card ${i + 1}: moved from ${c.was} to ${c.answer}`);
  });
  return lines;
}

/** review (Lesson 2 "Check before you teach"): each card named by the child.
 *  `was` is the tray it sat in; `final` is the tray it ended in or "out";
 *  `picks` is every name tapped for it, in order, including the ones that were
 *  sent back to look again (the first is the child's own first decision). */
export function reviewSummary(d: { cards: { n: number; was: string; final: string; picks: string[] }[] }): string[] {
  const moved = d.cards.filter((c) => c.final !== "out" && c.final !== c.was);
  const out = d.cards.filter((c) => c.final === "out");
  const lines = [`Named ${plural(d.cards.length, "card")}: moved ${moved.length}, took out ${out.length}, kept ${d.cards.length - moved.length - out.length}`];
  for (const c of d.cards) {
    const said = c.picks.map((p) => (p === "out" ? "not a clear shape" : p));
    const first = said.length > 1 ? `, first said ${q(said[0])} then looked again` : "";
    if (c.final === "out") lines.push(`Card ${c.n} (was ${c.was}): taken out, not a clear shape${first}`);
    else if (c.final !== c.was) lines.push(`Card ${c.n}: moved from ${c.was} to ${c.final}${first}`);
    else if (first) lines.push(`Card ${c.n}: kept in ${c.was}${first}`);
  }
  return lines;
}

/** guide: which pictures went on the booth guide. */
export function guideSummary(d: { use: number; useRight: number; ask: number }): string[] {
  return [
    "Put up the booth guide",
    `Use it for: ${plural(d.use, "picture")} (the AI was right on ${d.useRight})`,
    `Ask the maker about: ${plural(d.ask, "picture")}`,
  ];
}

/** question: the test question the child picked. */
export function questionSummary(d: { card: string; title: string }): string[] {
  return [`Picked: ${d.card}`, `Will test: ${d.title}`];
}

/** claim: the sentence the child picked, with any wrong sentences tried first. */
export function claimSummary(d: { wrongPicks: string[]; right: string }): string[] {
  return [answerLine("Which sentence do your tries allow?", [...d.wrongPicks, d.right])];
}
