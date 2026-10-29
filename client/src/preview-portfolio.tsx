/**
 * LOCAL preview of the portfolio renderers (PieceView, WallView) with pieces
 * made by the REAL freezers from the real lesson files. No network, no store.
 * Open /preview-portfolio.html (?theme=light|dark|vibe).
 *
 * The .sd-root role tokens come from styles/studio-tokens.css (WP1) and the
 * primitives from styles/studio-kit.css; studioDashboard.css is page layout.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import "./styles/studio-tokens.css";
import "./styles/studio-kit.css";
import "./pages/studioDashboard.css";
import { createRoot } from "react-dom/client";
import robo from "./data/projects/robo-big-day-out.json";
import agent from "./data/projects/agent-l10-handover.json";
import registry from "./data/concepts/registry.json";
import { freezeMazeRun, freezeSheet, projectSheetForPublic } from "./lib/portfolio/freeze";
import type { FrozenPiece, PortfolioMarker } from "./lib/portfolio/types";
import { PieceView } from "./components/portfolio/PieceView";
import { WallView } from "./components/portfolio/WallView";
import { useState } from "react";

const theme = new URLSearchParams(location.search).get("theme");
if (theme) document.documentElement.setAttribute("data-theme", theme);

const title = (id: string) => (registry as { concepts: { id: string; title: string }[] }).concepts.find((c) => c.id === id)?.title;
const NOW = "2026-10-29T12:00:00.000Z";
// A real-shaped Blockly save for the last level only: Robo keeps one shared canvas.
const lastLevel = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "controls_repeat_ext", inputs: {
  TIMES: { shadow: { type: "math_number" } },
  DO: { block: { type: "controls_if", inputs: { IF0: { block: { type: "sensor_path_clear" } }, DO0: { block: { type: "movement_right", next: { block: { type: "movement_up" } } } } } } },
} } } }] } };
const roboIds = (robo as { tasks: { id: string }[] }).tasks.map((t) => t.id);
const agentIds = (agent as { tasks: { id: string }[] }).tasks.map((t) => t.id);
const maze = freezeMazeRun(robo as never, (robo as { portfolio: PortfolioMarker }).portfolio, roboIds, { "big-party": lastLevel }, NOW, title) as FrozenPiece;
const sheet = freezeSheet(agent as never, (agent as { portfolio: PortfolioMarker }).portfolio, agentIds, {
  For: "my gran Asha", Job: "Tells her if she needs an umbrella on Sunday", "Not doing": "It never books anything",
  Steps: "Reads the forecast, checks for rain, sends one line", "Always asks": "Before it shares anything",
  "When wrong": "It says it is not sure",
}, NOW, title) as FrozenPiece;

function Teacher() {
  const [hidden, setHidden] = useState<string[]>([]);
  return (
    <PieceView piece={sheet} audience="teacher" hiddenFields={hidden}
      onToggleHide={(l) => setHidden((h) => (h.includes(l) ? h.filter((x) => x !== l) : [...h, l]))} />
  );
}

function App() {
  const pub = sheet.kind === "sheet" ? projectSheetForPublic(sheet, ["Not doing"]) : sheet;
  return (
    <div className="sd-root">
      <div className="sd-wrap" style={{ display: "grid", gap: 32 }}>
        <span className="pf-demo-tag">Preview · fixtures from the real freezers</span>
        <section>
          <h2 style={{ color: "var(--text-display)" }}>Teacher review card (sheet)</h2>
          <Teacher />
        </section>
        <section>
          <h2 style={{ color: "var(--text-display)" }}>Public wall</h2>
          <WallView mode="public" wall={{
            wallName: "Brave Otter", avatarId: null, theme: null,
            pieces: [
              { projectId: "robo-big-day-out", title: "Robo's Big Day", lessonTitle: maze.lessonTitle, kind: maze.kind, caption: "I used a loop so Robo could climb the whole hill", madeIn: "2026-10", wallNote: "You found the loop on your own!", frozen: maze },
              { projectId: "agent-l10-handover", title: "My Agent Card", lessonTitle: sheet.lessonTitle, kind: sheet.kind, caption: "My helper tells my gran about rain", madeIn: "2026-10", wallNote: null, frozen: pub },
            ],
          }} pieceHref={(id) => `#${id}`} />
        </section>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
