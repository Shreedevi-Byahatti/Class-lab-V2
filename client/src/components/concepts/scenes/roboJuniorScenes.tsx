import React from "react";
import { BeatCaptionContext } from "./tinyScenes";

/**
 * robo-junior ("Robo's Play Day") teaching scenes — deterministic CODED graphics
 * (crisp SVG/CSS, real DOM text), NOT raster images. Registered under NEW `rj-*`
 * ids and spread ADDITIVELY into ConceptBeats' SCENES map, so ZERO shared scenes
 * and zero live lessons (robo-big-day-out, tiny-l3-loops) are touched.
 *
 * Why coded, not the AI raster images this replaced: raster cropped (object-cover
 * into a square card), painted the caption OVER the art, baked in garbled text,
 * and — fatally — was un-verifiable in a blind (no-vision) session. Coded scenes
 * are authored glyph-by-glyph, DOM-verifiable, and cache-free.
 *
 * The console primitives below MIRROR the live tap tray tokens (YoungestBlockTray)
 * so the console the child is TAUGHT on the left is the exact console they TAP on
 * the right. (Tokens copied, not imported, to keep the live tray strictly
 * zero-touch; extract to a shared module in a follow-up.)
 */

// ── caption: crisp DOM text, rendered BELOW the graphic (never over it) ──
const SIG = "#e0348b";
function renderCap(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((s, i) =>
    s.startsWith("**") && s.endsWith("**")
      ? <b key={i} style={{ color: SIG }}>{s.slice(2, -2)}</b>
      : <React.Fragment key={i}>{s}</React.Fragment>);
}
const CapRow: React.FC = () => {
  const c = React.useContext(BeatCaptionContext);
  if (!c || !c.trim()) return null;
  return (
    <div data-testid="rj-caption" style={{ flexShrink: 0, textAlign: "center", fontWeight: 800, fontSize: 17, lineHeight: 1.25, color: "#2a2a33", padding: "0 10px", textWrap: "balance" as React.CSSProperties["textWrap"] }}>
      {renderCap(c)}
    </div>
  );
};
/** Every scene: a graphic panel (fills the top) with the caption in its OWN row
 *  below — enforced so the teaching visual and text never share pixels. */
const Scene: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = "#eaf3ff" }) => (
  <div data-testid="rj-scene" style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", gap: 12, padding: 10, minHeight: 240 }}>
    <div data-testid="rj-graphic" style={{ flex: 1, minHeight: 0, position: "relative", display: "grid", placeItems: "center", background: bg, borderRadius: 20, overflow: "hidden", boxShadow: "inset 0 0 0 1px rgba(0,0,0,.04)" }}>
      {children}
    </div>
    <CapRow />
  </div>
);

// ── console tokens (mirror of YoungestBlockTray) ──
const DIR_ROT: Record<string, number> = { up: -90, right: 0, down: 90, left: 180 };
const ArrowGlyph: React.FC<{ dir: string; size?: number; stroke?: string; w?: number }> = ({ dir, size = 22, stroke = "#fff", w = 3.2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${DIR_ROT[dir]}deg)` }} aria-hidden>
    <path d="M4 12 H16 M11 6 L17 12 L11 18" fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const LoopGlyph: React.FC<{ size?: number; stroke?: string }> = ({ size = 20, stroke = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M4 9 a7 7 0 0 1 12 -3 M4 9 V5 M4 9 H8 M20 15 a7 7 0 0 1 -12 3 M20 15 V19 M20 15 H16" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CHIP_BLUE = "linear-gradient(135deg,#5CA9FF,#3E86F0)";
const CHIP_GREEN = "linear-gradient(135deg,#34d399,#10b981)";
const GLOW = "0 0 0 4px rgba(255,226,120,.85)";

const Chip: React.FC<{ dir: string; live?: boolean }> = ({ dir, live }) => (
  <div data-testid="rj-chip" style={{ width: 32, height: 32, borderRadius: 9, background: CHIP_BLUE, border: "2px solid #fff", display: "grid", placeItems: "center", boxShadow: live ? GLOW : "0 2px 5px rgba(60,40,10,.2)", flexShrink: 0 }}>
    <ArrowGlyph dir={dir} size={17} />
  </div>
);
const RepeatChip: React.FC<{ n: number; live?: boolean }> = ({ n, live }) => (
  <div data-testid="rj-chip" style={{ height: 32, borderRadius: 9, background: CHIP_GREEN, border: "2px solid #fff", display: "flex", alignItems: "center", gap: 2, padding: "0 6px", boxShadow: live ? GLOW : "0 2px 5px rgba(60,40,10,.2)", flexShrink: 0 }}>
    <LoopGlyph size={14} /><ArrowGlyph dir="up" size={13} /><span style={{ color: "#fff", fontWeight: 900, fontSize: 12 }}>✕{n}</span>
  </div>
);
const PlanLane: React.FC<{ children?: React.ReactNode; empty?: string }> = ({ children, empty }) => (
  <div data-testid="rj-plan-lane" style={{ display: "flex", alignItems: "center", gap: 5, background: "#FBEEDD", border: "1.5px solid #F1DCC0", borderRadius: 12, padding: "6px 8px", minHeight: 44, boxShadow: "inset 0 2px 5px rgba(120,80,30,.14)", maxWidth: "96%" }}>
    {children ?? <span style={{ color: "#B08968", fontWeight: 800, fontSize: 12 }}>{empty}</span>}
  </div>
);
const PadBtn: React.FC<{ dir: string; glow?: boolean }> = ({ dir, glow }) => (
  <div style={{ width: 38, height: 38, borderRadius: 11, background: CHIP_BLUE, border: "3px solid #fff", display: "grid", placeItems: "center", boxShadow: glow ? `${GLOW}, 0 6px 12px rgba(62,134,240,.5)` : "0 4px 10px rgba(62,134,240,.4)" }}>
    <ArrowGlyph dir={dir} size={21} />
  </div>
);
const ArrowPad: React.FC<{ glow?: string; repeat?: boolean; repeatGlow?: boolean }> = ({ glow, repeat, repeatGlow }) => (
  <div data-testid="rj-arrow-pad" style={{ display: "flex", alignItems: "center", gap: 5, background: "#EAF2FF", border: "1.5px solid #D3E4FF", borderRadius: 15, padding: 7 }}>
    {["up", "left", "right", "down"].map((d) => <PadBtn key={d} dir={d} glow={glow === d} />)}
    {repeat && (
      <div style={{ width: 42, height: 38, borderRadius: 11, background: CHIP_GREEN, border: "3px solid #fff", display: "grid", placeItems: "center", boxShadow: repeatGlow ? `${GLOW}, 0 6px 12px rgba(16,185,129,.5)` : "0 4px 10px rgba(16,185,129,.4)" }}>
        <LoopGlyph size={20} />
      </div>
    )}
  </div>
);
const Go: React.FC<{ glow?: boolean }> = ({ glow }) => (
  <div data-testid="rj-go" role="img" aria-label="GO" style={{ width: 54, height: 54, borderRadius: "50%", background: "linear-gradient(135deg,#22C55E,#16A34A)", border: "4px solid #fff", display: "grid", placeItems: "center", color: "#fff", fontWeight: 900, fontSize: 17, boxShadow: glow ? "0 0 0 5px rgba(120,255,150,.55), 0 10px 22px rgba(34,197,94,.55)" : "0 8px 18px rgba(34,197,94,.5)" }}>GO</div>
);
const Finger: React.FC<{ style?: React.CSSProperties }> = ({ style }) => <div aria-hidden style={{ fontSize: 28, filter: "drop-shadow(0 2px 2px rgba(0,0,0,.25))", ...style }}>👆</div>;

// ── the play board ──
type Cell = { x: number; y: number; emoji: string; big?: boolean; asleep?: boolean };
const Grid: React.FC<{ cols: number; rows: number; cells: Cell[]; path?: { x: number; y: number }[]; dim?: boolean; cell?: number }> = ({ cols, rows, cells, path, dim, cell = 30 }) => {
  const S = cell, G = 3, P = 6;
  const at = (x: number, y: number) => ({ left: P + x * (S + G), top: P + y * (S + G) });
  return (
    <div data-testid="rj-grid" style={{ position: "relative", padding: P, background: "#8ec84a", borderRadius: 14, boxShadow: "inset 0 0 0 3px rgba(255,255,255,.5)" }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols},${S}px)`, gridTemplateRows: `repeat(${rows},${S}px)`, gap: G }}>
        {Array.from({ length: cols * rows }).map((_, i) => <div key={i} style={{ background: "rgba(255,255,255,.5)", borderRadius: 6 }} />)}
      </div>
      {path?.map((p, i) => { const a = at(p.x, p.y); return <div key={i} style={{ position: "absolute", left: a.left + S / 2 - 4, top: a.top + S / 2 - 4, width: 8, height: 8, borderRadius: 9, background: "rgba(255,255,255,.9)", border: "1px dashed #4a7a2a" }} />; })}
      {cells.map((c, i) => { const a = at(c.x, c.y); return <div key={i} style={{ position: "absolute", left: a.left, top: a.top, width: S, height: S, display: "grid", placeItems: "center", fontSize: c.big ? 24 : 20, animation: c.asleep ? undefined : "rj-scene-bob 1.8s ease-in-out infinite" }}>{c.emoji}</div>; })}
      {dim && <div style={{ position: "absolute", inset: 0, background: "rgba(20,20,55,.26)", borderRadius: 14 }} aria-hidden />}
      <style>{"@keyframes rj-scene-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}"}</style>
    </div>
  );
};

// analogy vignette card
const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 5, background: "#fff", borderRadius: 12, padding: "7px 9px", boxShadow: "0 3px 8px rgba(0,0,0,.1)", fontSize: 22 }}>{children}</div>
);
const Arrow2 = () => <span aria-hidden style={{ fontSize: 15, color: "#9aa3c7" }}>→</span>;
const Row: React.FC<{ children: React.ReactNode; gap?: number }> = ({ children, gap = 10 }) => <div style={{ display: "flex", alignItems: "center", gap }}>{children}</div>;
const Col: React.FC<{ children: React.ReactNode; gap?: number }> = ({ children, gap = 10 }) => <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap }}>{children}</div>;

// characters (emoji stand-ins in the diagram; the real sprites live on the maze)
const ROBO = "🤖", PIP = "👾", ZED = "🔭";

// ── the 19 beats ──
export const ROBO_JUNIOR_SCENES: Record<string, React.ComponentType<{ projectId?: string }>> = {
  // STEP 1 — events (press GO to start)
  "rj-power-hook": () => (
    <Scene bg="#cfe6ff">
      <Grid cols={3} rows={3} cells={[{ x: 1, y: 2, emoji: "😴", big: true, asleep: true }, { x: 2, y: 0, emoji: "☀️" }, { x: 0, y: 0, emoji: "🌤️" }]} dim />
    </Scene>
  ),
  "rj-power-go": () => (
    <Scene bg="#e7faef">
      <Row gap={14}>
        <div style={{ position: "relative" }}><Go glow /><Finger style={{ position: "absolute", right: -12, bottom: -14 }} /></div>
        <Arrow2 />
        <div style={{ fontSize: 40 }}>{ROBO}</div>
        <div style={{ fontSize: 22 }}>💡</div>
      </Row>
    </Scene>
  ),
  "rj-power-life": () => (
    <Scene bg="#fff4e0">
      <Col gap={8}>
        <Card>💡<Arrow2 />🔦</Card>
        <Card>🔔<Arrow2 />🎶</Card>
        <Card>⏰<Arrow2 />🙋</Card>
      </Col>
    </Scene>
  ),
  "rj-power-your-turn": () => (
    <Scene bg="#eef6ff">
      <Col gap={10}>
        <PlanLane><Chip dir="up" live /></PlanLane>
        <Row gap={12}><div style={{ position: "relative" }}><ArrowPad glow="up" /><Finger style={{ position: "absolute", left: 6, bottom: -16 }} /></div><Go /></Row>
      </Col>
    </Scene>
  ),
  // STEP 2 — sequencing (order)
  "rj-roll-hook": () => (
    <Scene bg="#dff0ff">
      <Grid cols={3} rows={4} cells={[{ x: 1, y: 3, emoji: ROBO, big: true }, { x: 1, y: 0, emoji: "🛝", big: true }]} path={[{ x: 1, y: 2 }, { x: 1, y: 1 }]} />
    </Scene>
  ),
  "rj-roll-order": () => (
    <Scene bg="#eef6ff">
      <Col gap={10}>
        <PlanLane><Chip dir="up" /><Chip dir="up" /><Chip dir="up" /></PlanLane>
        <Grid cols={3} rows={3} cell={26} cells={[{ x: 1, y: 2, emoji: ROBO }, { x: 1, y: 0, emoji: "🛝" }]} path={[{ x: 1, y: 1 }]} />
      </Col>
    </Scene>
  ),
  "rj-roll-life": () => (
    <Scene bg="#fff4e0">
      <Row gap={12}>
        <Col gap={4}><Card>🧦<Arrow2 />👟</Card><span style={{ fontSize: 22 }}>✅</span></Col>
        <Col gap={4}><Card>👟<Arrow2 />🧦</Card><span style={{ fontSize: 22 }}>❌</span></Col>
      </Row>
    </Scene>
  ),
  "rj-roll-your-turn": () => (
    <Scene bg="#eef6ff">
      <Col gap={10}>
        <PlanLane><Chip dir="up" /><Chip dir="up" /><Chip dir="up" live /></PlanLane>
        <Row gap={12}><div style={{ position: "relative" }}><ArrowPad glow="up" /><Finger style={{ position: "absolute", left: 6, bottom: -16 }} /></div><Go /></Row>
      </Col>
    </Scene>
  ),
  // STEP 3 — turns
  "rj-turn-hook": () => (
    <Scene bg="#dff0ff">
      <Grid cols={4} rows={4} cells={[{ x: 0, y: 3, emoji: ROBO, big: true }, { x: 3, y: 1, emoji: PIP, big: true }]} path={[{ x: 0, y: 2 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }]} />
    </Scene>
  ),
  "rj-turn-mix": () => (
    <Scene bg="#eef6ff">
      <Col gap={10}>
        <PlanLane><Chip dir="up" /><Chip dir="up" /><Chip dir="right" /><Chip dir="right" /></PlanLane>
        <Grid cols={4} rows={3} cell={24} cells={[{ x: 0, y: 2, emoji: ROBO }, { x: 3, y: 0, emoji: PIP }]} path={[{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]} />
      </Col>
    </Scene>
  ),
  "rj-turn-map": () => (
    <Scene bg="#f6ecd2">
      <div style={{ position: "relative", width: 160, height: 130 }}>
        <svg width="160" height="130" viewBox="0 0 160 130" aria-hidden>
          <path d="M30 105 V45 H120" fill="none" stroke="#a9743a" strokeWidth="4" strokeDasharray="7 7" strokeLinecap="round" />
        </svg>
        <div style={{ position: "absolute", left: 16, bottom: 8, fontSize: 26 }}>{ROBO}</div>
        <div style={{ position: "absolute", right: 6, top: 26, fontSize: 26 }}>❌</div>
        <div style={{ position: "absolute", right: 30, top: 24, fontSize: 22 }}>{PIP}</div>
        <Finger style={{ position: "absolute", left: 44, top: 30 }} />
      </div>
    </Scene>
  ),
  "rj-turn-your-turn": () => (
    <Scene bg="#eef6ff">
      <Col gap={10}>
        <PlanLane><Chip dir="up" /><Chip dir="up" /><Chip dir="right" live /></PlanLane>
        <Row gap={12}><div style={{ position: "relative" }}><ArrowPad glow="right" /><Finger style={{ position: "absolute", left: 92, bottom: -16 }} /></div><Go /></Row>
      </Col>
    </Scene>
  ),
  // STEP 4 — loops
  "rj-tower-hook": () => (
    <Scene bg="#dff0ff">
      <Row gap={12}>
        <Grid cols={2} rows={6} cell={22} cells={[{ x: 0, y: 5, emoji: ROBO }, { x: 0, y: 0, emoji: ZED }]} />
        <Col gap={4}><PlanLane><Chip dir="up" /><Chip dir="up" /><Chip dir="up" /><Chip dir="up" /><Chip dir="up" /></PlanLane><span style={{ fontSize: 24 }}>😅</span></Col>
      </Row>
    </Scene>
  ),
  "rj-tower-loop": () => (
    <Scene bg="#e9fbef">
      <Row gap={10}>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, opacity: 0.5 }}>{[0, 1, 2, 3, 4].map((i) => <Chip key={i} dir="up" />)}</div>
        <span aria-hidden style={{ fontSize: 26 }}>💨</span>
        <div style={{ transform: "scale(1.25)" }}><RepeatChip n={5} live /></div>
      </Row>
    </Scene>
  ),
  "rj-tower-life": () => (
    <Scene bg="#fff4e0">
      <Row gap={10}>
        {["🪥", "👏", "⚽"].map((e) => (
          <div key={e} style={{ position: "relative", display: "grid", placeItems: "center", width: 58, height: 58 }}>
            <svg width="56" height="56" viewBox="0 0 24 24" style={{ position: "absolute" }} aria-hidden><path d="M4 9 a7 7 0 0 1 12 -3 M4 9 V5 M4 9 H8 M20 15 a7 7 0 0 1 -12 3 M20 15 V19 M20 15 H16" fill="none" stroke="#f59e0b" strokeWidth="1.8" /></svg>
            <span style={{ fontSize: 26 }}>{e}</span>
          </div>
        ))}
      </Row>
    </Scene>
  ),
  "rj-tower-your-turn": () => (
    <Scene bg="#eef6ff">
      <Col gap={10}>
        <PlanLane><RepeatChip n={5} live /></PlanLane>
        <Row gap={12}><div style={{ position: "relative" }}><ArrowPad repeat repeatGlow /><Finger style={{ position: "absolute", right: 2, bottom: -16 }} /></div><Go /></Row>
      </Col>
    </Scene>
  ),
  // STEP 5 — recap + celebrate
  "rj-party-three": () => (
    <Scene bg="#f3eeff">
      <Col gap={10}>
        <Row gap={8}>
          <Col gap={2}><div style={{ background: "#ECFDF5", border: "2px solid #16a34a", borderRadius: 12, padding: "6px 10px" }}><Go /></div></Col>
          <div style={{ background: "#EFF6FF", border: "2px solid #2563eb", borderRadius: 12, padding: 8 }}><Row gap={3}><Chip dir="up" /><Chip dir="right" /><Chip dir="up" /></Row></div>
          <div style={{ background: "#F5F3FF", border: "2px solid #7c3aed", borderRadius: 12, padding: 8 }}><RepeatChip n={5} /></div>
        </Row>
        <div style={{ fontSize: 34 }}>{ROBO}👍</div>
      </Col>
    </Scene>
  ),
  "rj-party-go": () => (
    <Scene bg="#eafaf0">
      <Col gap={10}>
        <div style={{ fontSize: 40 }}>🎪</div>
        <Row gap={12}><PlanLane><Chip dir="up" live /></PlanLane><Go glow /></Row>
      </Col>
    </Scene>
  ),
  "rj-party-crew": () => (
    <Scene bg="#fff0f6">
      <div style={{ position: "relative", display: "grid", placeItems: "center", width: "100%", height: "100%" }}>
        <div style={{ position: "absolute", top: 6, fontSize: 30 }}>🎉🎊✨</div>
        <div style={{ fontSize: 36, display: "flex", gap: 6, animation: "rj-scene-bob 1.2s ease-in-out infinite" }}><span>{ROBO}</span><span>{PIP}</span><span>{ZED}</span></div>
        <div style={{ position: "absolute", bottom: 4, fontSize: 30 }}>🎪🎈🎈</div>
      </div>
    </Scene>
  ),
};
