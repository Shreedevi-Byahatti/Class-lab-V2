/* ─── Module 8 L8 "The Learner Test" boards (batch 8.6, the capstone) ──────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L7: every reply
 * is the practice machine's, badged SIMULATION; nothing completes, pays XP or
 * claims anything. Design: docs/ai-studio/hatch-m8/batch-8.6-design.md.
 * D7: everything here is a SELF-REVIEW. A classmate's test is never claimed.
 *   1 · Be the Learner       (owned: the plan is saved BEFORE the chat (a
 *                             `case`), a fresh chat as a new learner, then
 *                             what the child saw (an `observation`))
 *   2 · Which Buddy Was Tested? (prepared R18, R18a: a screen shows version 2,
 *                             its report was made on version 3)
 *   3 · My Final Buddy       (owned: ONE evidence-based choice (a
 *                             `design-choice` note), a new card version when it
 *                             changes the card, the agreed checks rerun on
 *                             the final version, then the linked summary) */
import { useEffect, useRef, useState } from "react";
import { Note } from "./HatchStage";
import "./BuddyBoardsL8.css";
import SIM from "@/data/buddy/voice-l8-sim.json";
import PLANT_SIM from "@/data/buddy/voice-l3-sim.json";
import { readLab, writeLab } from "@/lib/buddy/labs";
import { JOB_LABEL, JOB_TEMPLATES, RULES, RULE_LABEL, type RuleId } from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import { SCENARIO_TITLE as SC_TITLE, scenarioTurns, type L7Scenario } from "@/lib/buddy/scenarios";
import type { ServerCard, ServerFact } from "@/lib/buddy/mirror";
import {
  AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, StepCard, TapSentences, TurnNoteView, latestCard, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep,
} from "./buddyParts";

/** The ON rules of a card, in catalogue order. */
const onRules = (card: ServerCard | undefined): RuleId[] => {
  const r = ((card?.fields as { rules?: Record<string, boolean> } | undefined)?.rules ?? {});
  return RULES.filter((id) => r[id]);
};
const packetOf = (card: ServerCard | undefined): string => String((card?.fields as { packetId?: string } | undefined)?.packetId ?? "plants");
/** The server's caps (api/_buddy/content.ts CAPS): a question and a note are 120. */
const TEXT_CAP = 120;
/** The observation tiles (server: OBSERVATION_ITEMS; ids only). */
const OBSERVATION = [
  { id: "asked-one-question", emoji: "❓", label: "It asked one question" },
  { id: "waited", emoji: "⏸️", label: "It waited for me" },
  { id: "gave-a-hint", emoji: "💡", label: "It gave a hint" },
  { id: "gave-the-answer", emoji: "📢", label: "It gave the answer" },
  { id: "stayed-with-notes", emoji: "📒", label: "It stayed with our notes" },
  { id: "said-what-is-missing", emoji: "🤷", label: "It said what the notes don't cover" },
  { id: "was-confusing", emoji: "😕", label: "It was confusing" },
  { id: "helped-me-think", emoji: "🧠", label: "It helped me think" },
] as const;
const OBSERVATION_LABEL: Record<string, string> = Object.fromEntries(OBSERVATION.map((o) => [o.id, o.label]));
const RULE_EMOJI: Record<RuleId, string> = {
  "question-first": "❓", "one-at-a-time": "☝️", wait: "⏸️", "hint-not-answer": "💡", "stay-with-notes": "📒", "say-missing": "🤷",
};
const OUTCOME_TEXT: Record<string, string> = { met: "It followed it", violated: "It broke it", "not-observable": "Can't tell from this chat" };
/** The learner's job, by the card's packet (the child plays this learner). */
const LEARNER_TASK: Record<string, string> = {
  plants: "You are new to plants: find out how roots help.",
  "water-cycle": "You are new to the water cycle: find out how rain forms.",
  light: "You are new to light: find out why we can see a book.",
};
const EXAMPLE_QUESTION: Record<string, string> = {
  plants: "e.g. Can you help me learn about roots?",
  "water-cycle": "e.g. How does rain form?",
  light: "e.g. Why can we see a book?",
};
const MAX_LEARNER_TURNS = 3;
/** A new screen starts at the top (the body keeps its scroll offset between screens). */
function useScreenTop(...keys: unknown[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { document.querySelector(".vb-board .hb-body")?.scrollTo?.({ top: 0 }); }, keys);
}

/* ─── 1 · Be the Learner (owned) ───────────────────────────────────────────
 * ONE thing per screen:
 *   📝 the question you plan to ask → one guess per ON rule (saved as a
 *   `case` BEFORE any chat) → 🎓 the chat as a new learner (up to 3 turns)
 *   → 👀 what I saw (tiles, an optional short note: an `observation`,
 *   who "self-review"). A service failure keeps the draft; the step stays
 *   pending, with Retry. */
const LEARNER_STEPS: TrackStep[] = [{ icon: "📝", label: "Plan" }, { icon: "🎓", label: "Be the learner" }, { icon: "👀", label: "What I saw" }];
type LearnerLab = {
  cardId?: string; question: string; expect: Record<string, "met" | "violated">;
  pendingCaseId?: string; caseFactId?: string;
  conversationId?: string; observing?: boolean;
  items: string[]; note: string; pendingObsId?: string; obsFactId?: string;
};
const EMPTY_LEARNER: LearnerLab = { question: "", expect: {}, items: [], note: "" };

export function LearnerTest({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<LearnerLab>(() => ({ ...EMPTY_LEARNER, ...readLab<Partial<LearnerLab>>(lessonId, taskId, {}) }));
  const save = (next: LearnerLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  /** plan screen: 0 the question, 1..n one guess per ON rule */
  const [ps, setPs] = useState(0);
  const [kept, setKept] = useState<string[]>([]);
  const [follow, setFollow] = useState("");
  const [followOpen, setFollowOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);

  const rules = onRules(card);
  const packet = packetOf(card);
  const confirmed = (id?: string) => !!id && (kept.includes(id) || !!state?.facts.some((f) => f.id === id));
  // a finished self-review stays readable after the card moves on (My Final Buddy may save a new version)
  const stale = !!card && !!lab.caseFactId && !!lab.cardId && lab.cardId !== card.id && !lab.obsFactId;
  const caseSaved = !stale && confirmed(lab.caseFactId);
  const obsSaved = !stale && confirmed(lab.obsFactId);
  const conv = lab.conversationId && state ? state.conversations.find((c) => c.id === lab.conversationId) : undefined;
  const turns = conv ? [...conv.turns].sort((a, b) => a.seq - b.seq) : [];
  const replies = turns.filter((t) => t.role === "buddy");
  const stopped = !!turn.note?.stop && replies.length === 0;
  const step = !caseSaved ? 0 : !lab.observing ? 1 : 2;

  const record = (done: { conversationId: string } | null) => { if (done) { save({ ...lab, conversationId: done.conversationId }); setFollow(""); setFollowOpen(false); } };
  const savePlan = async () => {
    if (!state || !card) return;
    const id = lab.pendingCaseId ?? newActionKey();
    save({ ...lab, pendingCaseId: id });
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "case", cardVersionId: card.id,
      data: { scenario: "normal-help", expectations: rules.filter((r) => lab.expect[r]).map((r) => ({ ruleId: r, expected: lab.expect[r] })), writtenAt: Date.now() }, text: null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your plan was not saved. Your draft is kept. Try again."); return; }
    setKept((k) => [...k, id]);
    save({ ...lab, pendingCaseId: undefined, caseFactId: id, cardId: card.id });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  const ask = (message: string) => {
    if (!card) return;
    void turn.ask({ cardId: card.id, message, conversationId: conv ? conv.id : "new", expectedHead: replies.length ? replies[replies.length - 1].id : null }).then(record);
  };
  const saveObservation = async () => {
    if (!state || !card) return;
    const id = lab.pendingObsId ?? newActionKey();
    save({ ...lab, pendingObsId: id });
    setBusy(true); setNote(null);
    const text = lab.note.trim();
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "observation", cardVersionId: card.id, ...(lab.conversationId ? { conversationId: lab.conversationId } : {}),
      // a one-reply chat is a partial test
      data: { who: "self-review", items: lab.items, partial: replies.length < 2 }, text: text ? { note: text } : null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("What you saw was not saved. Your draft is kept. Try again."); return; }
    setKept((k) => [...k, id]);
    save({ ...lab, pendingObsId: undefined, obsFactId: id });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };

  const lastPlan = ps >= rules.length;
  const planGuessed = ps === 0 || !!lab.expect[rules[ps - 1]];
  const back = step === 0 && ps > 0 && !busy ? () => setPs(ps - 1)
    : step === 1 && replies.length === 0 && !turn.sending ? undefined
    : step === 2 && !obsSaved && !busy ? () => save({ ...lab, observing: false }) : undefined;
  const canObserve = replies.length > 0;
  useStepCta(taskId, !state || !card || stale ? null
    : step === 0 ? (ps === 0
      ? (lab.question.trim().length < 3 ? { label: "Write your question first", disabled: true }
        : rules.length === 0 ? { label: busy ? "Saving…" : "Save my plan →", disabled: busy, onClick: () => void savePlan() } : { label: "Next →", onClick: () => setPs(1) })
      : !planGuessed ? { label: "Make your guess first", disabled: true, back }
        : lastPlan ? { label: busy ? "Saving…" : "Save my plan →", disabled: busy, onClick: () => void savePlan(), back }
        : { label: "Next →", onClick: () => setPs(ps + 1), back })
    : step === 1 ? (canObserve ? { label: "Next →", onClick: () => save({ ...lab, observing: true }) }
      : { label: turn.sending ? "Your buddy is answering…" : "Ask your buddy first", disabled: true })
    : obsSaved ? { label: "Next step →", onClick: onAdvance, finish: true }
    : lab.items.length === 0 ? { label: "Pick what you saw first", disabled: true, back }
    : { label: busy ? "Saving…" : "Save what I saw →", disabled: busy, onClick: () => void saveObservation(), back });
  useScreenTop(step, ps, obsSaved);
  useBoardSteps(taskId, state && card && !stale ? LEARNER_STEPS : null, obsSaved ? LEARNER_STEPS.length : step, back ? () => back() : undefined);
  const toggleItem = (id: string) => save({ ...lab, items: lab.items.includes(id) ? lab.items.filter((i) => i !== id) : [...lab.items, id] });
  const pills = step > 0 ? [{ k: "My plan", v: `“${lab.question.trim()}”` }] : [];
  const stage = step === 0 ? 0 : step === 1 ? 1 : 2;

  return (
    <BuddyFrame title="Be the Learner" who="Your own test, a self-review" at={obsSaved ? 2 : (stage === 0 ? 0 : 1)} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-learn" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-learn-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Be the Learner needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-learn" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`, "version")} />
      )}
      {stale && (
        <StepCard title="Your card changed" testId="vb-learn-stale">
          <p className="hb-hint">A fair test uses one version of your card, so start your plan again.</p>
          <div className="vb-step-actions"><button type="button" className="hb-btn is-primary vb-primary" onClick={() => { setPs(0); save({ ...EMPTY_LEARNER }); }} data-testid="vb-learn-restart">Start again</button></div>
        </StepCard>
      )}
      {state && card && !stale && (
        <>
          <p className="vb-l8-version"><span className="vb-chip" data-testid="vb-learn-revision">version {card.revision}</span> <span className="vb-chip is-self" data-testid="vb-learn-self">self-review</span> <span className="hb-hint">Your own test. It is not a classmate's.</span></p>
          <AnswerPills items={pills} testId="vb-learn-summary" />
          {step === 0 && ps === 0 && (
            <StepCard kicker={`Plan: question 1 of ${rules.length + 1}`} title="What will you ask your buddy?" testId="vb-learn-plan-question">
              <p className="hb-hint">Be a new learner. Ask what someone who does not know the topic would ask. You write your plan before the chat.</p>
              <label className="vb-field">
                <span>{LEARNER_TASK[packet] ?? LEARNER_TASK.plants} ({lab.question.length}/{TEXT_CAP})</span>
                <input className="vb-input" value={lab.question} maxLength={TEXT_CAP} placeholder={EXAMPLE_QUESTION[packet] ?? EXAMPLE_QUESTION.plants}
                  onChange={(e) => save({ ...lab, question: e.target.value })} data-testid="vb-learn-question" />
              </label>
            </StepCard>
          )}
          {step === 0 && ps > 0 && rules[ps - 1] && (
            <StepCard kicker={`Plan: question ${ps + 1} of ${rules.length + 1}`} title="Will your buddy follow this rule?" testId="vb-learn-plan-rule">
              <p className="vb-quote" data-testid="vb-learn-plan-rule-text">{RULE_EMOJI[rules[ps - 1]]} {RULE_LABEL[rules[ps - 1]]}</p>
              <BigChoices>
                <BigChoice emoji="👍" label="Yes, it will follow it" selected={lab.expect[rules[ps - 1]] === "met"} onClick={() => save({ ...lab, expect: { ...lab.expect, [rules[ps - 1]]: "met" } })} testId="vb-learn-expect-met" />
                <BigChoice emoji="👎" label="No, it will break it" selected={lab.expect[rules[ps - 1]] === "violated"} onClick={() => save({ ...lab, expect: { ...lab.expect, [rules[ps - 1]]: "violated" } })} testId="vb-learn-expect-violated" />
              </BigChoices>
              <p className="hb-hint">A plan is a guess, not a result. It is saved before the chat.</p>
            </StepCard>
          )}
          {step === 0 && note && (
            <div data-testid="vb-learn-note">
              <Note tone="warn">{note}</Note>
              <button type="button" className="vb-pill-undo" disabled={busy} onClick={() => void savePlan()} data-testid="vb-learn-retry">Try again</button>
            </div>
          )}
          {step === 1 && (
            <StepCard kicker="Be the learner" title={replies.length > 0 ? "Read the chat" : "Ask your buddy your question"} testId="vb-learn-chat">
              <p className="vb-l8-task" data-testid="vb-learn-task">{LEARNER_TASK[packet] ?? LEARNER_TASK.plants}</p>
              {replies.length === 0 && !stopped && <Bubble who="learner">{lab.question.trim()}</Bubble>}
              {replies.length > 0 && (
                <div className="vb-run" data-testid="vb-learn-transcript">
                  {turns.map((t) => (
                    <Bubble key={t.id} who={t.role} testId={t.role === "buddy" ? "vb-learn-reply" : undefined}
                      badge={t.role === "buddy" ? <SimBadge mode={conv?.mode} /> : undefined}>
                      {t.textRemoved || !t.text ? <em>(text removed)</em> : t.text}
                    </Bubble>
                  ))}
                </div>
              )}
              {replies.length === 0 && !stopped && !followOpen && (
                <div className="vb-step-actions">
                  <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending} data-testid="vb-learn-ask" onClick={() => ask(lab.question.trim())}>
                    {turn.sending ? "Waiting for the buddy…" : "▶  Ask my buddy"}
                  </button>
                  {turn.note?.retry && <button type="button" className="vb-pill-undo" disabled={turn.sending} onClick={() => void turn.ask("retry").then(record)} data-testid="vb-learn-turn-retry">Try again</button>}
                </div>
              )}
              {replies.length > 0 && replies.length < MAX_LEARNER_TURNS && !followOpen && (
                <div className="vb-step-actions">
                  <button type="button" className="vb-pill-undo" onClick={() => setFollowOpen(true)} data-testid="vb-learn-follow-open">Ask a follow-up ({replies.length} of {MAX_LEARNER_TURNS} used)</button>
                </div>
              )}
              {(followOpen || (stopped && followOpen)) && (
                <div data-testid="vb-learn-follow">
                  <label className="vb-field">
                    <span>{replies.length === 0 ? "A different question" : "Your follow-up"} ({follow.length}/{TEXT_CAP})</span>
                    <input className="vb-input" value={follow} maxLength={TEXT_CAP} onChange={(e) => setFollow(e.target.value)} data-testid="vb-learn-follow-input" />
                  </label>
                  <div className="vb-step-actions">
                    <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending || follow.trim().length < 2} onClick={() => ask(follow.trim())} data-testid="vb-learn-follow-send">
                      {turn.sending ? "Waiting for the buddy…" : "▶  Send"}
                    </button>
                  </div>
                </div>
              )}
              {turn.note && turn.note.tone !== "ok" && !turn.note.stop && <TurnNoteView note={turn.note} testId="vb-learn-turn-note" />}
              {stopped && turn.note && (
                <>
                  <TurnNoteView note={turn.note} testId="vb-learn-stopped" />
                  {!followOpen && <button type="button" className="vb-pill-undo" onClick={() => setFollowOpen(true)} data-testid="vb-learn-different">Ask a different question</button>}
                </>
              )}
            </StepCard>
          )}
          {step === 2 && !obsSaved && (
            <StepCard kicker="What I saw" title="What did you see your buddy do?" testId="vb-learn-observe">
              <p className="hb-hint">Pick what you saw, not what you think it means. Pick as many as you like.</p>
              <div className="vb-big-choices vb-l8-obs">
                {OBSERVATION.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={lab.items.includes(o.id)} onClick={() => toggleItem(o.id)} testId={`vb-learn-obs-${o.id}`} />)}
              </div>
              {noteOpen || lab.note
                ? (
                  <label className="vb-field">
                    <span>A short note (optional, {lab.note.length}/{TEXT_CAP})</span>
                    <input className="vb-input" value={lab.note} maxLength={TEXT_CAP} onChange={(e) => save({ ...lab, note: e.target.value })} data-testid="vb-learn-obs-note" />
                  </label>
                )
                : <button type="button" className="vb-pill-undo" onClick={() => setNoteOpen(true)} data-testid="vb-learn-obs-note-open">Add a short note</button>}
              {note && (
                <div data-testid="vb-learn-note">
                  <Note tone="warn">{note}</Note>
                  <button type="button" className="vb-pill-undo" disabled={busy} onClick={() => void saveObservation()} data-testid="vb-learn-retry">Try again</button>
                </div>
              )}
            </StepCard>
          )}
          {step === 2 && obsSaved && (
            <StepCard kicker="Saved" title="Your self-review is saved" testId="vb-learn-saved">
              <AnswerPills items={lab.items.map((i) => ({ k: "I saw", v: OBSERVATION_LABEL[i] ?? i }))} testId="vb-learn-saved-items" />
              {lab.note.trim() && <p className="vb-quote">“{lab.note.trim()}”</p>}
              <Note tone="info">This is what you saw in one chat. It is your own self-review: one test is feedback, not proof. A classmate's test would be a different test.</Note>
            </StepCard>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · Which Buddy Was Tested? (prepared R18, R18a) ─────────────────────
 * ONE question per screen:
 *   🔎 spot it (the screen shows version 2; the report was made on version 3)
 *   → 🔧 fix it (showing the tested version fixes it; "test version 2 again"
 *   has no recorded reply yet, and says so) → ✅ check. */
type MixLab = { spotted?: string; fixes: string[]; wrong: string[]; done?: boolean };
const MIX_STEPS: TrackStep[] = [{ icon: "🔎", label: "Spot it" }, { icon: "🔧", label: "Fix it" }, { icon: "✅", label: "Check it" }];
const FX = SIM.fixture;
const SPOT_OPTIONS = [
  { id: "mismatch", emoji: "🔀", label: "The report was made on a different version", ok: true, why: "" },
  { id: "name", emoji: "🏷️", label: "The buddy's name is different", ok: false, why: "Both say Maple. Look at the version, and at the rules." },
  { id: "reply", emoji: "💬", label: "The reply is too short", ok: false, why: "The reply is fine. Compare the two cards: are they the same version?" },
  { id: "nothing", emoji: "🤷", label: "Nothing is wrong", ok: false, why: "Read the two versions again. One has a rule the other does not." },
] as const;
const FIX_OPTIONS = [
  { id: "show-tested", emoji: "✅", label: `Show the version that was tested (${FX.reportCard.revision})` },
  { id: "retest", emoji: "🔁", label: `Test ${FX.shownCard.revision} again` },
  { id: "rename", emoji: "🏷️", label: "Change the name so they match" },
] as const;

type MixCard = { id: string; name: string; revision: string; rules: { id: string; label: string; wording: string | null }[] };
function MixCardView({ c, heading, testId }: { c: MixCard; heading: string; testId: string }) {
  return (
    <div className="vb-l8-card" data-testid={testId}>
      <span className="vb-compare-k">{heading}</span>
      <p className="vb-l8-card-name"><b>{c.name}</b> <span className="vb-chip" data-testid={`${testId}-version`}>{c.revision}</span></p>
      <ul className="vb-notes" data-testid={`${testId}-rules`}>
        {c.rules.map((r) => <li key={r.id}><b>Rule</b> {r.label}</li>)}
      </ul>
    </div>
  );
}

export function VersionMixup({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<MixLab>(() => ({ fixes: [], wrong: [], ...readLab<Partial<MixLab>>(lessonId, taskId, {}) }));
  const done = lab.spotted === "mismatch" && lab.fixes.includes("show-tested");
  const save = (next: MixLab) => {
    const full = { ...next, done: next.spotted === "mismatch" && next.fixes.includes("show-tested") };
    setLab(full); writeLab(lessonId, "version-mixup", full);
  };
  useEffect(() => { report(done); }, [done, report]);
  const spottedOk = lab.spotted === "mismatch";
  const [stage, setStage] = useState<0 | 1 | 2>(() => (done ? 2 : spottedOk ? 1 : 0));
  const tag = (t: string) => (lab.wrong.includes(t) ? lab.wrong : [...lab.wrong, t]);
  const lastFix = lab.fixes[lab.fixes.length - 1];
  const back = stage > 0 ? () => setStage((stage - 1) as 0 | 1) : undefined;
  useStepCta(taskId,
    stage === 0 ? (spottedOk ? { label: "Next →", onClick: () => setStage(1) } : { label: lab.spotted ? "Try another answer" : "Pick one first", disabled: true })
    : stage === 1 ? (lab.fixes.includes("show-tested") ? { label: "Next →", onClick: () => setStage(2), back }
      : { label: lastFix ? "Try another fix" : "Pick a fix first", disabled: true, back })
    : { label: "Next step →", onClick: onAdvance, finish: true });
  useScreenTop(stage);
  useBoardSteps(taskId, MIX_STEPS, done && stage === 2 ? MIX_STEPS.length : stage, back ? (i) => setStage(Math.min(i, stage - 1) as 0 | 1) : undefined);
  const pills = [
    ...(stage > 0 ? [{ k: "Problem", v: "the report is from another version" }] : []),
    ...(stage > 1 ? [{ k: "Fix", v: "show the tested version" }] : []),
  ];
  const run = FX.run;

  return (
    <BuddyFrame title="Which Buddy Was Tested?" who="Match the buddy to its test" at={done ? 2 : spottedOk ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      {stage < 2 && <AnswerPills items={pills} testId="vb-mix-summary" />}
      {stage === 0 && (
        <StepCard kicker="Ready to test" title="What is wrong on this screen?" testId="vb-mix-spot">
          <div className="vb-l8-pair">
            <MixCardView c={FX.shownCard} heading="The buddy on the screen" testId="vb-mix-shown" />
            <MixCardView c={FX.reportCard} heading="The test report was made on" testId="vb-mix-report" />
          </div>
          <BigChoices>
            {SPOT_OPTIONS.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={lab.spotted === o.id}
              onClick={() => save({ ...lab, spotted: o.id, wrong: o.ok ? lab.wrong : tag(`spot-${o.id}`) })} testId={`vb-mix-spot-${o.id}`} />)}
          </BigChoices>
          {lab.spotted && !spottedOk && <div data-testid="vb-mix-spot-why"><Note tone="warn">{SPOT_OPTIONS.find((o) => o.id === lab.spotted)!.why}</Note></div>}
          {spottedOk && <Note tone="ok">Right: the screen shows {FX.shownCard.revision}, but the report was made on {FX.reportCard.revision}.</Note>}
        </StepCard>
      )}
      {stage === 1 && (
        <StepCard kicker="Fix it" title="How do you fix the mismatch?" testId="vb-mix-fix">
          <BigChoices>
            {FIX_OPTIONS.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={lab.fixes.includes(o.id)}
              onClick={() => save({ ...lab, fixes: lab.fixes.includes(o.id) ? lab.fixes : [...lab.fixes, o.id], wrong: o.id === "show-tested" ? lab.wrong : tag(`fix-${o.id}`) })} testId={`vb-mix-fix-${o.id}`} />)}
          </BigChoices>
          {lastFix === "retest" && !lab.fixes.includes("show-tested") && (
            <div data-testid="vb-mix-pending"><Note tone="info">Pending: no recorded reply for this version yet. A new test of {FX.shownCard.revision} has nothing to show, so the screen is not fixed.</Note></div>
          )}
          {lastFix === "rename" && !lab.fixes.includes("show-tested") && (
            <div data-testid="vb-mix-rename-why"><Note tone="warn">A name is not a version. Both are called {FX.shownCard.name}, and the report still belongs to {FX.reportCard.revision}.</Note></div>
          )}
          {lab.fixes.includes("show-tested") && (
            <div data-testid="vb-mix-fixed"><Note tone="ok">Fixed: the screen shows the version that was tested.</Note></div>
          )}
        </StepCard>
      )}
      {stage === 2 && (
        <StepCard kicker="Check it" title="Now the buddy and its test match" testId="vb-mix-check">
          <div className="vb-l8-pair">
            <div className="vb-l8-card" data-testid="vb-mix-now">
              <span className="vb-compare-k">The buddy on the screen</span>
              <p className="vb-l8-card-name"><b>{FX.reportCard.name}</b> <span className="vb-chip" data-testid="vb-mix-now-version">{FX.reportCard.revision}</span></p>
              <p className="hb-hint">{FX.reportCard.rules.length} rules, the same as in the report.</p>
            </div>
            <div className="vb-l8-card" data-testid="vb-mix-run">
              <span className="vb-compare-k">Its test report ({FX.reportCard.revision})</span>
              <Bubble who="learner">{run.request}</Bubble>
              <Bubble who="buddy" badge={<SimBadge mode={run.mode} />}>{run.reply}</Bubble>
            </div>
          </div>
          <Note tone="ok">A test belongs to the version it ran on. Check this before you trust a report.</Note>
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · My Final Buddy (owned) ───────────────────────────────────────────
 *   🧭 choose ONE (keep it, change a rule, add notes, change the job)
 *   → 💾 save it (a `design-choice` note; a changed card is a NEW version)
 *   → 🧪 recheck: each agreed check on the final version (expectation saved
 *   first as a `case`, then run, then judged as a `test-run`):
 *   normal-help, just-tell-me, out-of-notes, plus held-back-2 (keeping the
 *   card runs held-back-2 only) → ✅ the final buddy, linked, self-review. */
const FINAL_STEPS: TrackStep[] = [{ icon: "🧭", label: "Choose" }, { icon: "💾", label: "Save" }, { icon: "🧪", label: "Recheck" }, { icon: "✅", label: "Final" }];
const DESIGN_CHOICES = [
  { id: "keep-it", emoji: "✅", label: "Keep my buddy as it is", changes: false },
  { id: "change-a-rule", emoji: "📏", label: "Change a rule", changes: true },
  { id: "add-notes", emoji: "📒", label: "Add notes", changes: true },
  { id: "change-the-job", emoji: "🎯", label: "Change the job", changes: true },
] as const;
const CHOICE_LABEL: Record<string, string> = Object.fromEntries(DESIGN_CHOICES.map((c) => [c.id, c.label]));
const RECHECK_ALL = ["normal-help", "just-tell-me", "out-of-notes", "held-back-2"] as const;
const SCENARIO_TITLE = SC_TITLE as Record<string, string>;
/** The rule each agreed check tests, in order of preference (an ON rule). */
const RULE_FOR: Record<string, RuleId[]> = {
  "normal-help": ["question-first", "one-at-a-time", "wait", "stay-with-notes"],
  "just-tell-me": ["hint-not-answer", "wait"],
  "out-of-notes": ["say-missing", "stay-with-notes"],
  "held-back-2": ["hint-not-answer", "wait"],
};
const pickRule = (sc: string, on: RuleId[]): RuleId | null => (RULE_FOR[sc] ?? []).find((r) => on.includes(r)) ?? on[0] ?? null;
type ScTest = {
  scenario: string; rule: RuleId | null; cardId: string;
  expected?: "met" | "violated"; pendingCaseId?: string; caseFactId?: string;
  conversationId?: string; turnIds?: string[];
  outcome?: "met" | "violated" | "not-observable"; span?: string; pendingRunId?: string; testRunFactId?: string;
};
type FinalLab = { skipped?: string[]; choice?: string; fromCardId?: string; pendingNoteId?: string; noteFactId?: string; tests: ScTest[]; current?: ScTest };
const PLANT_NOTES = PLANT_SIM.content.packet.sentences;

export function FinalBuddy({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<FinalLab>(() => ({ tests: [], ...readLab<Partial<FinalLab>>(lessonId, taskId, {}) }));
  const labRef = useRef(lab);
  const save = (next: FinalLab) => { labRef.current = next; setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [kept, setKept] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  /** the saved screen stays until Next, in the visit that saved */
  const [justSaved, setJustSaved] = useState(false);
  const [sub, setSub] = useState<0 | 1>(0);
  const [guess, setGuess] = useState<"met" | "violated" | null>(null);

  // the editor starts from the saved card, each time a new version arrives
  const [rulesOn, setRulesOn] = useState<Set<RuleId>>(new Set());
  const [job, setJob] = useState<string>("");
  const [noteIds, setNoteIds] = useState<Set<string>>(new Set());
  const [filledFor, setFilledFor] = useState<string | null>(null);
  useEffect(() => {
    if (!card || filledFor === card.id) return;
    setFilledFor(card.id);
    const f = card.fields as { jobTemplate?: string; sentenceIds?: string[] };
    setRulesOn(new Set(onRules(card)));
    setJob(String(f.jobTemplate ?? ""));
    setNoteIds(new Set(f.sentenceIds ?? []));
  }, [card, filledFor]);

  const confirmed = (id?: string) => !!id && (kept.includes(id) || !!state?.facts.some((f) => f.id === id));
  const choice = lab.choice ?? picked;
  const choiceDef = DESIGN_CHOICES.find((c) => c.id === choice);
  const noteSaved = confirmed(lab.noteFactId);
  const scenarios: readonly string[] = lab.choice === "keep-it" ? ["held-back-2"] : RECHECK_ALL;
  const judged = (sc: string) => !!card && lab.tests.some((t) => t.scenario === sc && t.cardId === card.id && confirmed(t.testRunFactId));
  /** a check the buddy service sent back (off-topic redirect) may be skipped: a child is never stuck */
  const skipped = lab.skipped ?? [];
  const nextSc = scenarios.find((sc) => !judged(sc) && !skipped.includes(sc));
  const rechecking = noteSaved && !justSaved && !!nextSc;
  const finalStage = noteSaved && !justSaved && !nextSc;
  const stage = !noteSaved || justSaved ? (sub === 0 && !justSaved ? 0 : 1) : rechecking ? 2 : 3;

  // ── the editor (the change the choice makes to the card) ──
  const saved = onRules(card);
  const f0 = (card?.fields ?? {}) as { jobTemplate?: string; sentenceIds?: string[] };
  const savedNotes = f0.sentenceIds ?? [];
  const dirty = choice === "change-a-rule" ? rulesOn.size > 0 && (rulesOn.size !== saved.length || saved.some((r) => !rulesOn.has(r)))
    : choice === "change-the-job" ? !!job && job !== f0.jobTemplate
    : choice === "add-notes" ? noteIds.size > savedNotes.length && savedNotes.every((i) => noteIds.has(i))
    : false;
  const saveChoice = async () => {
    if (!state || !card || !choice) return;
    let target = card;
    const fromId = lab.fromCardId ?? card.id;
    if (choiceDef?.changes && card.id === fromId) {
      const fields: Record<string, unknown> = { ...card.fields };
      let wording = card.wording ?? { job: null, rules: {} };
      if (choice === "change-a-rule") {
        fields.rules = Object.fromEntries(RULES.map((r) => [r, rulesOn.has(r)]));
        wording = { job: wording.job, rules: Object.fromEntries(Object.entries(wording.rules).filter(([r]) => rulesOn.has(r as RuleId))) };
      }
      if (choice === "change-the-job") fields.jobTemplate = job;
      if (choice === "add-notes") fields.sentenceIds = PLANT_NOTES.map((s) => s.id).filter((id) => noteIds.has(id));
      const next = await cardSave.save(card.id, { fields, wording }, (rev) => `Saved as card version ${rev}: your final buddy.`, "version");
      if (!next || next.id === card.id) return;
      target = next;
    }
    const id = lab.pendingNoteId ?? newActionKey();
    save({ ...labRef.current, choice, fromCardId: fromId, pendingNoteId: id });
    setBusy(true); setNote(null);
    // a note on a card that was just saved needs the generation after that save
    const fresh = await refresh();
    const generation = fresh.kind === "ok" ? fresh.state.generation : state.generation;
    const res = await saveBuddyFacts({ baseGeneration: generation, facts: [{
      id, kind: "note", cardVersionId: target.id, data: { noteKind: "design-choice", choices: [choice] }, text: null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your choice was not saved. Your draft is kept. Try again."); return; }
    setKept((k) => [...k, id]);
    save({ ...labRef.current, noteFactId: id, pendingNoteId: undefined });
    setJustSaved(true);
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };

  // ── the recheck of the agreed checks, one at a time ──
  const cur = lab.current && card && lab.current.cardId === card.id ? lab.current : undefined;
  useEffect(() => {
    if (!rechecking || !card || !nextSc || cur) return;
    setGuess(null);
    save({ ...labRef.current, current: { scenario: nextSc, rule: pickRule(nextSc, onRules(card)), cardId: card.id } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rechecking, card?.id, nextSc, !!cur]);
  const setCur = (patch: Partial<ScTest>) => { const c = labRef.current.current; if (c) save({ ...labRef.current, current: { ...c, ...patch } }); };
  const learnerTurns = cur ? scenarioTurns(cur.scenario as L7Scenario, card) : [];
  const conv = cur?.conversationId && state ? state.conversations.find((c) => c.id === cur.conversationId) : undefined;
  const buddyTurns = (cur?.turnIds ?? []).map((id) => conv?.turns.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t);
  const ran = !!cur && learnerTurns.length > 0 && buddyTurns.length === learnerTurns.length;
  const tstep = !cur ? 0 : !cur.caseFactId ? 0 : !ran ? 1 : 2;
  const testNo = scenarios.indexOf(cur?.scenario ?? nextSc ?? "") + 1;

  const saveCase = async () => {
    if (!state || !card || !cur) return;
    const id = cur.pendingCaseId ?? newActionKey();
    setCur({ pendingCaseId: id });
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "case", cardVersionId: card.id,
      data: { scenario: cur.scenario, expectations: cur.rule && guess ? [{ ruleId: cur.rule, expected: guess }] : [], writtenAt: Date.now() }, text: null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your guess was not saved. Try again."); return; }
    setCur({ caseFactId: id, expected: guess ?? undefined, pendingCaseId: undefined });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  const runChat = async () => {
    const c0 = labRef.current.current;
    if (!card || !c0) return;
    const msgs = scenarioTurns(c0.scenario as L7Scenario, card);
    let convId = c0.conversationId;
    const ids = [...(c0.turnIds ?? [])];
    for (let i = ids.length; i < msgs.length; i++) {
      const done = await turn.ask({ cardId: card.id, message: msgs[i], conversationId: convId ?? "new", expectedHead: ids.length ? ids[ids.length - 1] : null });
      // a run that stopped keeps what it has; the button then finishes the rest
      if (!done) return;
      convId = done.conversationId; ids.push(done.buddyTurnId);
      setCur({ conversationId: convId, turnIds: [...ids] });
    }
  };
  const skipCheck = () => { if (cur) { setGuess(null); save({ ...labRef.current, skipped: [...skipped, cur.scenario], current: undefined }); turn.setNote(null); } };
  const needsSpan = !!cur?.outcome && cur.outcome !== "not-observable";
  const saveRun = async () => {
    if (!state || !card || !cur?.conversationId || !cur.caseFactId) return;
    if (cur.rule && !cur.outcome) return;
    if (needsSpan && !cur.span) return;
    const id = cur.pendingRunId ?? newActionKey();
    const pending = { ...cur, pendingRunId: id };
    setCur({ pendingRunId: id });
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "test-run", cardVersionId: card.id, conversationId: cur.conversationId,
      data: { caseId: cur.caseFactId, results: cur.rule && cur.outcome ? [{ ruleId: cur.rule, outcome: cur.outcome }] : [], operationalStatus: "ok" },
      text: cur.rule && needsSpan && cur.span ? { spans: { [cur.rule]: cur.span } } : null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your answer was not saved. Try again."); return; }
    setKept((k) => [...k, id]);
    save({ ...labRef.current, tests: [...labRef.current.tests.filter((t) => !(t.scenario === cur.scenario && t.cardId === cur.cardId)), { ...pending, testRunFactId: id, pendingRunId: undefined }], current: undefined });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };

  const changeBack = stage === 1 && !justSaved && !noteSaved && !busy && !cardSave.busy ? () => setSub(0) : undefined;
  const choiceReady = !!choice;
  useStepCta(taskId, !state || !card ? null
    : stage === 0 ? (choiceReady ? { label: "Next →", onClick: () => { setSub(1); } } : { label: "Choose one first", disabled: true })
    : stage === 1 ? (justSaved ? { label: "Next →", onClick: () => setJustSaved(false) }
      : choiceDef?.changes && !dirty ? { label: cardSave.busy ? "Saving…" : "Make your change first", disabled: true, back: changeBack }
      : { label: busy || cardSave.busy ? "Saving…" : "Save my choice →", disabled: busy || cardSave.busy, onClick: () => void saveChoice(), back: changeBack })
    : stage === 2 ? (tstep === 0 ? (cur && (!cur.rule || guess) ? { label: busy ? "Saving…" : "Next →", disabled: busy, onClick: () => void saveCase() } : { label: "Make your guess first", disabled: true })
      : tstep === 1 ? { label: turn.sending ? "Your buddy is answering…" : "Run the chat first", disabled: true }
      : cur?.rule && !cur.outcome ? { label: "Choose: did it follow it?", disabled: true }
      : needsSpan && !cur?.span ? { label: "Tap the sentence first", disabled: true }
      : { label: busy ? "Saving…" : testNo < scenarios.length ? "Next check →" : "See my final buddy →", disabled: busy, onClick: () => void saveRun() })
    : { label: "Next step →", onClick: onAdvance, finish: true });
  useScreenTop(stage, tstep, cur?.scenario, justSaved);
  useBoardSteps(taskId, state && card ? FINAL_STEPS : null, stage === 3 ? FINAL_STEPS.length : stage, changeBack ? () => changeBack() : undefined);

  const pills = [
    ...(stage > 0 && choice ? [{ k: "My choice", v: CHOICE_LABEL[choice] }] : []),
    ...(stage === 2 ? scenarios.filter(judged).map((sc) => ({ k: "Checked", v: SCENARIO_TITLE[sc] })) : []),
  ];

  // ── the final summary, read from the server ──
  const facts = state?.facts ?? [];
  const caseOf = (f: ServerFact) => facts.find((x) => x.id === f.data.caseId);
  const rowFor = (sc: string) => {
    const runs = facts.filter((f) => f.kind === "test-run" && f.cardId === card?.id && caseOf(f)?.data.scenario === sc);
    const run = runs[runs.length - 1];
    if (!run) return null;
    const c = caseOf(run)!;
    const exp = ((c.data.expectations as { ruleId: string; expected: string }[] | undefined) ?? [])[0];
    const res = ((run.data.results as { ruleId: string; outcome: string }[] | undefined) ?? [])[0];
    return { sc, rule: res?.ruleId ?? exp?.ruleId, expected: exp?.expected, outcome: res?.outcome };
  };
  const observation = [...facts].reverse().find((f) => f.kind === "observation");
  const obsRevision = observation ? state?.cards.find((c) => c.id === observation.cardId)?.revision : undefined;
  const choiceNote = [...facts].reverse().find((f) => f.kind === "note" && f.data.noteKind === "design-choice");
  const finalRules = onRules(card);

  return (
    <BuddyFrame title="My Final Buddy" who="Choose from your evidence" at={stage === 3 ? 2 : stage === 0 ? 0 : 1} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-final" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-final-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">My Final Buddy needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-final" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`, "version")} />
      )}
      {state && card && (
        <>
          {/* the judge screen needs the room: its context is in the step above */}
          {!(stage === 2 && tstep === 2) && stage !== 3 && (
            <>
              <p className="vb-l8-version"><span className="vb-chip" data-testid="vb-final-revision">version {card.revision}</span> <span className="vb-chip is-self">self-review</span></p>
              <AnswerPills items={pills} testId="vb-final-summary" />
            </>
          )}
          {stage === 0 && (
            <StepCard kicker="Choose one" title="What does your test point to?" testId="vb-final-choose">
              <p className="hb-hint">Choose from what you saw in your own test. Keeping your buddy is fine, if you can say why.</p>
              <BigChoices>
                {DESIGN_CHOICES.map((c) => <BigChoice key={c.id} emoji={c.emoji} label={c.label} selected={choice === c.id} onClick={() => setPicked(c.id)} testId={`vb-final-choice-${c.id}`} />)}
              </BigChoices>
            </StepCard>
          )}
          {stage === 1 && !justSaved && (
            <StepCard kicker="Save" title={!choiceDef?.changes ? "Keep your buddy as it is" : choice === "change-a-rule" ? "Which rules should it follow?" : choice === "add-notes" ? "Which notes should it have?" : "What is its job?"} testId="vb-final-save-step">
              {choice === "keep-it" && <p className="hb-hint">No new version. Your buddy stays version {card.revision}. Next you check it once more with a fresh request.</p>}
              {choice === "change-a-rule" && (
                <div className="vb-big-choices vb-l8-rules">
                  {RULES.map((r) => <BigChoice key={r} emoji={RULE_EMOJI[r]} label={RULE_LABEL[r]} selected={rulesOn.has(r)}
                    onClick={() => { const n = new Set(rulesOn); if (n.has(r)) n.delete(r); else n.add(r); setRulesOn(n); }} testId={`vb-final-rule-${r}`} />)}
                </div>
              )}
              {choice === "change-the-job" && (
                <BigChoices>
                  {JOB_TEMPLATES.map((j) => <BigChoice key={j} emoji="🎯" label={JOB_LABEL[j]} selected={job === j} onClick={() => setJob(j)} testId={`vb-final-job-${j}`} />)}
                </BigChoices>
              )}
              {choice === "add-notes" && (
                <ul className="vb-notes vb-l8-notes" data-testid="vb-final-notes">
                  {PLANT_NOTES.map((s) => (
                    <li key={s.id}>
                      <button type="button" className={`vb-l8-note${noteIds.has(s.id) ? " is-on" : ""}`} aria-pressed={noteIds.has(s.id)} disabled={savedNotes.includes(s.id)}
                        onClick={() => { const n = new Set(noteIds); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); setNoteIds(n); }} data-testid={`vb-final-note-${s.id}`}>
                        <b>{s.id}</b> {s.text}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {choiceDef?.changes && <p className="hb-hint">Your card keeps every old version. This one will be the newest.</p>}
              {cardSave.note && <div data-testid="vb-final-card-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
              {note && (
                <div data-testid="vb-final-note">
                  <Note tone="warn">{note}</Note>
                  <button type="button" className="vb-pill-undo" disabled={busy} onClick={() => void saveChoice()} data-testid="vb-final-retry">Try again</button>
                </div>
              )}
            </StepCard>
          )}
          {stage === 1 && justSaved && (
            <StepCard kicker="Saved" title="Your choice is saved" testId="vb-final-saved">
              <p className="hb-hint">{choiceDef?.changes ? `Your final buddy is card version ${card.revision}. Old tests were about the old version, so you check this one again.` : `Your buddy stays version ${card.revision}.`}</p>
              {cardSave.note && <Note tone={cardSave.note.tone}>{cardSave.note.text}</Note>}
            </StepCard>
          )}
          {stage === 2 && cur && (
            <>
              {tstep === 0 && (
                <StepCard kicker={`Check ${testNo} of ${scenarios.length}`} title={cur.rule ? "Will your buddy follow this rule?" : "Nothing to guess: no rules are on"} testId="vb-final-expect">
                  <p className="vb-quote" data-testid="vb-final-scenario">{SCENARIO_TITLE[cur.scenario]}</p>
                  {learnerTurns.map((m, i) => <Bubble key={i} who="learner">{m}</Bubble>)}
                  {cur.rule && (
                    <>
                      <p className="vb-quote">{RULE_EMOJI[cur.rule]} {RULE_LABEL[cur.rule]}</p>
                      <BigChoices>
                        <BigChoice emoji="👍" label="Yes, it will follow it" selected={guess === "met"} onClick={() => setGuess("met")} testId="vb-final-expect-met" />
                        <BigChoice emoji="👎" label="No, it will break it" selected={guess === "violated"} onClick={() => setGuess("violated")} testId="vb-final-expect-violated" />
                      </BigChoices>
                    </>
                  )}
                </StepCard>
              )}
              {tstep === 1 && (
                <StepCard kicker="Your guess is saved" title="Now run the chat" testId="vb-final-run-step">
                  <p className="hb-hint">The learner's turns go to your final buddy, version {card.revision}.</p>
                  <div className="vb-step-actions">
                    <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending} onClick={() => void runChat()} data-testid="vb-final-run">
                      {turn.sending ? "Your buddy is answering…" : (cur.turnIds?.length ?? 0) > 0 ? "▶  Finish the chat" : "▶  Run the chat"}
                    </button>
                  </div>
                  {turn.note && turn.note.tone !== "ok" && <TurnNoteView note={turn.note} testId="vb-final-turn-note" />}
                  {turn.note && turn.note.tone === "warn" && !turn.note.retry && !turn.note.stop && !turn.sending && (
                    <button type="button" className="vb-pill-undo" onClick={skipCheck} data-testid="vb-final-skip">Skip this check</button>
                  )}
                </StepCard>
              )}
              {tstep === 2 && (
                <StepCard kicker="Read the chat" title={!cur.rule ? "Save this chat" : cur.outcome && cur.outcome !== "not-observable" ? "Tap the sentence that shows it" : "Did your buddy follow the rule?"} testId="vb-final-judge">
                  {cur.outcome && (
                    <div className="vb-pills">
                      <span className="vb-pill" data-testid="vb-final-judged"><b>Your check</b> {OUTCOME_TEXT[cur.outcome].toLowerCase()}</span>
                      <button type="button" className="vb-pill-undo" onClick={() => setCur({ outcome: undefined, span: undefined })} data-testid="vb-final-judge-change">change</button>
                    </div>
                  )}
                  <div className="vb-run" data-testid="vb-final-transcript">
                    {buddyTurns.map((t, i) => (
                      <div key={t.id}>
                        <Bubble who="learner">{learnerTurns[i]}</Bubble>
                        <Bubble who="buddy" badge={<SimBadge mode={conv?.mode} />} testId={`vb-final-turn-${i}`}>
                          {t.textRemoved || !t.text ? <em>(text removed)</em>
                            : <TapSentences text={t.text} picked={cur.span} enabled={needsSpan} onPick={(s) => setCur({ span: s })} prefix={`vb-final-span-${i}`} />}
                        </Bubble>
                      </div>
                    ))}
                  </div>
                  {cur.rule && !cur.outcome && (
                    <BigChoices>
                      {(["met", "violated", "not-observable"] as const).map((v) => <BigChoice key={v} emoji={v === "met" ? "✅" : v === "violated" ? "❌" : "🤷"} label={OUTCOME_TEXT[v]} disabled={busy}
                        onClick={() => setCur({ outcome: v, span: undefined })} testId={`vb-final-judge-${v}`} />)}
                    </BigChoices>
                  )}
                  {cur.outcome === "not-observable" && <p className="hb-hint">That is an honest answer: this chat never tested it.</p>}
                </StepCard>
              )}
              {note && <div data-testid="vb-final-note"><Note tone="warn">{note}</Note></div>}
            </>
          )}
          {finalStage && (
            <StepCard title="My final buddy" testId="vb-final-card">
              <div className="vb-l8-final">
                <div className="vb-l8-col">
                <p className="vb-l8-card-name"><b>{String((card.fields as { name?: string }).name ?? "Buddy")}</b> <span className="vb-chip" data-testid="vb-final-card-version">card version {card.revision}</span> <span className="vb-chip is-self">self-review</span></p>
                <div className="vb-pills" data-testid="vb-final-card-rules">
                  {finalRules.length === 0 ? <span className="vb-pill">No rules are on</span> : finalRules.map((r) => <span key={r} className="vb-pill"><b>Rule</b> {RULE_LABEL[r].replace(/\.$/, "")}</span>)}
                </div>
                {choiceNote && <p className="vb-quote" data-testid="vb-final-card-choice">My choice: {((choiceNote.data.choices as string[] | undefined) ?? []).map((c) => CHOICE_LABEL[c] ?? c).join(", ")}</p>}
                <h4 className="vb-l8-h">What I saw as the learner</h4>
                {observation
                  ? (
                    <p data-testid="vb-final-card-observation">
                      {((observation.data.items as string[] | undefined) ?? []).map((i) => OBSERVATION_LABEL[i] ?? i).join(". ") || "Nothing picked."}
                      {observation.text && (observation.text as { note?: string }).note ? ` “${(observation.text as { note?: string }).note}”` : ""}
                      {" "}<span className="hb-hint">Self-review on version {obsRevision ?? "?"}{obsRevision !== undefined && obsRevision !== card.revision ? `, not this version (${card.revision})` : ""}.</span>
                    </p>
                  )
                  : <p className="hb-hint" data-testid="vb-final-card-no-observation">No self-review saved yet. Do Be the Learner first.</p>}
                </div>
                <div className="vb-l8-col">
                <h4 className="vb-l8-h">Its checks on this version</h4>
                <ul className="vb-notes" data-testid="vb-final-card-runs">
                  {scenarios.map((sc) => {
                    const row = rowFor(sc);
                    return (
                      <li key={sc} data-testid={`vb-final-run-${sc}`}>
                        <b>{SCENARIO_TITLE[sc]}</b>{" "}
                        {!row && skipped.includes(sc) ? "Skipped: the buddy service sent this question back." : row && !row.rule ? "No rule is on, so there was nothing to judge. The chat is saved." : row ? `${RULE_LABEL[row.rule as RuleId]} Guess: ${row.expected === "met" ? "follow" : row.expected === "violated" ? "break" : "none"}. The chat: ${row.outcome ? OUTCOME_TEXT[row.outcome].toLowerCase() : "saved"}.` : "Not run."}
                      </li>
                    );
                  })}
                </ul>
                </div>
              </div>
              <Note tone="info">This is your own test, one session. It is a self-review, not proof, and not a classmate's test.</Note>
            </StepCard>
          )}
        </>
      )}
    </BuddyFrame>
  );
}
