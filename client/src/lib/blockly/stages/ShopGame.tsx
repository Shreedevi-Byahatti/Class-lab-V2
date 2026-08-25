import { useCallback, useEffect, useReducer, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

/**
 * ShopGame — "Shop Counter" (Grade-5 decimals). A coded flat-vector shop scene
 * (counter · shelves · shopkeeper + customer) with the interactive money game on
 * the counter. One engine, three scenes:
 *   • build    — place a spoken price into place-value columns (read decimals)
 *   • register — line up the decimal point yourself, then add each column (add)
 *   • change   — build the exact change from notes & coins (subtract)
 * The child DOES the maths and can fail. See ShopStage.tsx for the ref wrapper.
 */

const DESIGN_W = 1024, DESIGN_H = 640;
const C = {
  ink: "#3a2717", ink2: "#6b5138",
  wall: "#f6dcae", wallDk: "#e9c584", wood: "#c1834a", woodDk: "#9a5f2e", woodLt: "#e0aa6c",
  paper: "#fffaf1", cream: "#fff3df",
  teal: "#1f9e86", tealDk: "#137a66", tealLt: "#d5f3ec",
  coral: "#f0603c", coralDk: "#cf4322", gold: "#f4b52a", goldDk: "#d1900f", green: "#57b85a",
  skin: "#f6c48f",
};
const abs = (x: CSSProperties): CSSProperties => ({ position: "absolute", ...x });
const poly = (pts: [number, number][]): CSSProperties => ({ clipPath: `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(",")})` });
const fmt = (p: number) => "$" + (p / 100).toFixed(2);
const digs = (p: number) => { const s = (p / 100).toFixed(2), [a, b] = s.split("."); return { tens: a.length > 1 ? a[0] : "", ones: a.slice(-1), tenths: b[0], hun: b[1] }; };

/* ── tiny state hook (same shape as BridgeGame) ───────────────────────────── */
function useGame<T extends object>(init: T) {
  const st = useRef<T>({ ...init });
  const [, force] = useReducer((x) => x + 1, 0);
  const set = (p: Partial<T>) => { Object.assign(st.current, p); force(); };
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const after = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return { s: st.current, set, after };
}
function useSfx(on: boolean) {
  const ac = useRef<AudioContext | null>(null);
  useEffect(() => () => { ac.current?.close().catch(() => {}); }, []);
  return useCallback((kind: "tap" | "win" | "no" | "coin") => {
    if (!on) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ac.current) ac.current = new Ctx();
      const a = ac.current;
      const specs: Record<string, { notes: number[]; type: OscillatorType; dur: number; gain: number }> = {
        tap: { notes: [520], type: "triangle", dur: 0.08, gain: 0.08 },
        win: { notes: [523, 659, 784, 1047], type: "triangle", dur: 0.24, gain: 0.13 },
        no: { notes: [170, 120], type: "square", dur: 0.16, gain: 0.08 },
        coin: { notes: [880, 1180], type: "triangle", dur: 0.12, gain: 0.09 },
      };
      const spec = specs[kind];
      spec.notes.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain(); o.type = spec.type; o.frequency.value = f;
        const t = a.currentTime + i * 0.07; g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(spec.gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + spec.dur);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + spec.dur + 0.02);
      });
    } catch { /* no audio */ }
  }, [on]);
}

/* ── coded characters ─────────────────────────────────────────────────────── */
function Shopkeeper({ mood = "idle" }: { mood?: "idle" | "win" | "no" }) {
  const anim = mood === "win" ? "sg-cheer .5s ease-in-out infinite" : "sg-bob 2.8s ease-in-out infinite";
  return (
    <div style={{ width: 120, height: 150, animation: anim }}>
      <svg viewBox="0 0 120 152" width="120" height="150" style={{ overflow: "visible", display: "block", filter: "drop-shadow(0 6px 4px rgba(60,35,10,.28))" }}>
        <ellipse cx="60" cy="146" rx="30" ry="5" fill="rgba(60,35,10,.16)" />
        <rect x="45" y="96" width="14" height="40" rx="7" fill="#3f6d8c" /><rect x="61" y="96" width="14" height="40" rx="7" fill="#3f6d8c" />
        <rect x="40" y="130" width="20" height="12" rx="5" fill="#5a3d28" /><rect x="60" y="130" width="20" height="12" rx="5" fill="#5a3d28" />
        {/* apron over teal shirt */}
        <rect x="31" y="58" width="58" height="52" rx="20" fill={C.teal} />
        <rect x="37" y="63" width="46" height="46" rx="15" fill="#f2f0e6" /><rect x="37" y="63" width="46" height="9" rx="4" fill={C.coral} />
        <rect x="18" y="64" width="16" height="34" rx="8" fill={C.teal} /><circle cx="26" cy="99" r="7" fill={C.skin} />
        <rect x="86" y="64" width="16" height="34" rx="8" fill={C.teal} /><circle cx="94" cy="99" r="7" fill={C.skin} />
        <circle cx="60" cy="40" r="22" fill={C.skin} />
        {mood === "win"
          ? (<><path d="M50 39 q3 -3 6 0" stroke="#3a2a1a" strokeWidth="2.2" fill="none" strokeLinecap="round" /><path d="M64 39 q3 -3 6 0" stroke="#3a2a1a" strokeWidth="2.2" fill="none" strokeLinecap="round" /></>)
          : (<><circle cx="52" cy="40" r="3.2" fill="#3a2a1a" /><circle cx="68" cy="40" r="3.2" fill="#3a2a1a" /></>)}
        <circle cx="46" cy="46" r="3.4" fill="#ff9e9e" opacity=".6" /><circle cx="74" cy="46" r="3.4" fill="#ff9e9e" opacity=".6" />
        {mood === "no"
          ? <ellipse cx="60" cy="50" rx="3.4" ry="4" fill="#9c5230" />
          : <path d="M52 49 Q60 56 68 49" stroke="#a8623c" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
        {/* cap */}
        <path d="M36 30 Q60 8 84 30 Z" fill={C.coral} /><rect x="34" y="28" width="52" height="8" rx="4" fill={C.coralDk} /><rect x="55" y="14" width="10" height="8" rx="4" fill={C.coral} />
      </svg>
    </div>
  );
}
function Customer({ mood = "idle" }: { mood?: "idle" | "happy" }) {
  return (
    <div style={{ width: 96, height: 128, animation: "sg-bob 3.3s ease-in-out infinite", filter: "drop-shadow(0 5px 3px rgba(60,35,10,.24))" }}>
      <svg viewBox="0 0 96 132" width="96" height="128" style={{ overflow: "visible", display: "block" }}>
        <ellipse cx="48" cy="126" rx="26" ry="5" fill="rgba(60,35,10,.16)" />
        <rect x="34" y="80" width="12" height="36" rx="6" fill="#6a4a8f" /><rect x="50" y="80" width="12" height="36" rx="6" fill="#6a4a8f" />
        <rect x="30" y="110" width="17" height="11" rx="5" fill="#4a3020" /><rect x="49" y="110" width="17" height="11" rx="5" fill="#4a3020" />
        <rect x="26" y="48" width="44" height="46" rx="17" fill="#e0691a" />
        <rect x="16" y="52" width="14" height="30" rx="7" fill="#e0691a" /><circle cx="23" cy="83" r="6.5" fill="#e8b07a" />
        <rect x="66" y="52" width="14" height="30" rx="7" fill="#e0691a" /><circle cx="73" cy="83" r="6.5" fill="#e8b07a" />
        <circle cx="48" cy="32" r="19" fill="#e8b07a" />
        {mood === "happy"
          ? (<><path d="M39 31 q3 -3 6 0" stroke="#3a2a1a" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M51 31 q3 -3 6 0" stroke="#3a2a1a" strokeWidth="2" fill="none" strokeLinecap="round" /></>)
          : (<><circle cx="42" cy="32" r="2.8" fill="#3a2a1a" /><circle cx="54" cy="32" r="2.8" fill="#3a2a1a" /></>)}
        <circle cx="37" cy="37" r="3" fill="#ff9e9e" opacity=".55" /><circle cx="59" cy="37" r="3" fill="#ff9e9e" opacity=".55" />
        <path d="M42 40 Q48 45 54 40" stroke="#a8623c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M30 24 Q48 12 66 24 L66 30 Q48 22 30 30 Z" fill="#3a2a1a" />
      </svg>
    </div>
  );
}

/* ── the shop frame (fits the design to any board size, like GorgeFrame) ───── */
function ShopFrame({ title, tone = "ink", children }: { title: string; tone?: "ink" | "ok"; children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(0.4);
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const fit = () => { scaleRef.current = Math.min((el.clientWidth || 1) / DESIGN_W, (el.clientHeight || 1) / DESIGN_H); force(); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrapRef} style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#f3e0be", touchAction: "none", userSelect: "none" }}>
      <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scaleRef.current})`, transformOrigin: "center center", overflow: "hidden" }}>
        {/* shop interior */}
        <div style={abs({ inset: 0, background: `linear-gradient(180deg,${C.wallDk} 0%,${C.wall} 46%,#ffe9c6 66%)` })} />
        {/* window + hanging sign */}
        <div style={abs({ left: 60, top: 34, width: 200, height: 120, borderRadius: 12, background: "linear-gradient(180deg,#bfe6f0,#eafbff)", boxShadow: "inset 0 0 0 8px #d9a86a", overflow: "hidden" })}>
          <div style={abs({ left: 24, top: 60, width: 46, height: 46, borderRadius: 46, background: "#fff4cf", opacity: .8 })} />
        </div>
        <div style={abs({ left: 690, top: 30, width: 260, height: 92, borderRadius: 14, background: "#fff6e6", boxShadow: "0 8px 0 rgba(150,90,40,.3), inset 0 0 0 5px #e0a86a", display: "grid", placeItems: "center" })}>
          <div style={{ fontFamily: "ui-rounded,system-ui", fontWeight: 900, fontSize: 30, color: C.coral }}>🛍️ Corner Store</div>
        </div>
        {/* shelves of stock */}
        {[74, 128].map((ty) => (
          <div key={ty} style={abs({ left: 300, top: ty, width: 360, height: 44, background: C.wood, borderRadius: 6, boxShadow: "0 5px 0 rgba(120,70,30,.35)", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 14, paddingBottom: 4 })}>
            {["🥫", "🍞", "🧴", "🍪", "🧃", "🍫"].map((e, i) => <div key={i} style={{ fontSize: 30, transform: `translateY(-6px)` }}>{e}</div>)}
          </div>
        ))}
        {/* the counter */}
        <div style={abs({ left: 0, right: 0, top: 372, height: 40, background: `linear-gradient(180deg,${C.woodLt},${C.wood})`, boxShadow: "inset 0 4px 0 rgba(255,240,210,.4)" })} />
        <div style={abs({ left: 0, right: 0, top: 412, bottom: 0, background: `linear-gradient(180deg,${C.wood},${C.woodDk})` })} />
        <div style={abs({ left: 0, right: 0, top: 406, height: 6, background: "rgba(255,240,210,.35)" })} />

        {children}

        {/* instruction ribbon */}
        <div style={abs({ left: 0, right: 0, top: 14, display: "flex", justifyContent: "center", pointerEvents: "none", zIndex: 20 })}>
          <div style={{ padding: 4, borderRadius: 13, background: C.teal, boxShadow: "0 4px 0 " + C.tealDk }}>
            <div style={{ border: "2px dashed rgba(255,255,255,.5)", borderRadius: 9, padding: "6px 20px", fontSize: 21, lineHeight: 1.18, fontWeight: 800, color: tone === "ok" ? "#c8ffe0" : "#eafcf6", textAlign: "center", maxWidth: 620, fontFamily: "ui-rounded,system-ui" }}>{title}</div>
          </div>
        </div>
      </div>
      <style>{KEYFRAMES}</style>
    </div>
  );
}

/* ── place-value tiles (shared) ───────────────────────────────────────────── */
const TILE_W = 52, TILE_H = 60;
function Tile({ v, tone, sel, right, wrong, blank, onClick, fixed, dk }: { v: string; tone?: "t" | "h"; sel?: boolean; right?: boolean; wrong?: boolean; blank?: boolean; onClick?: () => void; fixed?: boolean; dk?: string }) {
  const bg = blank ? "transparent" : tone === "t" ? "linear-gradient(180deg,#eafaf5,#d5f3ec)" : tone === "h" ? "linear-gradient(180deg,#fdeee9,#ffe0d6)" : "linear-gradient(180deg,#fff,#fff3df)";
  const ring = wrong ? `0 0 0 4px ${C.coral}` : right ? `0 0 0 4px ${C.green}` : sel ? `0 0 0 4px ${C.gold}` : "none";
  return (
    <div data-slot={dk} onPointerDown={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      style={{ width: TILE_W, height: TILE_H, borderRadius: 12, display: "grid", placeItems: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 33, color: C.ink, background: bg, boxShadow: blank ? "none" : `${ring ? ring + "," : ""} inset 0 -6px 0 rgba(200,150,80,.18), 0 3px 0 rgba(200,150,80,.2)`, cursor: onClick && !fixed ? "pointer" : "default", animation: wrong ? "sg-shake .4s" : undefined, transition: ".12s" }}>{v}</div>
  );
}
const Dot = () => <div style={{ width: 22, height: TILE_H, display: "grid", placeItems: "end", paddingBottom: 4 }}><div style={{ fontSize: 32, color: C.coral, fontWeight: 900 }}>•</div></div>;

/* ── REGISTER scene — line up the point, then add each column ──────────────── */
function RegisterScene({ a = 1250, b = 875, sound = true, orderText, onWin }: { a?: number; b?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const sum = a + b;
  const { s, set, after } = useGame({ phase: "align" as "align" | "add" | "win", shift: 0, sel: null as string | null, ans: {} as Record<string, string>, fail: false });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const da = digs(a), db = digs(b), dv = digs(sum);
  const aligned = s.shift === 1;

  const tryAdd = () => {
    if (s.phase !== "align") return;
    if (!aligned) { sfx("no"); set({ fail: true }); after(600, () => set({ fail: false })); return; }
    set({ phase: "add" });
  };
  const setSlot = (k: string, v: string) => { if (s.phase !== "add") return; sfx("tap"); set({ ans: { ...s.ans, [k]: v }, sel: null }); };
  const check = () => {
    if (s.phase !== "add") return;
    const want: Record<string, string> = { tens: dv.tens || "0", ones: dv.ones, tenths: dv.tenths, hun: dv.hun };
    const ok = (["tens", "ones", "tenths", "hun"] as const).every((k) => (s.ans[k] || "") === want[k]);
    if (ok) { sfx("win"); set({ phase: "win" }); after(1500, () => onWinRef.current?.()); }
    else { sfx("no"); set({ fail: true }); after(600, () => set({ fail: false })); }
  };

  const won = s.phase === "win";
  const title = won ? `${fmt(a)} + ${fmt(b)} = ${fmt(sum)}. Rung up!`
    : s.fail && s.phase === "align" ? "Line up the point first! Move the second price."
    : s.phase === "align" ? (orderText ?? `Line up the decimal point, then add`)
    : (orderText ? "Now add each column" : `Add each column, right to left`);

  // second price row cells, placed by shift
  const bCells = aligned
    ? [<Tile key="x" v="" blank fixed />, <Tile key="o" v={db.ones} fixed />, <Dot key="d" />, <Tile key="t" v={db.tenths} tone="t" fixed />, <Tile key="h" v={db.hun} tone="h" fixed />]
    : [<Tile key="o" v={db.ones} fixed />, <Tile key="t2" v={db.tenths} fixed />, <div key="d" style={{ width: 22, height: TILE_H, display: "grid", placeItems: "end", paddingBottom: 4, opacity: .3 }}><div style={{ fontSize: 32, color: C.coral, fontWeight: 900 }}>•</div></div>, <Tile key="h2" v={db.hun} tone="t" fixed />, <Tile key="b" v="" blank fixed />];

  return (
    <ShopFrame title={title} tone={won ? "ok" : "ink"}>
      {/* characters at the counter */}
      <div style={abs({ left: 118, top: 246, zIndex: 4 })}><Shopkeeper mood={won ? "win" : s.fail ? "no" : "idle"} /></div>
      <div style={abs({ left: 800, top: 262, zIndex: 4, transform: "scaleX(-1)" })}><Customer mood={won ? "happy" : "idle"} /></div>
      {/* speech */}
      <div style={abs({ left: 636, top: 232, width: 250, zIndex: 5, background: "#fff", borderRadius: 14, padding: "10px 14px", fontFamily: "ui-rounded,system-ui", fontWeight: 700, fontSize: 15, color: C.ink, boxShadow: "0 6px 0 rgba(200,150,60,.25)" })}>
        “{fmt(a)} and {fmt(b)}, please!”
        <div style={abs({ right: 40, bottom: -10, width: 0, height: 0, borderLeft: "9px solid transparent", borderRight: "9px solid transparent", borderTop: "11px solid #fff" })} />
      </div>
      {/* the receipt / register on the counter */}
      <div style={abs({ left: 322, top: 282, width: 380, background: C.paper, borderRadius: 16, padding: "12px 16px 14px", boxShadow: "0 12px 0 rgba(120,70,30,.35), inset 0 0 0 3px #ffe6bd", zIndex: 6 })}>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, fontFamily: "ui-rounded,system-ui", fontWeight: 700, fontSize: 11, color: C.ink2 }}>
          <div style={{ width: 34 }} /><div style={{ width: TILE_W, textAlign: "center" }}>tens</div><div style={{ width: TILE_W, textAlign: "center" }}>ones</div><div style={{ width: 22 }} /><div style={{ width: TILE_W, textAlign: "center" }}>tenths</div><div style={{ width: TILE_W, textAlign: "center" }}>hund</div>
        </div>
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 6, alignItems: "center", margin: "3px 0" }}>
            <div style={{ width: 34 }} /><Tile v={da.tens} fixed /><Tile v={da.ones} fixed /><Dot /><Tile v={da.tenths} tone="t" fixed /><Tile v={da.hun} tone="h" fixed />
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 6, alignItems: "center", margin: "3px 0" }}>
            <div style={{ width: 34, textAlign: "right", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 22, color: C.ink2 }}>+</div>{bCells}
          </div>
          {(s.phase === "add" || won) && <>
            <div style={{ height: 4, borderRadius: 4, background: C.ink, opacity: .7, margin: "6px 0" }} />
            <div style={{ display: "flex", justifyContent: "center", gap: 6, alignItems: "center" }}>
              <div style={{ width: 34 }} />
              {(["tens", "ones"] as const).map((k) => <Tile key={k} dk={k} v={s.ans[k] || ""} sel={s.sel === k} right={won} onClick={() => set({ sel: k })} />)}
              <Dot />
              <Tile dk="tenths" v={s.ans.tenths || ""} tone="t" sel={s.sel === "tenths"} right={won} onClick={() => set({ sel: "tenths" })} />
              <Tile dk="hun" v={s.ans.hun || ""} tone="h" sel={s.sel === "hun"} right={won} onClick={() => set({ sel: "hun" })} />
            </div>
          </>}
          {/* the point line the child lines up */}
          <div style={abs({ left: "calc(50% - 12px)", top: 2, bottom: (s.phase === "add" || won) ? 66 : 6, width: 0, borderLeft: `3px dashed ${aligned ? C.green : s.fail ? C.coral : "#c9b48f"}` })} />
        </div>
      </div>

      {/* controls */}
      {s.phase === "align" && <div style={abs({ left: 322, top: 476, width: 380, display: "flex", gap: 10, justifyContent: "center", zIndex: 8 })}>
        <button type="button" data-btn="moveL" onPointerDown={(e) => { e.stopPropagation(); sfx("tap"); set({ shift: 0 }); }} style={ctrl("#fff", C.woodDk)}>◄ move</button>
        <button type="button" data-btn="moveR" onPointerDown={(e) => { e.stopPropagation(); sfx("tap"); set({ shift: 1 }); }} style={ctrl("#fff", C.woodDk)}>move ►</button>
        <button type="button" data-btn="ring" onPointerDown={(e) => { e.stopPropagation(); tryAdd(); }} style={ctrl(C.gold, "#5a3f08", true)}>Ring it up ➕</button>
      </div>}
      {s.phase === "add" && <div style={abs({ left: 322, top: 548, width: 380, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, zIndex: 8 })}>
        <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <button key={d} type="button" data-d={d} onPointerDown={(e) => { e.stopPropagation(); if (s.sel) setSlot(s.sel, "" + d); }} style={{ fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 18, background: "#fff", border: "none", borderRadius: 9, width: 32, padding: "8px 0", cursor: "pointer", boxShadow: "0 3px 0 #e6cba1", color: C.ink }}>{d}</button>
          ))}
        </div>
        <button type="button" data-btn="check" onPointerDown={(e) => { e.stopPropagation(); check(); }} style={ctrl(C.gold, "#5a3f08", true)}>Check ✓</button>
      </div>}
      {won && <div style={abs({ left: 0, right: 0, top: 552, display: "flex", justifyContent: "center", zIndex: 8 })}><div style={{ background: C.teal, color: "#fff", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 26, padding: "8px 22px", borderRadius: 14, boxShadow: "0 6px 0 " + C.tealDk }}>Total {fmt(sum)} ✓</div></div>}
      {won && <Confetti />}
    </ShopFrame>
  );
}
function ctrl(bg: string, fg: string, primary = false): CSSProperties {
  return { fontFamily: "ui-rounded,system-ui", fontWeight: 700, border: "none", borderRadius: 13, padding: primary ? "11px 22px" : "10px 16px", fontSize: primary ? 19 : 16, background: bg, color: fg, boxShadow: `0 4px 0 ${primary ? C.goldDk : "#e6cba1"}`, cursor: "pointer" };
}
function Confetti() {
  return <>{Array.from({ length: 22 }).map((_, i) => {
    const cx = 300 + (i * 424 / 22), c = ["#e4572e", "#0e7c7b", "#7a4fa3", "#f5a623", "#3d7dca", "#2e9e5b"][i % 6];
    return <div key={i} style={abs({ left: cx, top: 110, width: 12, height: 16, borderRadius: 2, background: c, pointerEvents: "none", zIndex: 30, animation: `sg-conf ${1.1 + (i % 4) * 0.15}s ${(i % 6) * 0.05}s ease-in both` })} />;
  })}</>;
}

/* ── shared keypad + a scene shell for the fill-in games ──────────────────── */
function Keypad({ onDigit, onCheck, label = "Check ✓" }: { onDigit: (d: string) => void; onCheck: () => void; label?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button key={d} type="button" data-d={d} onPointerDown={(e) => { e.stopPropagation(); onDigit("" + d); }} style={{ fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 18, background: "#fff", border: "none", borderRadius: 9, width: 32, padding: "8px 0", cursor: "pointer", boxShadow: "0 3px 0 #e6cba1", color: C.ink }}>{d}</button>
        ))}
      </div>
      <button type="button" data-btn="check" onPointerDown={(e) => { e.stopPropagation(); onCheck(); }} style={ctrl(C.gold, "#5a3f08", true)}>{label}</button>
    </div>
  );
}
function SceneChars({ won, fail, ask }: { won: boolean; fail: boolean; ask: string }) {
  return (
    <>
      <div style={abs({ left: 118, top: 246, zIndex: 4 })}><Shopkeeper mood={won ? "win" : fail ? "no" : "idle"} /></div>
      <div style={abs({ left: 800, top: 262, zIndex: 4, transform: "scaleX(-1)" })}><Customer mood={won ? "happy" : "idle"} /></div>
      <div style={abs({ left: 620, top: 226, width: 268, zIndex: 5, background: "#fff", borderRadius: 14, padding: "10px 14px", fontFamily: "ui-rounded,system-ui", fontWeight: 700, fontSize: 15, color: C.ink, boxShadow: "0 6px 0 rgba(200,150,60,.25)" })}>
        {ask}
        <div style={abs({ right: 40, bottom: -10, width: 0, height: 0, borderLeft: "9px solid transparent", borderRight: "9px solid transparent", borderTop: "11px solid #fff" })} />
      </div>
    </>
  );
}

/* ── BUILD scene — read a spoken price, place it on the till (place value) ─── */
function BuildScene({ price = 475, sound = true, orderText, onWin }: { price?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const d = digs(price);
  const hasTens = d.tens !== "";
  const order: readonly string[] = hasTens ? ["tens", "ones", "tenths", "hun"] : ["ones", "tenths", "hun"];
  const { s, set, after } = useGame({ sel: null as string | null, ans: {} as Record<string, string>, fail: false, win: false });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const check = () => {
    const want: Record<string, string> = { tens: d.tens, ones: d.ones, tenths: d.tenths, hun: d.hun };
    const ok = order.every((k) => (s.ans[k] || "") === want[k]);
    if (ok) { sfx("win"); set({ win: true }); after(1500, () => onWinRef.current?.()); }
    else { sfx("no"); set({ fail: true }); after(600, () => set({ fail: false })); }
  };
  const setSlot = (v: string) => { if (!s.sel) return; sfx("tap"); set({ ans: { ...s.ans, [s.sel]: v }, sel: null }); };
  const won = s.win;
  const title = won ? `${fmt(price)} on the till. Perfect!` : s.fail ? "Not quite — check each place" : (orderText ?? `Ring up ${fmt(price)} — one digit per place`);
  const LABEL: Record<string, string> = { tens: "tens", ones: "ones", tenths: "tenths", hun: "hund" };
  return (
    <ShopFrame title={title} tone={won ? "ok" : "ink"}>
      <SceneChars won={won} fail={s.fail} ask={`“That's ${fmt(price)}, please.”`} />
      <div style={abs({ left: 342, top: 312, width: 340, background: C.paper, borderRadius: 16, padding: "14px 16px 16px", boxShadow: "0 12px 0 rgba(120,70,30,.35), inset 0 0 0 3px #ffe6bd", zIndex: 6 })}>
        <div style={{ textAlign: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 800, color: C.coral, fontSize: 22, marginBottom: 8 }}>Price tag: {fmt(price)}</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 6 }}>
          {order.map((k) => <div key={k + "l"} style={{ width: TILE_W, textAlign: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 700, fontSize: 11, color: C.ink2 }}>{LABEL[k]}</div>).flatMap((el, i) => order[i] === "ones" ? [el, <div key="dl" style={{ width: 22 }} />] : [el])}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, alignItems: "center", marginTop: 3 }}>
          {order.flatMap((k) => {
            const tile = <Tile key={k} dk={k} v={s.ans[k] || ""} tone={k === "tenths" ? "t" : k === "hun" ? "h" : undefined} sel={s.sel === k} right={won} onClick={() => set({ sel: k })} />;
            return k === "ones" ? [tile, <Dot key="d" />] : [tile];
          })}
        </div>
      </div>
      <div style={abs({ left: 342, top: 468, width: 340, display: "flex", justifyContent: "center", zIndex: 8 })}>
        {won ? <div style={{ background: C.teal, color: "#fff", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 24, padding: "8px 22px", borderRadius: 14, boxShadow: "0 6px 0 " + C.tealDk }}>{fmt(price)} ✓</div>
          : <Keypad onDigit={setSlot} onCheck={check} />}
      </div>
      {won && <Confetti />}
    </ShopFrame>
  );
}

/* ── CHANGE scene — subtract, line up the point, hand back the change ──────── */
function ChangeScene({ price = 3650, paid = 5000, sound = true, orderText, onWin }: { price?: number; paid?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const change = Math.max(0, paid - price);
  const dp = digs(paid), dc = digs(price), dd = digs(change);
  const pad = (x: string) => x || "0";
  const order = ["tens", "ones", "tenths", "hun"] as const;
  const { s, set, after } = useGame({ sel: null as string | null, ans: {} as Record<string, string>, fail: false, win: false });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const check = () => {
    const want: Record<string, string> = { tens: pad(dd.tens), ones: dd.ones, tenths: dd.tenths, hun: dd.hun };
    const ok = order.every((k) => (s.ans[k] || "") === want[k]);
    if (ok) { sfx("coin"); set({ win: true }); after(1600, () => onWinRef.current?.()); }
    else { sfx("no"); set({ fail: true }); after(600, () => set({ fail: false })); }
  };
  const setSlot = (v: string) => { if (!s.sel) return; sfx("tap"); set({ ans: { ...s.ans, [s.sel]: v }, sel: null }); };
  const won = s.win;
  const title = won ? `Change is ${fmt(change)}. Thank you!` : s.fail ? "Line up the point and subtract each place" : (orderText ?? `They pay ${fmt(paid)}. How much change?`);
  const LABEL: Record<string, string> = { tens: "tens", ones: "ones", tenths: "tenths", hun: "hund" };
  const fixedRow = (dg: { tens: string; ones: string; tenths: string; hun: string }, sign?: string) => (
    <div style={{ display: "flex", justifyContent: "center", gap: 6, alignItems: "center", margin: "3px 0" }}>
      <div style={{ width: 26, textAlign: "right", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 22, color: C.ink2 }}>{sign || ""}</div>
      <Tile v={pad(dg.tens)} fixed /><Tile v={dg.ones} fixed /><Dot /><Tile v={dg.tenths} tone="t" fixed /><Tile v={dg.hun} tone="h" fixed />
    </div>
  );
  return (
    <ShopFrame title={title} tone={won ? "ok" : "ink"}>
      <SceneChars won={won} fail={s.fail} ask={`“Here's ${fmt(paid)} for my ${fmt(price)} snack.”`} />
      <div style={abs({ left: 332, top: 282, width: 360, background: C.paper, borderRadius: 16, padding: "12px 16px 14px", boxShadow: "0 12px 0 rgba(120,70,30,.35), inset 0 0 0 3px #ffe6bd", zIndex: 6 })}>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 1 }}>
          <div style={{ width: 26 }} />
          {order.map((k) => <div key={k} style={{ width: TILE_W, textAlign: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 700, fontSize: 11, color: C.ink2 }}>{LABEL[k]}</div>).flatMap((el, i) => order[i] === "ones" ? [el, <div key="d" style={{ width: 22 }} />] : [el])}
        </div>
        {fixedRow(dp)}
        {fixedRow(dc, "−")}
        <div style={{ height: 4, borderRadius: 4, background: C.ink, opacity: .7, margin: "6px 0" }} />
        <div style={{ display: "flex", justifyContent: "center", gap: 6, alignItems: "center" }}>
          <div style={{ width: 26 }} />
          {order.flatMap((k) => {
            const tile = <Tile key={k} dk={k} v={s.ans[k] || ""} tone={k === "tenths" ? "t" : k === "hun" ? "h" : undefined} sel={s.sel === k} right={won} onClick={() => set({ sel: k })} />;
            return k === "ones" ? [tile, <Dot key="dd" />] : [tile];
          })}
        </div>
        <div style={abs({ left: "calc(50% - 12px)", top: 20, bottom: 6, width: 0, borderLeft: `3px dashed ${won ? C.green : "#c9b48f"}` })} />
      </div>
      <div style={abs({ left: 332, top: 548, width: 360, display: "flex", justifyContent: "center", zIndex: 8 })}>
        {won ? <div style={{ background: C.teal, color: "#fff", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 24, padding: "8px 22px", borderRadius: 14, boxShadow: "0 6px 0 " + C.tealDk }}>Change {fmt(change)} ✓</div>
          : <Keypad onDigit={setSlot} onCheck={check} label="Give change 🪙" />}
      </div>
      {won && <Confetti />}
    </ShopFrame>
  );
}

/* ── GRID scene — shade a 10×10 hundredths grid (a decimal IS a fraction) ──── */
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
function GridScene({ target = 45, sound = true, orderText, onWin }: { target?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const { s, set, after } = useGame({ f: 0, fail: false, win: false });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const f = s.f, tenths = Math.floor(f / 10), hund = f % 10;
  const dec = (f / 100).toFixed(2), tDec = (target / 100).toFixed(2);
  const won = s.win;
  const bump = (n: number) => { if (won) return; sfx("tap"); set({ f: Math.max(0, Math.min(100, f + n)) }); };
  const check = () => { if (f === target) { sfx("win"); set({ win: true }); after(1500, () => onWinRef.current?.()); } else { sfx("no"); set({ fail: true }); after(600, () => set({ fail: false })); } };
  // reduced fraction of the target, e.g. 50/100 -> 1/2 (the fraction bridge)
  const g = gcd(target, 100), rn = target / g, rd = 100 / g;
  const title = won ? `That's ${tDec} — and ${tDec} = ${target}/100${rd !== 100 ? ` = ${rn}/${rd}` : ""}!` : s.fail ? `You shaded ${dec}. Make ${tDec}.` : (orderText ?? `Shade the grid to show ${tDec}`);
  const CELL = 21;
  const line = (a: string, b: string, big?: boolean) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: "ui-rounded,system-ui", padding: "3px 0" }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: C.ink2 }}>{a}</span><span style={{ fontSize: big ? 26 : 17, fontWeight: 800, color: big ? C.coral : C.ink }}>{b}</span>
    </div>
  );
  return (
    <ShopFrame title={title} tone={won ? "ok" : "ink"}>
      <div style={abs({ left: 66, top: 300, zIndex: 4 })}><Shopkeeper mood={won ? "win" : s.fail ? "no" : "idle"} /></div>
      <div style={abs({ left: 862, top: 316, zIndex: 4, transform: "scaleX(-1)" })}><Customer mood={won ? "happy" : "idle"} /></div>
      {/* the hundredths grid */}
      <div style={abs({ left: 300, top: 180, zIndex: 6 })}>
        <div style={{ textAlign: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 13, color: C.ink2, marginBottom: 6 }}>1 whole = $1.00 = 100 squares</div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(10, ${CELL}px)`, gridAutoRows: `${CELL}px`, gap: 1, background: "#caa877", padding: 3, borderRadius: 8, boxShadow: "0 8px 0 rgba(120,70,30,.3)" }}>
          {Array.from({ length: 100 }).map((_, i) => {
            const col = i % 10, row = Math.floor(i / 10);
            const isTenth = col < tenths, isHund = col === tenths && row < hund;
            return <div key={i} style={{ background: isTenth ? C.teal : isHund ? C.coral : "#fff8ee", transition: ".08s" }} />;
          })}
        </div>
        <div style={{ textAlign: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 700, fontSize: 12, color: C.ink2, marginTop: 5 }}>
          <span style={{ color: C.tealDk }}>■ each column = 1 tenth (a dime)</span> &nbsp; <span style={{ color: C.coralDk }}>■ each square = 1 hundredth (a penny)</span>
        </div>
      </div>
      {/* the readout: decimal = fraction = money */}
      <div style={abs({ left: 596, top: 196, width: 250, background: C.paper, borderRadius: 16, padding: "12px 16px", boxShadow: "0 10px 0 rgba(120,70,30,.3), inset 0 0 0 3px #ffe6bd", zIndex: 6 })}>
        <div style={{ textAlign: "center", fontFamily: "ui-rounded,system-ui", fontWeight: 900, fontSize: 40, color: C.coral, lineHeight: 1 }}>{dec}</div>
        <div style={{ height: 1, background: "#e6d3ac", margin: "8px 0" }} />
        {line("shaded", `${tenths} tenths + ${hund} hund`)}
        {line("as a fraction", `${f}/100`, false)}
        {line("as money", `$${dec}`)}
      </div>
      {/* controls */}
      {!won && <div style={abs({ left: 288, top: 452, width: 284, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, zIndex: 8 })}>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" data-btn="minus" onPointerDown={(e) => { e.stopPropagation(); bump(-1); }} style={ctrl("#fff", C.woodDk)}>−</button>
          <button type="button" data-btn="tenth" onPointerDown={(e) => { e.stopPropagation(); bump(10); }} style={ctrl(C.tealLt, C.tealDk)}>+ tenth</button>
          <button type="button" data-btn="hund" onPointerDown={(e) => { e.stopPropagation(); bump(1); }} style={ctrl("#ffe0d6", C.coralDk)}>+ hundredth</button>
        </div>
        <button type="button" data-btn="check" onPointerDown={(e) => { e.stopPropagation(); check(); }} style={ctrl(C.gold, "#5a3f08", true)}>Check ✓</button>
      </div>}
      {won && <div style={abs({ left: 0, right: 0, top: 470, display: "flex", justifyContent: "center", zIndex: 8 })}><div style={{ background: C.teal, color: "#fff", fontFamily: "ui-rounded,system-ui", fontWeight: 800, fontSize: 24, padding: "8px 22px", borderRadius: 14, boxShadow: "0 6px 0 " + C.tealDk }}>{tDec} = {rn}/{rd === 100 ? 100 : rd} ✓</div></div>}
      {won && <Confetti />}
    </ShopFrame>
  );
}

/* route */
export function ShopGameScene(props: { scene?: string; a?: number; b?: number; price?: number; paid?: number; target?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const { scene = "register" } = props;
  if (scene === "grid") return <GridScene target={props.target} sound={props.sound} orderText={props.orderText} onWin={props.onWin} />;
  if (scene === "build") return <BuildScene price={props.price} sound={props.sound} orderText={props.orderText} onWin={props.onWin} />;
  if (scene === "change") return <ChangeScene price={props.price} paid={props.paid} sound={props.sound} orderText={props.orderText} onWin={props.onWin} />;
  return <RegisterScene a={props.a} b={props.b} sound={props.sound} orderText={props.orderText} onWin={props.onWin} />;
}

const KEYFRAMES = `
@keyframes sg-bob {0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes sg-cheer {0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
@keyframes sg-shake {0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
@keyframes sg-conf {0%{opacity:1;transform:translateY(-16px) rotate(0)}100%{opacity:0;transform:translateY(430px) rotate(340deg)}}
`;
