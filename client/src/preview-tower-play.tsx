/**
 * Playable harness for EVERY tower board, wired with the REAL stageConfigs from
 * maya-tower-crew.json. Companion to preview-pizza-play; both exist because a
 * forcing bug shipped in the candy lesson that only playing found.
 */
import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useRef } from "react"; import { createRoot } from "react-dom/client";
import { TowerStage, type TowerStageConfig } from "@/lib/blockly/stages/TowerStage";
import lesson from "@/data/projects/maya-tower-crew.json";

const boards = (lesson as any).tasks.filter((t: any) => t.stageConfig).map((t: any) => ({ id: t.id, cfg: t.stageConfig }));

function B({ t, c }: { t: string; c: TowerStageConfig }) {
  const ref = useRef(null);
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ color: "#fff", fontSize: 12, fontWeight: 800, margin: "6px 0" }}>{t}</div>
      <div style={{ width: 520, height: 800, overflow: "hidden", borderRadius: 10 }}>
        <TowerStage ref={ref} config={c} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 14, background: "#111", display: "flex", gap: 14, flexWrap: "wrap" }}>
    {boards.map((b: any) => <B key={b.id} t={`${b.id} — ${JSON.stringify(b.cfg)}`} c={b.cfg} />)}
  </div>
);
