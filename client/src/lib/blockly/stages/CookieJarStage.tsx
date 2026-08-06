/**
 * CookieJarStage — THE COOKIE JAR (Kindergarten / Grade 1).
 *
 * DESIGN RULE #1: THE CHILD CANNOT READ. Five and six year olds are pre-readers,
 * so nothing on this board may require reading a sentence. Every instruction is
 * carried by a picture. The only words allowed are ones a five-year-old can say:
 * "cookie", "jar", "full", "ten". (Pizza is Grade 3 and can use sentences.)
 *
 * DESIGN RULE #2: QUANTITY BEFORE NUMERAL. A plate shows COUNTABLE cookies laid
 * out in the ten-frame shape (a row of five, then the rest), so a child who
 * cannot yet read "7" still sees "five and two more".
 *
 * DESIGN RULE #3: IT MUST BE A PLACE, NOT A DIAGRAM. The first build floated
 * objects on a flat cream field and felt dead beside the pizzeria. Everything
 * now sits IN a kitchen: filled jars land on a real wooden shelf, plates rest on
 * a counter, and Munch waits at the counter's edge and reacts. Ambient motion
 * (Munch breathing and blinking, cookies settling, jars flying to the shelf) is
 * what makes it feel alive rather than printed.
 *
 * The game (Suika's merge, one rule changed): two plates combine ONLY IF THEY
 * MAKE TEN. All logic lives in `cookieSim.ts`, proven headless by
 * `scripts/cookie-playtest.mjs`; this file is presentation only.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { createCookieSim, type CookieConfig as CookieSimConfig } from "./cookieSim";
import { playPlaceTopping, playDing, playSlice, playOrderComplete, preloadPuzzleSfx, isMuted, toggleMuted } from "@/lib/sfx";

export type CookieConfig = CookieSimConfig & {
  /** A line for the TEACHER to read aloud. Never needed by the child. */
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

const DOUGH = "#c98a4b";
const DOUGH_DARK = "#8a5a28";
const CHIP = "#5a3312";

/** One cookie. Chunky and high-contrast so it stays countable at small sizes. */
function Cookie({ size = 26, idle = false, delay = 0 }: { size?: number; idle?: boolean; delay?: number }) {
  const c = size * 0.15;
  return (
    <span className={idle ? "cj-float" : ""} style={{
      width: size, height: size, borderRadius: "50%", flex: "none", display: "inline-block",
      background: `radial-gradient(circle at 34% 30%, #e0a869 0%, ${DOUGH} 55%, ${DOUGH_DARK} 100%)`,
      border: `${Math.max(2, size * 0.075)}px solid ${DOUGH_DARK}`, position: "relative",
      boxShadow: "0 2px 4px rgba(90,51,18,.28)", animationDelay: `${delay}ms`,
    }}>
      <i style={{ position: "absolute", left: "20%", top: "24%", width: c, height: c, borderRadius: "50%", background: CHIP }} />
      <i style={{ position: "absolute", left: "56%", top: "18%", width: c, height: c, borderRadius: "50%", background: CHIP }} />
      <i style={{ position: "absolute", left: "36%", top: "56%", width: c, height: c, borderRadius: "50%", background: CHIP }} />
      <i style={{ position: "absolute", left: "66%", top: "58%", width: c * .8, height: c * .8, borderRadius: "50%", background: CHIP }} />
    </span>
  );
}

/** A plate: the thing the child TOUCHES, so it is the biggest element on the
 *  board. Cookies sit in the ten-frame shape (five on top, the rest below). */
function Plate({ n, selected, wrong, onClick, disabled, big = true, innerRef }: {
  n: number; selected?: boolean; wrong?: boolean; onClick?: () => void; disabled?: boolean; big?: boolean;
  innerRef?: (el: HTMLButtonElement | null) => void;
}) {
  const s = big ? 30 : 24;
  const top = Math.min(5, n);
  const bottom = Math.max(0, n - 5);
  return (
    <button type="button" onClick={onClick} disabled={disabled} ref={innerRef}
      aria-label={`Plate of ${n} cookies`} aria-pressed={selected}
      className={`cj-plate ${wrong ? "cj-shake" : ""} ${selected ? "cj-lift" : ""}`}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
        padding: big ? "16px 18px 10px" : "12px 14px 8px", borderRadius: 22,
        cursor: disabled ? "default" : "pointer",
        background: "linear-gradient(180deg,#ffffff 0%,#fdf3e2 100%)",
        border: selected ? "6px solid #2f8f4e" : wrong ? "6px solid #cf4a2c" : "6px solid #efdcc0",
        boxShadow: selected ? "0 0 0 7px rgba(47,143,78,.25), 0 14px 26px rgba(90,51,18,.28)"
                            : "0 8px 18px rgba(90,51,18,.22)",
      }}>
      <span style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        <span style={{ display: "flex", gap: 5 }}>
          {Array.from({ length: top }).map((_, i) => <Cookie key={i} size={s} />)}
        </span>
        {bottom > 0 && (
          <span style={{ display: "flex", gap: 5 }}>
            {Array.from({ length: bottom }).map((_, i) => <Cookie key={i} size={s} />)}
          </span>
        )}
      </span>
      <span style={{ fontSize: big ? 34 : 26, fontWeight: 900, color: "#6b4212", lineHeight: 1 }}>{n}</span>
    </button>
  );
}

/** A jar drawn as a TEN FRAME so the gaps are countable. */
function Jar({ held, size, highlight, onClick, scale = 1, goal }: {
  held: number; size: number; highlight?: boolean; onClick?: () => void; scale?: number;
  /** `take` mode counts to a goal SHORT of a full jar (five of ten). The jar
   *  must still be drawn at its real size — the first build passed the goal as
   *  the size, so a jar of five went green and lidded ninety seconds after the
   *  story said a full jar is ten and only ten. */
  goal?: number;
}) {
  const cols = size >= 10 ? 5 : size;
  const target = goal ?? size;
  const full = held >= target;
  const slot = 32 * scale;
  return (
    <button type="button" onClick={onClick} disabled={!onClick || full}
      aria-label={full ? (goal && goal < size ? `${held} cookies on the plate` : "Full jar") : `Jar with ${held} cookies, needs ${target - held} more`}
      className={highlight ? "cj-lift" : ""}
      style={{ background: "transparent", border: "none", padding: 0, cursor: onClick && !full ? "pointer" : "default" }}>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        {/* jar lid */}
        <span style={{ width: slot * cols * .62, height: 9 * scale, borderRadius: 5,
          background: "linear-gradient(180deg,#c08a52,#966534)", boxShadow: "0 2px 3px rgba(0,0,0,.2)" }} />
        <span style={{
          display: "grid", gridTemplateColumns: `repeat(${cols}, ${slot}px)`, gap: 5 * scale,
          padding: 11 * scale, borderRadius: 14,
          background: full ? "linear-gradient(180deg,#dff3e2,#c7ead0)" : "linear-gradient(180deg,rgba(226,240,252,.95),rgba(206,226,245,.95))",
          border: `${5 * scale}px solid ${highlight || full ? "#2f8f4e" : "#9fb8d2"}`,
          boxShadow: highlight ? "0 0 0 7px rgba(47,143,78,.22), 0 10px 20px rgba(0,0,0,.18)" : "0 8px 18px rgba(0,0,0,.18)",
        }}>
          {Array.from({ length: size }).map((_, i) => (
            <span key={i} style={{ width: slot, height: slot, borderRadius: "50%",
              background: i < held ? "transparent" : "rgba(70,90,110,.10)",
              border: i < held ? "none" : "2px dashed rgba(70,90,110,.32)",
              display: "flex", alignItems: "center", justifyContent: "center" }}>
              {i < held && <Cookie size={slot * .92} />}
            </span>
          ))}
        </span>
        {!full && (
          <span style={{ fontSize: 22 * scale, fontWeight: 900, color: "#4b6076" }}>
            {held}<span style={{ opacity: .5 }}>/{target}</span>
          </span>
        )}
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
    const [cheer, setCheer] = useState(false);
    const [nudgeJars, setNudgeJars] = useState(false);
    // Pizza has a mute control; this board had none. A live 1:1 class often runs
    // with the teacher already talking, so the sound must be switchable.
    const [muted, setMuted] = useState(() => isMuted());
    const [blink, setBlink] = useState(false);
    /** The signature moment: the two plates that just made ten fly to the middle,
     *  become a jar, and the jar sails up to the shelf. Pizza has no equivalent —
     *  this is the beat the whole lesson is built around, so it gets real time. */
    /** The flight is MEASURED, never guessed. The first build derived direction
     *  from which plate was tapped FIRST and applied a constant ±120px, so
     *  tapping right-then-left flew the pair APART, and a wrapped row flew them
     *  165px past each other. Now we read both plates' real rects and move each
     *  to their true midpoint. */
    const [merging, setMerging] = useState<
      { a: number; b: number; ax: number; ay: number; bx: number; by: number; mx: number; my: number } | null
    >(null);
    const rowRef = useRef<HTMLDivElement | null>(null);
    const plateRefs = useRef<Record<number, HTMLButtonElement | null>>({});
    const flightTimer = useRef<number | null>(null);
    const [munching, setMunching] = useState(false);

    // Munch blinks now and then — the cheapest possible signal that the world
    // is alive rather than a printed picture.
    useEffect(() => { preloadPuzzleSfx(); }, []);

    useEffect(() => {
      if (REDUCED_MOTION) return;
      const t = window.setInterval(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 160);
      }, 4200 + Math.floor(Math.random() * 2600));
      return () => window.clearInterval(t);
    }, []);

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      onWin?.();
    }, [onWin]);

    useEffect(() => () => { if (flightTimer.current) window.clearTimeout(flightTimer.current); }, []);

    const reset = useCallback(() => {
      if (flightTimer.current) { window.clearTimeout(flightTimer.current); flightTimer.current = null; }
      setMerging(null);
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

    const flashWrong = (ids: number[]) => {
      setWrong(ids);
      // Reduced motion disables the shake, so the red border is the ONLY signal
      // left — it must last LONGER, not zero. The first build cleared it on a
      // 0ms timer, so a wrong pair was visually identical to a deselect.
      window.setTimeout(() => setWrong([]), REDUCED_MOTION ? 1100 : 520);
    };
    const flashCheer = () => {
      setCheer(true);
      window.setTimeout(() => setCheer(false), REDUCED_MOTION ? 0 : 900);
    };

    const tapPlate = (i: number) => {
      if (won || sim.mode !== "fill" || merging) return;
      if (picked === null) { setPicked(i); playPlaceTopping(); return; }
      if (picked === i) { setPicked(null); return; }
      const a = picked;
      const makesTen = sim.plates[a] + sim.plates[i] === sim.jar;
      if (!makesTen) { flashWrong([a, i]); setPicked(null); playSlice(); return; }
      // Play the flight FIRST, commit to the sim when it lands.
      setPicked(null);
      if (REDUCED_MOTION) { sim.slide(a, i); bump(); flashCheer(); playOrderComplete(); return; }
      const row = rowRef.current;
      const ea = plateRefs.current[a];
      const eb = plateRefs.current[i];
      if (!row || !ea || !eb) { sim.slide(a, i); bump(); flashCheer(); playOrderComplete(); return; }
      const R = row.getBoundingClientRect();
      const A = ea.getBoundingClientRect();
      const B = eb.getBoundingClientRect();
      const ax = A.left + A.width / 2 - R.left, ay = A.top + A.height / 2 - R.top;
      const bx = B.left + B.width / 2 - R.left, by = B.top + B.height / 2 - R.top;
      setMerging({ a, b: i, ax, ay, bx, by, mx: (ax + bx) / 2, my: (ay + by) / 2 });
      playDing();
      flightTimer.current = window.setTimeout(() => {
        flightTimer.current = null;
        sim.slide(a, i);
        setMerging(null);
        bump();
        flashCheer();
        playOrderComplete();
      }, 620);
    };

    const tapSpare = (p: number) => {
      if (won || sim.mode !== "finish") return;
      if (pickedJar === null) {
        // NOT a wrong answer — the child just tapped in the other order, which
        // the two previous steps trained them to do. Nudge the jars instead of
        // punishing a plate that may well be correct.
        setNudgeJars(true);
        window.setTimeout(() => setNudgeJars(false), REDUCED_MOTION ? 900 : 700);
        playPlaceTopping();
        return;
      }
      if (sim.drop(pickedJar, p)) { setPickedJar(null); bump(); flashCheer(); playOrderComplete(); }
      else { flashWrong([1000 + p]); playSlice(); }
    };

    return (
      <div key={resetKey} className="relative w-full h-full overflow-hidden select-none"
        style={{ background: "#f3dcb6" }}>

        <style>{`
          @keyframes cj-shake { 0%,100%{transform:translateX(0) rotate(0)} 20%{transform:translateX(-11px) rotate(-3deg)} 60%{transform:translateX(11px) rotate(3deg)} }
          @keyframes cj-pop  { 0%{transform:scale(.3) translateY(30px);opacity:0} 65%{transform:scale(1.16) translateY(-6px)} 100%{transform:scale(1) translateY(0);opacity:1} }
          @keyframes cj-float{ 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
          @keyframes cj-breathe { 0%,100%{transform:scale(1) translateY(0)} 50%{transform:scale(1.035) translateY(-5px)} }
          @keyframes cj-hop  { 0%,100%{transform:translateY(0) rotate(0)} 30%{transform:translateY(-16px) rotate(-6deg)} 60%{transform:translateY(-6px) rotate(5deg)} }
          @keyframes cj-steam{ 0%{opacity:0;transform:translateY(6px) scale(.85)} 40%{opacity:.5} 100%{opacity:0;transform:translateY(-26px) scale(1.25)} }
          @keyframes cj-flyL { 0%{transform:translate(0,0) scale(1);opacity:1} 70%{transform:translate(var(--dx),var(--dy)) scale(.72);opacity:1} 100%{transform:translate(var(--dx),var(--dy)) scale(.4);opacity:0} }
          @keyframes cj-born { 0%{transform:scale(.2) rotate(-8deg);opacity:0} 45%{opacity:1} 62%{transform:scale(1.28) rotate(3deg)} 100%{transform:scale(1) rotate(0);opacity:1} }
          @keyframes cj-toshelf { 0%{transform:translateY(0) scale(1);opacity:1} 82%{opacity:1} 100%{transform:translateY(-230px) scale(.5);opacity:.15} }
          @keyframes cj-munch { 0%,100%{transform:scale(1) rotate(0)} 15%{transform:scale(1.1,.9) rotate(-4deg)} 35%{transform:scale(.93,1.12) rotate(4deg)} 55%{transform:scale(1.12,.9) rotate(-3deg)} 78%{transform:scale(.96,1.08) rotate(2deg)} }
          @keyframes cj-crumb { 0%{opacity:1;transform:translate(0,0) scale(1)} 100%{opacity:0;transform:translate(var(--cx),34px) scale(.4)} }
          .cj-fly    { animation: cj-flyL .62s cubic-bezier(.55,-0.2,.6,1) both }
          .cj-born   { animation: cj-born .5s cubic-bezier(.34,1.56,.64,1) both }
          .cj-toshelf{ animation: cj-toshelf .55s cubic-bezier(.5,-0.1,.7,1) .34s both }
          .cj-munch  { animation: cj-munch .45s ease-in-out 3 }
          .cj-crumb  { animation: cj-crumb .9s ease-out both }
          @keyframes cj-pulse { 0%,100%{transform:scale(1)} 40%{transform:scale(1.09)} }
          .cj-pulse  { animation: cj-pulse .7s ease-in-out 1 }
          .cj-shake  { animation: cj-shake .52s ease-in-out }
          .cj-pop    { animation: cj-pop .42s cubic-bezier(.34,1.56,.64,1) both }
          .cj-float  { animation: cj-float 3.4s ease-in-out infinite }
          .cj-breathe{ animation: cj-breathe 3.2s ease-in-out infinite }
          .cj-hop    { animation: cj-hop .85s ease-in-out infinite }
          .cj-steam  { animation: cj-steam 3s ease-in-out infinite }
          .cj-plate  { transition: transform .16s cubic-bezier(.34,1.56,.64,1) }
          .cj-plate:hover:not(:disabled) { transform: translateY(-7px) }
          .cj-lift   { transform: translateY(-8px) }
          @media (prefers-reduced-motion: reduce){
            .cj-shake,.cj-pop,.cj-float,.cj-breathe,.cj-hop,.cj-steam,
            .cj-fly,.cj-born,.cj-toshelf,.cj-munch,.cj-crumb,.cj-pulse{ animation:none !important }
            .cj-plate:hover:not(:disabled){ transform:none }
          }
        `}</style>

        {/* ── THE KITCHEN ───────────────────────────────────────────── */}
        <img src="/cookie/kitchen.webp" alt="" aria-hidden draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: .92 }} />
        <div style={{ position: "absolute", inset: 0,
          background: "linear-gradient(180deg,rgba(255,248,235,.30) 0%,rgba(255,238,208,.14) 40%,rgba(96,58,24,.22) 100%)" }} />
        {/* A soft scrim ONLY behind the working area — the numerals and cookies
            were sitting at ~1.6:1 against the kitchen. The shelf and the counter
            keep the full backdrop, so the room still reads. */}
        <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: "16%", bottom: "14%",
          background: "radial-gradient(ellipse at 50% 50%, rgba(255,250,240,.72) 0%, rgba(255,250,240,.44) 58%, transparent 100%)",
          pointerEvents: "none", zIndex: 1 }} />

        {/* Everything below sits in a FLEX COLUMN, not fixed-pixel absolute
            bands. The first build stacked three absolutely-positioned bands
            inside overflow-hidden, so on a 1366x768 Chromebook the plate block
            landed INSIDE the shelf band and the goal chip swallowed taps. */}
        <div style={{ position: "absolute", inset: 0, zIndex: 2, display: "flex", flexDirection: "column" }}>

        {/* THE SHELF — where finished jars live, so progress is a place, not a counter */}
        <div style={{ position: "relative", flex: "0 0 auto", minHeight: 96, height: "17%", maxHeight: 132 }}>
          <div style={{ position: "absolute", bottom: 0, left: "3%", right: "3%", height: 15, borderRadius: 4,
            background: "linear-gradient(180deg,#b07e46,#8a5f31)", boxShadow: "0 7px 14px rgba(90,51,18,.32)" }} />
          <div style={{ position: "absolute", bottom: 15, left: "5%", right: "5%", display: "flex",
            alignItems: "flex-end", justifyContent: "center", gap: 22, height: 112 }}>
            {sim.mode === "fill" && Array.from({ length: sim.jarsFull }).map((_, i) => (
              <span key={i} className="cj-pop"><Jar held={sim.jar} size={sim.jar} scale={.52} /></span>
            ))}
            {sim.mode === "fill" && sim.jarsFull === 0 && (
              <span style={{ fontSize: 15, fontWeight: 800, color: "#8a6a3a", opacity: .65, paddingBottom: 8 }}>
                🫙 🫙 🫙
              </span>
            )}
          </div>
        </div>

        {/* Mute — parity with the pizza board. */}
        <button type="button" onClick={() => { toggleMuted(); setMuted(isMuted()); }}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          style={{ position: "absolute", top: 12, right: 14, zIndex: 6, width: 40, height: 40,
            borderRadius: "50%", border: "3px solid rgba(255,255,255,.85)", cursor: "pointer",
            background: "rgba(255,255,255,.72)", fontSize: 18, lineHeight: 1,
            boxShadow: "0 3px 8px rgba(90,51,18,.25)" }}>
          {muted ? "🔇" : "🔊"}
        </button>

        {/* ── THE GOAL, a corner reminder. Now in normal flow inside the flex
            column, so it can never overlap and swallow a plate tap. ── */}
        <div style={{ alignSelf: "flex-start", margin: "8px 0 0 22px", flex: "0 0 auto", display: "flex", alignItems: "center", gap: 8,
          background: "rgba(255,255,255,.9)", padding: "7px 14px", borderRadius: 999,
          border: "3px solid #e3c99c", boxShadow: "0 4px 10px rgba(90,51,18,.16)" }}>
          <Cookie size={22} />
          <span style={{ fontSize: 19, fontWeight: 900, color: "#6b4212" }}>× {sim.jar}</span>
          <span style={{ fontSize: 19, fontWeight: 900, color: "#6b4212" }}>=</span>
          <span style={{ display: "grid", gridTemplateColumns: "repeat(5,7px)", gap: 2, padding: 4,
            borderRadius: 4, background: "#dff3e2", border: "2px solid #2f8f4e" }}>
            {Array.from({ length: sim.jar }).map((_, i) => (
              <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: DOUGH }} />
            ))}
          </span>
        </div>

        {/* ── THE COUNTER: where the child works. flex:1 + minHeight:0 so it
            takes whatever is left and SCROLLS instead of clipping. ── */}
        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overflowX: "hidden", zIndex: 2,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: "clamp(12px, 2.2vh, 24px)", padding: "6px 20px 12px" }}>

          {sim.mode === "take" && (
            <>
              <Jar held={sim.plate} size={sim.jar} goal={sim.target} scale={1.05} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center", maxWidth: 560 }}>
                {Array.from({ length: sim.tray }).map((_, i) => (
                  // key by REMAINING-COUNT position from the end, so removing one
                  // unmounts the node that actually left. Index keys made tapping
                  // cookie #0 delete cookie #8 — on the one-to-one step.
                  <button key={`tray-${sim.tray - i}`} type="button" aria-label="Take one cookie" className="cj-plate cj-pop"
                    onClick={() => {
                      if (won || sim.plate >= sim.target) return; // no false "yes" once the order is met
                      sim.take(); bump(); playPlaceTopping();
                    }}
                    disabled={won || sim.plate >= sim.target}
                    style={{ background: "transparent", border: "none", padding: 3, cursor: won ? "default" : "pointer" }}>
                    <Cookie size={52} idle delay={i * 180} />
                  </button>
                ))}
              </div>
            </>
          )}

          {sim.mode === "fill" && (
            <div ref={rowRef} style={{ position: "relative", display: "flex", flexWrap: "wrap", gap: 20,
              justifyContent: "center", maxWidth: 660 }}>
              {sim.plates.map((n, i) => {
                const isA = merging && merging.a === i;
                const isB = merging && merging.b === i;
                const flying = isA || isB;
                // travel to the MEASURED midpoint of the two plates
                const dx = merging ? merging.mx - (isA ? merging.ax : merging.bx) : 0;
                const dy = merging ? merging.my - (isA ? merging.ay : merging.by) : 0;
                return (
                  <span key={`${i}-${n}`} className={flying ? "cj-fly" : ""}
                    style={flying ? ({ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px`, zIndex: 6 } as React.CSSProperties) : undefined}>
                    <Plate n={n} selected={picked === i} wrong={wrong.includes(i)}
                      innerRef={(el) => { plateRefs.current[i] = el; }}
                      disabled={won || !!merging} onClick={() => tapPlate(i)} />
                  </span>
                );
              })}
              {/* the jar is born AT the plates' midpoint, then sails to the shelf */}
              {merging && (
                <span aria-hidden style={{ position: "absolute", left: merging.mx, top: merging.my,
                  transform: "translate(-50%,-50%)", zIndex: 7, pointerEvents: "none" }}>
                  <span className="cj-born" style={{ display: "block" }}>
                    <span className="cj-toshelf" style={{ display: "block" }}>
                      <Jar held={sim.jar} size={sim.jar} scale={.8} />
                    </span>
                  </span>
                </span>
              )}
            </div>
          )}

          {sim.mode === "finish" && (
            <>
              <div style={{ display: "flex", gap: 26, flexWrap: "wrap", justifyContent: "center" }}>
                {sim.started.map((held, j) => (
                  <span key={j} className={nudgeJars && held < sim.jar ? "cj-pulse" : ""}>
                  <Jar held={held} size={sim.jar} scale={.82} highlight={pickedJar === j}
                    onClick={() => { if (!won && held < sim.jar) { setPickedJar(j); playPlaceTopping(); } }} />
                  </span>
                ))}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center", maxWidth: 700 }}>
                {sim.spare.map((n, p) => (
                  <Plate key={`${p}-${n}`} n={n} big={false} wrong={wrong.includes(1000 + p)}
                    disabled={won} onClick={() => tapSpare(p)} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* the counter edge is the column's last row, so it can never overlap */}
        <div style={{ flex: "0 0 auto", height: "clamp(64px, 12vh, 104px)" }} />
        </div>

        {/* ── THE COUNTER EDGE + MUNCH ─────────────────────────────── */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "clamp(64px, 12vh, 104px)", zIndex: 3,
          background: "linear-gradient(180deg,#c08a52 0%,#a3703c 42%,#8a5a28 100%)",
          boxShadow: "0 -8px 22px rgba(90,51,18,.28)" }} />

        <img src="/cookie/munch.png" alt="Munch the cookie monster" draggable={false}
          className={munching ? "cj-munch" : won || cheer || done ? "cj-hop" : "cj-breathe"}
          style={{ position: "absolute", right: 26, bottom: "clamp(18px, 4vh, 34px)",
            width: "clamp(104px, 13vw, 176px)", height: "clamp(104px, 13vw, 176px)",
            objectFit: "contain", zIndex: 4, pointerEvents: "none",
            filter: `drop-shadow(0 10px 18px rgba(90,51,18,.4)) ${blink ? "brightness(.97)" : "none"}`,
            transform: won ? "scale(1.1)" : "none",
            transition: REDUCED_MOTION ? "none" : "transform .4s cubic-bezier(.34,1.56,.64,1)" }} />

        {/* crumbs fly when Munch actually eats */}
        {munching && !REDUCED_MOTION && [0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="cj-crumb" aria-hidden style={{ position: "absolute", right: 96 + i * 13,
            bottom: 150, width: 9, height: 9, borderRadius: "50%", background: DOUGH_DARK, zIndex: 5,
            ["--cx" as string]: `${(i - 2) * 22}px`, animationDelay: `${i * 90}ms` } as React.CSSProperties} />
        ))}

        {/* crumbs of steam over the counter, so the kitchen breathes */}
        {!REDUCED_MOTION && [0, 1, 2].map((i) => (
          <span key={i} className="cj-steam" aria-hidden style={{ position: "absolute", left: `${16 + i * 7}%`,
            bottom: 96, width: 16, height: 16, borderRadius: "50%", background: "rgba(255,255,255,.55)",
            filter: "blur(5px)", animationDelay: `${i * 900}ms`, zIndex: 3 }} />
        ))}

        {/* ── FEED MUNCH ───────────────────────────────────────────── */}
        <button type="button" disabled={!done || won}
          onClick={() => {
            if (!done) return;
            setMunching(true);
            playOrderComplete();
            window.setTimeout(() => setMunching(false), REDUCED_MOTION ? 0 : 1400);
            solve();
          }}
          aria-label={won ? "Munch is happy" : "Give the cookies to Munch"}
          className={done && !won ? "cj-hop" : ""}
          style={{
            position: "absolute", left: "50%", bottom: "clamp(10px,2vh,20px)", transform: "translateX(-50%)", zIndex: 5,
            fontSize: "clamp(17px, 2vw, 24px)", fontWeight: 900,
            padding: "clamp(10px,1.4vh,16px) clamp(22px,3vw,40px)", borderRadius: 999, border: "none",
            display: "flex", alignItems: "center", gap: 12,
            background: done && !won ? "linear-gradient(135deg,#7fd07f,#2f8f4e)" : "rgba(255,255,255,.42)",
            color: done && !won ? "#fff" : "rgba(107,66,18,.45)",
            cursor: done && !won ? "pointer" : "default",
            boxShadow: done && !won ? "0 8px 24px rgba(47,143,78,.5)" : "none",
          }}>
          <span style={{ fontSize: 30 }}>{won ? "😋" : done ? "🍽️" : "🙂"}</span>
          <span>{won ? "Yum!" : "Feed Munch"}</span>
        </button>
      </div>
    );
  },
);
