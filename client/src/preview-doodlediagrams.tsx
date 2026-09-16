/** Every Teach the Machine diagram on one page, so they can be LOOKED at —
 *  the only way to know a picture teaches what it claims.
 *  Open /preview-doodlediagrams.html   (?cols=2 for a denser sweep) */
import { createRoot } from "react-dom/client";
import { DOODLE_DIAGRAMS } from "./components/concepts/DoodleDiagrams";
import { DOODLE_STORY_DIAGRAMS } from "./components/concepts/DoodleStoryDiagrams";
// ?only=story renders just the story/celebration set; default renders everything
const ALL = { ...DOODLE_DIAGRAMS, ...DOODLE_STORY_DIAGRAMS };
const ONLY = new URLSearchParams(location.search).get("only");
const SET: Record<string, React.ComponentType<{ projectId?: string }>> =
  ONLY === "story" ? DOODLE_STORY_DIAGRAMS : ONLY === "teach" ? DOODLE_DIAGRAMS : ALL;
import "./index.css";

const cols = Number(new URLSearchParams(location.search).get("cols") ?? 1);

function All() {
  const keys = Object.keys(SET);
  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif", background: "#f7f3ff", minHeight: "100%" }}>
      <h1 style={{ fontSize: 18, margin: "0 0 4px" }}>Teach the Machine diagrams — {keys.length}</h1>
      <p style={{ fontSize: 13, color: "#6b6786", margin: "0 0 20px" }}>Each is what a Grade 1-2 child sees above the explainer text.</p>
      <div id="grid" style={{ display: "grid", gap: 18, gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
        {keys.map((k) => {
          const Cmp = SET[k];
          return (
            <div key={k} data-diagram={k} style={{ background: "#fff", border: "1px solid #e3ddf2", borderRadius: 14, padding: 14 }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: "#7c3aed", marginBottom: 8 }}>{k}</div>
              <Cmp />
            </div>
          );
        })}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<All />);
