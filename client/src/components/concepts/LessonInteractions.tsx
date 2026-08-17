/* ── LessonInteractions — tap-to-try micro-beats for the concept decks.
 *  A beat opts in via `interaction: "<key>"` (schema-enumed); ConceptBeats
 *  dispatches here and the deck's existing gate holds Next until the panel
 *  calls onDone(). Panels are 5-second wins: the child TOUCHES the concept
 *  (pick the open lane / be the whistle / read the jump) right after its
 *  diagram and right before building it with blocks. Re-locks on revisit by
 *  design (no persistence) — matching the existing interaction contract.
 *  Visuals reuse the LessonDiagrams primitives + the real sprite sheets;
 *  fixed 500px design width, scaled by the deck's contentScale wrapper. */
import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { CLUB_KEEPER_POSE, FootballSprite, KEEPER_POSE, KEEPER_MIRA_POSE, STRIKER_POSE } from "@/lib/blockly/stages/footballScene";
import { NetPatch, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE, SENSE_TEAL } from "@/components/concepts/LessonDiagrams";
import { useStore } from "@/store";

const LI_KEYFRAMES = `
@keyframes li-shake { 0%,100% { transform:translateX(0) } 25% { transform:translateX(-5px) } 75% { transform:translateX(5px) } }
@keyframes li-pop { 0% { opacity:0; transform:scale(.5) } 70% { opacity:1; transform:scale(1.08) } 100% { opacity:1; transform:scale(1) } }
@keyframes li-run { 0% { filter:brightness(1) } 40% { filter:brightness(1.45) } 100% { filter:brightness(1) } }
`;

function StatusPill({ tone, children }: { tone: "good" | "bad" | "idle"; children: React.ReactNode }) {
  const bg = tone === "good" ? OPEN_GREEN : tone === "bad" ? COVER_RED : "#e6e9f2";
  const fg = tone === "idle" ? "#475069" : "#ffffff";
  return (
    <div
      className="rounded-full font-extrabold text-center px-4 py-1.5"
      style={{ background: bg, color: fg, fontSize: 12.5, animation: "li-pop .3s cubic-bezier(.34,1.56,.64,1) both" }}
    >
      {children}
    </div>
  );
}

/* ─── step 3 · tap the OPEN lane past centre-Kova ────────────────────────── */

function PickLanePanel({ onDone }: { onDone: () => void }) {
  const [goalLane, setGoalLane] = useState<"left" | "right" | null>(null);
  const [wrong, setWrong] = useState(0);
  const pick = (lane: "left" | "centre" | "right") => {
    if (goalLane) return;
    if (lane === "centre") { setWrong((w) => w + 1); return; }
    setGoalLane(lane);
    onDone();
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6">
      <style>{LI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: "#1e293b" }}>
        Your turn: Kova guards the CENTRE, so tap the open side!
      </div>
      <div className="relative shrink-0" style={{ width: 460, height: 150 }} aria-hidden={false}>
        <svg viewBox="0 0 460 150" width="100%" height="100%" className="absolute inset-0" aria-hidden>
          <NetPatch x={10} y={8} w={440} h={128} />
          <line x1={156} y1={10} x2={156} y2={134} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5 5" />
          <line x1={304} y1={10} x2={304} y2={134} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5 5" />
          {goalLane ? (
            <g style={{ animation: "li-pop .35s cubic-bezier(.34,1.56,.64,1) both", transformBox: "fill-box", transformOrigin: "center" } as React.CSSProperties}>
              <circle cx={goalLane === "left" ? 78 : 382} cy={48} r={13} fill="#ffffff" stroke={INK} strokeWidth={2} />
              <circle cx={goalLane === "left" ? 78 : 382} cy={45} r={3.4} fill={INK} />
              <circle cx={goalLane === "left" ? 71 : 375} cy={53} r={2.6} fill={INK} />
              <circle cx={goalLane === "left" ? 85 : 389} cy={53} r={2.6} fill={INK} />
            </g>
          ) : null}
        </svg>
        <div key={wrong} className="absolute" style={{ left: 196, top: 34, zIndex: 10, animation: wrong ? "li-shake .4s ease" : undefined }}>
          <FootballSprite sheet="keeper" pose={KEEPER_POSE.centre} height={96} />
        </div>
        {(["left", "centre", "right"] as const).map((lane, i) => (
          <button
            key={lane}
            type="button"
            aria-label={`tap ${lane}`}
            onClick={() => pick(lane)}
            disabled={!!goalLane}
            className="absolute rounded-xl press-bounce"
            style={{
              left: 12 + i * 148, top: 10, width: 144, height: 124, zIndex: 20,
              background: "transparent",
              border: goalLane === lane ? `2.5px solid ${OPEN_GREEN}` : "2.5px dashed rgba(100,116,139,0.0)",
              cursor: goalLane ? "default" : "pointer",
            }}
            onMouseEnter={(e) => { if (!goalLane) (e.currentTarget as HTMLButtonElement).style.border = "2.5px dashed rgba(100,116,139,0.55)"; }}
            onMouseLeave={(e) => { if (goalLane !== lane) (e.currentTarget as HTMLButtonElement).style.border = "2.5px dashed rgba(100,116,139,0.0)"; }}
          />
        ))}
      </div>
      {goalLane ? (
        <StatusPill tone="good">GOOOAL! You aimed where he ISN'T. That is the whole trick.</StatusPill>
      ) : wrong > 0 ? (
        <StatusPill tone="bad">He's THERE! Pick a side he is NOT on.</StatusPill>
      ) : (
        <StatusPill tone="idle">tap a lane in the goal</StatusPill>
      )}
    </div>
  );
}

/* ─── step 7 · YOU are the ref: blow the whistle, the rule runs ──────────── */

function WhistlePanel({ onDone }: { onDone: () => void }) {
  const [rounds, setRounds] = useState(0);
  const blow = () => {
    if (rounds >= 2) return;
    const n = rounds + 1;
    setRounds(n);
    if (n >= 2) onDone();
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6">
      <style>{LI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: "#1e293b" }}>
        YOU are the ref. Blow the whistle and your rule does the rest!
      </div>
      <div className="relative shrink-0" style={{ width: 470, height: 150 }}>
        {/* the whistle button */}
        <button
          type="button"
          aria-label="blow the whistle"
          onClick={blow}
          disabled={rounds >= 2}
          className="absolute press-bounce rounded-2xl"
          style={{ left: 0, top: 28, width: 128, height: 92, background: "#fff8e6", border: `2px solid ${INK}`, cursor: rounds >= 2 ? "default" : "pointer" }}
        >
          <svg viewBox="0 0 128 92" width="100%" height="100%" aria-hidden>
            <rect x={24} y={30} width={50} height={28} rx={14} fill="#f2c14e" stroke={INK} strokeWidth={2} />
            <rect x={70} y={37} width={20} height={11} rx={4} fill="#f2c14e" stroke={INK} strokeWidth={2} />
            <circle cx={34} cy={64} r={8} fill="none" stroke={INK} strokeWidth={2.2} />
            <circle cx={48} cy={43} r={4.5} fill={INK} />
            {rounds > 0 && rounds < 2 ? <text x={98} y={40} fontSize={13} fontWeight={800} fill="#b45309">1×</text> : null}
            <text x={64} y={84} textAnchor="middle" fontSize={11} fontWeight={800} fill="#8a5a2b">tap to blow</text>
          </svg>
        </button>
        {/* the rule (lights up each blow) */}
        <div key={rounds} className="absolute" style={{ left: 158, top: 12 }}>
          <svg viewBox="0 0 160 126" width={160} height={126} aria-hidden>
            <path d="M 8 30 Q 80 4 152 30 L 152 34 L 8 34 Z" fill="#d9a012" />
            <rect x={8} y={32} width={144} height={24} rx={5} fill="#d9a012" style={rounds ? { animation: "li-run .5s ease .05s both" } : undefined} />
            <text x={80} y={48} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#ffffff">when the whistle blows</text>
            <rect x={20} y={62} width={120} height={18} rx={6} fill={BLOCK_PURPLE} style={rounds ? { animation: "li-run .5s ease .2s both" } : undefined} />
            <text x={80} y={75} textAnchor="middle" fontSize={10} fontWeight={800} fill="#ffffff">aim left · power 3</text>
            <rect x={20} y={84} width={120} height={18} rx={6} fill={OPEN_GREEN} style={rounds ? { animation: "li-run .5s ease .35s both" } : undefined} />
            <text x={80} y={97} textAnchor="middle" fontSize={10} fontWeight={800} fill="#ffffff">shoot</text>
          </svg>
        </div>
        {/* the net answers, round after round */}
        <div className="absolute" style={{ left: 340, top: 16 }}>
          <svg viewBox="0 0 130 118" width={130} height={118} aria-hidden>
            <NetPatch x={4} y={4} w={122} h={72} />
            {rounds >= 1 ? (
              <g style={{ animation: "li-pop .35s cubic-bezier(.34,1.56,.64,1) both", transformBox: "fill-box", transformOrigin: "center" } as React.CSSProperties}>
                <circle cx={36} cy={42} r={10} fill="#ffffff" stroke={INK} strokeWidth={1.8} />
                <circle cx={36} cy={39.6} r={2.6} fill={INK} />
              </g>
            ) : null}
            {rounds >= 2 ? (
              <g style={{ animation: "li-pop .35s cubic-bezier(.34,1.56,.64,1) both", transformBox: "fill-box", transformOrigin: "center" } as React.CSSProperties}>
                <circle cx={88} cy={30} r={10} fill="#ffffff" stroke={INK} strokeWidth={1.8} />
                <circle cx={88} cy={27.6} r={2.6} fill={INK} />
              </g>
            ) : null}
            <text x={36} y={98} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={rounds >= 1 ? "#2b8a3e" : "#94a3b8"}>round 1</text>
            <text x={88} y={98} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={rounds >= 2 ? "#2b8a3e" : "#94a3b8"}>round 2</text>
          </svg>
        </div>
      </div>
      {rounds >= 2 ? (
        <StatusPill tone="good">Same rule, every whistle. The world decided WHEN, your blocks did the rest.</StatusPill>
      ) : rounds === 1 ? (
        <StatusPill tone="idle">again! blow it for round 2</StatusPill>
      ) : (
        <StatusPill tone="idle">tap the whistle</StatusPill>
      )}
    </div>
  );
}

/* ─── step 8 · read the jump: she's THERE, so aim AWAY ───────────────────── */

function ReadJumpPanel({ onDone }: { onDone: () => void }) {
  const [side] = useState<"left" | "right">(() => (Math.random() < 0.5 ? "left" : "right"));
  const [result, setResult] = useState<"goal" | "wrong" | null>(null);
  const answer = (aim: "left" | "right") => {
    if (result === "goal") return;
    if (aim === side) { setResult("wrong"); return; }
    setResult("goal");
    onDone();
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6">
      <style>{LI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: "#1e293b" }}>
        Read the keeper, then aim AWAY from her.
      </div>
      <div className="relative shrink-0" style={{ width: 420, height: 132 }} data-keeper-side={side}>
        <svg viewBox="0 0 420 132" width="100%" height="100%" className="absolute inset-0" aria-hidden>
          <NetPatch x={10} y={6} w={400} h={110} />
          {result === "goal" ? (
            <g style={{ animation: "li-pop .35s cubic-bezier(.34,1.56,.64,1) both", transformBox: "fill-box", transformOrigin: "center" } as React.CSSProperties}>
              <circle cx={side === "left" ? 352 : 68} cy={40} r={12} fill="#ffffff" stroke={INK} strokeWidth={2} />
              <circle cx={side === "left" ? 352 : 68} cy={37} r={3.1} fill={INK} />
            </g>
          ) : null}
        </svg>
        <div key={result === "wrong" ? "w" : "s"} className="absolute" style={{ left: side === "left" ? 42 : 296, top: 26, zIndex: 10, animation: result === "wrong" ? "li-shake .4s ease" : undefined }}>
          <FootballSprite sheet="keeperMira" pose={KEEPER_MIRA_POSE.set} height={84} />
        </div>
      </div>
      <div className="flex gap-3">
        {(["left", "right"] as const).map((aim) => (
          <button
            key={aim}
            type="button"
            onClick={() => answer(aim)}
            disabled={result === "goal"}
            className="rounded-xl px-5 py-2.5 text-white font-extrabold press-bounce"
            style={{ background: BLOCK_PURPLE, fontSize: 13.5, boxShadow: "0 3px 0 #6023b8", opacity: result === "goal" && aim === side ? 0.5 : 1 }}
          >
            aim {aim}
          </button>
        ))}
      </div>
      {result === "goal" ? (
        <StatusPill tone="good">Perfect read! She was {side.toUpperCase()} and you aimed the other way.</StatusPill>
      ) : result === "wrong" ? (
        <StatusPill tone="bad">She is on the {side.toUpperCase()}! That kick goes straight to her gloves. Aim AWAY.</StatusPill>
      ) : (
        <StatusPill tone="idle">where does this kick go?</StatusPill>
      )}
    </div>
  );
}

/* ─── PICK YOUR PLAYER — the ownership moment, before any coding ──────────── */

function PickPlayerPanel({ onDone, projectId }: { onDone: () => void; projectId?: string }) {
  const setCharacterField = useStore((s) => s.setCharacterField);
  const chosen = useStore((s) => (projectId ? s.projects[projectId]?.characterSheet?.strikerSheet : undefined));
  const pick = (sheet: string) => {
    if (projectId) setCharacterField(projectId, "strikerSheet", sheet);
    onDone(); // the chosen striker now shows in every match (ProjectWorkspacePage merges it)
  };
  // Only the 2 non-reward looks are pickable; the champion kit is earned at the final.
  const OPTIONS = ["striker", "strikerGirl"] as const;
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6">
      <style>{LI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 16, color: "#1e293b" }}>
        Pick your player! ⚽
      </div>
      <div className="flex items-end justify-center gap-6">
        {OPTIONS.map((sheet) => {
          const on = chosen === sheet;
          return (
            <button
              key={sheet}
              type="button"
              onClick={() => pick(sheet)}
              className="rounded-2xl p-3 press-bounce transition-all"
              style={{
                border: `3px solid ${on ? OPEN_GREEN : "#e2e8f0"}`,
                background: on ? "#f0fdf4" : "#ffffff",
                boxShadow: on ? "0 8px 22px rgba(64,192,87,0.32)" : "0 2px 6px rgba(0,0,0,0.08)",
              }}
              aria-label={`Choose this player`}
            >
              <FootballSprite sheet={sheet} pose={STRIKER_POSE.idle} height={128} />
            </button>
          );
        })}
      </div>
      <div className="text-center" style={{ fontSize: 12.5, color: "#64748b" }}>Tap the striker YOU want to be.</div>
    </div>
  );
}

/* ─── BUILD YOUR CLUB — keeper look + home stadium (the C1 ownership suite) ── */

const CLUB_KEEPERS = ["keeperFox", "keeperBolt"] as const;
// Thumbnails load the ~215KB webp twins, not the ~1.8MB PNGs — same files the
// stage itself fetches via OptImage, so the picker also warms the match's cache.
const CLUB_STADIUMS = [
  { key: "classic", src: "/tiny/footballbg/stands.webp", label: "Day" },
  { key: "night", src: "/tiny/footballbg/stands-night.webp", label: "Night" },
  { key: "sunset", src: "/tiny/footballbg/stands-sunset.webp", label: "Sunset" },
] as const;

function BuildClubPanel({ onDone, projectId }: { onDone: () => void; projectId?: string }) {
  const setCharacterField = useStore((s) => s.setCharacterField);
  const keeper = useStore((s) => (projectId ? s.projects[projectId]?.characterSheet?.keeperSheet : undefined));
  const stadium = useStore((s) => (projectId ? s.projects[projectId]?.characterSheet?.stadiumBg : undefined));
  // Advance once BOTH club picks are in (either made now or already saved).
  // Local mirror of this visit's taps: without a projectId the store writes
  // are skipped, and relying on the (forever-undefined) selectors would
  // hard-lock the gated beat — degrade to advance-without-save instead,
  // matching PickPlayerPanel's defensive convention.
  const picked = useRef<{ k?: string; s?: string }>({});
  const maybeDone = (k?: string, s?: string) => {
    if (k) picked.current.k = k;
    if (s) picked.current.s = s;
    if ((picked.current.k ?? keeper) && (picked.current.s ?? stadium)) onDone();
  };
  const pickKeeper = (sheet: string) => {
    if (projectId) setCharacterField(projectId, "keeperSheet", sheet);
    maybeDone(sheet, undefined);
  };
  const pickStadium = (key: string) => {
    if (projectId) setCharacterField(projectId, "stadiumBg", key);
    maybeDone(undefined, key);
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6">
      <style>{LI_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 16, color: "#1e293b" }}>
        Build your club! 🧤🏟️
      </div>
      <div className="flex flex-col gap-2 items-center">
        <div className="text-center font-bold" style={{ fontSize: 12.5, color: "#475069" }}>
          Pick your keeper. They guard YOUR goal in the big matches.
        </div>
        <div className="flex items-end justify-center gap-5">
          {CLUB_KEEPERS.map((sheet) => {
            const on = keeper === sheet;
            return (
              <button
                key={sheet}
                type="button"
                onClick={() => pickKeeper(sheet)}
                className="rounded-2xl p-2 press-bounce transition-all"
                style={{
                  border: `3px solid ${on ? OPEN_GREEN : "#e2e8f0"}`,
                  background: on ? "#f0fdf4" : "#ffffff",
                  boxShadow: on ? "0 6px 18px rgba(64,192,87,0.32)" : "0 2px 6px rgba(0,0,0,0.08)",
                }}
                aria-label="Choose this keeper"
              >
                <FootballSprite sheet={sheet} pose={CLUB_KEEPER_POSE.set} height={84} />
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col gap-2 items-center">
        <div className="text-center font-bold" style={{ fontSize: 12.5, color: "#475069" }}>
          Pick your home stadium. Every match is played there.
        </div>
        <div className="flex items-center justify-center gap-3">
          {CLUB_STADIUMS.map((s) => {
            const on = stadium === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => pickStadium(s.key)}
                className="rounded-xl p-1 press-bounce transition-all flex flex-col items-center gap-0.5"
                style={{
                  border: `3px solid ${on ? OPEN_GREEN : "#e2e8f0"}`,
                  background: on ? "#f0fdf4" : "#ffffff",
                  boxShadow: on ? "0 6px 18px rgba(64,192,87,0.32)" : "0 2px 6px rgba(0,0,0,0.08)",
                }}
                aria-label={`Choose the ${s.label} stadium`}
              >
                <img
                  src={s.src}
                  alt=""
                  draggable={false}
                  style={{ width: 108, height: 60, objectFit: "cover", borderRadius: 8 }}
                />
                <span className="font-extrabold" style={{ fontSize: 11, color: "#475069" }}>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="text-center" style={{ fontSize: 12, color: "#64748b" }}>
        {keeper && stadium ? "That's your club! ⚽" : "Tap one keeper and one stadium."}
      </div>
    </div>
  );
}

/* ─── Candy warm-up · MAKE 5 WITH YOUR TWO HANDS (two parts → one whole) ────
 *  Replaces the static handBond figure on Tiny's Step 2. The child taps each
 *  hand to raise a finger; a PINK part + a BLUE part build one whole, colour-
 *  matched to the candy jars. Reaching 5 with BOTH hands (a real two-part bond)
 *  cheers + confetti and unlocks Next. Mirrors the "hold up your fingers" moment
 *  the teacher runs with the class, so the embodied anchor is on screen too. */
const CMF_KEYFRAMES = `
@keyframes cmf-cheer { 0%,100%{transform:translateY(0) rotate(0)} 30%{transform:translateY(-9px) rotate(-4deg)} 60%{transform:translateY(-4px) rotate(4deg)} }
@keyframes cmf-pop { 0%{transform:scale(.4);opacity:0} 60%{transform:scale(1.18)} 100%{transform:scale(1);opacity:1} }
@keyframes cmf-conf { 0%{transform:translate(0,0) rotate(0);opacity:1} 100%{transform:translate(var(--dx),130px) rotate(340deg);opacity:0} }
`;
const HAND_PINK = "#f5588f", HAND_PINKD = "#d13e70";
const HAND_BLUE = "#4c92f0", HAND_BLUED = "#2f6fce";
const CMF_FINGERS = [40, 52, 58, 50, 40]; // natural hand — middle tallest

function CountHand({ n, tint, tintDark, onTap, cheer, label }: { n: number; tint: string; tintDark: string; onTap: () => void; cheer: boolean; label: string }) {
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`${label} hand showing ${n} fingers. Tap to raise a finger.`}
      className="relative select-none press-bounce"
      style={{ background: "transparent", border: "none", cursor: "pointer", padding: 6, borderRadius: 18, animation: cheer ? "cmf-cheer .6s ease" : undefined, transformOrigin: "bottom center" }}
    >
      <div className="flex items-end justify-center" style={{ gap: 6, height: 60 }}>
        {CMF_FINGERS.map((h, i) => {
          const up = i < n;
          return (
            <div key={i} aria-hidden style={{
              width: 17, height: up ? h : 13, borderRadius: 9,
              background: up ? `linear-gradient(180deg, ${tint} 0%, ${tintDark} 100%)` : "#efdcc6",
              boxShadow: up ? "inset 0 3px 0 rgba(255,255,255,.4), 0 2px 5px rgba(0,0,0,.14)" : "inset 0 2px 0 rgba(0,0,0,.05)",
              transition: "height .24s cubic-bezier(.34,1.56,.64,1), background .2s",
            }} />
          );
        })}
      </div>
      <div style={{ width: 120, height: 50, marginTop: -5, borderRadius: "16px 16px 24px 24px", background: `linear-gradient(180deg, ${tint}, ${tintDark})`, boxShadow: "inset 0 4px 0 rgba(255,255,255,.3), 0 6px 11px rgba(90,45,20,.2)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 18, background: "rgba(255,255,255,.16)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 15, background: tintDark, boxShadow: "inset 0 2px 0 rgba(0,0,0,.14)" }} />
      </div>
    </button>
  );
}

function HandsMakeFivePanel({ onDone }: { onDone: () => void }) {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [won, setWon] = useState(false);
  const [cheer, setCheer] = useState<"a" | "b" | "both" | null>(null);
  const total = a + b;

  useEffect(() => {
    if (total === 5 && a >= 1 && b >= 1 && !won) {
      setWon(true);
      setCheer("both");
      onDone();
      const t = setTimeout(() => setCheer(null), 750);
      return () => clearTimeout(t);
    }
  }, [a, b, total, won, onDone]);

  const tap = (which: "a" | "b") => {
    (which === "a" ? setA : setB)((x) => (x >= 5 ? 0 : x + 1));
    if (!won) { setCheer(which); window.setTimeout(() => setCheer((c) => (c === which ? null : c)), 240); }
  };

  let tone: "good" | "bad" | "idle" = "idle";
  let msg: React.ReactNode = "Tap a hand to put a finger up! ✋";
  if (total > 5) { tone = "bad"; msg = `Ooh, that's ${total}! Tap a hand to start it over.`; }
  else if (total === 5 && (a === 0 || b === 0)) { msg = "That's 5! Now try it with BOTH hands."; }
  else if (total === 5) { tone = "good"; msg = `You made 5! ${a} and ${b}. 🎉`; }
  else if (total > 0) { msg = `${5 - total} more to make 5!`; }

  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-4" style={{ maxWidth: 480, margin: "0 auto" }}>
      <style>{CMF_KEYFRAMES}</style>
      <div className="text-center font-extrabold" style={{ fontSize: 15, color: "#4a2f22" }}>
        Make <span style={{ color: "#e0912f" }}>5</span> with your two hands! ✋ ✋
      </div>
      <div className="relative flex items-end justify-center" style={{ gap: 14 }}>
        <div className="flex flex-col items-center" style={{ gap: 4 }}>
          <CountHand n={a} tint={HAND_PINK} tintDark={HAND_PINKD} onTap={() => tap("a")} cheer={cheer === "a" || cheer === "both"} label="Pink" />
          <span className="uppercase font-black" style={{ fontSize: 10, letterSpacing: 1, color: HAND_PINKD }}>part {a}</span>
        </div>
        <span className="font-black" style={{ fontSize: 26, color: "#c9a170", marginBottom: 36 }}>+</span>
        <div className="flex flex-col items-center" style={{ gap: 4 }}>
          <CountHand n={b} tint={HAND_BLUE} tintDark={HAND_BLUED} onTap={() => tap("b")} cheer={cheer === "b" || cheer === "both"} label="Blue" />
          <span className="uppercase font-black" style={{ fontSize: 10, letterSpacing: 1, color: HAND_BLUED }}>part {b}</span>
        </div>
        {cheer === "both" && Array.from({ length: 14 }, (_, i) => {
          const dx = (i % 2 ? 1 : -1) * (10 + (i % 4) * 12);
          const st: React.CSSProperties = { position: "absolute", top: "4%", left: `${8 + i * 6}%`, width: 8, height: 8, borderRadius: 2, background: [HAND_PINK, HAND_BLUE, "#f4b942"][i % 3], animation: "cmf-conf .85s ease-out forwards" };
          (st as Record<string, string | number>)["--dx"] = `${dx}px`;
          return <span key={i} aria-hidden style={st} />;
        })}
      </div>
      <div className="font-black tabular-nums" style={{ fontSize: 26, lineHeight: 1 }}>
        <span style={{ color: HAND_PINK }}>{a}</span>
        <span style={{ color: "#c9a170" }}> + </span>
        <span style={{ color: HAND_BLUE }}>{b}</span>
        <span style={{ color: "#c9a170" }}> = </span>
        <span key={total} style={{ color: total === 5 ? "#3a9d3a" : "#a3702a", display: "inline-block", animation: "cmf-pop .3s ease" }}>{total}</span>
      </div>
      <StatusPill tone={tone}>{msg}</StatusPill>
      <button type="button" onClick={() => { setA(0); setB(0); }} className="press-bounce" style={{ fontSize: 11.5, fontWeight: 800, color: "#b07a4e", background: "#fff6ec", border: "1.5px solid #e7c8a0", borderRadius: 999, padding: "4px 12px", cursor: "pointer" }}>↺ start over</button>
    </div>
  );
}

/** Registry: beat.interaction key → panel. Keys are enumerated in the lesson
 *  schema; ConceptBeats falls back to the built-in tiny-step panel for any
 *  key not found here. */
export const LESSON_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "shootout-pick-lane": PickLanePanel,
  "shootout-whistle": WhistlePanel,
  "shootout-read-jump": ReadJumpPanel,
  "shootout-pick-player": PickPlayerPanel,
  "shootout-build-club": BuildClubPanel,
  "candy-make-five": HandsMakeFivePanel,
};
