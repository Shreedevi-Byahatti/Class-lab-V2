/**
 * Standalone LOCAL preview of the trainer bench (no auth/DB/API).
 * Open /preview-trainer.html?step=read-the-wall to drive ONE step's real
 * stageConfig straight out of blip-l1-hatch.json — the same gates, packs and
 * star bars the lesson ships. `?step=` takes any trainer task id; the picker
 * across the top lists them.
 *
 * Why this exists: verifying a gate or a star used to mean walking eight steps
 * of the lesson in a browser first, which made every check slow enough to skip.
 * Authoring L2-L9 will lean on this.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { TrainerScene } from "@/lib/blockly/stages/TrainerStage";
import type { TrainerConfig } from "@/lib/blockly/stages/TrainerStage";
import project from "@/data/projects/blip-l1-hatch.json";

const steps = (project.tasks as Array<Record<string, unknown>>)
  .filter((t) => t.stageType === "trainer")
  .map((t) => ({ id: t.id as string, title: t.title as string, config: t.stageConfig as unknown as TrainerConfig }));

const want = new URLSearchParams(location.search).get("step");
const step = steps.find((s) => s.id === want) ?? steps[0];

function App() {
  return (
    <div style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", background: "#faf8ff" }}>
      <div style={{ display: "flex", gap: 8, padding: "8px 12px", flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid #e7e0f5" }}>
        <strong style={{ fontSize: 13 }}>Trainer bench:</strong>
        {steps.map((s) => (
          <a
            key={s.id}
            href={`?step=${s.id}`}
            style={{
              fontSize: 12, fontWeight: 800, textDecoration: "none", padding: "4px 10px", borderRadius: 999,
              background: s.id === step.id ? "#8839ef" : "#f1ecfb", color: s.id === step.id ? "#fff" : "#6b6478",
            }}
          >{s.title}</a>
        ))}
        <code style={{ fontSize: 11, color: "#6b6478", marginLeft: "auto" }}>{JSON.stringify(step.config.gates ?? {})}</code>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: 12 }}>
        <TrainerScene
          key={step.id}
          config={{ ...step.config, blipName: "Bolt" }}
          onWin={() => console.log("WIN", step.id)}
          onAdvance={() => console.log("ADVANCE", step.id)}
        />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
