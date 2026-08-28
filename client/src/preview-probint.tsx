/** Standalone LOCAL preview of the G7 probability hands-on panels.
 *  Dev scaffolding only. The full beat harness (preview-beats) renders these
 *  too, but a 4,400px page is awkward to drive and to screenshot; these are the
 *  three panels on their own, at the size the deck gives them. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { PROBABILITY_INTERACTIONS } from "@/components/concepts/ProbabilityInteractions";

const noop = () => {};

function Panel({ title, id }: { title: string; id: string }) {
  const C = PROBABILITY_INTERACTIONS[id];
  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: 12, boxShadow: "0 6px 18px rgba(30,41,59,.12)" }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#475069", marginBottom: 8 }}>{title}</div>
      <div style={{ width: 560, height: 400, borderRadius: 12, overflow: "hidden", background: "#f8fafc" }}>
        <C onDone={noop} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#eef1f6", display: "flex", flexDirection: "column", gap: 20 }}>
      <h1 style={{ fontSize: 18, color: "#1e293b" }}>G7 probability — the hands-on beats</h1>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <Panel title="prob-evidence-line — place each company's 1,000 plays, then the honest band" id="prob-evidence-line" />
        <Panel title="prob-scale-drag — where does this belong on 0 to 1?" id="prob-scale-drag" />
        <Panel title="prob-count-sectors — tap the sectors that win" id="prob-count-sectors" />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
