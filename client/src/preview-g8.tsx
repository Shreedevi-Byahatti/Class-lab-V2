/**
 * Standalone LOCAL walkthrough of the WHOLE G8 lesson, in lesson order.
 *   open /preview-g8.html
 *
 * One column, eleven steps: each step renders the REAL concept board
 * (ConceptBeatsPlayer — page the slides with ‹ ›, answer the questions, run the
 * hands-on panels) and, on the-lab, the REAL interactive Lab board, playable to
 * its win. Narration stays OFF to match production (stepFocus lessons never
 * render `say`). No auth, no DB, no API, no prod data.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { LinearStage, type LinearConfig } from "@/lib/blockly/stages/LinearStage";
import type { MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import lesson from "@/data/projects/linear-plans-g8.json";

/* eslint-disable @typescript-eslint/no-explicit-any */

/* the REAL sidebar map (SproutSidebar STEP_META), so this page reads like the app */
const STEP_LABEL: Record<string, string> = {
  story: "Story", teach: "Learn", guided: "Learn it", checkpoint: "Quiz", practice: "Puzzle",
  create: "Make your own", celebrate: "Celebrate", unplugged: "Unplugged",
};

function LabBoard({ config }: { config: LinearConfig }) {
  const ref = useRef<MazeStageRef | null>(null);
  const [won, setWon] = useState(false);
  return (
    <div style={{ padding: "12px 14px", borderTop: "1px dashed #cbd5e1", background: "#f8fafc" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 900, color: "#4f46e5" }}>▶ THE BOARD · play it to the win</span>
        <span data-testid="walk-win" style={{ fontSize: 12, fontWeight: 800, color: won ? "#16a34a" : "#94a3b8" }}>{won ? "WIN ✓" : "not won yet"}</span>
        <button type="button" onClick={() => { ref.current?.reset(); setWon(false); }} style={{ fontSize: 12, padding: "3px 10px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>reset</button>
      </div>
      <div style={{ position: "relative", width: "100%", aspectRatio: "1200 / 720", borderRadius: 12, overflow: "hidden", boxShadow: "0 4px 14px rgba(0,0,0,.15)" }}>
        <LinearStage ref={ref} config={config} onWin={() => setWon(true)} />
      </div>
    </div>
  );
}

function Step({ task, i }: { task: any; i: number }) {
  const beats = task.theory?.beats ?? [];
  return (
    <div id={task.id} style={{ background: "#fff", borderRadius: 16, boxShadow: "0 8px 24px rgba(0,0,0,.10)", overflow: "hidden", marginBottom: 26 }}>
      <div style={{ padding: "12px 16px", background: "#eef2ff", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid #e2e8f0" }}>
        <span style={{ fontSize: 13, fontWeight: 900, color: "#1e293b", background: "#fff", borderRadius: 999, padding: "2px 10px" }}>Step {i + 1} of 11</span>
        <span style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", flex: 1 }}>{task.title}</span>
        <span style={{ fontSize: 12, fontWeight: 800, color: "#475569" }}>{STEP_LABEL[task.stepType] ?? task.stepType} · {task.estimatedMinutes} min · {beats.length} slides</span>
      </div>
      <div style={{ padding: 14, background: "#f8fafc" }}>
        <div style={{ width: "100%", height: 500, display: "flex", flexDirection: "column", background: "#fff", borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0" }}>
          <ConceptBeatsPlayer beats={beats} projectId={(lesson as any).id} taskId={task.id} fill immersive density={(lesson as any).slideLayout === "filled" ? "filled" : undefined} finishLabel="↺ start over" />
        </div>
      </div>
      {task.stageType === "linear" && task.stageConfig && <LabBoard config={task.stageConfig as LinearConfig} />}
    </div>
  );
}

function App() {
  const tasks = (lesson as any).tasks;
  return (
    <div style={{ fontFamily: "Inter, system-ui, sans-serif", background: "#0f172a", minHeight: "100vh", padding: "26px 0" }}>
      <div style={{ maxWidth: 920, margin: "0 auto", padding: "0 18px" }}>
        <h1 style={{ fontSize: 22, color: "#f8fafc", margin: "0 0 4px" }}>{(lesson as any).title}</h1>
        <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10 }}>
          Grade {(lesson as any).ageBand} · {(lesson as any).estimatedMinutes} min · 11 steps — the whole lesson, in order, exactly as the lesson JSON ships it.
          Page slides with ‹ ›, answer the questions, run the hands-on panels, and play the Lab board on step 5. Locked predictions are never marked; that is the design.
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 22 }}>
          {tasks.map((t: any, i: number) => (
            <a key={t.id} href={`#${t.id}`} style={{ fontSize: 12, fontWeight: 800, color: "#c7d2fe", textDecoration: "none", background: "#1e293b", borderRadius: 999, padding: "4px 12px" }}>{i + 1} · {t.title}</a>
          ))}
        </div>
        {tasks.map((t: any, i: number) => <Step key={t.id} task={t} i={i} />)}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
