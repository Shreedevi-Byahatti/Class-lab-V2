/**
 * Local preview: EVERY Lesson 1 learning slide, today vs the better picture layer (2026-11-12). Each slide is
 * played by the REAL slide player (ConceptBeatsPlayer, play look) on the real lesson panel. "Today" is the beat
 * straight from the lesson JSON; "Better" is the SAME beat (its title, line, reveal) with its picture swapped
 * for the one in DoodleM8L1Better.tsx. The app's registry is not changed: the better pictures are registered
 * here only, under "better:<key>".
 *   /preview-learn.html            ?screen=big|mid|laptop   ?slide=<n>
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useEffect, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { QuizLookContext } from "@/components/concepts/quizLook";
import { ALL_DIAGRAMS } from "@/components/concepts/diagramRegistry";
import { M8L1_TODAY_PICTURES } from "@/components/concepts/DoodleM8L1Diagrams";
import l1 from "./data/projects/doodle-l1-meet-ai.json";

// the lesson now draws the better pictures (diagramRegistry); TODAY's are kept here, for this page only
for (const [k, v] of Object.entries(M8L1_TODAY_PICTURES)) (ALL_DIAGRAMS as Record<string, unknown>)[`today:${k}`] = v;

type Beat = Record<string, unknown> & { explainer?: Record<string, unknown> };
type Task = { id: string; title: string; theory?: { beats?: Beat[] } };
// today's picture for a lesson key: the old component, or the old live picture the better one replaced
const todayKey = (d: string) => d === "m8l1-its-examples" ? "doodle-l1-cards:ink" : d === "m8l1-look-closely" ? "doodle-l1-says:doodle-l4-tricks/trick-upside-down" : `today:${d}`;
// every learning slide with a picture, in lesson order
const SLIDES = (l1 as { tasks: Task[] }).tasks.flatMap((t) => (t.theory?.beats ?? [])
  .filter((b) => b.type === "concept" && typeof b.explainer?.diagram === "string")
  .map((b) => ({ step: t.title, beat: b, key: todayKey(b.explainer!.diagram as string) })))
  .map((s, i) => ({ ...s, n: String(i + 1) }));

const params = new URLSearchParams(location.search);
const SCREENS = { big: { label: "1920 × 907", w: 1227, h: 690 + 64 }, mid: { label: "1470 × 695", w: 850, h: 478 + 64 }, laptop: { label: "1194 × 834", w: 814, h: 611 + 64 } } as const;
type Screen = keyof typeof SCREENS;
const screen: Screen = (params.get("screen") as Screen) in SCREENS ? (params.get("screen") as Screen) : "mid";
const W = SCREENS[screen].w, H = SCREENS[screen].h;
const only = params.get("slide");

function useFit(cols: number) {
  const calc = () => Math.min(1, (window.innerWidth - 48 - (cols - 1) * 24) / cols / W);
  const [fit, setFit] = useState(calc);
  useEffect(() => { const on = () => setFit(calc()); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); });
  return fit;
}

function Panel({ beat, label, fit, k }: { beat: Beat; label: string; fit: number; k: string }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <header style={{ font: "800 16px system-ui", color: "#334155" }}>{label}</header>
      <div style={{ width: W * fit, height: H * fit }}>
        <div style={{ position: "relative", width: W, height: H, transform: fit < 1 ? `scale(${fit})` : undefined, transformOrigin: "top left", background: "var(--lc-stage)", border: "1px solid #e2e8f0", borderRadius: 16, overflow: "hidden" }}>
          <QuizLookContext.Provider value="play">
            <ConceptBeatsPlayer beats={[beat as never]} projectId={`preview-learn-${k}`} taskId={`learn-${k}`} fill className="h-full w-full" />
          </QuizLookContext.Provider>
        </div>
      </div>
    </section>
  );
}

function App() {
  const fit = useFit(2);
  const pick: CSSProperties = { font: "700 14px system-ui", color: "#334155", padding: "4px 8px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff" };
  const go = (k: string, v: string) => { const p = new URLSearchParams(location.search); if (v) p.set(k, v); else p.delete(k); location.search = `?${p}`; };
  return (
    <>
      <nav style={{ position: "sticky", top: 0, zIndex: 50, background: "#eef0f6", padding: "10px 24px", display: "flex", gap: 16, alignItems: "center", borderBottom: "1px solid #dfe3ee", font: "800 14px system-ui", color: "#1e1b4b" }}>
        Screen <select style={pick} value={screen} onChange={(e) => go("screen", e.target.value)}>{(Object.keys(SCREENS) as Screen[]).map((s) => <option key={s} value={s}>{SCREENS[s].label}</option>)}</select>
        Slide <select style={pick} value={only ?? ""} onChange={(e) => go("slide", e.target.value)}><option value="">all {SLIDES.length}</option>{SLIDES.map((s) => <option key={s.n} value={s.n}>{s.n}. {String(s.beat.explainer?.term ?? "")}</option>)}</select>
        <span style={{ fontWeight: 500, color: "#64748b" }}>lesson panel {W} × {H - 64}{fit < 1 ? `, shown at ${Math.round(fit * 100)}%` : ""}</span>
      </nav>
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 40 }}>
        {SLIDES.filter((s) => !only || s.n === only).map((s) => {
          const today = { ...s.beat, explainer: { ...s.beat.explainer, diagram: s.key } };
          return (
            <div key={s.n} data-slide={s.n} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <h2 style={{ margin: 0, font: "800 18px system-ui", color: "#1e1b4b" }}>{s.n}. {String(s.beat.explainer?.term ?? "")} <span style={{ font: "500 14px system-ui", color: "#64748b" }}>· step: {s.step}</span></h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
                <Panel beat={today} label="Today" fit={fit} k={`${s.n}-today`} />
                <Panel beat={s.beat} label="Better picture layer (the lesson now)" fit={fit} k={`${s.n}-next`} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
