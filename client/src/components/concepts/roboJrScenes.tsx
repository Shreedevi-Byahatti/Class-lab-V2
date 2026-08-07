/**
 * Tap-native "your turn" DEMO scenes for robo-junior (Robo's Trip Home).
 * The house DragSnapScene teaches DRAG + a "Play" disc — neither exists here.
 * These mirror the REAL AppLabTapTray flow AND the REAL rendered blocks:
 *   hat  = "🟢 when green flag clicked"  (orange)
 *   move = "⬆️ Move up"                  (blue, matches blocks-movement.ts labels)
 *   loop = a GREEN C-BLOCK "repeat (5) times / do [ move nested in the mouth ]"
 * A finger taps a tray button → the block snaps onto the stack (nesting inside
 * Repeat on the loop step) → the green GO is tapped. Registered additively.
 */
import { useEffect, useState } from "react";

type Dir = "up" | "right" | "down" | "left";
const MOVE: Record<Dir, { e: string; l: string }> = {
  up: { e: "⬆️", l: "up" }, right: { e: "➡️", l: "right" },
  down: { e: "⬇️", l: "down" }, left: { e: "⬅️", l: "left" },
};
const BLUE = "#4C97FF", BLUE_D = "#3373CC", GREEN = "#59C059", GREEN_D = "#46993E";
const ORANGE = "#F5A623", ORANGE_D = "#C77C00", GO = "#22c55e", GO_D = "#15803d";

/** A placed "⬆️ Move up" motion block (blue), matching the workspace. */
function MoveBlk({ dir, on }: { dir: Dir; on: boolean }) {
  return (
    <div
      className="flex items-center gap-1.5 rounded-md font-extrabold text-white text-[13px] pl-1.5 pr-3 py-1.5"
      style={{
        background: BLUE, borderBottom: `3px solid ${BLUE_D}`, minWidth: 118,
        opacity: on ? 1 : 0, transform: on ? "scale(1)" : "scale(0.7)",
        transition: "opacity .2s ease, transform .2s cubic-bezier(.34,1.56,.64,1)",
      }}
      aria-hidden
    >
      <span className="flex items-center justify-center rounded" style={{ background: "rgba(0,0,0,0.16)", width: 20, height: 20, fontSize: 12 }}>{MOVE[dir].e}</span>
      Move {MOVE[dir].l}
    </div>
  );
}

/** The hat block "🟢 when green flag clicked" (orange), matching blocks.ts. */
function Hat() {
  return (
    <div
      className="flex items-center gap-2 rounded-lg font-extrabold text-white text-[12px] px-3 py-2"
      style={{ background: ORANGE, borderBottom: `3px solid ${ORANGE_D}`, width: "fit-content" }}
      aria-hidden
    >
      <span className="rounded-full" style={{ width: 12, height: 12, background: "#2ecc40", boxShadow: "inset 0 0 0 2px rgba(0,0,0,0.15)" }} />
      when green flag clicked
    </div>
  );
}

export function TapDemoScene({ moves, loop = false }: { moves: Dir[]; loop?: boolean }) {
  const blocks = loop ? (["repeat" as const, ...moves]) : moves;
  const total = blocks.length + 2; // + GO tap + hold
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setPhase((p) => (p + 1) % total), 840);
    return () => clearInterval(id);
  }, [total]);

  const built = Math.min(phase, blocks.length);
  const goActive = phase === blocks.length;
  const activeIdx = phase < blocks.length ? phase : -1;
  const activeKey = activeIdx >= 0 ? blocks[activeIdx] : null;

  const dirs = Array.from(new Set(moves));
  const trayBtns = [
    ...(loop ? [{ key: "repeat", e: "🔁", l: "Repeat" }] : []),
    ...dirs.map((d) => ({ key: d, e: MOVE[d].e, l: d[0].toUpperCase() + d.slice(1) })),
  ];

  return (
    <div className="h-full w-full flex items-center justify-center gap-10 px-6" style={{ minHeight: 260 }}>
      {/* PROGRAM — real block shapes */}
      <div className="flex flex-col items-start gap-1">
        <Hat />
        {loop ? (
          // GREEN C-BLOCK: repeat (5) times / do [ nested move ]
          built >= 1 && (
            <div className="rounded-lg" style={{ background: GREEN, borderBottom: `4px solid ${GREEN_D}`, padding: "6px 8px 8px 8px", minWidth: 160 }} aria-hidden>
              <div className="flex items-center gap-1.5 text-white font-extrabold text-[13px]">
                repeat
                <span className="inline-flex items-center justify-center rounded-full text-slate-800 text-[12px]" style={{ background: "white", width: 24, height: 20 }}>5</span>
                times
              </div>
              <div className="flex items-start gap-2 mt-1.5">
                <span className="text-white font-extrabold text-[12px] mt-1.5">do</span>
                {/* the C-mouth: nested block sits inset; the green wraps its left + bottom */}
                <div style={{ borderLeft: `4px solid ${GREEN_D}`, borderBottomLeftRadius: 6, paddingLeft: 6, paddingBottom: 2 }}>
                  {moves.map((m, i) => <MoveBlk key={i} dir={m} on={built >= i + 2} />)}
                </div>
              </div>
            </div>
          )
        ) : (
          moves.map((m, i) => <MoveBlk key={i} dir={m} on={built >= i + 1} />)
        )}
      </div>

      {/* TRAY — matches AppLabTapTray */}
      <div className="flex flex-col items-center gap-2">
        <div className="text-[11px] font-extrabold" style={{ color: "#64748b" }}>👆 Tap, it snaps on!</div>
        <div className="flex items-end gap-1.5 rounded-2xl px-2.5 py-2" style={{ background: "#f1f5fb", border: "1px solid #dbe6f5" }}>
          {trayBtns.map((b) => (
            <TrayBtn key={b.key} e={b.e} l={b.l} active={activeKey === b.key} />
          ))}
          <div style={{ width: 6 }} />
          <TrayBtn e="▶️" l="GO" active={goActive} big />
        </div>
      </div>
    </div>
  );
}

function TrayBtn({ e, l, active, big }: { e: string; l: string; active: boolean; big?: boolean }) {
  return (
    <div
      className="relative flex flex-col items-center justify-center rounded-xl font-extrabold"
      style={{
        width: big ? 60 : 50, height: 50,
        background: big ? GO : "#eaf3ff", color: big ? "white" : BLUE_D,
        border: `2px solid ${big ? GO_D : "#bcd8ff"}`,
        transform: active ? "translateY(2px) scale(0.94)" : "none",
        boxShadow: active ? `0 0 0 4px ${big ? "rgba(34,197,94,0.35)" : "rgba(76,151,255,0.35)"}` : "0 2px 0 rgba(0,0,0,0.12)",
        transition: "all .14s ease",
      }}
      aria-hidden
    >
      <span className="text-[16px] leading-none">{e}</span>
      <span className="text-[9px] mt-0.5">{l}</span>
      {active && <span className="absolute text-[22px]" style={{ right: -10, bottom: -14 }}>👆</span>}
    </div>
  );
}

export const ROBO_JR_SCENES: Record<string, React.ComponentType> = {
  "rj-demo-up": () => <TapDemoScene moves={["up"]} />,
  "rj-demo-gate": () => <TapDemoScene moves={["up", "up", "up", "up"]} />,
  "rj-demo-bolt": () => <TapDemoScene moves={["up", "up", "right", "right"]} />,
  "rj-demo-fin": () => <TapDemoScene moves={["right", "right", "right", "up", "up"]} />,
  "rj-demo-window": () => <TapDemoScene moves={["up", "up", "left", "left"]} />,
  "rj-demo-corner": () => <TapDemoScene moves={["up", "up", "right", "right"]} />,
  "rj-demo-climb": () => <TapDemoScene moves={["up", "up", "up", "up", "up"]} />,
  "rj-demo-loop": () => <TapDemoScene moves={["up"]} loop />,
  "rj-loop-squash": LoopSquashScene,
  "rj-events-life": RoboEventsLifeScene,
  "rj-seq-life": RoboSeqLifeScene,
  "rj-turn-life": RoboTurnLifeScene,
  "rj-loop-life": RoboLoopLifeScene,
  "rj-recap": RoboRecapScene,
};

/** REFLECT recap: the three big ideas the child now owns, each as a little
 *  card with its icon + name, capped with a trophy. Replaces reusing the
 *  loop-only squash scene as the "recap". */
function RoboRecapScene() {
  const cards = [
    { color: ORANGE, chip: <span className="flex flex-col items-center justify-center rounded-lg text-white font-extrabold" style={{ width: 40, height: 34, background: GO, border: `2px solid ${GO_D}`, fontSize: 12 }}>▶️<span style={{ fontSize: 7 }}>GO</span></span>, name: "EVENT", sub: "GO starts your code" },
    { color: BLUE, chip: <span className="flex flex-col gap-0.5">{["⬆️", "⬆️", "⬆️"].map((e, i) => <span key={i} className="rounded text-white font-extrabold text-center" style={{ width: 30, height: 9, background: BLUE, fontSize: 8, lineHeight: "9px" }}>{e}</span>)}</span>, name: "SEQUENCING", sub: "steps run in ORDER" },
    { color: GREEN, chip: <span className="rounded-md text-white font-extrabold text-[11px] px-2 py-1.5" style={{ background: GREEN, borderBottom: `3px solid ${GREEN_D}` }}>🔁 5</span>, name: "LOOP", sub: "one Repeat = many" },
  ];
  return (
    <SceneShell header="You learned three big ideas ⭐">
      <Row>
        {cards.map((c, i) => (
          <div key={i} className="flex flex-col items-center gap-2 rounded-2xl px-4 py-3 bg-white" style={{ border: `2px solid ${c.color}44`, boxShadow: "0 4px 12px rgba(15,23,42,0.08)", animation: "rjl-wiggle 2.8s ease-in-out infinite", animationDelay: `${i * 0.3}s` }} aria-hidden>
            <div className="flex items-center justify-center" style={{ minHeight: 36 }}>{c.chip}</div>
            <span className="text-[13px] font-extrabold tracking-wide" style={{ color: c.color }}>{c.name}</span>
            <span className="text-[9px] font-bold text-center" style={{ color: "#64748b", maxWidth: 92 }}>{c.sub}</span>
          </div>
        ))}
      </Row>
      <NameBadge color="#f59e0b" emoji="🏆" text="You're a real coder!" />
    </SceneShell>
  );
}

/* ── Shared template for the animated concept scenes ──────────────────────────
 * Every real-life anchor scene renders the SAME shape so the beats feel
 * cohesive: a uppercase HEADER → a row of real-life LifeCards → one "and Robo
 * does the same" BridgeCard → the concept NameBadge. Keep these primitives the
 * single source of truth for sizing/spacing. */

/** Outer wrapper: fixed padding + gap + the uppercase header, identical for all
 *  scenes. */
function SceneShell({ header, children }: { header: string; children: React.ReactNode }) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6 py-4" style={{ minHeight: 260 }}>
      <div className="text-[12px] font-extrabold uppercase tracking-wider text-center" style={{ color: "#64748b" }}>{header}</div>
      {children}
      <style>{`@keyframes rjl-wiggle{0%,88%,100%{transform:rotate(0)}92%{transform:rotate(-13deg)}96%{transform:rotate(13deg)}}@keyframes rjl-clap{0%,100%{transform:translateX(0)}50%{transform:translateX(-5px) scale(1.12)}}`}</style>
    </div>
  );
}

/** A white (or red "silly") real-life tile: emoji row + caption, gentle wiggle. */
function LifeCard({ children, label, delay = 0, tone }: { children: React.ReactNode; label: string; delay?: number; tone?: "bad" }) {
  const bad = tone === "bad";
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl px-4 py-3" style={{ background: bad ? "#fef2f2" : "#fff", border: bad ? "1px solid #fecaca" : "1px solid #E2E8F0", boxShadow: "0 4px 12px rgba(15,23,42,0.08)" }} aria-hidden>
      <div className="flex items-center gap-1.5" style={{ animation: "rjl-wiggle 2.6s ease-in-out infinite", animationDelay: `${delay}s` }}>{children}</div>
      <span className="text-[10px] font-bold text-center" style={{ color: bad ? "#dc2626" : "#64748b", maxWidth: 118 }}>{label}</span>
    </div>
  );
}

/** The "…and Robo does the same" bridge card — one neutral, consistent tile for
 *  every scene (the concept colour lives in the CodeChip + the NameBadge). */
function BridgeCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl px-4 py-2.5" style={{ background: "linear-gradient(135deg,#f8fafc,#eef2f7)", border: "2px solid #e2e8f0" }} aria-hidden>{children}</div>
  );
}

/** A consistent little code-block chip used inside BridgeCards (a GO disc, a
 *  move block, a repeat chip) — same footprint everywhere. */
function CodeChip({ color, colorD, children }: { color: string; colorD: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center justify-center rounded-lg font-extrabold text-white text-[13px] px-2.5" style={{ minWidth: 42, height: 34, background: color, borderBottom: `3px solid ${colorD}` }}>{children}</span>
  );
}

function NameBadge({ color, emoji, text }: { color: string; emoji: string; text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full px-5 py-2" style={{ background: color, color: "white", boxShadow: `0 8px 22px ${color}66` }} aria-hidden>
      <span className="text-[20px]">{emoji}</span>
      <span className="text-[15px] font-extrabold tracking-wide">{text}</span>
    </div>
  );
}
const Row = ({ children }: { children: React.ReactNode }) => <div className="flex items-stretch gap-3">{children}</div>;
const Arrow = () => <span className="text-[16px] font-extrabold" style={{ color: "#cbd5e1" }}>→</span>;
const Emo = ({ e }: { e: string }) => <span className="text-[28px] leading-none">{e}</span>;
/* Real robo/jr2 + Tiny art so the BEATS match the MAZE (no emoji for the game
 * assets). Robo = a single front frame of the real sprite sheet (4 cols x 7 rows);
 * rocks = the same pixel prop as the maze walls; parts = the same pixel icons. */
function RoboImg({ size = 30 }: { size?: number }) {
  return <span style={{ display: "inline-block", width: size, height: size, backgroundImage: "url(/robo/jr2/robot-sheet.webp)", backgroundSize: "400% 700%", backgroundPosition: "0% 0%", backgroundRepeat: "no-repeat" }} aria-hidden />;
}
function PropImg({ src, size = 26 }: { src: string; size?: number }) {
  return <span style={{ display: "inline-block", width: size, height: size, backgroundImage: `url(${src})`, backgroundSize: "contain", backgroundPosition: "center", backgroundRepeat: "no-repeat" }} aria-hidden />;
}
const BridgeNote = ({ color, children }: { color: string; children: React.ReactNode }) => <span className="text-[12px] font-extrabold" style={{ color }}>{children}</span>;

/* A 3x3 MiniGrid + a discrete cardinal walk, ported from the flagship
 * (robo-big-day-out) so robo-junior teaches "turn a corner" the SAME way it
 * does: by making the robot WALK the corner on a live grid, not with a static
 * diagram. GRID sizing matches ConceptBeats' MiniGrid. */
const GRID_CELL = 52, GRID_GAP = 6;
const cellMid = (i: number) => i * (GRID_CELL + GRID_GAP) + GRID_CELL / 2;
function MiniGrid({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative" style={{ width: GRID_CELL * 3 + GRID_GAP * 2, height: GRID_CELL * 3 + GRID_GAP * 2 }} aria-hidden>
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="absolute rounded-lg" style={{ width: GRID_CELL, height: GRID_CELL, left: (i % 3) * (GRID_CELL + GRID_GAP), top: Math.floor(i / 3) * (GRID_CELL + GRID_GAP), background: "rgba(255,255,255,0.9)", boxShadow: "inset 0 -2px 0 rgba(20,184,166,0.12), 0 1px 2px rgba(15,23,42,0.06)" }} />
      ))}
      {children}
    </div>
  );
}
/** Turn a path of [col,row] cells into a discrete cardinal-hop keyframe string. */
function gridWalkKf(path: number[][], cycle: number, step: number, start: number): string {
  const pos = (c: number[]) => `translate(${c[0] * (GRID_CELL + GRID_GAP) + GRID_CELL / 2}px, ${c[1] * (GRID_CELL + GRID_GAP) + GRID_CELL / 2}px) translate(-50%, -50%)`;
  return path.map((c, k) => {
    const at = ((start + k * step) / cycle) * 100;
    const end = k === path.length - 1 ? 100 : ((start + (k + 1) * step) / cycle) * 100;
    return `${at.toFixed(2)}%, ${Math.max(end - 0.01, at).toFixed(2)}% { transform: ${pos(c)}; }`;
  }).join("\n");
}

/** SEQUENCING real-life anchor: everyday things happen in ORDER (socks then
 *  shoes), doing them out of order is silly. Names the concept. */
function RoboSeqLifeScene() {
  return (
    <SceneShell header="Everyday things happen in ORDER">
      <Row>
        <LifeCard label="socks, THEN shoes ✓"><Emo e="🧦" /><Arrow /><Emo e="👟" /></LifeCard>
        <LifeCard label="wet, THEN dry ✓" delay={0.4}><Emo e="🚿" /><Arrow /><Emo e="🧺" /></LifeCard>
        <LifeCard label="shoes before socks? silly! ✗" delay={0.8} tone="bad"><Emo e="👟" /><Arrow /><Emo e="🧦" /></LifeCard>
      </Row>
      <BridgeCard>
        <CodeChip color={BLUE} colorD={BLUE_D}>⬆️</CodeChip>
        <CodeChip color={BLUE} colorD={BLUE_D}>⬆️</CodeChip>
        <CodeChip color={BLUE} colorD={BLUE_D}>⬆️</CodeChip>
        <BridgeNote color="#1e40af">Robo does steps in order!</BridgeNote>
      </BridgeCard>
      <NameBadge color={BLUE} emoji="📋" text="Steps in ORDER = SEQUENCING" />
    </SceneShell>
  );
}

/** TURN A CORNER real-life anchor: to get somewhere you walk straight, then
 *  TURN, mixing two directions. Names the concept. */
function RoboTurnLifeScene() {
  // Robo can't go straight to the part (a rock is in the way), so it hops UP,
  // UP, then TURNS and goes RIGHT, RIGHT — a live corner walk, same design
  // language as the flagship's DodgeTreeScene, and it mirrors this step's maze.
  const CYCLE = 6400, STEP = 950, START = 700;
  const walk = gridWalkKf([[0, 2], [0, 1], [0, 0], [1, 0], [2, 0]], CYCLE, STEP, START);
  return (
    <SceneShell header="A rock's in the way, so go up, then TURN to the part">
      <MiniGrid>
        <span className="absolute text-[26px]" style={{ left: cellMid(1), top: cellMid(2), transform: "translate(-50%,-50%)" }} aria-hidden><PropImg src="/tiny/assets/pib-prop-rock.png" size={36} /></span>
        <span className="absolute text-[24px]" style={{ left: cellMid(2), top: cellMid(0), transform: "translate(-50%,-50%)" }} aria-hidden><PropImg src="/robo/jr2/part-gear.webp" size={30} /></span>
        <span className="absolute text-[22px]" style={{ left: 0, top: 0, animation: `rjt-walk ${CYCLE}ms linear infinite` }} aria-hidden><RoboImg size={32} /></span>
        <style>{`@keyframes rjt-walk { ${walk} }`}</style>
      </MiniGrid>
      <BridgeCard>
        <CodeChip color={BLUE} colorD={BLUE_D}>⬆️</CodeChip>
        <Arrow />
        <CodeChip color={BLUE} colorD={BLUE_D}>➡️</CodeChip>
        <BridgeNote color="#0f766e">up, then right = a corner turn!</BridgeNote>
      </BridgeCard>
      <NameBadge color="#14b8a6" emoji="↰↱" text="Mix two ways = a TURN" />
    </SceneShell>
  );
}

/** LOOP real-life anchor: one instruction done again and again (clap 5 times).
 *  Names the concept. */
function RoboLoopLifeScene() {
  return (
    <SceneShell header="One instruction, done again + again">
      <Row>
        <LifeCard label={'say "clap 5 times!"'}>
          <span className="text-[13px] font-extrabold" style={{ color: "#334155" }}>clap ✕5</span>
          <Arrow />
          <span className="flex items-center" style={{ animation: "rjl-clap .7s ease-in-out infinite" }}><Emo e="👏" /></span>
        </LifeCard>
        <LifeCard label='"brush every tooth!"' delay={0.4}>
          <span className="text-[13px] font-extrabold" style={{ color: "#334155" }}>brush ✕5</span><Arrow /><Emo e="🪥" />
        </LifeCard>
      </Row>
      <BridgeCard>
        <CodeChip color={GREEN} colorD={GREEN_D}>🔁 5</CodeChip>
        <Arrow /><RoboImg size={30} />
        <BridgeNote color="#15803d">one block, five moves!</BridgeNote>
      </BridgeCard>
      <NameBadge color={GREEN} emoji="🔁" text="Repeat again + again = a LOOP" />
    </SceneShell>
  );
}

/**
 * REAL-LIFE anchor beat for EVENTS, in the spirit of the flagship's
 * `events-life` scene: three everyday "trigger → result" cards, a bridge card
 * showing the SAME idea in the lesson (tap ▶️ GO → Robo wakes), and the concept
 * NAMED. Fixes "beat 3/4 are flat text cards": a purpose-built visual that
 * correlates real life to the code. Everything is shown AT ONCE (no reveal);
 * the trigger emojis wiggle gently on a loop so the board feels alive.
 */
function RoboEventsLifeScene() {
  const cards = [
    { t: "⏰", r: "🙋", l: "alarm rings → you wake" },
    { t: "🔔", r: "🐶", l: "doorbell → dog runs" },
    { t: "👆", r: "📱", l: "tap → phone opens" },
  ];

  return (
    <SceneShell header="Something starts → something happens">
      <Row>
        {cards.map((c, i) => (
          <LifeCard key={i} label={c.l} delay={i * 0.35}>
            <Emo e={c.t} /><Arrow /><Emo e={c.r} />
          </LifeCard>
        ))}
      </Row>
      <BridgeCard>
        <CodeChip color={GO} colorD={GO_D}>▶️</CodeChip>
        <Arrow /><RoboImg size={30} />
        <BridgeNote color="#15803d">tap GO → Robo wakes!</BridgeNote>
      </BridgeCard>
      <NameBadge color={ORANGE} emoji="⚡" text="Each one is an EVENT!" />
    </SceneShell>
  );
}

/** Felt-tedium → relief: five "⬆️ Move up" blocks stack up one by one (ugh),
 *  then squash into a single repeat(5) C-block. Fixes "loop pain is told not
 *  felt" + "the 5->1 squash is never shown". */
function LoopSquashScene() {
  // phases 0..5 stack ups; 6 = squashed into repeat; 7 = hold
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setPhase((p) => (p + 1) % 8), 700);
    return () => clearInterval(id);
  }, []);
  const squashed = phase >= 6;
  const nUp = squashed ? 0 : Math.min(phase, 5);
  return (
    <div className="h-full w-full flex items-center justify-center gap-12 px-6" style={{ minHeight: 260 }}>
      <div className="flex flex-col items-start gap-1">
        <Hat />
        {squashed ? (
          <div className="rounded-lg" style={{ background: GREEN, borderBottom: `4px solid ${GREEN_D}`, padding: "6px 8px 8px 8px" }} aria-hidden>
            <div className="flex items-center gap-1.5 text-white font-extrabold text-[13px]">
              repeat <span className="inline-flex items-center justify-center rounded-full text-slate-800 text-[12px]" style={{ background: "white", width: 24, height: 20 }}>5</span> times
            </div>
            <div className="flex items-start gap-2 mt-1.5">
              <span className="text-white font-extrabold text-[12px] mt-1.5">do</span>
              <div style={{ borderLeft: `4px solid ${GREEN_D}`, paddingLeft: 6 }}><MoveBlk dir="up" on /></div>
            </div>
          </div>
        ) : (
          Array.from({ length: nUp }).map((_, i) => <MoveBlk key={i} dir="up" on />)
        )}
      </div>
      <div className="text-center font-extrabold" style={{ maxWidth: 200, color: squashed ? GREEN_D : "#ef4444", fontSize: 16 }}>
        {squashed ? "One Repeat does all 5! 🔁" : "Five Move up blocks… so much tapping! 😅"}
      </div>
    </div>
  );
}
