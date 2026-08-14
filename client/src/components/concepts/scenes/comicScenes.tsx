import React, { useEffect, useRef, useState } from "react";
import { BeatCaptionContext } from "./tinyScenes";

/**
 * The Origin of YOU (comic-code), Grade 7-8 learning-page scenes — CODED +
 * ANIMATED (they reflow to any panel size, unlike a fixed PNG). A `theory.scene`
 * id maps here via LabConceptsPanel's LEARNING_SCENES; the caption comes from
 * BeatCaptionContext (undefined on a learning page, so the `alt` shows).
 *
 * Only the two HARDEST ideas get a bespoke scene (the rest reuse the lesson's
 * concept diagrams inline): crop coordinates and the for-loop. Authored to the
 * 680x320 landscape SceneFit box; house style matches plannerScenes.
 */

const PURPLE = "#8839ef", TEAL = "#0ea5e9", AMBER = "#f59e0b", PINK = "#e64980", INK = "#1e293b", MUTE = "#64748b", LINE = "#cbd5e1";

function Caption({ alt }: { alt: string }) {
  const cap = React.useContext(BeatCaptionContext);
  const text = cap && cap.trim() ? cap : alt;
  return (
    <div className="text-center font-extrabold leading-snug" style={{ fontSize: 17, color: INK, maxWidth: 540 }}>
      {text.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") && s.endsWith("**") ? <span key={i} style={{ color: PURPLE }}>{s.slice(2, -2)}</span> : <React.Fragment key={i}>{s}</React.Fragment>))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tap-to-step (G6). The scenes used to AUTO-CYCLE their values every ~1.2-1.5s
// with no pause, so the crop tuple / loop counter raced past a kid mid-read.
// Now the kid steps with ‹ › / the dots / arrow keys, and the auto-advance only
// runs as an idle ATTRACT: it starts after 6s with no interaction and stops FOR
// GOOD on the first tap (a reader must never have the values yanked away again).
// ─────────────────────────────────────────────────────────────────────────────
const ATTRACT_IDLE_MS = 6000;

function useAttractStepper(count: number, stepMs: number) {
  const [step, setStep] = useState(0);
  // null = still idle-waiting; true = attract cycling; false = kid took over.
  const [attract, setAttract] = useState<boolean | null>(null);
  const tookOver = useRef(false);

  useEffect(() => {
    if (tookOver.current || attract !== null) return;
    const t = window.setTimeout(() => { if (!tookOver.current) setAttract(true); }, ATTRACT_IDLE_MS);
    return () => window.clearTimeout(t);
  }, [attract]);

  useEffect(() => {
    if (attract !== true) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % count), stepMs);
    return () => window.clearInterval(id);
  }, [attract, count, stepMs]);

  const goTo = (n: number) => {
    tookOver.current = true;
    setAttract(false);
    setStep(((n % count) + count) % count);
  };
  return { step, goTo };
}

/** The ‹ dots › control row shared by both scenes. Buttons handle click +
 *  Enter/Space natively; ←/→ arrows are wired on the scene root. */
function SceneStepper({ step, count, tint, goTo }: { step: number; count: number; tint: string; goTo: (n: number) => void }) {
  const navBtn: React.CSSProperties = {
    width: 26, height: 26, borderRadius: 999, border: `2px solid ${LINE}`, background: "#fff",
    color: INK, fontSize: 15, fontWeight: 900, lineHeight: 1, cursor: "pointer",
    display: "grid", placeItems: "center", padding: 0,
  };
  return (
    <div className="flex items-center" style={{ gap: 10 }} role="group" aria-label="Step through the example">
      <button type="button" aria-label="Previous" onClick={() => goTo(step - 1)} style={navBtn}>‹</button>
      <div className="flex items-center" style={{ gap: 7 }}>
        {Array.from({ length: count }, (_, n) => (
          <button
            key={n}
            type="button"
            aria-label={`Go to ${n + 1} of ${count}`}
            aria-current={n === step}
            onClick={() => goTo(n)}
            style={{
              width: 9, height: 9, borderRadius: 999, border: 0, padding: 0, cursor: "pointer",
              background: n === step ? tint : "#d7dbe6",
              transform: n === step ? "scale(1.3)" : "none",
              transition: "all .2s",
            }}
          />
        ))}
      </div>
      <button type="button" aria-label="Next" onClick={() => goTo(step + 1)} style={navBtn}>›</button>
    </div>
  );
}

/** ←/→ keyboard stepping for a scene root (fires when focus is inside it). */
function arrowKeys(step: number, goTo: (n: number) => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(step + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(step - 1); }
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// comic-crop — the coordinate map: a strip split into four quarters, (0,0) at the
// TOP-left with y growing DOWN, cycling each panel's crop((l,t,r,b)) box.
// ─────────────────────────────────────────────────────────────────────────────
const CROP_PANELS = [
  { name: "top-left", box: "(0, 0, pw, ph)", col: 0, row: 0, color: PURPLE },
  { name: "top-right", box: "(pw, 0, w, ph)", col: 1, row: 0, color: TEAL },
  { name: "bottom-left", box: "(0, ph, pw, h)", col: 0, row: 1, color: AMBER },
  { name: "bottom-right", box: "(pw, ph, w, h)", col: 1, row: 1, color: PINK },
];

function CropScene() {
  const { step: active, goTo } = useAttractStepper(4, 1500);
  const S = 176; // strip square, px
  const p = CROP_PANELS[active];
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6 py-4" style={{ color: INK }} onKeyDown={arrowKeys(active, goTo)}>
      <div className="flex items-center" style={{ gap: 44 }}>
        {/* the strip, a 2x2 grid with the origin marked */}
        <div style={{ position: "relative", width: S, height: S, marginLeft: 30, marginTop: 20 }}>
          {CROP_PANELS.map((pan, i) => (
            <div
              key={i}
              onClick={() => goTo(i)}
              role="button"
              aria-label={`Show panel ${i + 1} (${pan.name})`}
              style={{
                position: "absolute", left: (pan.col * S) / 2, top: (pan.row * S) / 2,
                width: S / 2, height: S / 2, border: `1px solid ${LINE}`,
                background: i === active ? `${pan.color}22` : "#fbfbfe",
                boxShadow: i === active ? `inset 0 0 0 3px ${pan.color}` : "none",
                transition: "all .35s", display: "grid", placeItems: "center",
                fontSize: 15, fontWeight: 900, color: i === active ? pan.color : "#c3c8d4",
                cursor: "pointer",
              }}
            >
              {i + 1}
            </div>
          ))}
          <div style={{ position: "absolute", left: -8, top: -20, fontSize: 12, fontWeight: 900, color: INK }}>(0, 0)</div>
          <div style={{ position: "absolute", left: S / 2 - 4, top: -18, fontSize: 12, fontWeight: 800, color: MUTE }}>x →</div>
          <div style={{ position: "absolute", left: -28, top: S / 2 - 10, fontSize: 12, fontWeight: 800, color: MUTE }}>y ↓</div>
          <div style={{ position: "absolute", left: S / 2 - 9, top: S + 5, fontSize: 11, fontWeight: 800, color: MUTE }}>pw</div>
          <div style={{ position: "absolute", left: S + 6, top: S / 2 - 8, fontSize: 11, fontWeight: 800, color: MUTE }}>ph</div>
        </div>
        {/* the crop code for the active panel */}
        <div className="flex flex-col" style={{ gap: 10, minWidth: 232 }}>
          <div style={{ fontSize: 18, fontWeight: 900, color: p.color }}>Panel {active + 1}: {p.name}</div>
          <div style={{ fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: 17, fontWeight: 800, color: INK, background: `${p.color}14`, border: `2px solid ${p.color}44`, borderRadius: 10, padding: "10px 14px" }}>
            .crop({p.box})
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: MUTE }}>two corners: (left, top, right, bottom)</div>
        </div>
      </div>
      <SceneStepper step={active} count={4} tint={p.color} goTo={goTo} />
      <Caption alt="**(0, 0)** is the **top-left**, and y grows **down** 📐" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// comic-loop — the for-loop: i counts 1,2,3,4 (stops before 5) and each turn
// seals one more panel, so one block does four panels in a stroke.
// ─────────────────────────────────────────────────────────────────────────────
const LOOP_COLORS = [PURPLE, TEAL, AMBER, PINK];

function LoopScene() {
  const { step, goTo } = useAttractStepper(4, 1150);
  const i = step + 1; // i counts 1..4, the stepper counts 0..3
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ color: INK }} onKeyDown={arrowKeys(step, goTo)}>
      <div className="flex items-center" style={{ gap: 36 }}>
        <div className="flex flex-col" style={{ gap: 12 }}>
          <div style={{ fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: 18, fontWeight: 800, color: INK, background: "#f6f4fc", border: `2px solid ${PURPLE}44`, borderRadius: 10, padding: "10px 14px" }}>
            for i in range(1, 5):
          </div>
          <div className="flex items-center" style={{ gap: 10 }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: MUTE }}>i =</span>
            <div style={{ width: 42, height: 42, borderRadius: 999, background: LOOP_COLORS[i - 1], color: "#fff", fontSize: 21, fontWeight: 900, display: "grid", placeItems: "center", boxShadow: `0 6px 16px ${LOOP_COLORS[i - 1]}55`, transition: "all .3s" }}>{i}</div>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: MUTE, maxWidth: 120, lineHeight: 1.25 }}>counts 1, 2, 3, 4 then stops before 5</span>
          </div>
        </div>
        <div className="flex" style={{ gap: 11 }}>
          {[1, 2, 3, 4].map((n) => {
            const sealed = n <= i;
            const active = n === i;
            return (
              <div
                key={n}
                onClick={() => goTo(n - 1)}
                role="button"
                aria-label={`Show loop turn ${n}`}
                style={{
                  width: 58, height: 58, borderRadius: 9, background: "#fff",
                  border: sealed ? `4px solid ${LOOP_COLORS[n - 1]}` : `2px dashed ${LINE}`,
                  display: "grid", placeItems: "center", fontSize: 20, fontWeight: 900,
                  color: sealed ? LOOP_COLORS[n - 1] : "#c3c8d4",
                  transform: active ? "scale(1.12)" : "scale(1)", transition: "all .3s",
                  boxShadow: active ? `0 8px 18px ${LOOP_COLORS[n - 1]}55` : "none",
                  cursor: "pointer",
                }}
              >
                {sealed ? "🔒" : n}
              </div>
            );
          })}
        </div>
      </div>
      <SceneStepper step={step} count={4} tint={LOOP_COLORS[step]} goTo={goTo} />
      <Caption alt="**One loop**, four panels sealed: i = 1, 2, 3, 4 🔁" />
    </div>
  );
}

export const COMIC_SCENES: Record<string, React.ComponentType> = {
  "comic-crop": CropScene,
  "comic-loop": LoopScene,
};
