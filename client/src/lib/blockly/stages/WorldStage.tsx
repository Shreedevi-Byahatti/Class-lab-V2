/**
 * WorldStage — Teach the Machine Lessons 7–10, the child's Doodle Worlds.
 *
 *   ┌──────────────── scene ────────────────┐   the world the program opened
 *   │  (gradient + emoji props, animations) │   and the action it played
 *   ├──────────── the check bench ──────────┤
 *   │ test pad → Guess → Use / Not what I   │   a PERSON confirms; only then
 *   │ drew / Neither  ·  Check my code ⭕ 🔺 │   does the program hear it
 *   └───────────────────────────────────────┘
 *
 * Contract with the worker (StageHandlers): `openWorld`, `playAction` and the
 * EVENTS driver `awaitChecks`, which holds the run open while signals arrive
 * (the archery `aimRound` shape). A confirmed label leaves the bench as a
 * window event `doodle:checked`; AppLabPanel routes it into the running
 * program as `checked:<id>`. Neither emits nothing; the world is untouched.
 *
 * Truth rules: no model on Check My Code (badged as a code check); a code
 * check never counts as a live prediction; `getResult` wins in `check` mode
 * when BOTH labels were traced end to end by code checks, and in `live` mode
 * when a live (model/human) confirmation was traced end to end.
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
import { addCard, noteProgram, recordTrial } from "@/lib/doodle/ledger";
import { resolveDoodleWorld, roleForNewTrial, type DoodleWorld } from "@/lib/doodle/fold";
import { GATE_INITIAL, reduceGate, type GateEmit, type GateState } from "@/lib/doodle/checkGate";
import { DOODLE_LESSON_ORDER, isDoodleProject } from "@/lib/doodleWorld";
import { ACTIONS, WORLDS, WORLD_INITIAL, applyWorldEvent, isActionId, isWorldId, type WorldState } from "./worlds";
import { BIG, CARD, GHOST, GREEN, INK, MUTED, OFF, Pill, PixelThumb, cardPixels, modelExamples } from "./DoodleBenchKit";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `running` is OPTIONAL: it only labels the listening pill and clears listening
 *  on stop, which reset() already does. Leaving it out lets this stage mount in
 *  the right rail the way ArcheryStage and ShootoutStage do, where the panel's
 *  run status is not in scope. */
type Props = { config: WorldConfig; projectId: string; taskId: string; running?: boolean };

/** One traced signal: event → world → action, with its source. */
type Trace = { label: string; source: GateEmit["source"]; world: string | null; action: string | null; complete: boolean };

export const WorldStage = forwardRef<MazeStageRef, Props>(function WorldStage({ config, projectId, taskId, running }, ref) {
  // getResult is memoised on config, so it cannot close over state. Keep the
  // child's saved plan in a ref it can read at call time.
  const allProjects = useStore((s) => s.projects);
  const savedPlan = useMemo<DoodleWorld["plan"]>(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(allProjects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER).plan;
  }, [allProjects]);
  const planRef = useRef<DoodleWorld["plan"]>(null);
  planRef.current = savedPlan;
  const [a, b] = config.classes;
  const classOrder = useMemo(() => [a.id, b.id], [a.id, b.id]);
  const classOf = (id: string | null | undefined) => (id === a.id ? a : id === b.id ? b : null);

  // ── the scene (state drives the render; refs drive the run) ────────────
  const [world, setWorld] = useState<WorldState>({ ...WORLD_INITIAL });
  const worldRef = useRef<WorldState>(world);
  const setW = (fn: (w: WorldState) => WorldState) => { worldRef.current = fn(worldRef.current); setWorld(worldRef.current); };
  const genRef = useRef(0);
  const listeningRef = useRef(false);
  const [listening, setListening] = useState(false);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const tracesRef = useRef<Trace[]>([]);
  const [traces, setTraces] = useState<Trace[]>([]);
  const openTrace = useRef<Trace | null>(null);

  const handlers: StageHandlers = useMemo(() => ({
    openWorld: async (w) => {
      busyRef.current = true; setBusy(true);
      setW((s) => applyWorldEvent(s, { kind: "open", world: w }));
      if (openTrace.current && isWorldId(w)) openTrace.current.world = w;
      await sleep(500);
    },
    playAction: async (act) => {
      setW((s) => applyWorldEvent(s, { kind: "play", action: act }));
      if (openTrace.current && isActionId(act) && worldRef.current.playing === act) {
        openTrace.current.action = act;
        openTrace.current.complete = true;
      }
      await sleep(isActionId(act) ? ACTIONS[act].ms : 400);
      setW((s) => ({ ...s, playing: null }));
      busyRef.current = false; setBusy(false);
      setTraces([...tracesRef.current]);
    },
    // the EVENTS driver: hold the run open until enough signals were traced
    awaitChecks: async () => {
      const myGen = genRef.current;
      listeningRef.current = true; setListening(true);
      const need = config.mode === "check" ? (config.labelsNeeded ?? 2) : (config.liveChecks ?? 1);
      const enough = () => {
        const done = tracesRef.current.filter((t) => t.complete);
        if (config.mode === "check") return new Set(done.filter((t) => t.source === "codecheck").map((t) => t.label)).size >= need;
        return done.filter((t) => t.source !== "codecheck").length >= need;
      };
      for (let guard = 0; guard < 2400 && genRef.current === myGen; guard++) {
        if (enough()) break;
        await sleep(50);
      }
      if (genRef.current === myGen) await sleep(450);
      if (genRef.current === myGen) { listeningRef.current = false; setListening(false); }
    },
    // No-op sprite-stage handlers so a stray block never crashes the worker.
    say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {}, setBackground: async () => {},
    showAnswerButtons: async () => false, bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
  }), [config.mode, config.liveChecks, config.labelsNeeded, classOrder]);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      genRef.current += 1;
      listeningRef.current = false; setListening(false);
      busyRef.current = false; setBusy(false);
      tracesRef.current = []; setTraces([]); openTrace.current = null;
      setW(() => ({ ...WORLD_INITIAL }));
    },
    getResult() {
      const done = tracesRef.current.filter((t) => t.complete);
      if (config.mode === "check") {
        const checks = done.filter((t) => t.source === "codecheck");
        if (new Set(checks.map((t) => t.label)).size < (config.labelsNeeded ?? 2)) return "running";
        // The lesson copy says a code check "proves the mapping". It did not: it
        // only proved that two hats fired, so a child who changed NOTHING passed
        // Lesson 10's "meaningful functional change" with two green checks.
        // When the child has a saved plan, each traced stack must actually match
        // the world and action that plan promises.
        const plan = planRef.current;
        if (plan) {
          for (const side of [plan.a, plan.b]) {
            const t = checks.find((x) => x.label === side.classId);
            if (!t) continue; // that label was not required by labelsNeeded
            if (t.world !== side.world || t.action !== side.action) return "running";
          }
        }
        return "win";
      }
      return done.filter((t) => t.source !== "codecheck").length >= (config.liveChecks ?? 1) ? "win" : "running";
    },
  }), [handlers, config.mode, config.labelsNeeded, config.liveChecks]);

  // once the program stops listening, nothing more can be traced
  useEffect(() => { if (running === false) { listeningRef.current = false; setListening(false); } }, [running]);

  /** A signal leaves the bench: start a trace, then tell the program. */
  const emit = useCallback((e: GateEmit) => {
    const t: Trace = { label: e.label, source: e.source, world: null, action: null, complete: false };
    tracesRef.current = [...tracesRef.current, t]; openTrace.current = t; setTraces([...tracesRef.current]);
    setW((s) => applyWorldEvent(s, { kind: "event", label: e.label, source: e.source }));
    window.dispatchEvent(new CustomEvent("doodle:checked", { detail: { label: e.label, source: e.source } }));
    if (projectId) useStore.getState().doodleApply(projectId, (l) => { const r = noteProgram(l, { taskId, stack: e.label === a.id ? "a" : "b", checked: e.source === "codecheck" }); return r.ok ? r.ledger : l; });
  }, [projectId, taskId, a.id]);

  const scene = isWorldId(world.world ?? "") ? WORLDS[world.world!] : null;
  const playing = world.playing ? ACTIONS[world.playing] : null;
  // a world whose painting failed to load falls back to the emoji scene
  const [artFailed, setArtFailed] = useState<Record<string, boolean>>({});
  const painted = !!(scene && config.art?.[scene.id] && !artFailed[scene.id]);

  return (
    <div className="w-full h-full flex flex-col" style={{ minHeight: 0 }} data-world={world.world ?? ""} data-anim={world.playing ?? ""} data-listening={listening ? "1" : "0"} data-busy={busy ? "1" : "0"}>
      <style>{KEYFRAMES}</style>
      {/* ── scene ── */}
      {/* The scene reserved 46% of the rail even with NOTHING in it, and filled
          that space by repeating the instruction: the step already says "Press
          ▶ GO", the empty state said "Press ▶ GO, then a checked drawing opens
          one", and an absolutely-positioned pill said "▶ GO first" on top of it.
          Three sentences, one message, and the drawing pad pushed below the fold.
          With no world open this is now a slim bar carrying the live status and
          nothing else; it grows into the full scene the moment one opens. */}
      <div style={{ position: "relative", flex: scene ? "0 0 46%" : "0 0 auto", minHeight: scene ? 180 : 0, background: scene ? `linear-gradient(180deg, ${scene.sky[0]}, ${scene.sky[1]})` : "linear-gradient(180deg, #ede9fe, #ddd6fe)", overflow: "hidden" }}>
        {painted && <img src={config.art![scene!.id]} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} onError={() => setArtFailed((m) => ({ ...m, [scene!.id]: true }))} />}
        {scene ? (
          <>
            {/* A painted world already has its ground and scenery; the flat band
                and emoji props are the fallback for a world with no art. The
                action below still plays on top, in both. */}
            {!painted && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "22%", background: scene.ground }} />}
            {!painted && scene.props.map((p, i) => <div key={i} aria-hidden style={{ position: "absolute", left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%,-50%)", fontSize: `${(p.size ?? 1) * 40}px` }}>{p.emoji}</div>)}
            {playing && <div aria-hidden style={{ position: "absolute", left: "50%", top: "50%", fontSize: 64, animation: `${playing.anim} ${playing.ms}ms ease-in-out both` }}>{playing.emoji}</div>}
            <div style={{ position: "absolute", left: 10, top: 8 }}><Pill tone="#1e1b4b" bg="rgba(255,255,255,.85)">{scene.emoji} {scene.label}</Pill></div>
          </>
        ) : (
          <div className="w-full flex items-center justify-center" style={{ gap: 8, padding: "10px 12px", color: "#4c1d95", fontWeight: 800, fontSize: 13 }}>
            <span aria-hidden style={{ fontSize: 18 }}>🌍</span>
            <span>{listening ? "Listening. Draw, and check the guess." : running ? "Starting…" : "No world open yet."}</span>
          </div>
        )}
        {world.note && <div role="status" style={{ position: "absolute", right: 10, top: 8 }}><Pill tone="#9a3412" bg="rgba(255,237,213,.95)">{world.note}</Pill></div>}
        {scene && (
          <div style={{ position: "absolute", right: 10, bottom: 8 }}>
            <Pill tone={listening ? "#065f46" : "#6b7280"} bg={listening ? "rgba(209,250,229,.95)" : "rgba(243,244,246,.95)"}>{listening ? "👂 listening" : running ? "…" : "▶ GO first"}</Pill>
          </div>
        )}
      </div>
      {/* ── bench ── */}
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: 10, background: "#f7f3ff" }}>
        <CheckBench config={config} projectId={projectId} taskId={taskId} classOrder={classOrder} classOf={classOf} listening={listening} busy={busy} emit={emit} traces={traces} plan={savedPlan} />
      </div>
    </div>
  );
});

/* ── the check bench: pad → guess → gate; Check My Code; the trace strip ── */
function CheckBench({ config, projectId, taskId, classOrder, classOf, listening, busy, emit, traces, plan }: {
  config: WorldConfig; projectId: string; taskId: string; classOrder: string[];
  classOf: (id: string | null | undefined) => WorldConfig["classes"][number] | null;
  listening: boolean; busy: boolean; emit: (e: GateEmit) => void; traces: Trace[];
  plan: DoodleWorld["plan"];
}) {
  const [a, b] = config.classes;
  const projects = useStore((s) => s.projects);
  const ledger: DoodleLedger = projects[projectId]?.doodle ?? emptyLedger(projectId);
  const world = useMemo(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(projects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    rows[projectId] = ledger;
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER);
  }, [projects, projectId, ledger]);
  const examples = useMemo(() => modelExamples(world), [world]);
  const model = world.currentModel;

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [relabel, setRelabel] = useState(false);
  // WHO drew this one. `CardSource` has carried "teacher-guest" since the ledger
  // was written and `roleForNewTrial` already returns "guest" for it, but nothing
  // ever WROTE it: every drawing on this bench was recorded as the child's own.
  // So in Lessons 8-10, where the whole point is that somebody else tries the
  // exhibit, the guest's drawings went into the child's record and inflated the
  // count on their Lesson 9 exhibit page.
  const [guestDrawing, setGuestDrawing] = useState(false);
  const [gate, setGate] = useState<GateState>(GATE_INITIAL);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => { setGate((g) => reduceGate(g, { type: "listening", on: listening }).state); }, [listening]);
  useEffect(() => { setGate((g) => reduceGate(g, { type: "busy", on: busy }).state); }, [busy]);
  // A drawing on this bench can now come from two places: the child's hand, or
  // the visitor's sheet — a pack of drawings made by somebody else. The gate,
  // the guess and the ledger path below are identical for both; only the SOURCE
  // differs, and `guestDrawing` already records that truthfully.
  const [visitorCard, setVisitorCard] = useState<string | null>(null);
  const visitorPixels = useMemo(() => {
    if (!visitorCard || !config.visitorPack) return null;
    const card = getPack(config.visitorPack)?.cards.find((c) => c.id === visitorCard);
    return card ? rasterize(card.doodle) : null;
  }, [visitorCard, config.visitorPack]);
  const drawnPixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const pixels = visitorPixels ?? drawnPixels;
  const blank = visitorPixels ? false : (strokes.length === 0 || isBlank(drawnPixels));

  const guess = () => {
    if (!model || examples.length === 0) { setNote("Your picture learner is not taught yet."); return; }
    if (blank) { setNote("Add a drawing first."); return; }
    const v = classify(examples, classOrder, pixels, 1);
    if (!v) { setNote("The picture tool gave no result this time."); return; }
    setVerdict(v); setRelabel(false); setNote(null);
    setGate((g) => reduceGate(g, { type: "guessed", id: `${taskId}:${Date.now()}`, label: v.classId }).state);
  };
  const judge = (kind: "use" | "relabel" | "neither", label?: string) => {
    if (!verdict || !model) return;
    const r = kind === "use" ? reduceGate(gate, { type: "confirm-use" }) : kind === "relabel" ? reduceGate(gate, { type: "confirm-relabel", label: label! }) : reduceGate(gate, { type: "neither" });
    setGate(r.state);
    if (!r.judgment) return;
    const judgment: Judgment = r.judgment.outcome;
    const intended = judgment === "matches" ? verdict.classId : judgment === "not-what-i-drew" ? label! : null;
    useStore.getState().doodleApply(projectId, (l) => {
      const c = addCard(l, { source: guestDrawing ? "teacher-guest" : "child", drawnAs: intended ? "test" : "outside", intendedClassId: intended, b64: packPixels(pixels) });
      if (!c.ok) return l;
      const card = c.ledger.cards.find((x) => x.id === c.id)!;
      const t = recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected: label ?? null, role: roleForNewTrial(world, card, classOrder, inputHash(pixels)), taskId });
      return t.ok ? t.ledger : c.ledger;
    });
    if (r.emit) emit(r.emit);
    else if (r.blocked === "not-listening") setNote("Press ▶ GO first, so your code can hear the checked drawing.");
    else if (kind === "neither") setNote("No signal sent. Try one of the two supported drawings.");
    setStrokes([]); setVerdict(null); setVisitorCard(null);
  };
  const codecheck = (label: string) => {
    const r = reduceGate(gate, { type: "codecheck", label });
    if (r.emit) { emit(r.emit); setNote(null); }
    else setNote(r.blocked === "busy" ? "Wait for the world to finish." : "Press ▶ GO first, so your code can hear the test.");
  };
  const got = classOf(verdict?.classId);
  const nearest = verdict?.nearestId ? world.cards.get(verdict.nearestId) : undefined;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-3 flex-wrap items-start">
        {config.mode === "live" && (
          <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap", flex: 1 }}>
            <div className="flex flex-col gap-2">
              <div style={{ fontWeight: 900, fontSize: 14, color: INK }}>✏️ Draw one of your two shapes</div>
              {config.mode === "live" && (
                <div className="flex items-center" style={{ gap: 6, marginBottom: 6 }}>
                  <span style={{ fontWeight: 800, fontSize: 12, color: MUTED }}>Who is drawing?</span>
                  {([["me", false], ["my guest", true]] as const).map(([label, isGuest]) => (
                    <button key={label} type="button" onClick={() => setGuestDrawing(isGuest)}
                      aria-pressed={guestDrawing === isGuest}
                      style={{ minHeight: 30, padding: "0 12px", borderRadius: 999, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 12,
                        color: guestDrawing === isGuest ? "#fff" : "#4c1d95",
                        background: guestDrawing === isGuest ? "#7c3aed" : "#f3ecff" }}>{label}</button>
                  ))}
                </div>
              )}
              {config.visitorPack && (
                <div className="flex flex-col gap-1" style={{ marginBottom: 6 }}>
                  <div style={{ fontWeight: 800, fontSize: 12.5, color: MUTED }}>🧑 The visitor's sheet — drawings somebody else made</div>
                  <div className="flex flex-wrap gap-2">
                    {(getPack(config.visitorPack)?.cards ?? []).map((card) => (
                      <button key={card.id} type="button" data-testid={`visitor-${card.id}`}
                        aria-label={`Use the visitor's drawing ${card.id}`}
                        onClick={() => { setStrokes([]); setVerdict(null); setVisitorCard(card.id); setGuestDrawing(true); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); }}
                        style={{ padding: 2, borderRadius: 12, border: `3px solid ${visitorCard === card.id ? "#7c3aed" : "#e6dff5"}`, background: "#fff", cursor: "pointer" }}>
                        <PixelThumb pixels={rasterize(card.doodle)} size={44} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <DrawPad strokes={strokes} onChange={(st) => { setStrokes(st); if (visitorCard) { setVisitorCard(null); setGuestDrawing(false); } }} onStrokeStart={() => { setVisitorCard(null); setGuestDrawing(false); setVerdict(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); }} label="Draw for the picture learner" size={150} testId="doodle-test-pad" />
              <DrawPadControls strokes={strokes} onChange={(s) => { setStrokes(s); setVerdict(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); }} />
            </div>
            <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 200 }}>
              {!verdict ? (
                <>
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: MUTED }}>{model ? `Your two shapes: ${a.emoji} ${a.label} · ${b.emoji} ${b.label}. Draw something else and the guess may be wrong.` : "Teach your picture learner first (Lesson 2)."}</div>
                  <button type="button" data-testid="doodle-guess" style={{ ...BIG, ...(blank || !model ? OFF : {}) }} disabled={blank || !model} onClick={guess}>🔍 Guess</button>
                </>
              ) : (
                <div className="flex flex-col gap-2" data-testid="doodle-verdict">
                  <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>Machine guess: {got?.emoji} {got?.label}</div>
                  <div className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 700, color: MUTED }}>Closest memory: {nearest ? <PixelThumb pixels={cardPixels(nearest)} size={40} /> : "?"}</div>
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: MUTED }}>Your choice:</div>
                  {!relabel ? (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" style={GREEN} onClick={() => judge("use")}>✅ Use this guess</button>
                      <button type="button" style={GHOST} onClick={() => setRelabel(true)}>✏️ Not what I drew</button>
                      <button type="button" style={GHOST} onClick={() => judge("neither")}>🚫 Neither group</button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <span style={{ fontWeight: 800, alignSelf: "center" }}>I drew a…</span>
                      <button type="button" style={BIG} onClick={() => judge("relabel", a.id)}>{a.emoji} {a.label}</button>
                      <button type="button" style={BIG} onClick={() => judge("relabel", b.id)}>{b.emoji} {b.label}</button>
                      <button type="button" style={GHOST} onClick={() => setRelabel(false)}>Back</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        <div style={{ ...CARD, minWidth: 220 }}>
          <div style={{ fontWeight: 900, fontSize: 14, color: INK, marginBottom: 6 }}>🧪 Check my code <Pill tone="#9a3412" bg="#ffedd5">not an AI guess</Pill></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-testid={`codecheck-${a.id}`} style={GHOST} onClick={() => codecheck(a.id)}>{a.emoji} test {a.label}</button>
            <button type="button" data-testid={`codecheck-${b.id}`} style={GHOST} onClick={() => codecheck(b.id)}>{b.emoji} test {b.label}</button>
          </div>
        </div>
        {/* The plan the child wrote in Lesson 7 is what they are building the
         *  blocks to match, and getResult already marks a code check against
         *  it — but it was only ever visible on the step where they chose it,
         *  leaving this rail blank below the check card while they built from
         *  memory. */}
        {plan && (
          <div style={{ ...CARD, minWidth: 220 }} data-testid="doodle-plan">
            <div style={{ fontWeight: 900, fontSize: 14, color: INK, marginBottom: 6 }}>📋 Your plan</div>
            {[plan.a, plan.b].map((side) => (
              <div key={side.classId} style={{ fontSize: 13, fontWeight: 700, color: MUTED, lineHeight: 1.7 }}>
                {classOf(side.classId)?.emoji} {classOf(side.classId)?.label} → 🌍 {WORLDS[side.world]?.label ?? side.world} → 🎬 {ACTIONS[side.action]?.label ?? side.action}
              </div>
            ))}
          </div>
        )}
      </div>
      {note && <div role="status" style={{ fontWeight: 800, fontSize: 13.5, color: "#9a3412" }}>{note}</div>}
      {traces.length > 0 && (
        <div style={CARD} data-testid="doodle-trace">
          <div style={{ fontWeight: 900, fontSize: 13.5, color: INK, marginBottom: 4 }}>📓 What happened</div>
          {traces.map((t, i) => (
            <div key={i} data-trace={`${t.source}:${t.label}:${t.world ?? "-"}:${t.action ?? "-"}:${t.complete ? "ok" : "…"}`} style={{ fontSize: 13, fontWeight: 700, color: MUTED }}>
              {t.source === "codecheck" ? "🧪 code check" : "✅ checked"} {classOf(t.label)?.emoji} {classOf(t.label)?.label} → {t.world ? `🌍 ${WORLDS[t.world as keyof typeof WORLDS]?.label ?? t.world}` : "…"} → {t.action ? `🎬 ${ACTIONS[t.action as keyof typeof ACTIONS]?.label ?? t.action}` : "…"} {t.complete ? "✔" : ""}
            </div>
          ))}
        </div>
      )}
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
