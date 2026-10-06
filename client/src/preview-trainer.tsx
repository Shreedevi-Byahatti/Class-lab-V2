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
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { TrainerScene } from "@/lib/blockly/stages/TrainerStage";
import type { TrainerConfig } from "@/lib/blockly/stages/TrainerStage";
import l1 from "@/data/projects/blip-l1-hatch.json";
import l2 from "@/data/projects/blip-l2-feed-it.json";
import l3 from "@/data/projects/blip-l3-train-test.json";
import l4 from "@/data/projects/blip-l4-new-eyes.json";
import l5 from "@/data/projects/blip-l5-break-it.json";
import l6 from "@/data/projects/blip-l6-unfair.json";
import l7 from "@/data/projects/blip-l7-ghosts.json";
import l8 from "@/data/projects/blip-l8-ghost-map.json";
import l9 from "@/data/projects/blip-l9-drop-day.json";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";

const LESSONS = [l1, l2, l3, l4, l5, l6, l7, l8, l9] as Array<{ id: string; title: string; tasks: Array<Record<string, unknown>> }>;
const wantLesson = new URLSearchParams(location.search).get("lesson") ?? "blip-l1-hatch";
const project = LESSONS.find((l) => l.id === wantLesson) ?? LESSONS[0];

const steps = project.tasks
  .filter((t) => t.stageType === "trainer")
  .map((t) => ({ id: t.id as string, title: t.title as string, config: t.stageConfig as unknown as TrainerConfig, goal: t.instructions as string | undefined, hints: t.hints as string[] | undefined }));

// The lesson's own beat interactions, shown at the size the beat canvas
// actually gives them in the workspace (measured: 1015x683 at a 1440x900
// window). A panel that looks fine in a snug preview box can still sit in the
// corner of the real full-bleed stage.
const STAGE = { w: 1015, h: 683 };
const INTERACTIONS = [
  { id: "blip-blorp-game", title: "beat · Teach Blorp" },
  { id: "blip-first-train", title: "beat · Wake Its Eye" },
  // Shipped panels, kept as the house baseline to compare a new one against.
  { id: "wc-pick-lane", title: "ref · wc-pick-lane" },
  { id: "pv-fill-tower", title: "ref · pv-fill-tower" },
];

const want = new URLSearchParams(location.search).get("step");
const interaction = INTERACTIONS.find((i) => i.id === want);
const step = steps.find((s) => s.id === want) ?? steps[0];

function App() {
  const [resetKey, setResetKey] = useState(0);
  return (
    <div style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", background: "#faf8ff" }}>
      <div style={{ display: "flex", gap: 6, padding: "6px 12px", flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid #f0ebfa" }}>
        <strong style={{ fontSize: 13 }}>Lesson:</strong>
        {LESSONS.map((l, i) => (
          <a key={l.id} href={`?lesson=${l.id}`} style={{
            fontSize: 12, fontWeight: 800, textDecoration: "none", padding: "3px 9px", borderRadius: 999,
            background: l.id === project.id ? "#1e293b" : "#eef1f7", color: l.id === project.id ? "#fff" : "#6b6478",
          }}>{`L${i + 1}`}</a>
        ))}
        <span style={{ fontSize: 12, fontWeight: 700, color: "#6b6478" }}>{project.title}</span>
      </div>
      <div style={{ display: "flex", gap: 8, padding: "8px 12px", flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid #e7e0f5" }}>
        <strong style={{ fontSize: 13 }}>Lab step:</strong>
        {[...steps, ...INTERACTIONS].map((s) => {
          const on = interaction ? s.id === interaction.id : s.id === step.id;
          return (
            <a
              key={s.id}
              href={`?lesson=${project.id}&step=${s.id}`}
              style={{
                fontSize: 12, fontWeight: 800, textDecoration: "none", padding: "4px 10px", borderRadius: 999,
                background: on ? "#8839ef" : "#f1ecfb", color: on ? "#fff" : "#6b6478",
              }}
            >{s.title}</a>
          );
        })}
        <code style={{ fontSize: 11, color: "#6b6478", marginLeft: "auto" }}>{interaction ? `stage ${STAGE.w}x${STAGE.h}` : JSON.stringify(step.config.gates ?? {})}</code>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: 12 }}>
        {interaction ? (
          <div style={{ width: STAGE.w, height: STAGE.h, margin: "0 auto", background: "#fff", border: "1px dashed #cbbdf0", borderRadius: 12 }}>
            {(() => {
              const C = LESSON_INTERACTIONS[interaction.id];
              return C ? <C onDone={() => console.log("DONE", interaction.id)} projectId="blip-l1-hatch" /> : <div>missing: {interaction.id}</div>;
            })()}
          </div>
        ) : (
          <TrainerScene
            key={`${step.id}:${resetKey}`}
            /* the workspace injects the step's own instructions and hints, so
             * the harness must too, or the 🎯 strip never shows here */
            config={{ ...step.config, blipName: "Bolt", goal: step.goal, hints: step.hints }}
            onWin={() => console.log("WIN", step.id)}
            onAdvance={() => console.log("ADVANCE", step.id)}
            /* AppLabPanel gives the real stage a reset that REMOUNTS the scene
             * (TrainerStage.tsx:1327). Without it here the ↺ never renders, so
             * this harness could not test the one recovery a child has after a
             * shift comes up short. */
            onStartOver={() => setResetKey((n) => n + 1)}
          />
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
