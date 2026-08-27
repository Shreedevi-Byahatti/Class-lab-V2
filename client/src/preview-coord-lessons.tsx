import "./fonts-self-hosted.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { CoordStage } from "@/lib/blockly/stages/CoordStage";
import g5 from "@/data/projects/coord-city-g5.json";
import g6 from "@/data/projects/coord-city-g6.json";

/* Local, DB-free walkthrough of BOTH coordinate lessons. Each task renders the
 * REAL concept board (ConceptBeatsPlayer — page the beats with ‹ ›) plus, for
 * coord steps, the REAL interactive game (CoordStage). No room/student/prod. */
/* eslint-disable @typescript-eslint/no-explicit-any */

const CAT: Record<string, { label: string; bg: string }> = {
  story: { label: "Story", bg: "#eef2ff" },
  guided: { label: "Guided", bg: "#eef2ff" },
  practice: { label: "Practice", bg: "#fef3c7" },
  checkpoint: { label: "Quiz", bg: "#fae8ff" },
  create: { label: "Create", bg: "#ecfeff" },
  celebrate: { label: "Celebrate", bg: "#fff7ed" },
};

function TaskCard({ pid, task, i }: { pid: string; task: any; i: number }) {
  const ref = useRef(null);
  const beats = task.theory?.beats ?? [];
  const isCoord = task.stageType === "coord" && task.stageConfig;
  const cat = CAT[task.stepType] ?? { label: task.stepType, bg: "#f1f5f9" };
  return (
    <div style={{ background: "#fff", borderRadius: 16, boxShadow: "0 8px 24px rgba(0,0,0,.10)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "10px 14px", background: cat.bg, display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0" }}>
        <span style={{ fontSize: 13, fontWeight: 900, color: "#1e293b", background: "#fff", borderRadius: 999, padding: "2px 9px" }}>{i + 1}</span>
        <span style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", flex: 1 }}>{task.title}</span>
        <span style={{ fontSize: 11, fontWeight: 800, color: "#475569" }}>{cat.label} · {task.estimatedMinutes}m</span>
      </div>
      <div style={{ width: "100%", background: "#f8fafc", padding: 12 }}>
        {beats.length > 0
          ? <div style={{ width: "100%", height: 460, display: "flex", flexDirection: "column", background: "#fff", borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0" }}>
              <ConceptBeatsPlayer beats={beats as any} projectId={pid} taskId={task.id} fill immersive showNarration finishLabel="↺ start" />
            </div>
          : <div style={{ display: "grid", placeItems: "center", height: 120, color: "#94a3b8", fontSize: 13 }}>no theory beats</div>}
      </div>
      {isCoord && (
        <div style={{ padding: 10, borderTop: "1px dashed #cbd5e1" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#0d9488", marginBottom: 5 }}>▶ interactive · {task.stageConfig.mode} · {task.stageConfig.quadrants === 4 ? "four quadrants" : "first quadrant"}</div>
          <div style={{ position: "relative", width: "100%", aspectRatio: "620 / 400", borderRadius: 10, overflow: "hidden", boxShadow: "0 4px 14px rgba(0,0,0,.2)", background: "#fff" }}>
            <CoordStage ref={ref} config={task.stageConfig as any} />
          </div>
        </div>
      )}
    </div>
  );
}

function Lesson({ project, accent }: { project: any; accent: string }) {
  return (
    <section style={{ marginBottom: 40 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 14, borderLeft: `5px solid ${accent}`, paddingLeft: 12 }}>
        <h2 style={{ fontSize: 22, color: "#f1f5f9", margin: 0 }}>{project.title}</h2>
        <span style={{ fontSize: 14, color: "#94a3b8" }}>Grade {project.ageBand} · {project.estimatedMinutes} min · {project.tasks.length} steps · id <code style={{ color: accent }}>{project.id}</code></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(400px, 1fr))", gap: 18 }}>
        {project.tasks.map((t: any, i: number) => <TaskCard key={t.id} pid={project.id} task={t} i={i} />)}
      </div>
    </section>
  );
}

function App() {
  return (
    <div style={{ padding: 26, fontFamily: "Inter, system-ui, sans-serif", background: "#0f172a", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 20, color: "#f8fafc", margin: "0 0 4px" }}>Coordinate Geometry — local walkthrough (G5 + G6)</h1>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 22 }}>Every step of both lessons, rendered from the lesson JSON. Page each concept board with the ‹ › arrows; tap the interactive grid to plot. No room / student / prod data.</div>
      <Lesson project={g5} accent="#38bdf8" />
      <Lesson project={g6} accent="#f59e0b" />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
