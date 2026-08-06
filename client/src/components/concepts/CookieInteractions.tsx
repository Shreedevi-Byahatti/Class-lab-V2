/**
 * CookieInteractions — the child's hands, in the teaching itself.
 *
 * THE PROBLEM THESE FIX. Suneet, on the built lesson: "the right rail is not
 * serving its purpose, just useless.... having a monstor theme where we're not
 * using the monstor, or doing anything with the jar, idk, what s your idea of a
 * interactive lesson..."
 *
 * He was describing exactly what was there. The teaching beats said "Watch:"
 * and gave the child a Next button. The jar sat empty in the rail through the
 * whole teaching phase. Munch sat motionless beside it. A monster theme in
 * which the monster does nothing, and a jar-filling lesson in which no jar
 * fills until the child reaches the board.
 *
 * `beat.interaction` has existed all along, fully wired: it gates Next until
 * the panel calls `onDone()`, and dispatches on a registry key
 * (ConceptBeats.tsx:323-331). World Cup uses it four times. The Cookie Jar
 * used it zero times.
 *
 * So the answer to "what is your idea of an interactive lesson" is these three
 * rules, applied to every teaching beat:
 *   1. THE CHILD'S FINGER DOES THE MATHS. Not a demo that plays at them — a jar
 *      they fill, gaps they count, a plate they choose.
 *   2. MUNCH IS IN THE PANEL AND REACTS TO EVERY TAP. He is the reason the
 *      maths matters. He is not wallpaper in a side rail.
 *   3. NOTHING PUNISHES. A wrong plate bounces back and Munch tilts his head.
 *      There is no lockout, no red, no "wrong" — this is a five-year-old in a
 *      demo class with a parent watching.
 *
 * Wordless by construction: no panel needs a sentence read aloud to be played.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/store";
import { CookieReportCard } from "@/components/concepts/CookieReportCard";

/** Speak to the right rail. Same channel PizzaStage uses so Nonna reacts
 *  mid-puzzle — the Cookie Jar simply never spoke on it, which is why the rail
 *  sat frozen while the child worked. */
const ping = (kind: "place" | "mistake" | "orderDone") => useStore.getState().pulseRail(kind);

const DOUGH = "radial-gradient(circle at 34% 28%, #f0c289 0%, #d69a56 48%, #9d6a2f 100%)";
const INK = "#5c3a12";

/** Munch, present and reacting. `mood` is the only thing the panels drive. */
function Munch({ mood, size = 92 }: { mood: "wait" | "yay" | "hmm"; size?: number }) {
  return (
    <span style={{ position: "relative", display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
      <img src="/cookie/munch.png" alt="" aria-hidden draggable={false}
        className={mood === "yay" ? "ci-yay" : mood === "hmm" ? "ci-hmm" : "ci-wait"}
        style={{ width: size, objectFit: "contain", filter: "drop-shadow(0 6px 12px rgba(60,34,8,.35))" }} />
      <span aria-hidden style={{ fontSize: size * 0.3, lineHeight: 1, marginTop: -4 }}>
        {mood === "yay" ? "😋" : mood === "hmm" ? "🤔" : ""}
      </span>
    </span>
  );
}

function Cookie({ s = 34 }: { s?: number }) {
  return (
    <span style={{ width: s, height: s, borderRadius: "50%", display: "inline-block", flex: "none",
      background: DOUGH, boxShadow: "inset 0 -2px 3px rgba(110,68,22,.45), 0 2px 4px rgba(60,34,8,.35)",
      position: "relative" }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: "50%",
        background: "radial-gradient(circle at 30% 62%, #58320f 0 12%, transparent 13%), radial-gradient(circle at 68% 40%, #58320f 0 11%, transparent 12%), radial-gradient(circle at 52% 78%, #58320f 0 10%, transparent 11%)" }} />
    </span>
  );
}

const CSS = `
@keyframes ci-drop { 0%{transform:translateY(-26px) scale(.5);opacity:0} 65%{transform:translateY(3px) scale(1.12)} 100%{transform:translateY(0) scale(1);opacity:1} }
@keyframes ci-yay  { 0%,100%{transform:translateY(0) rotate(0)} 35%{transform:translateY(-14px) rotate(-6deg)} 70%{transform:translateY(-4px) rotate(4deg)} }
@keyframes ci-hmm  { 0%,100%{transform:rotate(0)} 30%{transform:rotate(-9deg)} 60%{transform:rotate(6deg)} }
@keyframes ci-wait { 0%,100%{transform:translateY(0) rotate(-1.5deg)} 50%{transform:translateY(-4px) rotate(1.5deg)} }
@keyframes ci-nope { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-9px)} 75%{transform:translateX(9px)} }
@keyframes ci-glow { 0%,100%{box-shadow:0 0 0 0 rgba(224,147,42,.55)} 50%{box-shadow:0 0 0 9px rgba(224,147,42,0)} }
@keyframes ci-num  { 0%{transform:scale(.3);opacity:0} 60%{transform:scale(1.3);opacity:1} 100%{transform:scale(1);opacity:1} }
.ci-drop{animation:ci-drop .34s cubic-bezier(.34,1.56,.64,1) both}
.ci-yay {animation:ci-yay .6s ease-in-out 2}
.ci-hmm {animation:ci-hmm .5s ease-in-out 1}
.ci-wait{animation:ci-wait 3s ease-in-out infinite}
.ci-nope{animation:ci-nope .34s ease-in-out 1}
.ci-glow{animation:ci-glow 1.6s ease-out infinite}
.ci-num {animation:ci-num .3s cubic-bezier(.34,1.56,.64,1) both}
@media (prefers-reduced-motion: reduce){ .ci-wait,.ci-glow{animation:none} }
`;

/** Shared shell: the panel, its one-line wordless prompt, and Munch. */
function Panel({ mood, children, hint }: {
  mood: "wait" | "yay" | "hmm"; children: React.ReactNode; hint: string;
}) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center" style={{ gap: 14 }}>
      <style>{CSS}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 26, flexWrap: "wrap" }}>
        {children}
        <Munch mood={mood} />
      </div>
      <div style={{ fontSize: 17, fontWeight: 800, color: INK, opacity: .78 }}>{hint}</div>
    </div>
  );
}

/** A ten-frame (or five-frame) the child can tap into. */
function Frame({ size, filled, glowFrom, onTapSlot, slotPx = 44, numbers }: {
  size: number; filled: number; glowFrom?: number;
  onTapSlot?: (i: number) => void; slotPx?: number; numbers?: number[];
}) {
  const cols = Math.min(size, 5);
  const rows = Math.ceil(size / cols);
  return (
    <span style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${slotPx}px)`, gap: 7,
      padding: 12, borderRadius: 16, background: "#fffaf2", border: `4px solid ${INK}` }}>
      {Array.from({ length: rows * cols }).map((_, i) => {
        if (i >= size) return <span key={i} />;
        const on = i < filled;
        const glow = !on && glowFrom !== undefined && i >= glowFrom;
        return (
          <button key={i} type="button" disabled={!onTapSlot || on}
            onClick={() => onTapSlot?.(i)}
            aria-label={on ? "cookie" : "empty space"}
            className={glow ? "ci-glow" : undefined}
            style={{ width: slotPx, height: slotPx, borderRadius: "50%", padding: 0,
              display: "grid", placeItems: "center", position: "relative",
              cursor: onTapSlot && !on ? "pointer" : "default",
              background: on ? "transparent" : "rgba(120,90,55,.10)",
              border: on ? "none" : "3px dashed rgba(122,86,44,.45)" }}>
            {on && <span className="ci-drop"><Cookie s={slotPx * 0.92} /></span>}
            {numbers?.[i] !== undefined && (
              <span className="ci-num" style={{ position: "absolute", fontSize: slotPx * 0.46,
                fontWeight: 900, color: "#2f8f4e", textShadow: "0 1px 0 #fff, 0 0 5px #fff" }}>
                {numbers[i]}
              </span>
            )}
          </button>
        );
      })}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 1 · COUNT THEM IN — the child taps cookies one at a time onto a five-frame.
 *     Each one lands with its counting numeral. Cardinality is FELT: the last
 *     number you say is how many, because you said them while doing it.
 * ────────────────────────────────────────────────────────────────────────── */
function CountThemIn({ onDone }: { onDone: () => void }) {
  const TARGET = 5;
  const [n, setN] = useState(0);
  const done = n >= TARGET;
  const fired = useRef(false);
  useEffect(() => {
    if (done && !fired.current) { fired.current = true; ping("orderDone"); window.setTimeout(onDone, 500); }
  }, [done, onDone]);

  return (
    <Panel mood={done ? "yay" : "wait"} hint={done ? `${TARGET}! Munch is happy.` : "Tap a cookie 🍪"}>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Frame size={TARGET} filled={n} numbers={Array.from({ length: n }, (_, i) => i + 1)} />
        {/* the tray the child taps FROM — one tap, one cookie */}
        <span style={{ display: "flex", gap: 10 }}>
          {Array.from({ length: TARGET - n }).map((_, i) => (
            <button key={`t-${TARGET - n - i}`} type="button" aria-label="Take one cookie"
              onClick={() => { ping("place"); setN((v) => Math.min(TARGET, v + 1)); }}
              style={{ background: "none", border: "none", padding: 2, cursor: "pointer" }}>
              <Cookie s={38} />
            </button>
          ))}
        </span>
      </span>
    </Panel>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2 · WHICH PLATE FILLS IT — a jar holding 6 with 4 gaps, and three plates.
 *     The child chooses. A wrong plate bounces and Munch tilts his head; the
 *     right one pours in and the bond stamps itself. This is MAKE TEN done by
 *     the child instead of shown to them.
 * ────────────────────────────────────────────────────────────────────────── */
function WhichPlateFills({ onDone }: { onDone: () => void }) {
  const HELD = 6, NEED = 4;
  const CHOICES = [3, 4, 5];
  const [poured, setPoured] = useState(false);
  const [nope, setNope] = useState<number | null>(null);
  const fired = useRef(false);

  const pick = useCallback((v: number) => {
    if (poured) return;
    if (v === NEED) {
      ping("orderDone");
      setPoured(true);
      if (!fired.current) { fired.current = true; window.setTimeout(onDone, 900); }
    } else {
      ping("mistake");
      setNope(v);
      window.setTimeout(() => setNope(null), 620);
    }
  }, [poured, onDone]);

  return (
    <Panel mood={poured ? "yay" : nope !== null ? "hmm" : "wait"}
      hint={poured ? "6 and 4 make ten! 🎉" : "Which plate fills the jar?"}>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Frame size={10} filled={poured ? 10 : HELD} glowFrom={poured ? undefined : HELD} slotPx={40} />
        {poured ? (
          <span style={{ fontSize: 30, fontWeight: 900, color: INK }}>
            6 + 4 = <span style={{ color: "#2f8f4e" }}>10</span>
          </span>
        ) : (
          <span style={{ display: "flex", gap: 14 }}>
            {CHOICES.map((v) => (
              <button key={v} type="button" onClick={() => pick(v)}
                aria-label={`Plate of ${v} cookies`}
                className={nope === v ? "ci-nope" : undefined}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  padding: "8px 12px 6px", borderRadius: 16, cursor: "pointer",
                  background: "linear-gradient(180deg,#fff,#fdf3e2)", border: "4px solid #efdcc0",
                  boxShadow: "0 5px 12px rgba(90,51,18,.2)" }}>
                <span style={{ display: "flex", gap: 3 }}>
                  {Array.from({ length: v }).map((_, i) => <Cookie key={i} s={20} />)}
                </span>
                <span style={{ fontSize: 24, fontWeight: 900, color: INK }}>{v}</span>
              </button>
            ))}
          </span>
        )}
      </span>
    </Panel>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3 · COUNT THE HOLES — a jar holding 8. The child taps the EMPTY spaces and
 *     each one numbers itself. Counting the gaps rather than the cookies is the
 *     exact move the missing-part board needs, and it is a different physical
 *     action from every other beat, so it cannot be done on autopilot.
 * ────────────────────────────────────────────────────────────────────────── */
function CountTheHoles({ onDone }: { onDone: () => void }) {
  const HELD = 8, GAPS = 2;
  const [tapped, setTapped] = useState<number[]>([]);
  const done = tapped.length >= GAPS;
  const fired = useRef(false);
  useEffect(() => {
    if (done && !fired.current) { fired.current = true; ping("orderDone"); window.setTimeout(onDone, 700); }
  }, [done, onDone]);

  const numbers: number[] = [];
  tapped.forEach((slot, i) => { numbers[slot] = i + 1; });

  return (
    <Panel mood={done ? "yay" : "wait"}
      hint={done ? "Two holes. 8 and 2 make ten!" : "Tap the empty spaces 👆"}>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Frame size={10} filled={HELD} glowFrom={done ? undefined : HELD} slotPx={40}
          numbers={numbers}
          onTapSlot={(i) => { if (i >= HELD && !tapped.includes(i)) { ping("place"); setTapped((t) => [...t, i]); } }} />
        {done && (
          <span style={{ fontSize: 28, fontWeight: 900, color: INK }}>
            8 + 2 = <span style={{ color: "#2f8f4e" }}>10</span>
          </span>
        )}
      </span>
    </Panel>
  );
}

export const COOKIE_INTERACTIONS: Record<string, React.ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "cookie-report-card": CookieReportCard,
  "cookie-count-in": CountThemIn,
  "cookie-which-plate": WhichPlateFills,
  "cookie-count-holes": CountTheHoles,
};
