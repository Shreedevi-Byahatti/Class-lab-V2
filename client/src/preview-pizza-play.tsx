/**
 * Playable harness for EVERY pizza scene, wired with the REAL stageConfigs from
 * pizza-fractions.json — so what is clicked here is what a child clicks.
 * Added after a forcing bug shipped in the candy lesson that only playing found.
 */
import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useRef } from "react"; import { createRoot } from "react-dom/client";
import { PizzaStage } from "@/lib/blockly/stages/PizzaStage";
import lesson from "@/data/projects/pizza-fractions.json";

const boards = (lesson as any).tasks
  .filter((t: any) => t.stageConfig)
  .map((t: any) => ({ id: t.id, cfg: t.stageConfig }))
  // interactive scenes first: they are where a forcing bug hides
  .sort((a: any, b: any) => (a.cfg.scene === 'slicing' ? 1 : 0) - (b.cfg.scene === 'slicing' ? 1 : 0));

function B({ t, c }: { t: string; c: any }) {
  const r = useRef(null);
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ color: "#fff", fontSize: 12, fontWeight: 800, margin: "8px 0 6px" }}>{t}</div>
      <div style={{ width: 900, height: 560, overflow: "hidden", borderRadius: 10 }}>
        <PizzaStage ref={r} config={c} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 16, background: "#111", minHeight: "100vh" }}>
    {boards.map((b: any) => <B key={b.id} t={`${b.id} — ${JSON.stringify(b.cfg).slice(0, 90)}`} c={b.cfg} />)}
  </div>
);
