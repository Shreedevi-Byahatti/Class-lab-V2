/**
 * Standalone LOCAL preview of the World Cup lesson decks rendered through the
 * REAL ConceptBeatsPlayer in fill/classic mode — the exact production path,
 * including the fit-box measure + content scale, quiz gating and the V2.2
 * micro-interactions. Purpose: prove the short-viewport fix (field reports
 * "instruction text not visible" / "give it a try button not working") at the
 * testers' effective card heights. No auth, no DB, no AI calls.
 *
 *   open /preview-wc.html                 → every deck at h=284 (worst case)
 *   open /preview-wc.html?h=340           → custom panel height
 *   open /preview-wc.html?task=qualify    → one task's deck
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import project from "@/data/projects/world-cup-penalties.json";
import { installBlocklyLocale } from "@/lib/blockly/locale";

// Block figures (BlockBeat) need Blockly's message strings; the product path
// gets them via AppLabPanel's module scope, but this standalone QA entry must
// install them itself or controls_repeat_ext figures silently render empty.
installBlocklyLocale();

const params = new URLSearchParams(location.search);
const onlyTask = params.get("task");
const panelH = Number(params.get("h") ?? 284); // testers' worst-case card area
const panelW = Number(params.get("w") ?? 1200);

/* eslint-disable @typescript-eslint/no-explicit-any */
type Task = any;

function Deck({ task }: { task: Task }) {
  const [finished, setFinished] = useState(false);
  const beats = task.theory?.beats ?? [];
  if (!beats.length) return null;
  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ fontSize: 15, color: "#e6e6e6", borderTop: "1px solid #2a2f3a", paddingTop: 12 }}>
        {task.id} — “{task.title}” · {beats.length} beats {finished ? "· ✅ FINISHED" : ""}
      </h2>
      <div
        style={{
          width: panelW,
          height: panelH,
          maxWidth: "100%",
          margin: "0 auto",
          background: "#ffffff",
          borderRadius: 12,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <ConceptBeatsPlayer
          beats={beats}
          projectId={project.id}
          taskId={task.id}
          fill
          className="flex-1 min-h-0 w-full"
          onFinish={() => setFinished(true)}
          finishLabel="Finish →"
        />
      </div>
    </section>
  );
}

function App() {
  const tasks: Task[] = (project as Task).tasks.filter((t: Task) => !onlyTask || t.id === onlyTask);
  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 18 }}>
        World Cup Shootout — real ConceptBeatsPlayer at panel {panelW}×{panelH}px
      </h1>
      <p style={{ color: "#8a8f98", fontSize: 13 }}>
        This is the production fill/classic path (fit-box + content scale). If text or a try-it
        button is cut off here, it is cut off for the child. ?h= to change height, ?task= to focus.
      </p>
      {tasks.map((t) => (
        <Deck key={t.id} task={t} />
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
