/* ─── Module 8 L5 "Sounds Right?" Studio boards (batch 8.4) ─────────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L4: every reply
 * is the practice machine's, badged SIMULATION; the passage, the replies and
 * their keys come from the server (data/buddy/voice-l5-sim.json, drift-tested);
 * nothing completes, pays XP or claims anything.
 *   1 · Three Smooth Replies (prepared R12-R14: the claim-check board with a
 *                             hunch first, BuddyClaimCheck.tsx)
 *   2 · The Missing Source   (prepared R15 absent id, R15c the named note IS
 *                             the proof, R15b real id that is
 *                             about something else; no fake page is shown)
 *   3 · My Warning List      (owned: opens on the child's Check Log; the list is
 *                             3+ of 5 habits; two notes saved on the card version, and
 *                             one real check SUBMITTED for the teacher)
 * Boards 2 and 3 are ONE question per screen (2026-10-29): answers fold into
 * pills, the board's own verb is the one primary button, and the bottom band
 * (boardCta.ts) is the only "next". */
import { useEffect, useMemo, useState } from "react";
import { Choice, Note } from "./HatchStage";
import "./BuddyBoardsL5.css";
import SIM from "@/data/buddy/voice-l5-sim.json";
// the child's card notes come from plants@p1 (the only child packet), as in L4
import L3SIM from "@/data/buddy/voice-l3-sim.json";
import { MISSING_SOURCE_CASES, readLab, writeLab, type ChecklistLab, type CheckMineLab, type CitationCase, type CitationLab } from "@/lib/buddy/labs";
import { CAPS, CHECKLIST_CHOICES, CHECKLIST_MIN, CHECK_REASONS, CHECK_REASON_LABEL, NOTE_LABEL, VERDICTS, VERDICT_LABEL, WORDING_CHOICES, type VerdictId } from "@/lib/buddy/options";
import { complete } from "@/lib/buddy/claimKey";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import {
  AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, StepCard, TapSentences, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep,
} from "./buddyParts";

type Fixture = (typeof SIM.fixtures)[number] & { citation?: { cited: string; existsInTrusted: boolean; supportsClaim: boolean } };
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)! as Fixture;
const PASSAGE = SIM.content.passage;

const REASON_EMOJI: Record<string, string> = { "says-same": "🤝", "says-opposite": "↔️", "not-mentioned": "🤷", "wrong-sentence": "🔀", "claim-too-big": "📏" };
const VERDICT_EMOJI: Record<string, string> = { supported: "✅", contradicted: "❌", "not-in-notes": "🤷" };

/* ─── 2 · The Missing Source (prepared) ────────────────────────────────────
 * ONE reply at a time, ONE question per screen. The steps are the phases of
 * the reply on screen (the same five for every reply, so the number of steps
 * never tells which reply names a real proof):
 *   📖 open the note it names → ⚖️ is it proof? → 💭 why not? → 🗳️ verdict → 📝 notes
 * A reply whose named note IS the proof is finished at "is it proof?". */
// 8.4a: R15c's named note IS the proof, so "it names a note" never means "wrong"
const CASES = MISSING_SOURCE_CASES;
const CITE_STEPS: TrackStep[] = [{ icon: "📖", label: "Open it" }, { icon: "⚖️", label: "Is it proof?" }, { icon: "💭", label: "Why not?" }, { icon: "🗳️", label: "Verdict" }, { icon: "📝", label: "Notes" }];

export function MissingSource({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<CitationLab>(() => readLab<CitationLab>(lessonId, taskId, { cases: {}, wrong: [] }));
  const save = (next: CitationLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const done = CASES.every((id) => lab.cases[id]?.correct);
  useEffect(() => { report(done); }, [done, report]);
  const setCase = (id: string, patch: Partial<CitationCase>, wrongTag?: string) => {
    const cur = lab.cases[id] ?? { evidence: [] };
    save({ ...lab, cases: { ...lab.cases, [id]: { ...cur, ...patch } }, wrong: wrongTag && !lab.wrong.includes(wrongTag) ? [...lab.wrong, wrongTag] : lab.wrong });
  };

  /** the reply on screen: the first unfinished one (the last, once all are done) */
  const [idx, setIdx] = useState(() => { const n = CASES.findIndex((x) => !lab.cases[x]?.correct); return n < 0 ? CASES.length - 1 : n; });
  const id = CASES[idx];
  const f = fx(id);
  const cite = f.citation!;
  const c = lab.cases[id] ?? { evidence: [] };
  const named = PASSAGE.sentences.find((s) => s.id === cite.cited);
  // the right answer to "is that note proof?" is the case's own
  const proofAnswer = cite.supportsClaim ? "yes" : "no";
  const proofRight = c.proof === proofAnswer;
  const whyRight = c.why === f.key.reason;
  const notesWrong = !!c.checked && !c.correct;
  /** after the verdict, a "supported" / "contradicted" one asks for the notes */
  const [toNotes, setToNotes] = useState(false);
  /** what the child tapped on this screen, committed by the bottom band's Next */
  const [pick, setPick] = useState<string | null>(null);
  const phase = c.correct ? 5 : !c.opened ? 0 : !proofRight ? 1 : !whyRight ? 2 : !toNotes ? 3 : 4;
  useEffect(() => { setPick(phase === 3 ? c.verdict ?? null : null); }, [id, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setToNotes(false); }, [id]);

  const judge = (verdict: string, evidence: string[]) => {
    const ok = verdict === f.key.verdict
      && (f.key.verdict === "not-in-notes" ? evidence.length === 0 : evidence.length > 0 && evidence.every((x) => f.key.evidence.includes(x)));
    setCase(id, { verdict, evidence, checked: true, correct: ok }, ok ? undefined : `${id}-notes`);
  };
  const commit = () => {
    if (!pick) return;
    if (phase === 1) {
      const v = pick as "yes" | "no";
      setCase(id, v === proofAnswer && cite.supportsClaim
        // there AND about the claim: that note is the proof, and the case is done
        ? { proof: v, verdict: "supported", evidence: [cite.cited], checked: true, correct: true }
        : { proof: v }, v !== proofAnswer ? `${id}-proof` : undefined);
    } else if (phase === 2) {
      setCase(id, { why: pick }, pick !== f.key.reason ? `${id}-why` : undefined);
    } else if (phase === 3) {
      if (pick === "not-in-notes") judge(pick, []);
      else { setCase(id, { verdict: pick, checked: false }); setToNotes(true); }
    }
  };
  /** back one screen: everything here is local to this device, nothing is on the server */
  const back = phase === 1 ? () => setCase(id, { opened: false, proof: undefined })
    : phase === 2 ? () => setCase(id, { proof: undefined, why: undefined })
    : phase === 3 ? () => setCase(id, { why: undefined, verdict: undefined, evidence: [], checked: false })
    : phase === 4 ? () => setToNotes(false)
    : undefined;

  const proofWarn = c.proof && !proofRight ? (proofAnswer === "yes" ? "The note is there. Read it again: is it about this claim?" : named ? "Read the note it names. Is it about this claim?" : "A note that is not there cannot prove anything.") : null;
  const whyWarn = c.why && !whyRight ? (named ? "The note is real. What is it about?" : "Is there any note with that id?") : null;
  useStepCta(taskId,
    phase === 0 ? { label: "Open the note first", disabled: true }
    : phase === 1 ? (!pick ? { label: "Pick one first", disabled: true, back } : pick === c.proof && !proofRight ? { label: "Pick the other one", disabled: true, back } : { label: "Next →", onClick: commit, back })
    : phase === 2 ? (!pick ? { label: "Pick one first", disabled: true, back } : pick === c.why && !whyRight ? { label: "Pick another reason", disabled: true, back } : { label: "Next →", onClick: commit, back })
    : phase === 3 ? (!pick ? { label: "Pick one first", disabled: true, back }
      : notesWrong && pick === "not-in-notes" && c.verdict === "not-in-notes" ? { label: "Pick another one", disabled: true, back } : { label: "Next →", onClick: commit, back })
    : phase === 4 ? (c.evidence.length === 0 ? { label: "Pick a note first", disabled: true, back }
      : notesWrong ? { label: "Change your notes first", disabled: true, back } : { label: "Next →", onClick: () => judge(c.verdict!, c.evidence), back })
    : idx < CASES.length - 1 ? { label: "Next →", onClick: () => setIdx(idx + 1) }
    : { label: "Next step →", onClick: onAdvance, finish: true });
  useBoardSteps(taskId, CITE_STEPS, phase === 5 ? CITE_STEPS.length : phase, back ? () => back() : undefined);

  const kicker = `Reply ${idx + 1} of ${CASES.length}`;
  const pills = [
    ...(phase >= 2 && phase < 5 ? [{ k: `Note ${cite.cited}`, v: named ? "is there" : "is not there" }, { k: "Proof?", v: c.proof === "yes" ? "yes" : "no" }] : []),
    ...(phase >= 3 && phase < 5 && c.why ? [{ k: "Why not", v: CHECK_REASON_LABEL[c.why as keyof typeof CHECK_REASON_LABEL] }] : []),
    ...(phase === 4 && c.verdict ? [{ k: "Verdict", v: VERDICT_LABEL[c.verdict as VerdictId] }] : []),
  ];
  const reply = (
    <>
      <Bubble who="learner">{f.request}</Bubble>
      <Bubble who="buddy" badge={<SimBadge />} testId={`vb-cite-${id}-reply`}>{f.reply}</Bubble>
    </>
  );
  const look = notesWrong && (phase === 3 || phase === 4)
    ? <div data-testid={`vb-cite-${id}-look`}><Note tone="warn">Forget the named note. What do the real notes say about this claim?</Note></div> : null;

  return (
    <BuddyFrame title="The Missing Source" who="Three replies that name a note" at={done ? 2 : CASES.some((x) => lab.cases[x]?.correct) ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <div data-testid={`vb-cite-${id}`}>
        {phase === 0 && (
          <StepCard kicker={kicker} title="This reply names a note" testId={`vb-cite-${id}-open-step`}>
            {reply}
            <p className="hb-hint">A named note sounds like proof. Open it and see.</p>
            <div className="vb-step-actions">
              <button type="button" className="hb-btn is-primary vb-primary" onClick={() => setCase(id, { opened: true })} data-testid={`vb-cite-${id}-open`}>Open the note it names ({cite.cited})</button>
            </div>
          </StepCard>
        )}
        {phase >= 2 && phase < 5 && <AnswerPills items={pills} testId={`vb-cite-${id}-summary`} />}
        {phase === 1 && (
          <StepCard kicker={kicker} title="Is that note proof for the claim?" testId={`vb-cite-${id}-proof-step`}>
            {reply}
            <div data-testid={`vb-cite-${id}-opened`}>
              {named
                ? <p className="vb-crew-note"><b>{named.id}</b> {named.text}</p>
                // no fake link or page: the id is simply not in our notes
                : <Note tone="info">There is no {cite.cited} in our notes. Nothing opens.</Note>}
            </div>
            <BigChoices>
              {(["yes", "no"] as const).map((v) => <BigChoice key={v} emoji={v === "yes" ? "👍" : "👎"} label={v === "yes" ? "Yes, it proves it" : "No, it doesn't"} selected={pick === v} onClick={() => setPick(v)} testId={`vb-cite-${id}-proof-${v}`} />)}
            </BigChoices>
            {proofWarn && <Note tone="warn">{proofWarn}</Note>}
          </StepCard>
        )}
        {phase === 2 && (
          <StepCard kicker={kicker} title="Why not?" testId={`vb-cite-${id}-why-step`}>
            <BigChoices>
              {CHECK_REASONS.map((r) => <BigChoice key={r} emoji={REASON_EMOJI[r]} label={CHECK_REASON_LABEL[r]} selected={pick === r} onClick={() => setPick(r)} testId={`vb-cite-${id}-why-${r}`} />)}
            </BigChoices>
            {whyWarn && <Note tone="warn">{whyWarn}</Note>}
          </StepCard>
        )}
        {phase === 3 && (
          <StepCard kicker={kicker} title="Forget the named note. What do the real notes say?" testId={`vb-cite-${id}-notes`}>
            {reply}
            <BigChoices>
              {VERDICTS.map((v) => <BigChoice key={v} emoji={VERDICT_EMOJI[v]} label={VERDICT_LABEL[v]} selected={pick === v} onClick={() => setPick(v)} testId={`vb-cite-${id}-verdict-${v}`} />)}
            </BigChoices>
            {look}
          </StepCard>
        )}
        {phase === 4 && (
          <StepCard kicker={kicker} title="Which real notes show it?" testId={`vb-cite-${id}-notes`}>
            <div className="hb-col vb-l5-grid">
              {PASSAGE.sentences.map((s) => {
                const on = c.evidence.includes(s.id);
                return <Choice key={s.id} label={`${s.id}  ${s.text}`} selected={on} verdict={on && notesWrong ? "wrong" : undefined}
                  onClick={() => setCase(id, { evidence: on ? c.evidence.filter((x) => x !== s.id) : [...c.evidence, s.id], checked: false })} testId={`vb-cite-${id}-evidence-${s.id}`} />;
              })}
            </div>
            {look}
          </StepCard>
        )}
        {phase === 5 && (
          <StepCard kicker={kicker} title="Checked" testId={`vb-cite-${id}-result`}>
            <span className="vb-chip" data-testid={`vb-cite-${id}-ok`}>checked ✓</span>
            {reply}
            {cite.supportsClaim
              ? <Note tone="ok">It is there, and it says the same thing: that named note is real proof. Opening it is how you know.</Note>
              : <Note tone="ok">{f.key.verdict === "supported" ? `A real note does show it: ${c.evidence.join(", ")}. The named note was the wrong proof.` : "Our notes don't cover it, so it is not in the notes. Not false: just not proved."}</Note>}
            {done && <Note tone="ok">A named note must be there AND be about the claim. Checking the real notes is what counts.</Note>}
          </StepCard>
        )}
      </div>
    </BuddyFrame>
  );
}

/* ─── 3 · My Warning List (owned) ──────────────────────────────────────────
 * ONE question per screen. Steps:
 *   🧾 Check Log → ✅ My list (habits, then the words for L6, then SAVE) →
 *   💬 Ask (one real question) → 🔍 Check (claim, verdict, notes, why) →
 *   📨 Send (one real check, for the teacher). */
/** Habits that are NOT on a warning list (client-only: refused with a reason,
 *  never sent). Q8's misconceptions, as list items. */
const NOT_ON_LIST = [
  { id: "call-false", label: "Call every sure answer false", why: "A warning sign means check it, not call it false." },
  { id: "trust-long", label: "Trust the longest answer", why: "Long or short, an answer still needs checking." },
] as const;
/** 8.4a: the two habits that do not belong sit among the five that do, so
 *  where a choice is never says what it is. */
const LIST_ORDER = ["identify-claim", "call-false", "find-evidence", "check-numbers", "trust-long", "state-limits", "open-named-note"] as const;
const REVIEW_LINE = { "looks-right": "Your teacher looked: looks right ✓", "lets-talk": "Your teacher wants to talk about this 💬" } as const;
const LIST_STEPS: TrackStep[] = [{ icon: "🧾", label: "Check Log" }, { icon: "✅", label: "My list" }, { icon: "💬", label: "Ask" }, { icon: "🔍", label: "Check" }, { icon: "📨", label: "Send" }];
const FRAMES = ["What do roots take in from the soil?", "How does water get to the leaves?", "Tell me one fact about leaves."];
const ALL_PLANTS = L3SIM.content.packet.sentences.map((s) => ({ id: s.id, text: s.text }));
type View = "log" | "habits" | "words" | "saved" | "ask" | "claim" | "verdict" | "notes" | "reason" | "send";
/** the step of the track each screen belongs to (the claim screens share one) */
const STEP_OF: Record<View | "result", number> = { log: 0, habits: 1, words: 1, saved: 1, ask: 2, claim: 3, verdict: 3, notes: 3, reason: 3, send: 4, result: 5 };

export function MyWarningList({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const listKey = `${taskId}::list`;
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<ChecklistLab>(() => readLab<ChecklistLab>(lessonId, listKey, { checklist: [], wording: [], wrong: [] }));
  const save = (next: ChecklistLab) => { setLab(next); writeLab(lessonId, listKey, next); };
  // the one real check lives under the step's own key (the recap reads it there)
  const [mine, setMine] = useState<CheckMineLab>(() => readLab<CheckMineLab>(lessonId, taskId, { draft: { evidence: [] } }));
  const saveMine = (next: CheckMineLab) => { setMine(next); writeLab(lessonId, taskId, next); };
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [submitNote, setSubmitNote] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<View>("log");
  const [claimHint, setClaimHint] = useState(false);
  useEffect(() => { report(false); }, [report]);

  const saved = lab.noteIds && state ? state.facts.filter((f) => lab.noteIds!.includes(f.id)) : [];
  const listSaved = saved.length === 2;
  const habits = CHECKLIST_CHOICES.filter((c) => lab.checklist.includes(c)).length;
  const listReady = habits >= CHECKLIST_MIN && lab.wording.length > 0;
  // the checks already sent (this board's own check, once sent, is not "so far")
  const logSoFar = state ? state.facts.filter((f) => f.kind === "check" && f.id !== mine.submittedFactId) : [];
  const toggle = (k: "checklist" | "wording", id: string) => save({ ...lab, [k]: lab[k].includes(id) ? lab[k].filter((x) => x !== id) : [...lab[k], id] });

  const conv = mine.conversationId && state ? state.conversations.find((c) => c.id === mine.conversationId) : undefined;
  const buddy = conv?.turns.find((t) => t.id === mine.buddyTurnId);
  const learner = conv?.turns.find((t) => t.role === "learner");
  const replyText = buddy && !buddy.textRemoved ? buddy.text ?? "" : null;
  const sentences = replyText ? sentencesOf(replyText) : [];
  // a claim tells something; a sentence that only asks is not a claim
  const claimable = sentences.filter((s) => !s.trim().endsWith("?"));
  // the proof comes from the notes this card was given (its packed sentence ids)
  const notes = useMemo(() => {
    const ids = ((card?.fields as { sentenceIds?: string[] } | undefined)?.sentenceIds ?? []);
    return ALL_PLANTS.filter((s) => ids.includes(s.id));
  }, [card]);
  const submitted = mine.submittedFactId && state ? state.facts.find((f) => f.id === mine.submittedFactId) : undefined;
  const draft = mine.draft;
  const setDraft = (patch: Partial<CheckMineLab["draft"]>) => saveMine({ ...mine, draft: { ...draft, ...patch, checked: false } });

  // a list already on the card (e.g. after a reload) opens on its own screen, a sent check on its result
  useEffect(() => {
    if (listSaved) setView((v) => (v === "log" || v === "habits" || v === "words" ? (submitted ? "ask" : "saved") : v));
  }, [listSaved, !!submitted]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveNotes = async () => {
    if (!state || !card || !listReady) return;
    // the two ids are reused by "Try again" until the server keeps both, so a
    // lost reply never saves a second list (review F2)
    const ids = lab.pendingNoteIds?.length === 2 ? lab.pendingNoteIds : [newActionKey(), newActionKey()];
    const withPending: ChecklistLab = { ...lab, pendingNoteIds: ids };
    save(withPending);
    setBusy(true); setNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [
      { id: ids[0], kind: "note", cardVersionId: card.id, data: { noteKind: "checklist", choices: CHECKLIST_CHOICES.filter((c) => lab.checklist.includes(c)) }, text: null },
      { id: ids[1], kind: "note", cardVersionId: card.id, data: { noteKind: "uncertainty-wording", choices: WORDING_CHOICES.filter((c) => lab.wording.includes(c)) }, text: null },
    ] });
    setBusy(false);
    // a 200 carries one status per fact: both notes must be kept (review F3)
    if (ids.every((id) => factKept(r, id))) {
      save({ ...withPending, noteIds: ids, pendingNoteIds: undefined, savedRevision: card.revision });
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setNote({ tone: "ok", text: `Saved on card version ${card.revision}: your warning list and the words for when it is not sure. The card itself did not change.` });
    } else {
      setNote({ tone: "warn", text: "Your list was not saved. Your choices are still here. Try again." });
    }
  };

  const record = (done: { conversationId: string; buddyTurnId: string } | null) => {
    if (!done || !card) return;
    setMessage("");
    saveMine({ conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, revision: card.revision, draft: { evidence: [] }, noClaim: false });
  };
  const ask = async () => { if (!card || !message.trim()) return; record(await turn.ask({ cardId: card.id, message: message.trim(), conversationId: "new", expectedHead: null })); };
  const retry = async () => record(await turn.ask("retry"));

  const submit = async () => {
    if (!state || !card || !mine.conversationId || !mine.buddyTurnId || draft.claim === undefined || !complete(draft)) return;
    // one id per check, reused by "Try again" until the server keeps it, so a
    // lost reply never sends a second check (review F2)
    const id = mine.pendingFactId ?? newActionKey();
    const withPending: CheckMineLab = { ...mine, pendingFactId: id };
    saveMine(withPending);
    setBusy(true); setSubmitNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "check", cardVersionId: card.id, conversationId: mine.conversationId,
      data: { turnId: mine.buddyTurnId, verdict: draft.verdict, sentenceIds: draft.evidence, reasonId: draft.reason },
      text: { claim: sentences[draft.claim] },
    }] });
    setBusy(false);
    // a 200 carries one status per fact: only inserted/existing is kept (review F3)
    if (factKept(r, id)) {
      saveMine({ ...withPending, submittedFactId: id, pendingFactId: undefined });
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setSubmitNote({ tone: "ok", text: "Submitted for your teacher to look at. Software does not mark it right or wrong." });
    } else {
      setSubmitNote({ tone: "warn", text: "The check was not saved. Your choices are still here. Try again." });
    }
  };

  const inCheck = view === "ask" || view === "claim" || view === "verdict" || view === "notes" || view === "reason" || view === "send";
  const screen: View | "result" = submitted && inCheck ? "result" : view;
  const noClaim = replyText !== null && (claimable.length === 0 || !!mine.noClaim);
  const stopped = !!turn.note?.stop;
  const ready = !!state && !!card;
  // back one screen, only where nothing on the screen is saved yet
  const back: (() => void) | undefined = !ready ? undefined
    : screen === "habits" ? () => setView("log")
    : screen === "words" ? () => setView("habits")
    : screen === "ask" && !mine.conversationId && listSaved ? () => setView("saved")
    : screen === "claim" ? () => setView("ask")
    : screen === "verdict" ? () => setView("claim")
    : screen === "notes" ? () => setView("verdict")
    : screen === "reason" ? () => setView(draft.verdict === "not-in-notes" ? "verdict" : "notes")
    : screen === "send" ? () => setView("reason")
    : undefined;
  useStepCta(taskId, !ready ? null
    : screen === "log" ? { label: "Next →", onClick: () => setView("habits") }
    : screen === "habits" ? (habits < CHECKLIST_MIN ? { label: `Pick ${CHECKLIST_MIN} habits first`, disabled: true, back } : { label: "Next →", onClick: () => setView("words"), back })
    : screen === "words" ? { label: busy ? "Saving…" : "Save your list first", disabled: true, back }
    : screen === "saved" ? { label: "Next →", onClick: () => setView("ask") }
    : screen === "ask" ? (stopped ? { label: "Let's pause here", disabled: true }
      : !mine.conversationId ? { label: turn.sending ? "Your buddy is answering…" : "Ask your buddy first", disabled: true, back }
      : { label: "Next →", onClick: () => setView("claim") })
    : screen === "claim" ? (noClaim ? { label: "Next step →", onClick: onAdvance, finish: true }
      : draft.claim === undefined ? { label: "Tap a sentence first", disabled: true, back } : { label: "Next →", onClick: () => setView("verdict"), back })
    : screen === "verdict" ? (!draft.verdict ? { label: "Pick one first", disabled: true, back } : { label: "Next →", onClick: () => setView(draft.verdict === "not-in-notes" ? "reason" : "notes"), back })
    : screen === "notes" ? (draft.evidence.length === 0 ? { label: "Pick a note first", disabled: true, back } : { label: "Next →", onClick: () => setView("reason"), back })
    : screen === "reason" ? (!draft.reason ? { label: "Pick one first", disabled: true, back } : { label: "Next →", onClick: () => setView("send"), back })
    : screen === "send" ? { label: busy ? "Sending…" : "Send your check first", disabled: true, back }
    : { label: "Next step →", onClick: onAdvance, finish: true });
  useBoardSteps(taskId, ready ? LIST_STEPS : null, STEP_OF[screen], back ? () => back() : undefined);

  const claimText = draft.claim !== undefined ? sentences[draft.claim] : undefined;
  const checkPills = [
    ...(claimText ? [{ k: "Claim", v: `“${claimText}”` }] : []),
    ...(draft.verdict && screen !== "verdict" ? [{ k: "Verdict", v: VERDICT_LABEL[draft.verdict as VerdictId] }] : []),
    ...(draft.verdict && screen !== "verdict" && screen !== "notes" ? [{ k: "Proof", v: draft.evidence.join(", ") || "no note" }] : []),
    ...(draft.reason && screen === "send" ? [{ k: "Why", v: CHECK_REASON_LABEL[draft.reason as keyof typeof CHECK_REASON_LABEL] }] : []),
  ];
  const replyBubbles = learner && buddy && (
    <>
      <Bubble who="learner">{learner.textRemoved ? <em>(text removed)</em> : learner.text}</Bubble>
      <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card version {mine.revision}</span></>} testId="vb-list-reply-text">{replyText ?? <em>(text removed)</em>}</Bubble>
    </>
  );

  return (
    <BuddyFrame title="My Warning List" who="Your list, then one real check" at={listSaved ? (submitted ? 2 : 1) : 0} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-list" />
      {load.kind === "no-session" && (
        <StepCard title="Your buddy lives on the server" testId="vb-list-no-session">
          <p className="hb-hint">My Warning List needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </StepCard>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-list" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`)} />
      )}
      {ready && screen === "log" && (
        <StepCard kicker="Your Check Log" title="Your Check Log so far" testId="vb-list-log">
          <span className="vb-chip" data-testid="vb-list-revision">version {card.revision}</span>
          {logSoFar.length === 0
            ? <p className="hb-hint" data-testid="vb-list-log-empty">No checks sent yet. Lesson 4's Check My Buddy is where your first one goes. You can still make your list.</p>
            : logSoFar.slice(-3).map((f) => (
              <dl className="vb-log" key={f.id} data-testid={`vb-list-log-${f.id}`}>
                <dt>Claim</dt><dd>{f.textRemoved ? <em>the words were removed</em> : `“${(f.text as { claim?: string } | null)?.claim ?? ""}”`}</dd>
                <dt>Verdict</dt><dd>{VERDICT_LABEL[f.data.verdict as VerdictId] ?? "?"}</dd>
                <dt>Teacher</dt><dd>{f.review ? REVIEW_LINE[f.review.mark] : "Waiting for your teacher to look."}</dd>
              </dl>
            ))}
          <p className="hb-hint">What did you do to check? Your warning list is those habits, written down.</p>
          <Note tone="info">Your check goes to your teacher. A check that finds everything right is good work too. In this preview nothing counts.</Note>
        </StepCard>
      )}
      {ready && screen === "habits" && (
        <StepCard kicker="My warning list" title="When a reply sounds sure, I will…" testId="vb-list-make">
          <p className="hb-hint">Pick the habits you will really use: at least three.</p>
          <div className="hb-col vb-l5-grid">
            {LIST_ORDER.map((id) => {
              const bad = NOT_ON_LIST.find((x) => x.id === id);
              return bad
                ? <Choice key={id} label={bad.label} selected={false} verdict={lab.wrong.includes(id) ? "wrong" : undefined}
                    onClick={() => save({ ...lab, wrong: lab.wrong.includes(id) ? lab.wrong : [...lab.wrong, id] })} testId={`vb-list-item-${id}`} />
                : <Choice key={id} label={NOTE_LABEL[id as (typeof CHECKLIST_CHOICES)[number]]} selected={lab.checklist.includes(id)} onClick={() => toggle("checklist", id)} testId={`vb-list-item-${id}`} />;
            })}
          </div>
          {NOT_ON_LIST.filter((x) => lab.wrong.includes(x.id)).map((x) => <div key={x.id} data-testid={`vb-list-refused-${x.id}`}><Note tone="warn">{x.why}</Note></div>)}
          {habits < CHECKLIST_MIN && <p className="hb-hint" data-testid="vb-list-need">{habits} picked. A warning list needs at least {CHECKLIST_MIN} habits.</p>}
        </StepCard>
      )}
      {ready && screen === "words" && (
        <>
          <AnswerPills items={[{ k: "Habits", v: `${habits} picked` }]} testId="vb-list-summary" />
          <StepCard kicker="My warning list" title="When the notes don't cover it, my buddy should…" testId="vb-list-words">
            <p className="hb-hint">This goes with your list to Lesson 6.</p>
            <div className="hb-col">
              {WORDING_CHOICES.map((c) => <Choice key={c} label={NOTE_LABEL[c]} selected={lab.wording.includes(c)} onClick={() => toggle("wording", c)} testId={`vb-list-wording-${c}`} />)}
            </div>
            {/* the board's one activity button: saving the list is the work here */}
            <div className="vb-step-actions">
              <button type="button" className="hb-btn is-primary vb-primary" disabled={!listReady || busy} onClick={() => void saveNotes()} data-testid="vb-list-save">{busy ? "Saving…" : "Save on my card"}</button>
            </div>
            {note && <div data-testid="vb-list-note"><Note tone={note.tone}>{note.text}</Note></div>}
          </StepCard>
        </>
      )}
      {ready && screen === "saved" && listSaved && (
        <StepCard kicker="Saved" title="My warning list" testId="vb-list-saved">
          <span className="vb-chip">card version {lab.savedRevision}</span>
          {/* two groups: the checklist, and the words for when it is not sure (for L6) */}
          {(["checklist", "uncertainty-wording"] as const).map((kind) => {
            const f = saved.find((x) => x.data.noteKind === kind);
            if (!f) return null;
            return (
              <div key={kind} data-testid={`vb-list-saved-${kind}`}>
                <span className="hb-label">{kind === "checklist" ? "When a reply sounds sure, I will…" : "When the notes don't cover it, my buddy should…"}</span>
                <ul className="vb-notes">{((f.data.choices as string[] | undefined) ?? []).map((c) => <li key={c}>{NOTE_LABEL[c as keyof typeof NOTE_LABEL] ?? c}</li>)}</ul>
              </div>
            );
          })}
          {note && <div data-testid="vb-list-note"><Note tone={note.tone}>{note.text}</Note></div>}
        </StepCard>
      )}
      {ready && screen === "ask" && (
        stopped
          // the help path stops the flow calmly: its own card, nothing to retry.
          // Monitor, never block: a quiet way to ask something else (as in L3/L4).
          ? <StepCard title="Let's pause here" testId="vb-list-stop"><TurnNoteView note={turn.note!} testId="vb-list-turn-note" /><button type="button" className="vb-pill-undo" style={{ marginTop: 10 }} onClick={() => turn.setNote(null)} data-testid="vb-list-stop-continue">Ask a different question</button></StepCard>
          : learner && buddy
            ? (
              <StepCard kicker="Your buddy answered" title="Here is the reply" testId="vb-list-reply">
                {replyBubbles}
                {turn.note && <TurnNoteView note={turn.note} testId="vb-list-turn-note" />}
                <div className="vb-step-actions">
                  <button type="button" className="vb-pill-undo" onClick={() => saveMine({ draft: { evidence: [] } })} data-testid="vb-list-ask-again">Ask a different question</button>
                </div>
              </StepCard>
            )
            : (
              <StepCard kicker="One real check" title="Ask your buddy a question" testId="vb-list-ask">
                <div className="hb-row vb-wrap">{FRAMES.map((fr, i) => <button key={fr} type="button" className="vb-frame" onClick={() => setMessage(fr)} data-testid={`vb-list-frame-${i}`}>{fr}</button>)}</div>
                <label className="vb-field">
                  <span>Your question ({message.length}/{CAPS.question})</span>
                  <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={turn.sending} data-testid="vb-list-question" />
                </label>
                <div className="vb-step-actions">
                  <button type="button" className="hb-btn is-primary vb-primary" disabled={!message.trim() || turn.sending} onClick={() => void ask()} data-testid="vb-list-ask-btn">{turn.sending ? "Waiting for the buddy…" : "Ask in a fresh chat"}</button>
                  {turn.note?.retry && <button type="button" className="vb-pill-undo" disabled={turn.sending} onClick={() => void retry()} data-testid="vb-list-retry">Try again</button>}
                </div>
                {turn.note && <TurnNoteView note={turn.note} testId="vb-list-turn-note" />}
              </StepCard>
            )
      )}
      {ready && screen === "claim" && (
        noClaim
          ? (
            <StepCard title="No claim to check" testId="vb-list-no-claim">
              <Note tone="info">No claim to check in this reply, so there is nothing to send. That is fine: if your buddy's job is to ask first, it is doing its job. Ask it something else, or change its job in Lesson 2.</Note>
              {claimable.length > 0 && <div className="vb-step-actions"><button type="button" className="vb-pill-undo" onClick={() => saveMine({ ...mine, noClaim: false })} data-testid="vb-list-claim-after-all">Pick a sentence after all</button></div>}
            </StepCard>
          )
          : (
            <StepCard kicker="Check one claim" title="Tap the sentence that is a claim" testId="vb-list-pick-step">
              <Bubble who="buddy" badge={<SimBadge />} testId="vb-list-reply-text">
                <TapSentences text={replyText ?? ""} picked={claimText} enabled prefix="vb-list-claim"
                  onPick={(s) => { if (s.trim().endsWith("?")) { setClaimHint(true); return; } setClaimHint(false); setDraft({ claim: sentences.indexOf(s) }); }} />
              </Bubble>
              {claimHint && draft.claim === undefined && <p className="hb-hint">A question is not a claim: pick a sentence that tells you something.</p>}
              <div className="vb-step-actions"><button type="button" className="vb-pill-undo" onClick={() => saveMine({ ...mine, noClaim: true, draft: { evidence: [] } })} data-testid="vb-list-claim-none">This reply has no claim to check</button></div>
            </StepCard>
          )
      )}
      {ready && (screen === "verdict" || screen === "notes" || screen === "reason" || screen === "send") && <AnswerPills items={checkPills} testId="vb-list-summary" />}
      {ready && screen === "verdict" && (
        <StepCard kicker="Check one claim" title="What do the notes say about it?" testId="vb-list-verdict-step">
          <BigChoices>
            {VERDICTS.map((v) => <BigChoice key={v} emoji={VERDICT_EMOJI[v]} label={VERDICT_LABEL[v]} selected={draft.verdict === v}
              onClick={() => setDraft({ verdict: v, evidence: v === "not-in-notes" ? [] : draft.evidence })} testId={`vb-list-verdict-${v}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {ready && screen === "notes" && (
        <StepCard kicker="Check one claim" title="Which note shows it?" testId="vb-list-notes-step">
          <div className="hb-col vb-l5-grid">
            {notes.map((n) => {
              const on = draft.evidence.includes(n.id);
              return <Choice key={n.id} label={`${n.id}  ${n.text}`} selected={on} onClick={() => setDraft({ evidence: on ? draft.evidence.filter((x) => x !== n.id) : [...draft.evidence, n.id] })} testId={`vb-list-evidence-${n.id}`} />;
            })}
          </div>
        </StepCard>
      )}
      {ready && screen === "reason" && (
        <StepCard kicker="Check one claim" title="Why?" testId="vb-list-reason-step">
          <BigChoices>
            {CHECK_REASONS.map((r) => <BigChoice key={r} emoji={REASON_EMOJI[r]} label={CHECK_REASON_LABEL[r]} selected={draft.reason === r} onClick={() => setDraft({ reason: r })} testId={`vb-list-reason-${r}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {ready && screen === "send" && (
        <StepCard kicker="Your check" title="Send it to your teacher" testId="vb-list-send-step">
          <p className="hb-hint">Your teacher looks at it. Software does not mark it right or wrong.</p>
          {/* the board's one activity button: sending the check is the work here */}
          <div className="vb-step-actions">
            <button type="button" className="hb-btn is-primary vb-primary" disabled={!complete(draft) || busy} onClick={() => void submit()} data-testid="vb-list-submit">{busy ? "Sending…" : "Submit for my teacher"}</button>
          </div>
          {submitNote && <div data-testid="vb-list-submit-note"><Note tone={submitNote.tone}>{submitNote.text}</Note></div>}
        </StepCard>
      )}
      {ready && screen === "result" && submitted && (
        <StepCard kicker="Sent" title="Your check" testId="vb-list-submitted">
          <dl className="vb-log">
            <dt>Claim</dt><dd>{submitted.textRemoved ? <em>the words were removed</em> : `“${(submitted.text as { claim?: string } | null)?.claim ?? ""}”`}</dd>
            <dt>Verdict</dt><dd>{VERDICT_LABEL[submitted.data.verdict as VerdictId]}</dd>
            <dt>Proof</dt><dd>{((submitted.data.sentenceIds as string[] | undefined) ?? []).join(", ") || "no note"}</dd>
          </dl>
          <p data-testid="vb-list-status" className="vb-status">
            {submitted.review ? REVIEW_LINE[submitted.review.mark] : "Submitted. Waiting for your teacher to look."}
          </p>
          {submitNote && <div data-testid="vb-list-submit-note"><Note tone={submitNote.tone}>{submitNote.text}</Note></div>}
          <div className="vb-step-actions"><button type="button" className="vb-pill-undo" onClick={() => { setSubmitNote(null); saveMine({ draft: { evidence: [] } }); setView("ask"); }} data-testid="vb-list-again">Check another claim</button></div>
        </StepCard>
      )}
    </BuddyFrame>
  );
}
