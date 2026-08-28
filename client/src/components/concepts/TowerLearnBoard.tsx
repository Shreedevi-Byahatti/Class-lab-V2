import type { CSSProperties } from "react";

// House-style tokens + entry motion, inlined so this board has ZERO heavy imports
// (nothing pulls in the store/supabase graph) and a preview harness can mount it
// standalone. Mirrors LearnBoard / LessonDiagrams' INK / OPEN_GREEN / fx.
const INK = "#2b3350", OPEN_GREEN = "#2b8a3e";
const OVERSHOOT = "cubic-bezier(.34,1.56,.64,1)", EASE = "cubic-bezier(.22,.8,.36,1)";
function fx(name: string, delay: number, dur = 0.38): CSSProperties {
  const curve = name === "ld-drop" || name === "ld-stamp" ? OVERSHOOT : EASE;
  return { animation: `${name} ${dur}s ${curve} ${delay}s both`, transformBox: "fill-box", transformOrigin: "center" };
}

/** The tower analogue of LearnBoard: the place-value lesson's THREE core ideas as
 *  clean white tiles with ink-outlined mini-diagrams in the crane game's clay/glow
 *  palette. `objective` numbers the tiles under a mauve "what you'll learn" header;
 *  `recap` swaps in green check stamps + a green "you learned it" header. Renders
 *  DIRECTLY on the LabConcepts slide (the slide is already the card). Its own module
 *  so a preview harness can mount it standalone. */
export function TowerLearnBoard({ variant }: { variant: "objective" | "recap" }) {
  const recap = variant === "recap";
  const CLAY = "#E4572E", CLAYD = "#BC3F1B", GLOW = "#FFCB4D", TEAL = "#0E7C7B", PURPLE = "#7A4FB5";
  const MAUVE = "#8839ef", SUB = "#7a8296"; // the board is always white

  // A base-ten unit block with warm glowing windows: rooms=clay, floors=teal, towers=purple
  // (the crane game's colour code, so the board never teaches a different unit colour).
  const Block = ({ x, y, w, h, cols, rows, fill = CLAY }: { x: number; y: number; w: number; h: number; cols: number; rows: number; fill?: string }) => {
    const pad = 3.5, gx = (w - pad * 2) / cols, gy = (h - pad * 2) / rows, win = Math.min(gx, gy) * 0.56;
    const wins = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      wins.push(<rect key={`${r}-${c}`} x={x + pad + c * gx + (gx - win) / 2} y={y + pad + r * gy + (gy - win) / 2} width={win} height={win} rx={1.4} fill={GLOW} />);
    return <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill={fill} stroke={INK} strokeWidth={2.4} />
      {wins}
    </g>;
  };

  // 1) ROOMS, FLOORS, TOWERS — the base-ten units, small → big (room, floor, tower).
  const Units = () => (
    <svg viewBox="0 0 130 92" width="100%" height="100%">
      <Block x={10} y={62} w={18} h={18} cols={1} rows={1} />
      <Block x={40} y={46} w={40} h={34} cols={5} rows={2} fill={TEAL} />
      <Block x={94} y={12} w={26} h={68} cols={2} rows={7} fill={PURPLE} />
    </svg>
  );

  // 2) TRADE 10 UP — ten loose rooms become one whole floor (10 → 1).
  const Trade = () => {
    const cell = 8.5, gap = 3, x0 = 8, y0 = 30;
    const rooms = [];
    for (let i = 0; i < 10; i++) { const r = Math.floor(i / 5), c = i % 5; rooms.push(<g key={i}><rect x={x0 + c * (cell + gap)} y={y0 + r * (cell + gap)} width={cell} height={cell} rx={2} fill={CLAY} stroke={INK} strokeWidth={1.5} /><rect x={x0 + c * (cell + gap) + cell * 0.28} y={y0 + r * (cell + gap) + cell * 0.28} width={cell * 0.44} height={cell * 0.44} rx={1} fill={GLOW} /></g>); }
    return (
      <svg viewBox="0 0 130 92" width="100%" height="100%">
        {rooms}
        <path d="M64 46 h13 M73 42 l5 4 l-5 4" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Block x={84} y={35} w={40} h={22} cols={5} rows={1} fill={TEAL} />
      </svg>
    );
  };

  // 3) ZERO HOLDS A PLACE — a 3-place plate (towers · floors · rooms) with the
  //    middle place EMPTY and marked 0, so 406 stays 406 and never slumps to 46.
  const Zero = () => {
    const y = 26, h = 40, w = 36, xs = [7, 47, 87];
    return (
      <svg viewBox="0 0 130 92" width="100%" height="100%">
        {/* towers place — one tall block */}
        <rect x={xs[0]} y={y} width={w} height={h} rx={5} fill="#fff" stroke="#c3cadb" strokeWidth={1.6} />
        <Block x={xs[0] + 12} y={y + 6} w={12} h={h - 12} cols={1} rows={4} fill={PURPLE} />
        {/* floors place — EMPTY, a real place holding a zero */}
        <rect x={xs[1]} y={y} width={w} height={h} rx={5} fill="#fff" stroke={INK} strokeWidth={2} strokeDasharray="4 3" />
        <text x={xs[1] + w / 2} y={y + h / 2 + 8} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>0</text>
        {/* rooms place — a few loose rooms */}
        <rect x={xs[2]} y={y} width={w} height={h} rx={5} fill="#fff" stroke="#c3cadb" strokeWidth={1.6} />
        <g>
          {[0, 1, 2].map((i) => <g key={i}><rect x={xs[2] + 6 + (i % 2) * 13} y={y + 8 + Math.floor(i / 2) * 13} width={10} height={10} rx={2} fill={CLAY} stroke={INK} strokeWidth={1.4} /><rect x={xs[2] + 9 + (i % 2) * 13} y={y + 11 + Math.floor(i / 2) * 13} width={4} height={4} rx={1} fill={GLOW} /></g>)}
        </g>
      </svg>
    );
  };

  // Each goal pairs the MATHS word with the story word, rather than carrying the
  // metaphor alone: a teacher scanning this board saw no place-value vocabulary at
  // all. "Trade 10 up" also had to go — that is regrouping (2.NBT.B.7), which this
  // lesson deliberately does NOT teach; it teases it on the closing screen. It was
  // promising something the lesson then defers.
  const CONCEPTS = [
    { label: "Ones, tens, hundreds", sub: "rooms, floors, towers", accent: CLAY, Diag: Units },
    { label: "10 ones make 1 ten", sub: "and 10 tens make 1 hundred", accent: TEAL, Diag: Trade },
    { label: "Zero shows an empty place", sub: "406 is not 46", accent: MAUVE, Diag: Zero },
  ];
  // Tiles FLEX-SHRINK (flex:1 1 0, minWidth:0) so the 3-tile row fits any panel width.
  const Tile = ({ c, i }: { c: (typeof CONCEPTS)[number]; i: number }) => (
    <div style={{ position: "relative", flex: "1 1 0", minWidth: 0, maxWidth: 200, background: "#fff", border: `1.8px solid ${recap ? "#bfe3c6" : "#e4e7f0"}`, borderRadius: 18, boxShadow: "0 5px 12px rgba(43,51,80,.09)", padding: "15px 12px 13px", display: "flex", flexDirection: "column", alignItems: "center", gap: 9, ...fx("ld-rise", 0.14 + i * 0.11) }}>
      <div style={{ position: "absolute", top: 10, left: 10, width: 23, height: 23, borderRadius: "50%", background: recap ? OPEN_GREEN : "#f1f3f9", color: recap ? "#fff" : SUB, display: "grid", placeItems: "center", fontWeight: 900, fontSize: 12.5, ...(recap ? fx("ld-stamp", 0.5 + i * 0.12) : {}) }}>{recap ? "✓" : i + 1}</div>
      <div style={{ width: "100%", maxWidth: 126, aspectRatio: "130 / 92" }}><c.Diag /></div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, maxWidth: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, maxWidth: "100%" }}>
          <span style={{ flexShrink: 0, width: 10, height: 10, borderRadius: "50%", background: c.accent }} />
          <span style={{ fontWeight: 800, fontSize: 14.5, color: INK, textAlign: "center", lineHeight: 1.15 }}>{c.label}</span>
        </div>
        <span style={{ fontWeight: 600, fontSize: 12, color: SUB, textAlign: "center", lineHeight: 1.15 }}>{c.sub}</span>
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
        <span style={{ fontWeight: 900, fontSize: 15, letterSpacing: "1.5px", color: recap ? OPEN_GREEN : MAUVE }}>{recap ? "✅  YOU’RE A TOWER CREW STAR" : "🎯  WHAT YOU’LL LEARN TODAY"}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 14, width: "100%", maxWidth: 660, margin: "0 auto" }}>
        {CONCEPTS.map((c, i) => <Tile key={c.label} c={c} i={i} />)}
      </div>
      <div style={{ textAlign: "center", fontWeight: 600, fontSize: 15, color: SUB, ...fx("ld-rise", 0.5) }}>{recap ? "You read hundreds, tens and ones — and gave zero its own place!" : "10 rooms make a floor, and 10 floors make a tower."}</div>
    </div>
  );
}
