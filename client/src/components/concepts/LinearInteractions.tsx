/**
 * LinearInteractions — the G8 hands-on micro-interactions (slide canvas).
 *
 * One panel, registered in LINEAR_INTERACTIONS and gated on onDone():
 *
 *  linear-build-rule  Build y = _x + _ from number chips (storyboard S8).
 *                     The repeating number goes with x; the one-time number
 *                     stands alone. Wrong placements get named, not marked.
 *
 * House rules: no em dashes, ESL-plain, all colours here (never in JSON).
 */
import { useState, type ComponentType } from "react";
import { playDing } from "@/lib/sfx";

const INK = "#1e293b", INK_SOFT = "#64748b", EDGE = "#e2e8f0";
const PLAN = "#4f46e5", ALT = "#0e9488", M_COL = "#d97706", B_COL = "#2563eb", GOOD = "#16a34a";

/* ── linear-build-rule ──────────────────────────────────────────────────── */

function BuildRulePanel({ onDone }: { onDone: () => void; projectId?: string }) {
  const CHIPS = [2, 10, 12];
  const [rate, setRate] = useState<number | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [note, setNote] = useState<string>("Tap a number, then the slot it belongs in.");
  const [held, setHeld] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);

  const used = (n: number) => rate === n || start === n;

  const place = (slot: "rate" | "start") => {
    if (solved) return;
    if (held == null) {
      // empty hand on a filled slot: take the chip back out
      if (slot === "rate" && rate != null) { setRate(null); setNote("Chip returned. Tap a number, then a slot."); }
      if (slot === "start" && start != null) { setStart(null); setNote("Chip returned. Tap a number, then a slot."); }
      return;
    }
    if (slot === "rate") setRate(held); else setStart(held);
    setHeld(null);
    setNote("Tap Check when both slots are filled. Tap a filled slot to take its chip back.");
  };

  const check = () => {
    if (rate == null || start == null) { setNote("Fill both slots first."); return; }
    if (rate === 2 && start === 10) {
      setSolved(true);
      playDing();
      setNote("y = 2x + 10. The repeating $2 goes with x. The one-time $10 stays on its own. ✓");
      onDone();
      return;
    }
    if (rate === 10 && start === 2) { setNote("$10 happens once, at the start. The REPEATING number rides with x."); return; }
    if (rate === 12 || start === 12) { setNote("$12 is a cost from the table, not a rate and not the start."); return; }
    setNote("Check the table: which number repeats every month, and which happens once?");
  };

  const slot = (label: "rate" | "start", value: number | null, color: string) => (
    <button type="button" onClick={() => place(label)} data-testid={`slot-${label}`} style={{
      minWidth: 84, height: 66, borderRadius: 14, border: `3px dashed ${color}`,
      background: value != null ? "#fff" : "#f8fafc", color: INK,
      fontSize: 25, fontWeight: 900, cursor: solved ? "default" : "pointer",
    }}>
      {value ?? " "}
    </button>
  );

  return (
    // Full-height centering: never top-anchor a short
    // panel in a card that fills the whole LabConcepts panel.
    <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
    <div style={{ width: "100%", maxWidth: 640, margin: "0 auto", padding: "6px 0", textAlign: "center" }}>
      <div style={{ fontSize: 15.5, fontWeight: 800, color: INK }}>
        Plan A: $10 to start, $2 every month. Build the rule.
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 20, fontSize: 28, fontWeight: 900, color: INK }}>
        <span>y =</span>
        {slot("rate", rate, M_COL)}
        <span>x +</span>
        {slot("start", start, B_COL)}
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 20 }}>
        {CHIPS.map((n) => (
          <button key={n} type="button" disabled={used(n) || solved} onClick={() => setHeld(held === n ? null : n)} data-testid={`chip-${n}`} style={{
            width: 64, height: 50, borderRadius: 999, fontSize: 20, fontWeight: 900, cursor: "pointer",
            background: held === n ? INK : "#fff", color: held === n ? "#fff" : INK,
            border: `2px solid ${held === n ? INK : EDGE}`, opacity: used(n) ? 0.35 : 1,
          }}>
            {n}
          </button>
        ))}
        <button type="button" onClick={check} disabled={solved} data-testid="rule-check" style={{
          borderRadius: 999, padding: "10px 20px", fontSize: 15, fontWeight: 800, cursor: "pointer",
          background: solved ? GOOD : PLAN, color: "#fff", border: "none",
        }}>
          {solved ? "Built ✓" : "Check"}
        </button>
      </div>
      <div style={{ marginTop: 14, fontSize: 13.5, fontWeight: 700, color: solved ? GOOD : INK_SOFT, lineHeight: 1.45 }}>
        {note}
      </div>
    </div>
    </div>
  );
}

export const LINEAR_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "linear-build-rule": BuildRulePanel,
};
