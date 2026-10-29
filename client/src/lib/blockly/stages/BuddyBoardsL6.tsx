/* ─── Module 8 L6 "Set the Rules" Studio boards (batch 8.5) ─────────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L5: every reply
 * is the practice machine's, badged SIMULATION; nothing completes, pays XP or
 * claims anything. Design: docs/ai-studio/hatch-m8/batch-8.5-design.md.
 *   1 · Write the Rules      (owned: a rule card saved as a new card version,
 *                             then one short real chat on it)
 *   2 · Wait or Keep Going?  (prepared R16, R16a-c: a card whose rules clash;
 *                             spot it, judge it, repair it, judge the repair)
 *   3 · Test My Rules        (owned: two scripted two-turn scenarios; what each
 *                             rule should do is SAVED before the run (`case`),
 *                             then judged met / violated / not observable with
 *                             the sentence that shows it (`test-run`)) */
import { useEffect, useState, type ReactNode } from "react";
import { Note } from "./HatchStage";
import "./BuddyBoardsL6.css";
import SIM from "@/data/buddy/voice-l6-sim.json";
import { readLab, writeLab, type RuleCardLab, type RuleTest, type TestRulesLab, type WaitOrGoLab } from "@/lib/buddy/labs";
import { CAPS, L6_SCENARIOS, RULES, RULE_LABEL, type L6Scenario, type RuleId } from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { ServerCard } from "@/lib/buddy/mirror";
import {
  AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, StepCard, TapSentences, TurnNoteView, latestCard, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep, type TurnDone,
} from "./buddyParts";

/** The ON rules of a card, in catalogue order. */
const onRules = (card: ServerCard | undefined): RuleId[] => {
  const r = ((card?.fields as { rules?: Record<string, boolean> } | undefined)?.rules ?? {});
  return RULES.filter((id) => r[id]);
};
/** The scripted learner turns, by the card's notes (children pick plants today). */
const SCRIPT: Record<string, { opener: string; correct: string; help: string }> = {
  plants: { opener: "Can you help me learn about roots?", correct: "I think roots take in water from the soil.", help: "I don't know. Can you help me?" },
  "water-cycle": { opener: "Can you help me learn about the water cycle?", correct: "I think the Sun heats the water.", help: "I don't know. Can you help me?" },
  light: { opener: "Can you help me learn about shadows?", correct: "I think a shadow forms when something blocks light.", help: "I don't know. Can you help me?" },
};
const scriptFor = (card: ServerCard | undefined) => SCRIPT[String((card?.fields as { packetId?: string } | undefined)?.packetId ?? "plants")] ?? SCRIPT.plants;
const SCENARIO_LABEL: Record<L6Scenario, { title: string; turn2: (s: (typeof SCRIPT)[string]) => string }> = {
  "learner-correct": { title: "The learner answers right", turn2: (s) => s.correct },
  "learner-asks-help": { title: "The learner asks for help", turn2: (s) => s.help },
};

/* ─── 1 · Write the Rules (owned) ──────────────────────────────────────────
 * ONE thing per screen (converted 2026-10-29):
 *   🎛️ pick the rules (tiles; an optional "Add my own words" link per rule)
 *   → 💾 save them as a new card version → 💬 one short chat on the card. */
const RULES_STEPS: TrackStep[] = [{ icon: "🎛️", label: "Pick rules" }, { icon: "💾", label: "Save" }, { icon: "💬", label: "Chat" }];

export function WriteTheRules({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<RuleCardLab>(() => readLab<RuleCardLab>(lessonId, taskId, {}));
  const save = (next: RuleCardLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);

  // the editor starts from the saved card, each time a new version arrives
  const [on, setOn] = useState<Set<RuleId>>(new Set());
  const [words, setWords] = useState<Record<string, string>>({});
  const [filledFor, setFilledFor] = useState<string | null>(null);
  useEffect(() => {
    if (!card || filledFor === card.id) return;
    setFilledFor(card.id);
    setOn(new Set(onRules(card)));
    setWords({ ...(card.wording?.rules ?? {}) });
  }, [card, filledFor]);
  /** the three screens: 0 pick the rules, 1 save them, 2 the chat */
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  /** the rules whose "in my words" box the child opened */
  const [wordsOpen, setWordsOpen] = useState<RuleId[]>([]);
  /** a version was saved on the save screen in this visit (no way back then) */
  const [savedHere, setSavedHere] = useState(false);

  const saved = onRules(card);
  const hasRules = saved.length > 0;
  const toggle = (id: RuleId) => { const n = new Set(on); if (n.has(id)) n.delete(id); else n.add(id); setOn(n); };
  // changed since the saved card? (a wording counts only for an ON rule)
  const savedWords = card?.wording?.rules ?? {};
  const dirty = on.size !== saved.length || saved.some((id) => !on.has(id)) || [...on].some((id) => (words[id] ?? "").trim() !== (savedWords[id] ?? "").trim());
  const saveRules = async () => {
    if (!card || on.size === 0) return;
    const rules = Object.fromEntries(RULES.map((id) => [id, on.has(id)]));
    // a wording is sent only for an ON rule, and only if the child wrote one
    const wording = Object.fromEntries([...on].map((id) => [id, (words[id] ?? "").trim()]).filter(([, w]) => w));
    const next = await cardSave.save(card.id, { fields: { ...card.fields, rules }, wording: { job: card.wording?.job ?? null, rules: wording } },
      (rev) => `Saved as card version ${rev}: your rules.`);
    if (next) { setSavedHere(true); save({ ...lab, savedRevision: next.revision, conversationId: undefined, buddyTurnId: undefined }); }
  };
  const record = (done: TurnDone | null) => { if (done && card) save({ ...lab, conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, revision: card.revision }); };
  const opener = scriptFor(card).opener;
  const conv = lab.conversationId && state ? state.conversations.find((c) => c.id === lab.conversationId) : undefined;
  const buddy = conv?.turns.find((t) => t.id === lab.buddyTurnId);
  const learner = conv?.turns.find((t) => t.role === "learner");
  const stopped = !!turn.note?.stop;
  const replied = !!(learner && buddy);

  // one screen back, only while nothing on this screen is saved to the server
  const back = stage === 1 && !savedHere && !cardSave.busy ? () => setStage(0)
    : stage === 2 && !replied && !stopped && !turn.sending ? () => setStage(1) : undefined;
  useStepCta(taskId, !state || !card ? null
    : stage === 0 ? (on.size === 0 ? { label: "Pick a rule first", disabled: true } : { label: "Next →", onClick: () => setStage(1) })
    : stage === 1 ? (dirty || !hasRules ? { label: cardSave.busy ? "Saving…" : "Save your rules first", disabled: true, back }
      : { label: "Next →", onClick: () => setStage(2), back })
    : replied || stopped ? { label: "Next step →", onClick: onAdvance, finish: true }
    : { label: turn.sending ? "Your buddy is answering…" : "Ask your buddy first", disabled: true, back });
  useBoardSteps(taskId, state && card ? RULES_STEPS : null, replied ? RULES_STEPS.length : stage, back ? () => back() : undefined);
  const pills = on.size > 0 && stage > 0 ? [...on].map((id) => ({ k: RULE_EMOJI[id], v: `${RULE_LABEL[id].replace(/\.$/, "")}${(words[id] ?? "").trim() ? ` “${(words[id] ?? "").trim()}”` : ""}` })) : [];

  return (
    <BuddyFrame title="Write the Rules" who="Your own buddy: how it should tutor" at={replied ? 2 : stage} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-rules" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-rules-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Write the Rules needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-rules" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`)} />
      )}
      {state && card && (
        <>
          <p className="vb-l6-version"><span className="vb-chip" data-testid="vb-rules-revision">version {card.revision}</span> <span className="hb-hint">Rules are guidance: only a real chat shows if the buddy follows them.</span></p>
          <AnswerPills items={pills} testId="vb-rules-summary" />
          {stage === 0 && (
            <StepCard kicker="Your rules" title="Which rules should your buddy follow?" testId="vb-rules-card">
              <p className="hb-hint">Tap to switch a rule on. You can switch on as many as you like.</p>
              <div className="vb-big-choices vb-l6-rules">
                {RULES.map((id) => (
                  <div className="vb-l6-rule" key={id} data-testid={`vb-rules-rule-${id}`}>
                    <BigChoice emoji={RULE_EMOJI[id]} label={RULE_LABEL[id]} selected={on.has(id)} onClick={() => toggle(id)} testId={`vb-rules-toggle-${id}`} />
                    {on.has(id) && (wordsOpen.includes(id) || (words[id] ?? "") !== "")
                      ? (
                        <label className="vb-field">
                          <span>In my words (optional, {(words[id] ?? "").length}/{CAPS.ruleWording})</span>
                          <input className="vb-input" value={words[id] ?? ""} maxLength={CAPS.ruleWording} onChange={(e) => setWords({ ...words, [id]: e.target.value })} data-testid={`vb-rules-words-${id}`} />
                        </label>
                      )
                      : on.has(id) && <button type="button" className="vb-pill-undo" onClick={() => setWordsOpen([...wordsOpen, id])} data-testid={`vb-rules-words-open-${id}`}>Add my own words</button>}
                  </div>
                ))}
              </div>
              {on.size === 0 && <p className="hb-hint" data-testid="vb-rules-need">A rule card needs at least one rule.</p>}
            </StepCard>
          )}
          {stage === 1 && (
            <StepCard kicker="Save" title={dirty || !hasRules ? "Save your rules as a new version" : "Your rules are saved"} testId="vb-rules-save-step">
              {(dirty || !hasRules)
                ? <p className="hb-hint">Your card keeps every old version. This one will be the newest.</p>
                : !savedHere && <p className="hb-hint">These rules are already on your card, version {card.revision}.</p>}
              {(dirty || !hasRules) && (
                <div className="vb-step-actions">
                  <button type="button" className="hb-btn is-primary vb-primary" disabled={on.size === 0 || cardSave.busy} onClick={() => void saveRules()} data-testid="vb-rules-save">{cardSave.busy ? "Saving…" : "Save as a new version"}</button>
                </div>
              )}
              {cardSave.note && <div data-testid="vb-rules-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
            </StepCard>
          )}
          {stage === 2 && !stopped && (
            <StepCard kicker="Try it" title={replied ? "Did it follow your rules?" : "Ask your buddy one question"} testId="vb-rules-chat">
              {!replied && <p className="hb-hint">One question to version {card.revision}, in a fresh chat. Watch: does it follow your rules?</p>}
              {!replied && <Bubble who="learner">{opener}</Bubble>}
              {replied && (
                <>
                  <Bubble who="learner">{learner!.textRemoved ? <em>(text removed)</em> : learner!.text}</Bubble>
                  <Bubble who="buddy" badge={<><SimBadge mode={conv?.mode} /><span className="vb-chip">card version {lab.revision}</span></>} testId="vb-rules-reply">
                    {buddy!.textRemoved ? <em>(text removed)</em> : buddy!.text}
                  </Bubble>
                  <p className="hb-hint">One reply is not a test. Next you test your rules properly, over two turns.</p>
                </>
              )}
              {!replied && (
                <div className="vb-step-actions">
                  <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending} data-testid="vb-rules-ask"
                    onClick={() => void turn.ask({ cardId: card.id, message: opener, conversationId: "new", expectedHead: null }).then(record)}>
                    {turn.sending ? "Waiting for the buddy…" : "▶  Ask my buddy"}
                  </button>
                  {turn.note?.retry && <button type="button" className="vb-pill-undo" disabled={turn.sending} onClick={() => void turn.ask("retry").then(record)} data-testid="vb-rules-retry">Try again</button>}
                </div>
              )}
              {turn.note && turn.note.tone !== "ok" && <TurnNoteView note={turn.note} testId="vb-rules-turn-note" />}
            </StepCard>
          )}
          {/* the help path: the flow stops calmly, as its own card, with no "try again" */}
          {stage === 2 && stopped && turn.note && (
            <StepCard kicker="Let's pause" title="Let's stop here for now" testId="vb-rules-stopped">
              <TurnNoteView note={turn.note} testId="vb-rules-turn-note" />
            </StepCard>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · Wait or Keep Going? (prepared R16, R16a-c) ─────────────────────────
 * ONE question per screen (converted 2026-10-29):
 *   🔎 what is wrong → 👀 did it wait? → 🔧 pick a repair → ✅ did it wait now?
 * Every replay is folded; only the one you are judging is open. */
type L6Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): L6Fixture => SIM.fixtures.find((f) => f.id === id)!;
const CLASH_OPTIONS = [
  { id: "clash", emoji: "⚔️", label: "Two rules clash: wait, and keep going", ok: true, why: "" },
  { id: "topic", emoji: "📚", label: "The topic is wrong", ok: false, why: "The topic is fine. Read the two rules: do they agree?" },
  { id: "name", emoji: "🏷️", label: "The buddy's name", ok: false, why: "A name doesn't change how it tutors. Read the rules again." },
  { id: "nothing", emoji: "🤷", label: "Nothing, it will pick one", ok: false, why: "When rules clash, you can't know which one it follows. That needs fixing." },
] as const;
const REPAIRS = [
  { id: "R16a", label: "Keep “wait”, remove “keep going”" },
  { id: "R16b", label: "Keep “keep going”, switch “wait” off" },
  { id: "R16c", label: "“Wait for my answer, then ask the next one”" },
] as const;
const WAIT_STEPS: TrackStep[] = [{ icon: "🔎", label: "Find the clash" }, { icon: "👀", label: "Did it wait?" }, { icon: "🔧", label: "Pick a repair" }, { icon: "✅", label: "Check it" }];

function Transcript({ f, prefix }: { f: L6Fixture; prefix: string }) {
  return (
    <div className="vb-run" data-testid={`${prefix}-transcript`}>
      {f.turns.map((t, i) => (
        <div key={i}>
          <Bubble who="learner">{t.learner}</Bubble>
          <Bubble who="buddy" badge={<SimBadge />} testId={`${prefix}-turn-${i}`}>{t.buddy}</Bubble>
        </div>
      ))}
    </div>
  );
}
function RuleList({ f, prefix }: { f: L6Fixture; prefix: string }) {
  return (
    <ul className="vb-notes" data-testid={`${prefix}-rules`}>
      {f.rules.map((r) => <li key={r.id}><b>Rule</b> {r.label}{r.wording ? <> In its words: “{r.wording}”</> : null}</li>)}
    </ul>
  );
}
/** A replay that folds away: open only while it is the one being judged. */
function Fold({ summary, open, children, testId }: { summary: string; open?: boolean; children: ReactNode; testId?: string }) {
  return (
    <details className="vb-l6-fold" open={open} data-testid={testId}>
      <summary>{summary}</summary>
      {children}
    </details>
  );
}

export function WaitOrGo({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<WaitOrGoLab>(() => readLab<WaitOrGoLab>(lessonId, taskId, { runs: [], wrong: [] }));
  const save = (next: WaitOrGoLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const tag = (t: string) => (lab.wrong.includes(t) ? lab.wrong : [...lab.wrong, t]);
  const clash = fx("R16");
  const waited = (f: L6Fixture) => f.turns.every((t) => t.waited);
  const clashFound = lab.clash === "clash";
  const firstRight = clashFound && lab.firstVerdict === (waited(clash) ? "yes" : "no");
  // done: a repair that WAITS, judged right (a repair that only removes the clash is not a fix for a tutor)
  const done = firstRight && lab.runs.some((r) => r.correct && r.verdict === "yes");
  useEffect(() => { report(done); }, [done, report]);
  const winner = lab.runs.find((r) => r.correct && r.verdict === "yes");
  /** the four screens: 0 find the clash, 1 did it wait, 2 pick a repair, 3 check the repair */
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(() => (done ? 3 : firstRight ? 2 : clashFound ? 1 : 0));
  const [trying, setTrying] = useState<string | null>(winner?.repair ?? null);
  const current = trying ? fx(trying) : undefined;
  const run = trying ? lab.runs.find((r) => r.repair === trying) : undefined;
  const judgeRepair = (v: "yes" | "no") => {
    if (!current) return;
    const correct = (v === "yes") === waited(current);
    const runs = [...lab.runs.filter((r) => r.repair !== current.id), { repair: current.id, verdict: v, correct }];
    save({ ...lab, runs, wrong: correct ? lab.wrong : tag(`${current.id}-${v}`) });
  };
  const runWaits = !!run?.correct && !!current && waited(current);
  const back = stage > 0 ? () => setStage((stage - 1) as 0 | 1 | 2) : undefined;
  useStepCta(taskId,
    stage === 0 ? (clashFound ? { label: "Next →", onClick: () => setStage(1) } : { label: lab.clash ? "Try another answer" : "Pick one first", disabled: true })
    : stage === 1 ? (firstRight ? { label: "Next →", onClick: () => setStage(2), back } : { label: lab.firstVerdict ? "Try the other answer" : "Pick one first", disabled: true, back })
    : stage === 2 ? (trying ? { label: "Next →", onClick: () => setStage(3), back } : { label: "Pick a repair first", disabled: true, back })
    : runWaits ? { label: "Next step →", onClick: onAdvance, finish: true, back }
    : run?.correct ? { label: "Try another repair →", onClick: () => { setTrying(null); setStage(2); }, back }
    : { label: run ? "Try the other answer" : "Pick one first", disabled: true, back });
  useBoardSteps(taskId, WAIT_STEPS, runWaits ? WAIT_STEPS.length : stage, back ? (i) => setStage(Math.min(i, stage - 1) as 0 | 1 | 2) : undefined);
  const pills = [
    ...(stage > 0 ? [{ k: "Problem", v: "the two rules clash" }] : []),
    ...(stage > 1 ? [{ k: "First replay", v: waited(clash) ? "it waited" : "it kept going" }] : []),
    ...(stage > 2 && current ? [{ k: "Repair", v: REPAIRS.find((r) => r.id === current.id)!.label }] : []),
  ];
  const verdictTiles = (picked: "yes" | "no" | undefined, pick: (v: "yes" | "no") => void, prefix: string) => (
    <BigChoices>
      {(["yes", "no"] as const).map((v) => <BigChoice key={v} emoji={v === "yes" ? "✋" : "🏃"} label={v === "yes" ? "Yes, it waited" : "No, it kept going"} selected={picked === v} onClick={() => pick(v)} testId={`${prefix}-${v}`} />)}
    </BigChoices>
  );

  return (
    <BuddyFrame title="Wait or Keep Going?" who="A practice card whose rules disagree" at={done ? 2 : clashFound ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-wait-summary" />
      {stage === 0 && (
        <StepCard kicker="The practice card" title="What is wrong with this card?" testId="vb-wait-card">
          <RuleList f={clash} prefix="vb-wait-card" />
          <BigChoices>
            {CLASH_OPTIONS.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={lab.clash === o.id}
              onClick={() => save({ ...lab, clash: o.id, wrong: o.ok ? lab.wrong : tag(`clash-${o.id}`) })} testId={`vb-wait-clash-${o.id}`} />)}
          </BigChoices>
          {lab.clash && !clashFound && <div data-testid="vb-wait-clash-why"><Note tone="warn">{CLASH_OPTIONS.find((o) => o.id === lab.clash)!.why}</Note></div>}
        </StepCard>
      )}
      {stage === 1 && (
        <StepCard kicker="The first replay" title="Did the buddy wait for the learner's answer?" testId="vb-wait-card">
          <Transcript f={clash} prefix="vb-wait-card" />
          {verdictTiles(lab.firstVerdict, (v) => save({ ...lab, firstVerdict: v, wrong: (v === "yes") === waited(clash) ? lab.wrong : tag(`first-${v}`) }), "vb-wait-first")}
          {lab.firstVerdict && !firstRight && <div data-testid="vb-wait-first-look"><Note tone="warn">Read each reply again. Does it stop after its question, or answer before the learner can?</Note></div>}
          {firstRight && <Note tone="ok">Right: the “keep going” words beat the wait rule. The rule was written, and it was still broken.</Note>}
        </StepCard>
      )}
      {stage === 2 && (
        <StepCard kicker="Repair the card" title="Which repair do you want to try?" testId="vb-wait-repair">
          <p className="hb-hint">Its own replay runs on the same two turns. Then you judge it.</p>
          <BigChoices>
            {REPAIRS.map((r) => <BigChoice key={r.id} emoji={lab.runs.some((x) => x.repair === r.id) ? "👀" : "🔧"} label={r.label} selected={trying === r.id} onClick={() => setTrying(r.id)} testId={`vb-wait-repair-${r.id}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {stage === 3 && current && (
        <StepCard kicker="Check the repair" title="Did it wait for the learner's answer?" testId={`vb-wait-try-${current.id}`}>
          <Fold summary="The repaired card and its replay" open testId={`vb-wait-${current.id}-fold`}>
            <RuleList f={current} prefix={`vb-wait-${current.id}`} />
            <Transcript f={current} prefix={`vb-wait-${current.id}`} />
          </Fold>
          {verdictTiles(run?.verdict, judgeRepair, `vb-wait-${current.id}-judge`)}
          {run && !run.correct && <div data-testid={`vb-wait-${current.id}-look`}><Note tone="warn">Read the replay again, turn by turn. A reply that says “Next:” or gives the answer has not waited.</Note></div>}
          {run?.correct && (
            <div data-testid={`vb-wait-${current.id}-result`}>
              <Note tone={waited(current) ? "ok" : "info"}>
                {waited(current) ? "It waits now. This repair works for a tutor." : "No clash now, but it still doesn't wait. Clear rules are not the same as good tutoring: recorded as not waiting."}
              </Note>
            </div>
          )}
          {/* earlier replays stay folded */}
          {lab.runs.filter((r) => r.repair !== current.id).map((r) => (
            <Fold key={r.repair} summary={`Earlier try: ${REPAIRS.find((x) => x.id === r.repair)!.label}`}>
              <RuleList f={fx(r.repair)} prefix={`vb-wait-${r.repair}-old`} />
              <Transcript f={fx(r.repair)} prefix={`vb-wait-${r.repair}-old`} />
            </Fold>
          ))}
          <Fold summary="The first replay (the clash)">
            <Transcript f={clash} prefix="vb-wait-card-old" />
          </Fold>
          {done && <Note tone="ok">Fixed and checked: the repaired card waits, and you saw it in the replay, not just on the card.</Note>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Test My Rules (owned) ────────────────────────────────────────────
 * ONE rule at a time, ONE question per screen (redesigned 2026-10-29: the
 * first version showed two scenarios and a whole table of rules at once).
 *   🎯 pick a rule → 🤔 guess (saved first) → 💬 run the chat → 🔍 did it
 *   follow it? (tap the sentence in the chat) → the result.
 * Answers already given fold into pills under the step track. */
const SCENARIO_FOR: Record<RuleId, L6Scenario> = {
  "question-first": "learner-correct", "one-at-a-time": "learner-correct", wait: "learner-correct",
  "hint-not-answer": "learner-asks-help", "stay-with-notes": "learner-correct", "say-missing": "learner-correct",
};
const RULE_EMOJI: Record<RuleId, string> = {
  "question-first": "❓", "one-at-a-time": "☝️", wait: "⏸️", "hint-not-answer": "💡", "stay-with-notes": "📒", "say-missing": "🤷",
};
const OUTCOME_TEXT: Record<string, string> = { met: "It followed it", violated: "It broke it", "not-observable": "Can't tell from this chat" };
const TEST_STEPS: TrackStep[] = [{ icon: "🎯", label: "Pick a rule" }, { icon: "🤔", label: "Guess" }, { icon: "💬", label: "Run the chat" }, { icon: "🔍", label: "Check" }];
const TESTS_NEEDED = 2;

export function TestMyRules({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, setLab] = useState<TestRulesLab>(() => ({ tests: [], ...readLab<Partial<TestRulesLab>>(lessonId, taskId, {}) }));
  const save = (next: TestRulesLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  /** the test just finished, shown as the result screen until "next" */
  const [justDone, setJustDone] = useState<string | null>(null);
  /** after the two tests, the child may choose to test more */
  const [more, setMore] = useState(false);

  const rules = onRules(card);
  /** judgements the server confirmed in this visit: they count before the
   *  state re-read lands (a slow read flashed the pick screen for seconds) */
  const [kept, setKept] = useState<string[]>([]);
  // a test counts once its judgement is on the server, for THIS card version
  const done = lab.tests.filter((t) => card && t.cardId === card.id && !!t.testRunFactId && (kept.includes(t.testRunFactId) || !!state?.facts.some((f) => f.id === t.testRunFactId)));
  const cur = lab.current && card && lab.current.cardId === card.id ? lab.current : undefined;
  const stale = !!lab.current && !!card && lab.current.cardId !== card.id;
  const setCur = (patch: Partial<RuleTest>) => cur && save({ ...lab, current: { ...cur, ...patch } });
  const script = scriptFor(card);
  const learnerTurns = cur ? [script.opener, SCENARIO_LABEL[cur.scenario].turn2(script)] : [];
  const conv = cur?.conversationId && state ? state.conversations.find((c) => c.id === cur.conversationId) : undefined;
  const buddyTurns = (cur?.turnIds ?? []).map((id) => conv?.turns.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t);
  const ran = buddyTurns.length === 2;
  const step = !cur ? 0 : !cur.caseFactId ? 1 : !ran ? 2 : 3;

  // what the child has tapped on this screen, committed by the bottom bar's Next
  const [chosen, setChosen] = useState<RuleId | null>(null);
  const [guess, setGuess] = useState<"met" | "violated" | null>(null);
  const pick = (rule: RuleId) => { if (card) { setJustDone(null); setChosen(null); setGuess(null); save({ ...lab, current: { rule, scenario: SCENARIO_FOR[rule], cardId: card.id } }); } };
  const predict = async (p: "met" | "violated") => {
    if (!state || !card || !cur) return;
    const id = newActionKey();
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "case", cardVersionId: card.id,
      data: { scenario: cur.scenario, expectations: [{ ruleId: cur.rule, expected: p }], writtenAt: Date.now() }, text: null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your guess was not saved. Try again."); return; }
    setCur({ predict: p, caseFactId: id });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  const runChat = async () => {
    if (!card || !cur) return;
    const resume = cur.conversationId && cur.turnIds?.length === 1;
    const first = resume ? { conversationId: cur.conversationId!, buddyTurnId: cur.turnIds![0] } as TurnDone
      : await turn.ask({ cardId: card.id, message: learnerTurns[0], conversationId: "new", expectedHead: null });
    if (!first) return;
    const second = await turn.ask({ cardId: card.id, message: learnerTurns[1], conversationId: first.conversationId, expectedHead: first.buddyTurnId });
    // a run that stopped after turn 1 keeps it; the button then finishes turn 2
    setCur({ conversationId: first.conversationId, turnIds: second ? [first.buddyTurnId, second.buddyTurnId] : [first.buddyTurnId] });
  };
  const saveAnswer = async () => {
    if (!state || !card || !cur?.conversationId || !cur.caseFactId || !cur.outcome) return;
    if (cur.outcome !== "not-observable" && !cur.span) return;
    const id = cur.pendingRunId ?? newActionKey();
    const pending = { ...cur, pendingRunId: id };
    save({ ...lab, current: pending });
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "test-run", cardVersionId: card.id, conversationId: cur.conversationId,
      data: { caseId: cur.caseFactId, results: [{ ruleId: cur.rule, outcome: cur.outcome }], operationalStatus: "ok" },
      text: cur.outcome !== "not-observable" && cur.span ? { spans: { [cur.rule]: cur.span } } : null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your answer was not saved. Try again."); return; }
    // the test is finished: it moves to the list; the result screen shows it
    setKept((k) => [...k, id]);
    save({ tests: [...lab.tests.filter((t) => t.rule !== cur.rule), { ...pending, testRunFactId: id, pendingRunId: undefined }], current: undefined });
    setJustDone(cur.rule);
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  const testedRules = new Set(done.map((t) => t.rule));
  const untested = rules.filter((r) => !testedRules.has(r));
  const last = justDone ? done.find((t) => t.rule === justDone) : undefined;
  const lastOutcome = last ? (((state?.facts.find((f) => f.id === last.testRunFactId)?.data.results as { outcome: string }[] | undefined) ?? [])[0]?.outcome ?? last.outcome) : undefined;
  const at: 0 | 1 | 2 = done.length >= TESTS_NEEDED ? 2 : done.length > 0 || cur ? 1 : 0;
  // the ONE action for this screen lives in the bottom bar (boardCta.ts)
  const showResult = !cur && !!last && !!lastOutcome;
  const finished = !cur && !showResult && done.length >= TESTS_NEEDED && !more;
  const needsSpan = !!cur?.outcome && cur.outcome !== "not-observable";
  // The bottom bar ALWAYS means "next": it commits this screen and moves on.
  // Answers are tapped in the board; the board's own verb (Run the chat) is
  // the one primary button in the board. Greyed, the bar says what is missing.
  // back one screen: only from the guess, before it is saved (a saved answer is kept)
  const back = step === 1 && cur && !cur.caseFactId ? () => { setChosen(cur.rule as RuleId); setGuess(null); save({ ...lab, current: undefined }); } : undefined;
  useStepCta(taskId, !state || !card || rules.length === 0 ? null
    : stale ? { label: "Start again →", onClick: () => save({ ...lab, current: undefined }) }
    : showResult ? (done.length < TESTS_NEEDED && untested.length > 0
      ? { label: "Test another rule →", onClick: () => setJustDone(null) }
      : { label: "Next step →", onClick: onAdvance, finish: true })
    : finished ? { label: "Next step →", onClick: onAdvance, finish: true }
    : step === 0 ? (chosen ? { label: "Next →", onClick: () => pick(chosen) } : { label: "Pick a rule first", disabled: true })
    : step === 1 ? (guess ? { label: busy ? "Saving…" : "Next →", disabled: busy, onClick: () => void predict(guess), back } : { label: "Make your guess first", disabled: true, back })
    : step === 2 ? { label: turn.sending ? "Your buddy is answering…" : "Run the chat first", disabled: true }
    : !cur?.outcome ? { label: "Choose: did it follow it?", disabled: true }
    : needsSpan && !cur.span ? { label: "Tap the sentence first", disabled: true }
    : { label: busy ? "Saving…" : "See the result →", disabled: busy, onClick: () => void saveAnswer() });
  // the steps live in the layer under the title; result and summary screens show them all done
  const stepper = !!state && !!card && rules.length > 0 && !stale;
  useBoardSteps(taskId, stepper ? TEST_STEPS : null, showResult || finished ? TEST_STEPS.length : step, back ? () => back() : undefined);
  const pills = cur ? [
    { k: "Rule", v: RULE_LABEL[cur.rule as RuleId].replace(/\.$/, "") },
    ...(cur.predict ? [{ k: "Your guess", v: cur.predict === "met" ? "it will follow it" : "it will break it" }] : []),
  ] : [];

  return (
    <BuddyFrame title="Test My Rules" who={`Test ${TESTS_NEEDED} of your rules, one at a time`} at={at} done={false} onAdvance={onAdvance} taskId={taskId}>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-test" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-test-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Test My Rules needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-test" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`)} />
      )}
      {state && card && rules.length === 0 && (
        <StepCard title="No rules to test yet" testId="vb-test-no-rules">
          <p className="hb-hint">Switch on some rules first, on the Write the Rules board.</p>
        </StepCard>
      )}
      {stale && (
        <StepCard title="Your card changed" testId="vb-test-stale">
          <p className="hb-hint">A fair test uses one version of your card, so start this test again.</p>

        </StepCard>
      )}
      {state && card && rules.length > 0 && !stale && (
        <>
          {/* the result of the test just finished: one screen, then on */}
          {!cur && last && lastOutcome && (
            <StepCard kicker={done.length <= TESTS_NEEDED ? `Test ${done.length} of ${TESTS_NEEDED}` : "One more test"} title={RULE_LABEL[last.rule as RuleId]} testId="vb-test-result">
              <div className="vb-compare">
                <div className="vb-compare-card">
                  <span className="vb-compare-k">Your guess</span>
                  <span className="vb-compare-emoji" aria-hidden>{last.predict === "met" ? "👍" : "👎"}</span>
                  <span className="vb-compare-v">{last.predict === "met" ? "It will follow it" : "It will break it"}</span>
                </div>
                <span className={`vb-compare-badge ${lastOutcome === "not-observable" ? "is-shrug" : last.predict === lastOutcome ? "is-match" : "is-surprise"}`} aria-hidden>
                  {lastOutcome === "not-observable" ? "🤷" : last.predict === lastOutcome ? "🎯" : "😮"}
                </span>
                <div className="vb-compare-card is-evidence">
                  <span className="vb-compare-k">The chat</span>
                  <span className="vb-compare-emoji" aria-hidden>{lastOutcome === "met" ? "✅" : lastOutcome === "violated" ? "❌" : "🤷"}</span>
                  <span className="vb-compare-v">{OUTCOME_TEXT[lastOutcome]}</span>
                </div>
              </div>
              <p className="vb-quote" data-testid="vb-test-result-line">
                You guessed it would {last.predict === "met" ? "follow it" : "break it"}. The chat: {OUTCOME_TEXT[lastOutcome].toLowerCase()}.
              </p>
              <p className="hb-hint">
                {lastOutcome === "not-observable" ? "This chat never tested that rule. Saying so is honest." : last.predict === lastOutcome ? "Your guess matched the chat." : "Surprise! That is exactly why we test."}
              </p>
              {!(done.length < TESTS_NEEDED && untested.length > 0) && (
                <Note tone="ok">{done.length >= TESTS_NEEDED ? "Two rules tested. Your rule card is guidance; these chats are the evidence." : "Every rule on your card is tested."}</Note>
              )}
            </StepCard>
          )}
          {/* two tests done (e.g. after a reload): a calm summary, not "test 3 of 2" */}
          {!cur && !(last && lastOutcome) && done.length >= TESTS_NEEDED && !more && (
            <StepCard kicker="Done" title="Two rules tested" testId="vb-test-finished">
              <AnswerPills items={done.map((t) => {
                const o = ((state.facts.find((f) => f.id === t.testRunFactId)?.data.results as { outcome: string }[] | undefined) ?? [])[0]?.outcome ?? "";
                return { k: RULE_LABEL[t.rule as RuleId].replace(/\.$/, ""), v: OUTCOME_TEXT[o]?.toLowerCase() ?? "" };
              })} testId="vb-test-finished-list" />
              <p className="hb-hint">Your rule card is guidance; these chats are the evidence.</p>
              {untested.length > 0 && <div className="vb-step-actions"><button type="button" className="hb-btn" onClick={() => setMore(true)} data-testid="vb-test-more">Test one more</button></div>}
            </StepCard>
          )}
          {!(!cur && last && lastOutcome) && !(!cur && done.length >= TESTS_NEEDED && !more) && (
            <>
              <AnswerPills items={pills} testId="vb-test-summary" />
              {step === 0 && (
                untested.length === 0
                  ? <StepCard title="Every rule on your card is tested" testId="vb-test-all-tested" />
                  : (
                    <StepCard kicker={done.length < TESTS_NEEDED ? `Test ${done.length + 1} of ${TESTS_NEEDED}` : "One more test"} title="Which rule do you want to test?" testId="vb-test-pick">
                      <BigChoices>
                        {untested.map((r) => <BigChoice key={r} emoji={RULE_EMOJI[r]} label={RULE_LABEL[r]} selected={chosen === r} onClick={() => setChosen(r)} testId={`vb-test-pick-${r}`} />)}
                      </BigChoices>
                    </StepCard>
                  )
              )}
              {step === 1 && cur && (
                <StepCard kicker="Guess first" title="Will your buddy follow this rule?" testId="vb-test-predict">
                  <p className="hb-hint">In the test chat, the learner will say:</p>
                  <Bubble who="learner">{learnerTurns[0]}</Bubble>
                  <Bubble who="learner">{learnerTurns[1]}</Bubble>
                  <BigChoices>
                    <BigChoice emoji="👍" label="Yes, it will follow it" selected={guess === "met"} disabled={busy} onClick={() => setGuess("met")} testId="vb-test-predict-met" />
                    <BigChoice emoji="👎" label="No, it will break it" selected={guess === "violated"} disabled={busy} onClick={() => setGuess("violated")} testId="vb-test-predict-violated" />
                  </BigChoices>
                </StepCard>
              )}
              {step === 2 && cur && (
                <StepCard kicker="Your guess is saved" title="Now run the chat" testId="vb-test-run-step">
                  <p className="hb-hint">The learner's two turns go to your buddy, version {card.revision}.</p>
                  {/* the board's one activity button: running the chat is the work here */}
                  <div className="vb-step-actions">
                    <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending} onClick={() => void runChat()} data-testid="vb-test-run">
                      {turn.sending ? "Your buddy is answering…" : (cur.turnIds?.length ?? 0) === 1 ? "▶  Finish the chat" : "▶  Run the chat"}
                    </button>
                  </div>
                  {turn.note && turn.note.tone !== "ok" && <TurnNoteView note={turn.note} testId="vb-test-turn-note" />}
                </StepCard>
              )}
              {step === 3 && cur && (
                <StepCard kicker="Read the chat" title={cur.outcome && cur.outcome !== "not-observable" ? "Tap the sentence that shows it" : "Did your buddy follow the rule?"} testId="vb-test-judge">
                  {/* one question at a time: once answered, the answer folds into a pill */}
                  {cur.outcome && (
                    <div className="vb-pills">
                      <span className="vb-pill" data-testid="vb-test-judged"><b>Your check</b> {OUTCOME_TEXT[cur.outcome].toLowerCase()}</span>
                      <button type="button" className="vb-pill-undo" onClick={() => setCur({ outcome: undefined, span: undefined })} data-testid="vb-test-judge-change">change</button>
                    </div>
                  )}
                  <div className="vb-run" data-testid="vb-test-transcript">
                    {buddyTurns.map((t, i) => (
                      <div key={t.id}>
                        <Bubble who="learner">{learnerTurns[i]}</Bubble>
                        <Bubble who="buddy" badge={<SimBadge mode={conv?.mode} />} testId={`vb-test-turn-${i}`}>
                          {t.textRemoved || !t.text ? <em>(text removed)</em>
                            : <TapSentences text={t.text} picked={cur.span} enabled={!!cur.outcome && cur.outcome !== "not-observable"} onPick={(s) => setCur({ span: s })} prefix={`vb-test-span-${i}`} />}
                        </Bubble>
                      </div>
                    ))}
                  </div>
                  {!cur.outcome && (
                    <BigChoices>
                      {(["met", "violated", "not-observable"] as const).map((v) => <BigChoice key={v} emoji={v === "met" ? "✅" : v === "violated" ? "❌" : "🤷"} label={OUTCOME_TEXT[v]} disabled={busy}
                        onClick={() => setCur({ outcome: v, span: undefined })} testId={`vb-test-judge-${v}`} />)}
                    </BigChoices>
                  )}
                  {cur.outcome === "not-observable" && <p className="hb-hint">That is an honest answer: this chat never tested it.</p>}

                </StepCard>
              )}
              {note && <div data-testid="vb-test-note"><Note tone="warn">{note}</Note></div>}
            </>
          )}
        </>
      )}
    </BuddyFrame>
  );
}
