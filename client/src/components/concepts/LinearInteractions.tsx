/**
 * LinearInteractions — the G8 hands-on micro-interactions (slide canvas).
 *
 * Two panels, both registered in LINEAR_INTERACTIONS and gated on onDone():
 *
 *  linear-toggle      The proportional→linear bridge (storyboard S3, "never
 *                     cut"): y = 2x on screen; one button adds / removes the
 *                     $10 fee. Adding b is a pure vertical slide, so the move
 *                     is animated as a translate — the tilt visibly CANNOT
 *                     change. Done after the child has seen both states.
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

/* ── linear-toggle ──────────────────────────────────────────────────────── */

function ToggleFeePanel({ onDone }: { onDone: () => void; projectId?: string }) {
  const [fee, setFee] = useState(false);
  const [seenBoth, setSeenBoth] = useState(false);
  const [presses, setPresses] = useState(0);

  // No triangle here and parallelism survives any axis scaling, so the axes
  // compress independently: a wide, short plot that fits the slide card.
  const ML = 46, MT = 14, MB = 36, MR = 14;
  const spanX = 8, spanY = 28;
  const plotW = 360, plotH = 140;
  const sy = plotH / spanY;
  const W = ML + plotW + MR, H = MT + plotH + MB;
  const px = (x: number) => ML + (x / spanX) * plotW;
  const py = (y: number) => MT + plotH - y * sy;

  const toggle = () => {
    const n = presses + 1;
    setPresses(n);
    setFee((f) => !f);
    playDing();
    if (n >= 2 && !seenBoth) { setSeenBoth(true); onDone(); }
  };

  return (
    <div style={{ width: "100%", maxWidth: 440, margin: "0 auto", padding: "6px 0" }}>
      <div style={{ textAlign: "center", fontSize: 15, fontWeight: 800, color: INK, marginBottom: 6 }}>
        Watch what the $10 fee does, and what it cannot do.
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={fee ? "y = 2x + 10" : "y = 2x"}>
        {[0, 2, 4, 6, 8].map((x) => (
          <g key={x}>
            <line x1={px(x)} y1={MT} x2={px(x)} y2={MT + plotH} stroke="#e4eaf4" />
            <text x={px(x)} y={MT + plotH + 15} textAnchor="middle" fontSize={11} fill={INK_SOFT}>{x}</text>
          </g>
        ))}
        {[0, 10, 20].map((y) => (
          <g key={y}>
            <line x1={ML} y1={py(y)} x2={ML + plotW} y2={py(y)} stroke={y === 0 ? "#94a3b8" : "#e4eaf4"} />
            <text x={ML - 6} y={py(y) + 4} textAnchor="end" fontSize={11} fill={INK_SOFT}>{y}</text>
          </g>
        ))}
        <rect x={ML} y={MT} width={plotW} height={plotH} fill="none" stroke="#94a3b8" strokeWidth={1.4} rx={2} />
        {/* the no-fee line stays as a reference */}
        <line x1={px(0)} y1={py(0)} x2={px(8)} y2={py(16)} stroke={ALT} strokeWidth={2.4} strokeDasharray={fee ? "6 5" : undefined} />
        <text x={px(8) - 4} y={py(16) + (fee ? 16 : -8)} textAnchor="end" fontSize={12} fontWeight={800} fill={ALT}>y = 2x</text>
        {/* the fee line is the SAME line translated up: the tilt cannot change */}
        <g style={{ transform: `translateY(${fee ? -10 * sy : 0}px)`, transition: "transform 500ms ease" }}>
          <line x1={px(0)} y1={py(0)} x2={px(8)} y2={py(16)} stroke={PLAN} strokeWidth={3} strokeLinecap="round" opacity={fee ? 1 : 0} style={{ transition: "opacity 400ms ease" }} />
          {fee && <text x={px(8) - 4} y={py(16) - 8} textAnchor="end" fontSize={12} fontWeight={800} fill={PLAN}>y = 2x + 10</text>}
        </g>
      </svg>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginTop: 8, flexWrap: "wrap" }}>
        <button type="button" onClick={toggle} style={{
          background: PLAN, color: "#fff", border: "none", borderRadius: 999,
          padding: "10px 22px", fontSize: 15, fontWeight: 800, cursor: "pointer",
        }}>
          {fee ? "Remove the $10 fee" : "Add the $10 fee"}
        </button>
        {presses > 0 && (
          <div style={{ fontSize: 13.5, fontWeight: 800, color: INK_SOFT }}>
            Rate: <span style={{ color: M_COL }}>same</span> · Start: <span style={{ color: B_COL }}>{fee ? "$10" : "$0"}</span>
          </div>
        )}
      </div>
      {seenBoth && (
        <div style={{ textAlign: "center", fontSize: 13.5, fontWeight: 800, color: GOOD, marginTop: 6 }}>
          The line slides. It never tilts. ✓
        </div>
      )}
    </div>
  );
}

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
    if (held == null || solved) return;
    if (slot === "rate") setRate(held); else setStart(held);
    setHeld(null);
    setNote("Tap Check when both slots are filled.");
  };

  const check = () => {
    if (rate == null || start == null) { setNote("Fill both slots first."); return; }
    if (rate === 2 && start === 10) {
      setSolved(true);
      playDing();
      setNote("y = 2x + 10. The repeating $2 rides with x. The one-time $10 stands alone. ✓");
      onDone();
      return;
    }
    if (rate === 10 && start === 2) { setNote("$10 happens once, at the start. The REPEATING number rides with x."); return; }
    if (rate === 12 || start === 12) { setNote("$12 is a cost from the table, not a rate and not the start."); return; }
    setNote("Check the table: which number repeats every month, and which happens once?");
  };

  const slot = (label: "rate" | "start", value: number | null, color: string) => (
    <button type="button" onClick={() => place(label)} data-testid={`slot-${label}`} style={{
      minWidth: 64, height: 52, borderRadius: 12, border: `2.5px dashed ${color}`,
      background: value != null ? "#fff" : "#f8fafc", color: INK,
      fontSize: 24, fontWeight: 900, cursor: solved ? "default" : "pointer",
    }}>
      {value ?? " "}
    </button>
  );

  return (
    <div style={{ width: "100%", maxWidth: 520, margin: "0 auto", padding: "6px 0", textAlign: "center" }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: INK }}>
        Plan A: $10 to start, $2 every month. Build the rule.
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 18, fontSize: 26, fontWeight: 900, color: INK }}>
        <span>y =</span>
        {slot("rate", rate, M_COL)}
        <span>x +</span>
        {slot("start", start, B_COL)}
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 20 }}>
        {CHIPS.map((n) => (
          <button key={n} type="button" disabled={used(n) || solved} onClick={() => setHeld(held === n ? null : n)} data-testid={`chip-${n}`} style={{
            width: 58, height: 46, borderRadius: 999, fontSize: 19, fontWeight: 900, cursor: "pointer",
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
  );
}

export const LINEAR_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "linear-toggle": ToggleFeePanel,
  "linear-build-rule": BuildRulePanel,
};
