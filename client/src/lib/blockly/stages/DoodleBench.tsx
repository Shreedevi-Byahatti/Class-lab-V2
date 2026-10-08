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
import { addCard, mintDataset, mintModel, recordTrial, retireCard, seedPrepared, type Result } from "@/lib/doodle/ledger";
import { resolveDoodleWorld, roleForNewTrial } from "@/lib/doodle/fold";
import { GATE_INITIAL, reduceGate, type GateState } from "@/lib/doodle/checkGate";
import { assertedGroup, checkAgreesWithDeclaration, declarationFitsSlot, demoCheckContradicts, demoSummary, testCheckContradicts, undecidedWrongTries } from "@/lib/doodle/benchChecks";
import { TrickyChip, TrickyDecision, TrickyListModal } from "./DoodleTrickyList";
import { TeachDesk, type TeachState } from "./DoodleTeachMoment";
import { TrayReview } from "./DoodleTrayReview";
import { TrickCards } from "./DoodleTrickCards";
import { FixBoard } from "./DoodleFixBoard";
import { CheckTrays, SneakyBoard } from "./DoodleCheckTrays";
import { StarList, TeachOne } from "./DoodleFriendBoards";
import type { DoodleLedger, Judgment } from "@/lib/doodle/types";
import { DOODLE_LESSON_ORDER, LEARNER_TOOL_NAME } from "@/lib/doodleWorld";
import { BIG, CARD, ConcySays, GHOST, GREEN, INK, MUTED, MemoryNote, OFF, Pill, PixelThumb, PredictRow, TrialStrip, YouSaidItSaid, aiNameFor, benchOwner, trayCards, cardPixels, makeApply, modelExamples, refusal, sameSet, type ModeProps } from "./DoodleBenchKit";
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
  const [listOpen, setListOpen] = useState(false);
  // whose AI this board uses: Concy's ready-made one (Lesson 1) or the child's
  const owner = benchOwner(world, config.mode);
  const trickyHere = world.tricky.filter((e) => e.owner === owner);
  // the list is on screen wherever it is in use, and from the first entry on
  const showList = !!config.tricky || trickyHere.length > 0;

  const header = (
    // paddingRight clears the teacher's 🗝️ (TeacherKeyFab, 44px at top-right),
    // which otherwise sat on top of the end of the goal line.
    <div className="flex items-center gap-3 flex-wrap" style={{ marginBottom: 10, paddingRight: 52 }}>
      <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>🧠 {aiNameFor(owner)}</div>
      {owner === "concy" ? <Pill tone="#9a3412" bg="#ffedd5">Ready-made by Concy</Pill>
        // the child's own model only: Concy's ready-made one is not "theirs"
        : world.currentModel?.source === "child" ? <Pill tone="#065f46" bg="#d1fae5">Remembers {world.currentDataset?.cardIds.length ?? 0} drawings</Pill>
        : <Pill tone="#6b7280" bg="#f3f4f6">💤 Not taught yet</Pill>}
      {showList && <TrickyChip count={trickyHere.length} onOpen={() => setListOpen(true)} />}
      {goal && <span style={{ fontSize: 13.5, fontWeight: 700, color: MUTED }}>🎯 {goal}</span>}
    </div>
  );

  return (
    // paddingBottom, not padding: the workspace floats a "Tips" strip over the
    // bottom of this panel, and the bench's last control (L5's "Finish my
    // audit", the "Next →" door) was rendering underneath it, cut in half.
    <div className="w-full h-full" style={{ overflow: "auto", padding: 12, paddingBottom: 56, background: "#f7f3ff", fontFamily: "inherit" }}>
      {header}
      {config.mode === "learn" && (config.review ? <TrayReview {...mp} /> : <LearnMode {...mp} />)}
      {config.mode === "test" && <TestMode {...mp} />}
      {config.mode === "trick" && <TrickCards {...mp} />}
      {config.mode === "fix" && <FixBoard {...mp} />}
      {config.mode === "sneaky" && <SneakyBoard {...mp} />}
      {config.mode === "check" && <CheckTrays {...mp} />}
      {config.mode === "teachone" && <TeachOne {...mp} />}
      {config.mode === "star" && <StarList {...mp} />}
      {config.mode === "demo" && <DemoMode {...mp} />}
      {config.mode === "evidence" && <EvidenceMode {...mp} />}
      {config.mode === "compare" && <CompareMode {...mp} />}
      {config.mode === "audit" && <AuditMode {...mp} />}
      {note && <div role="status" style={{ marginTop: 8, fontWeight: 800, fontSize: 14, color: "#9a3412" }}>{note}</div>}
      {listOpen && <TrickyListModal world={world} owner={owner} ledger={ledger} apply={apply} classOf={classOf} onClose={() => setListOpen(false)} />}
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
function LearnMode({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote }: ModeProps) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [teaching, setTeaching] = useState(false);
  const min = config.minPerClass ?? 4;
  const canTeach = config.teach !== false;
  // the whole module's active training cards: this lesson's plus earlier lessons'
  const active = trayCards(world);
  const byClass = (id: string) => active.filter((c) => c.intendedClassId === id);
  const ready = byClass(a.id).length >= min && byClass(b.id).length >= min;
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const taughtCurrent = !!world.currentDataset && sameSet(world.currentDataset.cardIds, active.map((c) => c.id)) && world.currentModel?.source === "child";

  // confirmAdd: the card we just added and are asking about ("Does your new
  // triangle point down?"). Teach waits until the child answers.
  const [asking, setAsking] = useState<string | null>(null);
  // config.kinds (Lesson 5): Concy's new-kind cards the child may put in a
  // tray, and how many new cards of that kind this step needs. A card counts
  // once it sits in the right tray in THIS lesson (own drawings only after the
  // picture answer said yes).
  const kinds = config.kinds;
  const kindPack = kinds ? getPack(kinds.pack) : undefined;
  const [pickedKind, setPickedKind] = useState<string | null>(null);
  const placedKind = (cardId: string) => active.some((c) => c.pack?.cardId === cardId && c.lessonId === ledger.lessonId);
  const kindsHere = kinds ? active.filter((c) => c.lessonId === ledger.lessonId && c.intendedClassId === kinds.classId && c.id !== asking).length : 0;
  const kindsDone = !kinds || kindsHere >= kinds.need;

  useEffect(() => {
    const drawn = byClass(a.id).length >= min && byClass(b.id).length >= min;
    win(canTeach ? drawn && taughtCurrent : drawn && kindsDone && !asking);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length, taughtCurrent, kindsDone, asking]);

  const save = (classId: string) => {
    if (pickedKind && kinds && kindPack) {
      // Concy's card: its shape is known, so a wrong tray is caught kindly
      if (classId !== kinds.classId) { setNote(`Is that a ${classOf(classId)?.label.toLowerCase()}? Look at it again.`); return; }
      if (apply(addCard(ledger, { source: "prepared", drawnAs: "train", intendedClassId: classId, pack: { id: kindPack.id, cardId: pickedKind } }))) { setPickedKind(null); setNote(null); }
      return;
    }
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
      if (m.ok && apply(m as Result<{ id: string; reused: boolean }>)) setPlayKey((k) => k + 1);
    }
    window.setTimeout(() => setTeaching(false), 900);
  };
  const [playKey, setPlayKey] = useState(0);
  const awake = world.currentModel?.source === "child";
  const teachState: TeachState = taughtCurrent ? "awake" : awake ? "stale" : "asleep";
  const remembered = world.currentDataset?.cardIds.length ?? 0;
  // what to do next comes first: a full-looking "remembers 9!" beside a grey
  // button left a child with nothing to do when the step wants 5 and 5
  const concyLine = !ready ? (awake ? `It remembers ${remembered}. Now fill both trays to ${min}.` : `Fill both trays: ${min} and ${min}.`)
    : taughtCurrent ? `Your AI remembers ${remembered} drawings!`
    : awake ? "You drew new cards. Press Teach again!"
    : "Press Teach. Watch it wake up!";

  // A wooden tray, like the lesson picture. The child puts the drawing IN it
  // (the button lives on the tray it fills), so "pick its group" is an action
  // on the destination, not a choice in a list beside the pad.
  const tray = (cls: DoodleConfig["classes"][number]) => {
    const cards = byClass(cls.id);
    const full = cards.length >= min;
    return (
      <div data-testid={`doodle-tray-${cls.id}`} className="flex flex-col gap-2"
        style={{ width: 140, flex: "none", background: "#f6e7c8", border: "3px solid #dcc08e", borderRadius: 16, padding: 10 }}>
        <div className="flex items-center justify-between gap-1">
          <div style={{ fontWeight: 900, fontSize: 14, color: "#5b3d12" }}>{cls.emoji} {cls.label} tray</div>
        </div>
        <div style={{ fontWeight: 900, fontSize: 13, color: full ? "#065f46" : "#7c5a24" }}>{full ? `✓ ${cards.length}` : `${cards.length} of ${min}`}</div>
        <button type="button" aria-label={`Put it in the ${cls.label} tray`} disabled={blank && !pickedKind} onClick={() => save(cls.id)}
          style={{ ...BIG, alignSelf: "stretch", minHeight: 44, fontSize: 15, padding: "0 10px", ...(blank && !pickedKind ? OFF : {}) }}>⬇ Put it in</button>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 48px)", gap: 14, justifyContent: "center", marginTop: 6 }}>
          {cards.map((c) => (
            <div key={c.id} data-fly-card={c.id} style={{ position: "relative" }}>
              <PixelThumb pixels={cardPixels(c)} size={48} title={`${cls.label} you drew`} ring={world.everTrained.has(c.id) ? "#a7f3d0" : undefined} />
              {!world.everTrained.has(c.id) && c.lessonId === ledger.lessonId && (
                <button type="button" aria-label={`Take this ${cls.label} out`} onClick={() => apply(retireCard(ledger, c.id))}
                  style={{ position: "absolute", top: -9, right: -9, width: 26, height: 26, borderRadius: 999, border: "none", background: "#fff", color: "#7c3aed", fontWeight: 900, boxShadow: "0 1px 3px rgba(0,0,0,.25)", cursor: "pointer", fontSize: 13 }}>✕</button>
              )}
            </div>
          ))}
          {Array.from({ length: Math.max(0, min - cards.length) }).map((_, i) => (
            <div key={`slot-${i}`} aria-hidden style={{ width: 48, height: 48, borderRadius: 10, border: "3px dashed #d9bf8f", background: "#fbf3e2" }} />
          ))}
        </div>
      </div>
    );
  };

  const teachButton = (
    <button type="button" data-testid="doodle-teach" style={{ ...GREEN, ...(ready && !teaching && !asking && !taughtCurrent ? {} : OFF) }} disabled={!ready || teaching || !!asking || taughtCurrent} onClick={teach}>
      {teaching ? "Teaching…" : taughtCurrent ? "✅ Taught" : "⚡ Teach"}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3 flex-wrap items-stretch">
        {/* the draw station: one pad, one instruction, nothing else */}
        <div className="flex flex-col items-center gap-2" style={{ ...CARD, flex: "none" }}>
          <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>✏️ Draw one.</div>
          <DrawPad strokes={strokes} onChange={setStrokes} label="Draw a teaching card" size={190} testId="doodle-pad" />
          <DrawPadControls strokes={strokes} onChange={setStrokes} />
          <div style={{ fontWeight: 800, fontSize: 14, color: blank ? MUTED : "#6d28d9" }}>{blank ? "Then put it in a tray." : "Now put it in its tray ➜"}</div>
        </div>
        {canTeach ? (
          <TeachDesk cards={active} state={teachState} remembered={remembered} playKey={playKey} concy={concyLine}
            left={tray(a)} right={tray(b)} teachButton={teachButton} />
        ) : (
          // a save-only step (L2 s3, L5 "teach a new kind"): the trays, no box yet
          <div className="flex flex-col gap-3" style={{ ...CARD, flex: 1, minWidth: 300, background: "#fffaf0", borderColor: "#f1e3c6" }}>
            <div className="flex justify-center">
              <ConcySays testId="doodle-kinds-concy" pose={kinds && kindsDone ? "wave" : "neutral"}
                text={!kinds ? "Fill the trays. Teaching comes next."
                  : kindsDone ? `${kinds.need} new ${kinds.label} in the tray! Teaching comes next.`
                  : `Put ${kinds.need} ${kinds.label} in the ${classOf(kinds.classId)?.emoji} tray. ${Math.min(kindsHere, kinds.need)} of ${kinds.need}`} />
            </div>
            {kindPack && kindPack.cards.some((c) => !placedKind(c.id)) && (
              <div className="flex items-center gap-3 flex-wrap justify-center" data-testid="doodle-kind-cards">
                <span style={{ fontWeight: 900, color: INK }}>Concy's cards:</span>
                {kindPack.cards.filter((c) => !placedKind(c.id)).map((c) => (
                  <button type="button" key={c.id} aria-label={`Concy's card, ${c.tag ?? "a drawing"}`} onClick={() => { setPickedKind(pickedKind === c.id ? null : c.id); setNote(null); }}
                    style={{ background: "none", border: "none", padding: 0, cursor: "pointer", borderRadius: 12, boxShadow: pickedKind === c.id ? "0 0 0 4px #7c3aed" : "none" }}>
                    <PixelThumb pixels={rasterize(c.doodle)} size={56} />
                  </button>
                ))}
                <span style={{ fontWeight: 800, fontSize: 13, color: MUTED }}>{pickedKind ? "Now tap a tray's Put it in." : "Tap one, or draw your own."}</span>
              </div>
            )}
            <div className="flex justify-center flex-wrap" style={{ gap: 14 }}>{tray(a)}{tray(b)}</div>
          </div>
        )}
      </div>
      {asking && config.confirmAdd && (
        <div role="status" data-testid="doodle-confirm-add" style={{ ...CARD, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", background: "#fff7ed" }}>
          <span style={{ fontWeight: 900, fontSize: 15, color: INK }}>🤔 {config.confirmAdd.question}</span>
          <button type="button" data-testid="doodle-confirm-yes" style={GREEN} onClick={() => answer(true)}>{config.confirmAdd.yes ?? "✅ Yes"}</button>
          <button type="button" data-testid="doodle-confirm-no" style={GHOST} onClick={() => answer(false)}>{config.confirmAdd.no ?? "✏️ Not yet"}</button>
        </div>
      )}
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
  // config.predict: what the child says the AI will say (null = 🤷 not sure, undefined = not yet)
  const [predicted, setPredicted] = useState<string | null | undefined>(undefined);
  const needPredict = !!config.predict && predicted === undefined;
  const ai = aiNameFor(benchOwner(world, config.mode));
  const aiIn = ai === "Your AI" ? "your AI" : ai; // mid-sentence
  // config.tricky: wrong tries in this step still waiting for a decision
  const pending = config.tricky && model ? undecidedWrongTries(world.trialsByModel.get(model.id) ?? [], taskId, world.trickyDecided) : [];
  const newTry = () => { setVerdict(null); setDeclared(null); setPredicted(undefined); setHintText(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); };

  useEffect(() => { win(judged >= need && pending.length === 0); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [judged, pending.length]);

  // Catch-up (redesign Part A, "Nothing breaks for a child who missed a
  // lesson"): no AI to test → one button installs Concy's practice AI right
  // here. Never "go back to Lesson 2" with no way forward.
  if (!model || examples.length === 0) {
    const practice = getPack("doodle-practice");
    return (
      <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 12 }} data-testid="doodle-catch-up">
        <ConcySays text="Your AI is not taught yet. You can test my practice AI today!" />
        <button type="button" data-testid="doodle-use-practice" style={{ ...BIG, alignSelf: "flex-start" }}
          onClick={() => { if (practice) apply(seedPrepared(ledger, practice, classOrder)); }}>🧠 Use Concy's practice AI</button>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: MUTED }}>You can teach your own AI in Lesson 2 later.</div>
      </div>
    );
  }
  // testing Concy's AI in a later lesson: say so, so nobody thinks it is theirs
  const catchUp = ai === "Concy's AI" && ledger.lessonId !== DOODLE_LESSON_ORDER[0];

  const guess = () => {
    if (blank) { setNote("Add a drawing first."); return; }
    if (!slotOpen || needPredict || pending.length > 0) return;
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
          ? `👀 Look again. You drew a ${d.emoji} ${d.label}. ${ai} said ${v?.emoji} ${v?.label}. Is that the same?`
          : kind === "use"
            ? `👀 Is it really a ${v?.emoji} ${v?.label.toLowerCase()}? Look again! ${ai} can only say ${a.emoji} or ${b.emoji}.`
            : `👀 Look again. You drew something else. It is not a ${a.emoji} or a ${b.emoji}.`);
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
    apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected: label ?? null, role, taskId, ...(config.predict ? { predicted: predicted ?? null } : {}) }));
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
      {catchUp && <ConcySays text="You have not taught your own AI yet, so you are testing mine." testId="doodle-catch-up-note" />}
      <div style={{ ...CARD, display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div className="flex flex-col gap-2">
          <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>✏️ Test pad <Pill tone="#1d4ed8" bg="#dbeafe">not a teaching tray</Pill></div>
          <DrawPad strokes={strokes} onChange={(s) => { setStrokes(s); }} onStrokeStart={newTry} label="Draw a test" size={240} testId="doodle-test-pad" />
          <DrawPadControls strokes={strokes} onChange={(s) => { setStrokes(s); newTry(); }} />
        </div>
        <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 240 }}>
          {pending.length > 0 && !verdict ? (
            <TrickyDecision trial={pending[0]} world={world} ledger={ledger} apply={apply} classOf={classOf} taskId={taskId} aiName={ai} fooled={!!config.fool} />
          ) : !verdict ? (
            <>
              <div style={{ fontWeight: 800, fontSize: 15, color: INK }}>{prompt ?? "Draw ONE new shape. Then ask for a guess."}</div>
              {/* an answered, accepted declaration folds to one line, so only ONE
                  row of shape buttons is ever live (two identical rows read as one) */}
              {config.declare && !blank && declared && slotOpen && (
                <div className="flex items-center gap-2 flex-wrap" data-testid="doodle-declared">
                  <span style={{ fontWeight: 900, fontSize: 15, color: INK }}>You drew: {declared === "outside" ? "✨ Something else" : `${classOf(declared)?.emoji} ${classOf(declared)?.label}`}</span>
                  <button type="button" style={{ ...GHOST, minHeight: 34, fontSize: 13, padding: "0 12px" }} onClick={() => { setDeclared(null); setPredicted(undefined); }}>Change</button>
                </div>
              )}
              {config.declare && !blank && !(declared && slotOpen) && (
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
              {/* one question at a time: the predict row waits for an open slot */}
              {config.predict && !blank && slotOpen && (needPredict
                ? <PredictRow a={a} b={b} onPick={setPredicted} question={`What will ${aiIn} say?`} />
                : <YouSaidItSaid predicted={predicted ?? null} classOf={classOf} aiName={ai} />)}
              <button type="button" data-testid="doodle-guess" style={{ ...BIG, ...(blank || !slotOpen || needPredict ? OFF : {}) }} disabled={blank || !slotOpen || needPredict} onClick={guess}>🔍 Guess</button>
              {/* the count used to be a grey line here; the strip below carries
                  it now, as places that fill in */}
              <MemoryNote world={world} a={a} b={b} />
            </>
          ) : (
            <div className="flex flex-col gap-2" data-testid="doodle-verdict">
              {config.predict
                ? <YouSaidItSaid predicted={predicted ?? null} returned={verdict.classId} classOf={classOf} aiName={ai} />
                : <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>{ai} says: {got?.emoji} {got?.label}</div>}
              <div className="flex items-center gap-2" style={{ fontSize: 13.5, fontWeight: 700, color: MUTED }}>
                {ai === "Your AI" ? "It picked this card from your trays:" : "It picked this card:"} {nearest ? <PixelThumb pixels={cardPixels(nearest)} size={44} title="the card it picked" /> : "?"}
              </div>
              {/* with a prediction beside it, "match" was ambiguous: match what I said, or what I drew? */}
              <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>{config.predict ? `Look at your drawing. Is ${aiIn} right?` : "Does that match your drawing? A guess can be wrong."}</div>
              {hintText && hintedTry === judged && (
                <div role="status" data-testid="doodle-look-again" style={{ fontWeight: 800, fontSize: 14, color: "#9a3412", background: "#ffedd5", borderRadius: 10, padding: "6px 10px" }}>{hintText}</div>
              )}
              {!relabel ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={GREEN} onClick={() => judge("use")}>✅ Yes, it matches</button>
                  {/* with declare the child already said what they drew: no second question */}
                  <button type="button" style={GHOST} onClick={() => (config.declare ? judge("relabel") : setRelabel(true))}>✏️ Not what I drew</button>
                  {/* they said they drew something else and were asked to look
                      again: the one button that fits glows until chosen */}
                  <button type="button" data-testid="doodle-neither" onClick={() => judge("neither")}
                    style={config.declare && declared === "outside" && hintText && hintedTry === judged
                      ? { ...BIG, background: "#ea580c", boxShadow: "0 0 0 4px #fed7aa, 0 3px 0 #9a3412", animation: "ttm-glow-btn 1.2s ease-in-out infinite" }
                      : GHOST}>🚫 Neither group</button>
                  <style>{"@keyframes ttm-glow-btn { 0%,100% { box-shadow: 0 0 0 3px #fed7aa, 0 3px 0 #9a3412 } 50% { box-shadow: 0 0 0 8px #fdba74, 0 3px 0 #9a3412 } }"}</style>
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
              <PredictRow a={a} b={b} onPick={setPredicted} question="What will Concy's AI say?" />
            ) : !verdict ? (
              <>
                <YouSaidItSaid predicted={predicted} classOf={classOf} aiName="Concy's AI" />
                <button type="button" data-testid="doodle-guess" style={BIG} onClick={guess}>🔍 Guess</button>
              </>
            ) : (
              <>
                {/* the prediction stays beside the answer, not replaced by it */}
                <YouSaidItSaid predicted={predicted} returned={verdict.classId} classOf={classOf} aiName="Concy's AI" />
                <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>{ambiguous ? "This one is tricky. Is it a circle? Is it a triangle? Not sure is allowed." : "Look at the drawing. Is Concy's AI right?"}</div>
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
