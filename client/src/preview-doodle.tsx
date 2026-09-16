/**
 * Standalone LOCAL preview of the doodle bench (no auth/DB/API).
 * Open /preview-doodle.html?step=<id> to drive ONE step's real stageConfig
 * with an in-memory ledger that persists across the picker (so "learn" then
 * "test" behaves like the lesson: teach first, then test on YOUR cards).
 *
 * Steps come from the doodle lesson JSONs once they exist; until then the
 * INLINE configs below mirror Lesson 1 step 3 and Lesson 2 steps 3 / 5 / 6.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DoodleBench } from "@/lib/blockly/stages/DoodleBench";
import { DoodleConfig } from "@/data/projects/schema";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { addCard, mintDataset, mintModel } from "@/lib/doodle/ledger";
import { getPack } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";
import { packPixels } from "@/lib/trainer/pack64";

/** Harness-only: a taught 4+4 Lesson-2 ledger from the prepared packs, so the
 *  test step can be exercised without drawing eight shapes by mouse first. */
function seededL2(): DoodleLedger {
  let l = emptyLedger("doodle-l2");
  const ids: string[] = []; const labels: Record<string, string> = {};
  const cards = [...(getPack("doodle-l1-teacher")?.cards ?? []), ...(getPack("doodle-l1-tray")?.cards.filter((c) => !c.tag) ?? [])];
  for (const pc of cards) {
    const r = addCard(l, { source: "child", drawnAs: "train", intendedClassId: pc.classId, b64: packPixels(rasterize(pc.doodle)) });
    if (!r.ok) continue;
    l = r.ledger; ids.push(r.id); labels[r.id] = pc.classId;
  }
  const d = mintDataset(l, { cardIds: ids, labels, classOrder: ["circle", "triangle"], reason: "first-teach", basedOn: null });
  if (!d.ok) return l;
  const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder: ["circle", "triangle"], source: "child" });
  return m.ok ? m.ledger : d.ledger;
}

const CLASSES = [
  { id: "circle", label: "Circle", emoji: "⭕" },
  { id: "triangle", label: "Triangle", emoji: "🔺" },
];

const STEPS: { id: string; lesson: string; title: string; goal: string; config: unknown }[] = [
  { id: "meet-the-picture-learner", lesson: "doodle-l1", title: "L1 · Meet the picture learner", goal: "Say your guess first. Then press Guess. Then check.", config: { mode: "demo", classes: CLASSES, seedPack: "doodle-l1-teacher", tray: "doodle-l1-tray", seedTitle: "Teacher's example", k: 1 } },
  { id: "draw-two-and-two", lesson: "doodle-l2", title: "L2 · Draw 2 and 2", goal: "Draw 2 circles and 2 triangles. Pick the group before you save.", config: { mode: "learn", classes: CLASSES, minPerClass: 2, teach: false, k: 1 } },
  { id: "four-and-four-teach", lesson: "doodle-l2", title: "L2 · 4 and 4, then Teach", goal: "Add 2 more of each. Then press Teach.", config: { mode: "learn", classes: CLASSES, minPerClass: 4, k: 1 } },
  { id: "one-new-drawing", lesson: "doodle-l2", title: "L2 · One new drawing", goal: "Draw ONE new shape on the test pad. Press Guess. Then check.", config: { mode: "test", classes: CLASSES, tests: 1, k: 1 } },
];

const want = new URLSearchParams(location.search).get("step");
const step = STEPS.find((s) => s.id === want) ?? STEPS[0];
const parsed = DoodleConfig.safeParse(step.config);

function App() {
  // the picker reloads the page, so the ledgers live in sessionStorage — the
  // lesson flow (draw → teach → test) only makes sense across steps
  const [ledgers, setLedgersState] = useState<Record<string, DoodleLedger>>(() => {
    try { return JSON.parse(sessionStorage.getItem("preview-doodle-ledgers") ?? "{}"); } catch { return {}; }
  });
  const setLedgers = (fn: (m: Record<string, DoodleLedger>) => Record<string, DoodleLedger>) =>
    setLedgersState((m) => { const next = fn(m); try { sessionStorage.setItem("preview-doodle-ledgers", JSON.stringify(next)); } catch { /* fine */ } return next; });
  const [resetKey, setResetKey] = useState(0);
  const ledger = ledgers[step.lesson] ?? emptyLedger(step.lesson);
  return (
    <div style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", background: "#faf8ff" }}>
      <div style={{ display: "flex", gap: 8, padding: "8px 12px", flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid #e7e0f5" }}>
        <strong style={{ fontSize: 13 }}>Doodle step:</strong>
        {STEPS.map((s) => (
          <a key={s.id} href={`?step=${s.id}`} style={{ fontSize: 12, fontWeight: 800, textDecoration: "none", padding: "4px 10px", borderRadius: 999, background: s.id === step.id ? "#7c3aed" : "#f1ecfb", color: s.id === step.id ? "#fff" : "#6b6478" }}>{s.title}</a>
        ))}
        <button type="button" onClick={() => { setLedgers((m) => ({ ...m, "doodle-l2": seededL2() })); setResetKey((n) => n + 1); }} style={{ marginLeft: "auto", fontSize: 12, fontWeight: 800, padding: "4px 10px", borderRadius: 999, border: "1px solid #cbbdf0", background: "#fff" }}>seed 4+4 (taught)</button>
        <button type="button" onClick={() => { setLedgers(() => ({})); setResetKey((n) => n + 1); }} style={{ fontSize: 12, fontWeight: 800, padding: "4px 10px", borderRadius: 999, border: "1px solid #cbbdf0", background: "#fff" }}>reset ledger</button>
        <code style={{ fontSize: 11, color: "#6b6478" }}>cards {ledger.cards.length} · models {ledger.modelVersions.length} · trials {ledger.trials.length}</code>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        {parsed.success ? (
          <DoodleBench
            key={`${step.id}:${resetKey}`}
            config={parsed.data}
            ledger={ledger}
            onLedger={(next) => setLedgers((m) => ({ ...m, [step.lesson]: next }))}
            taskId={step.id}
            goal={step.goal}
            onWin={() => console.log("WIN", step.id)}
            onAdvance={() => console.log("ADVANCE", step.id)}
          />
        ) : (
          <pre style={{ padding: 16, color: "#b91c1c" }}>{JSON.stringify(parsed.error.issues, null, 2)}</pre>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
