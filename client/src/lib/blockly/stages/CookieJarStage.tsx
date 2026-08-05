/**
 * CookieJarStage — THE COOKIE JAR (Kindergarten / Grade 1).
 *
 * DESIGN RULE #1: THE CHILD CANNOT READ. Five and six year olds are pre-readers,
 * so nothing on this board may require reading a sentence. Every instruction is
 * carried by a picture, a number, or an arrow. The only words that appear are
 * ones a five-year-old can say and recognise: "cookie", "jar", "full", "ten".
 * (Compare the pizza board, which is Grade 3 and can safely use sentences.)
 *
 * DESIGN RULE #2: QUANTITY BEFORE NUMERAL. A plate shows its cookies as
 * COUNTABLE DOTS in a ten-frame arrangement, with the numeral small beside it.
 * A child who cannot yet read "7" can still count seven cookies and act.
 *
 * The game (from Suika, the merge game every child knows) with one rule changed:
 * two plates slide together ONLY IF THEY MAKE TEN. All logic lives in
 * `cookieSim.ts`, proven headless by `scripts/cookie-playtest.mjs`.
 */
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { createCookieSim, type CookieConfig as CookieSimConfig } from "./cookieSim";

export type CookieConfig = CookieSimConfig & {
  /** Optional one-line prompt for the TEACHER to read aloud. Never required
   *  for the child to understand what to do. */
  orderText?: string;
};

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

const REDUCED_MOTION =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const COOKIE = "#b5793f";
const COOKIE_DARK = "#7d5124";

/** One cookie. Round, chunky, with chips — recognisable at a glance and at
 *  small sizes, which matters when a child is counting seven of them. */
function Cookie({ size = 26 }: { size?: number }) {
  const chip = size * 0.13;
  return (
    <span style={{ width: size, height: size, borderRadius: "50%", background: COOKIE,
      border: `${Math.max(2, size * 0.08)}px solid ${COOKIE_DARK}`, display: "inline-block",
      position: "relative", flex: "none" }}>
      <i style={{ position: "absolute", left: "22%", top: "26%", width: chip, height: chip, borderRadius: "50%", background: COOKIE_DARK }} />
      <i style={{ position: "absolute", left: "58%", top: "20%", width: chip, height: chip, borderRadius: "50%", background: COOKIE_DARK }} />
      <i style={{ position: "absolute", left: "38%", top: "58%", width: chip, height: chip, borderRadius: "50%", background: COOKIE_DARK }} />
    </span>
  );
}

/** A plate of cookies, laid out in TWO ROWS OF FIVE — the ten-frame shape — so
 *  a child can SEE that 7 is "five and two more" without counting one by one.
 *  That five-structure is the whole point of the manipulative. */
function Plate({ n, selected, wrong, onClick, disabled }: {
  n: number; selected?: boolean; wrong?: boolean; onClick?: () => void; disabled?: boolean;
}) {
  const top = Math.min(5, n);
  const bottom = Math.max(0, n - 5);
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      aria-label={`Plate of ${n} cookies`} aria-pressed={selected}
      className={wrong ? "cj-shake" : ""}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        padding: "12px 14px 8px", borderRadius: 18, cursor: disabled ? "default" : "pointer",
        background: "#fff8ec",
        border: selected ? "5px solid #2f8f4e" : wrong ? "5px solid #c8492f" : "5px solid #e8d5b5",
        boxShadow: selected ? "0 0 0 6px rgba(47,143,78,.22)" : "0 3px 10px rgba(0,0,0,.10)",
        transition: REDUCED_MOTION ? "none" : "transform .12s ease",
        transform: selected ? "translateY(-4px)" : "none",
      }}>
      <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ display: "flex", gap: 4 }}>
          {Array.from({ length: top }).map((_, i) => <Cookie key={i} size={22} />)}
        </span>
        {bottom > 0 && (
          <span style={{ display: "flex", gap: 4 }}>
            {Array.from({ length: bottom }).map((_, i) => <Cookie key={i} size={22} />)}
          </span>
        )}
      </span>
      <span style={{ fontSize: 26, fontWeight: 900, color: "#6b4a12", lineHeight: 1 }}>{n}</span>
    </button>
  );
}

/** The jar as a TEN FRAME: ten slots in two rows of five. The empty slots are
 *  the question — a child can literally see the gap they need to fill. */
function Jar({ held, size, highlight, onClick }: {
  held: number; size: number; highlight?: boolean; onClick?: () => void;
}) {
  const cols = size >= 10 ? 5 : size;
  const full = held >= size;
  return (
    <button type="button" onClick={onClick} disabled={!onClick || full}
      aria-label={full ? "Full jar" : `Jar with ${held} cookies, needs ${size - held} more`}
      style={{ background: "transparent", border: "none", padding: 0, cursor: onClick && !full ? "pointer" : "default" }}>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <span style={{
          display: "grid", gridTemplateColumns: `repeat(${cols}, 30px)`, gap: 5, padding: 10,
          borderRadius: 14, background: full ? "#d9f0dd" : "#eef4fb",
          border: highlight ? "5px solid #2f8f4e" : full ? "5px solid #2f8f4e" : "5px solid #b9c9dc",
          boxShadow: highlight ? "0 0 0 6px rgba(47,143,78,.2)" : "none",
        }}>
          {Array.from({ length: size }).map((_, i) => (
            <span key={i} style={{ width: 30, height: 30, borderRadius: "50%",
              background: i < held ? "transparent" : "rgba(0,0,0,.06)",
              border: i < held ? "none" : "2px dashed rgba(0,0,0,.18)",
              display: "flex", alignItems: "center", justifyContent: "center" }}>
              {i < held && <Cookie size={28} />}
            </span>
          ))}
        </span>
        {full
          ? <span style={{ fontSize: 22 }}>😋</span>
          : <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 24, fontWeight: 900, color: "#5b6b7f" }}>
              {held}<span style={{ fontSize: 18, opacity: .55 }}>/{size}</span>
            </span>}
      </span>
    </button>
  );
}

export const CookieJarStage = forwardRef<MazeStageRef, { config: CookieConfig; onWin?: () => void }>(
  function CookieJarStage({ config, onWin }, ref) {
    const [resetKey, setResetKey] = useState(0);
    const [won, setWon] = useState(false);
    const wonRef = useRef(false);

    const simRef = useRef<ReturnType<typeof createCookieSim> | null>(null);
    if (!simRef.current) simRef.current = createCookieSim(config);
    const sim = simRef.current;

    const [, setTick] = useState(0);
    const bump = () => setTick((t) => t + 1);
    const [picked, setPicked] = useState<number | null>(null);
    const [pickedJar, setPickedJar] = useState<number | null>(null);
    const [wrong, setWrong] = useState<number[]>([]);

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      onWin?.();
    }, [onWin]);

    const reset = useCallback(() => {
      wonRef.current = false;
      setWon(false);
      simRef.current = createCookieSim(config);
      setPicked(null);
      setPickedJar(null);
      setResetKey((k) => k + 1);
    }, [config]);

    useImperativeHandle(ref, () => ({
      handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    const done = sim.orderSatisfied();

    /** Failure must be VISIBLE — a pre-reader will not read an error message,
     *  so the plates shake and the jar stays stubbornly unfilled. */
    const flashWrong = (ids: number[]) => {
      setWrong(ids);
      window.setTimeout(() => setWrong([]), REDUCED_MOTION ? 0 : 500);
    };

    const tapPlate = (i: number) => {
      if (won || sim.mode !== "fill") return;
      if (picked === null) { setPicked(i); return; }
      if (picked === i) { setPicked(null); return; }
      if (sim.slide(picked, i)) { setPicked(null); bump(); }
      else { flashWrong([picked, i]); setPicked(null); }
    };

    const tapSpare = (p: number) => {
      if (won || sim.mode !== "finish") return;
      if (pickedJar === null) { flashWrong([1000 + p]); return; }
      if (sim.drop(pickedJar, p)) { setPickedJar(null); bump(); }
      else { flashWrong([1000 + p]); }
    };

    return (
      <div key={resetKey}
        className="relative w-full h-full flex flex-col items-center justify-center gap-6 p-5 select-none"
        style={{ background: "linear-gradient(180deg,#fff6e6 0%,#ffeccd 100%)" }}>

        {/* The kitchen, softened right back so it sets the scene without ever
            competing with the cookies the child has to count. */}
        <img src="/cookie/kitchen.webp" alt="" aria-hidden draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%",
            objectFit: "cover", opacity: 0.16, pointerEvents: "none" }} />
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none",
          background: "linear-gradient(180deg,rgba(255,246,230,.82) 0%,rgba(255,236,205,.9) 100%)" }} />

        {/* Munch waits in the corner and reacts when the order is done —
            the reason the child is doing any of this. */}
        <img src="/cookie/munch.png" alt="" aria-hidden draggable={false}
          className={done && !won ? "cj-wiggle" : ""}
          style={{ position: "absolute", right: 14, bottom: 10, width: 128, height: 128,
            objectFit: "contain", pointerEvents: "none", zIndex: 1,
            filter: won ? "none" : "saturate(.92)",
            transform: won ? "scale(1.12)" : "none",
            transition: REDUCED_MOTION ? "none" : "transform .35s cubic-bezier(.34,1.56,.64,1)" }} />

        <style>{`
          @keyframes cj-shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-9px)} 60%{transform:translateX(9px)} }
          @keyframes cj-pop { 0%{transform:scale(.4);opacity:0} 65%{transform:scale(1.15)} 100%{transform:scale(1);opacity:1} }
          .cj-shake { animation: cj-shake .5s ease-in-out; }
          .cj-pop { animation: cj-pop .36s cubic-bezier(.34,1.56,.64,1) both; }
          @keyframes cj-wiggle { 0%,100%{transform:rotate(0) translateY(0)} 30%{transform:rotate(-5deg) translateY(-6px)} 70%{transform:rotate(5deg) translateY(-6px)} }
          .cj-wiggle { animation: cj-wiggle 1.1s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce){ .cj-shake,.cj-pop,.cj-wiggle{ animation:none !important } }
        `}</style>

        {/* THE GOAL, as a picture: one full jar. No sentence to read. */}
        <div className="flex items-center gap-3" style={{ position: "relative", zIndex: 2 }}>
          <span style={{ fontSize: 34 }}>🍪</span>
          <span style={{ fontSize: 30, fontWeight: 900, color: "#6b4a12" }}>= {sim.jar}</span>
          <Jar held={sim.jar} size={sim.jar} />
        </div>

        {/* ── TAKE: count cookies onto the plate ── */}
        {sim.mode === "take" && (
          <div className="flex flex-col items-center gap-6" style={{ position: "relative", zIndex: 2 }}>
            <Jar held={sim.plate} size={sim.target} />
            <div className="flex flex-wrap gap-3 justify-center max-w-[460px]">
              {Array.from({ length: sim.tray }).map((_, i) => (
                <button key={i} type="button" aria-label="Take one cookie"
                  className="cj-pop" onClick={() => { if (!won) { sim.take(); bump(); } }}
                  style={{ background: "transparent", border: "none", cursor: won ? "default" : "pointer", padding: 4 }}>
                  <Cookie size={44} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── FILL: slide two plates that make ten ── */}
        {sim.mode === "fill" && (
          <div className="flex flex-col items-center gap-7" style={{ position: "relative", zIndex: 2 }}>
            <div className="flex gap-3 items-center min-h-[92px]">
              {Array.from({ length: sim.jarsFull }).map((_, i) => (
                <span key={i} className="cj-pop"><Jar held={sim.jar} size={sim.jar} /></span>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 justify-center max-w-[620px]">
              {sim.plates.map((n, i) => (
                <Plate key={`${i}-${n}`} n={n} selected={picked === i}
                  wrong={wrong.includes(i)} disabled={won} onClick={() => tapPlate(i)} />
              ))}
            </div>
          </div>
        )}

        {/* ── FINISH: fill the gap in a jar ── */}
        {sim.mode === "finish" && (
          <div className="flex flex-col items-center gap-7" style={{ position: "relative", zIndex: 2 }}>
            <div className="flex gap-5 flex-wrap justify-center">
              {sim.started.map((held, j) => (
                <Jar key={j} held={held} size={sim.jar} highlight={pickedJar === j}
                  onClick={() => !won && held < sim.jar && setPickedJar(j)} />
              ))}
            </div>
            <div className="flex flex-wrap gap-4 justify-center max-w-[620px]">
              {sim.spare.map((n, p) => (
                <Plate key={`${p}-${n}`} n={n} wrong={wrong.includes(1000 + p)}
                  disabled={won} onClick={() => tapSpare(p)} />
              ))}
            </div>
          </div>
        )}

        {/* Confirm — a picture button, not a sentence */}
        <button type="button" disabled={!done || won} onClick={() => done && solve()}
          aria-label={won ? "Munch is happy" : "Give the cookies to Munch"}
          style={{ position: "relative", zIndex: 2,
            fontSize: 22, fontWeight: 900, padding: "14px 34px", borderRadius: 999, border: "none",
            display: "flex", alignItems: "center", gap: 10,
            background: done && !won ? "linear-gradient(135deg,#6cc46f,#2f8f4e)" : "#e6dcc8",
            color: done && !won ? "#fff" : "#a89a80",
            cursor: done && !won ? "pointer" : "default",
            boxShadow: done && !won ? "0 5px 16px rgba(47,143,78,.35)" : "none",
          }}>
          <span style={{ fontSize: 26 }}>{won ? "😋" : "🙂"}</span>
          <span>{won ? "Yum!" : "Feed Munch"}</span>
        </button>
      </div>
    );
  },
);
