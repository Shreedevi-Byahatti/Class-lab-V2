/** DEV-ONLY preview harness for the shootout GAME layer — renders ShootoutStage
 *  with defender/lives configs and simple drive buttons, so the visual layer can
 *  be eyeballed without playing through the lesson. Loaded ONLY by
 *  /preview-shootout.html (vite dev); never imported by the app or the build. */
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import { ShootoutStage, type ShootoutStageRef } from "../lib/blockly/stages/ShootoutStage";
import type { ShootoutConfig } from "../lib/blockly/stages/shootoutSim";

const SCENARIOS: Array<{ title: string; config: ShootoutConfig }> = [
  {
    title: "1 STATIC defender (centre) + open keeper — aim a side",
    config: {
      winMode: "tally", goalTarget: 3, lives: 5, powerMax: 5,
      keeper: { cover: "none", minPower: 2, maxPower: 4 },
      defenders: [{ lane: "centre" }],
      keeperName: "Keeper Kova",
    },
  },
  {
    title: "keeper LEFT + defender RIGHT — only centre is open",
    config: {
      winMode: "tally", goalTarget: 3, lives: 5, powerMax: 5,
      keeper: { cover: "left", minPower: 2, maxPower: 4 },
      defenders: [{ lane: "right" }],
      keeperName: "Keeper Kova",
    },
  },
  {
    title: "1 MOVING defender (mirrors your last aim) — read + react",
    config: {
      winMode: "tally", goalTarget: 3, lives: 5, powerMax: 5, totalRounds: 5,
      keeper: { cover: "centre", minPower: 2, maxPower: 4 },
      defenders: [{ lane: "centre", move: true }],
      keeperName: "Keeper Kova",
    },
  },
  {
    title: "2 defenders (static left + MOVING) + keeper — the wall",
    config: {
      winMode: "tally", goalTarget: 3, lives: 5, powerMax: 5, totalRounds: 5,
      keeper: { cover: "centre", minPower: 2, maxPower: 4 },
      defenders: [{ lane: "left" }, { lane: "right", move: true }],
      keeperName: "Keeper Kova",
    },
  },
  {
    title: "MIRA (mirror) — girl keeper, dives to your LAST aim; feet must stay on the line",
    config: {
      winMode: "tally", goalTarget: 3, powerMax: 5, totalRounds: 5,
      keeperReacts: true,
      keeper: { cover: "mirror", minPower: 2, maxPower: 4 },
      keeperName: "Keeper Mira",
    },
  },
  {
    title: "the CEREMONY — claim (board must read 5-3, NO kick chrome)",
    config: {
      winMode: "claim", startMyScore: 5, startRivalScore: 3,
      keeperName: "Keeper Mira",
    },
  },
  {
    // Mirrors the-decider's shipping stageConfig (lesson step 11) so the W2
    // rival banner + W3 champion overlay can be driven outside the lesson.
    // Win line at power 3: right, left, left, right, left → 5–4.
    title: "THE FINAL (the-decider) — telegraph Mira, champion kit, 5 lives, tie LOSES",
    config: {
      winMode: "shootout", totalRounds: 5, lives: 5, powerMax: 5,
      keeperReacts: true,
      keeper: { cover: "telegraph", plan: ["left", "right", "centre", "left", "right"], minPower: 2, maxPower: 4 },
      rivalPlan: [true, true, true, true, false],
      rivalSuddenDeathScores: false,
      suddenDeath: false,
      keeperName: "Keeper Mira",
      strikerSheet: "strikerChampion",
    },
  },
];

function Panel({ title, config }: { title: string; config: ShootoutConfig }) {
  const ref = useRef<ShootoutStageRef>(null);
  const [log, setLog] = useState("");
  const drive = async (aim: "left" | "centre" | "right", power: number) => {
    const h = ref.current?.handlers; // read at CLICK time (ref is null on first render)
    if (!h) return setLog("stage not ready");
    await h.setAim?.(aim);
    await h.setPower?.(power);
    await h.shoot?.();
    setLog(`shot ${aim}@${power} → ${ref.current?.getResult()}`);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ color: "#e5e7eb", font: "600 13px system-ui" }}>{title}</div>
      <div style={{ width: 480, height: 300, borderRadius: 12, overflow: "hidden", position: "relative" }}>
        <ShootoutStage ref={ref} config={config} />
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {(["left", "centre", "right"] as const).map((a) => (
          <button key={a} onClick={() => drive(a, 3)} style={{ font: "600 12px system-ui", padding: "4px 10px", borderRadius: 8 }}>
            shoot {a}
          </button>
        ))}
        <button onClick={() => { ref.current?.reset(); setLog("reset"); }} style={{ font: "600 12px system-ui", padding: "4px 10px", borderRadius: 8 }}>
          reset
        </button>
        <span style={{ color: "#9ca3af", font: "12px system-ui" }}>{log}</span>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24, padding: 24 }}>
      {SCENARIOS.map((s) => (
        <Panel key={s.title} {...s} />
      ))}
    </div>
  </StrictMode>,
);
