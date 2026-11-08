/**
 * What the teacher reads off one paid-L1 puzzle record (lib/doodle/records).
 *
 * The evidence shape belongs to the puzzle component (G1-5's
 * lib/doodle/l1Puzzles.ts), so this reads it leniently: a field it does not
 * find is left out, never invented, and a kind it does not know is shown by
 * name. Pure, so the teacher's view is testable.
 */
import type { DoodleRecord } from "./records";

type Ref = { pack: string; cardId: string } | { b64: string };
export type RunView = {
  /** "packId/cardId" for a prepared drawing, or the packed child drawing */
  input: Ref | null;
  returned: string | null;
  /** the prepared model's ACTUAL winning card, as recorded when it ran */
  matched: { pack: string; cardId: string } | null;
};
/** `pictures`: drawings the child judged with no model run (Puzzle A). */
export type RecordView = { id: string; title: string; lines: string[]; runs: RunView[]; pictures: Ref[] };

const TITLE: Record<string, string> = {
  namer: "Named the pictures",
  inspect: "Checked one guess",
  compare: "Compared drawings",
  debug: "Fixed a person's check",
  pair: "Same name, different look",
  sign: "Made her sign",
};
const SIGN: Record<string, string> = { circle: "Circle", triangle: "Triangle", ask: "Ask the artist" };
const PART: Record<string, string> = { round: "a round part", straight: "a flat side", corner: "a corner" };
const CHANGE: Record<string, string> = { corners: "the corners", sides: "how many sides", color: "the line color" };
const JUDGED: Record<string, string> = { fits: "fits", "doesnt-fit": "doesn't fit", unsure: "not sure" };

const str = (x: unknown): string | null => (typeof x === "string" && x ? x : null);
function word(x: unknown): string | null {
  if (typeof x === "boolean") return x ? "yes" : "no";
  if (typeof x === "number") return String(x);
  const s = str(x);
  if (s) return JUDGED[s] ?? s;
  // a clue is {kind, x, y}: the teacher needs the kind, not the coordinates
  if (x && typeof x === "object" && str((x as { kind?: unknown }).kind)) return str((x as { kind: string }).kind);
  return null;
}

function packRef(x: unknown): { pack: string; cardId: string } | null {
  const s = str(x);
  if (!s) return null;
  const i = s.indexOf("/");
  return i > 0 && i < s.length - 1 ? { pack: s.slice(0, i), cardId: s.slice(i + 1) } : null;
}

export function runView(raw: unknown): RunView | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const b64 = str(r.inputB64);
  const model = str(r.modelId);
  const matchedId = str(r.matchedCardId);
  return {
    input: b64 ? { b64 } : packRef(r.inputId),
    returned: str(r.returned),
    matched: matchedId ? packRef(matchedId) ?? (model ? { pack: model, cardId: matchedId } : null) : null,
  };
}

export function recordView(rec: DoodleRecord): RecordView {
  const e = (rec.evidence && typeof rec.evidence === "object" ? rec.evidence : {}) as Record<string, unknown>;
  // Puzzle C ("Find the Triangle") keeps one run per try, in the order run
  const tries = Array.isArray(e.tries) ? (e.tries as Record<string, unknown>[]).filter((t) => t && typeof t === "object") : [];
  const runs = [...(Array.isArray(e.runs) ? e.runs : []), e.run, e.rerun, ...tries.map((t) => t.run)].map(runView).filter((r): r is RunView => !!r);
  const pictures = [e.pictureId, e.drawingId].map(packRef).filter((r): r is { pack: string; cardId: string } => !!r);
  const lines: string[] = [];
  const add = (label: string, v: unknown) => { const w = word(v); if (w) lines.push(`${label}: ${w}`); };
  // Step 10's sign (N8): the decision, where they pointed, and what they said in Step 4
  if (rec.kind === "sign") {
    const sign = str(e.choice), was = str(e.revisedFrom), earlier = str(e.earlierName);
    const part = e.mark && typeof e.mark === "object" ? str((e.mark as { part?: unknown }).part) : null;
    if (sign) lines.push(`Their sign: ${SIGN[sign] ?? sign}`);
    lines.push(part ? `Their clue: ${PART[part] ?? part}` : "Their clue: none");
    if (earlier) lines.push(`In Step 4 they said: ${earlier === "unsure" ? "Not sure" : SIGN[earlier] ?? earlier}`);
    if (was) lines.push(`First chose: ${SIGN[was] ?? was}`);
    const revisions = typeof e.revisions === "number" ? e.revisions : 0;
    if (revisions > 0) lines.push(`Changed their mind ${revisions}×`);
    return { id: rec.id, title: TITLE.sign, lines, runs, pictures };
  }
  add("Intended", e.intent);
  add("Looking for", e.goal);
  add("Named it", e.name);
  add("First said", e.revisedFrom);
  if (e.contradiction === true) lines.push("Their clue and their name disagree");
  add("Predicted", e.predictedName ?? e.prediction);
  add("Clue", e.clue);
  // where the clue landed: the teacher sees a pin moved onto a feature, and a
  // pin that is not on one, as recorded (never re-derived here)
  if (e.clue && typeof e.clue === "object") {
    // onFeature is about the clue they NAMED: a "corner" pin on a straight
    // side is on the line but not on a corner; an "edge" clue means a ROUND
    // edge, and a straight side is not one
    const named = str((e.clue as { kind?: unknown }).kind);
    if (e.onFeature === false) lines.push(named === "corner" ? "Their mark is not on a corner" : named === "edge" ? "Their mark is not on a round edge" : named === "flat" ? "Their mark is not on a flat side" : "Their mark is not on the clue they named");
    else if (e.snapped === true) lines.push("Their clue was moved onto the nearest corner or edge");
  }
  if (Array.isArray(e.offeredIds) && e.offeredIds.length) {
    if (tries.length) lines.push(`Tried ${tries.length} of ${e.offeredIds.length} drawings offered`);
    else {
      const chosen = Array.isArray(e.chosen) ? e.chosen.length : e.run ? 1 : 0;
      lines.push(`Chose ${chosen || "?"} of ${e.offeredIds.length} drawings offered`);
    }
  }
  add("Their check", e.judgment);
  if (Array.isArray(e.judgments)) e.judgments.forEach((j, i) => add(`Check ${i + 1}`, j));
  add("More alike", e.moreAlike);
  tries.forEach((t, i) => {
    const j = word(t.judgment);
    const was = word(t.revisedFrom);
    if (j) lines.push(`Try ${i + 1} check: ${j}${was ? ` (first said ${was})` : ""}`);
  });
  if (typeof e.found === "boolean" && str(e.goal)) lines.push(e.found ? `Found a ${e.goal}` : `Did not find a ${e.goal}`);
  // Step 7 (N7): their first reading of the two names, and what they said changed
  if (rec.kind === "compare" && str(e.comparison)) lines.push(`They said the names were: ${e.comparison === "unsure" ? "not sure" : e.comparison}`);
  if (rec.kind === "compare" && str(e.changed)) {
    const tried = Array.isArray(e.changedTries) ? (e.changedTries as unknown[]).map(str).filter((x): x is string => !!x) : [];
    lines.push(`What changed (first answer): ${CHANGE[e.changed as string] ?? e.changed}${tried.length > 1 ? `; then ${tried.slice(1).map((c) => CHANGE[c] ?? c).join(", then ")}` : ""}`);
  }
  if (typeof e.pairsTried === "number" && e.pairsTried > 1) lines.push(`Tried ${e.pairsTried} pairs`);
  add("Checker said", e.seededTick);
  add("They corrected it to", e.correctedTick);
  add("Same result on rerun", e.sameResult);
  add("What they saw", e.observed);
  add("Moved it", e.moved);
  add("Size compared with the first", e.sizeRatio);
  const revisions = typeof e.revisions === "number" ? e.revisions : Array.isArray(e.revisions) ? e.revisions.length : 0;
  if (revisions > 0) lines.push(`Changed their mind ${revisions}×`);
  const title = rec.kind === "compare" && str(e.goal) ? `Looked for a ${e.goal}` : TITLE[rec.kind] ?? `Recorded: ${rec.kind}`;
  return { id: rec.id, title, lines, runs, pictures };
}
