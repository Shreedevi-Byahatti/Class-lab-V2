/**
 * Lesson 3 "Be the test designer" (docs/ai-studio/g1-2/l3-l7-variety-outline.md):
 *
 *   question  pick what to test (tiny circles / coloured-in circles /
 *             triangles with a gap); kept for this session
 *   test + question   four tries of that kind: two by the child, then the
 *             pad is handed over to a partner who draws unseen, or the child
 *             runs two of Concy's guest drawings (named as such)
 *   claim     which sentence do these four tries allow? (worked out from them)
 *   nexttest  the next question; writes the notebook EvidenceCard
 *
 * Storage uses only records both the release and older code already keep:
 * Card + Trial for every try, and EvidenceCard for "drawn by my partner" and
 * for the notebook line (lib/doodle/schema.ts). Nothing new to lose on a
 * rollback.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { rasterize } from "@/lib/trainer/raster";
import { classify, type Verdict } from "@/lib/trainer/engine";
import { strokesToPixels, isBlank, inputHash } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { getPack } from "@/lib/trainer/packs";
import { addCard, addEvidence, recordTrial, seedPrepared } from "@/lib/doodle/ledger";
import { roleForNewTrial, type DoodleWorld } from "@/lib/doodle/fold";
import { GATE_INITIAL, reduceGate, type GateState } from "@/lib/doodle/checkGate";
import { checkAgreesWithDeclaration, undecidedWrongTries } from "@/lib/doodle/benchChecks";
import type { Judgment, Trial } from "@/lib/doodle/types";
import { stepTries } from "@/lib/doodle/stepTries";
import {
  QUESTION_ORDER, TEST_QUESTIONS, DRAWER_LABEL, bridgeLine, checkKind, claimFor, nextQuestionOptions, noticedLine, partnerTaskId,
  partnerTrialIds, questionFromNoticed, readChosenQuestion, saveChosenQuestion, whoDrew, type TestQuestionId,
} from "@/lib/doodle/testQuestions";
import { useDoodleWorld } from "@/components/concepts/DoodleRecordDiagrams";
import { TrickyDecision } from "./DoodleTrickyList";
import { PlayPrompt, GuessWindow, ShapePicture } from "./DoodlePlay";
import { ActivityChoice } from "./ActivityChoice";
import { CARD, ConcySays, BIG, PixelThumb, noteDoodleBoard, aiNameFor, benchOwner, cardPixels, modelExamples, type ModeProps } from "./DoodleBenchKit";
import { claimSummary, questionSummary } from "@/lib/doodle/boardSummary";

/** The three test questions as pictures (meaning never depends on colour). */
export function QuestionPicture({ id }: { id: TestQuestionId }) {
  const label = TEST_QUESTIONS[id].title;
  return <svg className="play-shape" viewBox="0 0 100 100" role="img" aria-label={label}>
    {id === "tiny" ? <circle cx="50" cy="50" r="12" /> : id === "coloured" ? <circle cx="50" cy="50" r="32" fill="currentColor" /> : <path d="M44 22 14 82H86L60 36" />}
  </svg>;
}

/* ── question: pick what to test ─────────────────────────────────────────── */
export function QuestionPick({ lessonId, onPicked, picked }: { lessonId: string; onPicked: (q: TestQuestionId) => void; picked: TestQuestionId | null }) {
  return <div className="reference-choices reference-picture-choices" data-testid="doodle-question-pick">
    {QUESTION_ORDER.map((q) => <ActivityChoice key={q} label={TEST_QUESTIONS[q].card} selected={picked === q} verdict={picked === q ? "correct" : undefined}
      onClick={() => { saveChosenQuestion(lessonId, q); onPicked(q); }}><QuestionPicture id={q} /></ActivityChoice>)}
  </div>;
}
export function QuestionMode({ ledger, win, taskId }: ModeProps) {
  const [picked, setPicked] = useState<TestQuestionId | null>(() => readChosenQuestion(ledger.lessonId));
  useEffect(() => { win(!!picked); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [picked]);
  return <section className="play-stage reference-practice" data-testid="doodle-question">
    <PlayPrompt>Pick one question to test</PlayPrompt>
    <div className="reference-space">
      <QuestionPick lessonId={ledger.lessonId} picked={picked} onPicked={(q) => { setPicked(q); noteDoodleBoard(ledger.lessonId, taskId, questionSummary({ card: TEST_QUESTIONS[q].card, title: TEST_QUESTIONS[q].title })); }} />
      <p role="status" className="reference-feedback">{picked ? `Good question: ${TEST_QUESTIONS[picked].title.toLowerCase()}. You will test it soon.` : ""}</p>
    </div>
  </section>;
}

/* ── the notebook rows: every try, who drew it, what the AI said ─────────── */
// the tries survive a later lesson teaching a new AI (lib/doodle/stepTries.ts)
function triesFor(world: DoodleWorld, taskId: string, lessonId: string, need?: number): Trial[] {
  return stepTries(world.trialsByModel, world.currentModel?.id, lessonId, [taskId], need);
}
const MARK: Record<Judgment, string> = { matches: "✓", "not-what-i-drew": "✗", neither: "Neither", unclear: "Not sure", "no-result": "No answer" };
export function NotebookRows({ world, trials, taskId }: { world: DoodleWorld; trials: Trial[]; taskId: string }) {
  const partners = partnerTrialIds(world.evidence, taskId);
  return <div className="checked-pictures notebook-rows" data-testid="doodle-notebook-rows">{trials.map((t, i) => {
    const card = t.cardId ? world.cards.get(t.cardId) : undefined;
    const who = whoDrew(t, card, partners);
    return <div className="checked-picture" key={t.id} data-testid={`doodle-notebook-row-${who}`}>
      <span className="picture-number">{i + 1}</span>
      <PixelThumb pixels={card ? cardPixels(card) : null} size={80} title={`Drawing ${i + 1}`} />
      <div className="picture-receipt"><span>AI</span><ShapePicture kind={t.returned} label={`AI said ${t.returned}`} /><span>{MARK[t.judgment]}</span></div>
      <div className="notebook-who">{DRAWER_LABEL[who]}</div>
    </div>;
  })}</div>;
}

/* ── test + question: the designer board ─────────────────────────────────── */
type Who = "partner" | "guest";
export function DesignerTestBoard({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const lessonId = ledger.lessonId;
  const [question, setQuestion] = useState<TestQuestionId | null>(() => readChosenQuestion(lessonId));
  const model = world.currentModel;
  const examples = useMemo(() => modelExamples(world), [world]);
  const need = config.tests ?? 4;
  const mine = Math.min(need, 2);
  const tries = triesFor(world, taskId, lessonId, need);
  const judged = tries.length;
  const pending = model ? undecidedWrongTries(world.trialsByModel.get(model.id) ?? [], taskId, world.trickyDecided) : [];
  // who draws tries 3-4 follows what is already saved, so a reload keeps it
  const partners = partnerTrialIds(world.evidence, taskId);
  const savedWho: Who | null = tries.some((t) => t.cardId && world.cards.get(t.cardId)?.source === "prepared") ? "guest" : tries.some((t) => partners.has(t.id)) ? "partner" : null;
  const [chosenWho, setChosenWho] = useState<Who | null>(null);
  const who = judged >= mine ? (savedWho ?? chosenWho) : null;

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [ready, setReady] = useState(false);
  const [kindNote, setKindNote] = useState<string | null>(null);
  const [declared, setDeclared] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [gate, setGate] = useState<GateState>({ ...GATE_INITIAL, listening: true });
  const [hint, setHint] = useState<string | null>(null);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const ai = aiNameFor(benchOwner(world, config.mode));
  const reset = () => { setStrokes([]); setReady(false); setKindNote(null); setDeclared(null); setVerdict(null); setHint(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); };

  useEffect(() => { win(judged >= need && pending.length === 0); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [judged, pending.length]);

  if (!model || examples.length === 0) {
    const practice = getPack("doodle-practice");
    return <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 12 }} data-testid="doodle-catch-up">
      <ConcySays text="No AI yet. Try my practice AI." />
      <button type="button" data-testid="doodle-use-practice" style={{ ...BIG, alignSelf: "flex-start" }} onClick={() => { if (practice) apply(seedPrepared(ledger, practice, classOrder)); }}>🧠 Use Concy's practice AI</button>
    </div>;
  }
  if (pending.length) return <TrickyDecision pictureLayout trial={pending[0]} world={world} ledger={ledger} apply={apply} classOf={classOf} taskId={taskId} aiName={ai} />;
  if (judged >= need) return <div className="play-stage" data-testid="doodle-test-complete">
    <PlayPrompt done={judged} total={need}>Your test notebook has {judged} tries</PlayPrompt>
    <NotebookRows world={world} trials={tries} taskId={taskId} />
  </div>;
  // no question in this session (another device, a reload): ask here, once
  if (!question) return <section className="play-stage reference-practice" data-testid="doodle-question-inline">
    <PlayPrompt>Which question are you testing?</PlayPrompt>
    <div className="reference-space"><QuestionPick lessonId={lessonId} picked={null} onPicked={setQuestion} /></div>
  </section>;

  const q = TEST_QUESTIONS[question];
  const shape = classOf(q.shape)!;
  if (judged >= mine && !who) return <section className="play-stage reference-practice" data-testid="doodle-hand-over">
    <PlayPrompt done={judged} total={need}>Who draws the next two?</PlayPrompt>
    <div className="reference-space">
      <p className="reference-explanation">A test you did not plan tells you more.</p>
      <div className="reference-choices">
        <ActivityChoice label="My partner" onClick={() => { setChosenWho("partner"); reset(); }} />
        <ActivityChoice label="Concy's guest drawings" onClick={() => { setChosenWho("guest"); reset(); }} />
      </div>
    </div>
  </section>;

  const guestCard = who === "guest" ? getPack(q.guestPack)?.cards[judged - mine] : undefined;
  const guestPixels = guestCard ? rasterize(guestCard.doodle) : null;
  const drawer = who === "partner" ? "partner" : who === "guest" ? "guest" : "me";

  const guess = () => {
    const px = guestPixels ?? pixels;
    const v = classify(examples, classOrder, px, 1);
    if (!v) { setNote("The picture tool gave no result this time."); return; }
    setVerdict(v); setHint(null); setNote(null);
    setGate((g) => reduceGate(g, { type: "guessed", id: `${taskId}:${Date.now()}`, label: v.classId }).state);
  };

  const record = (judgment: Judgment, intended: string | null, corrected: string | null) => {
    if (!verdict) return;
    const px = guestPixels ?? pixels;
    const c = apply(addCard(ledger, guestCard
      ? { source: "prepared", drawnAs: "test", intendedClassId: q.shape, pack: { id: q.guestPack, cardId: guestCard.id }, b64: packPixels(px) }
      : { source: "child", drawnAs: "test", intendedClassId: intended, b64: packPixels(px) }));
    if (!c) return;
    const card = c.ledger.cards.find((x) => x.id === c.id)!;
    const role = roleForNewTrial(world, card, classOrder, inputHash(px));
    const t = apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(px), returned: verdict.classId, judgment, corrected, role, taskId }));
    if (!t) return;
    // "drawn by my partner" is a note on that try, in a record older code keeps
    if (drawer === "partner") apply(addEvidence(t.ledger, { taskId: partnerTaskId(taskId), kind: judgment === "not-what-i-drew" || judgment === "neither" ? "mismatch" : "no-mismatch-found", trialIds: [t.id], noticed: "Drawn by my partner" }, world.evidence.length));
    reset();
  };

  const judge = (kind: "use" | "relabel" | "neither") => {
    if (!verdict) return;
    // Concy's guest drawing: its shape is known, so the check must fit it, every time
    const truth = guestCard ? q.shape : declared;
    if (!truth) return;
    if (!checkAgreesWithDeclaration(kind, verdict.classId, truth)) {
      setHint(guestCard ? `Look again. Concy's guest drew a ${shape.emoji} ${shape.label}.` : drawer === "partner" ? `Look again. You said your partner drew a ${classOf(truth)?.emoji ?? "shape"}.` : "Look again. Is this your shape?");
      return;
    }
    const r = kind === "use" ? reduceGate(gate, { type: "confirm-use" }) : kind === "relabel" ? reduceGate(gate, { type: "confirm-relabel", label: truth }) : reduceGate(gate, { type: "neither" });
    if (!r.judgment) return;
    setGate(r.state);
    const judgment = r.judgment.outcome;
    record(judgment, judgment === "matches" ? verdict.classId : judgment === "not-what-i-drew" ? truth : null, kind === "relabel" ? truth : null);
  };

  const drawingReady = () => {
    const k = checkKind(question, strokes, pixels);
    if (k === "no") { setKindNote(q.refuse); return; }
    setKindNote(null); setReady(true);
  };

  const prompt = drawer === "partner" ? q.partnerPrompt : drawer === "guest" ? "Concy's guest drew this." : q.prompt;
  const showing = guestPixels ?? (ready || verdict ? pixels : null);
  return <div className="play-stage" data-testid={`doodle-designer-${drawer}`}>
    <PlayPrompt done={judged} total={need}>{!verdict ? prompt : "Does it match?"}</PlayPrompt>
    <div className="activity-card">
      <div className="drawing-paper">
        {drawer === "partner" && !ready && !verdict && <div className="notebook-peek" role="status">🙈 No peeking! Look away while your partner draws.</div>}
        {showing ? <PixelThumb pixels={showing} size={170} title={drawer === "guest" ? "Concy's guest's drawing" : drawer === "partner" ? "Your partner's drawing" : "Your drawing"} />
          : <><DrawPad strokes={strokes} onChange={(s) => { setStrokes(s); setKindNote(null); }} label="Draw here" size={170} testId="doodle-test-pad" /><DrawPadControls strokes={strokes} onChange={(s) => { setStrokes(s); setKindNote(null); }} /></>}
      </div>
      <div className="activity-question">
        {!verdict && !guestCard && !ready && <>
          <GuessWindow label={ai} />
          {kindNote && <p role="status" className="kind-note">{kindNote}</p>}
          <button type="button" className="play-button" disabled={blank} onClick={drawingReady}>{drawer === "partner" ? "Done! Hand it back →" : "Drawing ready →"}</button>
        </>}
        {!verdict && (guestCard || ready) && <>
          {!guestCard && <>
            <p className="activity-title">{drawer === "partner" ? "What did your partner draw?" : "What did you draw?"}</p>
            <div className="activity-actions">
              {[a, b].map((c) => <button key={c.id} type="button" data-testid={`doodle-declare-${c.id}`} aria-pressed={declared === c.id} className={`play-button ${declared === c.id ? "" : "secondary"}`} onClick={() => setDeclared(c.id)}>{c.emoji} {c.label}</button>)}
              <button type="button" data-testid="doodle-declare-outside" aria-pressed={declared === "outside"} className={`play-button ${declared === "outside" ? "" : "secondary"}`} onClick={() => setDeclared("outside")}>Something else</button>
              {drawer === "partner" && <button type="button" data-testid="doodle-declare-unsure" aria-pressed={declared === "unsure"} className={`play-button ${declared === "unsure" ? "" : "secondary"}`} onClick={() => setDeclared("unsure")}>Not sure</button>}
            </div>
            {declared && declared !== q.shape && declared !== "unsure" && <p role="status" className="kind-note">{drawer === "partner" ? `This test needs a ${shape.emoji} ${shape.label}. Ask your partner to draw again.` : `This test needs a ${shape.emoji} ${shape.label}. Draw it again.`}</p>}
          </>}
          <button type="button" data-testid="doodle-guess" className="play-button" disabled={!guestCard && !(declared === q.shape || declared === "unsure")} onClick={guess}>Guess!</button>
          {!guestCard && <button type="button" className="play-link" onClick={reset}>{drawer === "partner" ? "Draw it again" : "Change my drawing"}</button>}
        </>}
        {verdict && <div className="activity-question" data-testid="doodle-verdict">
          <GuessWindow label={ai} answer={verdict.classId} />
          {hint && <div className="look-again" role="status" data-testid="doodle-look-again">{hint}</div>}
          {declared === "unsure" && !guestCard
            ? <><p className="activity-title">You were not sure what it was.</p><button type="button" className="play-button" data-testid="doodle-keep-unsure" onClick={() => record("unclear", null, null)}>Keep it as Not sure</button></>
            : <div className="activity-actions">
              <button type="button" className="play-button yes" aria-label="Yes, it matches" onClick={() => judge("use")}>✓ Matches</button>
              <button type="button" className="play-button secondary" aria-label="Not what was drawn" onClick={() => judge("relabel")}>Different</button>
              {!guestCard && <button type="button" data-testid="doodle-neither" className="play-link" onClick={() => judge("neither")}>Neither shape</button>}
            </div>}
        </div>}
      </div>
    </div>
  </div>;
}

/* ── claim: which sentence do the tries allow? ────────────────────────────── */
export function ClaimMode({ config, ledger, world, win, taskId }: ModeProps) {
  const from = config.fromTask?.[0] ?? "four-fair-tries";
  const tries = triesFor(world, from, ledger.lessonId);
  const claim = claimFor(tries);
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === claim.correct;
  const wrongPicks = useRef<string[]>([]);
  useEffect(() => { win(right); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [right]);
  if (!tries.length) return <section className="play-stage"><PlayPrompt>Your notebook is empty</PlayPrompt><p className="reference-explanation">Finish your tests first.</p></section>;
  return <section className="play-stage reference-practice" data-testid={`doodle-claim-${taskId}`}>
    <PlayPrompt>Which sentence do your tries allow?</PlayPrompt>
    <div className="reference-space">
      <NotebookRows world={world} trials={tries} taskId={from} />
      <div className="reference-choices">{claim.options.map((o, i) => <ActivityChoice key={o} label={o} selected={picked === i} verdict={picked === i ? (i === claim.correct ? "correct" : "wrong") : undefined} disabled={right}
        onClick={() => { if (i === claim.correct) noteDoodleBoard(ledger.lessonId, taskId, claimSummary({ wrongPicks: wrongPicks.current, right: o })); else wrongPicks.current.push(o); setPicked(i); }} />)}</div>
      <p role="status" className="reference-feedback">{picked === null ? "" : right ? (claim.unsure ? `Yes. Not sure tries are kept, but not counted.` : "Yes. That is what these tries show.") : claim.feedback[picked]}</p>
    </div>
  </section>;
}

/* ── nexttest: the next question, and the notebook page ───────────────────── */
const NOTEBOOK_TASK = "notebook";
export function notebookFor(world: DoodleWorld, lessonId: string) {
  return world.evidence.filter((e) => e.lessonId === lessonId && e.taskId === NOTEBOOK_TASK).sort((x, y) => x.at - y.at).slice(-1)[0];
}
export function NextTestMode({ config, ledger, world, apply, win }: ModeProps) {
  const from = config.fromTask?.[0] ?? "four-fair-tries";
  const lessonId = ledger.lessonId;
  const tries = triesFor(world, from, lessonId);
  const saved = notebookFor(world, lessonId);
  const savedForThese = saved && tries.length > 0 && tries.every((t) => saved.trialIds.includes(t.id));
  const question = readChosenQuestion(lessonId) ?? questionFromNoticed(saved?.noticed);
  const title = question ? TEST_QUESTIONS[question].title : "Fresh drawings";
  useEffect(() => { win(!!savedForThese); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [savedForThese]);
  const choose = (next: string) => {
    if (savedForThese || !tries.length) return;
    const claim = claimFor(tries);
    apply(addEvidence(ledger, { taskId: NOTEBOOK_TASK, kind: claim.matched < claim.clear ? "mismatch" : "no-mismatch-found", trialIds: tries.map((t) => t.id), noticed: noticedLine(title, claim), nextTry: next }, world.evidence.length));
  };
  if (savedForThese) return <section className="play-stage" data-testid="doodle-notebook-saved"><PlayPrompt>Your notebook page is saved</PlayPrompt><NotebookPage world={world} lessonId={lessonId} /></section>;
  return <section className="play-stage reference-practice" data-testid="doodle-next-test">
    <PlayPrompt>What would you test next?</PlayPrompt>
    <div className="reference-space">
      <p className="reference-explanation">A next question is a plan, not an answer.</p>
      <div className="reference-choices">{nextQuestionOptions(question).map((o) => <ActivityChoice key={o} label={o} onClick={() => choose(o)} />)}</div>
    </div>
  </section>;
}

/** The child's notebook page: their question, every try, the sentence their
 *  tries allow and their next question. Read-only, from saved records. */
export function NotebookPage({ world, lessonId }: { world: DoodleWorld; lessonId: string }) {
  const page = notebookFor(world, lessonId);
  const tries = page ? page.trialIds.flatMap((id) => [...world.trialsByModel.values()].flat().filter((t) => t.id === id)) : [];
  if (!page) return <p className="reference-explanation" data-testid="doodle-notebook-empty">Your notebook page appears after your tests.</p>;
  return <div className="notebook-page" data-testid="doodle-notebook-page">
    <p className="notebook-line">📓 {page.noticed}</p>
    <NotebookRows world={world} trials={tries} taskId="four-fair-tries" />
    {page.nextTry && <p className="notebook-line">Next question: {page.nextTry}</p>}
  </div>;
}
/** Recap diagram: the notebook page on the lesson's last slide. */
export function NotebookDiagram({ projectId, title }: { projectId?: string; title?: string }) {
  const world = useDoodleWorld(projectId);
  return <section className="play-stage reference-scene reference-recap"><PlayPrompt>{title ?? "Your test notebook"}</PlayPrompt><div className="reference-space">{projectId ? <NotebookPage world={world} lessonId={projectId} /> : null}</div></section>;
}

/** Lesson 4's opening card: the question the child saved in Lesson 3 (bridgeLine). */
export function L4BridgeDiagram({ projectId, title }: { projectId?: string; title?: string }) {
  const world = useDoodleWorld(projectId);
  const page = notebookFor(world, "doodle-l3-tester");
  return <section className="play-stage reference-scene" data-testid="doodle-l4-bridge"><PlayPrompt>{title ?? "From your notebook"}</PlayPrompt>
    <div className="reference-space"><p className="notebook-line">📓 {bridgeLine(page?.nextTry)}</p></div>
  </section>;
}
