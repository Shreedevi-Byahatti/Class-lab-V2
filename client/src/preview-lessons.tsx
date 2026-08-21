import "./index.css";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { BridgeGameScene } from "@/lib/blockly/stages/BridgeGame";
import L1 from "@/data/projects/bridge-planks.json";
import L2 from "@/data/projects/bridge-builder.json";

/* Local, DB-free walkthrough of both Grade-4 lessons. Each task renders the REAL
 * concept board (ConceptBeatsPlayer, page the beats with ‹ ›) plus, for bridge
 * steps, the REAL interactive game (BridgeGameScene). No room/student/prod. */

const CAT: Record<string, { label: string; bg: string }> = {
  teach: { label: "Learn / Story", bg: "#eef2ff" },
  bridge: { label: "Bridge game", bg: "#ecfdf5" },
  guided: { label: "Guided", bg: "#eef2ff" },
  practice: { label: "Practice", bg: "#fef3c7" },
  checkpoint: { label: "Quiz", bg: "#fae8ff" },
  celebrate: { label: "Celebrate", bg: "#fff7ed" },
  unplugged: { label: "Unplugged", bg: "#f0fdf4" },
};

function TaskCard({ pid, task, i }: { pid: string; task: any; i: number }) {
  const beats = task.theory?.beats ?? [];
  const isBridge = task.stageType === "bridge" && task.stageConfig;
  const cat = CAT[task.stageType] ?? CAT[task.stepType] ?? { label: task.stageType, bg: "#f1f5f9" };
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
          : <div style={{ display: "grid", placeItems: "center", height: 200, color: "#94a3b8", fontSize: 13 }}>no theory beats</div>}
      </div>
      {isBridge && (
        <div style={{ padding: 10, borderTop: "1px dashed #cbd5e1" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#059669", marginBottom: 5 }}>▶ interactive · scene: {task.stageConfig.scene} {JSON.stringify(task.stageConfig).replace(/[{}"]/g, "").replace("scene:" + task.stageConfig.scene, "").replace(/,+/g, " ").trim()}</div>
          <div style={{ width: "100%", aspectRatio: "1200 / 726", borderRadius: 10, overflow: "hidden", boxShadow: "0 4px 14px rgba(0,0,0,.2)" }}>
            <BridgeGameScene {...(task.stageConfig as any)} sound={false} />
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
        <span style={{ fontSize: 14, color: "#94a3b8" }}>{project.estimatedMinutes} min · {project.tasks.length} steps · id <code style={{ color: accent }}>{project.id}</code></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 18 }}>
        {project.tasks.map((t: any, i: number) => <TaskCard key={t.id} pid={project.id} task={t} i={i} />)}
      </div>
    </section>
  );
}

function App() {
  return (
    <div style={{ padding: 26, fontFamily: "Inter, system-ui, sans-serif", background: "#0f172a", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 20, color: "#f8fafc", margin: "0 0 4px" }}>Grade-4 Fractions — both lessons (local walkthrough)</h1>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 22 }}>Every step of both lessons, rendered from the lesson JSON. Page each board with the ‹ › arrows; bridge steps play below. No room / student / prod data.</div>
      <Lesson project={L1} accent="#f59e0b" />
      <Lesson project={L2} accent="#22c55e" />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
