/**
 * Standalone LOCAL preview harness for the maze board, the CRUMBS/gateCount
 * counter badge, and the L7/L8 vertical CLIMB view. Renders the REAL
 * <MazeStage> with real lesson configs and real assets — NO auth, NO Supabase,
 * NO API — so a visual change can be eyeballed locally before it ships.
 * Open at /preview-maze.html.
 *
 * Standing rule: every UI change is reviewed running locally, not just via
 * headless gates. Add boards below as needed.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { MazeStage } from "@/lib/blockly/stages/MazeStage";
import L6 from "@/data/projects/tiny-l6-variables.json";
import L7 from "@/data/projects/tiny-l7-nested.json";
import L8 from "@/data/projects/tiny-l8-combine.json";
import L3 from "@/data/projects/tiny-l3-loops.json";

type AnyTask = { id: string; title?: string; stageType?: string; stageConfig?: Record<string, unknown> };

const mazeBoards = (proj: unknown) =>
  ((proj as { tasks?: AnyTask[] }).tasks ?? []).filter(
    (t) => t.stageConfig && (t.stageConfig as { gridSize?: unknown }).gridSize != null,
  );

function Board({ label, cfg, narrow }: { label: string; cfg: Record<string, unknown>; narrow?: boolean }) {
  return (
    <div className="card">
      <p className="label">{label}</p>
      <div className={"panel" + (narrow ? " narrow" : "")}>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <MazeStage config={cfg as any} />
      </div>
    </div>
  );
}

function Section({ title, note, boards }: { title: string; note: string; boards: AnyTask[] }) {
  return (
    <section style={{ marginBottom: 32 }}>
      <h2 style={{ fontSize: 16, margin: "0 0 2px" }}>{title}</h2>
      <p className="sub">{note}</p>
      <div className="grid">
        {boards.map((t) => (
          <Board key={t.id} label={t.title ?? t.id} cfg={t.stageConfig as Record<string, unknown>} />
        ))}
      </div>
    </section>
  );
}

function App() {
  const l6 = mazeBoards(L6);
  return (
    <div className="wrap">
      <h1>ClassLab — maze / badge / climb preview (real MazeStage + real assets)</h1>
      <Section
        title="L6 · CRUMBS badge — panel-top, padded, single line, every gateCount board"
        note="The counter must sit pinned to the TOP-CENTRE of each panel with top padding, on ONE line (e.g. “🍞 CRUMBS 0 / 3 🔒”), never wrapping or overlapping cells — including the narrow panel (the case that used to stack “0 / 3”)."
        boards={l6}
      />
      {l6[0] && (
        <div className="grid" style={{ marginTop: -18, marginBottom: 32 }}>
          <Board label="L6 · narrow panel (wrap stress-test)" cfg={l6[0].stageConfig as Record<string, unknown>} narrow />
        </div>
      )}
      <Section
        title="L7 · Through the Leaves — top-down forest trail"
        note="Top-down forest levels: a dirt trail winds through dense trees to a wooden gate; pixel leaves on the trail; clear dashed grid."
        boards={mazeBoards(L7)}
      />
      <Section title="L3 · Loops (LIVE — Parts badge must now match panel-top)" note="The Parts tracker should sit in the SAME panel-top slot as CRUMBS." boards={mazeBoards(L3)} />
      <Section
        title="L8 · The Great Stairs — top-down mountainside trail + CRUMBS badge"
        note="Top-down mountainside: a stone trail winds up through boulders to a gate; the loop+count stretches show the panel-top CRUMBS badge."
        boards={mazeBoards(L8)}
      />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
