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
import { LIVE_SAYS_PREFIX, LIVE_SAYS3_PREFIX, says3Parts,LIVE_CARDS_KEY, LIVE_CARDS_NAMES_KEY, LIVE_CARDS_INK_KEY, LIVE_INTRO_GUESS_PREFIX, LIVE_MATCH_PREFIX, LIVE_PAPER_EXAMPLE_KEY, LIVE_TWO_WAYS_KEY, SHAPE_NAME, liveMatch, preparedCards, type PreparedCard } from "@/lib/doodle/liveMatch";
import { Drawing } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";

const INK = "#1e293b";
const PICK = "#1e293b";
/** The story's own drawing keeps one name on every screen ("her drawing"). */
const inputName = (tag: string | undefined, fallback: string) => (tag === "her drawing" ? "Her drawing" : fallback);

function CardTile({ c, marked, dim, size, numbered = true, ink }: { c: PreparedCard; marked: boolean; dim: boolean; size: number; numbered?: boolean; ink?: boolean }) {
  const px = useMemo(() => rasterize(c.card.doodle), [c]);
  return (
    <div data-card={c.card.id} data-marked={marked ? "true" : "false"} className="flex flex-col items-center gap-1 rounded-xl px-2 pt-1 pb-1.5"
      style={{ background: "#ffffff", border: `${marked ? 4 : 2}px solid ${marked ? PICK : "#e2e8f0"}`, opacity: dim ? 0.45 : 1, boxShadow: marked ? "0 6px 18px rgba(124,58,237,0.35)" : "none" }}>
      {numbered ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: marked ? PICK : "#64748b" }}>{c.n}</span> : null}
      {ink ? <Drawing doodle={c.card.doodle} size={size} label={`${SHAPE_NAME[c.card.classId] ?? c.card.classId} card`} />
        : <PixelThumb pixels={px} size={size} title={numbered ? `Card ${c.n}` : `${SHAPE_NAME[c.card.classId] ?? c.card.classId} card`} />}
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{SHAPE_NAME[c.card.classId] ?? c.card.classId}</span>
    </div>
  );
}

/** Never a ragged wrap: three across (circles over triangles) when the cards
 *  are the slide, one row of six when they sit under a new drawing. */
function CardRow({ markedId, layout, size, numbered = true, ink }: { markedId?: string; layout: "grid" | "row"; size: number; numbered?: boolean; ink?: boolean }) {
  const cards = preparedCards();
  if (!cards.length) return <div role="note" style={{ fontWeight: 800 }}>Concy's cards are missing.</div>;
  return (
    <div className="grid justify-center gap-2.5" data-testid="l1-prepared-cards" style={{ gridTemplateColumns: `repeat(${layout === "grid" ? 3 : 6}, auto)` }}>
      {cards.map((c) => <CardTile key={c.card.id} c={c} size={size} numbered={numbered} ink={ink} marked={c.card.id === markedId} dim={!!markedId && c.card.id !== markedId} />)}
    </div>
  );
}

export function PreparedCardsDiagram({ numbered = true, ink }: { numbered?: boolean; ink?: boolean }) {
  return <CardRow layout="grid" size={104} numbered={numbered} ink={ink} />;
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
          <span className="font-bold" style={{ fontSize: 14, color: "#64748b" }}>{inputName(m.input.tag, "New drawing")}</span>
        </div>
        {revealed && (
          <div className="font-extrabold rounded-xl px-3 py-2" data-testid="l1-live-guess" style={{ fontSize: "var(--play-a, 14px)", color: INK, background: "#f1f5f9" }}>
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
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-white px-6 py-3" style={{ border: "2px solid #e2e8f0" }}>
      <PixelThumb pixels={pixels} size={154} title={inputName(m.input.tag, "The visitor's new drawing")} />
      <strong style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>{inputName(m.input.tag, "Visitor's drawing")}</strong>
    </div>
    {revealed ? <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-3" style={{ border: "2px solid #cbd5e1" }}>
      <span aria-hidden style={{ fontSize: 24, color: PICK, fontWeight: 900 }}>→</span>
      <CardTile c={m.matched} size={94} numbered={false} marked={true} dim={false} />
      <strong data-testid="l1-intro-result" style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>AI says {SHAPE_NAME[m.classId] ?? m.classId}</strong>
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
      <span className="font-bold" style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>New drawing · no name yet</span>
    </div>
    <div className="flex items-center gap-3" aria-label="Compare the new drawing with a Circle card and a Triangle card">
      <CardTile c={circle} size={95} numbered={false} marked={false} dim={false} />
      <span aria-hidden style={{ color: PICK, fontSize: "var(--play-q, 18px)", fontWeight: 900 }}>or</span>
      <CardTile c={triangle} size={95} numbered={false} marked={revealed} dim={false} />
    </div>
    {revealed && <span className="font-extrabold rounded-xl px-4 py-1.5" style={{ color: "#1e293b", background: "#f1f5f9", fontSize: "var(--play-a, 14px)" }}>This example looks more like the Triangle card.</span>}
  </div>;
}

export function TwoWaysDiagram() {
  const example = liveMatch("doodle-l1-name-check/l1n-guest-triangle");
  const matched = example && preparedCards().find((c) => c.card.id === example.matched.card.id);
  if (!example || !matched) return <div role="note">The example drawing is missing.</div>;
  return <div className="flex flex-col items-center gap-3 w-full" style={{ maxWidth: 730 }} data-testid="l1-two-ways">
    <div className="flex flex-col items-center gap-1">
      <PixelThumb pixels={rasterize(example.input.doodle)} size={105} title="The new drawing both paths will name" />
      <strong style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>One new drawing</strong>
    </div>
    <div className="grid grid-cols-2 gap-4 w-full">
      <section className="flex flex-col items-center gap-2 rounded-2xl px-4 py-3 text-center" style={{ border: "2px solid #e2e8f0", background: "white" }}>
        <strong style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>A person counts corners</strong>
        <span style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>Three corners → <b>Triangle</b></span>
      </section>
      <section className="flex flex-col items-center gap-2 rounded-2xl px-4 py-3 text-center" style={{ border: "2px solid #cbd5e1", background: "#f8fafc" }}>
        <strong style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>The picture AI uses cards</strong>
        <div className="flex items-center gap-2">
          <PixelThumb pixels={rasterize(matched.card.doodle)} size={64} title="The named card actually matched by the picture AI" />
          <span style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>Card says <b>{SHAPE_NAME[example.classId] ?? example.classId}</b></span>
        </div>
      </section>
    </div>
  </div>;
}

/** One new drawing and the picture AI's real answer, no card: a child meeting
 *  AI for the first time sees only what it says, then checks it. */
/** One new drawing → the picture AI's real answer. Crisp ink and the same picture-AI box
 *  as the activities (ActivityFrame `Drawing`, AiBox), so a slide and an activity look alike.
 *  After the slide's reveal, an answer that does not fit is marked. */
export function AnswerDiagram({ inputRef, revealed }: { inputRef: string; revealed?: boolean }) {
  const m = useMemo(() => liveMatch(inputRef), [inputRef]);
  if (!m) return <div role="note">The new drawing is missing.</div>;
  const wrong = m.classId !== m.input.classId;
  return <div data-testid="l1-answer" className="flex items-center justify-center gap-5">
    <span className="flex flex-col items-center gap-2">
      <span className="grid place-items-center rounded-3xl" style={{ width: "min(196px, 24vh)", height: "min(196px, 24vh)", border: "3px solid #cbd5e1", background: "#f8fafc" }}>
        <Drawing doodle={m.input.doodle} size="min(170px, 21vh)" label="A new drawing" />
      </span>
      <strong style={{ color: INK, fontSize: "var(--play-a, 14px)" }}>A new drawing</strong>
    </span>
    <svg aria-hidden width="64" height="36" viewBox="0 0 64 36"><line x1="4" y1="18" x2="46" y2="18" stroke="#E8731A" strokeWidth="8" strokeLinecap="round" /><path d="M42 4 L62 18 L42 32 Z" fill="#E8731A" /></svg>
    <span className="flex flex-col items-center gap-2">
      <AiBox width="min(250px, 30vh)" lit screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: "#64748b" }}>It says</span><strong data-testid="l1-answer-name" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>{SHAPE_NAME[m.classId] ?? m.classId}</strong></span>} />
      {revealed && wrong ? <strong className="rounded-full" style={{ padding: "4px 14px", fontSize: "var(--play-a, 14px)", color: "#DC2626", background: "#FEF2F2", border: "2px solid #DC2626" }}>✕ Does not fit</strong> : <span style={{ height: 31 }} aria-hidden />}
    </span>
  </div>;
}

function SaysTile({ inputRef, n, marked }: { inputRef: string; n: number; marked: boolean }) {
  const m = useMemo(() => liveMatch(inputRef), [inputRef]);
  if (!m) return <div role="note">Drawing {n} is missing.</div>;
  return <div data-says-tile={n} data-marked={marked ? "true" : "false"} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-4 pt-2 pb-3"
    style={{ border: `${marked ? 5 : 2}px solid ${marked ? "#DC2626" : "#e2e8f0"}` }}>
    <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "#64748b" }}>{n}</span>
    <Drawing doodle={m.input.doodle} size="min(118px, 15vh)" label={`Drawing ${n}`} />
    <span style={{ color: "#64748b", fontSize: "var(--play-a, 14px)", fontWeight: 800 }}>The picture AI says</span>
    <strong style={{ color: PICK, fontSize: "var(--play-q, 18px)" }}>{SHAPE_NAME[m.classId] ?? m.classId}</strong>
    {marked ? <strong style={{ color: "#DC2626", fontSize: "var(--play-a, 14px)" }}>Does not fit</strong> : null}
  </div>;
}

export function Says3Diagram({ refs, mark }: { refs: string[]; mark: number | null }) {
  return <div data-testid="l1-says3" className="flex items-start justify-center gap-4">
    {refs.map((r, i) => <SaysTile key={r} inputRef={r} n={i + 1} marked={mark === i + 1} />)}
  </div>;
}

/** A live key rendered for StackSlide, or null for any other key. */
export function renderLiveDiagram(key: string, revealed: boolean, projectId?: string): ReactNode | null {
  if (key === LIVE_TWO_WAYS_KEY) return <TwoWaysDiagram />;
  if (key === LIVE_PAPER_EXAMPLE_KEY) return <PaperExampleDiagram revealed={revealed} />;
  if (key === LIVE_CARDS_KEY) return <PreparedCardsDiagram />;
  if (key === LIVE_CARDS_NAMES_KEY) return <PreparedCardsDiagram numbered={false} />;
  if (key === LIVE_CARDS_INK_KEY) return <PreparedCardsDiagram numbered={false} ink />;
  if (key.startsWith(LIVE_INTRO_GUESS_PREFIX)) return <IntroGuessDiagram inputRef={key.slice(LIVE_INTRO_GUESS_PREFIX.length)} revealed={revealed} />;
  if (key.startsWith(LIVE_SAYS3_PREFIX)) { const p = says3Parts(key); return <Says3Diagram refs={p.refs} mark={p.mark} />; }
  if (key.startsWith(LIVE_SAYS_PREFIX)) return <AnswerDiagram inputRef={key.slice(LIVE_SAYS_PREFIX.length)} revealed={revealed} />;
  if (key.startsWith(LIVE_MATCH_PREFIX)) return <LiveMatchDiagram inputRef={key.slice(LIVE_MATCH_PREFIX.length)} revealed={revealed} />;
  return null;
}
