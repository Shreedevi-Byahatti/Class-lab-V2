import type { CSSProperties } from "react";

// A warm, custom place-value teaching chart in the crane game's clay/glow palette.
// Three labelled places — TOWERS (hundreds) · FLOORS (tens) · ROOMS (ones) — each
// with its unit drawn honestly (a floor is visibly ten rooms; a tower is ten
// floors), a big count, and its worth. `worth` shows the foundation legend (1 of
// each unit + what it is worth); otherwise a specific number is placed in the chart
// with its expanded form. Tokens inlined so a preview harness can mount it with no
// store/supabase graph (mirrors LearnBoard / TowerLearnBoard).
const INK = "#2b3350", SUB = "#7a8296", TEAL = "#0E7C7B";
const CLAY = "#E4572E", CLAYD = "#BC3F1B", GLOW = "#FFCB4D";
const EASE = "cubic-bezier(.22,.8,.36,1)";
function fx(delay: number): CSSProperties {
  return { animation: `pc-rise .4s ${EASE} ${delay}s both` };
}

/** One clay block with warm glowing windows, drawn to scale (a room = 1 window,
 *  a floor = 10 windows, a tower = a 10-floor stack) so the picture never lies. */
function Unit({ kind }: { kind: "tower" | "floor" | "room" }) {
  if (kind === "room") {
    return (
      <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden>
        <rect x="1.5" y="1.5" width="19" height="19" rx="4" fill={CLAY} stroke={INK} strokeWidth="2" />
        <rect x="7" y="7" width="8" height="8" rx="1.5" fill={GLOW} />
      </svg>
    );
  }
  if (kind === "floor") {
    // one wide slab = ten rooms (two rows of five windows)
    const win = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++)
      win.push(<rect key={`${r}-${c}`} x={9 + c * 11.2} y={6 + r * 12} width="7" height="7" rx="1.4" fill={GLOW} />);
    return (
      <svg viewBox="0 0 66 32" width="66" height="32" aria-hidden>
        <rect x="1.5" y="1.5" width="63" height="29" rx="5" fill={CLAY} stroke={INK} strokeWidth="2.2" />
        {win}
      </svg>
    );
  }
  // tower = ten stacked floors
  const bands = [];
  for (let i = 0; i < 10; i++)
    bands.push(<rect key={i} x="5.5" y={6 + i * 6.6} width="21" height="4.4" rx="1" fill={GLOW} />);
  return (
    <svg viewBox="0 0 32 78" width="30" height="74" aria-hidden>
      <rect x="1.5" y="1.5" width="29" height="75" rx="5" fill={CLAY} stroke={INK} strokeWidth="2.4" />
      {bands}
    </svg>
  );
}

const PLACES = [
  { kind: "tower" as const, name: "TOWERS", place: "hundreds", worth: 100 },
  { kind: "floor" as const, name: "FLOORS", place: "tens", worth: 10 },
  { kind: "room" as const, name: "ROOMS", place: "ones", worth: 1 },
];

export function PlaceChart({
  hundreds = 0, tens = 0, ones = 0, worth = false,
}: { hundreds?: number; tens?: number; ones?: number; worth?: boolean }) {
  const counts = [hundreds, tens, ones];
  // In number mode a leading zero-hundreds place is hidden (14 shows floors+rooms);
  // the worth legend always shows all three so the hierarchy is complete.
  const show = worth ? [true, true, true] : [hundreds > 0, true, true];
  const cols = PLACES.filter((_, i) => show[i]);
  const n = hundreds * 100 + tens * 10 + ones;

  const Col = ({ p, count, i }: { p: (typeof PLACES)[number]; count: number; i: number }) => (
    <div style={{ ...fx(0.12 + i * 0.1), flex: "1 1 0", minWidth: 0, maxWidth: 210, background: "#fff", border: "2px solid #e9ddc6", borderRadius: 18, boxShadow: "0 5px 12px rgba(43,51,80,.09)", padding: "12px 10px 14px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ textAlign: "center", lineHeight: 1.1 }}>
        <div style={{ fontWeight: 900, fontSize: 15, letterSpacing: 1, color: TEAL }}>{p.name}</div>
        <div style={{ fontWeight: 700, fontSize: 11.5, color: SUB }}>{p.place}</div>
      </div>
      <div style={{ height: 78, display: "grid", placeItems: "center" }}><Unit kind={p.kind} /></div>
      {worth ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: SUB }}>worth</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: CLAY, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{p.worth}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <div style={{ fontSize: 34, fontWeight: 900, color: INK, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{count}</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: TEAL, fontVariantNumeric: "tabular-nums" }}>= {count * p.worth}</div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, padding: "10px 16px" }}>
      <style>{`@keyframes pc-rise { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:none } }`}</style>
      <div style={{ textAlign: "center", ...fx(0) }}>
        <span style={{ fontWeight: 900, fontSize: 14.5, letterSpacing: 1.4, color: "#8839ef" }}>
          {worth ? "🏗️  WHAT EACH PLACE IS WORTH" : "🏗️  THE CREW'S NUMBER CHART"}
        </span>
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 12, width: "100%", maxWidth: 640, margin: "0 auto" }}>
        {cols.map((p, i) => <Col key={p.name} p={p} count={counts[PLACES.indexOf(p)]} i={i} />)}
      </div>
      {worth ? (
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: 15, color: SUB, ...fx(0.5) }}>
          10 rooms make 1 floor, and 10 floors make 1 tower.
        </div>
      ) : (
        <div style={{ textAlign: "center", fontFamily: "ui-rounded,system-ui", fontSize: "clamp(20px,3vw,28px)", fontWeight: 900, letterSpacing: 0.3, ...fx(0.5) }}>
          {cols.map((p, idx) => (
            <span key={p.name}>
              <span style={{ color: TEAL }}>{counts[PLACES.indexOf(p)] * p.worth}</span>
              {idx < cols.length - 1 ? <span style={{ color: SUB }}> + </span> : null}
            </span>
          ))}
          <span style={{ color: SUB }}> = </span>
          <span style={{ color: CLAY }}>{n}</span>
        </div>
      )}
    </div>
  );
}
