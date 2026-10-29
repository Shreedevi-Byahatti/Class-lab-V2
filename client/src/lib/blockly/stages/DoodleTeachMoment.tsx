/**
 * The Teach moment (redesign Part C item 4). Teaching used to be a button
 * label changing to "Taught". Now the child SEES it: their own teaching cards
 * fly into the AI box, the lamp lights, the screen shows how many drawings it
 * remembers, and Concy cheers.
 *
 *   TeachDesk    the learn board's desk, arranged like the lesson picture
 *                (client/public/tiny/doodle/beats/l2-four-and-four-teach.jpg):
 *                ⭕ tray · the AI box · 🔺 tray, Concy above the box, Teach
 *                under it. On Teach, copies of the tray cards fly from where
 *                they sit into the box's slot.
 *   TeachMoment  the same moment without trays (L5's "Teach again").
 *
 * Nothing here writes data: the bench mints the dataset and model first, then
 * bumps `playKey` to replay. Motion is the lesson here (CLAUDE.md §7: never a
 * blanket reduced-motion reset).
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { DoodleCard } from "@/lib/doodle/types";
import { CARD, ConcySays, PixelThumb, cardPixels } from "./DoodleBenchKit";

const STAGGER = 120;
const FLY = 650;
const flightMs = (n: number) => FLY + n * STAGGER + 150;

export type TeachState = "asleep" | "awake" | "stale";

const KEYFRAMES = `
  @keyframes ttm-fly { 0% { transform: translate(0,0) scale(1); opacity: 1 } 80% { opacity: 1 } 100% { transform: translate(var(--dx), var(--dy)) scale(.15) rotate(-14deg); opacity: 0 } }
  @keyframes ttm-glow { 0%,100% { filter: drop-shadow(0 0 4px #4ade80) } 50% { filter: drop-shadow(0 0 12px #22c55e) } }
  @keyframes ttm-pop { 0% { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.06) } 100% { transform: scale(1); opacity: 1 } }
`;

/** `flying` is derived during render, not set in an effect: an effect left
 *  one painted frame where the box was already lit before a card had moved. */
function useFlight(playKey: number, n: number) {
  const [settledKey, setSettledKey] = useState(playKey);
  const flying = playKey !== settledKey;
  useEffect(() => {
    if (!flying) return;
    const t = window.setTimeout(() => setSettledKey(playKey), flightMs(n));
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey]);
  return flying;
}

/** The wooden box: wood, purple corners, a screen, a lamp, a card slot. */
export function AiBox({ lit, remembered, slotRef, width = 170 }: { lit: boolean; remembered: number; slotRef?: React.Ref<SVGRectElement>; width?: number }) {
  return (
    <svg width={width} height={width * 118 / 150} viewBox="0 0 150 118" aria-label={lit ? `Your AI, awake. It remembers ${remembered} drawings.` : "Your AI, asleep"} role="img">
      <rect x="4" y="6" width="142" height="108" rx="12" fill="#e8cf9f" stroke="#c9a46a" strokeWidth="3" />
      {[[4, 6], [130, 6], [4, 98], [130, 98]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="16" height="16" rx="4" fill="#8b80b4" />)}
      <rect x="20" y="24" width="88" height="70" rx="12" fill={lit ? "#f7f3ff" : "#3b3550"} stroke="#8b80b4" strokeWidth="3" />
      <text x="64" y="68" textAnchor="middle" fontSize={lit ? 28 : 22} fontWeight="900" fill={lit ? "#2e1065" : "#a5a1b8"} fontFamily="inherit">{lit ? remembered : "z z"}</text>
      <circle cx="127" cy="40" r="9" fill={lit ? "#4ade80" : "#9ca3af"} stroke="#6b7280" strokeWidth="2" style={lit ? { animation: "ttm-glow 1.6s ease-in-out infinite" } : undefined} />
      <rect ref={slotRef} x="122" y="62" width="10" height="26" rx="3" fill="#5b4a2e" />
    </svg>
  );
}

/* ── the desk (learn mode) ─────────────────────────────────────────────── */
type Flight = { id: string; card: DoodleCard; x: number; y: number; dx: number; dy: number; i: number };

export function TeachDesk({ cards, state, remembered, playKey, concy, left, right, teachButton, activityLayout }: {
  cards: DoodleCard[];
  state: TeachState;
  remembered: number;
  playKey: number;
  concy: string;
  /** the two trays; each tray thumbnail carries `data-fly-card={card.id}` */
  left: ReactNode;
  right: ReactNode;
  teachButton: ReactNode;
  activityLayout?:boolean;
}) {
  const flying = useFlight(playKey, cards.length);
  const lit = state !== "asleep" && !flying;
  const deskRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<SVGRectElement>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  // measure where each tray card sits and where the slot is, before paint
  useLayoutEffect(() => {
    if (!flying || !deskRef.current || !slotRef.current) { setFlights([]); return; }
    const desk = deskRef.current.getBoundingClientRect();
    const slot = slotRef.current.getBoundingClientRect();
    const byId = new Map(cards.map((c) => [c.id, c]));
    const out: Flight[] = [];
    deskRef.current.querySelectorAll<HTMLElement>("[data-fly-card]").forEach((el, i) => {
      const card = byId.get(el.dataset.flyCard ?? "");
      if (!card) return;
      const r = el.getBoundingClientRect();
      const x = r.left - desk.left, y = r.top - desk.top;
      out.push({ id: card.id, card, x, y, dx: slot.left - desk.left - x, dy: slot.top - desk.top - y, i });
    });
    setFlights(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flying, playKey]);

  return (
    <div ref={deskRef} data-testid="doodle-teach-moment" data-lit={lit ? "1" : "0"}
      style={{ ...(activityLayout ? {width:"100%",padding:0,border:0,background:"transparent"} : CARD), position: "relative", flex: 1, minWidth: activityLayout ? 0 : 470, display: "flex", flexDirection: "column", gap: 12, background: activityLayout ? "transparent" : "#fffaf0", borderColor: "#f1e3c6" }}>
      <style>{KEYFRAMES}</style>
      <div key={lit ? `lit-${playKey}` : flying ? "fly" : "dim"} className="flex justify-center" style={lit && playKey ? { animation: "ttm-pop 420ms ease-out both" } : undefined}>
        {concy && <ConcySays text={flying ? "Watch! Your cards are going in." : concy} pose={lit ? "wave" : "neutral"} testId="doodle-teach-concy" />}
      </div>
      <div className="flex justify-center items-stretch flex-wrap" style={{ gap: 12 }}>
        {left}
        <div className="flex flex-col items-center justify-center gap-2" style={{ flex: "none" }}>
          <AiBox lit={lit} remembered={remembered} slotRef={slotRef} width={150} />
          {teachButton}
        </div>
        {right}
      </div>
      {flying && flights.map((f) => (
        <div key={f.id} aria-hidden data-testid="doodle-flying-card" style={{
          position: "absolute", left: f.x, top: f.y, pointerEvents: "none", zIndex: 2,
          ["--dx" as string]: `${f.dx}px`, ["--dy" as string]: `${f.dy}px`,
          animation: `ttm-fly ${FLY}ms ease-in ${f.i * STAGGER}ms both`,
        }}>
          <PixelThumb pixels={cardPixels(f.card)} size={48} />
        </div>
      ))}
    </div>
  );
}

/* ── the moment without trays (L5 audit: "Teach again") ────────────────── */
export function TeachMoment({ cards, state, remembered, playKey, concy }: { cards: DoodleCard[]; state: TeachState; remembered: number; playKey: number; concy: string }) {
  const shown = cards.slice(0, 12);
  const flying = useFlight(playKey, shown.length);
  const lit = state !== "asleep" && !flying;
  const pos = (i: number) => ({ x: 196 + (i % 4) * 46, y: 10 + Math.floor(i / 4) * 48 });
  const slot = { x: 140, y: 82 };
  const rows = Math.max(1, Math.ceil(shown.length / 4));
  return (
    <div style={{ ...CARD, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", background: "#fffaf0", borderColor: "#f1e3c6" }} data-testid="doodle-teach-moment" data-lit={lit ? "1" : "0"}>
      <style>{KEYFRAMES}</style>
      <div style={{ position: "relative", width: flying ? 196 + 4 * 46 : 176, maxWidth: "100%", height: flying ? Math.max(146, 10 + rows * 48) : 146, flex: "none" }}>
        <div style={{ position: "absolute", left: 4, top: 10 }}><AiBox lit={lit} remembered={remembered} /></div>
        {flying && shown.map((c, i) => {
          const p = pos(i);
          return (
            <div key={c.id} aria-hidden style={{ position: "absolute", left: p.x, top: p.y, ["--dx" as string]: `${slot.x - p.x}px`, ["--dy" as string]: `${slot.y - p.y}px`, animation: `ttm-fly ${FLY}ms ease-in ${i * STAGGER}ms both` }}>
              <PixelThumb pixels={cardPixels(c)} size={40} />
            </div>
          );
        })}
      </div>
      <div key={lit ? `lit-${playKey}` : "dim"} style={{ flex: 1, minWidth: 220, ...(lit && playKey ? { animation: "ttm-pop 420ms ease-out both" } : {}) }}>
        <ConcySays text={flying ? "Watch! Your cards are going in." : concy} pose={lit ? "wave" : "neutral"} testId="doodle-teach-concy" />
      </div>
    </div>
  );
}
