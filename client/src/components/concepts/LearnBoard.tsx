import type { CSSProperties } from "react";

// House-style tokens + entry motion, inlined so this board has ZERO heavy imports
// (nothing pulls in the store/supabase graph) and a preview harness can mount it
// standalone. Mirrors LessonDiagrams' INK / OPEN_GREEN / fx.
const INK = "#2b3350", OPEN_GREEN = "#2b8a3e";
const OVERSHOOT = "cubic-bezier(.34,1.56,.64,1)", EASE = "cubic-bezier(.22,.8,.36,1)";
function fx(name: string, delay: number, dur = 0.38): CSSProperties {
  const curve = name === "ld-drop" || name === "ld-stamp" ? OVERSHOOT : EASE;
  return { animation: `${name} ${dur}s ${curve} ${delay}s both`, transformBox: "fill-box", transformOrigin: "center" };
}

/** The clean teaching-diagram objective / recap board — the lesson's THREE core
 *  ideas as white tiles with ink-outlined mini-diagrams (candy fills are the
 *  manipulatives). Grade-1: three concepts, not five — "many ways" folds into
 *  number bonds, "make a ten" into friends of ten. `objective` numbers the tiles
 *  under a mauve header; `recap` swaps in green check stamps + a green header.
 *  Renders DIRECTLY on the LabConcepts slide (no white panel of its own — the slide
 *  is already the card). Its own module so a harness can mount it standalone. */
export function LearnBoard({ variant }: { variant: "objective" | "recap" }) {
  const recap = variant === "recap";
  const P = "#f5588f", B = "#5b8def", G = "#f4b942"; // candy manipulative colours
  const MAUVE = "#8839ef", SUB = "#7a8296"; // fixed colours: the board is always white
  const Shine = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
    <ellipse cx={cx - r * 0.3} cy={cy - r * 0.32} rx={r * 0.32} ry={r * 0.2} fill="rgba(255,255,255,.55)" />
  );
  const Frame10 = ({ fill }: { fill: (string | null)[] }) => {
    const cell = 16, gap = 4, x0 = 29, y0 = 18;
    return <>{fill.map((f, i) => {
      const r = Math.floor(i / 5), c = i % 5, x = x0 + c * (cell + gap), y = y0 + r * (cell + gap);
      return <g key={i}>
        <rect x={x} y={y} width={cell} height={cell} rx={4} fill={f ?? "#fff"} stroke={f ? INK : "#c3cadb"} strokeWidth={1.8} strokeDasharray={f ? undefined : "3 3"} />
        {f ? <Shine cx={x + cell / 2} cy={y + cell / 2} r={cell / 2} /> : null}
      </g>;
    })}</>;
  };
  // 1) NUMBER BONDS — a concrete bond WITH numbers: 5 = 2 + 3
  const Bond = () => (
    <svg viewBox="0 0 130 92" width="100%" height="100%">
      <line x1={65} y1={40} x2={41} y2={62} stroke={INK} strokeWidth={2.8} opacity={0.5} strokeLinecap="round" />
      <line x1={65} y1={40} x2={89} y2={62} stroke={INK} strokeWidth={2.8} opacity={0.5} strokeLinecap="round" />
      <circle cx={65} cy={28} r={21} fill={G} stroke={INK} strokeWidth={2.6} /><Shine cx={65} cy={28} r={21} />
      <text x={65} y={36} textAnchor="middle" fontSize={22} fontWeight={900} fill="#fff">5</text>
      <circle cx={41} cy={68} r={16} fill={P} stroke={INK} strokeWidth={2.6} /><Shine cx={41} cy={68} r={16} />
      <text x={41} y={75} textAnchor="middle" fontSize={17} fontWeight={900} fill="#fff">2</text>
      <circle cx={89} cy={68} r={16} fill={B} stroke={INK} strokeWidth={2.6} /><Shine cx={89} cy={68} r={16} />
      <text x={89} y={75} textAnchor="middle" fontSize={17} fontWeight={900} fill="#fff">3</text>
    </svg>
  );
  // 2) FRIENDS OF TEN — a distinct pair that makes ten: 6 pink + 4 blue
  const Ten = () => <svg viewBox="0 0 130 92" width="100%" height="100%"><Frame10 fill={[...Array(6).fill(P), ...Array(4).fill(B)]} /></svg>;
  // 3) MISSING PART — 7 pink known, 3 missing (empty + ?), on-brand pink
  const Missing = () => (
    <svg viewBox="0 0 130 92" width="100%" height="100%">
      <Frame10 fill={[...Array(7).fill(P), null, null, null]} />
      <circle cx={97} cy={46} r={13} fill="#fff" stroke={INK} strokeWidth={2.6} />
      <text x={97} y={52} textAnchor="middle" fontSize={18} fontWeight={900} fill={INK}>?</text>
    </svg>
  );
  // Each goal names its MATHEMATICS, not just its topic: "Number bonds" alone tells a
  // teacher scanning this board nothing about what the child will be able to do.
  const CONCEPTS = [
    { label: "Number bonds", sub: "Find two parts that make a whole", accent: G, Diag: Bond },
    { label: "Friends of ten", sub: "Find two parts that make 10", accent: B, Diag: Ten },
    { label: "Missing part", sub: "Find the missing part", accent: P, Diag: Missing },
  ];
  // Tiles FLEX-SHRINK (flex:1 1 0, minWidth:0) so the 3-tile row fits any panel
  // width — the slide's design width scales with panel aspect ratio, so a fixed
  // width would overflow on a narrow/portrait panel. The SVG diagrams are fluid.
  const Tile = ({ c, i }: { c: (typeof CONCEPTS)[number]; i: number }) => (
    <div style={{ position: "relative", flex: "1 1 0", minWidth: 0, maxWidth: 200, background: "#fff", border: `1.8px solid ${recap ? "#bfe3c6" : "#e4e7f0"}`, borderRadius: 18, boxShadow: "0 5px 12px rgba(43,51,80,.09)", padding: "15px 12px 13px", display: "flex", flexDirection: "column", alignItems: "center", gap: 9, ...fx("ld-rise", 0.14 + i * 0.11) }}>
      <div style={{ position: "absolute", top: 10, left: 10, width: 23, height: 23, borderRadius: "50%", background: recap ? OPEN_GREEN : "#f1f3f9", color: recap ? "#fff" : SUB, display: "grid", placeItems: "center", fontWeight: 900, fontSize: 12.5, ...(recap ? fx("ld-stamp", 0.5 + i * 0.12) : {}) }}>{recap ? "✓" : i + 1}</div>
      <div style={{ width: "100%", maxWidth: 126, aspectRatio: "130 / 92" }}><c.Diag /></div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, maxWidth: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, maxWidth: "100%" }}>
          <span style={{ flexShrink: 0, width: 10, height: 10, borderRadius: "50%", background: c.accent }} />
          <span style={{ fontWeight: 800, fontSize: 15.5, color: INK, textAlign: "center", lineHeight: 1.1 }}>{c.label}</span>
        </div>
        <span style={{ fontWeight: 600, fontSize: 12.5, color: SUB, textAlign: "center", lineHeight: 1.15 }}>{c.sub}</span>
      </div>
    </div>
  );
  return (
    <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, padding: "10px 16px" }}>
      <style>{`
@keyframes ld-rise { from { opacity:0; transform:translateY(9px) } to { opacity:1; transform:none } }
@keyframes ld-drop { 0% { opacity:0; transform:translateY(-14px) } 70% { opacity:1; transform:translateY(3px) } 100% { opacity:1; transform:none } }
@keyframes ld-stamp { 0% { opacity:0; transform:scale(2.1) } 100% { opacity:1; transform:scale(1) } }`}</style>
      <div style={{ textAlign: "center", ...fx("ld-drop", 0) }}>
        <span style={{ fontWeight: 900, fontSize: 15, letterSpacing: "1.5px", color: recap ? OPEN_GREEN : MAUVE }}>{recap ? "✅  YOU LEARNED ALL THREE" : "🎯  WHAT YOU’LL LEARN TONIGHT"}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 14, width: "100%", maxWidth: 660, margin: "0 auto" }}>
        {CONCEPTS.map((c, i) => <Tile key={c.label} c={c} i={i} />)}
      </div>
      <div style={{ textAlign: "center", fontWeight: 600, fontSize: 15, color: SUB, ...fx("ld-rise", 0.5) }}>{recap ? "You made number bonds, learned the friends of ten, and found the missing part!" : "A number can be split into two parts. That is a number bond."}</div>
    </div>
  );
}
