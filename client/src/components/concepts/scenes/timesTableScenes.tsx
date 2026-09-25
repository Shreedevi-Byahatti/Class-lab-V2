import React, { useEffect, useRef, useState } from "react";
import { BeatCaptionContext } from "./tinyScenes";
import { PersonaFace } from "@/components/workspace/PyMachineCard";

/**
 * The Times-Table Machine (Grade 5-6 Python blocks) learning-page scenes —
 * CODED + ANIMATED, authored to the 680x320 SceneFit box, same house style as
 * comicScenes. A `theory.scene` id maps here via LabConceptsPanel's
 * LEARNING_SCENES; the `[[scene]]` marker in the body places it in the prose.
 *
 *  ttm-homework   story hook: Anya's pencil stalls on line 4; the machine prints ten
 *  ttm-recipe     one def, three calls: the number flows into the parameter slot
 *  ttm-typed      a block IS a line of Python; change "x" to "times" by hand
 *  ttm-blueprint  the finished machine, one part per idea, lighting up in order
 *
 * Nothing auto-cycles under a reader: the play-once scenes hold their end state
 * (with a Replay), and the stepped scenes only attract-cycle until the first tap.
 */

const PURPLE = "#8b5cf6", GREEN = "#16a34a", AMBER = "#f59e0b", BLUE = "#3b82f6", TEAL = "#0ea5e9", PINK = "#be185d";
const INK = "#1e293b", MUTE = "#64748b", LINE = "#cbd5e1", MACHINE = "#1e2233", PAPER = "#fffdf5";

function Caption({ alt }: { alt: string }) {
  const cap = React.useContext(BeatCaptionContext);
  const text = cap && cap.trim() ? cap : alt;
  return (
    <div className="text-center font-extrabold leading-snug" style={{ fontSize: 16, color: INK, maxWidth: 600 }}>
      {text.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") && s.endsWith("**") ? <span key={i} style={{ color: PURPLE }}>{s.slice(2, -2)}</span> : <React.Fragment key={i}>{s}</React.Fragment>))}
    </div>
  );
}

/** Counts 0 → n once, one tick every `ms`, then holds. `replay()` restarts it. */
function usePlayOnce(n: number, ms: number, delay = 300) {
  const [t, setT] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    setT(0);
    let id = 0;
    const start = window.setTimeout(() => {
      id = window.setInterval(() => setT((v) => { if (v + 1 >= n) window.clearInterval(id); return Math.min(n, v + 1); }), ms);
    }, delay);
    return () => { window.clearTimeout(start); window.clearInterval(id); };
  }, [n, ms, delay, run]);
  return { t, replay: () => setRun((r) => r + 1) };
}

const ATTRACT_IDLE_MS = 6000;
function useAttractStepper(count: number, stepMs: number) {
  const [step, setStep] = useState(0);
  const [attract, setAttract] = useState<boolean | null>(null);
  const tookOver = useRef(false);
  useEffect(() => {
    if (tookOver.current || attract !== null) return;
    const t = window.setTimeout(() => { if (!tookOver.current) setAttract(true); }, ATTRACT_IDLE_MS);
    return () => window.clearTimeout(t);
  }, [attract]);
  useEffect(() => {
    if (attract !== true) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % count), stepMs);
    return () => window.clearInterval(id);
  }, [attract, count, stepMs]);
  const goTo = (n: number) => { tookOver.current = true; setAttract(false); setStep(((n % count) + count) % count); };
  return { step, goTo };
}

function Stepper({ step, count, tint, goTo }: { step: number; count: number; tint: string; goTo: (n: number) => void }) {
  const nav: React.CSSProperties = { width: 26, height: 26, borderRadius: 999, border: `2px solid ${LINE}`, background: "#fff", color: INK, fontSize: 15, fontWeight: 900, lineHeight: 1, cursor: "pointer", display: "grid", placeItems: "center", padding: 0 };
  return (
    <div className="flex items-center" style={{ gap: 10 }} role="group" aria-label="Step through the example">
      <button type="button" aria-label="Previous" onClick={() => goTo(step - 1)} style={nav}>‹</button>
      <div className="flex items-center" style={{ gap: 7 }}>
        {Array.from({ length: count }, (_, n) => (
          <button key={n} type="button" aria-label={`Go to ${n + 1} of ${count}`} aria-current={n === step} onClick={() => goTo(n)}
            style={{ width: 9, height: 9, borderRadius: 999, border: 0, padding: 0, cursor: "pointer", background: n === step ? tint : "#d7dbe6", transform: n === step ? "scale(1.3)" : "none", transition: "all .2s" }} />
        ))}
      </div>
      <button type="button" aria-label="Next" onClick={() => goTo(step + 1)} style={nav}>›</button>
    </div>
  );
}

function Replay({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="font-extrabold" style={{ position: "absolute", top: 10, right: 12, fontSize: 12, color: PURPLE, background: "#f5f3ff", border: `1.5px solid #ddd6fe`, borderRadius: 999, padding: "3px 12px", cursor: "pointer" }}>
      ↻ Replay
    </button>
  );
}

function arrowKeys(step: number, goTo: (n: number) => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(step + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(step - 1); }
  };
}

/** The machine's printout as tiles: `7 × 3 = 21`. */
function TableLine({ a, b, size = 15, word = "×" }: { a: number; b: number; size?: number; word?: string }) {
  return (
    <div className="font-mono font-extrabold whitespace-nowrap" style={{ fontSize: size, color: INK, lineHeight: 1.25 }}>
      {a}<span style={{ color: PURPLE, margin: "0 6px" }}>{word}</span>{b}<span style={{ color: "#94a3b8", margin: "0 6px" }}>=</span>
      <span style={{ background: "#fce7f3", color: PINK, borderRadius: 5, padding: "0 4px" }}>{a * b}</span>
    </div>
  );
}

/** A small machine chassis: lamps + name strip + paper. */
function Chassis({ label, lit, children, width }: { label: string; lit: boolean; children: React.ReactNode; width: number }) {
  return (
    <div style={{ width, background: MACHINE, borderRadius: 16, padding: "8px 10px 10px", boxShadow: "0 10px 24px rgba(15,23,42,0.25)" }}>
      <div className="flex items-center" style={{ gap: 6, marginBottom: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: 99, background: "#7f1d1d" }} />
        <span style={{ width: 8, height: 8, borderRadius: 99, background: lit ? "#78350f" : "#f59e0b" }} />
        <span style={{ width: 8, height: 8, borderRadius: 99, background: lit ? "#22c55e" : "#14532d" }} />
        <span className="font-mono font-extrabold uppercase" style={{ fontSize: 10, letterSpacing: "0.14em", color: "#e2e8f0", marginLeft: 4 }}>{label}</span>
      </div>
      <div style={{ background: PAPER, borderRadius: 8, padding: "8px 10px" }}>{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ttm-homework — by hand: four slow lines and a stalled pencil. The machine:
// all ten, in the time the pencil wrote one.
// ─────────────────────────────────────────────────────────────────────────────
function HomeworkScene() {
  const { t, replay } = usePlayOnce(22, 160, 500);
  const handLines = Math.min(4, Math.floor(t / 4)); // one hand-written line every 4 ticks
  const machineLines = t < 2 ? 0 : Math.min(10, (t - 1) * 2); // two lines a tick
  const stalled = t >= 16;
  return (
    <div className="relative h-full w-full flex flex-col items-center justify-center px-6 py-2" style={{ gap: 8, color: INK }}>
      <div className="flex items-end" style={{ gap: 34 }}>
        {/* Anya's notebook */}
        <div className="flex flex-col items-center" style={{ gap: 6 }}>
          <div className="font-extrabold uppercase" style={{ fontSize: 11, letterSpacing: "0.14em", color: MUTE }}>By hand</div>
          <div style={{ position: "relative", width: 220, height: 178, background: "#fff", borderRadius: 10, border: `1.5px solid ${LINE}`, boxShadow: "0 6px 16px rgba(15,23,42,0.08)", backgroundImage: "repeating-linear-gradient(transparent 0 25px, #dbeafe 25px 26px)", backgroundPosition: "0 12px", padding: "14px 16px 0 36px" }}>
            <div style={{ position: "absolute", left: 26, top: 0, bottom: 0, width: 1.5, background: "#fca5a5" }} />
            {[1, 2, 3, 4].slice(0, handLines).map((b) => (
              <div key={b} style={{ fontFamily: "'Comic Sans MS', 'Chalkboard SE', cursive", fontSize: 16, height: 26, color: "#334155" }}>
                7 x {b} = {b === 4 && stalled ? "2" : 7 * b}
              </div>
            ))}
            {handLines >= 4 && <div style={{ position: "absolute", left: 124, top: 88, fontSize: 24, transform: "rotate(-30deg)" }} aria-hidden>✏️</div>}
            <div className="flex items-center" style={{ position: "absolute", left: 12, bottom: 8, gap: 6 }}>
              <PersonaFace size={30} />
              <span className="font-extrabold" style={{ fontSize: 12, color: MUTE }}>{stalled ? "Anya: six more lines… 😩" : "Anya is writing…"}</span>
            </div>
          </div>
          <div className="font-extrabold" style={{ fontSize: 13, color: "#b45309" }}>{handLines} of 10 lines</div>
        </div>

        <div className="font-extrabold" style={{ fontSize: 26, color: LINE, marginBottom: 90 }} aria-hidden>vs</div>

        {/* The machine */}
        <div className="flex flex-col items-center" style={{ gap: 6 }}>
          <div className="font-extrabold uppercase" style={{ fontSize: 11, letterSpacing: "0.14em", color: MUTE }}>The machine</div>
          <Chassis label="times-table machine" lit={machineLines >= 10} width={240}>
            <div className="font-mono font-bold" style={{ fontSize: 12, color: "#475569", marginBottom: 2 }}>
              Which table? <span style={{ background: "#ede9fe", color: "#5b21b6", borderRadius: 5, padding: "0 5px" }}>7</span>
            </div>
            <div style={{ height: 112, overflow: "hidden", columnCount: 2, columnGap: 12 }}>
              {Array.from({ length: machineLines }, (_, i) => <TableLine key={i} a={7} b={i + 1} size={13} />)}
            </div>
          </Chassis>
          <div className="font-extrabold" style={{ fontSize: 13, color: GREEN }}>{machineLines} of 10 lines {machineLines >= 10 ? "✓" : ""}</div>
        </div>
      </div>
      <Caption alt="By hand: **4 slow lines**. The machine: **all 10** before Anya can blink." />
      {t >= 22 && <Replay onClick={replay} />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ttm-recipe — ONE def, many calls. The called number travels into the
// parameter slot and the same recipe prints that table.
// ─────────────────────────────────────────────────────────────────────────────
const CALLS = [7, 8, 12];
function RecipeScene() {
  const { step, goTo } = useAttractStepper(CALLS.length, 2200);
  const n = CALLS[step];
  return (
    <div className="h-full w-full flex flex-col items-center justify-center px-6 py-3" style={{ gap: 12, color: INK }} onKeyDown={arrowKeys(step, goTo)}>
      <div className="flex items-center" style={{ gap: 10 }}>
        {/* the calls */}
        <div className="flex flex-col" style={{ gap: 10 }}>
          <div className="font-extrabold uppercase" style={{ fontSize: 11, letterSpacing: "0.14em", color: MUTE }}>Calls</div>
          {CALLS.map((c, i) => (
            <button key={c} type="button" onClick={() => goTo(i)} className="font-mono font-extrabold text-left whitespace-nowrap"
              style={{ fontSize: 12, padding: "6px 9px", borderRadius: 12, cursor: "pointer", border: `2px solid ${i === step ? GREEN : "#d1fae5"}`, background: i === step ? "#dcfce7" : "#fff", color: i === step ? "#14532d" : MUTE, transition: "all .25s", boxShadow: i === step ? "0 4px 12px rgba(22,163,74,0.25)" : "none" }}>
              print_table(<span style={{ color: i === step ? PINK : MUTE }}>{c}</span>)
            </button>
          ))}
        </div>

        <div className="font-extrabold" style={{ fontSize: 18, color: GREEN }} aria-hidden>→</div>

        {/* the recipe */}
        <div style={{ background: GREEN, borderRadius: 16, padding: "10px 12px 12px", boxShadow: "0 10px 22px rgba(22,163,74,0.28)", width: 282 }}>
          <div className="font-mono font-extrabold whitespace-nowrap" style={{ fontSize: 13, color: "#fff" }}>def print_table(number):</div>
          <div className="flex items-center" style={{ gap: 6, marginTop: 5 }}>
            <span className="font-bold" style={{ fontSize: 11, color: "#dcfce7" }}>this time</span>
            <span key={n} className="pym-row font-mono font-extrabold" style={{ fontSize: 13, background: "#fff", color: PINK, borderRadius: 8, padding: "1px 8px" }}>number = {n}</span>
          </div>
          <div style={{ marginTop: 8, marginLeft: 6, background: PURPLE, borderRadius: 12, padding: "6px 6px" }}>
            <div className="font-mono font-bold whitespace-nowrap" style={{ fontSize: 12, color: "#fff" }}>for i in range(1, 11):</div>
            <div className="font-mono font-bold whitespace-nowrap" style={{ marginTop: 5, marginLeft: 4, background: AMBER, color: "#fff", borderRadius: 8, padding: "3px 5px", fontSize: 10 }}>print(number, "x", i, "=", number * i)</div>
          </div>
          <div className="font-bold" style={{ fontSize: 11, color: "#dcfce7", marginTop: 6 }}>Written ONCE.</div>
        </div>

        <div className="font-extrabold" style={{ fontSize: 18, color: PURPLE }} aria-hidden>→</div>

        {/* what it prints */}
        <Chassis label="prints" lit width={124}>
          <div key={n} className="flex flex-col" style={{ gap: 2 }}>
            {[1, 2, 3].map((b) => <div key={b} className="pym-row" style={{ animationDelay: `${b * 80}ms` }}><TableLine a={n} b={b} size={11.5} /></div>)}
            <div className="font-mono font-bold whitespace-nowrap" style={{ fontSize: 11, color: "#94a3b8" }}>… to {n} × 10</div>
          </div>
        </Chassis>
      </div>
      <Stepper step={step} count={CALLS.length} tint={GREEN} goTo={goTo} />
      <Caption alt="**One recipe**, written once. Each call hands it a different **number**." />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ttm-typed — a block IS a line of Python, so the child can edit the text.
// ─────────────────────────────────────────────────────────────────────────────
const TYPED_STEPS = ["The block you snapped…", "…is this line of Python.", "Change \"x\" to \"times\" by typing.", "Run it."];
function TypedScene() {
  const { step, goTo } = useAttractStepper(TYPED_STEPS.length, 2000);
  const word = step >= 2 ? "times" : "x";
  return (
    <div className="h-full w-full flex flex-col items-center justify-center px-6 py-3" style={{ gap: 14, color: INK }} onKeyDown={arrowKeys(step, goTo)}>
      <div className="font-extrabold" style={{ fontSize: 15, color: MUTE, minHeight: 22 }}>{TYPED_STEPS[step]}</div>
      <div className="flex flex-col items-center" style={{ gap: 14, minHeight: 176 }}>
        {/* the block */}
        <div className="font-bold flex items-center" style={{ gap: 6, background: AMBER, color: "#fff", borderRadius: 14, padding: "8px 12px", fontSize: 15, opacity: step === 0 ? 1 : 0.45, transition: "opacity .3s", boxShadow: "0 6px 14px rgba(245,158,11,0.3)" }}>
          print(
          <span style={{ background: "#fff", color: INK, borderRadius: 10, padding: "2px 10px", fontWeight: 700 }}>number, "x", i, "=", number * i</span>
          )
        </div>
        {/* the text line */}
        <div className="font-mono" style={{ fontSize: 17, background: "#1e1e2e", color: "#cdd6f4", borderRadius: 12, padding: "10px 16px", opacity: step >= 1 ? 1 : 0.25, transition: "opacity .3s", boxShadow: "0 8px 18px rgba(15,23,42,0.25)" }}>
          <span style={{ color: "#89b4fa" }}>print</span>(number, <span style={{ color: "#a6e3a1", background: step === 2 ? "rgba(166,227,161,0.18)" : "transparent", outline: step === 2 ? "2px solid #a6e3a1" : "none", borderRadius: 4, padding: "0 2px" }}>"{word}"</span>, i, <span style={{ color: "#a6e3a1" }}>"="</span>, number * i)
          {step === 2 && <span className="pym-row" style={{ display: "inline-block", width: 2, height: 18, background: "#f5e0dc", marginLeft: 2, verticalAlign: "middle" }} />}
        </div>
        {/* the output */}
        <div style={{ opacity: step >= 3 ? 1 : 0, transition: "opacity .3s" }}>
          <Chassis label="prints" lit width={200}>
            <TableLine a={7} b={3} word="times" size={16} />
          </Chassis>
        </div>
      </div>
      <Stepper step={step} count={TYPED_STEPS.length} tint={AMBER} goTo={goTo} />
      <Caption alt="Every block was **one real line**. Now you edit that line **by hand**." />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ttm-blueprint — the finished machine: one part per idea, lit in build order.
// ─────────────────────────────────────────────────────────────────────────────
const PARTS = [
  { icon: "🖨️", name: "print( )", job: "says things", color: AMBER, v: "v1" },
  { icon: "📦", name: "variable", job: "remembers", color: BLUE, v: "v1" },
  { icon: "⌨️", name: "input( )", job: "listens to Anya", color: BLUE, v: "v1" },
  { icon: "🔁", name: "for loop", job: "repeats", color: PURPLE, v: "v1" },
  { icon: "🧰", name: "function", job: "has a name", color: GREEN, v: "v2" },
  { icon: "📋", name: "list", job: "keeps answers", color: TEAL, v: "v3" },
];
function BlueprintScene() {
  const { t, replay } = usePlayOnce(PARTS.length + 1, 450, 400);
  const all = t > PARTS.length;
  return (
    <div className="relative h-full w-full flex flex-col items-center justify-center px-6 py-3" style={{ gap: 12, color: INK }}>
      <div className="flex items-center" style={{ gap: 22 }}>
        <div style={{ background: MACHINE, borderRadius: 20, padding: "12px 14px 14px", boxShadow: all ? "0 0 0 4px #a78bfa, 0 14px 30px rgba(139,92,246,0.35)" : "0 14px 30px rgba(15,23,42,0.25)", transition: "box-shadow .4s" }}>
          <div className="flex items-center" style={{ gap: 6, marginBottom: 10 }}>
            <span style={{ width: 9, height: 9, borderRadius: 99, background: "#7f1d1d" }} />
            <span style={{ width: 9, height: 9, borderRadius: 99, background: all ? "#78350f" : "#f59e0b" }} />
            <span style={{ width: 9, height: 9, borderRadius: 99, background: all ? "#22c55e" : "#14532d" }} />
            <span className="font-mono font-extrabold uppercase" style={{ fontSize: 11, letterSpacing: "0.16em", color: "#e2e8f0", marginLeft: 4 }}>times-table machine · v3</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: "repeat(3, 128px)", gap: 8 }}>
            {PARTS.map((p, i) => {
              const on = t > i;
              return (
                <div key={p.name} style={{ borderRadius: 12, padding: "8px 10px", background: on ? "#fff" : "#2d3350", border: `2px solid ${on ? p.color : "#3b4263"}`, transition: "all .35s", transform: on ? "none" : "scale(0.96)" }}>
                  <div className="flex items-center justify-between">
                    <span style={{ fontSize: 18, filter: on ? "none" : "grayscale(1) opacity(0.4)" }} aria-hidden>{p.icon}</span>
                    <span className="font-extrabold" style={{ fontSize: 10, color: on ? p.color : "#64748b" }}>{p.v}</span>
                  </div>
                  <div className="font-mono font-extrabold" style={{ fontSize: 13, color: on ? INK : "#94a3b8", marginTop: 2 }}>{p.name}</div>
                  <div className="font-bold" style={{ fontSize: 11, color: on ? MUTE : "#64748b" }}>{p.job}</div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col items-center" style={{ gap: 8, width: 150, opacity: all ? 1 : 0.25, transition: "opacity .4s" }}>
          <PersonaFace size={64} />
          <div className="font-extrabold text-center" style={{ fontSize: 13, background: "#fff", border: "1.5px solid #c4b5fd", borderRadius: 12, padding: "6px 10px", color: INK }}>
            Anya: No more tables by hand. Thank you! 🎉
          </div>
        </div>
      </div>
      <Caption alt="**Six real Python ideas**, one working machine. You built every part." />
      {all && <Replay onClick={replay} />}
    </div>
  );
}

export const TIMES_TABLE_SCENES: Record<string, React.ComponentType> = {
  "ttm-homework": HomeworkScene,
  "ttm-recipe": RecipeScene,
  "ttm-typed": TypedScene,
  "ttm-blueprint": BlueprintScene,
};
