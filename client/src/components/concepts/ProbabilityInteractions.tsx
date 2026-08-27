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

const BLUE = "#3b82f6";
const AMBER = "#d97706";
const SUB = "#475069";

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

const SCALE_ITEMS: ScaleItem[] = [
  {
    text: "The next baby born in this hospital is a girl",
    lo: 0.4, hi: 0.6,
    hint: (v) => (v < 0.4 ? "You have made it unlikely. Is a girl rarer than a boy?" : "You have made it likely. Is a girl commoner than a boy?"),
    reveal: "About a half — roughly the same chance either way.",
  },
  {
    text: "It snows in Miami tomorrow",
    lo: 0.015, hi: 0.15,
    zeroNote: "That is right at 0 — and 0 means it can NEVER happen. It HAS snowed in Miami, just about never. Nudge it just off the end.",
    hint: (v) => (v > 0.15 ? "Far too likely for snow in Florida. Slide it much closer to 0." : "Almost — but keep it clear of 0 itself."),
    reveal: "Very close to 0, but not 0. Extremely unlikely is not the same as impossible.",
  },
];

function ScaleDragPanel({ onDone }: { onDone: () => void }) {
  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState(0.5);
  const [placed, setPlaced] = useState(false);
  const [coach, setCoach] = useState<{ tone: "good" | "bad" | "idle"; msg: string }>({ tone: "idle", msg: "Drag the marker, then press Place it." });
  const [shake, setShake] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const item = SCALE_ITEMS[idx];

  const setFromX = (clientX: number) => {
    const el = trackRef.current; if (!el || placed) return;
    const r = el.getBoundingClientRect();
    setVal(Math.max(0, Math.min(1, (clientX - r.left) / r.width)));
  };
  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setFromX(e.clientX);
  };
  const onMove = (e: React.PointerEvent) => { if (e.buttons) setFromX(e.clientX); };

  const place = () => {
    if (placed) return;
    const v = val;
    if (item.zeroNote && v <= 0.015) { setShake((s) => s + 1); setCoach({ tone: "bad", msg: item.zeroNote }); return; }
    if (v < item.lo || v > item.hi) { setShake((s) => s + 1); setCoach({ tone: "bad", msg: item.hint(v) }); return; }
    setPlaced(true);
    setCoach({ tone: "good", msg: item.reveal });
    if (idx === SCALE_ITEMS.length - 1) onDone();
  };
  const next = () => { setIdx((i) => i + 1); setVal(0.5); setPlaced(false); setCoach({ tone: "idle", msg: "Drag the marker, then press Place it." }); };

  const pct = `${(val * 100).toFixed(0)}%`;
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

      <div className="w-full" style={{ maxWidth: 460 }} key={`t${shake}`}>
        <div
          ref={trackRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          className="relative"
          style={{ height: 58, cursor: placed ? "default" : "pointer", touchAction: "none", animation: shake ? "pi-shake .3s" : undefined }}
        >
          {/* the track */}
          <div className="absolute" style={{ left: 0, right: 0, top: 24, height: 12, borderRadius: 6, background: "linear-gradient(90deg,#e2e8f0,#3b82f6)", border: `2px solid ${INK}` }} />
          {/* the two fixed ends */}
          {[0, 1].map((e) => (
            <div key={e} className="absolute" style={{ left: `${e * 100}%`, top: 16, transform: "translateX(-50%)" }}>
              <div style={{ width: 3, height: 28, background: INK, borderRadius: 2 }} />
            </div>
          ))}
          {/* the marker */}
          <div
            className="absolute"
            style={{ left: `${val * 100}%`, top: 8, transform: "translateX(-50%)", transition: placed ? "left .25s" : undefined }}
          >
            <div style={{ width: 26, height: 26, borderRadius: 999, background: placed ? OPEN_GREEN : BLUE, border: "3px solid #fff", boxShadow: "0 3px 8px rgba(15,23,42,.28)" }} />
            <div className="text-center font-extrabold" style={{ fontSize: 11.5, color: placed ? OPEN_GREEN : BLUE, marginTop: 2, fontVariantNumeric: "tabular-nums", minWidth: 34, marginLeft: -4 }}>{pct}</div>
          </div>
        </div>
        <div className="flex justify-between" style={{ marginTop: -2 }}>
          <span className="font-extrabold" style={{ fontSize: 11, color: INK }}>0 · impossible</span>
          <span className="font-extrabold" style={{ fontSize: 11, color: INK }}>certain · 1</span>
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
    setHit((prev) => {
      if (prev.includes(i)) return prev;
      const next = [...prev, i];
      if (next.length === 3) { setCoach("Three blue sectors out of eight. That is 3/8."); onDone(); }
      else setCoach(`${next.length} of the blue sectors found.`);
      return next;
    });
  };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-2.5 px-5" style={{ maxWidth: 520, margin: "0 auto" }}>
      <style>{PI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: INK }}>Your turn: count the winning sectors.</div>
      <div className="flex items-center gap-5 flex-wrap justify-center">
        <svg width={200} height={200} viewBox="0 0 200 200" key={`w${wrong}`} style={{ animation: wrong ? "pi-shake .3s" : undefined }}>
          <circle cx={C} cy={C} r={R + 4} fill={INK} />
          {SECTORS.map((f, i) => {
            const a = i * seg, b = (i + 1) * seg, large = b - a > 180 ? 1 : 0;
            const on = hit.includes(i);
            return (
              <path
                key={i}
                d={`M ${C} ${C} L ${C + R * Math.cos(rad(a))} ${C + R * Math.sin(rad(a))} A ${R} ${R} 0 ${large} 1 ${C + R * Math.cos(rad(b))} ${C + R * Math.sin(rad(b))} Z`}
                fill={f} stroke="#fff" strokeWidth={2.5}
                opacity={on ? 1 : 0.45}
                style={{ cursor: done ? "default" : "pointer", transition: "opacity .18s" }}
                onClick={() => tap(i)}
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

export const PROBABILITY_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "prob-scale-drag": ScaleDragPanel,
  "prob-count-sectors": CountSectorsPanel,
};
