/**
 * Standalone LOCAL preview of the doodle bench (no auth/DB/API).
 * Open /preview-doodle.html?step=<taskId> to drive ONE bench step's REAL
 * stageConfig straight out of the doodle lesson JSONs. The ledgers live in
 * sessionStorage so the lesson flow works across steps and lessons: Lesson 3
 * tests the model Lesson 2 taught, exactly as the workspace does.
 *
 * "seed 4+4 (taught)" fills Lesson 2 with a taught model from the prepared
 * packs, so a later step can be exercised without drawing eight shapes first.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DoodleBench } from "@/lib/blockly/stages/DoodleBench";
import { DoodleConfig } from "@/data/projects/schema";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { seededL2Ledger } from "@/lib/doodle/devSeed";
import l1 from "@/data/projects/doodle-l1-two-jobs.json";
import l2 from "@/data/projects/doodle-l2-teach-it.json";
import l3 from "@/data/projects/doodle-l3-tester.json";
import l4 from "@/data/projects/doodle-l4-which-way-up.json";
import l5 from "@/data/projects/doodle-l5-mixed-up-tray.json";
import l6 from "@/data/projects/doodle-l6-mystery.json";
import l7 from "@/data/projects/doodle-l7-make-it-do.json";
import l9 from "@/data/projects/doodle-l9-ready-for-guests.json";

type Lesson = { id: string; title: string; tasks: Array<Record<string, unknown>> };
const LESSONS = [l1, l2, l3, l4, l5, l6, l7, l9] as unknown as Lesson[];
const STEPS = LESSONS.flatMap((L, li) =>
  L.tasks.filter((t) => t.stageType === "doodle").map((t) => ({
    id: t.id as string, lesson: L.id, n: Number(/doodle-l(\d+)/.exec(L.id)?.[1] ?? li + 1), title: `L${/doodle-l(\d+)/.exec(L.id)?.[1] ?? li + 1} · ${t.title as string}`,
    goal: t.instructions as string | undefined, config: t.stageConfig,
  })),
);

const want = new URLSearchParams(location.search).get("step");
const step = STEPS.find((s) => s.id === want) ?? STEPS[0];
const parsed = DoodleConfig.safeParse(step.config);

function App() {
  const [ledgers, setLedgersState] = useState<Record<string, DoodleLedger>>(() => {
    try { return JSON.parse(sessionStorage.getItem("preview-doodle-ledgers") ?? "{}"); } catch { return {}; }
  });
  const setLedgers = (fn: (m: Record<string, DoodleLedger>) => Record<string, DoodleLedger>) =>
    setLedgersState((m) => { const next = fn(m); try { sessionStorage.setItem("preview-doodle-ledgers", JSON.stringify(next)); } catch { /* fine */ } return next; });
  const [resetKey, setResetKey] = useState(0);
  const ledger = ledgers[step.lesson] ?? emptyLedger(step.lesson);
  const siblings = Object.fromEntries(Object.entries(ledgers).filter(([k]) => k !== step.lesson));
  const pill = (on: boolean): React.CSSProperties => ({ fontSize: 12, fontWeight: 800, textDecoration: "none", padding: "4px 10px", borderRadius: 999, background: on ? "#7c3aed" : "#f1ecfb", color: on ? "#fff" : "#6b6478" });
  return (
    <div style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", background: "#faf8ff" }}>
      <div style={{ display: "flex", gap: 6, padding: "6px 12px", flexWrap: "wrap", alignItems: "center", borderBottom: "1px solid #e7e0f5" }}>
        <strong style={{ fontSize: 13 }}>Bench steps:</strong>
        {STEPS.map((s) => <a key={s.id} href={`?step=${s.id}`} style={pill(s.id === step.id)}>{s.title}</a>)}
      </div>
      <div style={{ display: "flex", gap: 8, padding: "6px 12px", alignItems: "center", borderBottom: "1px solid #e7e0f5" }}>
        <button type="button" onClick={() => { setLedgers((m) => ({ ...m, "doodle-l2-teach-it": seededL2Ledger() })); setResetKey((n) => n + 1); }} style={{ fontSize: 12, fontWeight: 800, padding: "4px 10px", borderRadius: 999, border: "1px solid #cbbdf0", background: "#fff" }}>seed 4+4 (taught)</button>
        <button type="button" onClick={() => { setLedgers(() => ({})); setResetKey((n) => n + 1); }} style={{ fontSize: 12, fontWeight: 800, padding: "4px 10px", borderRadius: 999, border: "1px solid #cbbdf0", background: "#fff" }}>reset ledger</button>
        <code style={{ fontSize: 11, color: "#6b6478", marginLeft: "auto" }}>{step.lesson} · cards {ledger.cards.length} · models {ledger.modelVersions.length} · trials {ledger.trials.length} · siblings {Object.keys(siblings).length}</code>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        {parsed.success ? (
          <DoodleBench
            key={`${step.id}:${resetKey}`}
            config={parsed.data}
            ledger={ledger}
            siblings={siblings}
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
