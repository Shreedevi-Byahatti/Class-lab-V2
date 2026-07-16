/**
 * Standalone LOCAL preview for concept SCENES (the ConceptBeats right-rail
 * cards). Renders the real TINY_SCENES components — NO auth, NO Supabase, NO
 * API — so a scene change can be eyeballed before it ships. Dev-only, not
 * bundled into the app. Open at /preview-scenes.html.
 *
 * Used to verify the Lesson-8 fork: L8 must show OWL (not L5's cat) and a loop
 * that BOTH steps and counts (combine 2), while L3/L5 keep their originals.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { TINY_SCENES } from "@/components/concepts/scenes/tinyScenes";

const PAIRS: { title: string; l8: string; orig: string; origLabel: string }[] = [
  { title: "Stretch A · your turn (loop the step AND the count)", l8: "l8-count-your-turn", orig: "count-your-turn", origLabel: "L3 original (count-your-turn)" },
  { title: "Stretch A longer · count crumbs, then loop both", l8: "l8-loops-count", orig: "loops-count", origLabel: "L3 original (loops-count)" },
  { title: "Stretch C · sense: is the OWL looking?", l8: "l8-dec-look", orig: "dec-look", origLabel: "L5 original (dec-look — cat)" },
  { title: "Stretch C · IF owl looking → hold still, else move", l8: "l8-dec-ifelse", orig: "dec-ifelse", origLabel: "L5 original (dec-ifelse — cat)" },
];

function Cell({ label, sceneKey }: { label: string; sceneKey: string }) {
  const Scene = TINY_SCENES[sceneKey];
  return (
    <div className="cell">
      <p className="lbl">{label}</p>
      <div className="card">{Scene ? <Scene /> : <div style={{ padding: 16, color: "#b00" }}>missing: {sceneKey}</div>}</div>
    </div>
  );
}

function App() {
  return (
    <div className="wrap">
      <h1>ClassLab — Lesson 8 concept-scene fork (owl guard + loop-that-counts)</h1>
      <p className="sub">LEFT = new L8 scene (must say owl / show the combine). RIGHT = the shared original L8 used to borrow (must stay untouched for L3/L5).</p>
      {PAIRS.map((p) => (
        <section key={p.l8} style={{ marginBottom: 8 }}>
          <p style={{ fontSize: 14, fontWeight: 700, margin: "0 0 8px" }}>{p.title}</p>
          <div className="row">
            <Cell label={`L8 NEW · ${p.l8}`} sceneKey={p.l8} />
            <Cell label={p.origLabel} sceneKey={p.orig} />
          </div>
        </section>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
