/**
 * Local preview: the play celebrations (components/templates/Celebrate.tsx, 2026-11-13) on the REAL play tile
 * (TemplateTile) and the play tokens. Two moments to try, with sound:
 *   1. a quiz answer: tap the right one (pop + ring + dots + chime); a wrong one shakes, no sound
 *   2. a board finished: find all three triangles; the last one brings the green strip, the confetti and the run
 * A switch previews reduced motion (decoration off, colour + sound stay).
 *   /preview-celebrate.html
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { TemplateTile, type TileState } from "@/components/templates/parts";
import { DoneConfetti, DoneStrip, RightPop, SoundSwitch } from "@/components/templates/Celebrate";
import { Drawing } from "@/components/concepts/DoodleM8L1Better";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { playAllDone, playRightChime } from "@/lib/sfx";
import type { Doodle } from "@/lib/trainer/raster";

const d = (r: string) => packCardRef(r)!.doodle as Doodle;
const card: CSSProperties = { position: "relative", background: "var(--lc-stage, #faf9fe)", border: "1px solid #e6e3f0", borderRadius: 16, padding: "22px 24px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 18, overflow: "hidden", minHeight: 360 };
const Q = ({ children }: { children: ReactNode }) => <p style={{ margin: 0, font: "800 18px var(--font-sans, system-ui)", color: "var(--play-ink)", textAlign: "center" }}>{children}</p>;
const How = ({ children }: { children: ReactNode }) => <span style={{ fontSize: 12, fontWeight: 700, color: "#6D28D9", background: "#f3eefe", borderRadius: 999, padding: "2px 10px" }}>{children}</span>;

/* 1 · a quiz answer */
function QuizMoment() {
  const pics = useMemo(() => [
    { id: "a", shape: "circle", doodle: d("doodle-practice/practice-circle-4") },
    { id: "b", shape: "triangle", doodle: d("doodle-l1-teacher/l1teach-triangle-2") },
    { id: "c", shape: "circle", doodle: d("doodle-l1-teacher/l1teach-circle-1") },
  ], []);
  const [state, setState] = useState<Record<string, TileState>>({});
  const [fire, setFire] = useState(0);
  const tap = (id: string, right: boolean) => {
    if (right) { setState({ [id]: "right" }); setFire((f) => f + 1); playRightChime(); }
    else { setState({ [id]: "wrong" }); setTimeout(() => setState((s) => (s[id] === "wrong" ? {} : s)), 900); }
  };
  const done = Object.values(state).includes("right");
  return (
    <section style={card}>
      <How>tap an answer</How>
      <Q>Which one is a triangle?</Q>
      <div style={{ display: "flex", gap: 16 }}>
        {pics.map((p) => {
          const tile = <TemplateTile state={state[p.id] ?? (done ? "settled" : "idle")} label={`a ${p.shape} drawing`} disabled={done}
            picture={<Drawing doodle={p.doodle} size={88} label={`a ${p.shape}`} />} onClick={() => tap(p.id, p.shape === "triangle")} />;
          return <span key={p.id}>{p.shape === "triangle" ? <RightPop fire={fire}>{tile}</RightPop> : tile}</span>;
        })}
      </div>
      <div style={{ minHeight: 40 }}>{done ? <button type="button" onClick={() => { setState({}); }} style={btn}>Again</button> : <span style={{ fontSize: 13, color: "var(--play-muted)" }}>Try a wrong one too: it shakes, with no sound.</span>}</div>
    </section>
  );
}

/* 2 · a board finished: find all three triangles */
function BoardMoment() {
  const pics = useMemo(() => [
    { id: "1", shape: "triangle", doodle: d("doodle-l1-teacher/l1teach-triangle-3") },
    { id: "2", shape: "circle", doodle: d("doodle-practice/practice-circle-4") },
    { id: "3", shape: "triangle", doodle: d("doodle-practice/practice-triangle-4") },
    { id: "4", shape: "circle", doodle: d("doodle-l1-teacher/l1teach-circle-2") },
    { id: "5", shape: "triangle", doodle: d("doodle-practice/practice-triangle-2") },
  ], []);
  const [state, setState] = useState<Record<string, TileState>>({});
  const [fires, setFires] = useState<Record<string, number>>({});
  const [doneFire, setDoneFire] = useState(0);
  const found = pics.filter((p) => state[p.id] === "right").length;
  const allDone = found === 3;
  const tap = (id: string, right: boolean) => {
    if (state[id] === "right") return;
    if (!right) { setState((s) => ({ ...s, [id]: "wrong" })); setTimeout(() => setState((s) => (s[id] === "wrong" ? { ...s, [id]: "idle" } : s)), 900); return; }
    const next = { ...state, [id]: "right" as TileState };
    setState(next); setFires((f) => ({ ...f, [id]: (f[id] ?? 0) + 1 }));
    if (pics.filter((p) => next[p.id] === "right").length === 3) { setDoneFire((x) => x + 1); setTimeout(playAllDone, 120); }
    else playRightChime();
  };
  return (
    <section style={card}>
      <DoneConfetti fire={doneFire} />
      <How>tap every triangle</How>
      <Q>Find all three triangles</Q>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        {pics.map((p) => (
          <RightPop key={p.id} fire={fires[p.id] ?? 0}>
            <TemplateTile state={state[p.id] ?? (allDone ? "settled" : "idle")} label={`a ${p.shape} drawing`} disabled={allDone}
              picture={<Drawing doodle={p.doodle} size={70} label={`a ${p.shape}`} />} onClick={() => tap(p.id, p.shape === "triangle")} />
          </RightPop>
        ))}
      </div>
      <div style={{ minHeight: 52, display: "flex", alignItems: "center", gap: 12 }}>
        {allDone ? <><DoneStrip>You found all three!</DoneStrip><button type="button" onClick={() => { setState({}); setFires({}); }} style={btn}>Again</button></>
          : <span style={{ fontSize: 13, color: "var(--play-muted)" }}>{found} of 3 found</span>}
      </div>
    </section>
  );
}
const btn: CSSProperties = { font: "700 13px system-ui", padding: "6px 14px", borderRadius: 999, border: "1px solid #d9cff3", background: "#fff", color: "#5b4b8a", cursor: "pointer" };

function App() {
  const [still, setStill] = useState(false);
  return (
    <MotionConfig reducedMotion={still ? "always" : "never"}>
      <nav style={{ position: "sticky", top: 0, zIndex: 50, background: "#eef0f6", padding: "10px 24px", display: "flex", gap: 14, alignItems: "center", borderBottom: "1px solid #dfe3ee", font: "800 14px system-ui", color: "#1e1b4b", flexWrap: "wrap" }}>
        Celebrations
        <SoundSwitch />
        <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontWeight: 600, fontSize: 13 }}><input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} />Preview reduced motion</label>
        <span style={{ fontWeight: 500, color: "#64748b", fontSize: 13 }}>Turn your volume up a little. The first tap unlocks sound in the browser.</span>
      </nav>
      <div style={{ padding: 24, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 24, maxWidth: 1200, margin: "0 auto" }}>
        <QuizMoment />
        <BoardMoment />
      </div>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
