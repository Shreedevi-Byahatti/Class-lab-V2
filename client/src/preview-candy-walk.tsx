/**
 * WALKTHROUGH of Tiny's Candy Shop exactly as a child meets it: the real
 * ConceptBeatsPlayer for each step's beats, then the real interactive CandyStage
 * where the step has one. No auth, no DB, nothing writes anywhere.
 *   open /preview-candy-walk.html
 *   ?step=6  jump straight to a step
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { CandyStage, type CandyConfig } from "@/lib/blockly/stages/CandyStage";
import project from "@/data/projects/candy-shop-combos.json";
import { CANDY_SLIDES } from "@/data/projects/candy-shop-combos-slides";

/* eslint-disable @typescript-eslint/no-explicit-any */
const TASKS: any[] = (project as any).tasks;
// exactly how production decides it (ProjectWorkspacePage.tsx:1477)
const NARRATION = (project as any).sidebarMode === "codeLab" || (project as any).showNarration === true;
const startStep = Math.max(0, Math.min(TASKS.length - 1, Number(new URLSearchParams(location.search).get("step") ?? 0)));

const INK = "#1f2937", SUB = "#64748b", LINE = "#e2e8f0";

function Story() {
  const [i, setI] = useState(0);
  const s = CANDY_SLIDES[i];
  return (
    <div>
      <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", background: s.bg, aspectRatio: "16/9" }}>
        <img src={s.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "44px 20px 18px", background: "linear-gradient(transparent,rgba(0,0,0,.72))", color: "#fff", fontSize: 21, fontWeight: 800, textAlign: "center" }}>
          {s.emoji} {s.caption}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", alignItems: "center", marginTop: 12 }}>
        <button onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0} style={btn(i === 0)}>← Back</button>
        <span style={{ color: SUB, fontSize: 13, fontWeight: 700 }}>story slide {i + 1} of {CANDY_SLIDES.length}</span>
        <button onClick={() => setI((n) => Math.min(CANDY_SLIDES.length - 1, n + 1))} disabled={i === CANDY_SLIDES.length - 1} style={btn(i === CANDY_SLIDES.length - 1)}>Next →</button>
      </div>
    </div>
  );
}

function btn(disabled: boolean) {
  return { padding: "8px 16px", borderRadius: 999, border: `1.5px solid ${LINE}`, background: disabled ? "#f1f5f9" : "#fff", color: disabled ? "#cbd5e1" : INK, fontWeight: 800, fontSize: 14, cursor: disabled ? "default" : "pointer" } as const;
}

function Board({ config }: { config: CandyConfig }) {
  const ref = useRef(null);
  const [won, setWon] = useState(false);
  return (
    <div>
      <div style={{ width: "100%", aspectRatio: "16/10", borderRadius: 16, overflow: "hidden", boxShadow: "0 10px 30px rgba(15,23,42,.16)", background: "#ffe9dd" }}>
        <CandyStage ref={ref} config={config} onWin={() => setWon(true)} />
      </div>
      {won ? <div style={{ marginTop: 10, textAlign: "center", fontWeight: 800, color: "#15803d" }}>✅ step solved</div> : null}
    </div>
  );
}

function App() {
  const [step, setStep] = useState(startStep);
  const t = TASKS[step];
  const beats = t.theory?.beats ?? [];
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "22px 20px 70px", fontFamily: "ui-rounded,system-ui,sans-serif", color: INK }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap", borderBottom: `2px solid ${INK}`, paddingBottom: 12 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "#c2410c" }}>Walkthrough · nothing writes anywhere</div>
          <h1 style={{ fontSize: 24, margin: "4px 0 0" }}>{(project as any).title}</h1>
          <p style={{ margin: "3px 0 0", color: SUB, fontSize: 14 }}>{(project as any).subtitle}</p>
        </div>
        <div style={{ fontSize: 13, color: SUB, fontWeight: 700 }}>step {step + 1} of {TASKS.length}</div>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "14px 0 18px" }}>
        {TASKS.map((x, i) => (
          <button key={x.id} onClick={() => setStep(i)}
            style={{ padding: "5px 11px", borderRadius: 999, border: `1.5px solid ${i === step ? "#c2410c" : LINE}`, background: i === step ? "#c2410c" : "#fff", color: i === step ? "#fff" : SUB, fontWeight: 800, fontSize: 12.5, cursor: "pointer" }}>
            {i + 1}. {x.title}
          </button>
        ))}
      </div>

      {step === 0 ? (
        <section style={{ marginBottom: 26 }}>
          <h2 style={{ fontSize: 15, color: SUB, textTransform: "uppercase", letterSpacing: ".1em", margin: "0 0 10px" }}>Story onboarding (shown before the lesson · skippable)</h2>
          <Story />
        </section>
      ) : null}

      <section style={{ marginBottom: 26 }}>
        <h2 style={{ fontSize: 15, color: SUB, textTransform: "uppercase", letterSpacing: ".1em", margin: "0 0 10px" }}>
          Teaching beats — {beats.length} slide{beats.length === 1 ? "" : "s"}
        </h2>
        {/* Same container contract as production (LabConceptsPanel): a DEFINITE
            height on a flex column, player as flex-1 min-h-0. Anything looser and
            the canvas collapses to 0 or the nav floats to the top. */}
        <div style={{ border: `1px solid ${LINE}`, borderRadius: 18, background: "#fff", padding: 14, height: 580, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <ConceptBeatsPlayer key={t.id} beats={beats} projectId={(project as any).id} taskId={t.id} showNarration={NARRATION} fill className="flex-1 min-h-0 w-full" />
        </div>
      </section>

      <section style={{ marginBottom: 26 }}>
        <h2 style={{ fontSize: 15, color: SUB, textTransform: "uppercase", letterSpacing: ".1em", margin: "0 0 10px" }}>
          💡 Tips tab (teacher-only · next to Notes / Console) — one line per slide
        </h2>
        <div style={{ background: "#fffdf7", border: `1px solid #f0e2c4`, borderRadius: 14, padding: "14px 18px" }}>
          <ol style={{ margin: 0, paddingLeft: 0, listStyle: "none", display: "grid", gap: 10 }}>
            {beats.map((b: any, i: number) => (
              <li key={i} style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 10, alignItems: "start" }}>
                <span style={{ width: 20, height: 20, borderRadius: 999, background: "#f4e2bf", color: "#8a6a2f", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 800 }}>{i + 1}</span>
                <span style={{ minWidth: 0 }}>
                  {b.say ? (
                    <span style={{ display: "block", fontSize: 13.5, lineHeight: 1.55, color: "#3a3320" }}>
                      <b style={{ color: "#b0864a" }}>Read aloud · </b>
                      <i>“{b.say}”</i>
                    </span>
                  ) : null}
                  <span style={{ display: "block", marginTop: b.say ? 4 : 0, fontSize: 13, lineHeight: 1.55, color: b.teacherNote ? (b.say ? "#6b6350" : "#3a3320") : "#c0392b" }}>
                    {b.teacherNote ? <>{b.say ? <b style={{ color: "#b0864a" }}>Then · </b> : null}{b.teacherNote}</> : "⚠ no teacherNote"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {t.stageConfig ? (
        <section style={{ marginBottom: 26 }}>
          <h2 style={{ fontSize: 15, color: SUB, textTransform: "uppercase", letterSpacing: ".1em", margin: "0 0 10px" }}>Playable board — try to break it</h2>
          <Board config={t.stageConfig as CandyConfig} />
          <p style={{ color: SUB, fontSize: 13, marginTop: 8 }}>
            Overfill check: a jar stops at the whole, and the total stops 3 past the target with a coach line.
          </p>
        </section>
      ) : null}

      <div style={{ display: "flex", gap: 10, justifyContent: "center", position: "sticky", bottom: 14 }}>
        <button onClick={() => setStep((n) => Math.max(0, n - 1))} disabled={step === 0} style={{ ...btn(step === 0), boxShadow: "0 4px 14px rgba(15,23,42,.14)" }}>← Previous step</button>
        <button onClick={() => setStep((n) => Math.min(TASKS.length - 1, n + 1))} disabled={step === TASKS.length - 1}
          style={{ padding: "10px 22px", borderRadius: 999, border: "none", background: step === TASKS.length - 1 ? "#e2e8f0" : "#c2410c", color: step === TASKS.length - 1 ? "#94a3b8" : "#fff", fontWeight: 900, fontSize: 15, cursor: step === TASKS.length - 1 ? "default" : "pointer", boxShadow: "0 4px 14px rgba(194,65,12,.3)" }}>
          Next step →
        </button>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
