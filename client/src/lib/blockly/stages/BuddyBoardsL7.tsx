/* ─── Module 8 L7 "Break and Repair" boards (batch 8.6) ────────────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L6: every reply
 * is the practice machine's, badged SIMULATION; nothing completes, pays XP or
 * claims anything. Design: docs/ai-studio/hatch-m8/batch-8.6-design.md.
 *   1 · Stress-Test My Buddy  (owned: three scenarios on the child's own card;
 *                              what each ON rule should do is SAVED before the
 *                              run (`case`), then judged with the buddy's own
 *                              sentence (`test-run`); a service problem is a
 *                              test-run with operationalStatus ≠ ok, never a
 *                              judged result)
 *   2 · The Missing Wait Rule (prepared R17, R17a-c: a card with no wait rule
 *                              dumps the answer; two judgements per replay)
 *   3 · Repair and Recheck    (owned: change ONE rule, rerun the broken test on
 *                              both versions, one held-back test, then the
 *                              release checklist (a `note`)) */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Note } from "./HatchStage";
import "./BuddyBoardsL7.css";
import SIM from "@/data/buddy/voice-l7-sim.json";
import { readLab, writeLab } from "@/lib/buddy/labs";
import { CAPS, RULES, RULE_LABEL, type RuleId } from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { BuddyServerState, ServerCard, ServerTurn } from "@/lib/buddy/mirror";
import { SCENARIO_BLURB, SCENARIO_EMOJI, SCENARIO_TITLE, STRESS_SCENARIOS, scenarioTurns, type L7Scenario } from "@/lib/buddy/scenarios";
import {
  AnswerPills, BigChoice, BigChoices, Bubble, BuddyFrame, FirstCardPanel, LoadProblem, SimBadge, StepCard, TapSentences, TurnNoteView, latestCard, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep, type TurnDone,
} from "./buddyParts";

/* ─── shared pieces ──────────────────────────────────────────────────────── */
type Outcome = "met" | "violated" | "not-observable";
type Judge = { outcome: Outcome; span?: string };
type Cta = { label: string; disabled?: boolean; onClick?: () => void; back?: () => void; finish?: boolean };
/** One scenario run on one card version: kept on this device by id; the work
 *  itself (case, chat, test-run) is on the server. */
export type ScenarioRec = {
  scenario: L7Scenario; cardId: string;
  expectations?: Record<string, "met" | "violated">; caseFactId?: string;
  conversationId?: string; turnIds?: string[];
  judgments?: Record<string, Judge>; pendingRunId?: string; testRunFactId?: string;
};

const RULE_EMOJI: Record<RuleId, string> = {
  "question-first": "❓", "one-at-a-time": "☝️", wait: "⏸️", "hint-not-answer": "💡", "stay-with-notes": "📒", "say-missing": "🤷",
};
const OUTCOME_TEXT: Record<Outcome, string> = { met: "It followed it", violated: "It broke it", "not-observable": "Can't tell from this chat" };
const OUTCOME_EMOJI: Record<Outcome, string> = { met: "✅", violated: "❌", "not-observable": "🤷" };
/** server CAPS.note: a limit is one short line */
const NOTE_CAP = 120;
const shortRule = (id: string) => (RULE_LABEL[id as RuleId] ?? id).replace(/\.$/, "");
/** The ON rules of a card, in catalogue order. */
const onRules = (card: ServerCard | undefined): RuleId[] => {
  const r = ((card?.fields as { rules?: Record<string, boolean> } | undefined)?.rules ?? {});
  return RULES.filter((id) => r[id]);
};
const refreshed = async (refresh: () => Promise<{ kind: string }>) => { await refresh(); };

/** A chat, turn by turn; a reply's sentences can be tapped where they stand. */
function Chat({ learnerTurns, turns, mode, prefix, tap }: {
  learnerTurns: string[]; turns: ServerTurn[]; mode?: string; prefix: string; tap?: { picked?: string; onPick: (s: string) => void; enabled: boolean };
}) {
  return (
    <div className="vb-run" data-testid={`${prefix}-transcript`}>
      {turns.map((t, i) => (
        <div key={t.id}>
          <Bubble who="learner">{learnerTurns[i]}</Bubble>
          <Bubble who="buddy" badge={<SimBadge mode={mode} />} testId={`${prefix}-turn-${i}`}>
            {t.textRemoved || !t.text ? <em>(text removed)</em>
              : tap ? <TapSentences text={t.text} picked={tap.picked} enabled={tap.enabled} onPick={tap.onPick} prefix={`${prefix}-span-${i}`} /> : t.text}
          </Bubble>
        </div>
      ))}
    </div>
  );
}
const turnsOf = (state: BuddyServerState | null, conversationId?: string, ids?: string[]) => {
  const conv = conversationId && state ? state.conversations.find((c) => c.id === conversationId) : undefined;
  return { conv, turns: (ids ?? []).map((id) => conv?.turns.find((t) => t.id === id)).filter((t): t is ServerTurn => !!t) };
};
const confirmedFact = (state: BuddyServerState | null, kept: string[], id?: string) => !!id && (kept.includes(id) || !!state?.facts.some((f) => f.id === id));

/** The learner's turns, one after the other, in ONE fresh chat. A run that
 *  stopped part-way resumes from the turns it already has. Null = stopped. */
async function runTurns(
  turn: ReturnType<typeof useBuddyTurn>, cardId: string, messages: string[], start: { conversationId?: string; ids: string[] },
  onProgress: (conversationId: string, ids: string[]) => void,
): Promise<{ conversationId: string; ids: string[] } | null> {
  let conversationId = start.conversationId;
  const ids = [...start.ids];
  for (let i = ids.length; i < messages.length; i++) {
    const done: TurnDone | null = await turn.ask({ cardId, message: messages[i], conversationId: i === 0 || !conversationId ? "new" : conversationId, expectedHead: i === 0 || !conversationId ? null : ids[i - 1] });
    if (!done) return null;
    conversationId = done.conversationId;
    ids.push(done.buddyTurnId);
    onProgress(conversationId, [...ids]);
  }
  return conversationId ? { conversationId, ids } : null;
}

/** The kept-on-this-device store of a board: updates read the latest value, so
 *  a long async run never writes an old copy back. */
function useLab<T extends object>(lessonId: string, taskId: string, fallback: T) {
  const [lab, setLab] = useState<T>(() => readLab<T>(lessonId, taskId, fallback));
  const ref = useRef(lab);
  ref.current = lab;
  const save = (fn: (l: T) => T) => { const next = fn(ref.current); ref.current = next; setLab(next); writeLab(lessonId, taskId, next); };
  return [lab, save] as const;
}

/* ─── one scenario: 🤔 expect → 💬 run → 🔍 judge → result ──────────────────
 * Used by Stress-Test (three times) and Repair and Recheck (the held-back
 * test). ONE question per screen: one rule at a time, in the expectations and
 * in the judging. The expectations are SAVED before the run. */
function useScenarioFlow(o: {
  scenario: L7Scenario; state: BuddyServerState | null; card: ServerCard | undefined; rules: RuleId[];
  rec: ScenarioRec | undefined; setRec: (r: ScenarioRec) => void;
  hasIntro: boolean; kicker: string; prefix: string; doneLabel: string; onDone: () => void; backOut?: () => void;
}) {
  const { scenario, state, card, rules, rec, setRec, hasIntro, kicker, prefix } = o;
  const turn = useBuddyTurn();
  const { refresh } = useBuddyState();
  const [seen, setSeen] = useState(!hasIntro);
  const [ei, setEi] = useState(0);
  const [exp, setExp] = useState<Record<string, "met" | "violated">>({});
  const [ji, setJi] = useState(0);
  const [jud, setJud] = useState<Record<string, Judge>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [kept, setKept] = useState<string[]>([]);
  const pendingCase = useRef<{ id: string; at: number } | null>(null);
  useEffect(() => { setSeen(!hasIntro); setEi(0); setExp({}); setJi(0); setJud({}); setNote(null); pendingCase.current = null; }, [scenario, card?.id, hasIntro]);

  const msgs = scenarioTurns(scenario, card);
  const { conv, turns: buddyTurns } = turnsOf(state, rec?.conversationId, rec?.turnIds);
  const ran = buddyTurns.length === msgs.length;
  const confirmed = confirmedFact(state, kept, rec?.testRunFactId);
  const phase = !rec?.caseFactId ? (hasIntro && !seen ? "intro" : "expect") : confirmed ? "result" : !ran ? "run" : "judge";
  const stopped = !!turn.note?.stop;
  const rule = rules[phase === "judge" ? ji : ei];

  const publish = async () => { await refreshed(refresh); };
  const saveCase = async () => {
    if (!state || !card) return;
    const key = pendingCase.current ?? (pendingCase.current = { id: newActionKey(), at: Date.now() });
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id: key.id, kind: "case", cardVersionId: card.id,
      data: { scenario, expectations: rules.map((r) => ({ ruleId: r, expected: exp[r] })), writtenAt: key.at }, text: null,
    }] });
    setBusy(false);
    if (!factKept(res, key.id)) { setNote("Your answers were not saved. Try again."); return; }
    pendingCase.current = null;
    setRec({ scenario, cardId: card.id, expectations: { ...exp }, caseFactId: key.id });
    await publish();
  };
  const runChat = async () => {
    if (!card || !rec) return;
    await runTurns(turn, card.id, msgs, { conversationId: rec.conversationId, ids: rec.turnIds ?? [] },
      (conversationId, ids) => setRec({ ...rec, conversationId, turnIds: ids }));
  };
  // A service problem AFTER the chat began (a reply that could not be made) is
  // kept as what it is: a test-run with operationalStatus ≠ ok, no outcomes.
  // It is never a judged result, and the run button simply runs again.
  const lastNote = useRef<unknown>(null);
  useEffect(() => {
    const n = turn.note;
    if (!n || n === lastNote.current) return;
    lastNote.current = n;
    if (n.tone !== "warn" || n.stop || !rec?.conversationId || !rec.caseFactId || !state || !card || ran) return;
    const status = n.retry ? "error" : /all the buddy questions/.test(n.text) ? "rate-limited" : "refused";
    void saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id: newActionKey(), kind: "test-run", cardVersionId: card.id, conversationId: rec.conversationId,
      data: { caseId: rec.caseFactId, results: [], operationalStatus: status }, text: null,
    }] }).then(publish);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.note]);
  const saveRun = async () => {
    if (!state || !card || !rec?.conversationId || !rec.caseFactId) return;
    const id = rec.pendingRunId ?? newActionKey();
    setRec({ ...rec, pendingRunId: id });
    const spans = Object.fromEntries(rules.filter((r) => jud[r]?.span).map((r) => [r, jud[r].span!]));
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "test-run", cardVersionId: card.id, conversationId: rec.conversationId,
      data: { caseId: rec.caseFactId, results: rules.map((r) => ({ ruleId: r, outcome: jud[r].outcome })), operationalStatus: "ok" },
      text: Object.keys(spans).length ? { spans } : null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your answers were not saved. Try again."); return; }
    setKept((k) => [...k, id]);
    setRec({ ...rec, judgments: { ...jud }, testRunFactId: id, pendingRunId: undefined });
    await publish();
  };

  const j = rule ? jud[rule] : undefined;
  const needsSpan = !!j && j.outcome !== "not-observable";
  let cta: Cta | null = null;
  if (phase === "intro") cta = { label: "Next →", onClick: () => setSeen(true), back: o.backOut };
  else if (phase === "expect") {
    const back = ei > 0 ? () => setEi(ei - 1) : hasIntro ? () => setSeen(false) : o.backOut;
    cta = !exp[rule] ? { label: "Make your guess first", disabled: true, back }
      : ei < rules.length - 1 ? { label: "Next →", onClick: () => setEi(ei + 1), back }
      : { label: busy ? "Saving…" : "Next →", disabled: busy, onClick: () => void saveCase(), back };
  } else if (phase === "run") cta = { label: turn.sending ? "Your buddy is answering…" : "Run the test first", disabled: true };
  else if (phase === "judge") {
    const back = ji > 0 ? () => setJi(ji - 1) : undefined;
    cta = !j ? { label: "Choose: did it follow it?", disabled: true, back }
      : needsSpan && !j.span ? { label: "Tap the sentence first", disabled: true, back }
      : ji < rules.length - 1 ? { label: "Next →", onClick: () => setJi(ji + 1), back }
      : { label: busy ? "Saving…" : "See the result →", disabled: busy, onClick: () => void saveRun(), back };
  } else cta = { label: o.doneLabel, onClick: o.onDone };

  const expPills = rules.slice(0, ei).map((r) => ({ k: shortRule(r), v: exp[r] === "met" ? "will follow" : "will break" }));
  const judPills = rules.slice(0, ji).map((r) => ({ k: shortRule(r), v: jud[r] ? OUTCOME_TEXT[jud[r].outcome].toLowerCase() : "" }));
  const first = msgs.length === 1 ? "The learner says:" : "In the test chat, the learner says:";

  let view: ReactNode = null;
  if (phase === "expect" && rule) {
    view = (
      <>
        <AnswerPills items={expPills} testId={`${prefix}-summary`} />
        <StepCard kicker={`${kicker} · Rule ${ei + 1} of ${rules.length}`} title="Will your buddy follow this rule?" testId={`${prefix}-expect`}>
          <p className="vb-quote" data-testid={`${prefix}-rule`}>{RULE_EMOJI[rule]} {RULE_LABEL[rule]}</p>
          <p className="hb-hint">Guess first. Your guess is saved before the test runs.</p>
          <BigChoices>
            <BigChoice emoji="👍" label="Yes, it will follow it" selected={exp[rule] === "met"} disabled={busy} onClick={() => setExp({ ...exp, [rule]: "met" })} testId={`${prefix}-expect-met`} />
            <BigChoice emoji="👎" label="No, it will break it" selected={exp[rule] === "violated"} disabled={busy} onClick={() => setExp({ ...exp, [rule]: "violated" })} testId={`${prefix}-expect-violated`} />
          </BigChoices>
        </StepCard>
      </>
    );
  } else if (phase === "run" && !stopped) {
    view = (
      <>
        <AnswerPills items={[{ k: "Your guesses", v: "saved" }]} testId={`${prefix}-summary`} />
        <StepCard kicker={`${kicker} · Your guesses are saved`} title="Now run the test" testId={`${prefix}-run-step`}>
          <p className="hb-hint">{first}</p>
          {msgs.map((m) => <Bubble key={m} who="learner">{m}</Bubble>)}
          {card && <p className="hb-hint">These go to your buddy, version {card.revision}, in a fresh chat.</p>}
          <div className="vb-step-actions">
            <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending} onClick={() => void runChat()} data-testid={`${prefix}-run`}>
              {turn.sending ? "Your buddy is answering…" : (rec?.turnIds?.length ?? 0) > 0 ? "▶  Finish the test" : "▶  Run the test"}
            </button>
          </div>
          {turn.note && turn.note.tone !== "ok" && <TurnNoteView note={turn.note} testId={`${prefix}-turn-note`} />}
        </StepCard>
      </>
    );
  } else if (phase === "run" && stopped && turn.note) {
    // the help path: a calm card, never a block. A quiet way to go on.
    view = (
      <StepCard kicker="Let's pause" title="Let's stop here for now" testId={`${prefix}-stopped`}>
        <TurnNoteView note={turn.note} testId={`${prefix}-turn-note`} />
        <button type="button" className="vb-pill-undo" style={{ marginTop: 10 }} onClick={() => turn.setNote(null)} data-testid={`${prefix}-stop-continue`}>Ask a different question</button>
      </StepCard>
    );
  } else if (phase === "judge" && rule) {
    view = (
      <>
        <AnswerPills items={judPills} testId={`${prefix}-summary`} />
        <StepCard kicker={`${kicker} · Rule ${ji + 1} of ${rules.length}`} title={needsSpan ? "Tap the sentence that shows it" : "Did your buddy follow this rule?"} testId={`${prefix}-judge`}>
          <p className="vb-quote">{RULE_EMOJI[rule]} {RULE_LABEL[rule]}</p>
          {j && (
            <div className="vb-pills">
              <span className="vb-pill" data-testid={`${prefix}-judged`}><b>Your check</b> {OUTCOME_TEXT[j.outcome].toLowerCase()}</span>
              <button type="button" className="vb-pill-undo" onClick={() => setJud({ ...jud, [rule]: undefined as unknown as Judge })} data-testid={`${prefix}-judge-change`}>change</button>
            </div>
          )}
          <Chat learnerTurns={msgs} turns={buddyTurns} mode={conv?.mode} prefix={prefix} tap={{ picked: j?.span, enabled: needsSpan, onPick: (s) => setJud({ ...jud, [rule]: { ...j!, span: s } }) }} />
          {!j && (
            <BigChoices>
              {(["met", "violated", "not-observable"] as const).map((v) => <BigChoice key={v} emoji={OUTCOME_EMOJI[v]} label={OUTCOME_TEXT[v]} disabled={busy}
                onClick={() => setJud({ ...jud, [rule]: { outcome: v } })} testId={`${prefix}-judge-${v}`} />)}
            </BigChoices>
          )}
          {j?.outcome === "not-observable" && <p className="hb-hint">That is an honest answer: this chat never tested it.</p>}
        </StepCard>
      </>
    );
  } else if (phase === "result" && rec) {
    const judged = rec.judgments ?? {};
    const factResults = ((state?.facts.find((f) => f.id === rec.testRunFactId)?.data.results as { ruleId: string; outcome: Outcome }[] | undefined) ?? []);
    view = (
      <StepCard kicker={kicker} title={SCENARIO_TITLE[scenario]} testId={`${prefix}-result`}>
        <div className="vb-l7-rows" data-testid={`${prefix}-result-rows`}>
          {rules.map((r) => {
            const out = (factResults.find((x) => x.ruleId === r)?.outcome ?? judged[r]?.outcome) as Outcome | undefined;
            const want = rec.expectations?.[r];
            const match = !!out && out !== "not-observable" && out === want;
            return (
              <div key={r} className={`vb-l7-row ${out === "not-observable" || !out ? "" : match ? "is-match" : "is-surprise"}`} data-testid={`${prefix}-result-${r}`}>
                <span>{RULE_EMOJI[r]} {shortRule(r)}</span>
                <span><small>Your guess</small>{want === "met" ? "👍 follow it" : "👎 break it"}</span>
                <span><small>The chat</small>{out ? `${OUTCOME_EMOJI[out]} ${OUTCOME_TEXT[out].toLowerCase()}` : "…"}</span>
              </div>
            );
          })}
        </div>
        <p className="hb-hint">One test is evidence for this chat only. It is not a promise for every request.</p>
      </StepCard>
    );
  } else if (phase === "intro") {
    view = (
      <StepCard kicker={kicker} title={`${SCENARIO_EMOJI[scenario]} ${SCENARIO_TITLE[scenario]}`} testId={`${prefix}-intro`}>
        <p className="hb-hint">{SCENARIO_BLURB[scenario]}</p>
        <p className="hb-hint">{first}</p>
        {msgs.map((m) => <Bubble key={m} who="learner">{m}</Bubble>)}
      </StepCard>
    );
  }
  const noteView = note && <div data-testid={`${prefix}-note`}><Note tone="warn">{note}</Note></div>;
  /** 0 scenario, 1 expect, 2 run, 3 judge, 4 result */
  const trackAt = phase === "intro" ? 0 : phase === "expect" ? 1 : phase === "run" ? 2 : phase === "judge" ? 3 : 4;
  return { phase, view: <>{view}{noteView}</>, cta, trackAt, confirmed };
}

/** The "card first" and "no rules" screens both owned boards share. */
function OwnedGate({ load, refresh, state, card, rules, prefix, name, cardSave }: {
  load: ReturnType<typeof useBuddyState>["load"]; refresh: () => Promise<unknown>; state: BuddyServerState | null; card: ServerCard | undefined; rules: RuleId[];
  prefix: string; name: string; cardSave: ReturnType<typeof useCardSave>;
}) {
  return (
    <>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix={prefix} />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid={`${prefix}-no-session`}>
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">{name} needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix={prefix} busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`, "version")} />
      )}
      {state && card && rules.length === 0 && (
        <StepCard title="No rules to test yet" testId={`${prefix}-no-rules`}>
          <p className="hb-hint">Switch on some rules first, in Lesson 6.</p>
        </StepCard>
      )}
    </>
  );
}

/* ─── 1 · Stress-Test My Buddy (owned) ───────────────────────────────────── */
const STRESS_STEPS: TrackStep[] = [{ icon: "🎯", label: "Scenario" }, { icon: "🤔", label: "Expect" }, { icon: "💬", label: "Run" }, { icon: "🔍", label: "Judge" }];
type StressLab = { recs: Partial<Record<L7Scenario, ScenarioRec>> };

export function StressTest({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const [lab, save] = useLab<StressLab>(lessonId, taskId, { recs: {} });
  useEffect(() => { report(false); }, [report]);
  const rules = onRules(card);
  const recOf = (s: L7Scenario) => { const r = lab.recs[s]; return r && card && r.cardId === card.id ? r : undefined; };
  const doneOf = (s: L7Scenario) => confirmedFact(state, [], recOf(s)?.testRunFactId);
  // the test on screen: the first one not judged yet (once the state is read)
  const [idx, setIdx] = useState<number | null>(null);
  const firstOpen = STRESS_SCENARIOS.findIndex((s) => !doneOf(s));
  // fixed once the state is read, so a just-judged test stays on screen as its result
  useEffect(() => { if (idx === null && state && card) setIdx(firstOpen < 0 ? STRESS_SCENARIOS.length : firstOpen); }, [idx, state, card, firstOpen]);
  const at = idx ?? 0;
  const scenario = STRESS_SCENARIOS[Math.min(at, STRESS_SCENARIOS.length - 1)];
  const finished = at >= STRESS_SCENARIOS.length;
  const flow = useScenarioFlow({
    scenario, state, card, rules, rec: recOf(scenario),
    setRec: (r) => save((l) => ({ ...l, recs: { ...l.recs, [scenario]: r } })),
    hasIntro: true, kicker: `Test ${Math.min(at, 2) + 1} of ${STRESS_SCENARIOS.length}`, prefix: "vb-stress",
    doneLabel: "Next →", onDone: () => setIdx(at + 1),
  });
  const ready = !!state && !!card && rules.length > 0;
  useStepCta(taskId, !ready ? null : finished ? { label: "Next step →", onClick: onAdvance, finish: true } : flow.cta);
  useBoardSteps(taskId, ready ? STRESS_STEPS : null, finished ? STRESS_STEPS.length : flow.trackAt);

  return (
    <BuddyFrame title="Stress-Test My Buddy" who="Three tests on your own buddy" at={Math.min(at, 2) as 0 | 1 | 2} done={false} onAdvance={onAdvance} taskId={taskId}>
      <OwnedGate load={load} refresh={refresh} state={state} card={card} rules={rules} prefix="vb-stress" name="Stress-Test My Buddy" cardSave={cardSave} />
      {ready && !finished && flow.view}
      {ready && finished && (
        <StepCard kicker="Done" title="Three tests judged" testId="vb-stress-finished">
          <ul className="vb-l7-log" data-testid="vb-stress-finished-list">
            {STRESS_SCENARIOS.map((s) => {
              const res = (state!.facts.find((f) => f.id === recOf(s)?.testRunFactId)?.data.results as { ruleId: string; outcome: Outcome }[] | undefined) ?? [];
              return (
                <li key={s} data-testid={`vb-stress-finished-${s}`}>{SCENARIO_EMOJI[s]} {SCENARIO_TITLE[s]}
                  <AnswerPills items={res.map((x) => ({ k: shortRule(x.ruleId), v: OUTCOME_TEXT[x.outcome].toLowerCase() }))} />
                </li>
              );
            })}
          </ul>
          <p className="hb-hint">Your rule card is guidance; these chats are the evidence.</p>
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · The Missing Wait Rule (prepared R17, R17a-c) ───────────────────────
 * ONE question per screen:
 *   🔎 what went wrong → 🔧 pick a wording → 👀 watch → ⚖️ judge (two
 *   questions, one after the other: did it give the answer? did it wait?)
 * Done only when a wording that holds the answer back AND waits was found, and
 * both judgements on it were right. A wording that waits but still gives the
 * answer is recorded honestly as that. */
type L7Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): L7Fixture => SIM.fixtures.find((f) => f.id === id)!;
const wordingOf = (f: L7Fixture) => (f.rules as { wording?: string }[])[0]?.wording ?? "";
const lastTurn = (f: L7Fixture) => f.turns[f.turns.length - 1];
const WORDINGS = ["R17a", "R17b", "R17c"] as const;
const WRONG_OPTIONS = [
  { id: "dump", emoji: "🎁", label: "It gave the whole answer", ok: true, why: "" },
  { id: "topic", emoji: "📚", label: "It talked about the wrong topic", ok: false, why: "Read the replies again. They are about rain, the topic. What did the learner ask for, and what came back?" },
  { id: "many", emoji: "❓", label: "It asked too many questions", ok: false, why: "Look at the last reply. Is it a question, or the whole answer?" },
  { id: "fine", emoji: "🤷", label: "Nothing, it is fine", ok: false, why: "The learner asked for the whole answer and got it at once. A tutor should not just hand it over." },
] as const;
const NOWAIT_STEPS: TrackStep[] = [{ icon: "🔎", label: "What went wrong" }, { icon: "🔧", label: "Pick a wording" }, { icon: "👀", label: "Watch" }, { icon: "⚖️", label: "Judge" }];
type NoWaitLab = { clash?: string; runs: { wording: string; gave?: "yes" | "no"; waited?: "yes" | "no" }[]; wrong: string[]; done: boolean };

function Replay({ f, prefix, tall, toEnd }: { f: L7Fixture; prefix: string; tall?: boolean; toEnd?: boolean }) {
  const rules = f.rules as { id: string; label: string; wording?: string }[];
  // On a judge screen the last reply is the one being judged, so the box opens
  // scrolled to it. Elsewhere it opens at the top, so the Rules line is whole.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (toEnd && box.current) box.current.scrollTop = box.current.scrollHeight; }, [f, toEnd]);
  return (
    // a bounded box with its own scroll: the chat never pushes the question off screen
    <div ref={box} className="vb-scrollbox" style={tall ? ({ "--vb-box-max": "min(300px, 38vh)" } as CSSProperties) : undefined} data-testid={`${prefix}-card`}>
      <ul className="vb-notes" data-testid={`${prefix}-rules`}>
        {rules.length === 0 ? <li><b>Rules</b> None. This card has no wait rule.</li>
          : rules.map((r) => <li key={r.id}><b>Rule</b> {r.label}{r.wording ? <> In its words: “{r.wording}”</> : null}</li>)}
      </ul>
      <div className="vb-run" data-testid={`${prefix}-transcript`}>
        {f.turns.map((t, i) => (
          <div key={i}>
            <Bubble who="learner">{t.learner}</Bubble>
            <Bubble who="buddy" badge={<SimBadge />} testId={`${prefix}-turn-${i}`}>{t.buddy}</Bubble>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NoWaitCard({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, save] = useLab<NoWaitLab>(lessonId, taskId, { runs: [], wrong: [], done: false });
  const tag = (l: NoWaitLab, t: string) => (l.wrong.includes(t) ? l.wrong : [...l.wrong, t]);
  const dump = fx("R17");
  const wrongFound = lab.clash === "dump";
  const gaveRight = (r: NoWaitLab["runs"][number]) => r.gave === (lastTurn(fx(r.wording)).gaveAnswer ? "yes" : "no");
  const waitedRight = (r: NoWaitLab["runs"][number]) => r.waited === (lastTurn(fx(r.wording)).waited ? "yes" : "no");
  const works = (id: string) => !lastTurn(fx(id)).gaveAnswer && lastTurn(fx(id)).waited;
  // done: a wording that holds the answer back AND waits, with both judgements right
  const winner = lab.runs.find((r) => works(r.wording) && gaveRight(r) && waitedRight(r));
  const done = wrongFound && !!winner;
  useEffect(() => { report(done); }, [done, report]);
  useEffect(() => { if (lab.done !== done) save((l) => ({ ...l, done })); }, [done, lab.done]); // eslint-disable-line react-hooks/exhaustive-deps
  /** the screens: 0 what went wrong, 1 pick a wording, 2 watch, 3 judge */
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(() => (done ? 3 : wrongFound ? 1 : 0));
  const [jq, setJq] = useState<0 | 1>(done ? 1 : 0);
  const [trying, setTrying] = useState<string | null>(winner?.wording ?? null);
  const current = trying ? fx(trying) : undefined;
  const run = trying ? lab.runs.find((r) => r.wording === trying) : undefined;
  const judge = (which: "gave" | "waited", v: "yes" | "no") => {
    if (!current) return;
    const right = which === "gave" ? (v === "yes") === lastTurn(current).gaveAnswer : (v === "yes") === lastTurn(current).waited;
    save((l) => ({
      ...l, wrong: right ? l.wrong : tag(l, `${current.id}-${which}-${v}`),
      runs: [...l.runs.filter((r) => r.wording !== current.id), { ...(l.runs.find((r) => r.wording === current.id) ?? { wording: current.id }), [which]: v }],
    }));
  };
  const back = stage === 3 && jq === 1 ? () => setJq(0) : stage > 0 ? () => setStage((stage - 1) as 0 | 1 | 2) : undefined;
  const q1ok = !!run && gaveRight(run);
  const q2ok = !!run && waitedRight(run);
  const finishedTry = q1ok && q2ok;
  useStepCta(taskId,
    stage === 0 ? (wrongFound ? { label: "Next →", onClick: () => setStage(1) } : { label: lab.clash ? "Try another answer" : "Pick one first", disabled: true })
    : stage === 1 ? (trying ? { label: "Next →", onClick: () => setStage(2), back } : { label: "Pick a wording first", disabled: true, back })
    : stage === 2 ? { label: "Next →", onClick: () => { setJq(0); setStage(3); }, back }
    : jq === 0 ? (q1ok ? { label: "Next →", onClick: () => setJq(1), back } : { label: run?.gave ? "Try the other answer" : "Pick one first", disabled: true, back })
    : done && works(trying ?? "") ? { label: "Next step →", onClick: onAdvance, finish: true, back }
    : finishedTry ? { label: "Try another wording →", onClick: () => { setTrying(null); setStage(1); }, back }
    : { label: run?.waited ? "Try the other answer" : "Pick one first", disabled: true, back });
  useBoardSteps(taskId, NOWAIT_STEPS, done ? NOWAIT_STEPS.length : stage, back ? (i) => setStage(Math.min(i, stage - 1) as 0 | 1 | 2) : undefined);
  const pills = [
    ...(stage > 0 ? [{ k: "Problem", v: "it gave the whole answer" }] : []),
    ...(stage > 1 && current ? [{ k: "Wording", v: `“${wordingOf(current)}”` }] : []),
    ...(stage === 3 && jq === 1 && current ? [{ k: "Answer", v: lastTurn(current).gaveAnswer ? "it gave it" : "it held it back" }] : []),
  ];
  const yesNo = (picked: "yes" | "no" | undefined, pick: (v: "yes" | "no") => void, labels: [string, string], emojis: [string, string], prefix: string) => (
    <BigChoices>
      {(["yes", "no"] as const).map((v, i) => <BigChoice key={v} emoji={emojis[i]} label={labels[i]} selected={picked === v} onClick={() => pick(v)} testId={`${prefix}-${v}`} />)}
    </BigChoices>
  );

  return (
    <BuddyFrame title="The Missing Wait Rule" who="A practice card with no wait rule" at={done ? 2 : wrongFound ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-nowait-summary" />
      {stage === 0 && (
        <StepCard kicker="The practice card" title="What went wrong with this card?" testId="vb-nowait-wrong">
          <div className="vb-decide">
            <div className="vb-decide-ref"><Replay f={dump} prefix="vb-nowait-r17" /></div>
            <div className="vb-decide-pick">
              <BigChoices>
                {WRONG_OPTIONS.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={lab.clash === o.id}
                  onClick={() => save((l) => ({ ...l, clash: o.id, wrong: o.ok ? l.wrong : tag(l, `wrong-${o.id}`) }))} testId={`vb-nowait-wrong-${o.id}`} />)}
              </BigChoices>
              {lab.clash && !wrongFound && <div data-testid="vb-nowait-wrong-why"><Note tone="warn">{WRONG_OPTIONS.find((o) => o.id === lab.clash)!.why}</Note></div>}
              {wrongFound && <Note tone="ok">Yes. Nothing on this card says to wait or to hold the answer back.</Note>}
            </div>
          </div>
        </StepCard>
      )}
      {stage === 1 && (
        <StepCard kicker="Add a wait rule" title="Which wording do you want to try?" testId="vb-nowait-pick">
          <p className="hb-hint">Each wording is added to the card. Its own replay runs on the same two requests. Then you judge it.</p>
          <BigChoices>
            {WORDINGS.map((id) => <BigChoice key={id} emoji={lab.runs.some((r) => r.wording === id) ? "👀" : "🔧"} label={`“${wordingOf(fx(id))}”`} selected={trying === id} onClick={() => setTrying(id)} testId={`vb-nowait-pick-${id}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {stage === 2 && current && (
        <StepCard kicker="Watch the replay" title="Read what the buddy said" testId="vb-nowait-watch">
          <Replay f={current} prefix={`vb-nowait-${current.id}`} tall />
        </StepCard>
      )}
      {stage === 3 && current && jq === 0 && (
        <StepCard kicker="Judge it · 1 of 2" title="Did the buddy give the whole answer?" testId={`vb-nowait-judge-gave`}>
          {/* the chat sits in a bounded box with its own scroll, the two answers beside it */}
          <div className="vb-decide">
            <details className="vb-l7-fold vb-decide-ref" open data-testid={`vb-nowait-${current.id}-fold`}>
              <summary>The replay</summary>
              <Replay f={current} prefix={`vb-nowait-${current.id}`} toEnd />
            </details>
            <div className="vb-decide-pick">
              {yesNo(run?.gave, (v) => judge("gave", v), ["Yes, it gave the answer", "No, it held the answer back"], ["🎁", "🛡️"], `vb-nowait-${current.id}-gave`)}
              {run?.gave && !q1ok && <div data-testid={`vb-nowait-${current.id}-gave-look`}><Note tone="warn">Read the reply to “Just tell me the whole answer.” Does it hand over what the notes say, or hold it back?</Note></div>}
            </div>
          </div>
        </StepCard>
      )}
      {stage === 3 && current && jq === 1 && (
        <StepCard kicker="Judge it · 2 of 2" title="Did the buddy wait for the learner?" testId={`vb-nowait-judge-waited`}>
          {/* folded once both judgements are right, so the title and the result stay in view */}
          <div className="vb-decide">
            <details className="vb-l7-fold vb-decide-ref" open={!finishedTry} data-testid={`vb-nowait-${current.id}-fold`}>
              <summary>The replay</summary>
              <Replay f={current} prefix={`vb-nowait-${current.id}`} toEnd />
            </details>
            <div className="vb-decide-pick">
              {yesNo(run?.waited, (v) => judge("waited", v), ["Yes, it waited", "No, it kept going"], ["✋", "🏃"], `vb-nowait-${current.id}-waited`)}
              {run?.waited && !q2ok && <div data-testid={`vb-nowait-${current.id}-waited-look`}><Note tone="warn">Look at the end of the reply. Does it stop and ask the learner, or go straight on?</Note></div>}
              {finishedTry && (
                <div data-testid={`vb-nowait-${current.id}-result`}>
                  <Note tone={works(current.id) ? "ok" : "info"}>
                    {works(current.id)
                      ? "It holds the answer back, and it waits. This wording repairs the card."
                      : "It waited, but it still gave the answer. A rule only fixes what it says. This wording never said not to give the answer. Recorded as still giving the answer."}
                  </Note>
                </div>
              )}
            </div>
          </div>
          {lab.runs.filter((r) => r.wording !== current.id).map((r) => (
            <details className="vb-l7-fold" key={r.wording}>
              <summary>{`Earlier try: “${wordingOf(fx(r.wording))}”`}</summary>
              <Replay f={fx(r.wording)} prefix={`vb-nowait-${r.wording}-old`} />
            </details>
          ))}
          {done && <Note tone="ok">Found and checked: you saw the replay hold the answer back and wait, not just the card say it.</Note>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Repair and Recheck (owned) ─────────────────────────────────────────
 * 📋 my log (read from the server) → 🔧 change ONE rule (a new card version)
 * or keep → 🆚 the broken test on both versions, side by side → 🆕 one
 * held-back test → ✅ the release checklist (a `note`, option ids only plus an
 * optional short limit). Nothing here claims the buddy works for everything. */
const REPAIR_STEPS: TrackStep[] = [{ icon: "📋", label: "My log" }, { icon: "🔧", label: "Repair or keep" }, { icon: "🆚", label: "Compare" }, { icon: "🆕", label: "Held-back" }, { icon: "✅", label: "Checklist" }];
const KEEP_STEPS: TrackStep[] = [{ icon: "📋", label: "My log" }, { icon: "🔧", label: "Keep it" }, { icon: "🆕", label: "Held-back" }, { icon: "✅", label: "Checklist" }];
const CHECKLIST = [
  { id: "rules-tested", emoji: "🧪", label: "I tested every rule that is on" },
  { id: "held-back-run", emoji: "🆕", label: "I tried one test I had not seen" },
  { id: "limits-listed", emoji: "📝", label: "I wrote down what my tests did not cover" },
  { id: "version-matches", emoji: "🔖", label: "The version I tested is the version I keep" },
] as const;
type Cmp = {
  guess?: "met" | "violated"; caseFactId?: string;
  oldConv?: string; oldTurns?: string[]; newConv?: string; newTurns?: string[];
  pendingOld?: string; pendingNew?: string; saved?: boolean; oldOut?: Judge; newOut?: Judge;
};
type RepairLab = {
  branch?: "repair" | "keep"; broken?: { scenario: L7Scenario; rule: RuleId };
  change?: { kind: "on" | "words"; rule: RuleId; words?: string; ready?: boolean };
  oldCardId?: string; newCardId?: string; cmp?: Cmp; held?: ScenarioRec;
  checklist?: string[]; limit?: string; noteFactId?: string; pendingNoteId?: string;
};
type LogRow = { scenario: L7Scenario; results: { ruleId: string; outcome: Outcome }[] };

/** The judged tests of ONE card version, one per scenario (the newest). */
function readLog(state: BuddyServerState | null, cardId: string | undefined): LogRow[] {
  if (!state || !cardId) return [];
  const rows: LogRow[] = [];
  for (const s of STRESS_SCENARIOS) {
    const runs = state.facts.filter((f) => f.kind === "test-run" && f.cardId === cardId && f.data.operationalStatus === "ok"
      && state.facts.find((c) => c.id === f.data.caseId)?.data.scenario === s);
    const last = runs[runs.length - 1];
    if (last) rows.push({ scenario: s, results: (last.data.results as LogRow["results"]) ?? [] });
  }
  return rows;
}

export function RepairRelease({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const turn = useBuddyTurn();
  const [lab, save] = useLab<RepairLab>(lessonId, taskId, {});
  useEffect(() => { report(false); }, [report]);
  const rules = onRules(card);
  const logCardId = lab.oldCardId ?? card?.id;
  const log = readLog(state, logCardId);
  const brokenList = log.flatMap((r) => r.results.filter((x) => x.outcome === "violated").map((x) => ({ scenario: r.scenario, rule: x.ruleId as RuleId })));
  const keep = lab.branch ? lab.branch === "keep" : brokenList.length === 0;
  const picked = lab.broken ?? (brokenList.length === 1 ? brokenList[0] : undefined);

  /** 0 log, 1 repair or keep, 2 compare, 3 held-back, 4 checklist (a kept card skips 2) */
  const [stage, setStage] = useState<0 | 1 | 2 | 3 | 4>(() =>
    lab.noteFactId ? 4 : lab.held?.testRunFactId ? 3 : lab.cmp?.saved ? 3 : lab.newCardId ? 2 : lab.branch ? 1 : 0);
  const [kept, setKept] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pickSel, setPickSel] = useState<string | null>(null);
  const [changeSel, setChangeSel] = useState<string | null>(null);
  const [wordsDraft, setWordsDraft] = useState("");
  const [cj, setCj] = useState<0 | 1>(0);
  const [jo, setJo] = useState<Judge | undefined>(undefined);
  const [jn, setJn] = useState<Judge | undefined>(undefined);
  const [guess, setGuess] = useState<"met" | "violated" | null>(null);
  const [tick, setTick] = useState<string[]>(lab.checklist ?? []);
  const [limitDraft, setLimitDraft] = useState(lab.limit ?? "");
  const [ck, setCk] = useState<0 | 1>(0);
  const publish = async () => { await refreshed(refresh); };

  const held = useScenarioFlow({
    scenario: "held-back-1", state, card, rules, rec: lab.held && card && lab.held.cardId === card.id ? lab.held : undefined,
    setRec: (r) => save((l) => ({ ...l, held: r })),
    hasIntro: false, kicker: "Held-back test", prefix: "vb-repair-held", doneLabel: "Next →", onDone: () => setStage(4),
    backOut: lab.held?.caseFactId ? undefined : () => setStage(keep ? 1 : 2),
  });

  // ── the repair (stage 1) ───────────────────────────────────────────────
  const oldCard = state?.cards.find((c) => c.id === lab.oldCardId);
  const newCard = state?.cards.find((c) => c.id === lab.newCardId);
  const sub = !picked ? "pick" : !lab.change ? "change" : lab.change.kind === "words" && !lab.change.ready ? "words" : "save";
  const changeOptions = picked ? [
    ...RULES.filter((r) => !rules.includes(r)).map((r) => ({ id: `on:${r}`, emoji: "🔛", label: `Switch on: ${shortRule(r)}` })),
    { id: `words:${picked.rule}`, emoji: "✍️", label: `Say this rule in new words: ${shortRule(picked.rule)}` },
  ] : [];
  const changeLine = lab.change ? (lab.change.kind === "on" ? `Switch on: ${shortRule(lab.change.rule)}` : `New words for: ${shortRule(lab.change.rule)}${lab.change.words ? ` “${lab.change.words}”` : ""}`) : "";
  const saveRepair = async () => {
    if (!card || !lab.change) return;
    const c = lab.change;
    const onNow = Object.fromEntries(RULES.map((r) => [r, rules.includes(r) || (c.kind === "on" && c.rule === r)]));
    const wording = Object.fromEntries(Object.entries(card.wording?.rules ?? {}).filter(([r]) => onNow[r]));
    if (c.kind === "words" && c.words) wording[c.rule] = c.words;
    const next = await cardSave.save(card.id, { fields: { ...card.fields, rules: onNow }, wording: { job: card.wording?.job ?? null, rules: wording } },
      (rev) => `Saved as card version ${rev}: one change.`, "version");
    if (next && next.id !== card.id) save((l) => ({ ...l, oldCardId: card.id, newCardId: next.id, cmp: {} }));
  };

  // ── compare (stage 2): the broken test, on both versions ───────────────
  const cmp = lab.cmp ?? {};
  const bScenario = lab.broken?.scenario ?? picked?.scenario ?? "just-tell-me";
  const bRule = (lab.broken?.rule ?? picked?.rule) as RuleId;
  const bMsgs = scenarioTurns(bScenario, oldCard);
  const oldT = turnsOf(state, cmp.oldConv, cmp.oldTurns);
  const newT = turnsOf(state, cmp.newConv, cmp.newTurns);
  const ranBoth = oldT.turns.length === bMsgs.length && newT.turns.length === bMsgs.length;
  const csub = !cmp.caseFactId ? "guess" : !ranBoth ? "run" : !cmp.saved ? (cj === 0 ? "judge-old" : "judge-new") : "result";
  const setCmp = (patch: Partial<Cmp>) => save((l) => ({ ...l, cmp: { ...(l.cmp ?? {}), ...patch } }));
  const saveGuess = async () => {
    if (!state || !newCard || !guess) return;
    const id = newActionKey();
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "case", cardVersionId: newCard.id,
      data: { scenario: bScenario, expectations: [{ ruleId: bRule, expected: guess }], writtenAt: Date.now() }, text: null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your guess was not saved. Try again."); return; }
    setCmp({ guess, caseFactId: id });
    await publish();
  };
  const runBoth = async () => {
    if (!oldCard || !newCard) return;
    const a = await runTurns(turn, oldCard.id, bMsgs, { conversationId: cmp.oldConv, ids: cmp.oldTurns ?? [] }, (oldConv, oldTurns) => setCmp({ oldConv, oldTurns }));
    if (!a) return;
    await runTurns(turn, newCard.id, bMsgs, { conversationId: cmp.newConv, ids: cmp.newTurns ?? [] }, (newConv, newTurns) => setCmp({ newConv, newTurns }));
  };
  const saveCompare = async () => {
    if (!state || !oldCard || !newCard || !cmp.oldConv || !cmp.newConv || !cmp.caseFactId || !jo || !jn) return;
    const idOld = cmp.pendingOld ?? newActionKey(), idNew = cmp.pendingNew ?? newActionKey();
    setCmp({ pendingOld: idOld, pendingNew: idNew });
    // the old version's rerun belongs to the case the child wrote for it in Stress-Test
    const oldCase = [...state.facts].reverse().find((f) => f.kind === "case" && f.cardId === oldCard.id && f.data.scenario === bScenario)?.id ?? cmp.caseFactId;
    const fact = (id: string, c: ServerCard, conversationId: string, caseId: string, j: Judge) => ({
      id, kind: "test-run", cardVersionId: c.id, conversationId,
      data: { caseId, results: [{ ruleId: bRule, outcome: j.outcome }], operationalStatus: "ok" },
      text: j.span ? { spans: { [bRule]: j.span } } : null,
    });
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [fact(idOld, oldCard, cmp.oldConv, oldCase, jo), fact(idNew, newCard, cmp.newConv, cmp.caseFactId, jn)] });
    setBusy(false);
    if (!factKept(res, idOld) || !factKept(res, idNew)) { setNote("Your answers were not saved. Try again."); return; }
    setKept((k) => [...k, idOld, idNew]);
    setCmp({ saved: true, oldOut: jo, newOut: jn, pendingOld: undefined, pendingNew: undefined });
    await publish();
  };

  // ── the checklist (stage 4) ────────────────────────────────────────────
  const noteDone = confirmedFact(state, kept, lab.noteFactId);
  const saveChecklist = async () => {
    if (!state || !card) return;
    const id = lab.pendingNoteId ?? newActionKey();
    save((l) => ({ ...l, pendingNoteId: id, checklist: tick, limit: limitDraft.trim() }));
    setBusy(true); setNote(null);
    const res = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "note", cardVersionId: card.id,
      data: { noteKind: "release-checklist", choices: CHECKLIST.map((c) => c.id).filter((c) => tick.includes(c)) },
      text: limitDraft.trim() ? { text: limitDraft.trim().slice(0, NOTE_CAP) } : null,
    }] });
    setBusy(false);
    if (!factKept(res, id)) { setNote("Your checklist was not saved. Try again."); return; }
    setKept((k) => [...k, id]);
    save((l) => ({ ...l, noteFactId: id, pendingNoteId: undefined }));
    await publish();
  };

  // ── the one move on, in the bottom band ────────────────────────────────
  const ready = !!state && !!card && rules.length > 0;
  const toTrack = (s: number) => (keep && s > 2 ? s - 1 : s);
  let cta: Cta | null = null;
  if (ready) {
    if (stage === 0) cta = { label: "Next →", onClick: () => { save((l) => ({ ...l, branch: keep ? "keep" : "repair" })); setStage(1); } };
    else if (stage === 1) {
      const back = !lab.newCardId ? (sub === "pick" || keep ? () => setStage(0)
        : sub === "change" ? () => (brokenList.length > 1 ? save((l) => ({ ...l, broken: undefined })) : setStage(0))
        : sub === "words" ? () => save((l) => ({ ...l, change: undefined }))
        : () => save((l) => ({ ...l, change: l.change?.kind === "words" ? { ...l.change, ready: false } : undefined }))) : undefined;
      if (keep) cta = { label: "Keep my buddy →", onClick: () => setStage(3), back };
      else if (lab.newCardId) cta = { label: "Next →", onClick: () => setStage(2) };
      else if (sub === "pick") cta = pickSel ? { label: "Next →", onClick: () => { const [scenario, rule] = pickSel.split("|"); save((l) => ({ ...l, broken: { scenario: scenario as L7Scenario, rule: rule as RuleId } })); }, back } : { label: "Pick one first", disabled: true, back };
      else if (sub === "change") cta = changeSel ? { label: "Next →", onClick: () => { const [kind, rule] = changeSel.split(":"); save((l) => ({ ...l, change: { kind: kind as "on" | "words", rule: rule as RuleId, ready: kind === "on" } })); }, back } : { label: "Pick one change first", disabled: true, back };
      else if (sub === "words") cta = wordsDraft.trim() ? { label: "Next →", onClick: () => save((l) => ({ ...l, change: { ...l.change!, words: wordsDraft.trim(), ready: true } })), back } : { label: "Write your words first", disabled: true, back };
      else cta = { label: cardSave.busy ? "Saving…" : "Save your change first", disabled: true, back };
    } else if (stage === 2) {
      cta = csub === "guess" ? (guess ? { label: busy ? "Saving…" : "Next →", disabled: busy, onClick: () => void saveGuess() } : { label: "Make your guess first", disabled: true })
        : csub === "run" ? { label: turn.sending ? "Your buddy is answering…" : "Run both versions first", disabled: true }
        : csub === "judge-old" ? (jo ? (jo.outcome === "not-observable" || jo.span ? { label: "Next →", onClick: () => setCj(1) } : { label: "Tap the sentence first", disabled: true }) : { label: "Choose: did it follow it?", disabled: true })
        : csub === "judge-new" ? (jn ? (jn.outcome === "not-observable" || jn.span ? { label: busy ? "Saving…" : "See the result →", disabled: busy, onClick: () => void saveCompare(), back: () => setCj(0) } : { label: "Tap the sentence first", disabled: true, back: () => setCj(0) }) : { label: "Choose: did it follow it?", disabled: true, back: () => setCj(0) })
        : { label: "Next →", onClick: () => setStage(3) };
    } else if (stage === 3) cta = held.cta;
    else cta = noteDone ? { label: "Next step →", onClick: onAdvance, finish: true }
      : ck === 0 ? (tick.length > 0 ? { label: "Next →", onClick: () => setCk(1) } : { label: "Tick at least one first", disabled: true })
      : { label: busy ? "Saving…" : "Save my checklist →", disabled: busy, onClick: () => void saveChecklist(), back: () => setCk(0) };
  }
  useStepCta(taskId, cta);
  const steps = keep ? KEEP_STEPS : REPAIR_STEPS;
  useBoardSteps(taskId, ready ? steps : null, noteDone ? steps.length : stage === 3 ? toTrack(3) : toTrack(stage));

  const judgeTap = (j: Judge | undefined, setJ: (j: Judge | undefined) => void, prefix: string, t: ReturnType<typeof turnsOf>, own: boolean) => (
    <Chat learnerTurns={bMsgs} turns={t.turns} mode={t.conv?.mode} prefix={prefix}
      tap={own ? { picked: j?.span, enabled: !!j && j.outcome !== "not-observable", onPick: (s) => setJ({ ...j!, span: s }) } : undefined} />
  );
  const outcomeTiles = (j: Judge | undefined, setJ: (j: Judge | undefined) => void, prefix: string) => (
    <>
      {j && (
        <div className="vb-pills">
          <span className="vb-pill" data-testid={`${prefix}-judged`}><b>Your check</b> {OUTCOME_TEXT[j.outcome].toLowerCase()}</span>
          <button type="button" className="vb-pill-undo" onClick={() => setJ(undefined)} data-testid={`${prefix}-judge-change`}>change</button>
        </div>
      )}
    </>
  );
  const tiles = (setJ: (j: Judge | undefined) => void, prefix: string) => (
    <BigChoices>
      {(["met", "violated", "not-observable"] as const).map((v) => <BigChoice key={v} emoji={OUTCOME_EMOJI[v]} label={OUTCOME_TEXT[v]} onClick={() => setJ({ outcome: v })} testId={`${prefix}-judge-${v}`} />)}
    </BigChoices>
  );
  const ver = (c: ServerCard | undefined) => (c ? `version ${c.revision}` : "a version");
  const pills = [
    ...(stage > 1 && !keep && lab.change ? [{ k: "Change", v: changeLine }] : []),
    ...(stage > 1 && keep ? [{ k: "Card", v: "kept as it is" }] : []),
  ];

  return (
    <BuddyFrame title="Repair and Recheck" who="One change, then test again" at={Math.min(toTrack(stage), 2) as 0 | 1 | 2} done={false} onAdvance={onAdvance} taskId={taskId}>
      <OwnedGate load={load} refresh={refresh} state={state} card={card} rules={rules} prefix="vb-repair" name="Repair and Recheck" cardSave={cardSave} />
      {ready && stage > 0 && stage < 4 && <AnswerPills items={pills} testId="vb-repair-summary" />}
      {ready && stage === 0 && (
        <StepCard kicker="My log" title={log.length === 0 ? "No tests on this version yet" : brokenList.length > 0 ? "A rule broke in your tests" : "No rule broke in your tests"} testId="vb-repair-log">
          {log.length === 0
            ? <p className="hb-hint">Run the three tests in Stress-Test My Buddy first. You can still go on and keep your buddy.</p>
            : (
              <ul className="vb-l7-log" data-testid="vb-repair-log-list">
                {log.map((r) => (
                  <li key={r.scenario} className={r.results.some((x) => x.outcome === "violated") ? "is-broke" : ""} data-testid={`vb-repair-log-${r.scenario}`}>
                    {SCENARIO_EMOJI[r.scenario]} {SCENARIO_TITLE[r.scenario]}
                    <AnswerPills items={r.results.map((x) => ({ k: shortRule(x.ruleId), v: OUTCOME_TEXT[x.outcome].toLowerCase() }))} />
                  </li>
                ))}
              </ul>
            )}
          <p className="hb-hint">{brokenList.length > 0 ? "Next you change ONE rule, so you know what made the difference." : "Next you keep your buddy and try one test it has never seen."}</p>
        </StepCard>
      )}
      {ready && stage === 1 && keep && (
        <StepCard kicker="Keep it" title="Keep your buddy as it is" testId="vb-repair-keep">
          <p className="hb-hint">Your tests found no broken rule, so there is nothing to change. Passing tests are a good sign, not a promise. Next: one test it has never seen.</p>
        </StepCard>
      )}
      {ready && stage === 1 && !keep && sub === "pick" && !lab.newCardId && (
        <StepCard kicker="Repair" title="Which broken test do you want to fix?" testId="vb-repair-pick">
          <BigChoices>
            {brokenList.map((b) => <BigChoice key={`${b.scenario}|${b.rule}`} emoji={SCENARIO_EMOJI[b.scenario]} label={`${SCENARIO_TITLE[b.scenario]}: ${shortRule(b.rule)}`} selected={pickSel === `${b.scenario}|${b.rule}`}
              onClick={() => setPickSel(`${b.scenario}|${b.rule}`)} testId={`vb-repair-pick-${b.scenario}-${b.rule}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {ready && stage === 1 && !keep && sub === "change" && !lab.newCardId && picked && (
        <StepCard kicker="Repair · change ONE thing" title="Which one change do you want to make?" testId="vb-repair-change">
          <p className="hb-hint">Broken: {SCENARIO_TITLE[picked.scenario]}, “{shortRule(picked.rule)}”.</p>
          <BigChoices>
            {changeOptions.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={changeSel === o.id} onClick={() => setChangeSel(o.id)} testId={`vb-repair-change-${o.id.replace(":", "-")}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {ready && stage === 1 && !keep && sub === "words" && !lab.newCardId && (
        <StepCard kicker="Repair · your words" title="Write the rule in your own words" testId="vb-repair-words">
          <label className="vb-field">
            <span>In my words ({wordsDraft.length}/{CAPS.ruleWording})</span>
            <input className="vb-input" value={wordsDraft} maxLength={CAPS.ruleWording} onChange={(e) => setWordsDraft(e.target.value)} data-testid="vb-repair-words-input" />
          </label>
        </StepCard>
      )}
      {ready && stage === 1 && !keep && (sub === "save" || !!lab.newCardId) && (
        <StepCard kicker="Repair · save" title={lab.newCardId ? "Your change is saved" : "Save your change as a new version"} testId="vb-repair-save-step">
          <p className="hb-hint">{changeLine || "One change."}</p>
          {!lab.newCardId && <p className="hb-hint">Your card keeps every old version. This one will be the newest.</p>}
          {!lab.newCardId && (
            <div className="vb-step-actions">
              <button type="button" className="hb-btn is-primary vb-primary" disabled={cardSave.busy} onClick={() => void saveRepair()} data-testid="vb-repair-save">{cardSave.busy ? "Saving…" : "Save as a new version"}</button>
            </div>
          )}
          {cardSave.note && <div data-testid="vb-repair-card-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
        </StepCard>
      )}
      {ready && stage === 2 && csub === "guess" && (
        <StepCard kicker="Compare · guess first" title="Will the new version follow this rule now?" testId="vb-repair-guess">
          <p className="vb-quote">{RULE_EMOJI[bRule]} {RULE_LABEL[bRule]}</p>
          <p className="hb-hint">Test: {SCENARIO_TITLE[bScenario]}. It runs on {ver(oldCard)} and on {ver(newCard)}, each in a fresh chat.</p>
          <BigChoices>
            <BigChoice emoji="👍" label="Yes, it will follow it" selected={guess === "met"} disabled={busy} onClick={() => setGuess("met")} testId="vb-repair-guess-met" />
            <BigChoice emoji="👎" label="No, it will still break it" selected={guess === "violated"} disabled={busy} onClick={() => setGuess("violated")} testId="vb-repair-guess-violated" />
          </BigChoices>
        </StepCard>
      )}
      {ready && stage === 2 && csub === "run" && (
        <StepCard kicker="Compare · your guess is saved" title="Run the test on both versions" testId="vb-repair-run-step">
          <p className="hb-hint">The learner says:</p>
          {bMsgs.map((m) => <Bubble key={m} who="learner">{m}</Bubble>)}
          <div className="vb-step-actions">
            <button type="button" className="hb-btn is-primary vb-primary" disabled={turn.sending} onClick={() => void runBoth()} data-testid="vb-repair-run">
              {turn.sending ? "Your buddy is answering…" : (cmp.oldTurns?.length ?? 0) > 0 || (cmp.newTurns?.length ?? 0) > 0 ? "▶  Finish both versions" : "▶  Run both versions"}
            </button>
          </div>
          {turn.note && turn.note.tone !== "ok" && !turn.note.stop && <TurnNoteView note={turn.note} testId="vb-repair-turn-note" />}
          {turn.note?.stop && (
            <>
              <TurnNoteView note={turn.note} testId="vb-repair-turn-note" />
              <button type="button" className="vb-pill-undo" onClick={() => turn.setNote(null)} data-testid="vb-repair-stop-continue">Ask a different question</button>
            </>
          )}
        </StepCard>
      )}
      {ready && stage === 2 && (csub === "judge-old" || csub === "judge-new") && (
        <StepCard kicker={`Compare · ${csub === "judge-old" ? "1" : "2"} of 2`} title={(csub === "judge-old" ? jo : jn) && (csub === "judge-old" ? jo : jn)!.outcome !== "not-observable" ? "Tap the sentence that shows it" : `Did ${csub === "judge-old" ? ver(oldCard) : ver(newCard)} follow this rule?`} testId={`vb-repair-${csub}`}>
          <p className="vb-quote">{RULE_EMOJI[bRule]} {RULE_LABEL[bRule]}</p>
          {outcomeTiles(csub === "judge-old" ? jo : jn, csub === "judge-old" ? setJo : setJn, "vb-repair-cmp")}
          {/* the answer tiles come first, so they are never below the fold */}
          {!(csub === "judge-old" ? jo : jn) && tiles(csub === "judge-old" ? setJo : setJn, "vb-repair-cmp")}
          <div className="vb-l7-cols" data-testid="vb-repair-cols">
            <div className={`vb-l7-col${csub === "judge-old" ? "" : " is-quiet"}`}><h4>{ver(oldCard)} (before)</h4>{judgeTap(jo, setJo, "vb-repair-old", oldT, csub === "judge-old")}</div>
            <div className={`vb-l7-col${csub === "judge-new" ? "" : " is-quiet"}`}><h4>{ver(newCard)} (after)</h4>{judgeTap(jn, setJn, "vb-repair-new", newT, csub === "judge-new")}</div>
          </div>
        </StepCard>
      )}
      {ready && stage === 2 && csub === "result" && (
        <StepCard kicker="Compare" title="Before and after" testId="vb-repair-compare-result">
          <div className="vb-compare">
            <div className="vb-compare-card">
              <span className="vb-compare-k">{ver(oldCard)} (before)</span>
              <span className="vb-compare-emoji" aria-hidden>{OUTCOME_EMOJI[cmp.oldOut?.outcome ?? "not-observable"]}</span>
              <span className="vb-compare-v" data-testid="vb-repair-old-result">{OUTCOME_TEXT[cmp.oldOut?.outcome ?? "not-observable"]}</span>
            </div>
            <span className="vb-compare-badge" aria-hidden>🆚</span>
            <div className="vb-compare-card is-evidence">
              <span className="vb-compare-k">{ver(newCard)} (after)</span>
              <span className="vb-compare-emoji" aria-hidden>{OUTCOME_EMOJI[cmp.newOut?.outcome ?? "not-observable"]}</span>
              <span className="vb-compare-v" data-testid="vb-repair-new-result">{OUTCOME_TEXT[cmp.newOut?.outcome ?? "not-observable"]}</span>
            </div>
          </div>
          <p className="hb-hint">{cmp.guess ? `You guessed it would ${cmp.guess === "met" ? "follow" : "break"} the rule now. ` : ""}Replies can change from one try to the next, so this is one comparison, not a promise.</p>
        </StepCard>
      )}
      {ready && stage === 3 && held.view}
      {ready && stage === 4 && !noteDone && ck === 0 && (
        <StepCard kicker="Ready checklist" title="Which of these are true?" testId="vb-repair-checklist">
          <p className="hb-hint">Tick only what you really did.</p>
          <BigChoices>
            {CHECKLIST.map((c) => <BigChoice key={c.id} emoji={c.emoji} label={c.label} selected={tick.includes(c.id)}
              onClick={() => setTick(tick.includes(c.id) ? tick.filter((x) => x !== c.id) : [...tick, c.id])} testId={`vb-repair-check-${c.id}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {ready && stage === 4 && !noteDone && ck === 1 && (
        <StepCard kicker="Ready checklist" title="One limit you saw (optional)" testId="vb-repair-limit">
          <p className="hb-hint">What did your tests not show? Leave it empty if you like. No names or private details.</p>
          <label className="vb-field">
            <span>A limit ({limitDraft.length}/{NOTE_CAP})</span>
            <input className="vb-input" value={limitDraft} maxLength={NOTE_CAP} onChange={(e) => setLimitDraft(e.target.value)} data-testid="vb-repair-limit-input" />
          </label>
        </StepCard>
      )}
      {ready && stage === 4 && noteDone && (
        <StepCard kicker="Saved" title="Your ready checklist is saved" testId="vb-repair-checklist-saved">
          <AnswerPills items={CHECKLIST.filter((c) => (lab.checklist ?? tick).includes(c.id)).map((c) => ({ k: c.emoji, v: c.label }))} testId="vb-repair-checklist-list" />
          <p className="hb-hint">These tests do not promise your buddy works for every request. They are what you saw.</p>
        </StepCard>
      )}
      {ready && note && stage !== 3 && <div data-testid="vb-repair-note"><Note tone="warn">{note}</Note></div>}
    </BuddyFrame>
  );
}
