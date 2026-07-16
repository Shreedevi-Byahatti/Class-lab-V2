/**
 * Standalone LOCAL preview for concept SCENES (the ConceptBeats right-rail cards).
 * Renders the real TINY_SCENES components, no auth/DB. Open /preview-scenes.html.
 * Currently pointed at Lesson 9's concept scenes to verify the forks show the
 * right DIRECTION (move right), the right COUNT (6), and rooftop wording.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { TINY_SCENES } from "@/components/concepts/scenes/tinyScenes";

// L9 concept scenes in lesson order, with what each MUST show
const L9_SCENES: { key: string; must: string }[] = [
  { key: "l9-powers", must: "Unplugged toolkit: loop/count/sneak/nest (NO dodge), rooftop wording" },
  { key: "loops-stack", must: "Leg 1 concept: one loop repeats one thing" },
  { key: "l9-loop-your-turn", must: "Leg 1 demo: Repeat 6 + ➡️ Move right (NOT up/4)" },
  { key: "l9-cross-count", must: "Leg 2 concept: count 6 crumbs → repeat 6 + ➡️ Move right" },
  { key: "l9-cross-your-turn", must: "Leg 2 demo: repeat 6, ➡️ Move right, Box 6/6, Fill it to 6" },
  { key: "l8-dec-look", must: "Leg 3 concept: is the OWL looking? (owl, not cat)" },
  { key: "l8-dec-ifelse", must: "Leg 3 demo: IF owl looking hold still, else move right" },
  { key: "loop-inside-loop", must: "Leg 4 concept: a loop inside a loop" },
  { key: "l9-two-loops", must: "Leg 4 demo: Repeat 2[Repeat 3 up], move right — CHIMNEY STACKS wording" },
  { key: "last-stretch", must: "Leg 6 story: DAWN rooftop (not moon/night garden)" },
];

function Cell({ sceneKey, must }: { sceneKey: string; must: string }) {
  const Scene = TINY_SCENES[sceneKey];
  return (
    <div className="cell">
      <p className="lbl">{sceneKey}</p>
      <p style={{ fontSize: 11, color: "#8a8f98", margin: "0 0 6px" }}>{must}</p>
      <div className="card">{Scene ? <Scene /> : <div style={{ padding: 16, color: "#b00" }}>missing: {sceneKey}</div>}</div>
    </div>
  );
}

function App() {
  return (
    <div className="wrap">
      <h1>ClassLab — Lesson 9 concept scenes (forked: move-right, count 6, rooftop)</h1>
      <p className="sub">Each card must match its board: right direction, count 6, owl (not cat), chimney stacks (not stairs), dawn (not night).</p>
      {L9_SCENES.map((s) => (
        <div className="row" key={s.key} style={{ gridTemplateColumns: "1fr" }}>
          <Cell sceneKey={s.key} must={s.must} />
        </div>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
