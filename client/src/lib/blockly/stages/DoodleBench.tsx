/**
 * DoodleBench — "My Picture Learner", the Grades 1–2 bench for Teach the
 * Machine. One component, six modes (schema.ts `DoodleConfig`):
 *
 *   demo      L1 · the teacher's PREPARED shelf; predict → Guess → did it match?
 *   learn     L2 · draw → pick the group → save; Teach wakes up at N and N
 *   test      L2+ · a SEPARATE test pad: draw → Guess → Use / Not what I drew / Neither
 *   evidence  L3 · keep one try as a card: what I noticed, what I'd try next
 *   compare   L4 · the same probes on the new learner, then fresh tests, then
 *             the conclusion the record supports
 *   audit     L5 · every training label reviewed; relabel = new version
 *
 * Truth rules live in lib/doodle (ledger reducers + the gate reducer) and in
 * lib/trainer/engine; this file only renders them. No percentage, no
 * confidence meter, no "it knows": the verdict is shown as the group it
 * picked and the ONE memory card that won (k = 1).
 *
 * State: every fact goes through `onLedger(next)` (the store); the bench
 * derives everything it shows from the ledgers it is given — THIS lesson's
 * plus the module's other lessons (`siblings`) — so Lesson 3 tests the model
 * Lesson 2 taught, and a reload or a device switch sees the same truth.
 */
import { useEffect, useMemo, useState } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { rasterize } from "@/lib/trainer/raster";
import { classify, type Verdict } from "@/lib/trainer/engine";
import { strokesToPixels, isBlank, inputHash } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { getPack } from "@/lib/trainer/packs";
import type { DoodleConfig } from "@/data/projects/schema";
import { addCard, mintDataset, mintModel, recordTrial, retireCard, type Result } from "@/lib/doodle/ledger";
import { resolveDoodleWorld, roleForNewTrial } from "@/lib/doodle/fold";
import { GATE_INITIAL, reduceGate, type GateState } from "@/lib/doodle/checkGate";
import { assertedGroup, checkAgreesWithDeclaration, declarationFitsSlot, demoCheckContradicts, demoSummary, testCheckContradicts, undecidedWrongTries } from "@/lib/doodle/benchChecks";
import { TrickyChip, TrickyDecision, TrickyListModal } from "./DoodleTrickyList";
import type { DoodleLedger, Judgment } from "@/lib/doodle/types";
import { DOODLE_LESSON_ORDER, LEARNER_TOOL_NAME } from "@/lib/doodleWorld";
import { BIG, CARD, GHOST, GREEN, INK, MUTED, MemoryNote, OFF, Pill, PixelThumb, TrialStrip, cardPixels, makeApply, modelExamples, refusal, sameSet, type ModeProps } from "./DoodleBenchKit";
import { AuditMode, CompareMode, EvidenceMode } from "./DoodleBenchMore";

export { cardPixels, modelExamples, LEARNER_TOOL_NAME };

export type DoodleBenchProps = {
  config: DoodleConfig;
  ledger: DoodleLedger;
  /** the module's OTHER lessons' ledgers (read-only here) */
  siblings?: Record<string, DoodleLedger>;
  onLedger: (next: DoodleLedger) => void;
  taskId: string;
  onWin?: () => void;
  onAdvance?: () => void;
  goal?: string;
};

/* ══════════════════════════════════════════════════════════════════════ */
export function DoodleBench({ config, ledger, siblings, onLedger, taskId, onWin, onAdvance, goal }: DoodleBenchProps) {
  const [note, setNote] = useState<string | null>(null);
  const apply = makeApply(ledger, onLedger, setNote);
  const world = useMemo(() => resolveDoodleWorld({ ...(siblings ?? {}), [ledger.lessonId]: ledger }, DOODLE_LESSON_ORDER), [ledger, siblings]);
  const [a, b] = config.classes;
  const classOrder = useMemo(() => [a.id, b.id], [a.id, b.id]);
  const classOf = (id: string | null | undefined) => (id === a.id ? a : id === b.id ? b : null);
  // state, not a ref: the "Next →" door must render when the win lands
  const [won, setWon] = useState(false);
  const win = (ok: boolean) => { if (ok && !won) { setWon(true); onWin?.(); } };
  const mp: ModeProps = { config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId };
  // the child's OWN versions only — the teacher's prepared model (L1) is not one of theirs
  const childVersion = world.models.filter((m) => m.source === "child").length;
  const [listOpen, setListOpen] = useState(false);
  // the list is on screen wherever it is in use, and from the first entry on
  const showList = !!config.tricky || world.tricky.length > 0;

  const header = (
    // paddingRight clears the teacher's 🗝️ (TeacherKeyFab, 44px at top-right),
    // which otherwise sat on top of the end of the goal line.
    <div className="flex items-center gap-3 flex-wrap" style={{ marginBottom: 10, paddingRight: 52 }}>
      <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>🧠 {LEARNER_TOOL_NAME}</div>
      {config.mode === "demo" ? <Pill tone="#9a3412" bg="#ffedd5">{config.seedTitle ?? "Ready-made example"}</Pill>
        : world.currentModel ? <Pill tone="#065f46" bg="#d1fae5">Taught with {world.currentDataset?.cardIds.length ?? 0} drawings{childVersion > 1 ? ` · version ${childVersion}` : ""}</Pill>
        : <Pill tone="#6b7280" bg="#f3f4f6">Not taught yet</Pill>}
      {showList && <TrickyChip count={world.tricky.length} onOpen={() => setListOpen(true)} />}
      {goal && <span style={{ fontSize: 13.5, fontWeight: 700, color: MUTED }}>🎯 {goal}</span>}
    </div>
  );

  return (
    // paddingBottom, not padding: the workspace floats a "Tips" strip over the
    // bottom of this panel, and the bench's last control (L5's "Finish my
    // audit", the "Next →" door) was rendering underneath it, cut in half.
    <div className="w-full h-full" style={{ overflow: "auto", padding: 12, paddingBottom: 56, background: "#f7f3ff", fontFamily: "inherit" }}>
      {header}
      {config.mode === "learn" && <LearnMode {...mp} />}
      {config.mode === "test" && <TestMode {...mp} />}
      {config.mode === "demo" && <DemoMode {...mp} />}
      {config.mode === "evidence" && <EvidenceMode {...mp} />}
      {config.mode === "compare" && <CompareMode {...mp} />}
      {config.mode === "audit" && <AuditMode {...mp} />}
      {note && <div role="status" style={{ marginTop: 8, fontWeight: 800, fontSize: 14, color: "#9a3412" }}>{note}</div>}
      {listOpen && <TrickyListModal world={world} ledger={ledger} apply={apply} classOf={classOf} onClose={() => setListOpen(false)} />}
      {won && onAdvance && (
        // In a card, not loose on the background: a bare pill floating under
        // the last panel read as a stray control rather than the way on.
        <div style={{ ...CARD, marginTop: 12, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>✅ This step is done.</span>
          <button type="button" aria-label="Next drawing" style={BIG} onClick={onAdvance}>Next →</button>
        </div>
      )}
    </div>
  );
}

/* ── LEARN: draw → pick the group → save; Teach ─────────────────────────── */
function LearnMode({ config, ledger, world, apply, a, b, classOrder, win, setNote }: ModeProps) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [teaching, setTeaching] = useState(false);
  const min = config.minPerClass ?? 4;
  const canTeach = config.teach !== false;
  // the whole module's active training cards: this lesson's plus earlier lessons'
  const active = [...world.cards.values()].filter((c) => c.drawnAs === "train" && c.source === "child" && !c.retiredAt);
  const byClass = (id: string) => active.filter((c) => c.intendedClassId === id);
  const ready = byClass(a.id).length >= min && byClass(b.id).length >= min;
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const taughtCurrent = !!world.currentDataset && sameSet(world.currentDataset.cardIds, active.map((c) => c.id)) && world.currentModel?.source === "child";

  useEffect(() => {
    const drawn = byClass(a.id).length >= min && byClass(b.id).length >= min;
    win(canTeach ? drawn && taughtCurrent : drawn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length, taughtCurrent]);

  // confirmAdd: the card we just added and are asking about ("Does your new
  // triangle point down?"). Teach waits until the child answers.
  const [asking, setAsking] = useState<string | null>(null);
  const save = (classId: string) => {
    if (blank) { setNote("Add a drawing first."); return; }
    const r = apply(addCard(ledger, { source: "child", drawnAs: "train", intendedClassId: classId, b64: packPixels(pixels) }));
    if (r) { setStrokes([]); setNote(null); if (config.confirmAdd?.classId === classId) setAsking(r.id); }
  };
  const answer = (yes: boolean) => {
    if (!asking) return;
    if (!yes) { apply(retireCard(ledger, asking)); setNote("Taken back out. Draw the one the step asks for, then add it."); }
    setAsking(null);
  };
  const teach = () => {
    if (!ready) return;
    setTeaching(true);
    const labels: Record<string, string> = {};
    for (const c of active) labels[c.id] = c.intendedClassId!;
    const d = apply(mintDataset(ledger, { cardIds: active.map((c) => c.id), labels, classOrder, reason: world.currentDataset ? "add-examples" : "first-teach", basedOn: world.currentDataset?.id ?? null }));
    if (d) {
      const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: "child" });
      if (m.ok) apply(m as Result<{ id: string; reused: boolean }>);
    }
    window.setTimeout(() => setTeaching(false), 900);
  };

  const tray = (cls: DoodleConfig["classes"][number]) => {
    const cards = byClass(cls.id);
    return (
      <div style={{ ...CARD, flex: 1, minWidth: 200 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
          <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>{cls.emoji} {cls.label} tray</div>
          <Pill>{cards.length} of {min}</Pill>
        </div>
        <div className="flex flex-wrap gap-2" style={{ minHeight: 62 }}>
          {cards.map((c) => (
            <div key={c.id} style={{ position: "relative" }}>
              <PixelThumb pixels={cardPixels(c)} title={`${cls.label} you drew`} ring={world.everTrained.has(c.id) ? "#a7f3d0" : undefined} />
              {!world.everTrained.has(c.id) && c.lessonId === ledger.lessonId && (
                <button type="button" aria-label={`Take this ${cls.label} out`} onClick={() => apply(retireCard(ledger, c.id))}
                  style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 999, border: "none", background: "#fff", color: "#7c3aed", fontWeight: 900, boxShadow: "0 1px 3px rgba(0,0,0,.25)", cursor: "pointer", fontSize: 12 }}>✕</button>
              )}
            </div>
          ))}
          {Array.from({ length: Math.max(0, min - cards.length) }).map((_, i) => (
            <div key={`slot-${i}`} aria-hidden style={{ width: 56, height: 56, borderRadius: 10, border: "3px dashed #e6dff5" }} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3 flex-wrap items-start">
        <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
          <DrawPad strokes={strokes} onChange={setStrokes} label="Draw a teaching example" size={190} testId="doodle-pad" />
          <div className="flex flex-col gap-2">
            <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>Draw one. Then pick its group.</div>
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={() => save(a.id)}>Add to {a.emoji} {a.label}</button>
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={() => save(b.id)}>Add to {b.emoji} {b.label}</button>
            <DrawPadControls strokes={strokes} onChange={setStrokes} />
          </div>
        </div>
      </div>
      <div className="flex gap-3 flex-wrap">{tray(a)}{tray(b)}</div>
      {asking && config.confirmAdd && (
        <div role="status" data-testid="doodle-confirm-add" style={{ ...CARD, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", background: "#fff7ed" }}>
          <span style={{ fontWeight: 900, fontSize: 15, color: INK }}>🤔 {config.confirmAdd.question}</span>
          <button type="button" style={GREEN} onClick={() => answer(true)}>✅ Yes</button>
          <button type="button" style={GHOST} onClick={() => answer(false)}>✏️ Not yet</button>
        </div>
      )}
      {canTeach && (
        <div style={{ ...CARD, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button type="button" data-testid="doodle-teach" style={{ ...GREEN, ...(ready && !teaching && !asking ? {} : OFF) }} disabled={!ready || teaching || !!asking} onClick={teach}>
            {teaching ? "Teaching…" : taughtCurrent ? "✅ Taught" : "⚡ Teach"}
          </button>
          <span style={{ fontWeight: 700, fontSize: 14, color: MUTED }}>
            {taughtCurrent ? `Your picture learner knows ${active.length} drawings. Saving more? Press Teach again.`
              : ready ? "Your trays are ready. Press Teach." : `Teach wakes up at ${min} and ${min}.`}
          </span>
        </div>
      )}
      {!canTeach && <div style={{ fontWeight: 700, fontSize: 14, color: MUTED }}>Saved is not taught yet. Teaching comes next.</div>}
    </div>
  );
}

/* ── TEST: a separate pad → Guess → human check ─────────────────────────── */
function TestMode({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [gate, setGate] = useState<GateState>({ ...GATE_INITIAL, listening: true });
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [relabel, setRelabel] = useState(false);
  const examples = useMemo(() => modelExamples(world), [world]);
  const model = world.currentModel;
  const need = config.tests ?? 1;
  const judged = model ? (world.trialsByModel.get(model.id) ?? []).filter((t) => t.taskId === taskId).length : 0;
  const prompt = config.prompts?.[Math.min(judged, (config.prompts?.length ?? 1) - 1)];
  const expected = config.expects?.[Math.min(judged, (config.expects?.length ?? 1) - 1)];
  // the try (by index) we already asked the child to look at again, once
  const [hintedTry, setHintedTry] = useState<number | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  // config.declare: what the child says they drew, before the guess
  const [declared, setDeclared] = useState<string | null>(null);
  const slotOpen = !config.declare || (!!declared && declarationFitsSlot(declared, expected));
  // config.tricky: wrong tries in this step still waiting for a decision
  const pending = config.tricky && model ? undecidedWrongTries(world.trialsByModel.get(model.id) ?? [], taskId, world.trickyDecided) : [];
  const newTry = () => { setVerdict(null); setDeclared(null); setHintText(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); };

  useEffect(() => { win(judged >= need && pending.length === 0); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [judged, pending.length]);

  if (!model || examples.length === 0) {
    return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>
      <div style={{ fontSize: 15, color: INK, marginBottom: 4 }}>🧠 Your picture learner is not taught yet.</div>
      <div style={{ fontSize: 13.5, fontWeight: 700 }}>Open Lesson 2 from the list on the right and press Teach. Then come back here.</div>
    </div>;
  }

  const guess = () => {
    if (blank) { setNote("Add a drawing first."); return; }
    if (!slotOpen || pending.length > 0) return;
    const v = classify(examples, classOrder, pixels, 1);
    if (!v) { setNote("The picture tool gave no result this time."); return; }
    setVerdict(v);
    setRelabel(false);
    setGate((g) => reduceGate(g, { type: "guessed", id: `${taskId}:${Date.now()}`, label: v.classId }).state);
    setNote(null);
  };
  const judge = (kind: "use" | "relabel" | "neither", label?: string) => {
    if (!verdict) return;
    if (config.declare) {
      // The child already said what they drew. Their check must agree with
      // it, every time; nothing is recorded until it does.
      if (!declared) return;
      if (kind === "relabel") label = declared;
      if (!checkAgreesWithDeclaration(kind, verdict.classId, declared)) {
        const v = classOf(verdict.classId);
        const d = classOf(declared);
        setHintedTry(judged);
        setHintText(d
          ? `👀 Look again. You drew a ${d.emoji} ${d.label}. Your AI said ${v?.emoji} ${v?.label}. Is that the same?`
          : `👀 Look again. You drew something that is not a ${a.emoji} or a ${b.emoji}. Your AI can only say ${a.emoji} or ${b.emoji}. Which button fits?`);
        setRelabel(false);
        return;
      }
    }
    // A check that contradicts what the prompt asked for gets ONE "look
    // again" per try. The child's second answer is recorded as they give it.
    else if (testCheckContradicts(kind, verdict.classId, label, expected) && hintedTry !== judged) {
      const said = assertedGroup(kind, verdict.classId, label);
      const saidText = said === "outside" ? "it fits neither group" : `it is a ${classOf(said)?.emoji} ${classOf(said)?.label}`;
      setHintedTry(judged);
      setHintText(`👀 Look again. The board asked: "${prompt ?? "a new drawing"}". You said ${saidText}. Is that right?`);
      setRelabel(false);
      return;
    }
    setHintText(null);
    const r = kind === "use" ? reduceGate(gate, { type: "confirm-use" }) : kind === "relabel" ? reduceGate(gate, { type: "confirm-relabel", label: label! }) : reduceGate(gate, { type: "neither" });
    if (!r.judgment) return;
    setGate(r.state);
    const judgment: Judgment = r.judgment.outcome;
    const intended = judgment === "matches" ? verdict.classId : judgment === "not-what-i-drew" ? label! : null;
    const c = apply(addCard(ledger, { source: "child", drawnAs: intended ? "test" : "outside", intendedClassId: intended, b64: packPixels(pixels) }));
    if (!c) return;
    const card = c.ledger.cards.find((x) => x.id === c.id)!;
    const role = roleForNewTrial(world, card, classOrder, inputHash(pixels));
    apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected: label ?? null, role, taskId }));
    setStrokes([]); newTry();
  };
  const exp = expected === "outside" ? null : classOf(expected);
  const slotNote = config.declare && declared && !slotOpen
    // covers both a mis-tap (their drawing is right) and a wrong drawing
    ? exp ? `This try needs a ${exp.emoji} ${exp.label}. Draw a ${exp.emoji}, then tap ${exp.emoji} ${exp.label}.` : `This try needs something that is not a ${a.emoji} or a ${b.emoji}. Draw that, then tap ✨ Something else.`
    : null;
  const declareBtn = (id: string, text: string) => (
    <button key={id} type="button" data-testid={`doodle-declare-${id}`} aria-pressed={declared === id}
      style={{ ...(declared === id ? BIG : GHOST), minHeight: 44, fontSize: 15 }}
      onClick={() => { setDeclared(id); setNote(null); }}>{text}</button>
  );
  const nearest = verdict?.nearestId ? world.cards.get(verdict.nearestId) : undefined;
  const got = classOf(verdict?.classId);

  return (
    <div className="flex flex-col gap-3">
      <div style={{ ...CARD, display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div className="flex flex-col gap-2">
          <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>✏️ Test pad <Pill tone="#1d4ed8" bg="#dbeafe">not a teaching tray</Pill></div>
          <DrawPad strokes={strokes} onChange={(s) => { setStrokes(s); }} onStrokeStart={newTry} label="Draw a test" size={240} testId="doodle-test-pad" />
          <DrawPadControls strokes={strokes} onChange={(s) => { setStrokes(s); newTry(); }} />
        </div>
        <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 240 }}>
          {pending.length > 0 && !verdict ? (
            <TrickyDecision trial={pending[0]} world={world} ledger={ledger} apply={apply} classOf={classOf} taskId={taskId} />
          ) : !verdict ? (
            <>
              <div style={{ fontWeight: 800, fontSize: 15, color: INK }}>{prompt ?? "Draw ONE new shape. Then ask for a guess."}</div>
              {config.declare && !blank && (
                <div className="flex flex-col gap-2" data-testid="doodle-declare">
                  <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>What did you draw?</div>
                  <div className="flex flex-wrap gap-2">
                    {declareBtn(a.id, `${a.emoji} ${a.label}`)}
                    {declareBtn(b.id, `${b.emoji} ${b.label}`)}
                    {declareBtn("outside", "✨ Something else")}
                  </div>
                  {slotNote && <div role="status" data-testid="doodle-slot-note" style={{ fontWeight: 800, fontSize: 14, color: "#9a3412", background: "#ffedd5", borderRadius: 10, padding: "6px 10px" }}>{slotNote}</div>}
                </div>
              )}
              <button type="button" data-testid="doodle-guess" style={{ ...BIG, ...(blank || !slotOpen ? OFF : {}) }} disabled={blank || !slotOpen} onClick={guess}>🔍 Guess</button>
              {/* the count used to be a grey line here; the strip below carries
                  it now, as places that fill in */}
              <MemoryNote world={world} a={a} b={b} />
            </>
          ) : (
            <div className="flex flex-col gap-2" data-testid="doodle-verdict">
              <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>Your AI says: {got?.emoji} {got?.label}</div>
              <div className="flex items-center gap-2" style={{ fontSize: 13.5, fontWeight: 700, color: MUTED }}>
                Closest memory: {nearest ? <PixelThumb pixels={cardPixels(nearest)} size={44} title="the memory card that won" /> : "?"}
              </div>
              <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>Does that match your drawing? A guess can be wrong.</div>
              {hintText && hintedTry === judged && (
                <div role="status" data-testid="doodle-look-again" style={{ fontWeight: 800, fontSize: 14, color: "#9a3412", background: "#ffedd5", borderRadius: 10, padding: "6px 10px" }}>{hintText}</div>
              )}
              {!relabel ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={GREEN} onClick={() => judge("use")}>✅ Yes, it matches</button>
                  {/* with declare the child already said what they drew: no second question */}
                  <button type="button" style={GHOST} onClick={() => (config.declare ? judge("relabel") : setRelabel(true))}>✏️ Not what I drew</button>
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
      <TrialStrip world={world} modelId={model.id} taskId={taskId} classOf={classOf} slots={need} />
    </div>
  );
}

/* ── DEMO: the teacher's model, predict → guess → judge, one card at a time ─ */
function DemoMode({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const seed = getPack(config.seedPack!);
  const tray = getPack(config.tray!);
  const [predicted, setPredicted] = useState<string | null | undefined>(undefined); // undefined = not chosen yet
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  // the tray card we already asked the child to look at again (once per card)
  const [hinted, setHinted] = useState<string | null>(null);
  const prepared = world.models.find((m) => m.source === "prepared");
  const done = prepared ? (world.trialsByModel.get(prepared.id) ?? []).filter((t) => t.taskId === taskId) : [];
  const idx = done.length;
  const card = tray?.cards[idx];

  // the prepared model exists in the ledger exactly once (idempotent)
  useEffect(() => {
    if (prepared || !seed) return;
    let l = ledger;
    const ids: string[] = []; const labels: Record<string, string> = {};
    for (const pc of seed.cards) {
      const r = addCard(l, { source: "prepared", drawnAs: "train", intendedClassId: pc.classId, pack: { id: seed.id, cardId: pc.id } });
      if (!r.ok) { setNote(refusal(r.reason)); return; }
      l = r.ledger; ids.push(r.id); labels[r.id] = pc.classId;
    }
    const d = mintDataset(l, { cardIds: ids, labels, classOrder, reason: "prepared", basedOn: null });
    if (!d.ok) { setNote(refusal(d.reason)); return; }
    const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: "prepared" });
    if (m.ok) apply(m as Result<{ id: string; reused: boolean }>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prepared?.id, seed?.id]);

  useEffect(() => { win(!!tray && idx >= tray.cards.length); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [idx]);

  // the demo classifies over the PREPARED model only, never the child's
  const examples = useMemo(() => {
    if (!prepared) return [];
    const ds = world.ledgers.flatMap((l) => l.datasetVersions).find((d) => d.id === prepared.datasetId);
    if (!ds) return [];
    return modelExamples({ ...world, currentDataset: ds });
  }, [world, prepared]);
  if (!seed || !tray) return <div style={CARD}>This step's packs are missing.</div>;
  if (!prepared) return <div style={CARD}>Setting up the teacher's example…</div>;

  const guess = () => {
    if (!card) return;
    const v = classify(examples, classOrder, rasterize(card.doodle), 1);
    if (!v) { setNote("No result this time."); return; }
    setVerdict(v);
  };
  const judge = (j: "matches" | "not-what-i-drew" | "unclear") => {
    if (!card || !verdict) return;
    // The tray card's real group is known, so a check that contradicts a CLEAR
    // drawing gets one "look again". The child's second answer always stands:
    // the judgement is theirs, the bench only makes sure they looked.
    if (demoCheckContradicts(j, verdict.classId, card) && hinted !== card.id) { setHinted(card.id); return; }
    const c = apply(addCard(ledger, { source: "prepared", drawnAs: "practice", intendedClassId: card.classId, pack: { id: tray.id, cardId: card.id } }));
    if (!c) return;
    apply(recordTrial(c.ledger, { modelId: prepared.id, cardId: c.id, predicted: predicted ?? null, returned: verdict.classId, judgment: j, corrected: j === "not-what-i-drew" ? card.classId : null, role: "practice", taskId }));
    setPredicted(undefined); setVerdict(null); setNote(null);
  };
  const got = classOf(verdict?.classId);
  const ambiguous = card?.tag === "ambiguous";

  return (
    <div className="flex flex-col gap-3">
      <div style={CARD}>
        <div style={{ fontWeight: 900, fontSize: 15, color: INK, marginBottom: 8 }}>🗂️ {config.seedTitle ?? "Ready-made example"}: made before you started</div>
        <div className="flex gap-4 flex-wrap">
          {[a, b].map((cls) => (
            <div key={cls.id} className="flex items-center gap-2">
              <span style={{ fontWeight: 900 }}>{cls.emoji} {cls.label}</span>
              {seed.cards.filter((pc) => pc.classId === cls.id).map((pc) => <PixelThumb key={pc.id} pixels={rasterize(pc.doodle)} size={48} title={`teacher's ${cls.label}`} />)}
            </div>
          ))}
        </div>
      </div>
      {card ? (
        <div style={{ ...CARD, display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }} data-testid="doodle-demo-card">
          <div className="flex flex-col items-center gap-2">
            <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>New drawing {idx + 1} of {tray.cards.length}</div>
            <PixelThumb pixels={rasterize(card.doodle)} size={120} ring="#c4b5fd" title="a new drawing" />
          </div>
          <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 240 }}>
            {predicted === undefined ? (
              <>
                <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>What will it say? Say it first.</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={BIG} onClick={() => setPredicted(a.id)}>{a.emoji} {a.label}</button>
                  <button type="button" style={BIG} onClick={() => setPredicted(b.id)}>{b.emoji} {b.label}</button>
                  <button type="button" style={GHOST} onClick={() => setPredicted(null)}>🤷 Not sure</button>
                </div>
              </>
            ) : !verdict ? (
              <>
                <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>You said: {predicted ? `${classOf(predicted)?.emoji} ${classOf(predicted)?.label}` : "not sure"}. Now ask the tool.</div>
                <button type="button" data-testid="doodle-guess" style={BIG} onClick={guess}>🔍 Guess</button>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>It said: {got?.emoji} {got?.label}</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>{ambiguous ? "This one is tricky. Is it a circle? Is it a triangle? Not sure is allowed." : "Look at the drawing. Did the guess match?"}</div>
                {hinted === card.id && (
                  <div role="status" data-testid="doodle-look-again" style={{ fontWeight: 800, fontSize: 14, color: "#9a3412", background: "#ffedd5", borderRadius: 10, padding: "6px 10px" }}>
                    👀 Look again. The drawing is a {classOf(card.classId)?.emoji} {classOf(card.classId)?.label}. It said {got?.emoji} {got?.label}. Did it match?
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={GREEN} onClick={() => judge("matches")}>✅ It matched</button>
                  <button type="button" style={GHOST} onClick={() => judge("not-what-i-drew")}>❌ Did not match</button>
                  <button type="button" style={GHOST} onClick={() => judge("unclear")}>🤷 Not sure</button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div style={{ ...CARD, fontWeight: 800, color: "#065f46" }} data-testid="doodle-demo-summary">{demoSummary(tray.cards, done.map((t) => t.returned))}</div>
      )}
      <TrialStrip world={world} modelId={prepared.id} taskId={taskId} classOf={classOf} />
    </div>
  );
}
