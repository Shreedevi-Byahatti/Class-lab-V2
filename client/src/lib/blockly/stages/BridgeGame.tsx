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
      <div style={abs({ left: p(21), top: p(37), width: p(4.5), height: p(31), background: "#ffe3a8" })} />
      <div style={abs({ left: p(38.5), top: p(37), width: p(4.5), height: p(31), background: "#ffe3a8" })} />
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
/** A FIXED HAND of planks (each usable once). Designed so exactly ONE subset sums
 *  to the needed length AND a greedy first pick overshoots — so the child must
 *  reason "add like fractions", and a wrong build genuinely FAILS. */
function spanInv(need: number): number[] {
  if (need <= 1) return [1, 1, 2];
  if (need === 2) return [1, 2, 3];
  const a = Math.floor(need / 2), b = need - a;   // a + b = need  (the one solution)
  return [need + 1, a, b].filter((x) => x >= 1);  // the (need+1) plank tempts a greedy pick → overshoot
}
export function SpanScene({ num = 5, den = 8, start = 0, pick = false, inv, sound = true, orderText, onWin }: { num?: number; den?: number; start?: number; pick?: boolean; inv?: number[]; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const targets = pick ? spanTargets(den) : [];
  const effStart = pick ? 0 : Math.min(Math.max(Math.floor(start), 0), Math.max(num - 1, 0));
  const sub = effStart > 0;
  const { s, set, after } = useGame({ used: [] as number[], goal: (pick ? null : num) as number | null, phase: "build" as "build" | "win" | "fail", why: "" as "long" | "short" | "", beat: 0 });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const unit = GAPW / den;
  const target = s.goal;
  const need = target != null ? target - effStart : 0;
  const hand = inv && inv.length ? inv : spanInv(need);
  const placedSizes = s.used.map((i) => hand[i]);
  const laid = effStart + placedSizes.reduce((a, b) => a + b, 0);
  const goalX = target != null ? X0 + unit * target : 0;
  const won = s.phase === "win", failed = s.phase === "fail";

  const choose = (g: number) => { if (s.phase !== "build" || s.goal !== null) return; set({ goal: g }); sfx("ding"); };
  const place = (i: number) => { if (s.phase !== "build" || target == null || s.used.includes(i)) return; sfx("thunk"); set({ used: [...s.used, i], beat: s.beat + 1 }); };
  const undo = () => { if (s.phase !== "build" || !s.used.length) return; set({ used: s.used.slice(0, -1) }); sfx("cut"); };
  const sendBuilder = () => {
    if (s.phase !== "build" || target == null || !s.used.length) return;
    if (laid === target) { sfx("reach"); set({ phase: "win" }); after(1500, () => onWinRef.current?.()); }
    else { sfx("nope"); set({ phase: "fail", why: laid > target ? "long" : "short" }); after(1750, () => set({ phase: "build", used: [], why: "" })); }
  };

  const title = won
    ? (sub ? `${target}/${den} − ${effStart}/${den} = ${(target ?? 0) - effStart}/${den}. The bridge holds!` : `${target}/${den} exactly. The bridge holds!`)
    : failed ? (s.why === "long" ? `Too long! ${laid}/${den} passes ${target}/${den}, so it fell!` : `Too short! ${laid}/${den} cannot reach ${target}/${den}, so it fell!`)
    : (pick && target == null) ? (orderText ?? `Pick how far to span`)
    : sub ? (orderText ?? `${effStart}/${den} is down. Add planks to reach exactly ${target}/${den}, then Send the Builder`)
    : (orderText ?? `Build the bridge to exactly ${target}/${den}, then Send the Builder`);
  const counterText = won ? `${laid}/${den} = ${target}/${den} ✓` : failed ? (s.why === "long" ? "Too long!" : "Too short!") : `built ${laid}/${den}  ·  goal ${target}/${den}`;

  const BED_TOP = DECK_Y - PLANK_H, BED_H = PLANK_H;   // planks lie IN the ruler
  let off = effStart;
  return (
    <GorgeFrame title={title} tone={won ? "ok" : "ink"}>
      <Characters mood={won ? "win" : failed ? "wrong" : s.used.length ? "work" : "idle"} />
      {target != null && <>
        {/* the ruler bed — the 0→1 measured channel the planks lie IN */}
        <div style={abs({ left: X0 - 4, top: BED_TOP - 2, width: GAPW + 8, height: BED_H + 4, borderRadius: 6, background: "#f6ead2", boxShadow: "0 3px 0 rgba(120,80,40,.28)", zIndex: 1 })} />
        {/* pre-laid section (subtraction) */}
        {effStart > 0 && (
          <div style={abs({ left: X0, top: BED_TOP, width: unit * effStart, height: BED_H, pointerEvents: "none", zIndex: 2, filter: won ? undefined : "brightness(.85) saturate(.9)", animation: failed ? "bg-fall .8s ease-in .1s forwards" : undefined })}>
            <Plank x={0} y={0} w={unit * effStart} h={BED_H} tone={won ? "green" : "wood"} label={`${effStart}/${den}`} />
          </div>
        )}
        {/* placed planks, end to end, IN the ruler */}
        {placedSizes.map((size, i) => {
          const left = X0 + unit * off, w = unit * size; off += size;
          return (
            <div key={"pc" + i} style={abs({ left, top: BED_TOP, width: w, height: BED_H, pointerEvents: "none", zIndex: 3, animation: failed ? `bg-fall .8s ease-in ${0.05 * i}s forwards` : undefined })}>
              <Plank x={0} y={0} w={w} h={BED_H} tone={won ? "green" : "wood"} label={`${size}/${den}`} drop={i === placedSizes.length - 1 && !won && !failed} />
            </div>
          );
        })}
        {/* division ticks OVER the planks — the plank is visibly measured on the ruler */}
        <div style={abs({ inset: 0, zIndex: 4, pointerEvents: "none" })}>
          {Array.from({ length: den + 1 }).map((_, i) => {
            const big = i === 0 || i === den || i === target;
            return <div key={"tk" + i} style={abs({ left: X0 + unit * i - (big ? 2 : 1), top: BED_TOP - (big ? 6 : 2), width: big ? 3.5 : 2, height: BED_H + (big ? 12 : 6), borderRadius: 2, background: i === target ? C.gold : "rgba(90,58,30,.5)" })} />;
          })}
          <div style={abs({ left: X0 - 16, top: BED_TOP + BED_H + 8, width: 28, height: 24, borderRadius: 7, background: "rgba(246,234,210,.96)", textAlign: "center", fontSize: 19, fontWeight: 900, color: "#5a3a18", lineHeight: "24px", boxShadow: "0 1px 3px rgba(60,35,10,.3)" })}>0</div>
          <div style={abs({ left: X0 + GAPW - 12, top: BED_TOP + BED_H + 8, width: 28, height: 24, borderRadius: 7, background: "rgba(246,234,210,.96)", textAlign: "center", fontSize: 19, fontWeight: 900, color: "#5a3a18", lineHeight: "24px", boxShadow: "0 1px 3px rgba(60,35,10,.3)" })}>1</div>
        </div>
        {/* goal FLAG at target */}
        <div style={abs({ left: goalX - 1.5, top: BED_TOP - 42, width: 3, height: 42, background: "#8a5a2e", zIndex: 5 })} />
        <div style={abs({ left: goalX + 1.5, top: BED_TOP - 42, width: 28, height: 18, background: "#e0691a", ...poly([[0, 0], [100, 50], [0, 100]]), zIndex: 5, animation: "bg-wave 2.2s ease-in-out infinite", transformOrigin: "left" })} />
        <div style={abs({ left: goalX - 24, top: BED_TOP - 70, width: 48, height: 24, borderRadius: 8, background: C.gold, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, color: "#4a3708", zIndex: 6, boxShadow: "0 3px 0 #c4820c" })}>{target}/{den}</div>
      </>}
      {won && <Confetti />}
      {target != null && <Counter over={failed} text={counterText} />}

      {/* pick mode: choose the target first */}
      {pick && target == null && s.phase === "build" && <div style={abs({ left: 0, right: 0, top: DECK_Y - 128, display: "flex", gap: 16, justifyContent: "center", zIndex: 8 })}>
        {targets.map((g) => (
          <button key={g} type="button" onPointerDown={(e) => { e.stopPropagation(); choose(g); }} style={{ border: "none", padding: "12px 26px", borderRadius: 16, background: C.teal, color: "#eafcf6", fontSize: 28, fontWeight: 900, boxShadow: "0 5px 0 rgba(9,63,58,.5)", cursor: "pointer", animation: "bg-bob 2.6s ease-in-out infinite" }}>{g}/{den}</button>
        ))}
      </div>}

      {/* THE PLANK HAND (each usable once) + Send the Builder → win or FALL */}
      {s.phase === "build" && target != null && <div style={abs({ left: 0, right: 0, bottom: 12, zIndex: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 })}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", padding: "9px 14px 11px", borderRadius: 16, background: "rgba(58,35,18,.42)" }}>
          <span style={{ alignSelf: "center", color: "#fff8ec", fontWeight: 800, fontSize: 16, marginRight: 2, textShadow: "0 1px 2px rgba(0,0,0,.45)" }}>Planks</span>
          {hand.map((size, i) => {
            const usedP = s.used.includes(i), w = Math.max(unit * size, 44);
            return (
              <button key={i} type="button" disabled={usedP} onPointerDown={(e) => { e.stopPropagation(); place(i); }} style={{ border: "none", background: "transparent", padding: 0, cursor: usedP ? "default" : "pointer", opacity: usedP ? 0.28 : 1, animation: usedP ? undefined : "bg-bob 3s ease-in-out infinite" }}>
                <div style={{ position: "relative", width: w, height: PLANK_H + 4 }}><Plank x={0} y={2} w={w} h={PLANK_H} tone="wood" label={`${size}/${den}`} /></div>
              </button>
            );
          })}
          {s.used.length > 0 && <button type="button" onPointerDown={(e) => { e.stopPropagation(); undo(); }} style={{ alignSelf: "center", border: "none", borderRadius: 12, background: "rgba(255,252,244,.92)", color: "#a8461e", fontWeight: 900, fontSize: 20, padding: "6px 12px", cursor: "pointer", marginLeft: 2, boxShadow: "0 3px 0 rgba(120,60,20,.4)" }}>↩</button>}
        </div>
        <button type="button" disabled={!s.used.length} onPointerDown={(e) => { e.stopPropagation(); sendBuilder(); }} style={{ border: "none", padding: "11px 32px", borderRadius: 999, background: s.used.length ? C.gold : "rgba(180,150,110,.5)", color: "#4a3708", fontSize: 23, fontWeight: 900, boxShadow: s.used.length ? "0 5px 0 #c4820c" : "none", cursor: s.used.length ? "pointer" : "default", animation: s.used.length ? "bg-bob 2.4s ease-in-out infinite" : undefined }}>Send the Builder! 🚶</button>
      </div>}
    </GorgeFrame>
  );
}

// ── CUT ───────────────────────────────────────────────────────────────────
export function CutScene({ parts: target = 4, sound = true, orderText, onWin }: { parts?: number; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const { s, set, after } = useGame({ parts: 1, phase: "build" as "build" | "win" | "fail", why: "" as "few" | "many" | "", dust: false, beat: 0 });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const won = s.phase === "win", failed = s.phase === "fail";
  const MAXP = target + 3;                          // can over-cut (and then fail) — a real choice
  const cbtn = (bg: string, fg: string): React.CSSProperties => ({ border: "none", padding: "11px 22px", borderRadius: 14, background: bg, color: fg, fontSize: 20, fontWeight: 900, boxShadow: "0 4px 0 rgba(80,50,20,.35)", cursor: "pointer" });
  const cut = () => { if (s.phase !== "build") return; if (s.parts >= MAXP) { sfx("nope"); return; } sfx("cut"); set({ parts: s.parts + 1, dust: true, beat: s.beat + 1 }); after(320, () => set({ dust: false })); };
  const uncut = () => { if (s.phase !== "build" || s.parts <= 1) return; sfx("cut"); set({ parts: s.parts - 1 }); };
  const commit = () => {
    if (s.phase !== "build") return;
    if (s.parts === target) { sfx("ding"); set({ phase: "win" }); after(1400, () => onWinRef.current?.()); }
    else { sfx("nope"); set({ phase: "fail", why: s.parts < target ? "few" : "many" }); after(1750, () => set({ phase: "build", parts: 1, why: "" })); }
  };
  const seg = GAPW / s.parts;
  const title = won ? `${target} equal parts. Each piece is 1/${target}!`
    : failed ? (s.why === "few" ? `Too few pieces. 1/${s.parts} is bigger than 1/${target}, so it broke!` : `Too many cuts. 1/${s.parts} is smaller than 1/${target}, so it snapped!`)
    : orderText ?? `Cut the plank so every piece is exactly 1/${target}`;
  const counter = won ? `each equal piece = 1/${target} ✓` : failed ? (s.why === "few" ? "pieces too big!" : "pieces too thin!") : `each piece = 1/${s.parts}  ·  goal 1/${target}`;
  return (
    <GorgeFrame title={title} tone={won ? "ok" : "ink"}>
      {/* number-line bed = the whole plank (1), divided as it is cut */}
      <Characters mood={won ? "win" : failed ? "wrong" : s.parts > 1 ? "work" : "idle"} />
      <NumberLine den={s.parts} ticks={s.parts > 1} />
      {/* the WHOLE plank (=1); tap to add a cut → distinct equal 1/N pieces on the bed */}
      <div onPointerDown={(e) => { e.stopPropagation(); cut(); }} style={abs({ left: X0, top: DECK_Y - PLANK_H, width: GAPW, height: PLANK_H, zIndex: 3, cursor: won || failed ? "default" : "pointer", animation: won ? "bg-glow 1.4s ease-in-out infinite" : undefined })}>
        {s.parts === 1 ? (
          <Plank x={0} y={0} w={GAPW} h={PLANK_H} tone="wood" label="1 whole" />
        ) : (
          Array.from({ length: s.parts }).map((_, i) => (
            <div key={"pc" + i} style={{ animation: failed ? `bg-fall .8s ease-in ${0.05 * i}s forwards` : i === s.parts - 1 ? "bg-pop .3s ease-out" : undefined }}>
              <Plank x={seg * i + 3} y={0} w={seg - 6} h={PLANK_H} tone={won ? "green" : "wood"} label={`1/${s.parts}`} />
            </div>
          ))
        )}
      </div>
      {/* gold aim-notch at 1/target so the child can size the FIRST piece to the goal */}
      {!won && !failed && <div style={abs({ left: X0 + GAPW / target - 1.5, top: DECK_Y - PLANK_H - 26, width: 3, height: 26, background: C.gold, zIndex: 4 })} />}
      {s.dust && !failed && Array.from({ length: 4 }).map((_, i) => <div key={"d" + i} style={abs({ left: X0 + seg * (s.parts - 1) - 12 + i * 8, top: DECK_Y - PLANK_H - 12, width: 8, height: 8, borderRadius: "50%", background: C.woodLt, pointerEvents: "none", animation: "bg-dustA .34s ease-out forwards" })} />)}
      {won && <Confetti />}
      <Counter over={failed} text={counter} />
      {/* controls: cut, undo a cut, commit — the real decision is WHEN to stop */}
      {!won && !failed && <div style={abs({ left: 0, right: 0, bottom: 16, zIndex: 8, display: "flex", gap: 12, justifyContent: "center", alignItems: "center" })}>
        <button type="button" onPointerDown={(e) => { e.stopPropagation(); cut(); }} style={{ ...cbtn(C.teal, "#eafcf6"), animation: "bg-bob 3s ease-in-out infinite" }}>✂ Cut</button>
        {s.parts > 1 && <button type="button" onPointerDown={(e) => { e.stopPropagation(); uncut(); }} style={cbtn("rgba(255,252,244,.92)", "#a8461e")}>↩</button>}
        <button type="button" onPointerDown={(e) => { e.stopPropagation(); commit(); }} style={{ ...cbtn(C.gold, "#4a3708"), boxShadow: "0 4px 0 #c4820c" }}>Use these pieces!</button>
      </div>}
    </GorgeFrame>
  );
}

// ── COMPARE ─────────────────────────────────────────────────────────────────
export function CompareScene({ a = { n: 2, m: 1 }, b = { n: 4, m: 2 }, sound = true, orderText, onWin }: { a?: { n: number; m?: number }; b?: { n: number; m?: number }; sound?: boolean; orderText?: string; onWin?: () => void }) {
  const lenA = (a.m ?? 1) / a.n, lenB = (b.m ?? 1) / b.n;
  const correct: "a" | "b" | "same" = Math.abs(lenA - lenB) < 1e-9 ? "same" : lenA > lenB ? "a" : "b";
  const { s, set, after } = useGame({ phase: "ask" as "ask" | "win" | "fail", chosen: null as "a" | "b" | "same" | null, beat: 0 });
  const sfx = useSfx(sound !== false);
  const onWinRef = useRef(onWin); onWinRef.current = onWin;
  const won = s.phase === "win", failed = s.phase === "fail";
  // A wrong pick isn't free: the builder steps onto that plank and it CRACKS +
  // tumbles into the gorge (real fail), then the round resets to try again.
  const pick = (c: "a" | "b" | "same") => {
    if (s.phase !== "ask") return;
    if (c === correct) { sfx("ding"); set({ phase: "win", chosen: c }); after(1500, () => onWinRef.current?.()); }
    else { sfx("nope"); set({ phase: "fail", chosen: c }); after(1700, () => set({ phase: "ask", chosen: null })); }
  };
  const sameWin = won && correct === "same";
  // BOTH planks laid side by side on the SAME broken-bridge span, both anchored at 0
  // (front lane + back lane), so length is compared directly — never one floating above the other.
  const BACK = DECK_Y - PLANK_H - 24, FRONT = DECK_Y - PLANK_H;
  const rows: { key: "a" | "b"; f: { n: number; m?: number }; len: number; y: number; back: boolean }[] = [
    { key: "a", f: a, len: lenA, y: BACK, back: true },
    { key: "b", f: b, len: lenB, y: FRONT, back: false },
  ];
  const title = won ? (correct === "same" ? "Same length. They are equal!" : "It holds! You read the length, not the number.")
    : failed ? (s.chosen === "same" ? "Not the same. Look again at the lengths, then retry." : "Too short! That plank cracked. Try the other one.")
    : orderText ?? "Which plank reaches further? Tap it. (or Same length)";
  return (
    <GorgeFrame title={title} tone={won ? "ok" : "ink"}>
      {/* number-line bed = the whole (0 → 1) both lanes are measured against */}
      <Characters mood={won ? "win" : failed ? "wrong" : "idle"} />
      <NumberLine den={2} ticks={false} />
      {/* left anchor post both lanes lie against */}
      <div style={abs({ left: X0 - 10, top: BACK - 8, width: 12, height: FRONT - BACK + PLANK_H + 12, borderRadius: 4, background: C.woodDk, zIndex: 3 })} />
      {rows.map((r) => {
        const w = GAPW * r.len, win = won && (correct === r.key || correct === "same");
        const cracked = failed && s.chosen === r.key;
        const ph = r.back ? PLANK_H - 6 : PLANK_H;
        return (
          <div key={r.key} onPointerDown={s.phase === "ask" ? (e) => { e.stopPropagation(); pick(r.key); } : undefined}
            style={abs({ left: X0, top: sameWin ? FRONT : r.y, zIndex: r.back ? 3 : 4, cursor: s.phase === "ask" ? "pointer" : "default",
              transition: "top .5s cubic-bezier(.3,1.4,.5,1)",
              filter: win ? "drop-shadow(0 0 10px rgba(130,186,92,.9))" : r.back ? "brightness(.92)" : undefined,
              animation: cracked ? "bg-fall .8s ease-in forwards" : s.phase === "ask" ? `bg-bob ${r.back ? 3.6 : 3.1}s ease-in-out infinite` : undefined })}>
            <Plank x={0} y={0} w={w} h={ph} tone={win ? "green" : "wood"} />
            {/* division ticks (each 1/n of the whole) along the plank */}
            {Array.from({ length: r.f.n - 1 }).map((_, i) => <div key={i} style={abs({ left: (GAPW / r.f.n) * (i + 1) - 1, top: 2, width: 2, height: ph - 4, background: "rgba(124,74,30,.4)" })} />)}
            {/* fraction label as a pill OVER the ticks, so a tick never splits the slash */}
            <div style={abs({ inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" })}>
              <span style={{ background: "rgba(58,35,18,.62)", color: "#fff8ec", fontWeight: 900, fontSize: 15, lineHeight: "18px", padding: "0 8px", borderRadius: 8 }}>{r.f.m ?? 1}/{r.f.n}</span>
            </div>
          </div>
        );
      })}
      {won && <Confetti />}
      {s.phase === "ask" && (
        <div style={abs({ left: 0, right: 0, bottom: 24, display: "flex", justifyContent: "center" })}>
          <button type="button" onPointerDown={(e) => { e.stopPropagation(); pick("same"); }} style={{ border: "none", padding: "13px 34px", borderRadius: 999, background: C.gold, color: "#4a3708", fontSize: 24, fontWeight: 800, boxShadow: "0 5px 0 #c4820c", cursor: "pointer", animation: "bg-bob 2.6s ease-in-out infinite" }}>Same length</button>
        </div>
      )}
    </GorgeFrame>
  );
}

/** Calm, non-interactive backdrop (mission / predict beats). */
function AmbientScene({ orderText }: { orderText?: string }) {
  return (
    <GorgeFrame title={orderText ?? "The Bridge Crew: span every gap with fractions"} tone="ink">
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
@keyframes bg-fall {0%{transform:translateY(0) rotate(0);opacity:1}14%{transform:translateY(-8px) rotate(-4deg)}100%{transform:translateY(210px) rotate(24deg);opacity:0}}
@keyframes bg-conf {0%{opacity:1;transform:translateY(-16px) rotate(0)}100%{opacity:0;transform:translateY(230px) rotate(340deg)}}
`;
