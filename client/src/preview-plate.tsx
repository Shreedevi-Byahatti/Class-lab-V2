/** Standalone LOCAL preview of the crane game's place-value PLATE, now colour-
 *  coded per place (ones = clay, tens = teal, hundreds = grape) to match the
 *  lesson diagrams. Rendered on the game's own dark-teal plate bar. Open
 *  /preview-plate.html. No auth/DB/engine. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { PlateTile } from "@/lib/blockly/stages/TowerStage";

const CLAY = "#E4572E", TEAL = "#0E7C7B", GRAPE = "#7A4FA3";

function Bar({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#cbd5e1", marginBottom: 8 }}>{label}</div>
      <div style={{ width: 620, display: "flex", justifyContent: "center", gap: 14, alignItems: "flex-end", padding: "40px 8px 16px", borderRadius: 16, background: "linear-gradient(180deg, #0d5a54 0%, #0f4f4a 100%)" }}>
        {children}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 26, alignItems: "center", padding: 36, background: "#1b2430", minHeight: "100vh", fontFamily: "ui-rounded,system-ui" }}>
    <style>{`@keyframes tw-hot{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}@keyframes tw-bump{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-3px)}}`}</style>
    <Bar label="Build 234 — all three places">
      <PlateTile digit={2} cap="HUNDREDS" sub="TOWERS" color={GRAPE} />
      <PlateTile digit={3} cap="TENS" sub="FLOORS" color={TEAL} />
      <PlateTile digit={4} cap="ONES" sub="ROOMS" color={CLAY} />
    </Bar>
    <Bar label="Build 14 — tens + ones (a ten filling: hot)">
      <PlateTile digit={1} cap="TENS" sub="FLOORS" color={TEAL} />
      <PlateTile digit={4} cap="ONES" sub="ROOMS" color={CLAY} hot />
    </Bar>
    <Bar label="Trade — floors ready to become a tower">
      <PlateTile digit={1} cap="HUNDREDS" sub="TOWERS" color={GRAPE} />
      <PlateTile digit={3} cap="TENS" sub="FLOORS" color={TEAL} onClick={() => {}} />
      <PlateTile digit={0} cap="ONES" sub="ROOMS" color={CLAY} />
    </Bar>
  </div>,
);
