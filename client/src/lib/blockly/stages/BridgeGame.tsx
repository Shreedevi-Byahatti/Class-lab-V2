/**
 * BridgeGame — the Grade-4 fraction bridge, as ONE cohesive flat-vector world
 * (TowerCrewGame style): a fixed 1200×726 design scene scaled uniformly, a
 * painter's stack of flat shapes with DEPTH-BY-OVERLAP (foreground rock/bushes
 * in front of the play, faceted cliffs, a V-chasm receding to a river), one
 * warm palette, and the full juice kit. Three scenes share the gorge frame:
 *   • cut     — tap a whole plank to cut it into N equal parts (each 1/N)
 *   • compare — two planks at true fractional length; tap the longer (or Same)
 *   • span    — lay 1/den planks to fill the gap; a walker crosses on success
 * The PLANKS ARE THE MATH. `BridgeGameScene` routes a stageConfig to a scene.
 */
import { useCallback, useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react";

// Design frame matches the generated scene backdrop (16:9). X0/GAPW/DECK_Y are
// tuned to the gorge GAP in /tiny/bridge/gorge-scene.jpg so the coded number-line
// + planks lay exactly across the empty gap between the two ledges.
const DESIGN_W = 1024, DESIGN_H = 576;
const X0 = 322, GAPW = 372, DECK_Y = 280, PLANK_H = 28;
const SPR = "/tiny/bridge/";

const C = {
  ink: "#3a2318",
  rock: "#c67c48", rockSh: "#a1603a", rockDk: "#7c4a2c", rockLt: "#dd9660", rockDeep: "#5c3820",
  grass: "#82ba5c", grassSh: "#669c3f", grassLt: "#9ed072", grassDk: "#4d7c30",
  river: "#43a6c6", riverLt: "#82d1e7", riverDk: "#2d7d99",
  wood: "#d99a56", woodSh: "#b67a38", woodDk: "#8a5a28", woodLt: "#efc186",
  gold: "#f2a413", teal: "#0f6b63",
  mtn1: "#caa9c6", mtn2: "#b791b8", mtn3: "#d9bcc9",
};
const abs = (x: CSSProperties): CSSProperties => ({ position: "absolute", ...x });
const poly = (pts: [number, number][]): CSSProperties => ({ clipPath: `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(",")})` });

function useSfx(on: boolean) {
  const ac = useRef<AudioContext | null>(null);
  useEffect(() => () => { ac.current?.close().catch(() => {}); }, []);
  return useCallback((kind: "thunk" | "reach" | "nope" | "cut" | "ding") => {
    if (!on) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ac.current) ac.current = new Ctx();
      const a = ac.current;
      const table: Record<string, { notes: number[]; type: OscillatorType; dur: number; gain: number }> = {
        thunk: { notes: [150, 120], type: "triangle", dur: 0.16, gain: 0.16 },
        reach: { notes: [523, 659, 784, 1047], type: "triangle", dur: 0.26, gain: 0.14 },
        ding: { notes: [660, 990], type: "triangle", dur: 0.2, gain: 0.14 },
        cut: { notes: [190, 150], type: "sawtooth", dur: 0.09, gain: 0.06 },
        nope: { notes: [170, 120], type: "square", dur: 0.16, gain: 0.08 },
      };
      const spec = table[kind];
      spec.notes.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = spec.type; o.frequency.value = f;
        const t = a.currentTime + i * 0.08;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(spec.gain, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + spec.dur);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + spec.dur + 0.02);
      });
    } catch { /* no audio */ }
  }, [on]);
}

// ── shared flat-vector props ────────────────────────────────────────────────
function Mountain({ x, y, w, h, color }: { x: number; y: number; w: number; h: number; color: string }) {
  return <div style={abs({ left: x, top: y, width: w, height: h, background: color, ...poly([[0, 100], [22, 40], [38, 62], [58, 14], [76, 50], [88, 30], [100, 100]]) })} />;
}
function Cliff({ side }: { side: "left" | "right" }) {
  const L = side === "left";
  const W = L ? X0 : DESIGN_W - (X0 + GAPW);
  // Calm, low-detail ledge: two muted rock tones + a clean grass cap. It frames
  // the number line (the 0 / 1 ends sit here) and must never compete with it.
  return (
    <div style={abs({ [L ? "left" : "right"]: 0, top: DECK_Y - 8, width: W, bottom: 0, transform: L ? undefined : "scaleX(-1)" } as CSSProperties)}>
      <div style={abs({ inset: 0, background: C.rockSh, ...poly([[0, 10], [82, 2], [100, 18], [100, 100], [0, 100]]) })} />
      <div style={abs({ inset: 0, background: C.rockDk, opacity: .45, ...poly([[68, 26], [100, 16], [100, 100], [70, 100]]) })} />
      <div style={abs({ left: 0, top: 0, right: 0, height: 28, background: C.grassSh, ...poly([[0, 46], [34, 24], [66, 38], [100, 26], [100, 100], [0, 100]]) })} />
      <div style={abs({ left: 0, top: 0, right: 0, height: 20, background: C.grass, ...poly([[0, 54], [34, 32], [66, 46], [100, 34], [100, 100], [0, 100]]) })} />
    </div>
  );
}
function Rock({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <div style={abs({ left: x, top: y, width: w, height: h })}>
      <div style={abs({ left: w * 0.06, bottom: -4, width: w * 0.9, height: 14, borderRadius: "50%", background: "rgba(50,32,18,.3)", filter: "blur(3px)" })} />
      <div style={abs({ inset: 0, background: C.rockDk, ...poly([[6, 40], [40, 8], [76, 20], [96, 56], [82, 96], [20, 100], [0, 66]]) })} />
      <div style={abs({ inset: 0, background: C.rock, ...poly([[10, 44], [40, 16], [70, 26], [88, 56], [40, 70], [10, 60]]) })} />
      <div style={abs({ inset: 0, background: C.rockLt, ...poly([[14, 46], [38, 22], [58, 30], [40, 46], [16, 54]]) })} />
      <div style={abs({ left: "24%", bottom: "12%", width: "40%", height: 10, borderRadius: 6, background: C.grassSh, ...poly([[0, 60], [20, 10], [46, 40], [70, 8], [100, 44], [100, 100], [0, 100]]) })} />
    </div>
  );
}
function Bush({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <div style={abs({ left: x, top: y, width: 90 * s, height: 60 * s, animation: "bg-sway 4s ease-in-out infinite" })}>
      <div style={abs({ left: 8 * s, bottom: -3, width: 74 * s, height: 12 * s, borderRadius: "50%", background: "rgba(50,32,18,.25)", filter: "blur(2px)" })} />
      <div style={abs({ left: 0, bottom: 0, width: 46 * s, height: 46 * s, borderRadius: "50%", background: C.grassDk })} />
      <div style={abs({ right: 0, bottom: 0, width: 52 * s, height: 52 * s, borderRadius: "50%", background: C.grassSh })} />
      <div style={abs({ left: 22 * s, bottom: 6 * s, width: 50 * s, height: 46 * s, borderRadius: "50%", background: C.grass })} />
      <div style={abs({ left: 30 * s, bottom: 22 * s, width: 26 * s, height: 22 * s, borderRadius: "50%", background: C.grassLt })} />
      {[[16, 20], [50, 30], [70, 16]].map(([bx, by], i) => <div key={i} style={abs({ left: bx * s, bottom: by * s, width: 7 * s, height: 7 * s, borderRadius: "50%", background: "#e85d76" })} />)}
    </div>
  );
}
function Plank({ x, y, w, h, tone = "wood", label, drop }: { x: number; y: number; w: number; h: number; tone?: "wood" | "green"; label?: string; drop?: boolean }) {
  const g = tone === "green";
  const bg = g ? C.grass : C.wood, sh = g ? C.grassSh : C.woodSh, dk = g ? C.grassDk : C.woodDk, lt = g ? C.grassLt : C.woodLt;
  return (
    <div style={abs({ left: x, top: y, width: w, height: h, animation: drop ? "bg-slam .42s cubic-bezier(.3,1.4,.5,1) both" : undefined })}>
      <div style={abs({ inset: 0, borderRadius: 5, background: bg, borderBottom: `${h * 0.18}px solid ${dk}`, borderTop: `2px solid ${lt}`, boxSizing: "border-box", boxShadow: `0 ${h * 0.14}px 0 rgba(60,40,15,.25)` })} />
      <div style={abs({ left: 3, top: 0, width: 3, bottom: 0, background: sh })} />
      <div style={abs({ right: 3, top: 0, width: 3, bottom: 0, background: sh })} />
      {label && <div style={abs({ inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff8ec", fontWeight: 900, fontSize: Math.min(w * 0.4, h * 0.5), textShadow: "0 1px 1px rgba(90,45,12,.5)", paddingBottom: h * 0.14 })}>{label}</div>}
    </div>
  );
}
function Builder({ H, cheer, saw }: { H: number; cheer?: boolean; saw?: boolean }) {
  const u = H / 100, p = (n: number) => n * u;
  const skin = "#f0bd86", hat = C.gold, hatD = "#c4820c", vest = "#ef7d2a", vestD = "#c25c17", shirt = "#2f9e97", shirtD = "#237872", boot = "#4a3524";
  return (
    <div style={{ position: "relative", width: p(64), height: H, animation: cheer ? "bg-cheer .5s ease-in-out infinite" : "bg-bob 2.8s ease-in-out infinite", filter: "drop-shadow(0 5px 4px rgba(40,25,10,.4))" }}>
      <div style={abs({ left: p(20), bottom: p(6), width: p(11), height: p(28), borderRadius: p(5), background: shirt, borderBottom: `${p(3)}px solid ${shirtD}`, boxSizing: "border-box" })} />
      <div style={abs({ left: p(35), bottom: p(6), width: p(11), height: p(28), borderRadius: p(5), background: shirt, borderBottom: `${p(3)}px solid ${shirtD}`, boxSizing: "border-box" })} />
      <div style={abs({ left: p(16), bottom: 0, width: p(19), height: p(11), borderRadius: p(5), background: boot })} />
      <div style={abs({ left: p(33), bottom: 0, width: p(19), height: p(11), borderRadius: p(5), background: boot })} />
      <div style={abs({ left: p(14), top: p(34), width: p(36), height: p(38), borderRadius: p(11), background: shirt })} />
      <div style={abs({ left: p(16), top: p(36), width: p(32), height: p(33), borderRadius: p(10), background: vest, borderBottom: `${p(3)}px solid ${vestD}`, boxSizing: "border-box" })} />
      <div style={abs({ left: p(16), top: p(45), width: p(32), height: p(5), background: "#ffe3a8" })} />
      <div style={abs({ left: p(30), top: p(36), width: p(5), height: p(33), background: "#ffe3a8" })} />
      {cheer ? (<>
        <div style={abs({ left: p(5), top: p(22), width: p(10), height: p(26), borderRadius: p(6), background: shirt, transform: "rotate(30deg)" })} />
        <div style={abs({ right: p(5), top: p(22), width: p(10), height: p(26), borderRadius: p(6), background: shirt, transform: "rotate(-30deg)" })} />
      </>) : (<>
        <div style={abs({ left: p(7), top: p(38), width: p(10), height: p(28), borderRadius: p(6), background: shirt, transform: "rotate(12deg)" })} />
        <div style={abs({ right: p(7), top: p(38), width: p(10), height: p(28), borderRadius: p(6), background: shirt, transform: saw ? "rotate(-40deg)" : "rotate(-12deg)", transformOrigin: "top", animation: saw ? "bg-saw 1.2s ease-in-out infinite" : undefined })} />
      </>)}
      <div style={abs({ left: p(17), top: p(6), width: p(32), height: p(32), borderRadius: "50%", background: skin })} />
      <div style={abs({ left: p(24), top: p(18), width: p(4), height: p(5), borderRadius: p(2), background: C.ink })} />
      <div style={abs({ left: p(37), top: p(18), width: p(4), height: p(5), borderRadius: p(2), background: C.ink })} />
      <div style={abs({ left: p(28), top: p(26), width: p(9), height: p(5), borderRadius: "0 0 6px 6px", border: `1.5px solid #a8623c`, borderTop: "none" })} />
      <div style={abs({ left: p(13), top: p(1), width: p(38), height: p(17), borderRadius: "20px 20px 0 0", background: hat, borderBottom: `${p(2)}px solid ${hatD}`, boxSizing: "border-box" })} />
      <div style={abs({ left: p(10), top: p(15), width: p(44), height: p(6), borderRadius: p(3), background: hat, borderBottom: `${p(2)}px solid ${hatD}`, boxSizing: "border-box" })} />
    </div>
  );
}
function Cub({ H }: { H: number }) {
  const u = H / 40, p = (n: number) => n * u;
  return (
    <div style={{ position: "relative", width: p(46), height: H, animation: "bg-bob 3.2s ease-in-out infinite", filter: "drop-shadow(0 3px 3px rgba(40,25,10,.35))" }}>
      <div style={abs({ left: p(4), bottom: p(2), width: p(38), height: p(22), borderRadius: p(11), background: "#b98a5c" })} />
      <div style={abs({ left: p(2), bottom: 0, width: p(9), height: p(8), borderRadius: p(4), background: "#a87c50" })} />
      <div style={abs({ right: p(2), bottom: 0, width: p(9), height: p(8), borderRadius: p(4), background: "#a87c50" })} />
      <div style={abs({ right: p(2), top: 0, width: p(22), height: p(22), borderRadius: "50%", background: "#c99a6b" })} />
      <div style={abs({ right: p(1), top: p(-3), width: p(9), height: p(9), borderRadius: "50%", background: "#a87c50" })} />
      <div style={abs({ right: p(14), top: p(-3), width: p(9), height: p(9), borderRadius: "50%", background: "#a87c50" })} />
      <div style={abs({ right: p(7), top: p(7), width: p(3), height: p(3), borderRadius: "50%", background: C.ink })} />
      <div style={abs({ right: p(15), top: p(7), width: p(3), height: p(3), borderRadius: "50%", background: C.ink })} />
      <div style={abs({ right: p(10), top: p(11), width: p(4), height: p(3), borderRadius: "50%", background: "#6b4a2e" })} />
    </div>
  );
}

// ── the shared gorge frame (sky → cliffs → foreground) + work-board ─────────
function GorgeFrame({ title, tone = "ink", children }: { title: string; tone?: "ink" | "ok"; children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const fit = () => setScale(Math.min((el.clientWidth || 1) / DESIGN_W, (el.clientHeight || 1) / DESIGN_H));
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrapRef} style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", background: "#f6c98d", touchAction: "none", userSelect: "none" }}>
      <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden" }}>
        {/* CODED flat-vector scene (one consistent style, like Tower/Candy/Pizza) */}
        <div style={abs({ inset: 0, background: "linear-gradient(180deg,#ffd79a 0%,#ffe7bd 34%,#ffcf8c 70%,#f6ab63 100%)" })} />
        <div style={abs({ left: 452, top: 44, width: 156, height: 156, borderRadius: 78, background: "#fff2c4", opacity: .5, filter: "blur(3px)" })} />
        <div style={abs({ left: 484, top: 76, width: 92, height: 92, borderRadius: 46, background: "#fff4cf", boxShadow: "0 0 44px rgba(255,224,138,.9)" })} />
        <Mountain x={-40} y={244} w={600} h={150} color={C.mtn1} />
        <Mountain x={560} y={256} w={680} h={138} color={C.mtn2} />
        {[{ x: 150, y: 70, w: 150, s: 30 }, { x: 780, y: 96, w: 128, s: 34 }].map((c, i) => <div key={"cl" + i} style={abs({ left: c.x, top: c.y, width: c.w, height: c.w * 0.22, borderRadius: c.w, background: "#fff7ec", opacity: .7, animation: `bg-drift ${c.s}s ease-in-out infinite alternate${i % 2 ? "-reverse" : ""}` })} />)}
        {/* gorge interior — the deck line lives above it */}
        <div style={abs({ left: X0, top: DECK_Y - 6, width: GAPW, bottom: 0, overflow: "hidden" })}>
          <div style={abs({ inset: 0, background: `linear-gradient(180deg,${C.rockSh} 0%,${C.rockDk} 46%,${C.rockDeep} 84%,#38230f 100%)` })} />
          <div style={abs({ inset: 0, background: C.rockDk, opacity: .55, ...poly([[0, 0], [9, 0], [46, 100], [0, 100]]) })} />
          <div style={abs({ inset: 0, background: C.rockDeep, opacity: .6, ...poly([[91, 0], [100, 0], [100, 100], [58, 100]]) })} />
          <div style={abs({ left: "42%", bottom: 0, width: "16%", height: "11%", background: `linear-gradient(180deg,${C.riverLt},${C.riverDk})`, borderRadius: "40% 40% 0 0", opacity: .75 })} />
        </div>
        <Cliff side="left" />
        <Cliff side="right" />

        {children}

        {/* work-board */}
        <div style={abs({ left: 0, right: 0, top: 22, display: "flex", justifyContent: "center", pointerEvents: "none" })}>
          <div style={{ padding: 7, borderRadius: 18, background: C.teal, boxShadow: "0 6px 0 rgba(9,63,58,.5)" }}>
            <div style={{ border: "3px dashed rgba(255,255,255,.5)", borderRadius: 12, padding: "8px 30px", fontSize: 27, fontWeight: 800, color: tone === "ok" ? "#c8ffe0" : "#eafcf6", textAlign: "center", maxWidth: 820 }}>{title}</div>
          </div>
        </div>
      </div>
      <style>{KEYFRAMES}</style>
    </div>
  );
}

// small helpers shared by scenes
const useGame = <T extends object>(init: T) => {
  const st = useRef<T>({ ...init });
  const [, force] = useReducer((x) => x + 1, 0);
  const set = (p: Partial<T>) => { Object.assign(st.current, p); force(); };
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const after = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return { s: st.current, set, after };
};
function Counter({ text, over }: { text: string; over?: boolean }) {
  return (
    <div style={abs({ left: 0, right: 0, top: DECK_Y + 86, display: "flex", justifyContent: "center", pointerEvents: "none" })}>
      <div style={{ padding: "6px 20px", borderRadius: 999, background: "rgba(255,252,244,.92)", fontSize: 25, fontWeight: 900, color: over ? "#c0392b" : "#5a3a18", boxShadow: "0 3px 8px rgba(60,35,10,.22)" }}>{text}</div>
    </div>
  );
}
function Confetti() {
  return <>{Array.from({ length: 22 }).map((_, i) => {
    const cx = X0 + (i * GAPW / 22), c = ["#e4572e", "#0e7c7b", "#7a4fa3", "#f5a623", "#3d7dca", "#2e9e5b"][i % 6];
    return <div key={"cf" + i} style={abs({ left: cx, top: 120, width: 12, height: 16, borderRadius: 2, background: c, pointerEvents: "none", animation: `bg-conf ${1.1 + (i % 4) * 0.15}s ${(i % 6) * 0.05}s ease-in both` })} />;
  })}</>;
}

/** THE HERO — a measured bed from 0 → 1 with `den` equal tenth-ticks. Planks
 *  fill it; the empty part shows the scale. High-contrast so it leads the eye. */
function NumberLine({ den, goalNum, ticks = true }: { den: number; goalNum?: number; ticks?: boolean }) {
  const unit = GAPW / den, RY = DECK_Y + 4, RH = 26;
  return (
    <div style={abs({ inset: 0, zIndex: 2, pointerEvents: "none" })}>
      <div style={abs({ left: X0 - 4, top: RY, width: GAPW + 8, height: RH, borderRadius: 6, background: "#f6ead2", boxShadow: "0 3px 0 rgba(120,80,40,.28)" })} />
      {ticks && Array.from({ length: den + 1 }).map((_, i) => {
        const big = i === 0 || i === den || i === goalNum;
        return <div key={"tk" + i} style={abs({ left: X0 + unit * i - (big ? 2 : 1.25), top: RY + 3, width: big ? 4 : 2.5, height: big ? RH - 6 : RH - 13, borderRadius: 2, background: i === goalNum ? C.gold : "#8a5a2e" })} />;
      })}
      {/* 0 and 1 ALWAYS render at the bed ends, on a cream pill so they stay
          legible over any part of the scene (never washed out / never misplaced) */}
      <div style={abs({ left: X0 - 16, top: RY + RH + 1, width: 28, height: 25, borderRadius: 7, background: "rgba(246,234,210,.96)", textAlign: "center", fontSize: 20, fontWeight: 900, color: "#5a3a18", lineHeight: "25px", boxShadow: "0 1px 3px rgba(60,35,10,.3)" })}>0</div>
      <div style={abs({ left: X0 + GAPW - 12, top: RY + RH + 1, width: 28, height: 25, borderRadius: 7, background: "rgba(246,234,210,.96)", textAlign: "center", fontSize: 20, fontWeight: 900, color: "#5a3a18", lineHeight: "25px", boxShadow: "0 1px 3px rgba(60,35,10,.3)" })}>1</div>
    </div>
  );
}

/** The builder (left ledge) + cub (right ledge) as sprites over the scene. mood
 *  drives pose + motion: idle waits (gentle bob), work leans in / bounces with the
 *  activity, win cheers, wrong shakes/saddens. A positioned WRAPPER carries the mood
 *  loop; an inner img carries a one-shot REACT hop that replays on each interaction
 *  (bump `reactKey`). Splitting them keeps the sprite seated on its ledge either way. */
function Characters({ mood = "idle", hideBuilder = false }: { mood?: "idle" | "work" | "win" | "wrong"; hideBuilder?: boolean }) {
  const win = mood === "win";
  // CODED, in-place: the builder waits, leans in while working, and calmly cheers
  // on his own ledge when done. No walking across, no random hops.
  return <>
    {!hideBuilder && (
      <div style={abs({ left: 150, top: DECK_Y - 126, zIndex: 6, pointerEvents: "none", transformOrigin: "bottom center", filter: "drop-shadow(0 5px 4px rgba(40,25,10,.32))" })}>
        <Builder H={126} cheer={win} saw={mood === "work"} />
      </div>
    )}
    <div style={abs({ left: X0 + GAPW + 44, top: DECK_Y - 78, zIndex: 6, pointerEvents: "none", transformOrigin: "bottom center", filter: "drop-shadow(0 4px 3px rgba(40,25,10,.3))" })}>
      <Cub H={78} />
    </div>
  </>;
}

// ── SPAN ────────────────────────────────────────────────────────────────────
// The gap IS the whole (0 → 1), divided into `den` equal ticks. A goal flag
// stands on a rock spire at num/den. The child lays TRUE 1/den planks (each
// 1/den of the whole gap) up to the flag; the remaining (den-num)/den stays
// visibly open, so 5/8 is plainly 5 of 8 parts, never a full crossing.
//
// Two optional modes ride on the SAME engine + number-line art:
//   • start=k   PREFILL (subtraction). Planks 0..k are pre-laid (a settled,
//               already-built section); the child lays only the remaining
//               num-k, and the readout frames it as num/den minus start/den.
//   • pick=true CHOOSE-YOUR-TARGET (create). 2-3 target buttons sit above the
//               bed; tapping one sets the goal, then the child spans to it.
/** For pick mode: 2-3 spread numerators over `den` (den 8 → 3/8, 5/8, 7/8). */
function spanTargets(den: number): number[] {
  const raw = [Math.round(den * 0.375), Math.round(den * 0.625), Math.round(den * 0.875)];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const r of raw) {
    const v = Math.min(den, Math.max(1, r));
    if (!seen.has(v)) { seen.add(v); out.push(v); }
  }
  return out;
}
/** The plank TRAY: 2-3 plank sizes (in 1/den units) the child taps to COMPOSE the
 *  target. Different sizes force real "add like fractions" thinking (build 5/8 as
 *  3/8 + 2/8, your way), not one button tapped five times. */
function spanTray(den: number): number[] {
  return [1, 2, 3].filter((s) => s < den);
}
export function SpanScene({ num = 5, den = 8, start = 0, pick = false, sound = true, orderText, onWin }: { num?: number; den?: number; start?: number; pick?: boolean; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const targets = pick ? spanTargets(den) : [];
  // pre-laid section (subtraction). Clamp to leave at least one plank to lay; pick mode ignores start.
  const effStart = pick ? 0 : Math.min(Math.max(Math.floor(start), 0), Math.max(num - 1, 0));
  const sub = effStart > 0;            // subtraction framing (something already built)
  // pieces = the plank LENGTHS (in 1/den units) the child has laid, in order.
  const { s, set, after } = useGame({ pieces: [] as number[], goal: (pick ? null : num) as number | null, over: null as number | null, drop: false, walk: false, crossed: false, beat: 0 });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const unit = GAPW / den;             // one 1/den = 1/den of the WHOLE gap
  const target = s.goal;               // effective goal (null in pick mode until chosen)
  const reached = s.walk;              // target hit → crossing/celebration
  const laidUnits = effStart + s.pieces.reduce((a, b) => a + b, 0);
  const goalX = target != null ? X0 + unit * target : 0;
  const tray = spanTray(den);
  const choose = (g: number) => { if (reached || s.goal !== null) return; set({ goal: g }); sfx("ding"); };
  const place = (size: number) => {
    if (reached || target == null) return;
    if (laidUnits + size > target) { sfx("nope"); set({ over: size }); after(560, () => set({ over: null })); return; }
    const pieces = [...s.pieces, size];
    const total = effStart + pieces.reduce((a, b) => a + b, 0);
    set({ pieces, over: null, drop: true, beat: s.beat + 1 }); sfx("thunk");
    after(430, () => set({ drop: false }));
    if (total === target) { sfx("reach"); after(340, () => set({ walk: true })); after(520, () => set({ crossed: true })); after(1850, () => onWinRef.current?.()); }
  };
  const undo = () => { if (reached || !s.pieces.length) return; set({ pieces: s.pieces.slice(0, -1) }); sfx("cut"); };
  const title = reached
    ? (sub ? `${target}/${den} − ${effStart}/${den} = ${(target ?? 0) - effStart}/${den}. Cross the bridge!` : `You spanned ${target}/${den} — cross the bridge!`)
    : (pick && target == null) ? (orderText ?? `Pick a target, then build it from the plank tray`)
    : sub ? (orderText ?? `${effStart}/${den} is down. Tap planks to reach ${target}/${den}`)
    : (orderText ?? `Tap planks from the tray to reach ${target}/${den}`);
  const counterText = s.over != null
    ? `A ${s.over}/${den} plank passes ${target}/${den}!`
    : reached ? (sub ? `${target}/${den} − ${effStart}/${den} = ${(target ?? 0) - effStart}/${den}` : `${laidUnits}/${den} — the bridge holds!`)
    : `${laidUnits}/${den} laid  ·  reach ${target}/${den}`;
  let off = effStart;
  return (
    <GorgeFrame title={title} tone={reached ? "ok" : "ink"}>
      <Characters mood={reached ? "win" : s.over != null ? "wrong" : s.pieces.length ? "work" : "idle"} hideBuilder={s.walk} />
      {/* THE NUMBER LINE (hero) — cream 0→1 bed; gold tick on the chosen goal */}
      <NumberLine den={den} goalNum={target ?? undefined} />
      {/* pre-laid section (subtraction) — reads as already-built */}
      {effStart > 0 && (
        <div style={abs({ left: X0, top: DECK_Y - PLANK_H, width: unit * effStart, height: PLANK_H, pointerEvents: "none", filter: reached ? undefined : "brightness(.85) saturate(.9)" })}>
          <Plank x={0} y={0} w={unit * effStart} h={PLANK_H} tone={reached ? "green" : "wood"} label={`${effStart}/${den}`} />
        </div>
      )}
      {/* child-laid planks, end to end — each labelled with ITS OWN fraction, so the
          composition (3/8 + 2/8) is visible right on the bed */}
      {s.pieces.map((size, i) => {
        const left = X0 + unit * off, w = unit * size; off += size;
        return (
          <div key={"pc" + i} style={abs({ left, top: DECK_Y - PLANK_H, width: w, height: PLANK_H, pointerEvents: "none" })}>
            <Plank x={0} y={0} w={w} h={PLANK_H} tone={reached ? "green" : "wood"} label={`${size}/${den}`} drop={i === s.pieces.length - 1 && s.drop} />
          </div>
        );
      })}
      {/* goal FLAG at num/den */}
      {target != null && <>
        <div style={abs({ left: goalX - 1.5, top: DECK_Y - PLANK_H - 30, width: 3, height: PLANK_H + 30, background: "#8a5a2e", zIndex: 4 })} />
        <div style={abs({ left: goalX + 1.5, top: DECK_Y - PLANK_H - 30, width: 30, height: 20, background: "#e0691a", ...poly([[0, 0], [100, 50], [0, 100]]), zIndex: 4, animation: "bg-wave 2.2s ease-in-out infinite", transformOrigin: "left" })} />
        <div style={abs({ left: goalX - 25, top: DECK_Y - PLANK_H - 58, width: 50, height: 24, borderRadius: 8, background: C.gold, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, color: "#4a3708", zIndex: 5, boxShadow: "0 3px 0 #c4820c" })}>{target}/{den}</div>
      </>}
      {/* PAYOFF: the builder walks the finished span to the goal flag */}
      {s.walk && <div style={abs({ left: s.crossed ? goalX - 44 : 120, top: DECK_Y - PLANK_H - 116, zIndex: 10, transition: "left 1.35s ease-in-out" })}><Builder H={112} cheer /></div>}
      {reached && <Confetti />}
      {target != null && <Counter over={s.over != null} text={counterText} />}
      {/* pick mode: choose the target first */}
      {pick && target == null && !reached && <div style={abs({ left: 0, right: 0, top: DECK_Y - 128, display: "flex", gap: 16, justifyContent: "center", zIndex: 5 })}>
        {targets.map((g) => (
          <button key={g} type="button" onPointerDown={(e) => { e.stopPropagation(); choose(g); }} style={{ border: "none", padding: "12px 26px", borderRadius: 16, background: C.teal, color: "#eafcf6", fontSize: 28, fontWeight: 900, boxShadow: "0 5px 0 rgba(9,63,58,.5)", cursor: "pointer", animation: "bg-bob 2.6s ease-in-out infinite" }}>{g}/{den}</button>
        ))}
      </div>}
      {/* THE PLANK TRAY — tap a plank size to lay it; build the target your way */}
      {!reached && target != null && <div style={abs({ left: 0, right: 0, bottom: 14, zIndex: 8, display: "flex", justifyContent: "center" })}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-end", padding: "10px 16px 12px", borderRadius: 18, background: "rgba(58,35,18,.42)" }}>
          <span style={{ alignSelf: "center", color: "#fff8ec", fontWeight: 800, fontSize: 17, marginRight: 2, textShadow: "0 1px 2px rgba(0,0,0,.45)" }}>Planks</span>
          {tray.map((size) => {
            const w = Math.max(unit * size, 46), fits = laidUnits + size <= target;
            return (
              <button key={size} type="button" onPointerDown={(e) => { e.stopPropagation(); place(size); }} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", opacity: fits ? 1 : 0.4, animation: s.over === size ? "bg-shake .5s" : "bg-bob 3s ease-in-out infinite" }}>
                <div style={{ position: "relative", width: w, height: PLANK_H + 6 }}><Plank x={0} y={3} w={w} h={PLANK_H} tone="wood" label={`${size}/${den}`} /></div>
              </button>
            );
          })}
          {s.pieces.length > 0 && <button type="button" onPointerDown={(e) => { e.stopPropagation(); undo(); }} style={{ alignSelf: "center", border: "none", borderRadius: 12, background: "rgba(255,252,244,.92)", color: "#a8461e", fontWeight: 900, fontSize: 22, padding: "6px 13px", cursor: "pointer", marginLeft: 2, boxShadow: "0 3px 0 rgba(120,60,20,.4)" }}>↩</button>}
        </div>
      </div>}
    </GorgeFrame>
  );
}

// ── CUT ───────────────────────────────────────────────────────────────────
export function CutScene({ parts: target = 4, sound = true, orderText, onWin }: { parts?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const { s, set, after } = useGame({ parts: 1, dust: false, won: false, beat: 0 });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const done = s.won;
  const cut = () => {
    if (done) return;
    const np = Math.min(target, s.parts + 1);
    set({ parts: np, dust: true, beat: s.beat + 1 });
    after(340, () => set({ dust: false }));
    if (np >= target) { sfx("ding"); after(420, () => { set({ won: true }); onWinRef.current?.(); }); } else sfx("cut");
  };
  const seg = GAPW / s.parts;
  return (
    <GorgeFrame title={done ? `${target} equal parts. Each one is 1/${target}!` : orderText ?? `Tap the plank to cut it into ${target} equal parts`} tone={done ? "ok" : "ink"}>
      {/* number-line bed = the whole plank (1), divided as it is cut */}
      <Characters mood={done ? "win" : s.parts > 1 ? "work" : "idle"} />
      <NumberLine den={s.parts} ticks={s.parts > 1} />
      {/* the WHOLE plank (=1); tap to cut into distinct 1/N pieces that sit on the bed */}
      <div onPointerDown={(e) => { e.stopPropagation(); cut(); }} style={abs({ left: X0, top: DECK_Y - PLANK_H, width: GAPW, height: PLANK_H, zIndex: 3, cursor: done ? "default" : "pointer", animation: done ? "bg-glow 1.4s ease-in-out infinite" : undefined })}>
        {s.parts === 1 ? (
          <Plank x={0} y={0} w={GAPW} h={PLANK_H} tone="wood" label="1 whole" />
        ) : (
          Array.from({ length: s.parts }).map((_, i) => (
            <div key={"pc" + i} style={{ animation: i === s.parts - 1 ? "bg-pop .3s ease-out" : undefined }}>
              <Plank x={seg * i + 3} y={0} w={seg - 6} h={PLANK_H} tone={done ? "green" : "wood"} label={`1/${s.parts}`} />
            </div>
          ))
        )}
      </div>
      {s.dust && Array.from({ length: 4 }).map((_, i) => <div key={"d" + i} style={abs({ left: X0 + seg * (s.parts - 1) - 12 + i * 8, top: DECK_Y - PLANK_H - 12, width: 8, height: 8, borderRadius: "50%", background: C.woodLt, pointerEvents: "none", animation: "bg-dustA .34s ease-out forwards" })} />)}
      {done && <Confetti />}
      <Counter text={done ? "The whole plank is 1. Each equal piece is a unit fraction." : `so far: ${s.parts} part${s.parts > 1 ? "s" : ""}`} />
    </GorgeFrame>
  );
}

// ── COMPARE ─────────────────────────────────────────────────────────────────
export function CompareScene({ a = { n: 2, m: 1 }, b = { n: 4, m: 2 }, sound = true, orderText, onWin }: { a?: { n: number; m?: number }; b?: { n: number; m?: number }; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const lenA = (a.m ?? 1) / a.n, lenB = (b.m ?? 1) / b.n;
  const correct: "a" | "b" | "same" = Math.abs(lenA - lenB) < 1e-9 ? "same" : lenA > lenB ? "a" : "b";
  const { s, set, after } = useGame({ done: false, wrong: null as string | null });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const pick = (c: "a" | "b" | "same") => {
    if (s.done) return;
    if (c === correct) { set({ done: true }); sfx("ding"); after(500, () => onWinRef.current?.()); }
    else { set({ wrong: c }); sfx("nope"); after(600, () => set({ wrong: null })); }
  };
  const done = s.done, sameWin = done && correct === "same";
  // BOTH planks laid side by side on the SAME broken-bridge span, both anchored at 0
  // (front lane + back lane), so length is compared directly — never one floating above the other.
  const BACK = DECK_Y - PLANK_H - 24, FRONT = DECK_Y - PLANK_H;
  const rows: { key: "a" | "b"; f: { n: number; m?: number }; len: number; y: number; back: boolean }[] = [
    { key: "a", f: a, len: lenA, y: BACK, back: true },
    { key: "b", f: b, len: lenB, y: FRONT, back: false },
  ];
  return (
    <GorgeFrame title={done ? (correct === "same" ? "Same length. They're equal!" : "Nice! You read the length, not the number.") : orderText ?? "Which plank reaches further? (or Same?)"} tone={done ? "ok" : "ink"}>
      {/* number-line bed = the whole (0 → 1) both lanes are measured against */}
      <Characters mood={done ? "win" : s.wrong ? "wrong" : "idle"} />
      <NumberLine den={2} ticks={false} />
      {/* left anchor post both lanes lie against */}
      <div style={abs({ left: X0 - 10, top: BACK - 8, width: 12, height: FRONT - BACK + PLANK_H + 12, borderRadius: 4, background: C.woodDk, zIndex: 3 })} />
      {rows.map((r) => {
        const w = GAPW * r.len, hit = done ? undefined : () => pick(r.key), win = done && (correct === r.key || correct === "same");
        const ph = r.back ? PLANK_H - 6 : PLANK_H;
        return (
          <div key={r.key} onPointerDown={hit ? (e) => { e.stopPropagation(); hit(); } : undefined} style={abs({ left: X0, top: sameWin ? FRONT : r.y, zIndex: r.back ? 3 : 4, cursor: done ? "default" : "pointer", transition: "top .5s cubic-bezier(.3,1.4,.5,1)", opacity: s.wrong === r.key ? .5 : 1, filter: win ? "drop-shadow(0 0 10px rgba(130,186,92,.9))" : r.back ? "brightness(.9)" : undefined, animation: s.wrong === r.key ? "bg-shake .5s" : undefined })}>
            <Plank x={0} y={0} w={w} h={ph} tone={win ? "green" : "wood"} label={`${r.f.m ?? 1}/${r.f.n}`} />
            {/* division ticks (each 1/n of the whole) along the plank */}
            {Array.from({ length: r.f.n - 1 }).map((_, i) => <div key={i} style={abs({ left: (GAPW / r.f.n) * (i + 1) - 1, top: 2, width: 2, height: ph - 4, background: "rgba(124,74,30,.4)" })} />)}
          </div>
        );
      })}
      {done && correct === "same" && <Confetti />}
      {!done && (
        <div style={abs({ left: 0, right: 0, bottom: 30, display: "flex", justifyContent: "center" })}>
          <button type="button" onPointerDown={(e) => { e.stopPropagation(); pick("same"); }} style={{ border: "none", padding: "14px 38px", borderRadius: 999, background: s.wrong === "same" ? "#c0392b" : C.gold, color: "#4a3708", fontSize: 28, fontWeight: 800, boxShadow: "0 6px 0 #c4820c", cursor: "pointer", animation: s.wrong === "same" ? "bg-shake .5s" : "bg-bob 2.6s ease-in-out infinite" }}>Same length</button>
        </div>
      )}
    </GorgeFrame>
  );
}

/** Calm, non-interactive backdrop (mission / predict beats). */
function AmbientScene({ orderText }: { orderText?: string }) {
  return (
    <GorgeFrame title={orderText ?? "The Bridge Crew — span every gap with fractions"} tone="ink">
      <NumberLine den={4} ticks={false} />
    </GorgeFrame>
  );
}

/** Route a bridge stageConfig to its scene. */
export function BridgeGameScene(props: { scene?: string; parts?: number; a?: { n: number; m?: number }; b?: { n: number; m?: number }; num?: number; den?: number; start?: number; pick?: boolean; orderText?: string; sound?: boolean; onWin?: () => void }) {
  const { scene = "span", ...rest } = props;
  if (scene === "ambient") return <AmbientScene orderText={rest.orderText} />;
  if (scene === "cut") return <CutScene parts={rest.parts} orderText={rest.orderText} sound={rest.sound} onWin={rest.onWin} />;
  if (scene === "compare") return <CompareScene a={rest.a} b={rest.b} orderText={rest.orderText} sound={rest.sound} onWin={rest.onWin} />;
  return <SpanScene num={rest.num} den={rest.den} start={rest.start} pick={rest.pick} orderText={rest.orderText} sound={rest.sound} onWin={rest.onWin} />;
}

// back-compat alias for the standalone preview
export const BridgeSpanGame = SpanScene;

const KEYFRAMES = `
@keyframes bg-bob {0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes bg-cheer {0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
@keyframes bg-work {0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-9px) rotate(3deg)}}
@keyframes bg-watch {0%,100%{transform:translateY(0) scale(1)}30%{transform:translateY(-11px) scale(1.05)}62%{transform:translateY(-2px) scale(1)}}
@keyframes bg-react {0%{transform:translateY(0) scale(1)}38%{transform:translateY(-13px) scale(1.13)}100%{transform:translateY(0) scale(1)}}
@keyframes bg-drift {from{transform:translateX(-40px)}to{transform:translateX(40px)}}
@keyframes bg-fly {0%{transform:translateX(0) translateY(0)}50%{transform:translateX(120px) translateY(-14px)}100%{transform:translateX(240px) translateY(0)}}
@keyframes bg-shimmer {0%,100%{opacity:.35}50%{opacity:.85}}
@keyframes bg-wave {0%,100%{transform:scaleX(1)}50%{transform:scaleX(.86)}}
@keyframes bg-sway {0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes bg-saw {0%,100%{transform:rotate(-46deg)}50%{transform:rotate(-30deg)}}
@keyframes bg-slam {0%{transform:translateY(-70px);opacity:.4}62%{transform:translateY(4px) scaleY(.84)}100%{transform:none}}
@keyframes bg-pop {0%{transform:scale(.2);opacity:0}60%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}
@keyframes bg-glow {0%,100%{filter:drop-shadow(0 0 0 rgba(46,158,91,0))}50%{filter:drop-shadow(0 0 8px rgba(46,158,91,.8))}}
@keyframes bg-dustA {0%{opacity:.85;transform:scale(.4)}100%{opacity:0;transform:scale(1.7) translateY(-18px)}}
@keyframes bg-dustB {0%{opacity:.85;transform:scale(.4)}100%{opacity:0;transform:scale(1.7) translateY(-18px)}}
@keyframes bg-shock {0%{opacity:.95;transform:scaleX(.2) scaleY(1)}100%{opacity:0;transform:scaleX(1.1) scaleY(2.6)}}
@keyframes bg-plus {0%{opacity:0;transform:translateY(12px) scale(.7)}22%{opacity:1;transform:translateY(-2px) scale(1.06)}78%{opacity:1}100%{opacity:0;transform:translateY(-60px) scale(1)}}
@keyframes bg-shake {0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(7px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
@keyframes bg-conf {0%{opacity:1;transform:translateY(-16px) rotate(0)}100%{opacity:0;transform:translateY(230px) rotate(340deg)}}
`;
