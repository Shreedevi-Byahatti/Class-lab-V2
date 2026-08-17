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

/** The clean teaching-diagram objective / recap board — the night's five ideas as
 *  white tiles with ink-outlined mini-diagrams (candy fills are the manipulatives,
 *  the frame is coding-beat house style, NOT candy-shop decoration). Laid out in two
 *  rows (3 + 2) so it fills the slide as one composed panel. `objective` numbers the
 *  tiles 1–5 under a mauve "what you'll learn" header; `recap` swaps in green check
 *  stamps + a green "you learned all five" header. Rendered DIRECTLY as the slide
 *  (not via FigureSlide) so it isn't squeezed into the 250px figure slot.
 *
 *  Its OWN module (not inside ConceptBeats) so a preview harness can import it
 *  without dragging in the supabase-heavy ConceptBeats module graph. */
export function LearnBoard({ variant }: { variant: "objective" | "recap" }) {
  const recap = variant === "recap";
  const P = "#f5588f", B = "#5b8def", G = "#f4b942", O = "#ef8f3c", GRN = "#37a84a"; // candy manipulative colours
  const MAUVE = "#8839ef", SUB = "#7a8296"; // fixed colours: the board is always white
  const Shine = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
    <ellipse cx={cx - r * 0.3} cy={cy - r * 0.32} rx={r * 0.32} ry={r * 0.2} fill="rgba(255,255,255,.55)" />
  );
  // the shared ten-frame manipulative: candy fills, INK outlines.
  const Frame10 = ({ fill, x0 = 25 }: { fill: (string | null)[]; x0?: number }) => {
    const cell = 14, gap = 3.5, y0 = 14;
    return <>{fill.map((f, i) => {
      const r = Math.floor(i / 5), c = i % 5, x = x0 + c * (cell + gap), y = y0 + r * (cell + gap);
      return <g key={i}>
        <rect x={x} y={y} width={cell} height={cell} rx={3.5} fill={f ?? "#fff"} stroke={f ? INK : "#c3cadb"} strokeWidth={1.7} strokeDasharray={f ? undefined : "3 3"} />
        {f ? <Shine cx={x + cell / 2} cy={y + cell / 2} r={cell / 2} /> : null}
      </g>;
    })}</>;
  };
  const Bond = () => (
    <svg viewBox="0 0 110 80" width={110} height={80}>
      <line x1={55} y1={33} x2={33} y2={60} stroke={INK} strokeWidth={2.6} strokeLinecap="round" opacity={0.5} />
      <line x1={55} y1={33} x2={77} y2={60} stroke={INK} strokeWidth={2.6} strokeLinecap="round" opacity={0.5} />
      <circle cx={55} cy={24} r={18} fill={G} stroke={INK} strokeWidth={2.4} /><Shine cx={55} cy={24} r={18} />
      <circle cx={33} cy={62} r={14} fill={P} stroke={INK} strokeWidth={2.4} /><Shine cx={33} cy={62} r={14} />
      <circle cx={77} cy={62} r={14} fill={B} stroke={INK} strokeWidth={2.4} /><Shine cx={77} cy={62} r={14} />
    </svg>
  );
  const Many = () => {
    const rows = [[2, 3], [1, 4], [3, 2]], cell = 13, gap = 3, x0 = 22;
    return <svg viewBox="0 0 110 80" width={110} height={80}>{rows.map((r, ri) => {
      const y = 8 + ri * 23;
      const bstart = x0 + r[0] * (cell + gap) + 4;
      const tiles = [
        ...Array.from({ length: r[0] }, (_, k) => ({ x: x0 + k * (cell + gap), fill: P })),
        ...Array.from({ length: r[1] }, (_, k) => ({ x: bstart + k * (cell + gap), fill: B })),
      ];
      return <g key={ri}>{tiles.map((t, k) => <rect key={k} x={t.x} y={y} width={cell} height={15} rx={3.5} fill={t.fill} stroke={INK} strokeWidth={1.6} />)}</g>;
    })}</svg>;
  };
  const Ten = () => <svg viewBox="0 0 110 80" width={110} height={80}><Frame10 fill={[...Array(5).fill(P), ...Array(5).fill(B)]} /></svg>;
  const Missing = () => (
    <svg viewBox="0 0 110 80" width={110} height={80}>
      <Frame10 fill={[...Array(7).fill(O), null, null, null]} />
      <circle cx={72} cy={49} r={11} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <text x={72} y={55} textAnchor="middle" fontSize={16} fontWeight={900} fill={INK}>?</text>
    </svg>
  );
  const MakeTen = () => (
    <svg viewBox="0 0 110 80" width={110} height={80}>
      <Frame10 fill={[...Array(5).fill(P), ...Array(5).fill(B)]} x0={18} />
      <text x={92} y={30} fontSize={18} fontWeight={900} fill={INK}>+</text>
      {[27, 42, 57].map((cy) => <circle key={cy} cx={102} cy={cy} r={6.5} fill={P} stroke={INK} strokeWidth={1.7} />)}
    </svg>
  );
  const CONCEPTS = [
    { label: "Number bonds", accent: G, Diag: Bond },
    { label: "Many ways", accent: P, Diag: Many },
    { label: "Friends of ten", accent: B, Diag: Ten },
    { label: "Missing part", accent: O, Diag: Missing },
    { label: "Make a ten", accent: GRN, Diag: MakeTen },
  ];
  const Tile = ({ c, i }: { c: (typeof CONCEPTS)[number]; i: number }) => (
    <div style={{ position: "relative", width: 172, background: "#fff", border: `1.8px solid ${recap ? "#bfe3c6" : "#e4e7f0"}`, borderRadius: 16, boxShadow: "0 4px 10px rgba(43,51,80,.08)", padding: "13px 10px 12px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, ...fx("ld-rise", 0.12 + i * 0.09) }}>
      <div style={{ position: "absolute", top: 9, left: 9, width: 22, height: 22, borderRadius: "50%", background: recap ? OPEN_GREEN : "#f1f3f9", color: recap ? "#fff" : SUB, display: "grid", placeItems: "center", fontWeight: 900, fontSize: 12, ...(recap ? fx("ld-stamp", 0.5 + i * 0.1) : {}) }}>{recap ? "✓" : i + 1}</div>
      <div style={{ height: 80, display: "grid", placeItems: "center" }}><c.Diag /></div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 9, height: 9, borderRadius: "50%", background: c.accent }} />
        <span style={{ fontWeight: 800, fontSize: 15, color: INK }}>{c.label}</span>
      </div>
    </div>
  );
  const Row = ({ from, to }: { from: number; to: number }) => (
    <div style={{ display: "flex", justifyContent: "center", gap: 13 }}>
      {CONCEPTS.slice(from, to).map((c, k) => <Tile key={c.label} c={c} i={from + k} />)}
    </div>
  );
  // NO white panel of our own — the LabConcepts slide is already the board/card.
  // We render the header + tiles + caption directly onto it (the white tiles pop
  // against that slide surface); wrapping this in another white container was a
  // box-in-a-box mistake.
  return (
    <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 15, padding: "8px 14px" }}>
      <style>{`
@keyframes ld-rise { from { opacity:0; transform:translateY(9px) } to { opacity:1; transform:none } }
@keyframes ld-drop { 0% { opacity:0; transform:translateY(-14px) } 70% { opacity:1; transform:translateY(3px) } 100% { opacity:1; transform:none } }
@keyframes ld-stamp { 0% { opacity:0; transform:scale(2.1) } 100% { opacity:1; transform:scale(1) } }`}</style>
      <div style={{ textAlign: "center", ...fx("ld-drop", 0) }}>
        <span style={{ fontWeight: 900, fontSize: 14, letterSpacing: "1.5px", color: recap ? OPEN_GREEN : MAUVE }}>{recap ? "✅  YOU LEARNED ALL FIVE" : "🎯  WHAT YOU’LL LEARN TONIGHT"}</span>
      </div>
      <Row from={0} to={3} />
      <Row from={3} to={5} />
      <div style={{ textAlign: "center", marginTop: 2, fontWeight: 600, fontSize: 14.5, color: SUB, ...fx("ld-rise", 0.6) }}>{recap ? "You made bonds, found the missing part, and made a ten. You did it!" : "Split a whole into two parts. That is a number bond."}</div>
    </div>
  );
}
