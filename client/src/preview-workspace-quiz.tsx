/**
 * The REAL workspace quiz surface: mounts LabConceptsPanel itself (the fixed board,
 * the h2 heading, the nav strip, the teacher key) with the real `theory` from the
 * lesson JSON — the same content ProjectWorkspacePage feeds it for a teaching step.
 * The full page sits behind AuthGate and needs a Supabase session; this is the same
 * panel without the auth gate.
 *   ?id=<projectId>&i=<taskIndex>
 */
import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useState } from "react"; import { createRoot } from "react-dom/client";
import { LabConceptsPanel } from "@/components/workspace/LabConceptsPanel";
import candy from "@/data/projects/candy-shop-combos.json";
import tower from "@/data/projects/maya-tower-crew.json";
import pizza from "@/data/projects/pizza-fractions.json";

const P: Record<string, any> = { "candy-shop-combos": candy, "maya-tower-crew": tower, "pizza-fractions": pizza };
const q = new URLSearchParams(location.search);
const id = q.get("id") || "candy-shop-combos";
const proj = P[id];
const steps = proj.tasks.filter((t: any) => t.theory?.beats?.length);

function App() {
  const [i, setI] = useState(Math.min(Number(q.get("i") || 0), steps.length - 1));
  const t = steps[i];
  return (
    <div style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", background: "var(--ctp-base)" }}>
      <div style={{ padding: "6px 10px", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", background: "#111" }}>
        {Object.keys(P).map((k) => (
          <a key={k} href={`?id=${k}`} style={{ fontSize: 11, fontWeight: 800, padding: "3px 7px", borderRadius: 5, textDecoration: "none",
            background: k === id ? "#fff" : "rgba(255,255,255,.2)", color: k === id ? "#111" : "#fff" }}>{k}</a>
        ))}
        <span style={{ color: "#fff", fontSize: 11, marginLeft: 8 }}>step {i + 1}/{steps.length} · {t.id}</span>
        {steps.map((s: any, n: number) => (
          <button key={s.id} onClick={() => setI(n)} style={{ fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 4, border: 0,
            background: n === i ? "#f5a623" : "#333", color: n === i ? "#111" : "#ddd", cursor: "pointer" }}>{n + 1}</button>
        ))}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <LabConceptsPanel
          content={{ kind: "theory", theory: t.theory, conceptIds: t.conceptIds, introducesConcept: t.introducesConcept, projectId: id, taskId: t.id }}
          teacherKey={t.teacherKey}
          teacherKeyAllowed
          position={{ index: i, total: steps.length }}
          onPrev={() => setI((v) => Math.max(0, v - 1))}
          onNext={() => setI((v) => Math.min(steps.length - 1, v + 1))}
          onLetsTry={() => setI((v) => Math.min(steps.length - 1, v + 1))}
          finishLabel="Next →"
        />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
