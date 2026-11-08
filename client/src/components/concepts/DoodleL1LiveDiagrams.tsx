/**
 * Live diagrams for the paid Lesson 1's stack slides (lib/doodle/liveMatch):
 *
 *   doodle-l1-cards                   Concy's six prepared cards, numbered,
 *                                     names as live text.
 *   doodle-l1-cards:names             the same six cards, picture + name only:
 *                                     before Learn 5 a card number means nothing.
 *   doodle-l1-match:<pack>/<cardId>   a new drawing above the six cards. Held:
 *                                     no card is marked. Revealed: the card the
 *                                     model ACTUALLY matched, and its name as
 *                                     the guess. No feature trace: the engine
 *                                     compares whole pictures, so no slide may
 *                                     claim which part of a card "won".
 */
import { useMemo, type ReactNode } from "react";
import { rasterize } from "@/lib/trainer/raster";
import { PixelThumb } from "@/lib/blockly/stages/DoodleBenchKit";
import { LIVE_CARDS_KEY, LIVE_CARDS_NAMES_KEY, LIVE_INTRO_GUESS_PREFIX, LIVE_MATCH_PREFIX, LIVE_PAPER_EXAMPLE_KEY, LIVE_RECAP_KEY, LIVE_TWO_WAYS_KEY, SHAPE_NAME, liveMatch, preparedCards, type PreparedCard } from "@/lib/doodle/liveMatch";
import { DoodleL1RecapSlot } from "@/lib/blockly/stages/DoodleL1RecapSlot";

const INK = "#2e1065";
const PICK = "#7c3aed";
/** The story's own drawing keeps one name on every screen ("her drawing"). */
const inputName = (tag: string | undefined, fallback: string) => (tag === "her drawing" ? "Her drawing" : fallback);

function CardTile({ c, marked, dim, size, numbered = true }: { c: PreparedCard; marked: boolean; dim: boolean; size: number; numbered?: boolean }) {
  const px = useMemo(() => rasterize(c.card.doodle), [c]);
  return (
    <div data-card={c.card.id} data-marked={marked ? "true" : "false"} className="flex flex-col items-center gap-1 rounded-xl px-2 pt-1 pb-1.5"
      style={{ background: "#ffffff", border: `${marked ? 4 : 2}px solid ${marked ? PICK : "#ddd3f3"}`, opacity: dim ? 0.45 : 1, boxShadow: marked ? "0 6px 18px rgba(124,58,237,0.35)" : "none" }}>
      {numbered ? <span className="font-extrabold" style={{ fontSize: 15, color: marked ? PICK : "#6b5b95" }}>{c.n}</span> : null}
      <PixelThumb pixels={px} size={size} title={numbered ? `Card ${c.n}` : `${SHAPE_NAME[c.card.classId] ?? c.card.classId} card`} />
      <span className="font-extrabold" style={{ fontSize: 16, color: INK }}>{SHAPE_NAME[c.card.classId] ?? c.card.classId}</span>
    </div>
  );
}

/** Never a ragged wrap: three across (circles over triangles) when the cards
 *  are the slide, one row of six when they sit under a new drawing. */
function CardRow({ markedId, layout, size, numbered = true }: { markedId?: string; layout: "grid" | "row"; size: number; numbered?: boolean }) {
  const cards = preparedCards();
  if (!cards.length) return <div role="note" style={{ fontWeight: 800 }}>Concy's cards are missing.</div>;
  return (
    <div className="grid justify-center gap-2.5" data-testid="l1-prepared-cards" style={{ gridTemplateColumns: `repeat(${layout === "grid" ? 3 : 6}, auto)` }}>
      {cards.map((c) => <CardTile key={c.card.id} c={c} size={size} numbered={numbered} marked={c.card.id === markedId} dim={!!markedId && c.card.id !== markedId} />)}
    </div>
  );
}

export function PreparedCardsDiagram({ numbered = true }: { numbered?: boolean }) {
  return <CardRow layout="grid" size={104} numbered={numbered} />;
}

export function LiveMatchDiagram({ inputRef, revealed }: { inputRef: string; revealed: boolean }) {
  const m = useMemo(() => liveMatch(inputRef), [inputRef]);
  const px = useMemo(() => (m ? rasterize(m.input.doodle) : null), [m]);
  if (!m) return <div role="note" style={{ fontWeight: 800 }}>Picture missing: {inputRef}</div>;
  return (
    <div className="flex flex-col items-center justify-center gap-3" data-testid="l1-live-match" data-revealed={revealed ? "true" : "false"}>
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center gap-1">
          <PixelThumb pixels={px} size={120} title={inputName(m.input.tag, "The new drawing")} />
          <span className="font-bold" style={{ fontSize: 13, color: "#6b5b95" }}>{inputName(m.input.tag, "New drawing")}</span>
        </div>
        {revealed && (
          <div className="font-extrabold rounded-xl px-3 py-2" data-testid="l1-live-guess" style={{ fontSize: 18, color: INK, background: "#ede4ff" }}>
            Card {m.matched.n} → picture AI says <span style={{ color: PICK }}>{SHAPE_NAME[m.classId] ?? m.classId}</span>
          </div>
        )}
      </div>
      <CardRow layout="row" size={76} markedId={revealed ? m.matched.card.id : undefined} />
    </div>
  );
}

/** The first AI moment stays simple for a beginning reader: see one visitor
 * drawing, predict aloud, reveal the engine's actual name and source card. */
export function IntroGuessDiagram({ inputRef, revealed }: { inputRef: string; revealed: boolean }) {
  const m = useMemo(() => liveMatch(inputRef), [inputRef]);
  const pixels = useMemo(() => (m ? rasterize(m.input.doodle) : null), [m]);
  if (!m) return <div role="note">The visitor drawing is missing.</div>;
  return <div data-testid="l1-intro-guess" data-revealed={revealed ? "true" : "false"} className="flex flex-col items-center justify-center gap-4">
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-white px-6 py-3" style={{ border: "2px solid #ddd3f3" }}>
      <PixelThumb pixels={pixels} size={154} title={inputName(m.input.tag, "The visitor's new drawing")} />
      <strong style={{ color: INK, fontSize: 18 }}>{inputName(m.input.tag, "Visitor's drawing")}</strong>
    </div>
    {revealed ? <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-3" style={{ border: "2px solid #cdb8f6" }}>
      <span aria-hidden style={{ fontSize: 26, color: PICK, fontWeight: 900 }}>→</span>
      <CardTile c={m.matched} size={94} numbered={false} marked={true} dim={false} />
      <strong data-testid="l1-intro-result" style={{ color: INK, fontSize: 20 }}>AI says {SHAPE_NAME[m.classId] ?? m.classId}</strong>
    </div> : null}
  </div>;
}

/** A classroom analogy with just two cards. This is deliberately labelled as
 * a paper comparison; the live prepared learner checks all six cards below. */
export function PaperExampleDiagram({ revealed }: { revealed: boolean }) {
  const example = useMemo(() => liveMatch("doodle-l1-name-check/l1n-guest-triangle"), []);
  const cards = useMemo(() => preparedCards(), []);
  const circle = cards.find((c) => c.card.classId === "circle");
  const triangle = cards.find((c) => c.card.classId === "triangle");
  if (!example || !circle || !triangle) return <div role="note">The example cards are missing.</div>;
  return <div className="flex flex-col items-center gap-3" data-testid="l1-two-card-example">
    <div className="flex flex-col items-center gap-1">
      <PixelThumb pixels={rasterize(example.input.doodle)} size={130} title="A new drawing with no name yet" />
      <span className="font-bold" style={{ color: INK, fontSize: 17 }}>New drawing · no name yet</span>
    </div>
    <div className="flex items-center gap-3" aria-label="Compare the new drawing with a Circle card and a Triangle card">
      <CardTile c={circle} size={95} numbered={false} marked={false} dim={false} />
      <span aria-hidden style={{ color: PICK, fontSize: 26, fontWeight: 900 }}>or</span>
      <CardTile c={triangle} size={95} numbered={false} marked={revealed} dim={false} />
    </div>
    {revealed && <span className="font-extrabold rounded-xl px-4 py-1.5" style={{ color: "#4c1d95", background: "#ede4ff", fontSize: 17 }}>This example looks more like the Triangle card.</span>}
  </div>;
}

export function TwoWaysDiagram() {
  const example = liveMatch("doodle-l1-name-check/l1n-guest-triangle");
  const matched = example && preparedCards().find((c) => c.card.id === example.matched.card.id);
  if (!example || !matched) return <div role="note">The example drawing is missing.</div>;
  return <div className="flex flex-col items-center gap-3 w-full" style={{ maxWidth: 730 }} data-testid="l1-two-ways">
    <div className="flex flex-col items-center gap-1">
      <PixelThumb pixels={rasterize(example.input.doodle)} size={105} title="The new drawing both paths will name" />
      <strong style={{ color: INK, fontSize: 18 }}>One new drawing</strong>
    </div>
    <div className="grid grid-cols-2 gap-4 w-full">
      <section className="flex flex-col items-center gap-2 rounded-2xl px-4 py-3 text-center" style={{ border: "2px solid #ddd3f3", background: "white" }}>
        <strong style={{ color: INK, fontSize: 20 }}>A person counts corners</strong>
        <span style={{ color: INK, fontSize: 18 }}>Three corners → <b>Triangle</b></span>
      </section>
      <section className="flex flex-col items-center gap-2 rounded-2xl px-4 py-3 text-center" style={{ border: "2px solid #cdb8f6", background: "#f5f0ff" }}>
        <strong style={{ color: INK, fontSize: 20 }}>The picture AI uses cards</strong>
        <div className="flex items-center gap-2">
          <PixelThumb pixels={rasterize(matched.card.doodle)} size={64} title="The named card actually matched by the picture AI" />
          <span style={{ color: INK, fontSize: 18 }}>Card says <b>{SHAPE_NAME[example.classId] ?? example.classId}</b></span>
        </div>
      </section>
    </div>
  </div>;
}

/** A live key rendered for StackSlide, or null for any other key. */
export function renderLiveDiagram(key: string, revealed: boolean, projectId?: string): ReactNode | null {
  if (key === LIVE_TWO_WAYS_KEY) return <TwoWaysDiagram />;
  if (key === LIVE_PAPER_EXAMPLE_KEY) return <PaperExampleDiagram revealed={revealed} />;
  if (key === LIVE_RECAP_KEY) return <DoodleL1RecapSlot projectId={projectId} />;
  if (key === LIVE_CARDS_KEY) return <PreparedCardsDiagram />;
  if (key === LIVE_CARDS_NAMES_KEY) return <PreparedCardsDiagram numbered={false} />;
  if (key.startsWith(LIVE_INTRO_GUESS_PREFIX)) return <IntroGuessDiagram inputRef={key.slice(LIVE_INTRO_GUESS_PREFIX.length)} revealed={revealed} />;
  if (key.startsWith(LIVE_MATCH_PREFIX)) return <LiveMatchDiagram inputRef={key.slice(LIVE_MATCH_PREFIX.length)} revealed={revealed} />;
  return null;
}
