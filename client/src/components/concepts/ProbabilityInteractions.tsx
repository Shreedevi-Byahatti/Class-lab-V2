/**
 * Hands-on micro-beats for the G7 probability lesson.
 *
 * Why: seventeen concept slides taught the child by showing them a picture. A
 * picture is a large improvement on a paragraph and still not the same as doing
 * something. The `interaction` beat type has existed in this repo the whole
 * time — the deck already gates Next until the panel calls `onDone()` — and this
 * lesson used it zero times.
 *
 * House contract, copied from LessonInteractions: a fixed ~500px design width
 * scaled by the deck's contentScale wrapper, a wrong action that shakes and
 * coaches rather than penalising, and no persistence (a revisit replays it).
 *
 * Coaching lines are misconception-specific, never "try again". A child who
 * puts "snow in Miami" exactly on 0 has made a real and interesting mistake —
 * confusing impossible with very unlikely — and the panel says so.
 */
import { useRef, useState } from "react";
import type { ComponentType } from "react";
import { INK, OPEN_GREEN } from "@/components/concepts/LessonDiagrams";
import { ProbLine, probLabel } from "@/components/concepts/ProbabilityDiagrams";

const BLUE = "#3b82f6";
const AMBER = "#d97706";
const SUB = "#475069";

/** ProbLine's design width and track inset — the pointer maps through both. */
const PL_W = 460, PL_PAD = 30;

const PI_KEYFRAMES = `
@keyframes pi-shake { 0%,100% { transform:translateX(0) } 25% { transform:translateX(-6px) } 75% { transform:translateX(6px) } }
@keyframes pi-pop { 0% { opacity:0; transform:scale(.6) } 70% { opacity:1; transform:scale(1.08) } 100% { opacity:1; transform:scale(1) } }
@keyframes pi-rise { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:none } }
`;

function Coach({ tone, children }: { tone: "good" | "bad" | "idle"; children: React.ReactNode }) {
  const c = tone === "good" ? OPEN_GREEN : tone === "bad" ? AMBER : SUB;
  return (
    <div
      className="text-center font-extrabold px-4"
      style={{ color: c, fontSize: 13.5, lineHeight: 1.4, minHeight: 38, maxWidth: 460, animation: "pi-rise .28s ease both" }}
    >
      {children}
    </div>
  );
}

/* ── 1 · place a statement on the 0-to-1 scale ───────────────────────────── */

type ScaleItem = {
  text: string;
  /** Accepted band, inclusive. */
  lo: number; hi: number;
  /** Exactly-zero is its own mistake here, so it gets its own line. */
  zeroNote?: string;
  hint: (v: number) => string;
  reveal: string;
};

/* Statements live in the lesson's own two worlds (the match, the fair) — the
 * originals jumped to a hospital and to Miami, two worlds the lesson never
 * visits, which was one instance of the story-scatter the owner flagged. */
const SCALE_ITEMS: ScaleItem[] = [
  {
    /* NOT the captain's suspect coin — whether THAT one is fair is the lesson's
     * open question, and this panel must not settle it. The referee's coin is
     * the ordinary fair one. */
    text: "The referee tosses a fair coin. It lands heads.",
    lo: 0.4, hi: 0.6,
    hint: (v) => (v < 0.4 ? "You have made it unlikely. Is heads rarer than tails?" : "You have made it likely. A fair toss has no favorite."),
    reveal: "About a half. A fair toss goes either way, same chance each.",
  },
  {
    text: "You win the giant bear on your first ever spin",
    lo: 0.02, hi: 0.15,
    zeroNote: "That is right at 0, and 0 means it can NEVER happen. People DO win the bear, just rarely. Nudge it just off the end.",
    hint: (v) => (v > 0.15 ? "Far too likely for the top prize. Slide it much closer to 0." : "Almost. Keep it just clear of 0 itself."),
    reveal: "Very close to 0, but not 0. Very unlikely is not the same as impossible.",
  },
];

function ScaleDragPanel({ onDone }: { onDone: () => void }) {
  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState(0.82);   // outside BOTH accept bands: pressing Place without moving must fail
  const [placed, setPlaced] = useState(false);
  const [coach, setCoach] = useState<{ tone: "good" | "bad" | "idle"; msg: string }>({ tone: "idle", msg: "Drag the marker, then press Place it." });
  const [shake, setShake] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const item = SCALE_ITEMS[idx];

  // ProbLine draws its track inset by PAD inside a 460-wide viewBox and centres
  // itself when the container is wider, so the pointer has to be mapped through
  // BOTH — otherwise the marker lags the finger by the pad at one end and
  // overshoots at the other.
  const setFromX = (clientX: number) => {
    const el = trackRef.current; if (!el || placed) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(r.width, PL_W);
    const left = r.left + (r.width - w) / 2;
    const pad = (PL_PAD / PL_W) * w;
    setVal(Math.max(0, Math.min(1, (clientX - left - pad) / (w - pad * 2))));
  };
  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setFromX(e.clientX);
  };
  const onMove = (e: React.PointerEvent) => { if (e.buttons) setFromX(e.clientX); };

  const place = () => {
    if (placed) return;
    const v = val;
    if (item.zeroNote && v <= 0.01) { setShake((s) => s + 1); setCoach({ tone: "bad", msg: item.zeroNote }); return; }
    if (v < item.lo || v > item.hi) { setShake((s) => s + 1); setCoach({ tone: "bad", msg: item.hint(v) }); return; }
    setPlaced(true);
    setCoach({ tone: "good", msg: item.reveal });
    if (idx === SCALE_ITEMS.length - 1) onDone();
  };
  const next = () => { setIdx((i) => i + 1); setVal(0.82); setPlaced(false); setCoach({ tone: "idle", msg: "Drag the marker, then press Place it." }); };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-5" style={{ maxWidth: 520, margin: "0 auto" }}>
      <style>{PI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: INK, maxWidth: 440, lineHeight: 1.35 }}>
        Where does this belong?
      </div>
      <div
        key={idx}
        className="rounded-2xl px-4 py-2.5 text-center font-extrabold"
        style={{ background: "#eef2ff", border: `2px solid #c7d2fe`, color: "#312e81", fontSize: 14.5, maxWidth: 460, animation: "pi-pop .3s cubic-bezier(.34,1.56,.64,1) both" }}
      >
        “{item.text}”
      </div>

      {/* The SAME number line the concept slide taught on — house geometry,
       *  ticks and numerals present. It used to be a bare gradient bar with two
       *  end posts: no ticks, no numbers, and a "50%" readout under an axis the
       *  lesson labels in decimals. The child was asked to place a value on a
       *  line that showed them none. */}
      <div
        className="w-full"
        style={{ maxWidth: 460, animation: shake ? "pi-shake .3s" : undefined }}
        key={`t${shake}`}
      >
        <div
          ref={trackRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          className="relative"
          style={{ cursor: placed ? "default" : "grab", touchAction: "none", padding: "30px 0 4px" }}
        >
          <ProbLine
            value={val}
            state={placed ? "correct" : "set"}
            valueLabel={probLabel(Math.round(val * 100) / 100)}
          />
        </div>
      </div>

      <Coach tone={coach.tone}>{coach.msg}</Coach>

      {!placed ? (
        <button type="button" onClick={place} className="rounded-2xl font-extrabold press-bounce"
          style={{ background: BLUE, color: "#fff", padding: "9px 24px", fontSize: 14.5, border: "none" }}>
          Place it
        </button>
      ) : idx < SCALE_ITEMS.length - 1 ? (
        <button type="button" onClick={next} className="rounded-2xl font-extrabold press-bounce"
          style={{ background: INK, color: "#fff", padding: "9px 24px", fontSize: 14.5, border: "none" }}>
          Next one →
        </button>
      ) : (
        <span className="font-extrabold" style={{ fontSize: 13.5, color: OPEN_GREEN }}>Both placed ✓</span>
      )}
    </div>
  );
}

/* ── 2 · count the sectors that win ──────────────────────────────────────── */

/** Tap the blue sectors. The fraction assembles from what was tapped, so the
 *  denominator is felt as "all of them" rather than read as a number — the 3/4
 *  misconception (counting colours, not sectors) is hard to hold once you have
 *  touched all eight. */
const SECTORS = ["#3b82f6", "#3b82f6", "#3b82f6", "#be2032", "#be2032", "#2b8a3e", "#2b8a3e", "#eab308"];

function CountSectorsPanel({ onDone }: { onDone: () => void }) {
  const [hit, setHit] = useState<number[]>([]);
  const [wrong, setWrong] = useState(0);
  const [coach, setCoach] = useState("Tap every BLUE sector.");
  const done = hit.length === 3;
  const R = 84, C = 100, seg = 360 / 8;
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;

  const tap = (i: number) => {
    if (done) return;
    if (SECTORS[i] !== BLUE) {
      setWrong((w) => w + 1);
      setCoach("That one is not blue — but it still counts as a sector you COULD land on.");
      return;
    }
    /* setCoach and onDone used to be called from INSIDE this updater. React runs
     * updaters twice under StrictMode, and onDone() reaches into the parent, so
     * completing the panel logged "Cannot update a component while rendering a
     * different component". Same defect class as the race loop. The next state is
     * computed first, then the effects run in the event handler where they
     * belong. */
    if (hit.includes(i)) return;
    const next = [...hit, i];
    setHit(next);
    if (next.length === 3) { setCoach("Three blue sectors out of eight. That is 3/8."); onDone(); }
    else setCoach(`${next.length} of the blue sectors found.`);
  };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-2.5 px-5" style={{ maxWidth: 520, margin: "0 auto" }}>
      <style>{PI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: INK }}>Your turn: count the winning sectors.</div>
      <div className="flex items-center gap-5 flex-wrap justify-center">
        <svg
          width={200} height={200} viewBox="0 0 200 200" key={`w${wrong}`}
          style={{ animation: wrong ? "pi-shake .3s" : undefined }}
          role="group"
          aria-label="Spinner with eight equal sectors. Select every blue one."
        >
          <circle cx={C} cy={C} r={R + 4} fill={INK} />
          {SECTORS.map((f, i) => {
            const a = i * seg, b = (i + 1) * seg, large = b - a > 180 ? 1 : 0;
            const on = hit.includes(i);
            return (
              <path
                key={i}
                d={`M ${C} ${C} L ${C + R * Math.cos(rad(a))} ${C + R * Math.sin(rad(a))} A ${R} ${R} 0 ${large} 1 ${C + R * Math.cos(rad(b))} ${C + R * Math.sin(rad(b))} Z`}
                fill={f} stroke="#fff" strokeWidth={on ? 4.5 : 2.5}
                /* Unselected sectors used to sit at 0.45 opacity, so the child met
                 * a washed-out wheel at the exact moment the task was "tell blue
                 * from green and red on it" — four slides after seeing the same
                 * spinner at full saturation. Selection is already unmistakable
                 * from the white disc and tick drawn on top, so the hues stay
                 * honest and only the stroke thickens. */
                style={{ cursor: done ? "default" : "pointer", transition: "stroke-width .18s" }}
                onClick={() => tap(i)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(i); } }}
                tabIndex={done ? -1 : 0}
                role="checkbox"
                aria-checked={on}
                aria-label={`Sector ${i + 1}`}
              />
            );
          })}
          {hit.map((i) => {
            const mid = rad(i * seg + seg / 2);
            return <circle key={i} cx={C + (R * 0.62) * Math.cos(mid)} cy={C + (R * 0.62) * Math.sin(mid)} r={11} fill="#fff" style={{ animation: "pi-pop .3s both" }} />;
          })}
          {hit.map((i) => {
            const mid = rad(i * seg + seg / 2);
            return <text key={`t${i}`} x={C + (R * 0.62) * Math.cos(mid)} y={C + (R * 0.62) * Math.sin(mid) + 5} textAnchor="middle" fontSize={14} fontWeight={900} fill={BLUE}>✓</text>;
          })}
          <circle cx={C} cy={C} r={9} fill={INK} />
        </svg>
        <div className="flex flex-col items-center" style={{ minWidth: 96 }}>
          <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".04em", color: BLUE }}>BLUE</span>
          <span style={{ fontSize: 40, fontWeight: 900, color: BLUE, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>{hit.length}</span>
          <div style={{ width: 62, height: 3.4, background: INK, borderRadius: 2, margin: "4px 0" }} />
          <span style={{ fontSize: 40, fontWeight: 900, color: done ? INK : "#cbd5e1", lineHeight: 1.05 }}>{done ? 8 : "?"}</span>
          <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".04em", color: SUB }}>SECTORS</span>
        </div>
      </div>
      <Coach tone={done ? "good" : wrong ? "bad" : "idle"}>{coach}</Coach>
    </div>
  );
}

/* ── 3 · put each company's evidence on the line ─────────────────────────── */

/** The verdict, made spatial.
 *
 *  Two of the beats this replaces were arithmetic on the same two numbers —
 *  "what is each experimental probability?" then "how far off is each?" — asked
 *  as multiple choice, back to back, in the middle of a run of nine questions.
 *  The child could reach the right answer by elimination without ever forming a
 *  picture of how far off is far.
 *
 *  Here they work out each company's result and PLACE it, then the honest band
 *  appears: where three spinners we set to a truthful 40% actually landed. One
 *  company sits inside it and one is nowhere near, and the child sees that
 *  rather than being told it. It is also the fourth appearance of the same 0-to-1
 *  line — taught, dragged, used to read a sealed box, now used to judge a claim. */
const COMPANIES = [
  { name: "GemSpin", wins: 412, plays: 1000, lo: 0.385, hi: 0.44,
    hint: (v: number) => (v > 0.44 ? "Too far right. 412 out of 1,000 is just over four in ten." : "Too far left. 412 out of 1,000 is a little MORE than 0.40.") },
  { name: "LuckyDrop", wins: 287, plays: 1000, lo: 0.26, hi: 0.315,
    hint: (v: number) => (v > 0.315 ? "Too far right. 287 out of 1,000 is well under three in ten." : "Too far left. 287 out of 1,000 is a bit under 0.29.") },
];

/** Three spinners we set to a truthful 40%, run 1,000 plays each: 409, 386, 397. */
const HONEST: [number, number] = [0.386, 0.409];

function EvidenceLinePanel({ onDone }: { onDone: () => void }) {
  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState(0.5);
  const [placed, setPlaced] = useState<number[]>([]);
  const [shake, setShake] = useState(0);
  const [coach, setCoach] = useState<{ tone: "good" | "bad" | "idle"; msg: string }>(
    { tone: "idle", msg: "Work out the fraction, then drag the marker there." },
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const co = COMPANIES[idx];
  const finished = placed.length === COMPANIES.length;

  const setFromX = (clientX: number) => {
    const el = trackRef.current; if (!el || finished) return;
    const r = el.getBoundingClientRect();
    const w = Math.min(r.width, PL_W);
    const left = r.left + (r.width - w) / 2;
    const pad = (PL_PAD / PL_W) * w;
    setVal(Math.max(0, Math.min(1, (clientX - left - pad) / (w - pad * 2))));
  };

  const place = () => {
    if (finished) return;
    if (val < co.lo || val > co.hi) {
      setShake((s) => s + 1);
      setCoach({ tone: "bad", msg: co.hint(val) });
      return;
    }
    const next = [...placed, val];
    setPlaced(next);
    if (next.length === COMPANIES.length) {
      setCoach({
        tone: "good",
        msg: "Both claimed 0.40. Honest 40% spinners landed in the shaded band. One of these is inside it. One is nowhere near.",
      });
      onDone();
    } else {
      setCoach({ tone: "good", msg: `${co.name} lands there. Now the other one.` });
      setIdx((i) => i + 1);
      setVal(0.5);
    }
  };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-5" style={{ maxWidth: 520, margin: "0 auto" }}>
      <style>{PI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: INK, maxWidth: 450, lineHeight: 1.35 }}>
        {finished ? "Same claim. Same 1,000 plays." : `${co.name} won ${co.wins} of its ${co.plays.toLocaleString()} plays.`}
      </div>
      {!finished ? (
        <div
          key={idx}
          className="rounded-2xl px-4 py-2 text-center font-extrabold"
          style={{ background: "#eef2ff", border: "2px solid #c7d2fe", color: "#312e81", fontSize: 14.5, animation: "pi-pop .3s cubic-bezier(.34,1.56,.64,1) both" }}
        >
          Where does {co.wins} out of {co.plays.toLocaleString()} belong?
        </div>
      ) : null}

      <div className="w-full" style={{ maxWidth: 460, animation: shake ? "pi-shake .3s" : undefined }} key={`t${shake}`}>
        <div
          ref={trackRef}
          onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setFromX(e.clientX); }}
          onPointerMove={(e) => { if (e.buttons) setFromX(e.clientX); }}
          className="relative"
          style={{ cursor: finished ? "default" : "grab", touchAction: "none", padding: "30px 0 4px" }}
        >
          <ProbLine
            value={finished ? undefined : val}
            state={finished ? "empty" : "set"}
            valueLabel={probLabel(Math.round(val * 100) / 100)}
            trail={finished ? undefined : placed}
            claim={0.4}
            band={finished ? HONEST : undefined}
            marks={
              finished
                ? COMPANIES.map((c, i) => ({
                    at: c.wins / c.plays,
                    label: `${c.name} ${probLabel(c.wins / c.plays)}`,
                    tone: (c.wins / c.plays >= HONEST[0] - 0.03 && c.wins / c.plays <= HONEST[1] + 0.03
                      ? "good"
                      : "bad") as "good" | "bad",
                  }))
                : undefined
            }
          />
        </div>
      </div>

      <Coach tone={coach.tone}>{coach.msg}</Coach>

      {!finished ? (
        <button type="button" onClick={place} className="rounded-2xl font-extrabold press-bounce"
          style={{ background: BLUE, color: "#fff", padding: "9px 24px", fontSize: 14.5, border: "none" }}>
          Place {co.name}
        </button>
      ) : (
        <span className="font-extrabold" style={{ fontSize: 13.5, color: OPEN_GREEN }}>Both placed ✓</span>
      )}
    </div>
  );
}

export const PROBABILITY_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "prob-scale-drag": ScaleDragPanel,
  "prob-count-sectors": CountSectorsPanel,
  "prob-evidence-line": EvidenceLinePanel,
};
