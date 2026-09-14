/* ── LessonInteractions — tap-to-try micro-beats for the concept decks.
 *  A beat opts in via `interaction: "<key>"` (schema-enumed); ConceptBeats
 *  dispatches here and the deck's existing gate holds Next until the panel
 *  calls onDone(). Panels are 5-second wins: the child TOUCHES the concept
 *  (pick the open lane / be the whistle / read the jump) right after its
 *  diagram and right before building it with blocks. Re-locks on revisit by
 *  design (no persistence) — matching the existing interaction contract.
 *  Visuals reuse the LessonDiagrams primitives + the real sprite sheets;
 *  fixed 500px design width, scaled by the deck's contentScale wrapper. */
import { useRef, useState } from "react";
import type { ComponentType } from "react";
import { CLUB_KEEPER_POSE, FootballSprite, KEEPER_POSE, KEEPER_MIRA_POSE, STRIKER_POSE } from "@/lib/blockly/stages/footballScene";
import { NetPatch, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE, SENSE_TEAL } from "@/components/concepts/LessonDiagrams";
import { useStore } from "@/store";
import { classify } from "@/lib/trainer/engine";
import { getPack, packExample, L1_FIRST_LOOK, type PackCard } from "@/lib/trainer/packs";
import { rasterize } from "@/lib/trainer/raster";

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
    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 px-6">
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
    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 px-6">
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
    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 px-6">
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
    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 px-6">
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

/* ─── tower · tap 10 rooms → they group into 1 floor (place-value foundation) ──
 *  The hands-on version of the "what is a ten" idea: the child fills a floor
 *  themselves, room by room, and at 10 they group into one floor worth 10. The
 *  deck gate holds Next until the floor is made (onDone). */
const PV_CLAY = "#E4572E", PV_CLAYD = "#BC3F1B", PV_GLOW = "#FFCB4D", PV_TEAL = "#0E7C7B", PV_TEALD = "#0A5A58", PV_PURPLE = "#7A4FB5", PV_PURPLED = "#553475", PV_INK = "#2b3350";

function PvFillFloorPanel({ onDone }: { onDone: () => void }) {
  const [rooms, setRooms] = useState(0);
  const [made, setMade] = useState(false);
  const add = () => {
    if (made) return;
    const n = Math.min(10, rooms + 1);
    setRooms(n);
    if (n >= 10) { setMade(true); setTimeout(onDone, 500); }
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 px-6">
      <style>{LI_KEYFRAMES}</style>
      {!made ? (
        <>
          <div className="text-center font-extrabold" style={{ fontSize: 14, color: PV_INK }}>
            Tap <b>+ Add a room</b> to fill the floor.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 36px)", gridTemplateRows: "repeat(2, 36px)", gap: 6, padding: 6, borderRadius: 12, border: `3px dashed ${PV_TEAL}`, background: "#fbfcfe" }}>
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} style={{ borderRadius: 8, background: i < rooms ? PV_CLAY : "#eef1f7", border: i < rooms ? `2px solid ${PV_CLAYD}` : "2px dashed #c3cadb", display: "grid", placeItems: "center", animation: i === rooms - 1 ? "li-pop .3s cubic-bezier(.34,1.56,.64,1) both" : undefined }}>
                {i < rooms ? <span style={{ width: 14, height: 14, borderRadius: 3, background: PV_GLOW }} /> : null}
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 900, fontSize: 17, color: PV_INK, fontVariantNumeric: "tabular-nums" }}>
            {rooms} <span style={{ color: PV_TEAL }}>/ 10 rooms (ones)</span>
          </div>
          <button onClick={add} className="rounded-2xl font-extrabold press-bounce" style={{ background: PV_CLAY, color: "#fff", padding: "7px 20px", fontSize: 16, boxShadow: `0 5px 0 ${PV_CLAYD}`, border: 0, cursor: "pointer" }}>
            + Add a room
          </button>
        </>
      ) : (
        <div className="flex flex-col items-center gap-3" style={{ animation: "li-pop .4s cubic-bezier(.34,1.56,.64,1) both" }}>
          <div style={{ display: "flex", gap: 3, padding: 8, borderRadius: 12, background: PV_TEAL, border: `3px solid ${PV_TEALD}` }}>
            {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ width: 18, height: 28, borderRadius: 3, background: PV_GLOW }} />)}
          </div>
          <div className="text-center font-extrabold" style={{ fontSize: 18, color: PV_TEAL }}>
            10 rooms make 1 floor. A floor is 1 ten, worth <span style={{ color: PV_TEAL }}>10</span>! 🎉
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── tower · tap 10 floors → they group into 1 tower (make a HUNDRED) ────────
 *  The Grade-2 unitising move, one level up from pv-fill-floor: the child
 *  stacks 10 floors themselves and at 10 they group into one tower worth 100.
 *  Same gate contract — Next holds until the tower is made (onDone). */
function PvFillTowerPanel({ onDone }: { onDone: () => void }) {
  const [floors, setFloors] = useState(0);
  const [made, setMade] = useState(false);
  const add = () => {
    if (made) return;
    const n = Math.min(10, floors + 1);
    setFloors(n);
    if (n >= 10) { setMade(true); setTimeout(onDone, 500); }
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 px-6">
      <style>{LI_KEYFRAMES}</style>
      {!made ? (
        <>
          <div className="text-center font-extrabold" style={{ fontSize: 14, color: PV_INK }}>
            Tap <b>+ Add a floor</b> to build the tower.
          </div>
          <div style={{ display: "flex", flexDirection: "column-reverse", gap: 2, padding: 5, borderRadius: 10, border: `3px dashed ${PV_TEAL}`, background: "#fbfcfe" }}>
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} style={{ width: 156, height: 12, borderRadius: 3, background: i < floors ? PV_TEAL : "#eef1f7", border: i < floors ? `2px solid ${PV_TEALD}` : "2px dashed #c3cadb", display: "flex", gap: 4, alignItems: "center", justifyContent: "center", animation: i === floors - 1 ? "li-pop .3s cubic-bezier(.34,1.56,.64,1) both" : undefined }}>
                {i < floors ? Array.from({ length: 10 }, (_, w) => <span key={w} style={{ width: 6, height: 6, borderRadius: 1, background: PV_GLOW }} />) : null}
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 900, fontSize: 17, color: PV_INK, fontVariantNumeric: "tabular-nums" }}>
            {floors} <span style={{ color: PV_TEAL }}>/ 10 floors (tens)</span>
          </div>
          <button onClick={add} className="rounded-2xl font-extrabold press-bounce" style={{ background: PV_TEAL, color: "#fff", padding: "7px 20px", fontSize: 16, boxShadow: `0 5px 0 ${PV_TEALD}`, border: 0, cursor: "pointer" }}>
            + Add a floor
          </button>
        </>
      ) : (
        <div className="flex flex-col items-center gap-3" style={{ animation: "li-pop .4s cubic-bezier(.34,1.56,.64,1) both" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: 6, borderRadius: 10, background: PV_PURPLE, border: `3px solid ${PV_PURPLED}` }}>
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} style={{ display: "flex", gap: 3 }}>
                {/* TEN per row, not five: this block is captioned "A tower is 1 hundred,
                    worth 100!" directly under a stack the child just watched build as
                    10 floors of 10 rooms. Drawing 50 here contradicts the payoff. */}
                {Array.from({ length: 10 }, (_, w) => <span key={w} style={{ width: 11, height: 6, borderRadius: 1, background: PV_GLOW }} />)}
              </span>
            ))}
          </div>
          <div className="text-center font-extrabold" style={{ fontSize: 18, color: PV_PURPLE }}>
            10 floors make 1 tower. A tower is 1 hundred, worth <span style={{ color: PV_PURPLE }}>100</span>! 🎉
          </div>
        </div>
      )}
    </div>
  );
}

/* ── blip-first-train (AI Studio M7 L1) — the first look. Feed four real
 *  crate cards to a mini Hatch, then, TWICE, guess what it will say about a
 *  card it has never seen and watch it answer. Runs the REAL engine (k=1) on
 *  the lesson's own pack cards, so nothing here is an animation: the answer,
 *  and the memory it matched, are the model's.
 *
 *  The first build fed four cards, showed ONE probe that looked exactly like
 *  a fed star, and printed "It found the rule by ITSELF." Nobody could say
 *  what had happened: no guess to be right or wrong about, no comparison on
 *  screen, a "never seen" card that looked seen. So now the child predicts
 *  before every answer; the memory Hatch matched lights up beside the answer
 *  (at k=1 that match IS the rule, and it is the same wall the bench shows
 *  next); the probes are a star with a tail and a small tilted heart; and
 *  there are two, so the child sees it choose differently, not just agree.
 *  eval-trainer proves the four-card model reads both probes right. */
function BlipFirstTrainPanel({ onDone }: { onDone: () => void }) {
  const [fedIds, setFedIds] = useState<string[]>([]);
  const [probeIdx, setProbeIdx] = useState(0);
  const [guess, setGuess] = useState<"star" | "heart" | null>(null);
  const doneRef = useRef(false);
  const crate = getPack("blip-l1-crate");
  const menu = L1_FIRST_LOOK.fed
    .map((id) => crate?.cards.find((c) => c.id === id))
    .filter((c): c is PackCard => !!c);
  const probes = getPack(L1_FIRST_LOOK.probes)?.cards ?? [];
  const probe = probes[probeIdx];
  const last = probeIdx >= probes.length - 1;
  const fed = menu.filter((c) => fedIds.includes(c.id));
  const ready = menu.length > 0 && fed.length >= menu.length;
  const verdict = ready && guess && probe
    ? classify(fed.map(packExample), ["star", "heart"], rasterize(probe.doodle), 1)
    : null;
  const says = verdict?.classId;
  const glyph = (cls?: string) => (cls === "star" ? "⭐" : "💛");
  const headline = !ready
    ? "Tap every card to FEED Hatch."
    : !guess
      ? "A card it has NEVER seen. What will Hatch say?"
      : says === guess
        ? `It says ${glyph(says)}, same as you.`
        : `You said ${glyph(guess)}. It says ${glyph(says)}.`;
  const answer = (cls: "star" | "heart") => {
    setGuess(cls);
    // The beat completes on the LAST answer: the child has now seen it choose
    // twice, from memories they fed it themselves.
    if (last && !doneRef.current) { doneRef.current = true; window.setTimeout(onDone, 900); }
  };
  const thumb = (doodle: Parameters<typeof rasterize>[0], size: number, ring: string, width = 2) => {
    const px = rasterize(doodle);
    return (
      <canvas
        width={32}
        height={32}
        style={{ width: size, height: size, imageRendering: "pixelated", borderRadius: 8, border: `${width}px solid ${ring}`, background: "#fff" }}
        ref={(cv) => {
          if (!cv) return;
          const ctx = cv.getContext("2d")!;
          const img = ctx.createImageData(32, 32);
          for (let i = 0; i < px.length; i++) {
            const v = Math.round(255 - px[i] * 235);
            img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v + 8; img.data[i * 4 + 3] = 255;
          }
          ctx.putImageData(img, 0, 0);
        }}
      />
    );
  };
  const pill = (label: string, aria: string, on: () => void, primary = false) => (
    <button
      type="button"
      onClick={on}
      aria-label={aria}
      className="press-bounce rounded-full font-extrabold text-[13px]"
      style={primary
        ? { padding: "8px 20px", background: "linear-gradient(135deg,#8839ef,#FF2D87)", color: "#fff", border: "none" }
        : { padding: "8px 18px", background: "#fff", color: "#38324f", border: "2px solid #cfc6e6" }}
    >
      {label}
    </button>
  );
  return (
    // Same root as every other panel in this file: the stage is full-bleed, so
    // a panel that does not fill and center it sits in the top-left corner.
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6">
      <div className="text-[15px] font-extrabold text-center" style={{ color: "var(--ctp-text)" }}>{headline}</div>
      <div className="flex items-center gap-4">
        {/* the four cards, then its four memories, then the one it matched */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex flex-wrap gap-2" style={{ width: 130 }}>
            {menu.map((c) => {
              const isFed = fedIds.includes(c.id);
              const nearest = !!verdict && verdict.nearestId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={isFed}
                  onClick={() => setFedIds((xs) => [...xs, c.id])}
                  className="press-bounce"
                  style={{ background: "none", border: "none", padding: 0, cursor: isFed ? "default" : "pointer", opacity: isFed && !nearest ? 0.25 : 1 }}
                  aria-label={isFed ? (nearest ? `closest memory: a ${c.classId} card` : `fed: a ${c.classId} card`) : `feed a ${c.classId} card`}
                >
                  {thumb(c.doodle, 52, nearest ? "#1c7c3c" : "#e6e0f4", nearest ? 3 : 2)}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] font-bold" style={{ color: verdict ? "#1c7c3c" : "var(--ctp-subtext0)" }}>
            {verdict ? "closest memory ↑" : ready ? "its 4 memories" : `fed ${fed.length} of ${menu.length}`}
          </div>
        </div>
        <div style={{ fontSize: 34 }} aria-hidden>➡️</div>
        <div className="flex flex-col items-center gap-1">
          <div
            style={{
              width: 84, height: 64, borderRadius: 16, border: "3px solid #4a4370",
              background: "linear-gradient(180deg,#7d74a8,#5c5482)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
            }}
          >
            {[0, 1].map((i) => (
              <div key={i} style={{ width: 24, height: 24, borderRadius: 999, background: fed.length ? "#fffdf2" : "#2d2a45", border: "2px solid #38324f", display: "grid", placeItems: "center", fontSize: 12 }} aria-hidden>
                {verdict ? glyph(says) : fed.length ? "•" : ""}
              </div>
            ))}
          </div>
          <div className="text-[11px] font-bold" style={{ color: "var(--ctp-subtext0)" }}>Hatch</div>
        </div>
        {ready && probe && (
          <div className="flex flex-col items-center gap-1">
            {thumb(probe.doodle, 56, verdict ? "#1c7c3c" : "#b9aede", verdict ? 3 : 2)}
            <div className="text-[12px] font-black" style={{ color: verdict ? "#1c7c3c" : "#6f688c" }}>
              {verdict ? `it says ${glyph(says)}` : "never seen"}
            </div>
          </div>
        )}
      </div>
      {ready && !guess && (
        <div className="flex gap-2">
          {pill("⭐ Star", "Hatch will say star", () => answer("star"))}
          {pill("💛 Heart", "Hatch will say heart", () => answer("heart"))}
        </div>
      )}
      {verdict && !last && (
        <>
          <div className="text-[13px] font-bold text-center" style={{ color: "#6f688c" }}>It picked the closest memory. Nobody typed a rule.</div>
          {pill("Show it another →", "Show it another card", () => { setProbeIdx((i) => i + 1); setGuess(null); }, true)}
        </>
      )}
      {verdict && last && (
        <div className="text-[13px] font-bold text-center" style={{ color: "#6f688c" }}>It found the rule by ITSELF. You never typed it.</div>
      )}
    </div>
  );
}

/* ── blip-blorp-game (AI Studio M7 L1, step 2 unplugged) ──────────────────
 *  Two children, one device. Child A picks a secret rule and sorts eight cards
 *  into two piles IN SILENCE. Child B (playing Hatch) then places three cards nobody
 *  has seen, from the piles alone. Child A marks them. Examples in, rule out,
 *  with no machine involved — the thing the bench does for the rest of the
 *  lesson.
 *
 *  The first build of this panel put one 15px line of instruction on screen and
 *  left everything else on the PREVIOUS slide, which by then had scrolled away:
 *  who "Trainer" was, that there were two of you, that you swap.
 *  It also never captured the rule, so its own payoff line ("Hatch worked it
 *  out") was an assertion the screen could not show; the swap it promised never
 *  visibly happened; and a placed test card became indistinguishable from a
 *  deck card, so the finished piles could not be read back. Worst of all,
 *  nothing steered the child toward a rule that actually SPLITS the deck — an
 *  unguided pair taps eight cards at random and the piles teach nothing, which
 *  is exactly what came back from the classroom.
 *
 *  So: the rule is CHOSEN from three that each split this deck cleanly and
 *  differently (the same eight cards, three different right answers — that IS
 *  the lesson), it is hidden while Hatch plays, and it is read back at the end
 *  beside the score. Every phase says who is holding the device.
 */
const HATCH_DECK = ["🍎", "🍌", "🍇", "🐟", "🐦", "🐝", "🚗", "🚲"];
const HATCH_FRESH = ["🍒", "🐛", "🛹"];
/** Each rule splits the deck AND the three fresh cards with no argument — an
 *  8-year-old does not debate whether a bee is alive or a skateboard has
 *  wheels. `yes` is the side the rule is true of; which PILE that becomes is
 *  the trainer's choice, so Hatch still has to read the piles, not the rule. */
const HATCH_RULES = [
  { id: "alive", label: "It is alive", yes: ["🐟", "🐦", "🐝", "🐛"] },
  { id: "wheels", label: "It has wheels", yes: ["🚗", "🚲", "🛹"] },
  { id: "fruit", label: "It is a fruit", yes: ["🍎", "🍌", "🍇", "🍒"] },
];

function HatchGamePanel({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<"pick" | "sort" | "swap" | "guess" | "mark" | "done">("pick");
  const [rule, setRule] = useState<(typeof HATCH_RULES)[number] | null>(null);
  const [peek, setPeek] = useState(false);
  const [piles, setPiles] = useState<Record<string, "L" | "R">>({});
  const [guesses, setGuesses] = useState<Record<string, "L" | "R">>({});
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  /** The card the child has in their hand. ONE way to place a card: tap it,
   *  then tap the pile it goes in. The first build also put a "1" and a "2"
   *  chip beside every card, with the piles sitting somewhere else on the
   *  screen: a child tapped a card, and nothing said where it should go next,
   *  while two bare digits offered a second route nobody had explained. Now
   *  the moment a card is picked the line says which move is next and both
   *  piles say "put 🍎 here", and a placed card can be picked up again, so a
   *  mistake is a tap away from fixed rather than final. */
  const [picked, setPicked] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const doneRef = useRef(false);
  const sorted = HATCH_DECK.filter((c) => piles[c]);
  const guessed = HATCH_FRESH.filter((c) => guesses[c]);
  const marked = HATCH_FRESH.filter((c) => marks[c] !== undefined);
  const right = HATCH_FRESH.filter((c) => marks[c]).length;

  const placeDeck = (c: string, side: "L" | "R") => setPiles((p) => ({ ...p, [c]: side }));
  const placeFresh = (c: string, side: "L" | "R") => setGuesses((g) => ({ ...g, [c]: side }));

  /** Who is holding the device, said out loud on every phase. */
  const Role = ({ who, sub }: { who: string; sub: string }) => (
    <div className="text-center">
      <div className="inline-block rounded-full font-black" style={{ fontSize: 11, letterSpacing: 0.6, padding: "3px 12px", background: who === "HATCH" ? "#8839ef" : who === "SWAP SEATS" ? "#e8862f" : "#1c7c3c", color: "#fff" }}>{who}</div>
      <div className="font-extrabold" style={{ fontSize: 14.5, marginTop: 4, color: "var(--ctp-text)" }}>{sub}</div>
    </div>
  );

  /** A test card keeps a dashed ring wherever it lands, so the finished piles
   *  can still be read: eight cards you sorted, three Hatch placed. */
  const Chip = ({ c, fresh, dim }: { c: string; fresh?: boolean; dim?: boolean }) => (
    <span style={{
      fontSize: 24, lineHeight: 1, padding: fresh ? "2px 4px" : 0, opacity: dim ? 0.3 : 1,
      borderRadius: 8, border: fresh ? "2px dashed #8839ef" : "none",
    }}>{c}</span>
  );

  const Pile = ({ side, label, place }: { side: "L" | "R"; label: string; place?: (c: string, side: "L" | "R") => void }) => {
    const live = !!place && !!picked;
    /** A card already in this pile. While its OWN phase is live the card is a
     *  control too: tap it to pick it back up and move it. Deck cards move only
     *  while the trainer sorts, test cards only while Hatch guesses; otherwise
     *  Hatch could lift a sorted card and re-file it as a guess. */
    const Placed = ({ c, fresh }: { c: string; fresh?: boolean }) => place && (fresh ? phase === "guess" : phase === "sort") ? (
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setPicked(picked === c ? null : c); setHint(null); }}
        aria-pressed={picked === c}
        aria-label={`pick ${c} up from ${label.toLowerCase()}`}
        className="press-bounce rounded-lg"
        style={{ minWidth: 40, minHeight: 40, display: "grid", placeItems: "center", padding: 0, cursor: "pointer", background: picked === c ? "#efe7ff" : "transparent", border: picked === c ? "2px solid #8839ef" : "2px solid transparent" }}
      ><Chip c={c} fresh={fresh} /></button>
    ) : <Chip c={c} fresh={fresh} dim={marks[c] === false} />;
    const body = (
      <>
        {/* #8a83a8 on #f5f2fc measures 3.2:1 at 11px, under the 4.5 AA bar,
            and this is the label that says which pile you are looking at. */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="text-[11px] font-black" style={{ color: "#5c5677" }}>{label}</div>
          {live && (
            <button
              type="button"
              aria-label={`drop ${picked} in ${label.toLowerCase()}`}
              onClick={(e) => { e.stopPropagation(); place!(picked!, side); setPicked(null); setHint(null); }}
              className="press-bounce rounded-full font-black text-[12px]"
              style={{ padding: "4px 12px", minHeight: 32, background: "#8839ef", color: "#fff", border: "none", cursor: "pointer", animation: "li-pop .35s cubic-bezier(.34,1.56,.64,1) both" }}
            >
              put {picked} here
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1 items-center">
          {HATCH_DECK.filter((c) => piles[c] === side).map((c) => <Placed key={c} c={c} />)}
          {HATCH_FRESH.filter((c) => guesses[c] === side).map((c) => <Placed key={c} c={c} fresh />)}
        </div>
      </>
    );
    if (!place) {
      return (
        <div className="flex-1 rounded-xl p-2" style={{ background: "#f5f2fc", border: "2px dashed #cfc4ea", minHeight: 84 }}>{body}</div>
      );
    }
    // A plain box, not a <button>: the placed cards inside it are buttons of
    // their own, and a button inside a button is invalid HTML that the
    // accessibility tree drops. The "put 🍎 here" pill above is the real drop
    // control; the box itself also accepts a tap, because a child aims at the
    // pile, not at a pill.
    return (
      <div
        className="flex-1 rounded-xl p-2 text-left"
        style={{
          background: live ? "#efe7ff" : "#f5f2fc",
          border: live ? "2px solid #8839ef" : "2px dashed #cfc4ea",
          minHeight: 84, cursor: "pointer",
        }}
        onClick={() => {
          if (!picked) { setHint("Tap a card first, then tap a pile."); return; }
          place(picked, side);
          setPicked(null);
          setHint(null);
        }}
      >{body}</div>
    );
  };

  /** A card waiting to be placed. The card itself is the only control, 52px,
   *  above the published 44px floor for a child's finger. */
  const Hand = ({ c, fresh }: { c: string; fresh?: boolean }) => (
    <button
      type="button"
      onClick={() => { setPicked(picked === c ? null : c); setHint(null); }}
      aria-pressed={picked === c}
      aria-label={`pick ${c}`}
      className="press-bounce rounded-xl"
      style={{
        minWidth: 52, minHeight: 52, display: "grid", placeItems: "center", fontSize: 26, padding: 0, cursor: "pointer",
        background: picked === c ? "#efe7ff" : "#fff",
        border: picked === c ? "2px solid #8839ef" : fresh ? "2px dashed #8839ef" : "1.5px solid #e6e0f4",
        boxShadow: picked === c ? "0 6px 16px rgba(136,57,239,0.25)" : "none",
        transform: picked === c ? "translateY(-3px)" : "none",
      }}
    >{c}</button>
  );

  const Cta = ({ on, children, disabled }: { on: () => void; children: React.ReactNode; disabled?: boolean }) => (
    /* Disabled used to be the live gradient at 0.45 opacity with white text on
       it — about 2:1, and this label carries the panel's only progress count
       ("Sort all 8 (3/8)"). A solid grey with dark text reads as off AND
       stays readable. */
    <button type="button" disabled={disabled} onClick={on} className="press-bounce rounded-full font-extrabold text-[13px]"
      style={{
        padding: "12px 22px", minHeight: 44, border: "none",
        background: disabled ? "#ded8ee" : "linear-gradient(135deg,#8839ef,#FF2D87)",
        color: disabled ? "#4a4370" : "#fff",
      }}>
      {children}
    </button>
  );

  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 px-6">
      <style>{LI_KEYFRAMES}</style>

      {phase === "pick" && (
        <>
          <Role who="TRAINER ONLY" sub="Hatch, look away! 🙈" />
          <div className="text-[12.5px] text-center" style={{ color: "var(--ctp-subtext0)", maxWidth: 420 }}>
            Pick a secret rule. Never say it out loud.
          </div>
          <div className="flex flex-col gap-2" style={{ width: "100%", maxWidth: 300 }}>
            {HATCH_RULES.map((r) => (
              <button key={r.id} type="button" onClick={() => { setRule(r); setPhase("sort"); }}
                className="press-bounce rounded-xl font-extrabold text-[14px]"
                style={{ padding: "11px 14px", background: "#fff", color: "#3d3660", border: "2px solid #d9d2ee" }}>
                {r.label}
              </button>
            ))}
          </div>
        </>
      )}

      {phase === "sort" && (
        <>
          <Role who="TRAINER" sub="Sort all 8 into two piles" />
          <div className="text-[12.5px] text-center font-bold" style={{ color: hint || picked ? "#8839ef" : "var(--ctp-subtext0)" }}>
            {hint ?? (picked ? `Now tap the pile ${picked} goes in.` : "Tap a card, then tap its pile. No talking!")}
          </div>
          <div className="flex gap-2 w-full" style={{ maxWidth: 560 }}>
            <Pile side="L" label="PILE 1" place={placeDeck} /><Pile side="R" label="PILE 2" place={placeDeck} />
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {HATCH_DECK.filter((c) => !piles[c]).map((c) => <Hand key={c} c={c} />)}
          </div>
          {/* Peek, not display: the rule has to stay off screen while the other
              child is sitting right there. */}
          {/* #8a83a8 on white is 3.6:1 at 11px, on a control. Darker, bigger,
              and with a real hit area — it is the trainer's only way back to
              their own secret. */}
          <button type="button" onClick={() => setPeek((v) => !v)} className="rounded-full text-[12.5px] font-bold" style={{ background: "none", border: "none", color: "#5c5677", minHeight: 44, padding: "0 10px" }}>
            {peek ? `🔓 your rule: ${rule?.label}` : "🔒 peek at my rule"}
          </button>
          <Cta disabled={sorted.length < HATCH_DECK.length} on={() => { setPeek(false); setPicked(null); setHint(null); setPhase("swap"); }}>
            {sorted.length < HATCH_DECK.length ? `Sort all 8 (${sorted.length}/8)` : "Sorted. Hide my rule →"}
          </Cta>
        </>
      )}

      {phase === "swap" && (
        <>
          <div style={{ fontSize: 40 }}>🔄</div>
          <Role who="SWAP SEATS" sub="Hatch's turn now" />
          <div className="text-[12.5px] text-center" style={{ color: "var(--ctp-subtext0)", maxWidth: 400 }}>
            Pass the screen over. No talking, no pointing.
          </div>
          <Cta on={() => setPhase("guess")}>I am Hatch →</Cta>
        </>
      )}

      {phase === "guess" && (
        <>
          <Role who="HATCH" sub="Where do these 3 go?" />
          <div className="text-[12.5px] text-center font-bold" style={{ color: hint ? "#8839ef" : "var(--ctp-subtext0)", maxWidth: 430 }}>
            {hint ?? (picked ? `Now tap the pile ${picked} goes in.` : "You never heard the rule. Look at the piles, then tap a card and its pile.")}
          </div>
          <div className="flex gap-2 w-full" style={{ maxWidth: 560 }}>
            <Pile side="L" label="PILE 1" place={placeFresh} /><Pile side="R" label="PILE 2" place={placeFresh} />
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {HATCH_FRESH.filter((c) => !guesses[c]).map((c) => (
              <Hand key={c} c={c} fresh />
            ))}
          </div>
          {guessed.length === HATCH_FRESH.length && <Cta on={() => setPhase("mark")}>Done. Trainer, check me →</Cta>}
        </>
      )}

      {phase === "mark" && (
        <>
          <Role who="TRAINER" sub="Did Hatch get them right?" />
          <div className="text-[12.5px] text-center" style={{ color: "var(--ctp-subtext0)" }}>
            Your rule was: <strong>{rule?.label}</strong>
          </div>
          {/* Hatch's choice is printed beside each card — the first build asked
              the trainer to remember it. */}
          <div className="flex flex-col gap-1.5">
            {HATCH_FRESH.map((c) => (
              <span key={c} className="flex items-center gap-2 rounded-lg px-2 py-1" style={{ background: "#fff", border: "1.5px solid #e6e0f4" }}>
                <span style={{ fontSize: 24 }}>{c}</span>
                <span className="text-[11.5px] font-bold" style={{ color: "#6f688c", minWidth: 74 }}>→ PILE {guesses[c] === "L" ? 1 : 2}</span>
                <button type="button" onClick={() => setMarks((m) => ({ ...m, [c]: true }))} className="press-bounce rounded text-[15px]" style={{ minWidth: 44, minHeight: 44, background: marks[c] === true ? "#1c7c3c" : "#eef7f0", color: marks[c] === true ? "#fff" : "#1c7c3c", border: "none" }} aria-label={`${c} correct`}>✓</button>
                <button type="button" onClick={() => setMarks((m) => ({ ...m, [c]: false }))} className="press-bounce rounded text-[15px]" style={{ minWidth: 44, minHeight: 44, background: marks[c] === false ? "#c02626" : "#fdf3f3", color: marks[c] === false ? "#fff" : "#c02626", border: "none" }} aria-label={`${c} wrong`}>✗</button>
              </span>
            ))}
          </div>
          {marked.length === HATCH_FRESH.length && (
            <Cta on={() => { setPhase("done"); if (!doneRef.current) { doneRef.current = true; window.setTimeout(onDone, 700); } }}>See what happened →</Cta>
          )}
        </>
      )}

      {phase === "done" && (
        <>
          <div className="text-center">
            <div className="text-[11px] font-black" style={{ letterSpacing: 0.6, color: "#8a83a8" }}>THE SECRET RULE WAS</div>
            <div className="font-black" style={{ fontSize: 20, color: "#8839ef", marginTop: 2 }}>{rule?.label}</div>
          </div>
          <div className="flex gap-2 w-full" style={{ maxWidth: 560 }}>
            <Pile side="L" label="PILE 1" /><Pile side="R" label="PILE 2" />
          </div>
          <StatusPill tone={right >= 2 ? "good" : "idle"}>
            Nobody said the rule. Hatch got {right} of 3 from your piles.
          </StatusPill>
        </>
      )}
    </div>
  );
}

/** Registry: beat.interaction key → panel. Keys are enumerated in the lesson
 *  schema; ConceptBeats falls back to the built-in tiny-step panel for any
 *  key not found here. */
export const LESSON_INTERACTIONS: Record<string, ComponentType<{ onDone: () => void; projectId?: string }>> = {
  "blip-first-train": BlipFirstTrainPanel,
  "blip-blorp-game": HatchGamePanel,
  "shootout-pick-lane": PickLanePanel,
  "shootout-whistle": WhistlePanel,
  "shootout-read-jump": ReadJumpPanel,
  "shootout-pick-player": PickPlayerPanel,
  "shootout-build-club": BuildClubPanel,
  "pv-fill-floor": PvFillFloorPanel,
  "pv-fill-tower": PvFillTowerPanel,
};
