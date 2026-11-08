/**
 * Paid Lesson 1 Summary (contract §12): ONE actual saved result from this
 * child, read from their saved evidence at render time. Drawing → the card
 * Concy's AI actually matched and its name → the child's own check.
 * Nothing here is authored: with no saved result it says so, and never invents
 * a success or a mistake to fill the slide.
 *
 * Rendered by the stack slide's live key `doodle-l1-recap` (G6-8), which passes
 * this lesson's evidence, oldest first, the same opaque items as `saved`.
 */
import type { Doodle } from "@/lib/trainer/raster";
import { L1_FIXTURES, cardNumber, fixtureDoodle, nameWord, pickRecap, preparedCards, signWord, type RecapPick } from "@/lib/doodle/l1Puzzles";
import "./DoodleL1Puzzles.css";

const SOURCE: Record<string, string> = { sign: "Her sign, which you made", pair: "Your own drawing", inspect: "The visitor's drawing you checked", debug: "The drawing whose check you fixed", compare: "A drawing you chose to test" };
// her drawing is the story's object: name it as the story does
const source = (p: RecapPick) => p.kind !== "sign" && "ref" in p.drawing && p.drawing.ref === L1_FIXTURES.herDrawing ? "Her drawing, which you tested" : SOURCE[p.kind];
const CHECK: Record<string, string> = { fits: "👍 The name fits", "doesnt-fit": "👎 The name doesn't fit", unsure: "🤷 Not sure" };

function Drawing({ doodle, label }: { doodle: Doodle | null; label: string }) {
  return <svg viewBox="0 0 100 100" role="img" aria-label={label} className="l1r-pic">
    <rect x="1" y="1" width="98" height="98" rx="9" className="l1p-paper" />
    {(doodle ?? []).map((s, i) => <polyline key={i} points={s.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")} className="l1p-ink" />)}
  </svg>;
}

export function DoodleL1Recap({ evidence }: { evidence: unknown[] }) {
  const pick = pickRecap(evidence ?? []);
  if (!pick) return <div className="l1r is-empty" data-testid="l1-recap-empty">
    <p className="l1r-head">No saved drawing yet</p>
    <p className="l1r-line">Tell your teacher about one drawing you remember: what did the picture AI say?</p>
  </div>;
  const drawing = "strokes" in pick.drawing ? pick.drawing.strokes : fixtureDoodle(pick.drawing.ref);
  const card = preparedCards().find((c) => c.id === pick.run.matchedCardId)?.doodle ?? null;
  return <div className="l1r" data-testid="l1-recap">
    <p className="l1r-head">{source(pick)}</p>
    <div className="l1r-row">
      <figure><Drawing doodle={drawing} label={source(pick)} /><figcaption>{pick.intent ? <>You meant <strong>{nameWord(pick.intent)}</strong></> : "The drawing"}</figcaption></figure>
      <span className="l1p-arrow" aria-hidden>→</span>
      <figure><Drawing doodle={card} label={`Prepared card ${cardNumber(pick.run.matchedCardId)}, the card it matched`} /><figcaption>Card {cardNumber(pick.run.matchedCardId)} · The picture AI said <strong>{nameWord(pick.run.returned)}</strong></figcaption></figure>
      <span className="l1p-arrow" aria-hidden>→</span>
      {pick.sign
        ? <div className="l1r-check" data-testid="l1-recap-sign"><span>Your sign says</span><strong>{signWord(pick.sign)}</strong></div>
        : <div className="l1r-check"><span>Your check</span><strong>{pick.judgment === "fixed" ? "Fixed the tick" : pick.judgment === "sign" ? "" : CHECK[pick.judgment]}</strong></div>}
    </div>
  </div>;
}
