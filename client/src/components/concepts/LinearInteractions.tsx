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
  const [presses, setPresses] = useState(0);
  // ask -> answered: the SAME RATE / DIFFERENT START labels appear only after
  // the child has answered (storyboard S3), never as a free banner
  const [answered, setAnswered] = useState<string | null>(null);
  const seenBoth = presses >= 2;

  // No triangle here and parallelism survives any axis scaling, so the axes
  // compress independently: a wide, short plot that fits the slide card.
  const ML = 52, MT = 16, MB = 40, MR = 16;
  const spanX = 8, spanY = 28;
  const plotW = 560, plotH = 210;
  const sy = plotH / spanY;
  const W = ML + plotW + MR, H = MT + plotH + MB;
  const px = (x: number) => ML + (x / spanX) * plotW;
  const py = (y: number) => MT + plotH - y * sy;

  const toggle = () => {
    setPresses((n) => n + 1);
    setFee((f) => !f);
    playDing();
  };

  const answer = (pick: string) => {
    if (answered) return;
    setAnswered(pick);
    setFee(true); // end on Plan A, the line the step is about
    playDing();
    onDone();
  };

  return (
    // Full-height flex centering: the beat card fits the whole panel, so a
    // top-anchored panel leaves a huge empty band below (the "broken layout"
    // staging report). Center the content in the card instead.
    <div style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
    <div style={{ width: "100%", maxWidth: 660, margin: "0 auto", padding: "6px 0" }}>
      <div style={{ textAlign: "center", fontSize: 15.5, fontWeight: 800, color: INK, marginBottom: 8 }}>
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
        <text x={ML} y={MT - 3} fontSize={11} fontWeight={700} fill={INK_SOFT}>Cost ($)</text>
        <text x={ML + plotW / 2} y={H - 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK_SOFT}>Months</text>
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
        {!answered && (
          <button type="button" onClick={toggle} style={{
            background: PLAN, color: "#fff", border: "none", borderRadius: 999,
            padding: "10px 22px", fontSize: 15, fontWeight: 800, cursor: "pointer",
          }}>
            {fee ? "Remove the $10 fee" : "Add the $10 fee"}
          </button>
        )}
      </div>
      {seenBoth && !answered && (
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <div style={{ fontSize: 14.5, fontWeight: 800, color: INK }}>You saw the fee come and go. What did it change?</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            {["How fast the cost grows", "Where the cost starts", "Both of them"].map((t) => (
              <button key={t} type="button" onClick={() => answer(t)} style={{
                background: "#fff", color: INK, border: `2px solid ${EDGE}`, borderRadius: 999,
                padding: "8px 16px", fontSize: 13.5, fontWeight: 800, cursor: "pointer",
              }}>{t}</button>
            ))}
          </div>
        </div>
      )}
      {answered && (
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <div style={{ fontSize: 14.5, fontWeight: 900 }}>
            <span style={{ color: M_COL }}>SAME RATE</span>
            <span style={{ color: INK_SOFT }}> · </span>
            <span style={{ color: B_COL }}>DIFFERENT START</span>
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: answered === "Where the cost starts" ? GOOD : INK_SOFT, marginTop: 4 }}>
            {answered === "Where the cost starts"
              ? "Right: the whole line slid up by $10. The tilt never changed."
              : "Look again: the whole line slid up by $10. The tilt never changed."}
          </div>
        </div>
      )}
    </div>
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
    // Same full-height centering as ToggleFeePanel: never top-anchor a short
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
  "linear-toggle": ToggleFeePanel,
  "linear-build-rule": BuildRulePanel,
};
