import React from "react";

/**
 * Animated beat scenes for Coding Fundamentals — Lesson 1 (Commands).
 * Same style as ConceptBeats' built-in scenes: emoji + inline CSS keyframes on
 * the light beats canvas. Only ONE scene mounts at a time (the player keys on
 * the beat), so fixed keyframe names are safe. Exported as COMMANDS_SCENES and
 * spread into ConceptBeats' SCENES registry.
 */

const DRAGON = "🐲";
const C = { pink: "#EC4899", blue: "#3B82F6", blueDark: "#1D4ED8", green: "#10B981", amber: "#F59E0B", mauve: "#8B5CF6", text: "#1E293B", muted: "#64748B" };

const KEYFRAMES = `
@keyframes cf-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes cf-pop{0%{transform:scale(0);opacity:0}60%{transform:scale(1.18)}100%{transform:scale(1);opacity:1}}
@keyframes cf-shake{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-2px) rotate(-7deg)}75%{transform:translateY(-2px) rotate(7deg)}}
@keyframes cf-twinkle{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
@keyframes cf-drift{0%{transform:translateX(-6px)}100%{transform:translateX(8px)}}
@keyframes cf-glow{0%,100%{box-shadow:0 0 0 0 rgba(236,72,153,0)}50%{box-shadow:0 0 0 6px rgba(236,72,153,.18)}}
@keyframes cf-tap{0%,100%{transform:translate(0,0)}45%{transform:translate(-4px,4px)}55%{transform:translate(-4px,4px)}}
@keyframes cf-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-10px)}}
@keyframes cf-fade{0%{opacity:0}100%{opacity:1}}
`;

function Canvas({ children, gap = "gap-6" }: { children: React.ReactNode; gap?: string }) {
  return (
    <div className={`h-full w-full flex items-center justify-center ${gap} py-4`} style={{ minHeight: 260, color: C.text }}>
      {children}
      <style>{KEYFRAMES}</style>
    </div>
  );
}

function Chip({ icon = "⬆️", label = "Move up", color = C.blue, dark = C.blueDark, style }: { icon?: string; label?: string; color?: string; dark?: string; style?: React.CSSProperties }) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5" style={{ background: color, borderBottom: `3px solid ${dark}`, color: "white", ...style }}>
      <span className="text-[13px]" aria-hidden>{icon}</span>
      <span className="text-[11px] font-extrabold">{label}</span>
    </div>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return <div className="text-[12px] font-bold mt-1" style={{ color: C.muted }}>{children}</div>;
}

type Pt = { x: number; y: number };
type Dir = "up" | "down" | "left" | "right";

/** Workhorse — Spark glides through `dirs` to the target on a faint grid. */
function SparkPath({ dirs, target = "⭐", cols = 4, rows = 4, start, obstacles = [], collectibles = [] }: {
  dirs: Dir[]; target?: string; cols?: number; rows?: number; start?: Pt; obstacles?: Pt[]; collectibles?: Pt[];
}) {
  const s = start ?? { x: 0, y: rows - 1 };
  const pts: Pt[] = [s];
  let cur = { ...s };
  for (const d of dirs) {
    cur = { x: cur.x + (d === "right" ? 1 : d === "left" ? -1 : 0), y: cur.y + (d === "down" ? 1 : d === "up" ? -1 : 0) };
    pts.push({ ...cur });
  }
  const CELL = 36, GAP = 4, STR = CELL + GAP;
  const STEP = 620, HOLD = 1500;
  const dur = (pts.length - 1) * STEP + HOLD;
  const kf = pts.map((p, i) => `${(((i * STEP) / dur) * 100).toFixed(2)}% { transform: translate(${p.x * STR}px, ${p.y * STR}px); }`).join("\n")
    + `\n100% { transform: translate(${pts[pts.length - 1].x * STR}px, ${pts[pts.length - 1].y * STR}px); }`;
  const tgt = pts[pts.length - 1];
  const W = cols * STR - GAP, H = rows * STR - GAP;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
    cells.push(<div key={`${x}-${y}`} className="absolute rounded-md" style={{ left: x * STR, top: y * STR, width: CELL, height: CELL, background: "rgba(255,255,255,0.75)", boxShadow: "inset 0 -2px 0 rgba(59,130,246,0.06)" }} />);
  return (
    <Canvas>
      <div className="relative rounded-xl p-1" style={{ width: W, height: H, background: "rgba(148,163,184,0.10)" }}>
        {cells}
        {obstacles.map((o, i) => <div key={`o${i}`} className="absolute grid place-items-center text-lg" style={{ left: o.x * STR, top: o.y * STR, width: CELL, height: CELL }}>☁️</div>)}
        {collectibles.map((c, i) => <div key={`c${i}`} className="absolute grid place-items-center text-sm" style={{ left: c.x * STR, top: c.y * STR, width: CELL, height: CELL, animation: "cf-twinkle 1.4s ease-in-out infinite" }}>✨</div>)}
        <div className="absolute grid place-items-center text-xl" style={{ left: tgt.x * STR, top: tgt.y * STR, width: CELL, height: CELL, animation: "cf-float 2s ease-in-out infinite" }}>{target}</div>
        <div className="absolute grid place-items-center text-xl" style={{ left: 0, top: 0, width: CELL, height: CELL, animation: `cf-spark ${dur}ms linear infinite` }}>{DRAGON}</div>
        <style>{`@keyframes cf-spark{${kf}}`}</style>
      </div>
    </Canvas>
  );
}

/* ── intro ── */
function SkyArrive() {
  return (
    <Canvas>
      <div className="relative flex flex-col items-center">
        <div className="absolute -top-3 -left-20 text-3xl" style={{ animation: "cf-drift 3s ease-in-out infinite alternate" }}>☁️</div>
        <div className="absolute -top-1 -right-20 text-2xl" style={{ animation: "cf-drift 3.6s ease-in-out infinite alternate-reverse" }}>☁️</div>
        <div className="text-7xl" style={{ animation: "cf-float 2.6s ease-in-out infinite" }}>{DRAGON}</div>
        <div className="mt-2 text-[13px] font-extrabold px-3 py-1 rounded-full" style={{ background: "rgba(139,92,246,0.15)", color: C.mauve }}>☁️ Sky School</div>
      </div>
    </Canvas>
  );
}
function CantFly() {
  return (
    <Canvas>
      <div className="flex flex-col items-center">
        <div className="text-6xl" style={{ animation: "cf-shake 0.6s ease-in-out infinite" }}>{DRAGON}</div>
        <div className="text-2xl mt-1" style={{ animation: "cf-twinkle 1.2s ease-in-out infinite" }}>💨</div>
        <Caption>Spark flaps… but can't lift off!</Caption>
      </div>
    </Canvas>
  );
}
function FriendsTrapped() {
  const f = [{ e: "🌬️", n: "Breezy" }, { e: "☁️", n: "Nimbus" }, { e: "🌟", n: "Sunny" }];
  return (
    <Canvas gap="gap-5">
      {f.map((x, i) => (
        <div key={i} className="flex flex-col items-center" style={{ animation: "cf-twinkle 1.6s ease-in-out infinite", animationDelay: `${i * 250}ms` }}>
          <div className="text-4xl" style={{ filter: "grayscale(1)", opacity: 0.55 }}>{x.e}</div>
          <div className="text-base">🔒</div>
        </div>
      ))}
    </Canvas>
  );
}

/* ── concept teach ── */
function OneBlock() {
  return (
    <Canvas gap="gap-3">
      <div className="flex flex-col items-center">
        <div style={{ animation: "cf-glow 1.8s ease-in-out infinite", borderRadius: 10 }}><Chip /></div>
        <div className="mt-2 text-2xl font-black" style={{ color: C.blue }}>= 1</div>
        <Caption>one block = one command</Caption>
      </div>
    </Canvas>
  );
}
function CommandLife() {
  return (
    <Canvas gap="gap-4">
      <div className="flex flex-col items-center">
        <div className="text-5xl">🧒</div>
        <div className="mt-1 text-[12px] font-extrabold px-2.5 py-1 rounded-xl" style={{ background: C.amber, color: "white" }}>"Sit!"</div>
      </div>
      <div className="text-3xl" style={{ color: C.muted }}>→</div>
      <div className="text-5xl" style={{ animation: "cf-hop 1.3s ease-in-out infinite" }}>🐶</div>
    </Canvas>
  );
}
function YourTurn() {
  return (
    <Canvas gap="gap-2">
      <div className="relative flex flex-col items-center">
        <div className="text-[11px] font-extrabold px-2 py-0.5 rounded-md mb-1" style={{ background: C.amber, color: "white" }}>when run ▸</div>
        <div className="rounded-lg p-2" style={{ border: `2px dashed ${C.blue}`, animation: "cf-glow 1.6s ease-in-out infinite" }}><Chip /></div>
        <div className="absolute text-2xl" style={{ right: -14, bottom: -6, animation: "cf-tap 1.2s ease-in-out infinite" }}>👆</div>
        <Caption>tap a command to add it</Caption>
      </div>
    </Canvas>
  );
}
function CaptainSay() {
  return (
    <Canvas gap="gap-4">
      <div className="flex flex-col items-center">
        <div className="text-5xl">🧑</div>
        <div className="mt-1 text-[12px] font-extrabold px-2.5 py-1 rounded-xl" style={{ background: C.mauve, color: "white" }}>"Jump!"</div>
      </div>
      <div className="text-3xl" style={{ color: C.muted }}>→</div>
      <div className="text-5xl" style={{ animation: "cf-hop 1s ease-in-out infinite" }}>🧒</div>
    </Canvas>
  );
}
function CaptainExact() {
  return (
    <Canvas gap="gap-3">
      <div className="text-5xl" style={{ animation: "cf-float 2.2s ease-in-out infinite" }}>🧒</div>
      <div className="flex flex-col items-center">
        <div className="text-[12px] font-extrabold px-2.5 py-1 rounded-xl" style={{ background: C.green, color: "white" }}>"Spin!" 🌀</div>
        <Caption>they do EXACTLY what you say</Caption>
      </div>
    </Canvas>
  );
}
function PickArrows() {
  const arrows = ["⬆️", "➡️", "⬇️", "⬅️"];
  return (
    <Canvas gap="gap-2">
      <div className="flex items-center gap-2">
        {arrows.map((a, i) => (
          <div key={i} className="grid h-11 w-11 place-items-center rounded-xl text-xl" style={{ background: i === 0 ? C.blue : "rgba(148,163,184,0.18)", color: i === 0 ? "white" : C.text, animation: i === 0 ? "cf-glow 1.4s ease-in-out infinite" : undefined }}>{a}</div>
        ))}
        <div className="text-2xl ml-1" style={{ animation: "cf-tap 1.2s ease-in-out infinite" }}>👆</div>
      </div>
    </Canvas>
  );
}

/* ── celebrate ── */
function Rescued({ friend = "🌬️", name = "Breezy" }: { friend?: string; name?: string }) {
  return (
    <Canvas gap="gap-3">
      <div className="text-5xl" style={{ animation: "cf-float 2s ease-in-out infinite" }}>{DRAGON}</div>
      <div className="text-2xl" style={{ color: C.muted }}>🤝</div>
      <div className="flex flex-col items-center">
        <div className="text-5xl" style={{ animation: "cf-pop 0.6s ease-out" }}>{friend}</div>
        <div className="text-base" style={{ animation: "cf-twinkle 1s ease-in-out infinite" }}>✨</div>
        <Caption>{name} is free!</Caption>
      </div>
    </Canvas>
  );
}
function WingEarn() {
  return (
    <Canvas>
      <div className="flex flex-col items-center">
        <div className="relative">
          <div className="text-7xl" style={{ animation: "cf-pop 0.7s ease-out" }}>🪽</div>
          <div className="absolute -top-1 -left-3 text-lg" style={{ animation: "cf-twinkle 1.1s ease-in-out infinite" }}>✨</div>
          <div className="absolute -bottom-1 -right-3 text-lg" style={{ animation: "cf-twinkle 1.3s ease-in-out infinite" }}>✨</div>
        </div>
        <div className="mt-2 text-[13px] font-extrabold px-3 py-1 rounded-full" style={{ background: "rgba(245,158,11,0.16)", color: C.amber }}>Command Wing</div>
      </div>
    </Canvas>
  );
}
function WingFriends() {
  const f = ["🌬️", "☁️", "🌟"];
  return (
    <Canvas gap="gap-4">
      {f.map((e, i) => (
        <div key={i} className="text-5xl" style={{ animation: "cf-hop 1.2s ease-in-out infinite", animationDelay: `${i * 180}ms` }}>{e}</div>
      ))}
      <div className="text-3xl" style={{ animation: "cf-twinkle 0.9s ease-in-out infinite" }}>🎉</div>
    </Canvas>
  );
}

/* ── registry ── */
export const COMMANDS_SCENES: Record<string, React.ComponentType> = {
  // welcome / story
  "sky-arrive": SkyArrive,
  "spark-cant-fly": CantFly,
  "friends-trapped": FriendsTrapped,
  // concept teach
  "command-do": () => <SparkPath dirs={["up"]} target="⭐" cols={3} rows={3} start={{ x: 1, y: 2 }} />,
  "command-oneblock": OneBlock,
  "command-life": CommandLife,
  "command-your-turn": YourTurn,
  // unplugged
  "captain-say": CaptainSay,
  "captain-exact": CaptainExact,
  // first flap → Breezy
  "cmd-first": () => <SparkPath dirs={["up"]} target="🌬️" cols={3} rows={3} start={{ x: 1, y: 2 }} />,
  "cmd-freed": () => <Rescued friend="🌬️" name="Breezy" />,
  // two flaps
  "cmd-two": () => <SparkPath dirs={["up", "up"]} target="⭐" cols={3} rows={3} start={{ x: 1, y: 2 }} />,
  "cmd-stack": () => <SparkPath dirs={["up", "up"]} target="⭐" cols={3} rows={3} start={{ x: 1, y: 2 }} />,
  // turn and go → Nimbus
  "cmd-turn": () => <SparkPath dirs={["up", "up", "right", "right"]} target="☁️" cols={4} rows={4} start={{ x: 0, y: 3 }} />,
  "cmd-order": () => <SparkPath dirs={["up", "up", "right", "right"]} target="☁️" cols={4} rows={4} start={{ x: 0, y: 3 }} />,
  // checkpoint
  "check-pick": PickArrows,
  "check-answer": () => <SparkPath dirs={["up"]} target="⭐" cols={3} rows={3} start={{ x: 1, y: 2 }} />,
  // sparkles
  "cmd-collect": () => <SparkPath dirs={["right", "right", "right", "up", "up", "up"]} target="⭐" cols={4} rows={4} start={{ x: 0, y: 3 }} collectibles={[{ x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 }]} />,
  "cmd-plan": () => <SparkPath dirs={["right", "right", "right", "up", "up", "up"]} target="⭐" cols={4} rows={4} start={{ x: 0, y: 3 }} collectibles={[{ x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 }]} />,
  // cloud → Sunny
  "cmd-cloud": () => <SparkPath dirs={["up", "up", "up", "right", "right", "right"]} target="🌟" cols={4} rows={4} start={{ x: 0, y: 3 }} obstacles={[{ x: 2, y: 2 }, { x: 3, y: 2 }]} />,
  "cmd-around": () => <SparkPath dirs={["up", "up", "up", "right", "right", "right"]} target="🌟" cols={4} rows={4} start={{ x: 0, y: 3 }} obstacles={[{ x: 2, y: 2 }, { x: 3, y: 2 }]} />,
  // sky bridge → Sunny
  "cmd-bridge": () => <SparkPath dirs={["right", "right", "right", "right"]} target="🌟" cols={5} rows={1} start={{ x: 0, y: 0 }} />,
  "cmd-steps": () => <SparkPath dirs={["right", "right", "right", "right"]} target="🌟" cols={5} rows={1} start={{ x: 0, y: 0 }} />,
  // free build
  "cmd-show": YourTurn,
  "cmd-create": YourTurn,
  // celebrate
  "wing-earn": WingEarn,
  "wing-friends": WingFriends,
};
