/**
 * ProbabilityStage — the G7 "Is This Coin Lying to You?" board.
 *
 * One scene router, five direct-manipulation scenes, no Blockly. Modelled on
 * PizzaStage: the maths lessons in this repo carry no toolbox and no blocks, so
 * the StageHandlers are no-ops and nothing here is ever driven by the worker.
 *
 * Everything is drawn, never illustrated. The whole lesson is about counting
 * things exactly — sectors, drops, wins — and a generated image cannot count.
 * (The tower shipped a 12-floor tower under "ten floors make a hundred"; pizza
 * shipped a 6-slice pizza under "4 kids share 1 pizza". A miscounted spinner
 * here would teach the reverse of the lesson.)
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playDing, playOrderComplete, preloadPuzzleSfx } from "@/lib/sfx";
import { CAP_DROPS, PB, pct } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "capDrop" | "lab" | "designer" | "sealedBox" | "twoCompanies";
  orderText?: string;
  drops?: number;
  revealSet?: { trials: number; up: number };
  pBlue?: number;
  rounds?: { n: number; blue: number }[];
  carryRounds?: boolean;
  freeRun?: boolean;
  price?: number;
  prize?: number;
  plays?: number;
  sliderMax?: number;
  hidden?: number;
  trials?: number;
  blue?: number;
  claim?: number;
  companies?: { name: string; rows: { plays: number; wins: number }[] }[];
  calibration?: number[];
};

/** All no-ops: this is a direct-manipulation board, never a worker-driven one. */
const NOOP: StageHandlers = {
  say: async () => {},
  showCharacter: async () => {},
  hideCharacter: async () => {},
  setBackground: async () => {},
  showAnswerButtons: async () => false,
  bumpScore: () => {},
  resetScore: () => {},
  celebrate: async () => {},
};

/* ── shared chrome ─────────────────────────────────────────────────────────── */

/** The board's instruction line. The source docs asked for no text inside the
 *  interactives, on the assumption that a tutor would be narrating; in a lesson
 *  the child drives alone, so the instruction has to be where the hands are. */
function OrderStrip({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div
      className="w-full text-center font-extrabold shrink-0"
      style={{ background: PB.ink, color: "#f8fafc", fontSize: 14, padding: "8px 16px", lineHeight: 1.35 }}
    >
      {text}
    </div>
  );
}

/* ── scene: capDrop ────────────────────────────────────────────────────────── */

/** A bottle cap in profile. Asymmetric ON PURPOSE and visibly so: the child is
 *  about to be asked why it isn't 50-50, and "look at the shape" is the answer.
 *  A cap drawn as a tidy symmetrical disc would make the question unanswerable. */
function Cap({ up, size = 96 }: { up: boolean; size?: number }) {
  // Open side = the hollow underside. Up → we see into the cup; down → we see
  // the domed top. The silhouette differs, so a glance is enough to score it.
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={up ? "open side up" : "open side down"}>
      {up ? (
        <g>
          <ellipse cx={50} cy={62} rx={34} ry={12} fill="#9a3412" />
          <path d="M16 62 L16 48 Q50 34 84 48 L84 62 Z" fill="#c2410c" />
          <ellipse cx={50} cy={48} rx={34} ry={12} fill="#7c2d12" />
          <ellipse cx={50} cy={49} rx={27} ry={8.5} fill="#431407" />
        </g>
      ) : (
        <g>
          <ellipse cx={50} cy={64} rx={34} ry={11} fill="#7c2d12" />
          <path d="M16 64 L16 54 Q50 30 84 54 L84 64 Z" fill="#ea580c" />
          <path d="M22 56 Q50 36 78 56" stroke="#fb923c" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function TallyCard({ label, n, tone }: { label: string; n: number; tone: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl px-5 py-3" style={{ background: PB.card, border: `3px solid ${tone}`, minWidth: 128 }}>
      <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>{label}</span>
      <span style={{ fontSize: 34, fontWeight: 900, color: tone, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{n}</span>
    </div>
  );
}

function CapDropScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const total = Math.min(config.drops ?? 10, CAP_DROPS.length);
  const [done, setDone] = useState(0);
  const [falling, setFalling] = useState(false);
  const [showBig, setShowBig] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const results = CAP_DROPS.slice(0, done);
  const up = results.filter(Boolean).length;
  const finished = done >= total;
  const current = done > 0 ? CAP_DROPS[done - 1] : false;

  const drop = () => {
    if (falling || finished) return;
    setFalling(true);
    playDing();
    timer.current = window.setTimeout(() => {
      setFalling(false);
      setDone((d) => {
        const next = d + 1;
        if (next >= total) {
          // The 40-drop set lands a beat after the child's own ten, so their
          // small sample is corroborated rather than overruled.
          timer.current = window.setTimeout(() => { setShowBig(true); onSolved(); }, 700);
        }
        return next;
      });
    }, 420);
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ background: PB.board }}>
      <OrderStrip text={config.orderText} />
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-6 py-4 overflow-y-auto thin-scroll" style={{ gap: showBig ? 10 : 16 }}>
        <style>{`@keyframes cap-fall { 0% { transform: translateY(-60px) rotate(0deg); opacity:.35 } 70% { transform: translateY(6px) rotate(190deg) } 100% { transform: none } }`}</style>
        <div style={{ animation: falling ? "cap-fall .42s cubic-bezier(.34,1.4,.64,1) both" : undefined }}>
          <Cap up={done > 0 && !falling ? current : false} size={showBig ? 62 : 110} />
        </div>
        <div className="flex items-center gap-3">
          <TallyCard label="Open side UP" n={up} tone={PB.blue} />
          <TallyCard label="Open side DOWN" n={done - up} tone={PB.sub} />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap justify-center" style={{ maxWidth: 340, display: showBig ? "none" : undefined }}>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              aria-hidden
              style={{
                width: 15, height: 15, borderRadius: 999,
                background: i < done ? (CAP_DROPS[i] ? PB.blue : PB.line) : "transparent",
                border: i < done ? "none" : `2px dashed ${PB.line}`,
                display: "inline-block",
              }}
            />
          ))}
        </div>
        {!finished ? (
          <button
            type="button"
            onClick={drop}
            disabled={falling}
            className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
            style={{ background: PB.blue, color: "#ffffff", padding: "12px 30px", fontSize: 16, border: "none" }}
          >
            Drop it {done > 0 ? `(${done}/${total})` : ""}
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="font-extrabold" style={{ fontSize: 15, color: PB.ink }}>
              {up} up out of {total} — that is {pct(up, total)}.
            </div>
            {showBig && config.revealSet ? (
              <div className="rounded-2xl px-6 py-4 flex flex-col items-center gap-1" style={{ background: PB.card, border: `3px solid ${PB.warn}` }}>
                <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.warn }}>
                  And here are {config.revealSet.trials} drops
                </span>
                <span style={{ fontSize: 26, fontWeight: 900, color: PB.ink, fontVariantNumeric: "tabular-nums" }}>
                  {config.revealSet.up} up · {config.revealSet.trials - config.revealSet.up} down
                </span>
                <span style={{ fontSize: 15, fontWeight: 800, color: PB.warn }}>
                  {pct(config.revealSet.up, config.revealSet.trials)}
                </span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── placeholder scenes (built in order; see the plan's build order) ────────── */

function ComingSoon({ scene }: { scene: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center px-8" style={{ background: PB.board }}>
      <div style={{ fontSize: 44 }}>🎲</div>
      <div className="font-extrabold" style={{ color: PB.ink, fontSize: 16 }}>The “{scene}” board is not built yet</div>
      <div style={{ color: PB.sub, fontSize: 13, maxWidth: 320, lineHeight: 1.5 }}>
        Visible on purpose. A silent empty board would look like a rendering bug in a live classroom.
      </div>
    </div>
  );
}

export const ProbabilityStage = forwardRef<MazeStageRef, { config: ProbabilityConfig; onWin?: () => void }>(
  function ProbabilityStage({ config, onWin }, ref) {
    const [won, setWon] = useState(false);
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      playOrderComplete();
      onWin?.();
    }, [onWin]);

    useEffect(() => { preloadPuzzleSfx(); }, []);

    const reset = useCallback(() => {
      wonRef.current = false;
      setWon(false);
      setResetKey((k) => k + 1);
    }, []);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);
    void won;

    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: PB.board }}>
        {config.scene === "capDrop" ? (
          <CapDropScene key={resetKey} config={config} onSolved={solve} />
        ) : (
          <ComingSoon scene={config.scene} />
        )}
      </div>
    );
  },
);
