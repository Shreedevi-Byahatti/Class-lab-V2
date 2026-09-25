import type { ComponentType } from "react";

/**
 * The Times-Table Machine (Grade 5-6 Python blocks): CODED concept diagrams for
 * the explainer slides (`explainer.diagram`, `layout: "wide"`). Coded, not
 * painted, because the Python on them has to be exactly the Python the child's
 * blocks write. Each is ONE idea read top to bottom: the block, then what it
 * does. Authored at 380 wide for the wide layout's ~414px figure slot, so type
 * lands at 16-18px on screen (the first cut was 520 wide and read at 10px).
 */

const INK = "#1e293b", MUTE = "#64748b", LINE = "#dbeafe", PAPER = "#fffdf5";
const ORANGE = "#f59e0b", BLUE = "#3b82f6", PURPLE = "#8b5cf6", GREEN = "#16a34a", TEAL = "#0ea5e9", PINK = "#be185d";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS = "Inter, system-ui, sans-serif";
const W = 380;

function Svg({ children, h }: { children: React.ReactNode; h: number }) {
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" style={{ display: "block", maxHeight: 480 }} role="img" aria-hidden>
      {children}
    </svg>
  );
}

/** A Python block as the canvas draws it. Width follows the text. */
function Block({ x, y, color, text, size = 15, w }: { x: number; y: number; color: string; text: string; size?: number; w?: number }) {
  const width = w ?? Math.round(text.length * size * 0.62 + 24);
  return (
    <g>
      <rect x={x} y={y} width={width} height={size + 18} rx={9} fill={color} />
      <text x={x + 12} y={y + size + 5} fontFamily={MONO} fontSize={size} fontWeight={700} fill="#fff">{text}</text>
    </g>
  );
}

function Down({ x, y, len = 26, color = MUTE }: { x: number; y: number; len?: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <line x1={x} y1={y} x2={x} y2={y + len} />
      <polyline points={`${x - 7},${y + len - 8} ${x},${y + len} ${x + 7},${y + len - 8}`} />
    </g>
  );
}

function Label({ x, y, text, color = MUTE, size = 14, anchor = "start", weight = 800 }: { x: number; y: number; text: string; color?: string; size?: number; anchor?: "start" | "middle" | "end"; weight?: number }) {
  return <text x={x} y={y} fontSize={size} fontWeight={weight} fill={color} textAnchor={anchor} fontFamily={SANS}>{text}</text>;
}

/** A slice of Anya's homework sheet. */
function Sheet({ x, y, w, rows, title, size = 16 }: { x: number; y: number; w: number; rows: string[]; title?: string; size?: number }) {
  const rowH = size + 10;
  const h = 18 + rows.length * rowH + (title ? size + 16 : 0);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={PAPER} stroke="#e2e8f0" strokeWidth={1.5} />
      <line x1={x + 20} y1={y} x2={x + 20} y2={y + h} stroke="#fca5a5" strokeWidth={1.5} />
      {title && <text x={x + 30} y={y + size + 12} fontSize={size + 1} fontWeight={800} fill={INK} fontFamily="'Comic Sans MS','Chalkboard SE',cursive">{title}</text>}
      {rows.map((r, i) => {
        const ry = y + (title ? size + 16 : 0) + 12 + (i + 1) * rowH - 8;
        return (
          <g key={i}>
            <line x1={x + 24} y1={ry + 6} x2={x + w - 10} y2={ry + 6} stroke={LINE} strokeWidth={1} />
            <text x={x + 30} y={ry} fontFamily={MONO} fontSize={size} fontWeight={800} fill={INK}>{r}</text>
          </g>
        );
      })}
    </g>
  );
}

// print("...") → the words appear
function PrintDiagram() {
  return (
    <Svg h={330}>
      <Label x={10} y={20} text="YOUR BLOCK" />
      <Block x={10} y={30} color={ORANGE} text={'print("Times-Table Machine")'} size={14} />
      <Down x={130} y={72} />
      <Label x={10} y={122} text="ANYA'S SHEET" />
      <Sheet x={10} y={132} w={300} rows={[]} title="Times-Table Machine" size={18} />
      <Label x={10} y={222} text="No quotes? Python works it out first:" color={INK} size={15} />
      <Block x={10} y={236} color={ORANGE} text="print(7 * 5)" size={15} />
      <g stroke={MUTE} strokeWidth={3} fill="none" strokeLinecap="round"><line x1={158} y1={253} x2={194} y2={253} /><polyline points="186,246 194,253 186,260" /></g>
      <Sheet x={204} y={232} w={90} rows={["35"]} size={18} />
    </Svg>
  );
}

// number = int(input(...)) → a box that remembers what Anya typed
function InputDiagram() {
  return (
    <Svg h={420}>
      <circle cx={30} cy={30} r={22} fill="#ede9fe" stroke="#c4b5fd" strokeWidth={2} />
      <text x={30} y={38} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={800} fill="#4c1d95">7</text>
      <Label x={62} y={36} text="Anya types 7" color="#6d28d9" size={16} />
      <Down x={30} y={56} len={22} />
      <Block x={10} y={84} color={BLUE} text={'number = int(input("Which table? "))'} size={13} />
      <Down x={120} y={120} len={24} color={BLUE} />
      <rect x={70} y={150} width={100} height={58} rx={10} fill="#eff6ff" stroke={BLUE} strokeWidth={3} />
      <text x={120} y={190} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={800} fill={INK}>7</text>
      <Label x={186} y={172} text="a box called" color={BLUE} size={15} />
      <Label x={186} y={192} text="number" color={BLUE} size={17} />
      <Down x={120} y={214} len={24} />
      <Block x={10} y={244} color={ORANGE} text={'print(number, "x", 1, "=", number * 1)'} size={12.5} />
      <Down x={120} y={280} len={24} />
      <Sheet x={60} y={308} w={160} rows={["7 x 1 = 7"]} size={18} />
      <Label x={10} y={400} text="int( ) turns Anya's typing into a number." color={INK} size={15} />
    </Svg>
  );
}

// for i in range(1, 11): → i takes 1 … 10, the print runs each time
function LoopDiagram() {
  const is = Array.from({ length: 11 }, (_, k) => k + 1);
  return (
    <Svg h={400}>
      <Block x={10} y={10} color={PURPLE} text="for i in range(1, 11):" size={16} />
      <Block x={34} y={50} color={ORANGE} text={'print(number, "x", i, "=", number * i)'} size={12} />
      <Label x={10} y={116} text="i counts, and the print runs each time:" color={INK} size={15} />
      {is.map((v, k) => {
        const col = k % 6, row = Math.floor(k / 6);
        const cx = 30 + col * 58, cy = 150 + row * 50, stop = v === 11;
        return (
          <g key={v}>
            <circle cx={cx} cy={cy} r={20} fill={stop ? "#f8fafc" : "#f5f3ff"} stroke={stop ? "#cbd5e1" : PURPLE} strokeWidth={2.5} strokeDasharray={stop ? "5 4" : undefined} />
            <text x={cx} y={cy + 7} textAnchor="middle" fontFamily={MONO} fontSize={18} fontWeight={800} fill={stop ? "#94a3b8" : "#5b21b6"}>{v}</text>
          </g>
        );
      })}
      <Label x={298} y={206} text="stops" color="#b91c1c" size={14} />
      <Label x={298} y={222} text="BEFORE 11" color="#b91c1c" size={14} />
      <Sheet x={10} y={246} w={220} rows={["7 x 1 = 7", "7 x 2 = 14", "…", "7 x 10 = 70"]} size={16} />
      <Label x={246} y={296} text="4 blocks," color={PURPLE} size={18} />
      <Label x={246} y={320} text="10 rows." color={PURPLE} size={18} />
    </Svg>
  );
}

// def print_table(number): … then call it with different numbers
function DefDiagram() {
  return (
    <Svg h={420}>
      <rect x={4} y={4} width={372} height={140} rx={14} fill="#f0fdf4" stroke={GREEN} strokeWidth={2.5} />
      <Label x={18} y={28} text="THE RECIPE (written once)" color={GREEN} size={14} />
      <Block x={18} y={38} color={GREEN} text="def print_table(number):" size={15} />
      <Block x={40} y={76} color={PURPLE} text="for i in range(1, 11):" size={13} />
      <Block x={60} y={108} color={ORANGE} text={'print(number, "x", i, …)'} size={12} w={220} />
      <Label x={10} y={178} text="Nothing prints until you CALL it:" color={INK} size={15} />
      <Block x={10} y={192} color={GREEN} text="print_table(7)" size={15} />
      <Sheet x={190} y={188} w={150} rows={["7 x 1 = 7", "7 x 2 = 14"]} size={15} />
      <Block x={10} y={290} color={GREEN} text="print_table(8)" size={15} />
      <Sheet x={190} y={286} w={150} rows={["8 x 1 = 8", "8 x 2 = 16"]} size={15} />
      <Label x={10} y={398} text="Same recipe, a different number each call." color={PINK} size={15} />
    </Svg>
  );
}

// range(start, end + 1): only Anya's rows
function RangeDiagram() {
  const xs = Array.from({ length: 10 }, (_, k) => k + 1);
  const start = 3, end = 8;
  return (
    <Svg h={380}>
      <Block x={10} y={10} color={PURPLE} text="for i in range(start, end + 1):" size={15} />
      <Label x={10} y={80} text="Anya says start 3, end 8:" color={INK} size={15} />
      <line x1={22} y1={124} x2={360} y2={124} stroke="#cbd5e1" strokeWidth={3} />
      {xs.map((v) => {
        const cx = 22 + (v - 1) * 37.5, on = v >= start && v <= end;
        return (
          <g key={v}>
            <circle cx={cx} cy={124} r={16} fill={on ? "#fef3c7" : "#fff"} stroke={on ? ORANGE : "#cbd5e1"} strokeWidth={2.5} />
            <text x={cx} y={130} textAnchor="middle" fontFamily={MONO} fontSize={15} fontWeight={800} fill={on ? "#92400e" : "#94a3b8"}>{v}</text>
          </g>
        );
      })}
      <Label x={22 + 2 * 37.5} y={164} text="start" anchor="middle" color={ORANGE} />
      <Label x={22 + 7 * 37.5} y={164} text="end" anchor="middle" color={ORANGE} />
      <Label x={22 + 8 * 37.5} y={184} text="end + 1" anchor="middle" color="#b91c1c" size={13} />
      <Label x={22 + 8 * 37.5} y={200} text="stops here" anchor="middle" color="#b91c1c" size={13} />
      <Sheet x={10} y={214} w={220} rows={["7 x 3 = 21", "…", "7 x 8 = 56"]} size={16} />
      <Label x={246} y={250} text="No + 1?" color={INK} size={16} />
      <Label x={246} y={274} text="The 8 row" color={INK} size={16} />
      <Label x={246} y={298} text="goes missing." color={INK} size={16} />
    </Svg>
  );
}

// table = [] → append each answer → print(table)
function ListDiagram() {
  const vals = [21, 28, 35, 42, 49, 56];
  return (
    <Svg h={410}>
      <Block x={10} y={10} color={BLUE} text="table = []" size={16} />
      <Label x={150} y={32} text="an empty list" color={BLUE} size={15} />
      <Block x={10} y={52} color={PURPLE} text="for i in range(start, end + 1):" size={13} />
      <Block x={32} y={86} color={TEAL} text="table.append(number * i)" size={14} />
      <Label x={10} y={146} text="append adds ONE answer each time round:" color={INK} size={15} />
      <rect x={10} y={158} width={360} height={80} rx={14} fill="#f0f9ff" stroke="#7dd3fc" strokeWidth={2} strokeDasharray="6 4" />
      {vals.map((v, k) => {
        const cx = 42 + k * 58;
        return (
          <g key={v}>
            <rect x={cx - 24} y={180} width={48} height={36} rx={8} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth={1.5} />
            <text x={cx} y={205} textAnchor="middle" fontFamily={MONO} fontSize={17} fontWeight={800} fill="#075985">{v}</text>
          </g>
        );
      })}
      <Block x={10} y={262} color={ORANGE} text="print(table)" size={16} />
      <Down x={80} y={300} len={24} />
      <rect x={10} y={330} width={330} height={44} rx={8} fill={PAPER} stroke="#e2e8f0" />
      <text x={24} y={359} fontFamily={MONO} fontSize={17} fontWeight={800} fill={INK}>[21, 28, 35, 42, 49, 56]</text>
    </Svg>
  );
}

export const TTM_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "ttm-print": PrintDiagram,
  "ttm-input": InputDiagram,
  "ttm-loop": LoopDiagram,
  "ttm-def": DefDiagram,
  "ttm-range": RangeDiagram,
  "ttm-list": ListDiagram,
};
