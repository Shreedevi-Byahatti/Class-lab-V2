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
import { useStore } from "@/store";

/** Speak to the right rail — the same channel PizzaStage uses (12 call sites)
 *  so Nonna reacts while the child is mid-puzzle.
 *  The Cookie Jar's teaching try-its already ping it, but the BOARD never did,
 *  so Munch came alive during the slides and then went silent for the four
 *  minutes the child actually spends playing. A fair tap earns a nod, a wrong
 *  pair a head-tilt, a filled jar a cheer. */
const pingRail = (kind: "place" | "mistake" | "orderDone") =>
  useStore.getState().pulseRail(kind);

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
 *  board — and it is the SAME SIZE whatever it holds.
 *
 *  The first build sized the plate to its contents, so an 8-plate was three
 *  times the width of a 2-plate. That looked ragged, but worse: it handed the
 *  child a shortcut. "Pick the two widest" clears a make-ten board without
 *  counting anything. A fixed footprint makes the COUNT the only signal.
 *
 *  Cookies sit in the ten-frame shape (five on top, the rest below) so a plate
 *  can be read at a glance the same way the jar is.
 */
function Plate({ n, selected, wrong, onClick, disabled, big = true, innerRef }: {
  n: number; selected?: boolean; wrong?: boolean; onClick?: () => void; disabled?: boolean; big?: boolean;
  innerRef?: (el: HTMLButtonElement | null) => void;
}) {
  const s = big ? 24 : 20;
  const gap = 5;
  const top = Math.min(5, n);
  const bottom = Math.max(0, n - 5);
  // Width of a full row of five — every plate reserves it, full or not.
  const rowW = 5 * s + 4 * gap;
  const rowH = 2 * s + gap;
  return (
    <button type="button" onClick={onClick} disabled={disabled} ref={innerRef}
      aria-label={`Plate of ${n} cookies`} aria-pressed={selected}
      className={`cj-plate ${wrong ? "cj-shake" : ""} ${selected ? "cj-lift" : ""}`}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        padding: big ? "10px 14px 6px" : "8px 11px 5px", borderRadius: 18,
        cursor: disabled ? "default" : "pointer",
        background: "linear-gradient(180deg,#ffffff 0%,#fdf3e2 100%)",
        border: selected ? "5px solid #2f8f4e" : wrong ? "5px solid #cf4a2c" : "5px solid #efdcc0",
        boxShadow: selected ? "0 0 0 7px rgba(47,143,78,.25), 0 14px 26px rgba(90,51,18,.28)"
                            : "0 8px 18px rgba(90,51,18,.22)",
      }}>
      {/* fixed box: five across, two down, whatever n is */}
      <span style={{ width: rowW, height: rowH, display: "flex", flexDirection: "column",
        justifyContent: "flex-end", gap }}>
        <span style={{ display: "flex", gap, justifyContent: "center", height: s }}>
          {Array.from({ length: top }).map((_, i) => <Cookie key={i} size={s} />)}
        </span>
        <span style={{ display: "flex", gap, justifyContent: "center", height: s }}>
          {Array.from({ length: bottom }).map((_, i) => <Cookie key={i} size={s} />)}
        </span>
      </span>
      <span style={{ fontSize: big ? 27 : 22, fontWeight: 900, color: "#6b4212", lineHeight: 1 }}>{n}</span>
    </button>
  );
}

/** The counting board's target: a big china PLATE with a five-frame on it.
 *
 *  This step used to render `GlassJar` with `goal=5`, so the first board a
 *  child touches showed a JAR of five and called it "full! 😋" in green — two
 *  steps after the lesson taught, and the whole spine depends on, "a full jar
 *  is TEN cookies". The lesson's own copy calls this object a plate throughout
 *  ("Tap 5 cookies onto the plate"). The jar now always means ten; counting
 *  happens on a plate.
 */
function BigPlate({ held, target, w = 300 }: { held: number; target: number; w?: number }) {
  const full = held >= target;
  const cols = Math.min(target, 5);
  const rows = Math.ceil(target / cols);
  const slot = Math.floor((w * 0.74) / cols) - 8;
  return (
    <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: w * 0.035 }}>
      <span style={{ position: "relative", width: w, aspectRatio: "1 / .66",
        borderRadius: "50% / 60%",
        background: "radial-gradient(ellipse at 50% 34%, #ffffff 0%, #fdf4e4 58%, #eddcc0 100%)",
        border: `${Math.max(4, w * 0.017)}px solid ${full ? "#2f8f4e" : "#e3c99c"}`,
        boxShadow: full
          ? "0 0 0 6px rgba(47,143,78,.2), 0 14px 26px rgba(90,51,18,.3)"
          : "0 14px 26px rgba(90,51,18,.3), inset 0 6px 14px rgba(255,255,255,.9)",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "border-color .25s ease, box-shadow .25s ease" }}>
        <span style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${slot}px)`, gap: w * 0.022 }}>
          {Array.from({ length: rows * cols }).map((_, i) => {
            if (i >= target) return <span key={i} />;
            const on = i < held;   // fills LEFT to RIGHT, matching the deck
            return (
              <span key={i} className={on ? "cj-drop" : ""}
                style={{ width: slot, height: slot, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: on ? "transparent" : "rgba(120,90,55,.09)",
                  border: on ? "none" : `${Math.max(2, w * 0.007)}px dashed rgba(122,86,44,.4)` }}>
                {on && <Cookie size={slot * 0.94} />}
              </span>
            );
          })}
        </span>
      </span>
      <span style={{ padding: `${w * 0.012}px ${w * 0.06}px`, borderRadius: 999, whiteSpace: "nowrap",
        background: full ? "#2f8f4e" : "rgba(70,44,16,.9)",
        border: `${Math.max(2, w * 0.012)}px solid ${full ? "#a8e8ba" : "rgba(255,238,208,.55)"}`,
        boxShadow: "0 3px 9px rgba(60,34,10,.4)", lineHeight: 1.1 }}>
        <span style={{ fontSize: w * 0.115, fontWeight: 900, color: "#fff" }}>
          {full ? "that's five! 🎉" : <>{held}<span style={{ opacity: .6 }}>/{target}</span></>}
        </span>
      </span>
    </span>
  );
}

/** A REAL GLASS JAR — the drawn one, not a rectangle with a lid on it.
 *
 *  The first build rendered a pale rounded box of dots and called it a jar,
 *  while the kitchen behind it was full of actual glass jars. A five-year-old
 *  is told "fill the jar"; the thing on screen has to BE a jar, and it has to
 *  match the jar in the story panels or it is a different object to them.
 *
 *  So the vessel is art (`jar-wide.png`, drawn wide precisely so a 5x2 ten
 *  frame fits inside it) and the MATHS is CSS laid into the measured glass
 *  interior — x 11%-89%, y 41%-86% of the image box. Empty slots stay drawn as
 *  countable dashed circles: the gaps are the whole lesson, so they must be as
 *  visible as the cookies. Filling runs bottom row first, the way a jar fills.
 */
const WIDE_IN = { left: "11%", width: "78%", top: "41%", height: "45%" };

function GlassJar({ held, size, highlight, onClick, w = 300, goal, golden }: {
  held: number; size: number; highlight?: boolean; onClick?: () => void; w?: number;
  goal?: number;
  /** Filled without a single wrong guess. Deliberately drawn as a thing EARNED
   *  (gold ribbon, sparkles) rather than a thing LOST. The audit proposed a
   *  "chipped" jar for a guessed one; for a five-year-old in a demo class with
   *  a parent watching, taking something away is the wrong trade — the signal
   *  a parent needs is identical either way, and the child should never be
   *  shown damage they caused. Nothing is removed; gold is added. */
  golden?: boolean;
}) {
  const target = goal ?? size;
  /** Draw a frame of exactly what is being ASKED FOR, not the jar's capacity.
   *  The counting step says "take 5" and this drew ten dashed slots beside a
   *  "0/5" label — the picture and the number disagreed, on the one step whose
   *  whole job is one-to-one counting. */
  const slots = target;
  const cols = slots >= 10 ? 5 : Math.min(slots, 5);
  const rows = Math.ceil(slots / cols);
  const full = held >= target;
  /** Fills TOP-LEFT first, the standard ten-frame reading order — the same
   *  order the teaching deck uses (`i < filled`) and the same order this
   *  board's own Plate uses. It used to fill bottom-row-first, so a 7 read as
   *  a full BOTTOM row plus 2 above, contradicting step 3's "the top row
   *  always holds five" and disagreeing with both other representations. */
  const filledAt = (r: number, c: number) => r * cols + c < held;

  return (
    <button type="button" onClick={onClick} disabled={!onClick || full}
      aria-label={full ? `Full jar, ${held} cookies`
                       : `Jar with ${held} cookies, needs ${target - held} more`}
      className={highlight ? "cj-lift" : ""}
      style={{ background: "transparent", border: "none", padding: 0, display: "inline-block",
        cursor: onClick && !full ? "pointer" : "default",
        filter: highlight ? "drop-shadow(0 0 10px rgba(47,143,78,.85)) drop-shadow(0 8px 16px rgba(90,51,18,.4))"
              : golden && full ? "drop-shadow(0 0 14px rgba(255,196,64,.95)) drop-shadow(0 8px 16px rgba(90,51,18,.4))"
              : full      ? "drop-shadow(0 0 9px rgba(90,200,120,.7)) drop-shadow(0 8px 16px rgba(90,51,18,.4))"
                          : "drop-shadow(0 8px 16px rgba(90,51,18,.35))",
        transition: "filter .25s ease" }}>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: w * 0.03 }}>
      <span style={{ position: "relative", display: "block", width: w, aspectRatio: "900 / 672" }}>
        <img src="/cookie/jar-wide.png" alt="" aria-hidden draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />

        {/* the ten frame, laid inside the glass */}
        <span style={{ position: "absolute", ...WIDE_IN, display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: `${w * 0.014}px`,
          // alignContent centres a SHORT frame (the 5-slot counting jar) in the
          // glass. Without it a single row stretched to the full interior
          // height and the slots rendered as tall ovals, not countable circles.
          alignContent: "center" }}>
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((_, c) => {
              const idx = r * cols + c;
              if (idx >= slots) return <span key={`${r}-${c}`} />;
              const on = filledAt(r, c);
              return (
                <span key={`${r}-${c}`} className={on ? "cj-drop" : ""}
                  style={{ borderRadius: "50%", aspectRatio: "1", display: "flex",
                    alignItems: "center", justifyContent: "center",
                    background: on ? "transparent" : "rgba(120,90,55,.10)",
                    border: on ? "none" : `${Math.max(2, w * 0.007)}px dashed rgba(122,86,44,.42)` }}>
                  {on && <Cookie size={w * 0.125} />}
                </span>
              );
            }),
          )}
        </span>

        {golden && full && (
          <>
            <span aria-hidden style={{ position: "absolute", left: "50%", top: "2%",
              transform: "translateX(-50%)", fontSize: w * 0.16, lineHeight: 1,
              filter: "drop-shadow(0 2px 4px rgba(120,80,10,.5))" }}>🎀</span>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} aria-hidden className="cj-spark"
                style={{ position: "absolute", left: `${14 + i * 24}%`, top: `${26 + (i % 2) * 34}%`,
                  fontSize: w * 0.1, animationDelay: `${i * 210}ms`, pointerEvents: "none" }}>✨</span>
            ))}
          </>
        )}

        {/* faint wash so the cookies read as behind glass */}
        <span aria-hidden style={{ position: "absolute", ...WIDE_IN, pointerEvents: "none",
          background: "linear-gradient(104deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,0) 32%,rgba(255,255,255,0) 76%,rgba(226,242,254,.18) 100%)" }} />

      </span>

      {/* The count on a dark pill UNDER the jar. It used to be printed across
          the wooden lid — brown on brown, effectively unreadable. */}
      {w >= 130 && (
        <span style={{ padding: `${w * 0.012}px ${w * 0.06}px`, borderRadius: 999, whiteSpace: "nowrap",
          background: golden && full ? "#c78a16" : full ? "#2f8f4e" : "rgba(70,44,16,.9)",
          border: `${Math.max(2, w * 0.012)}px solid ${golden && full ? "#ffe08a" : full ? "#a8e8ba" : "rgba(255,238,208,.55)"}`,
          boxShadow: "0 3px 9px rgba(60,34,10,.4)", lineHeight: 1.1 }}>
          {full
            ? <span style={{ fontSize: w * 0.11, fontWeight: 900, color: "#fff" }}>
                {golden ? "perfect! ⭐" : "full! 😋"}
              </span>
            : <span style={{ fontSize: w * 0.115, fontWeight: 900, color: "#fff" }}>
                {held}<span style={{ opacity: .6 }}>/{target}</span>
              </span>}
        </span>
      )}
      </span>
    </button>
  );
}

/** Back-compat alias so existing call sites keep working. */
const Jar = GlassJar;

export const CookieJarStage = forwardRef<MazeStageRef, { config: CookieConfig; onWin?: (stars?: number) => void }>(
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
    /** The target jar holds its FULL state for a beat before the finished jar
     *  appears on the shelf, so the child sees ten land rather than a counter
     *  silently ticking somewhere else. */
    const [justFilled, setJustFilled] = useState(false);
    const fillTimer = useRef<number | null>(null);
    /** Was the jar that just landed filled with NO wrong guess? Read straight
     *  off the sim at the moment it completes, because `sim.misses` resets. */
    const [lastGolden, setLastGolden] = useState(false);
    /** The number bond the child just made, e.g. {a:6, b:4}. Stamped ON the jar
     *  at the moment of the merge and held through the celebration.
     *  Without it the single instant this lesson exists for — two parts becoming
     *  ten — put no 6, no 4 and no 10 anywhere on screen: both plate numerals
     *  rode the flight animation out to opacity 0 and the jar said "full!".
     *  Pizza stamps 1/4 into every wedge the moment the count is right. */
    const [bond, setBond] = useState<{ a: number; b: number } | null>(null);
    /** Which finish-mode jars were completed clean, so they keep their ribbon. */
    const [goldenJars, setGoldenJars] = useState<Set<number>>(() => new Set());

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

    /** Stars = how many jars were filled with no wrong guess.
     *  Every win used to hand back a flat three, so the five-minute
     *  missing-part climax and a three-minute counting step produced an
     *  identical screen — and the golden jars the child had actually earned
     *  went unmentioned the moment the splash covered the board. */
    const solve = useCallback((stars: number) => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      onWin?.(stars);
    }, [onWin]);

    useEffect(() => () => {
      if (flightTimer.current) window.clearTimeout(flightTimer.current);
      if (fillTimer.current) window.clearTimeout(fillTimer.current);
    }, []);

    const reset = useCallback(() => {
      if (flightTimer.current) { window.clearTimeout(flightTimer.current); flightTimer.current = null; }
      if (fillTimer.current) { window.clearTimeout(fillTimer.current); fillTimer.current = null; }
      setMerging(null);
      setJustFilled(false);
      setLastGolden(false);
      setBond(null);
      setGoldenJars(new Set());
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
    /** Total jars this level yields, so the shelf can show the empty places too. */
    const shelfSlots = sim.mode === "fill" ? Math.floor((config.plates?.length ?? 0) / 2) : 0;
    /** Hold the new jar back until the target jar has finished celebrating. */
    const shelfDone = Math.max(0, sim.jarsFull - (justFilled ? 1 : 0));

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
      if (picked === null) { setPicked(i); playPlaceTopping(); pingRail("place"); return; }
      if (picked === i) { setPicked(null); return; }
      const a = picked;
      // Ask the MODEL, never re-derive the rule here. The view used to compute
      // `plates[a] + plates[i] === jar` itself and return early on a wrong pair,
      // so sim.slide() was never reached and the guess was never counted.
      const makesTen = sim.propose(a, i);
      if (!makesTen) { flashWrong([a, i]); setPicked(null); playSlice(); pingRail("mistake"); bump(); return; }
      // read the parts now — slide() removes the plates
      const partA = sim.plates[a];
      const partB = sim.plates[i];
      // Play the flight FIRST, commit to the sim when it lands.
      setPicked(null);
      const landFill = (clean: boolean) => {
        pingRail("orderDone");
        setLastGolden(clean);
        setBond({ a: partA, b: partB });
        setJustFilled(true);
        // Long enough to read the bond and watch the jar sail to the shelf.
        // This used to also empty the jar; it no longer does — the jar the
        // child filled now leaves by FLYING TO THE SHELF, and a fresh empty one
        // fades in behind it, so the work is never silently erased.
        fillTimer.current = window.setTimeout(() => {
          fillTimer.current = null;
          setJustFilled(false);
          setBond(null);
        }, REDUCED_MOTION ? 1600 : 1450);
      };
      if (REDUCED_MOTION) { const clean = sim.misses === 0; sim.slide(a, i); bump(); flashCheer(); landFill(clean); playOrderComplete(); return; }
      const row = rowRef.current;
      const ea = plateRefs.current[a];
      const eb = plateRefs.current[i];
      if (!row || !ea || !eb) { const clean = sim.misses === 0; sim.slide(a, i); bump(); flashCheer(); landFill(clean); playOrderComplete(); return; }
      const R = row.getBoundingClientRect();
      const A = ea.getBoundingClientRect();
      const B = eb.getBoundingClientRect();
      const ax = A.left + A.width / 2 - R.left, ay = A.top + A.height / 2 - R.top;
      const bx = B.left + B.width / 2 - R.left, by = B.top + B.height / 2 - R.top;
      setMerging({ a, b: i, ax, ay, bx, by, mx: (ax + bx) / 2, my: (ay + by) / 2 });
      playDing();
      flightTimer.current = window.setTimeout(() => {
        flightTimer.current = null;
        const clean = sim.misses === 0;
        sim.slide(a, i);
        setMerging(null);
        bump();
        flashCheer();
        landFill(clean);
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
      const clean = sim.misses === 0;
      const j = pickedJar;
      if (sim.drop(j, p)) {
        if (clean) setGoldenJars((g) => new Set(g).add(j));
        setPickedJar(null); bump(); flashCheer(); playOrderComplete(); pingRail("orderDone");
      }
      else { flashWrong([1000 + p]); playSlice(); pingRail("mistake"); }
    };

    return (
      <div key={resetKey} className="relative w-full h-full overflow-hidden select-none"
        style={{ background: "#e6cba2" }}>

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
          @keyframes cj-spark { 0%,100%{transform:scale(.55) rotate(0deg);opacity:.35} 50%{transform:scale(1.15) rotate(18deg);opacity:1} }
          .cj-spark  { animation: cj-spark 1.5s ease-in-out infinite }
          @keyframes cj-stamp { 0%{transform:scale(2.1) rotate(-9deg);opacity:0} 55%{transform:scale(.94) rotate(2deg);opacity:1} 75%{transform:scale(1.06) rotate(0deg)} 100%{transform:scale(1) rotate(0deg);opacity:1} }
          .cj-stamp  { animation: cj-stamp .42s cubic-bezier(.2,1.5,.5,1) both }
          @keyframes cj-drop { 0%{transform:translateY(-22px) scale(.6);opacity:0} 60%{transform:translateY(3px) scale(1.08)} 100%{transform:translateY(0) scale(1);opacity:1} }
          .cj-drop   { animation: cj-drop .34s cubic-bezier(.34,1.56,.64,1) both }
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
            .cj-fly,.cj-born,.cj-toshelf,.cj-munch,.cj-crumb,.cj-pulse,.cj-drop,.cj-spark,.cj-stamp{ animation:none !important }
            .cj-plate:hover:not(:disabled){ transform:none }
          }
        `}</style>

        {/* ── THE KITCHEN ───────────────────────────────────────────── */}
        <img src="/cookie/kitchen.webp" alt="" aria-hidden draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: .92 }} />
        <div style={{ position: "absolute", inset: 0,
          background: "linear-gradient(180deg,rgba(88,54,20,.30) 0%,rgba(96,58,24,.14) 34%,rgba(74,44,16,.40) 100%)" }} />
        {/* A vignette that pushes the kitchen back so the white plates and the
            glass jar read against it.
            This was a WHITE wash, which put cream plates on a cream ground at
            about 1.3:1 — and because it was clipped to top:16%/bottom:14% its
            own edge drew a visible horizontal seam across the art. Full-bleed
            and dark fixes both: no edge to see, and the props pop. */}
        <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 1,
          background: "radial-gradient(ellipse at 50% 48%, rgba(48,27,8,.22) 0%, rgba(48,27,8,.34) 55%, rgba(38,20,5,.52) 100%)" }} />

        {/* Everything below sits in a FLEX COLUMN, not fixed-pixel absolute
            bands. The first build stacked three absolutely-positioned bands
            inside overflow-hidden, so on a 1366x768 Chromebook the plate block
            landed INSIDE the shelf band and the goal chip swallowed taps. */}
        <div style={{ position: "absolute", inset: 0, zIndex: 2, display: "flex", flexDirection: "column" }}>

        {/* JARS FILLED, as a compact solid pill.
            This was a full shelf band across the top of the board, but the
            backdrop art at that exact spot is ITSELF a shelf packed with
            painted jars — the overlay was unreadable against it, and it ate
            ~90px of the height the jar and plates needed. Lesson-wide progress
            already lives in the right rail's filling jar; the board only needs
            "how many jars have I filled HERE". */}
        {sim.mode === "fill" && (
          <div style={{ alignSelf: "flex-start", flex: "0 0 auto", margin: "12px 0 0 20px",
            display: "flex", alignItems: "center", gap: 9, padding: "6px 14px 6px 11px", borderRadius: 999,
            background: "rgba(58,34,12,.82)", border: "3px solid rgba(255,238,208,.45)",
            boxShadow: "0 4px 12px rgba(40,22,6,.4)" }}>
            {Array.from({ length: shelfSlots }).map((_, i) => (
              <span key={i} style={{ position: "relative", display: "inline-flex" }}>
                <img src="/cookie/jar-wide.png" alt="" aria-hidden draggable={false}
                  className={i < shelfDone ? "cj-pop" : ""}
                  style={{ width: 30, opacity: i < shelfDone ? 1 : .3,
                    filter: i < shelfDone
                      ? (i < sim.golden ? "drop-shadow(0 0 5px rgba(255,196,64,.95))" : "none")
                      : "brightness(1.6) saturate(0)" }} />
                {i < sim.golden && (
                  <span aria-hidden style={{ position: "absolute", top: -4, right: -3, fontSize: 12 }}>⭐</span>
                )}
              </span>
            ))}
            <span style={{ fontSize: 17, fontWeight: 900, color: "#fff", marginLeft: 2 }}>
              {shelfDone}<span style={{ opacity: .6 }}>/{shelfSlots}</span>
            </span>
          </div>
        )}

        {/* Mute — parity with the pizza board. */}
        <button type="button" onClick={() => { toggleMuted(); setMuted(isMuted()); }}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          style={{ position: "absolute", top: 12, right: 14, zIndex: 6, width: 40, height: 40,
            borderRadius: "50%", border: "3px solid rgba(255,255,255,.85)", cursor: "pointer",
            background: "rgba(255,255,255,.72)", fontSize: 18, lineHeight: 1,
            boxShadow: "0 3px 8px rgba(90,51,18,.25)" }}>
          {muted ? "🔇" : "🔊"}
        </button>

        {/* ── THE COUNTER: where the child works. flex:1 + minHeight:0 so it
            takes whatever is left and SCROLLS instead of clipping. ── */}
        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", overflowX: "hidden", zIndex: 2,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: "clamp(12px, 2.2vh, 24px)", padding: "6px 20px 12px" }}>

          {sim.mode === "take" && (
            <>
              <BigPlate held={sim.plate} target={sim.target} w={286} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center", maxWidth: 400 }}>
                {Array.from({ length: sim.tray }).map((_, i) => (
                  // key by REMAINING-COUNT position from the end, so removing one
                  // unmounts the node that actually left. Index keys made tapping
                  // cookie #0 delete cookie #8 — on the one-to-one step.
                  <button key={`tray-${sim.tray - i}`} type="button" aria-label="Take one cookie" className="cj-plate cj-pop"
                    onClick={() => {
                      if (won || sim.plate >= sim.target) return; // no false "yes" once the order is met
                      sim.take(); bump(); playPlaceTopping(); pingRail("place");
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
            <>
            {/* THE JAR the child is filling. It was missing entirely: the board
                said "find two plates that make ten" with no ten-shaped thing on
                screen to put them in. */}
            {/* The target jar, and — when one has just been filled — the jar
                being BORN at the plates' meeting point and sailing to the shelf.
                `cj-born` and `cj-toshelf` were declared at :427-433 and applied
                to no element in the file, while the comment above them called
                this "the beat the whole lesson is built around". It now runs. */}
            <div style={{ position: "relative" }}>
              <GlassJar held={justFilled ? sim.jar : 0} size={sim.jar} w={252}
                highlight={justFilled} golden={justFilled && lastGolden} />

              {/* the bond, stamped across the jar */}
              {bond && (
                <div className="cj-stamp" style={{ position: "absolute", left: 0, right: 0, top: "34%",
                  textAlign: "center", pointerEvents: "none", zIndex: 4,
                  fontSize: 44, fontWeight: 900, color: "#fff", letterSpacing: "-.02em",
                  WebkitTextStroke: "3px #6b4212",
                  textShadow: "0 3px 0 rgba(107,66,18,.55), 0 6px 14px rgba(60,34,8,.5)" }}>
                  {bond.a} + {bond.b} = {sim.jar}
                </div>
              )}
            </div>
            <div ref={rowRef} style={{ position: "relative", display: "flex", flexWrap: "wrap", gap: 16,
              justifyContent: "center", maxWidth: 640 }}>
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
            </div>
            </>
          )}

          {sim.mode === "finish" && (
            <>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
                {sim.started.map((held, j) => (
                  <span key={j} className={nudgeJars && held < sim.jar ? "cj-pulse" : ""}>
                  <GlassJar held={held} size={sim.jar} w={252} highlight={pickedJar === j}
                    golden={held >= sim.jar && goldenJars.has(j)}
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
            // take-mode boards have no jars to earn gold on, so they keep 3
            solve(sim.mode === "take" ? 3 : Math.max(1, sim.golden));
          }}
          aria-label={won ? "Munch is happy" : "Give the cookies to Munch"}
          className={done && !won ? "cj-hop" : ""}
          style={{
            // Centred by AUTO MARGINS, not by translateX(-50%). The active
            // button also carries `cj-hop`, whose keyframes set `transform` and
            // therefore wiped the centring transform out — so the CTA jumped
            // half its own width to the right at the exact moment it lit up.
            position: "absolute", left: 0, right: 0, bottom: "clamp(10px,2vh,20px)",
            margin: "0 auto", width: "fit-content", zIndex: 5,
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
