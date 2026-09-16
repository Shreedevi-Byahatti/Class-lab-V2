/**
 * LinearInteractions — the G8 hands-on micro-interactions (slide canvas).
 *
 * One panel, registered in LINEAR_INTERACTIONS and gated on onDone():
 *
 *  linear-tap-intercept  Tap the y-intercept on Plan A's graph (storyboard
 *                     S7: "Tap the intercept"). Four points sit on the line;
 *                     only (0, 10) is on the y-axis. A wrong tap names its x.
 *  linear-build-rule  Build y = _x + _ from number chips (storyboard S8).
 *                     The repeating number goes with x; the one-time number
 *                     stands alone. Wrong placements get named, not marked.
 *                     Success VERIFIES the equation against a table value.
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
      setNote("y = 2x + 10. The rate of change is $2 per month, so 2 is the coefficient of x. The initial value is $10, so 10 is the y-intercept. Check: when x = 3, y = 2(3) + 10 = 16. That matches the table. ✓");
      onDone();
      return;
    }
    if (rate === 10 && start === 2) { setNote("$10 is the initial value: it happens once, at x = 0. The rate of change, the number that repeats every month, is the coefficient of x."); return; }
    if (rate === 12 || start === 12) { setNote("$12 is a cost from the table (month 1), not the rate of change and not the initial value."); return; }
    setNote("Check the table: which number is the change every month (the rate), and which is the value at month 0 (the initial value)?");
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
        Plan A: rate of change $2 per month, initial value $10. Build the equation.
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

/* ── linear-tap-intercept ───────────────────────────────────────────────── */

const GRID = "#e4eaf4", AXIS = "#94a3b8";

function TapInterceptPanel({ onDone }: { onDone: () => void; projectId?: string }) {
  const line = { m: 2, b: 10 };
  const CANDIDATES = [0, 1, 3, 5]; // months; only x = 0 sits on the y-axis
  const [picked, setPicked] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [note, setNote] = useState("Four points sit on Plan A's line. Tap the y-intercept: the point where the graph intersects the y-axis.");

  // plot: x 0..6 months, y 0..24 dollars (a single point is the subject, so
  // the axes may fit their spans independently)
  const W = 420, H = 260, ML = 44, MR = 14, MT = 12, MB = 34;
  const plotW = W - ML - MR, plotH = H - MT - MB;
  const px = (x: number) => ML + (x / 6) * plotW;
  const py = (y: number) => MT + plotH - (y / 24) * plotH;
  const yOf = (x: number) => line.m * x + line.b;

  const tap = (x: number) => {
    if (solved) return;
    setPicked(x);
    if (x === 0) {
      setSolved(true);
      playDing();
      setNote("(0, 10): the graph intersects the y-axis at (0, 10). The y-intercept is 10. In this story $10 is the initial value, the cost when x = 0. ✓");
      onDone();
    } else {
      setNote(`(${x}, ${yOf(x)}) is on the line, but x = ${x} there. The y-intercept is the point where x = 0: on the y-axis itself.`);
    }
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 640, margin: "0 auto", padding: "6px 0", textAlign: "center" }}>
        <div style={{ fontSize: 15.5, fontWeight: 800, color: INK }}>Plan A: y = 2x + 10. Tap the y-intercept.</div>
        <div style={{ width: "100%", maxWidth: 440, margin: "12px auto 0" }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Plan A's line with four tappable points">
            {[0, 1, 2, 3, 4, 5, 6].map((x) => (
              <g key={`x${x}`}>
                <line x1={px(x)} y1={MT} x2={px(x)} y2={MT + plotH} stroke={GRID} strokeWidth={1} />
                <text x={px(x)} y={MT + plotH + 16} textAnchor="middle" fontSize={11} fill={INK_SOFT}>{x}</text>
              </g>
            ))}
            {[0, 4, 8, 12, 16, 20, 24].map((y) => (
              <g key={`y${y}`}>
                <line x1={ML} y1={py(y)} x2={ML + plotW} y2={py(y)} stroke={y === 0 ? AXIS : GRID} strokeWidth={y === 0 ? 1.4 : 1} />
                <text x={ML - 6} y={py(y) + 4} textAnchor="end" fontSize={11} fill={INK_SOFT}>{y}</text>
              </g>
            ))}
            <rect x={ML} y={MT} width={plotW} height={plotH} fill="none" stroke={AXIS} strokeWidth={1.4} rx={2} />
            <text x={ML + plotW / 2} y={H - 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK_SOFT}>Months</text>
            <text x={ML} y={MT - 2} fontSize={11} fontWeight={700} fill={INK_SOFT}>Cost ($)</text>
            <line x1={px(0)} y1={py(yOf(0))} x2={px(6)} y2={py(yOf(6))} stroke={PLAN} strokeWidth={3} strokeLinecap="round" />
            {CANDIDATES.map((x) => {
              const on = picked === x;
              const good = solved && x === 0;
              return (
                <g key={x} data-testid={`intercept-${x}`} style={{ cursor: solved ? "default" : "pointer" }} onClick={() => tap(x)}>
                  <circle cx={px(x)} cy={py(yOf(x))} r={16} fill="transparent" />
                  <circle cx={px(x)} cy={py(yOf(x))} r={good ? 9 : 7} fill={good ? GOOD : "#fff"} stroke={good ? GOOD : on ? M_COL : INK} strokeWidth={2.4} />
                  {good && <text x={px(x) + 8} y={py(yOf(x)) + 24} fontSize={12} fontWeight={800} fill={GOOD} style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>(0, 10)</text>}
                </g>
              );
            })}
          </svg>
        </div>
        <div style={{ marginTop: 10, fontSize: 13.5, fontWeight: 700, color: solved ? GOOD : INK_SOFT, lineHeight: 1.45 }}>{note}</div>
      </div>
    </div>
  );
}

export const LINEAR_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "linear-build-rule": BuildRulePanel,
  "linear-tap-intercept": TapInterceptPanel,
};
