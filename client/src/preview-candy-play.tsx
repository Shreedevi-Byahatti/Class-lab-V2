/**
 * Playable harness for EVERY candy board, wired with the REAL stageConfigs from
 * candy-shop-combos.json. Exists because the "a different way" step shipped with
 * its forcing rule switched off and only playing found it.
 */
import "./fonts-self-hosted.css"; import "./fonts-noto-emoji.css"; import "./index.css";
import { useRef } from "react"; import { createRoot } from "react-dom/client";
import { CandyStage } from "@/lib/blockly/stages/CandyStage";
import lesson from "@/data/projects/candy-shop-combos.json";

const boards = (lesson as any).tasks.filter((t: any) => t.stageConfig).map((t: any) => ({ id: t.id, cfg: t.stageConfig }));
function B({ t, c }: { t: string; c: any }) {
  const r = useRef(null);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ color: "#fff", fontSize: 12, fontWeight: 800, margin: "6px 0" }}>{t}</div>
      <div style={{ width: 900, height: 560, overflow: "hidden", borderRadius: 10 }}><CandyStage ref={r} config={c} /></div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 14, background: "#111" }}>
    {boards.map((b: any) => <B key={b.id} t={`${b.id} — ${JSON.stringify(b.cfg)}`} c={b.cfg} />)}
  </div>
);
