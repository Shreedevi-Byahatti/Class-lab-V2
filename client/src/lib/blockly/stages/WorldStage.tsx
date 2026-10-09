/**
 * WorldStage — Teach the Machine, the child's Doodle Worlds (the right rail of
 * every block step from Lesson 8 on).
 *
 * Rebuilt for a 6-year-old (played audit M-06: the rail was a scrolling stack
 * of up to eight text panels, "a developer's debug view, not a child's board").
 * Now, top to bottom:
 *
 *   the world, BIG and always there   the world the blocks opened, playing;
 *                                     before that, the child's PLAN drawn as
 *                                     pictures (⭕ → 🌷 Garden 🌸 …)
 *   "Do this" — ONE next action        one line: progress dots + the current action
 *   the board for this step only       check: the ⭕/🔺 test buttons
 *                                     live: draw → Guess → ✅ / ❌ / 🚫, and the
 *                                     child's Tricky List cards to catch with
 *   one message, in Grade-1 words      "Your plan says 🌷 Garden. Your blocks
 *                                     open 🌊 Ocean." · "Your ⭕ blocks are
 *                                     empty." · "Good catch! You stopped the
 *                                     wrong world."
 *
 * No traces, no "→ … → …", no "signal", no "not an AI guess" badge, no "Who
 * is drawing?" switch unless the step asks for it (`guest`).
 *
 * Contract with the worker is unchanged (StageHandlers): `openWorld`,
 * `playAction` and the EVENTS driver `awaitChecks`. A confirmed label leaves
 * as a window event `doodle:checked`; ❌ and 🚫 emit nothing, so the world
 * stays still. `getResult` wins in `check` mode when every needed shape was
 * tested AND did what the plan says, and in `live` mode when enough checked
 * guesses moved the world and enough wrong guesses were caught.
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import type { WorldConfig } from "@/data/projects/schema";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import { rasterize, type Stroke } from "@/lib/trainer/raster";
import { getPack } from "@/lib/trainer/packs";
import { classify, type Verdict } from "@/lib/trainer/engine";
import { strokesToPixels, isBlank, inputHash } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { emptyLedger, type DoodleLedger, type Judgment } from "@/lib/doodle/types";
import { addCard, noteProgram, recordTrial, seedPrepared } from "@/lib/doodle/ledger";
import { resolveDoodleWorld, roleForNewTrial, type DoodleWorld } from "@/lib/doodle/fold";
import { GATE_INITIAL, reduceGate, type GateEmit, type GateState } from "@/lib/doodle/checkGate";
import { DOODLE_LESSON_ORDER, isDoodleProject } from "@/lib/doodleWorld";
import { ACTIONS, WORLDS, WORLD_INITIAL, applyWorldEvent, isActionId, isWorldId, type WorldState } from "./worlds";
import { BIG, CARD, GHOST, GREEN, INK, MUTED, OFF, Pill, PixelThumb, cardPixels, modelExamples } from "./DoodleBenchKit";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** after a signal: how long the blocks get to open a world / play something */
const EMPTY_MS = 1200;
const NO_PLAY_MS = 1500;

/** `running` is OPTIONAL: the rail (SproutSidebar) mounts this stage without
 *  the panel's run status, the way ArcheryStage and ShootoutStage do. */
type Props = { config: WorldConfig; projectId: string; taskId: string; running?: boolean };

/** One signal and what the blocks did with it. */
type Trace = { label: string; source: GateEmit["source"]; world: string | null; action: string | null; complete: boolean };
type Msg = { tone: "good" | "fix"; text: string } | null;

/** The fold of every doodle lesson's record (the plan, the Tricky List, the model). */
function useDoodleFold(projectId: string): DoodleWorld {
  const projects = useStore((s) => s.projects);
  return useMemo(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(projects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    if (!rows[projectId]) rows[projectId] = emptyLedger(projectId);
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER);
  }, [projects, projectId]);
}

export const WorldStage = forwardRef<MazeStageRef, Props>(function WorldStage({ config, projectId, taskId, running }, ref) {
  const fold = useDoodleFold(projectId);
  const plan = fold.plan;
  // getResult/whyNot are memoised on config, so they read the plan from a ref
  const planRef = useRef(plan);
  planRef.current = plan;
  const [a, b] = config.classes;
  const classOrder = useMemo(() => [a.id, b.id], [a.id, b.id]);
  const classOf = (id: string | null | undefined) => (id === a.id ? a : id === b.id ? b : null);
  const sideOf = (label: string) => (planRef.current ? [planRef.current.a, planRef.current.b].find((s) => s.classId === label) : undefined);

  // ── the scene (state drives the render; refs drive the run) ────────────
  const [world, setWorld] = useState<WorldState>({ ...WORLD_INITIAL });
  const worldRef = useRef<WorldState>(world);
  const setW = (fn: (w: WorldState) => WorldState) => { worldRef.current = fn(worldRef.current); setWorld(worldRef.current); };
  const genRef = useRef(0);
  const [listening, setListening] = useState(false);
  /** a check-mode test just showed this run's rule is empty: "Snap…" is not done */
  const [emptyRule, setEmptyRule] = useState(false);
  /** live: a guess is on screen, waiting for the child's ✅ ❌ 🚫 */
  const [judging, setJudging] = useState(false);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const tracesRef = useRef<Trace[]>([]);
  const openTrace = useRef<Trace | null>(null);
  const caughtRef = useRef(0);
  const [msg, setMsg] = useState<Msg>(null);
  const whyRef = useRef<string | null>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => clearTimers, []);
  const [won, setWon] = useState(false);

  const emo = (label: string) => classOf(label)?.emoji ?? "";
  const need = config.mode === "check" ? (config.labelsNeeded ?? 2) : (config.liveChecks ?? 1);
  const catchesNeeded = config.mode === "live" ? (config.catches ?? 0) : 0;

  /** a traced shape against the plan: null when it does what the plan says */
  const mismatch = (t: Trace): string | null => {
    const side = sideOf(t.label);
    if (!side) return null;
    const pw = WORLDS[side.world], pa = ACTIONS[side.action];
    if (t.world !== side.world) {
      const w = t.world && isWorldId(t.world) ? WORLDS[t.world] : null;
      return `Your plan says ${pw.emoji} ${pw.label}. Your blocks open ${w ? `${w.emoji} ${w.label}` : "nothing"}.`;
    }
    if (t.action !== side.action) {
      const ac = t.action && isActionId(t.action) ? ACTIONS[t.action] : null;
      return `Your plan says ${pa.emoji} ${pa.label}. Your blocks play ${ac ? `${ac.emoji} ${ac.label}` : "nothing"}.`;
    }
    return null;
  };

  const finishTrace = (t: Trace) => {
    const off = config.mode === "check" ? mismatch(t) : null;
    if (off) { whyRef.current = off; setMsg({ tone: "fix", text: off }); return; }
    whyRef.current = null;
    const w = t.world && isWorldId(t.world) ? WORLDS[t.world] : null;
    setMsg({ tone: "good", text: config.mode === "check" ? `✅ Your ${emo(t.label)} blocks work!` : `🎉 Your ${w ? `${w.emoji} ${w.label}` : "world"} moved!` });
  };

  const handlers: StageHandlers = useMemo(() => ({
    openWorld: async (w) => {
      busyRef.current = true; setBusy(true);
      setW((s) => applyWorldEvent(s, { kind: "open", world: w }));
      const t = openTrace.current;
      if (t && isWorldId(w)) t.world = w;
      // a world opened and nothing plays: say what is missing, and do not leave
      // the bench saying "wait" forever (played audit L7-04)
      later(() => {
        if (t && !t.complete && t === openTrace.current) {
          busyRef.current = false; setBusy(false);
          const text = `Add a 🎬 play block under 🌍 open world in ✅ when ${emo(t.label)}.`;
          whyRef.current = text; setMsg({ tone: "fix", text });
        }
      }, NO_PLAY_MS);
      await sleep(500);
    },
    playAction: async (act) => {
      setW((s) => applyWorldEvent(s, { kind: "play", action: act }));
      const t = openTrace.current;
      if (t && isActionId(act) && worldRef.current.playing === act) { t.action = act; t.complete = true; }
      await sleep(isActionId(act) ? ACTIONS[act].ms : 400);
      setW((s) => ({ ...s, playing: null }));
      busyRef.current = false; setBusy(false);
      if (t && t.complete) finishTrace(t);
    },
    // the EVENTS driver: hold the run open until the step's work is done. It
    // used to give up after two minutes (played audit L7-20); now only Stop,
    // a new run or leaving the step ends it.
    awaitChecks: async () => {
      const myGen = genRef.current;
      setListening(true); setEmptyRule(false);
      const enough = () => {
        const done = tracesRef.current.filter((t) => t.complete);
        if (config.mode === "check") return new Set(done.filter((t) => t.source === "codecheck").map((t) => t.label)).size >= need;
        return done.filter((t) => t.source !== "codecheck").length >= need && caughtRef.current >= catchesNeeded;
      };
      while (genRef.current === myGen && !enough()) await sleep(50);
      if (genRef.current === myGen) await sleep(450);
      if (genRef.current === myGen) setListening(false);
    },
    // No-op sprite-stage handlers so a stray block never crashes the worker.
    say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {}, setBackground: async () => {},
    showAnswerButtons: async () => false, bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [config.mode, need, catchesNeeded, classOrder]);

  const result = (): "win" | "running" => {
    const done = tracesRef.current.filter((t) => t.complete);
    if (config.mode === "check") {
      const checks = done.filter((t) => t.source === "codecheck");
      const labels = new Set(checks.map((t) => t.label));
      if (labels.size < need) return "running";
      // each tested shape must do what the plan promises (a child who changed
      // nothing used to pass Lesson 10's "meaningful change" with two ticks)
      for (const label of labels) {
        const last = [...checks].reverse().find((t) => t.label === label)!;
        if (mismatch(last)) return "running";
      }
      return "win";
    }
    return done.filter((t) => t.source !== "codecheck").length >= need && caughtRef.current >= catchesNeeded ? "win" : "running";
  };

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      genRef.current += 1;
      clearTimers();
      setListening(false);
      busyRef.current = false; setBusy(false);
      tracesRef.current = []; openTrace.current = null; caughtRef.current = 0;
      whyRef.current = null; setMsg(null); setWon(false);
      setW(() => ({ ...WORLD_INITIAL }));
    },
    getResult() {
      const r = result();
      if (r === "win") setWon(true);
      return r;
    },
    whyNot() {
      if (whyRef.current) return whyRef.current;
      if (config.mode === "live" && caughtRef.current < catchesNeeded) return "Now catch a wrong guess: tap ❌ or 🚫.";
      return null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers, config.mode, need, catchesNeeded]);

  // once the program stops, nothing more can be traced
  useEffect(() => { if (running === false) setListening(false); }, [running]);

  /** A checked shape leaves the bench: start a trace, then tell the blocks. */
  const emit = useCallback((e: GateEmit) => {
    const t: Trace = { label: e.label, source: e.source, world: null, action: null, complete: false };
    tracesRef.current = [...tracesRef.current, t]; openTrace.current = t;
    setMsg(null);
    setW((s) => applyWorldEvent(s, { kind: "event", label: e.label, source: e.source }));
    window.dispatchEvent(new CustomEvent("doodle:checked", { detail: { label: e.label, source: e.source } }));
    // nothing opened: the rule for this shape is empty (played audit L7-02/L7-13)
    later(() => {
      if (t.world === null && t === openTrace.current) {
        const text = `Your ${emo(e.label)} blocks are empty. Snap 🌍 open world and 🎬 play into ✅ when ${emo(e.label)}.`;
        whyRef.current = text; setMsg({ tone: "fix", text }); setEmptyRule(true);
      }
    }, EMPTY_MS);
    if (projectId) useStore.getState().doodleApply(projectId, (l) => { const r = noteProgram(l, { taskId, stack: e.label === a.id ? "a" : "b", checked: e.source === "codecheck" }); return r.ok ? r.ledger : l; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, taskId, a.id]);

  const onCaught = useCallback(() => {
    caughtRef.current += 1;
    setMsg({ tone: "good", text: "Good catch! You stopped the wrong world." });
  }, []);

  const scene = isWorldId(world.world ?? "") ? WORLDS[world.world!] : null;
  const playing = world.playing ? ACTIONS[world.playing] : null;
  const [artFailed, setArtFailed] = useState<Record<string, boolean>>({});
  const painted = !!(scene && config.art?.[scene.id] && !artFailed[scene.id]);

  // ── "Do this": one next action, lit ──────────────────────────────────────
  const focus = config.focus ?? a.id;
  const testLabels = config.mode === "check" ? (need >= 2 ? [a.id, b.id] : [focus]) : [];
  const steps = config.mode === "check"
    ? [`Snap 🌍 and 🎬 into ✅ when ${emo(focus)}.`, "Press ▶.", `Tap ${testLabels.map((l) => `${emo(l)} test`).join(" and ")}.`]
    : ["Press ▶.", "Draw your shape.", "Is it right? ✅ ❌ 🚫", ...(catchesNeeded ? ["Catch a wrong guess."] : [])];
  // check: the rail cannot see the blocks, so nothing is ticked until ▶ runs
  // them: "Snap…" is lit, then the test. A test that finds the rule empty
  // lights "Snap…" again (it was never really done) until the next ▶. live: ▶, then draw; once the world
  // has moved, the catch (when the step asks for one).
  const liveMsg = config.mode === "live" && msg ? msg : null;
  const liveDone = tracesRef.current.filter((t) => t.complete && t.source !== "codecheck").length;
  const current = won ? steps.length
    : config.mode === "check" ? (listening && !emptyRule ? 2 : 0)
    : !listening ? 0
    : judging ? 2
    : liveDone >= need && caughtRef.current < catchesNeeded ? 3 : 1;

  return (
    <div className="w-full h-full flex flex-col" style={{ minHeight: 0, background: "#f7f3ff" }} data-world={world.world ?? ""} data-anim={world.playing ?? ""} data-listening={listening ? "1" : "0"} data-busy={busy ? "1" : "0"}>
      <style>{KEYFRAMES}</style>
      {/* ── the world, big, always ── */}
      <div data-testid="world-scene" style={{ position: "relative", flex: "0 0 auto", height: config.mode === "live" ? "clamp(120px, 20vh, 220px)" : "clamp(170px, 33vh, 300px)", background: scene ? `linear-gradient(180deg, ${scene.sky[0]}, ${scene.sky[1]})` : "linear-gradient(180deg, #ede9fe, #ddd6fe)", overflow: "hidden" }}>
        {painted && <img src={config.art![scene!.id]} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} onError={() => setArtFailed((m) => ({ ...m, [scene!.id]: true }))} />}
        {scene ? (
          <>
            {!painted && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "22%", background: scene.ground }} />}
            {!painted && scene.props.map((p, i) => <div key={i} aria-hidden style={{ position: "absolute", left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%,-50%)", fontSize: `${(p.size ?? 1) * 40}px` }}>{p.emoji}</div>)}
            {playing && <div aria-hidden style={{ position: "absolute", left: "50%", top: "50%", fontSize: 64, animation: `${playing.anim} ${playing.ms}ms ease-in-out both` }}>{playing.emoji}</div>}
            <div style={{ position: "absolute", left: 10, top: 8 }}><Pill tone="#1e1b4b" bg="rgba(255,255,255,.9)">{scene.emoji} {scene.label}</Pill></div>
          </>
        ) : (
          <PlanPicture plan={plan} art={config.art} classOf={classOf} focus={config.mode === "check" ? focus : null} />
        )}
        {/* live: the message sits ON the world it is about, so the board below
            never grows past the tablet rail's fold when it appears */}
        {liveMsg ? <div role="status" data-testid="world-msg" style={{ ...CARD, fontWeight: 900, color: liveMsg.tone === "good" ? "#065f46" : "#9a3412", background: liveMsg.tone === "good" ? "#ecfdf5" : "#fff7ed", borderColor: liveMsg.tone === "good" ? "#6ee7b7" : "#fdba74", position: "absolute", left: 8, right: 8, bottom: 8, padding: "6px 10px", fontSize: 14 }}>{liveMsg.text}</div> : (
          <div style={{ position: "absolute", right: 10, bottom: 8 }}>
            <Pill tone={listening ? "#065f46" : "#4c1d95"} bg={listening ? "rgba(209,250,229,.95)" : "rgba(243,236,255,.95)"}>{listening ? "👂 Listening" : "Press ▶ to start"}</Pill>
          </div>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
        {/* ── do this ── */}
        {/* ONE next action (the audit's fix): the steps as dots, the current one in words */}
        <div style={{ ...CARD, padding: "8px 10px", display: "flex", alignItems: "center", gap: 10 }} data-testid="world-steps" data-current={current}>
          <div className="flex" style={{ gap: 4, flex: "none" }} aria-hidden>
            {steps.map((_, i) => (
              <span key={i} style={{ width: 22, height: 22, borderRadius: 999, display: "inline-grid", placeItems: "center", fontSize: 12, fontWeight: 900, color: "#fff", background: i < current ? "#10b981" : i === current ? "#7c3aed" : "#d8cff3" }}>{i < current ? "✓" : i + 1}</span>
            ))}
          </div>
          <span style={{ fontWeight: 900, fontSize: 16, color: current >= steps.length ? "#065f46" : INK }}>{current >= steps.length ? "🎉 Done!" : steps[current]}</span>
        </div>
        {msg && !liveMsg && <div role="status" data-testid="world-msg" style={{ ...CARD, padding: "8px 10px", fontWeight: 900, fontSize: 15, color: msg.tone === "good" ? "#065f46" : "#9a3412", background: msg.tone === "good" ? "#ecfdf5" : "#fff7ed", borderColor: msg.tone === "good" ? "#6ee7b7" : "#fdba74" }}>{msg.text}</div>}
        {config.mode === "check"
          ? <TestButtons labels={testLabels} classOf={classOf} listening={listening} busy={busy} emit={emit} setMsg={setMsg} />
          : <LiveBench config={config} projectId={projectId} taskId={taskId} fold={fold} classOrder={classOrder} classOf={classOf} listening={listening} busy={busy} emit={emit} onCaught={onCaught} setMsg={setMsg} onJudging={setJudging} />}
      </div>
    </div>
  );
});

/* ── the plan as pictures (before any world opens) ────────────────────── */
function PlanPicture({ plan, art, classOf, focus }: { plan: DoodleWorld["plan"]; art?: Record<string, string>; classOf: (id: string) => WorldConfig["classes"][number] | null; focus: string | null }) {
  if (!plan) return <div className="w-full h-full grid place-items-center" style={{ fontWeight: 900, color: "#4c1d95" }}>🌍 Pick your worlds first.</div>;
  return (
    <div className="w-full h-full flex items-stretch justify-center" style={{ gap: 10, padding: "12px 12px 36px" }} data-testid="world-plan">
      {[plan.a, plan.b].map((side) => {
        const w = WORLDS[side.world], ac = ACTIONS[side.action];
        const dim = focus && focus !== side.classId;
        return (
          <div key={side.classId} style={{ flex: 1, maxWidth: 220, borderRadius: 14, overflow: "hidden", position: "relative", border: `3px solid ${focus === side.classId ? "#7c3aed" : "#fff"}`, opacity: dim ? 0.55 : 1, background: `linear-gradient(180deg, ${w.sky[0]}, ${w.sky[1]})` }}>
            {art?.[w.id] && <img src={art[w.id]} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
            <div style={{ position: "absolute", left: 8, top: 8 }}><Pill tone="#1e1b4b" bg="rgba(255,255,255,.92)"><span style={{ fontSize: 18 }}>{classOf(side.classId)?.emoji}</span> → {w.emoji} {w.label}</Pill></div>
            <div aria-hidden style={{ position: "absolute", left: "50%", top: "58%", transform: "translate(-50%,-50%)", fontSize: 44 }}>{ac.emoji}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ── check steps: the test buttons ────────────────────────────────────── */
function TestButtons({ labels, classOf, listening, busy, emit, setMsg }: {
  labels: string[]; classOf: (id: string) => WorldConfig["classes"][number] | null;
  listening: boolean; busy: boolean; emit: (e: GateEmit) => void; setMsg: (m: Msg) => void;
}) {
  const test = (label: string) => {
    const r = reduceGate({ ...GATE_INITIAL, listening, busy }, { type: "codecheck", label });
    if (r.emit) emit(r.emit);
    else setMsg({ tone: "fix", text: r.blocked === "busy" ? "Wait for the world to finish." : "Press ▶ first." });
  };
  return (
    <div className="flex flex-wrap gap-2">
      {labels.map((l) => (
        <button key={l} type="button" data-testid={`codecheck-${l}`} style={{ ...(listening ? BIG : GHOST), fontSize: 18, minHeight: 56, ...(busy ? OFF : {}) }} onClick={() => test(l)}>
          {classOf(l)?.emoji} test
        </button>
      ))}
    </div>
  );
}

/* ── live steps: draw → Guess → ✅ / ❌ / 🚫 ───────────────────────────── */
function LiveBench({ config, projectId, taskId, fold, classOrder, classOf, listening, busy, emit, onCaught, setMsg, onJudging }: {
  config: WorldConfig; projectId: string; taskId: string; fold: DoodleWorld; classOrder: string[];
  classOf: (id: string | null | undefined) => WorldConfig["classes"][number] | null;
  listening: boolean; busy: boolean; emit: (e: GateEmit) => void; onCaught: () => void; setMsg: (m: Msg) => void; onJudging: (judging: boolean) => void;
}) {
  const examples = useMemo(() => modelExamples(fold), [fold]);
  const model = fold.currentModel;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  // the rail's "Do this" line follows the bench: "Is it right?" while a guess waits
  useEffect(() => { onJudging(!!verdict); }, [verdict, onJudging]);
  const [gate, setGate] = useState<GateState>(GATE_INITIAL);
  const [hint, setHint] = useState<string | null>(null);
  // a guest's drawing (a friend's turn) is recorded as theirs, not the child's
  const [guestDrawing, setGuestDrawing] = useState(false);
  useEffect(() => { setGate((g) => reduceGate(g, { type: "listening", on: listening }).state); }, [listening]);
  useEffect(() => { setGate((g) => reduceGate(g, { type: "busy", on: busy }).state); }, [busy]);

  // a picked card instead of a hand drawing: from the child's Tricky List (its
  // truth is known), or the visitor's sheet
  type Picked = { id: string; pixels: Float32Array; truth?: string | null; visitor?: true };
  const [picked, setPicked] = useState<Picked | null>(null);
  const tricky = useMemo(() => fold.tricky.filter((e) => e.owner === "mine" && e.status !== "fixed").slice(0, 4).flatMap((e) => {
    const c = fold.cards.get(e.cardId); const px = c ? cardPixels(c) : null;
    return c && px ? [{ id: e.id, pixels: px, truth: c.intendedClassId }] : [];
  }), [fold]);
  const visitor = useMemo(() => (config.visitorPack ? getPack(config.visitorPack)?.cards ?? [] : []).map((c) => ({ id: c.id, pixels: rasterize(c.doodle), visitor: true as const })), [config.visitorPack]);
  const drawn = useMemo(() => strokesToPixels(strokes), [strokes]);
  const pixels = picked?.pixels ?? drawn;
  const blank = !picked && (strokes.length === 0 || isBlank(drawn));
  // What the child says they drew, asked AFTER Guess and BEFORE the AI's answer
  // shows: a class id, null = something else, undefined = not asked yet. It is
  // the truth the gate checks ❌/✅/🚫 against. Without it a ❌ on a RIGHT guess
  // was praised as a catch and saved the drawing as the other shape. A Tricky
  // List card already knows its truth, so it is never asked.
  const [declared, setDeclared] = useState<string | null | undefined>(undefined);
  const needDeclare = !!verdict && !(picked && "truth" in picked) && declared === undefined;
  const clear = () => { setVerdict(null); setHint(null); setDeclared(undefined); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); };

  const guess = () => {
    if (!model || examples.length === 0 || blank) return;
    const v = classify(examples, classOrder, pixels, 1);
    if (!v) return;
    setVerdict(v); setHint(null); setMsg(null);
    setGate((g) => reduceGate(g, { type: "guessed", id: `${taskId}:${Date.now()}`, label: v.classId }).state);
  };
  const judge = (kind: "use" | "reject" | "neither") => {
    if (!verdict || !model || needDeclare) return;
    const truth = picked && "truth" in picked ? picked.truth : declared;
    const r = kind === "use" ? reduceGate(gate, { type: "confirm-use", truth }) : kind === "reject" ? reduceGate(gate, { type: "reject", truth }) : reduceGate(gate, { type: "neither", truth });
    if (r.blocked === "incorrect-judgment") {
      setHint("Look at the drawing. Check again.");
      return;
    }
    setGate(r.state);
    if (!r.judgment) return;
    // ❌ "it's wrong" must still say what it IS, or the record refuses it (a
    // "not what I drew" trial carries its correction). A Tricky List card's
    // truth is known; for a hand drawing in a two-shape world, ❌ means the
    // other shape (something that is neither shape is 🚫). A known "neither"
    // card (a cloud) caught with ❌ is recorded as Neither.
    let judgment: Judgment = r.judgment.outcome;
    let corrected: string | null = null;
    if (kind === "reject") {
      const truth = picked && "truth" in picked ? picked.truth : declared !== undefined ? declared : classOrder.find((c) => c !== verdict.classId);
      if (truth == null) judgment = "neither";
      else corrected = truth;
    }
    const intended = judgment === "matches" ? verdict.classId : corrected;
    const source = guestDrawing || picked?.visitor ? "teacher-guest" : "child";
    useStore.getState().doodleApply(projectId, (l) => {
      const c = addCard(l, { source, drawnAs: intended ? "test" : "outside", intendedClassId: intended, b64: packPixels(pixels) });
      if (!c.ok) return l;
      const card = c.ledger.cards.find((x) => x.id === c.id)!;
      const t = recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected, role: roleForNewTrial(fold, card, classOrder, inputHash(pixels)), taskId });
      return t.ok ? t.ledger : c.ledger;
    });
    if (r.emit) emit(r.emit);
    else if (kind !== "use") { if (listening) onCaught(); else setMsg({ tone: "fix", text: "Press ▶ first. Then catch it again." }); }
    else if (r.blocked === "not-listening") setMsg({ tone: "fix", text: "Press ▶ first." });
    else if (r.blocked === "busy") setMsg({ tone: "fix", text: "Wait for the world to finish." });
    setStrokes([]); setVerdict(null); setPicked(null); setHint(null); setDeclared(undefined);
  };
  const got = classOf(verdict?.classId);
  // on a tablet the answer buttons land below the rail's fold: bring them in
  const verdictRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (verdict) verdictRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [verdict]);

  if (!model || examples.length === 0) return <div style={{ ...CARD, display: "grid", gap: 12 }} data-testid="doodle-catch-up">
    <p>No AI yet. Try Concy’s practice AI.</p>
    <button type="button" style={BIG} data-testid="doodle-use-practice" onClick={() => {
      const pack = getPack("doodle-practice");
      if (pack) useStore.getState().doodleApply(projectId, (ledger) => {
        const result = seedPrepared(ledger, pack, classOrder);
        return result.ok ? result.ledger : ledger;
      });
    }}>Use Concy’s practice AI</button>
  </div>;
  const cardRow = (title: string, cards: Picked[], testId: string) => cards.length > 0 && (
    <div className="flex flex-col gap-1" data-testid={testId}>
      <span style={{ fontWeight: 800, fontSize: 12.5, color: MUTED }}>{title}</span>
      <div className="flex flex-wrap gap-2">
        {cards.map((c) => (
          <button key={c.id} type="button" aria-label={`Use this drawing`} data-testid={`${testId}-card`}
            onClick={() => { setStrokes([]); clear(); setPicked(c); if (c.visitor) setGuestDrawing(true); }}
            style={{ padding: 2, borderRadius: 12, border: `3px solid ${picked?.id === c.id ? "#7c3aed" : "#e6dff5"}`, background: "#fff", cursor: "pointer" }}>
            <PixelThumb pixels={c.pixels} size={40} />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
      <div className="flex flex-col gap-2">
        {config.guest && (
          <div className="flex items-center" style={{ gap: 6 }}>
            <span style={{ fontWeight: 800, fontSize: 12.5, color: MUTED }}>Who is drawing?</span>
            {([["me", false], ["my friend", true]] as const).map(([label, isGuest]) => (
              <button key={label} type="button" onClick={() => setGuestDrawing(isGuest)} aria-pressed={guestDrawing === isGuest}
                style={{ minHeight: 30, padding: "0 12px", borderRadius: 999, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 12.5, color: guestDrawing === isGuest ? "#fff" : "#4c1d95", background: guestDrawing === isGuest ? "#7c3aed" : "#f3ecff" }}>{label}</button>
            ))}
          </div>
        )}
        {picked ? (
          <div className="flex flex-col items-center gap-1" style={{ width: verdict ? 96 : 150 }}>
            <PixelThumb pixels={picked.pixels} size={verdict ? 96 : 120} ring="#7c3aed" />
            {!verdict && <button type="button" data-testid="doodle-guess" style={{ ...BIG, minHeight: 44 }} onClick={guess}>🔍 Guess</button>}
            {!verdict && <button type="button" style={{ ...GHOST, minHeight: 32, fontSize: 13 }} onClick={() => { setPicked(null); clear(); }}>✏️ Draw instead</button>}
          </div>
        ) : verdict ? (
          // judging: the drawing as a picture beside the answer, so the whole
          // check fits the tablet rail without scrolling (a new line would
          // clear the guess anyway)
          <PixelThumb pixels={drawn} size={96} ring="#7c3aed" />
        ) : (
          <>
            {/* Undo, Clear and Guess in one column beside the pad: in the 300px
                tablet rail a row of them wrapped to two rows and pushed the
                Tricky List picks below the fold. */}
            <div className="flex items-start" style={{ gap: 8 }}>
              <DrawPad strokes={strokes} onChange={(st) => setStrokes(st)} onStrokeStart={clear} label="Draw one of your shapes" size={130} testId="doodle-test-pad" />
              <div className="flex flex-col" style={{ gap: 8 }}>
                <DrawPadControls vertical strokes={strokes} onChange={(s) => { setStrokes(s); clear(); }} />
                {!verdict && <button type="button" data-testid="doodle-guess" style={{ ...BIG, minHeight: 44, padding: "0 12px", whiteSpace: "nowrap", ...(blank ? OFF : {}) }} disabled={blank} onClick={guess}>🔍 Guess</button>}
              </div>
            </div>
          </>
        )}
      </div>
      <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: verdict ? 0 : 190 }}>
        {!verdict ? (
          <>
            {cardRow("Or use one from your Tricky List:", tricky, "world-tricky")}
            {cardRow("Or a drawing a visitor made:", visitor, "world-visitor")}
          </>
        ) : (
          needDeclare ? (
          <div ref={verdictRef} className="flex flex-col gap-2" data-testid="doodle-declare">
            <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>What did you draw?</div>
            <div className="flex flex-col gap-2">
              <button type="button" data-testid="world-declare-a" style={GHOST} onClick={() => setDeclared(classOrder[0])}>{classOf(classOrder[0])?.emoji} {classOf(classOrder[0])?.label}</button>
              <button type="button" data-testid="world-declare-b" style={GHOST} onClick={() => setDeclared(classOrder[1])}>{classOf(classOrder[1])?.emoji} {classOf(classOrder[1])?.label}</button>
              <button type="button" data-testid="world-declare-outside" style={GHOST} onClick={() => setDeclared(null)}>✨ Something else</button>
            </div>
          </div>
          ) : (
          <div ref={verdictRef} className="flex flex-col gap-2" data-testid="doodle-verdict">
            <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>{model.source === "prepared" ? "Concy’s practice AI" : "Your AI"} says: {got?.emoji} {got?.label}</div>
            {/* the look-again hint takes the question's place, so the three
                answers never get pushed below the tablet fold */}
            {hint
              ? <div role="status" data-testid="doodle-look-again" style={{ fontWeight: 800, fontSize: 14, color: "#9a3412" }}>{hint}</div>
              : <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>Is it right?</div>}
            <div className="flex flex-col gap-2">
              <button type="button" data-testid="world-yes" style={GREEN} onClick={() => judge("use")}>✅ Yes</button>
              <button type="button" data-testid="world-no" style={GHOST} onClick={() => judge("reject")}>❌ No</button>
              <button type="button" data-testid="world-neither" style={GHOST} onClick={() => judge("neither")}>🚫 Neither</button>
            </div>
          </div>
          )
        )}
      </div>
    </div>
  );
}

const KEYFRAMES = `
@keyframes world-swim { from { transform: translate(-160%, -50%); } to { transform: translate(90%, -60%); } }
@keyframes world-rise { from { transform: translate(-50%, 80%); opacity: .6; } to { transform: translate(-50%, -140%); opacity: 1; } }
@keyframes world-launch { from { transform: translate(-50%, 60%); } to { transform: translate(-30%, -220%); } }
@keyframes world-twinkle { 0%,100% { transform: translate(-50%,-80%) scale(1); opacity:.4 } 50% { transform: translate(-50%,-80%) scale(1.6); opacity:1 } }
@keyframes world-bloom { from { transform: translate(-50%, 20%) scale(.2); } to { transform: translate(-50%, -10%) scale(1.3); } }
@keyframes world-flutter { 0% { transform: translate(-150%, 0%) } 25% { transform: translate(-60%, -70%) } 50% { transform: translate(20%, -20%) } 75% { transform: translate(80%, -90%) } 100% { transform: translate(140%, -30%) } }
@keyframes world-wave { 0%,100% { transform: translate(-50%,-120%) rotate(-8deg) } 50% { transform: translate(-50%,-120%) rotate(8deg) } }
@keyframes world-open { from { transform: translate(-50%,-30%) scaleX(1) } to { transform: translate(-50%,-30%) scaleX(.15) } }
@keyframes world-swing { 0%,100% { transform: translate(-50%,-60%) rotate(-25deg) } 50% { transform: translate(-50%,-60%) rotate(25deg) } }
@keyframes world-rustle { 0%,100% { transform: translate(-50%,-50%) rotate(-6deg) } 50% { transform: translate(-50%,-50%) rotate(6deg) } }
@keyframes world-fall { from { transform: translate(-50%, -160%); } to { transform: translate(-50%, 90%); } }
@keyframes world-waddle { 0%,100% { transform: translate(-90%,-30%) rotate(-6deg) } 50% { transform: translate(40%,-30%) rotate(6deg) } }
`;
