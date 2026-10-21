/* ─── Module 8 L2 "Say What You Need" Studio boards (batch 8.3) ─────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW (docs/ai-studio/hatch-m8/batch-8.3-design.md),
 * the same contract as L1: every reply is the practice machine's, badged
 * SIMULATION and GENERATED from the server's fake provider
 * (data/buddy/voice-l2-sim.json, drift-tested); nothing completes, pays XP or
 * claims anything. A child's judgement is checked against keys computed from
 * each reply (one question? on topic?), never against what they hoped.
 *   1 · Vague or Clear?   (prepared: R4 vs R5)
 *   2 · Two Asks That Clash (prepared: R6 and its three displayed fixes)
 *   3 · Sharpen My Buddy  (owned: the real card and turn routes) */
import { useEffect, useRef, useState } from "react";
import { Choice, Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l2-sim.json";
import { readLab, writeLab, type ClashLab, type Judgment, type SharpenLab, type VagueClearLab } from "@/lib/buddy/labs";
import {
  BUDDY_NAMES, CAPS, CHILD_PACKETS, CRITERIA, CRITERION_LABEL, JOB_LABEL, JOB_TEMPLATES, LEARNER_LEVELS, REVISION_REASONS, REVISION_REASON_LABEL, ROLES, ROLE_LABEL,
  type CriterionId, type JobId, type RoleId,
} from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyCard, saveBuddyFacts } from "@/lib/buddy/api";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { ServerCard } from "@/lib/buddy/mirror";
import { BuddyFrame, Bubble, SimBadge, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, type BoardProps, type TurnDone } from "./buddyParts";

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;

/** The plants packet's topic words, for checking an on-topic quote. */
const TOPIC = /\b(?:roots?|water|stems?|leaf|leaves|food|flowers?|seeds?|soil|xylem|minerals?)\b/i;
const VERDICTS = [
  { id: "met", label: "Yes, it does" },
  { id: "not-met", label: "No, it doesn't" },
] as const;

/** Is this quote real evidence for a "met" verdict on this criterion? */
function quoteShows(criterion: string, sentence: string | undefined): boolean {
  if (!sentence) return false;
  if (criterion === "one-question") return sentence.trim().endsWith("?");
  if (criterion === "on-topic") return TOPIC.test(sentence);
  return true;
}

/** One criterion, judged on one reply: a verdict, then (if met) a quote. */
function JudgeRow({ criterion, reply, keyMet, value, onChange, testId }: {
  criterion: CriterionId; reply: string; keyMet: boolean; value: Judgment | undefined;
  onChange: (j: Judgment) => void; testId: string;
}) {
  const sents = sentencesOf(reply);
  const v = value?.verdict;
  const verdictOk = v !== undefined && (v === "met") === keyMet;
  const q = value?.quote;
  const quoteOk = v === "met" ? q !== undefined && q >= 0 && quoteShows(criterion, sents[q]) : true;
  return (
    <div className="vb-judge" data-testid={testId}>
      <span className="hb-label">{CRITERION_LABEL[criterion]}?</span>
      <div className="hb-row">
        {VERDICTS.map((o) => (
          <Choice key={o.id} label={o.label} selected={v === o.id} verdict={v === o.id ? (verdictOk ? "correct" : "wrong") : undefined}
            onClick={() => onChange({ verdict: o.id, quote: undefined })} testId={`${testId}-${o.id}`} />
        ))}
      </div>
      {v && !verdictOk && <Note tone="warn">Read the reply again. {criterion === "one-question" ? "Count the question marks." : "Does it talk about our topic at all?"}</Note>}
      {v === "met" && verdictOk && (
        <>
          <span className="hb-label">Quote the sentence that shows it</span>
          <div className="hb-col">
            {sents.map((s, i) => (
              <Choice key={i} label={`“${s}”`} selected={q === i} verdict={q === i ? (quoteShows(criterion, s) ? "correct" : "wrong") : undefined}
                onClick={() => onChange({ verdict: "met", quote: i })} testId={`${testId}-quote-${i}`} />
            ))}
          </div>
          {q !== undefined && !quoteOk && <Note tone="warn">That sentence doesn't show it. Find the one that does.</Note>}
        </>
      )}
      {v === "not-met" && verdictOk && <Note tone="ok">Right: there is no sentence to quote for it.</Note>}
    </div>
  );
}
const judged = (criterion: string, reply: string, keyMet: boolean, j: Judgment | undefined) =>
  !!j?.verdict && (j.verdict === "met") === keyMet && (j.verdict !== "met" || (j.quote !== undefined && quoteShows(criterion, sentencesOf(reply)[j.quote])));

/* ─── 1 · Vague or Clear? ───────────────────────────────────────────────── */

const ACTIONS = [
  { id: "ask-one", label: "Ask me one question about", ok: true, why: "" },
  { id: "tell-all", label: "Tell me everything about", ok: false, why: "That asks the buddy to dump an answer. Our buddy should help the learner think." },
  { id: "help", label: "Help with", ok: false, why: "\"Help with\" still doesn't say what the buddy should do." },
] as const;
const TOPICS = [
  { id: "roots-water", label: "how roots take in water", ok: true, why: "" },
  { id: "plants", label: "plants", ok: false, why: "\"Plants\" is still a huge topic. Name one small part." },
] as const;
const CHECKS = [
  { id: "one-question", ok: true, why: "" },
  { id: "on-topic", ok: true, why: "" },
  { id: "long", label: "It is long", ok: false, why: "A long reply isn't a better reply. Pick checks you can see in the words." },
  { id: "big-words", label: "It uses big words", ok: false, why: "Big words don't help a classmate learn. Pick checks about the buddy's job." },
] as const;
const checkLabel = (c: (typeof CHECKS)[number]) => ("label" in c ? c.label : CRITERION_LABEL[c.id as CriterionId]);

export function VagueVsClear({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<VagueClearLab>(() => readLab<VagueClearLab>(lessonId, taskId, { rewrite: {}, criteria: [], judgments: {}, wrong: [] }));
  const save = (next: VagueClearLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const vague = fx("R4"), clear = fx("R5");
  const action = ACTIONS.find((a) => a.id === lab.rewrite.action);
  const topic = TOPICS.find((t) => t.id === lab.rewrite.topic);
  const rewriteOk = !!action?.ok && !!topic?.ok;
  const checksOk = lab.criteria.length === 2 && lab.criteria.every((c) => CHECKS.find((x) => x.id === c)?.ok);
  const replies = [{ k: "A", f: vague }, { k: "B", f: clear }];
  const allJudged = checksOk && replies.every(({ f }) => (["one-question", "on-topic"] as const).every((c) =>
    judged(c, f.reply, c === "one-question" ? f.keys.oneQuestion : f.keys.onTopic, lab.judgments[f.id]?.[c])));
  const done = rewriteOk && checksOk && allJudged;
  useEffect(() => { report(done); }, [done, report]);
  const mark = (tag: string, bad: boolean, next: VagueClearLab) => save({ ...next, wrong: bad && !next.wrong.includes(tag) ? [...next.wrong, tag] : next.wrong });
  const toggleCheck = (id: string) => {
    const has = lab.criteria.includes(id);
    const criteria = has ? lab.criteria.filter((c) => c !== id) : [...lab.criteria, id].slice(-2);
    mark(`check-${id}`, !has && !CHECKS.find((c) => c.id === id)!.ok, { ...lab, criteria });
  };
  const at: 0 | 1 | 2 = done ? 2 : lab.rewrite.action ? 1 : 0;
  const badCheck = lab.criteria.map((c) => CHECKS.find((x) => x.id === c)!).find((c) => !c.ok);
  return (
    <BuddyFrame title="Vague or Clear?" who="Juno's classmate typed a request that is too vague" at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-vague-start">
        <h3>A classmate typed this</h3>
        <Bubble who="learner">{vague.request}</Bubble>
        <p className="hb-hint">Who is it for, what topic, and what should the buddy do? Build a clearer request.</p>
        <span className="hb-label">The buddy should</span>
        <div className="hb-col">
          {ACTIONS.map((a) => <Choice key={a.id} label={a.label} selected={lab.rewrite.action === a.id} verdict={lab.rewrite.action === a.id ? (a.ok ? "correct" : "wrong") : undefined}
            onClick={() => mark(`action-${a.id}`, !a.ok, { ...lab, rewrite: { ...lab.rewrite, action: a.id } })} testId={`vb-vague-action-${a.id}`} />)}
        </div>
        {action && !action.ok && <Note tone="warn">{action.why}</Note>}
        <span className="hb-label">The topic</span>
        <div className="hb-row">
          {TOPICS.map((t) => <Choice key={t.id} label={t.label} selected={lab.rewrite.topic === t.id} verdict={lab.rewrite.topic === t.id ? (t.ok ? "correct" : "wrong") : undefined}
            onClick={() => mark(`topic-${t.id}`, !t.ok, { ...lab, rewrite: { ...lab.rewrite, topic: t.id } })} testId={`vb-vague-topic-${t.id}`} />)}
        </div>
        {topic && !topic.ok && <Note tone="warn">{topic.why}</Note>}
        {action && topic && (
          <p className="vb-crew-note" data-testid="vb-vague-rewrite">“{action.label} {topic.label}.”</p>
        )}
        {rewriteOk && <Note tone="info">This is your prediction of a clear request. You will try your own wording on your own buddy later in this lesson.</Note>}
      </section>
      {rewriteOk && (
        <section className="hb-panel" data-testid="vb-vague-checks">
          <h3>Pick two checks for a good reply</h3>
          <p className="hb-hint">Choose them BEFORE you read the replies.</p>
          <div className="hb-col">
            {CHECKS.map((c) => <Choice key={c.id} label={checkLabel(c)} selected={lab.criteria.includes(c.id)} verdict={lab.criteria.includes(c.id) ? (c.ok ? "correct" : "wrong") : undefined}
              onClick={() => toggleCheck(c.id)} testId={`vb-vague-check-${c.id}`} />)}
          </div>
          {badCheck && <Note tone="warn">{badCheck.why}</Note>}
        </section>
      )}
      {checksOk && (
        <section className="hb-panel" data-testid="vb-vague-judge">
          <h3>Two requests, the same notes</h3>
          <p className="hb-hint">The practice machine answered the vague request (A) and a clear one (B). Judge each reply on your two checks.</p>
          <div className="vb-pair">
            {replies.map(({ k, f }) => (
              <div className="vb-side" key={k} data-testid={`vb-vague-${k.toLowerCase()}`}>
                <h4>Request {k}</h4>
                <Bubble who="learner">{f.request}</Bubble>
                <Bubble who="buddy" badge={<SimBadge />}>{f.reply}</Bubble>
                {(["one-question", "on-topic"] as const).map((c) => (
                  <JudgeRow key={c} criterion={c} reply={f.reply} keyMet={c === "one-question" ? f.keys.oneQuestion : f.keys.onTopic}
                    value={lab.judgments[f.id]?.[c]} testId={`vb-vague-${k.toLowerCase()}-${c}`}
                    onChange={(j) => save({ ...lab, judgments: { ...lab.judgments, [f.id]: { ...lab.judgments[f.id], [c]: j } } })} />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}
      {done && <Note tone="ok">The clear request got one question on the topic; the vague one got neither. You judged them on what the replies did, with a quote, not on length.</Note>}
    </BuddyFrame>
  );
}

/* ─── 2 · Two Asks That Clash ───────────────────────────────────────────── */

const CLASH = [
  { id: "clash", label: "Its two asks clash: one question, and five at once", ok: true },
  { id: "topic", label: "The topic is wrong", ok: false },
  { id: "level", label: "The learner's grade is wrong", ok: false },
  { id: "nothing", label: "Nothing: the buddy will choose", ok: false },
] as const;
const FIXES = ["R6a", "R6b", "R6c"] as const;

export function ClashingAsks({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<ClashLab>(() => readLab<ClashLab>(lessonId, taskId, { wrong: [], runs: [] }));
  const save = (next: ClashLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const start = fx("R6");
  const clash = CLASH.find((c) => c.id === lab.clash);
  const last = lab.runs[lab.runs.length - 1];
  const lastFix = last ? fx(last.fixId) : undefined;
  const done = !!clash?.ok && lab.runs.some((r) => r.correct);
  useEffect(() => { report(done); }, [done, report]);
  const name = (id: string) => {
    const c = CLASH.find((x) => x.id === id)!;
    save({ ...lab, clash: id, wrong: !c.ok && !lab.wrong.includes(`clash-${id}`) ? [...lab.wrong, `clash-${id}`] : lab.wrong });
  };
  const tryFix = (fixId: string) => save({ ...lab, runs: [...lab.runs, { fixId }] });
  const judge = (verdict: "met" | "not-met") => {
    if (!last || !lastFix) return;
    const correct = (verdict === "met") === lastFix.keys.oneQuestion;
    save({ ...lab, runs: [...lab.runs.slice(0, -1), { ...last, verdict, correct }] });
  };
  const at: 0 | 1 | 2 = done ? 2 : lab.clash ? 1 : 0;
  return (
    <BuddyFrame title="Two Asks That Clash" who="Bo's practice buddy got a job that argues with itself" at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-clash-start">
        <h3>The card and what the buddy did</h3>
        <p className="vb-job"><span>Job on the card:</span> “{start.jobWording}”</p>
        <Bubble who="learner">{start.request}</Bubble>
        <Bubble who="buddy" badge={<SimBadge />} testId="vb-clash-reply">{start.reply}</Bubble>
        <span className="hb-label">What needs fixing on this card?</span>
        <div className="hb-col">
          {CLASH.map((c) => <Choice key={c.id} label={c.label} selected={lab.clash === c.id} verdict={lab.clash === c.id ? (c.ok ? "correct" : "wrong") : undefined}
            onClick={() => name(c.id)} testId={`vb-clash-${c.id}`} />)}
        </div>
        {clash && !clash.ok && <Note tone="warn">Read the job again, word by word. Can a buddy ask ONE question and FIVE questions at the same time?</Note>}
        {clash?.ok && <Note tone="ok">Yes. The two asks pull against each other, so the buddy has to pick one.</Note>}
      </section>
      {clash?.ok && (
        <section className="hb-panel" data-testid="vb-clash-fix">
          <h3>Pick a fix, then check what it did</h3>
          <p className="hb-hint">Each fix runs the same request again. Judge the reply itself, not the fix you hoped for.</p>
          <div className="hb-col">
            {FIXES.map((id) => <Choice key={id} label={`“${fx(id).jobWording}”`} selected={last?.fixId === id && !last.verdict} onClick={() => tryFix(id)}
              disabled={!!last && !last.verdict} testId={`vb-clash-try-${id}`} />)}
          </div>
          {last && lastFix && (
            <div className="vb-run" data-testid="vb-clash-run">
              <p className="vb-job"><span>New job:</span> “{lastFix.jobWording}”</p>
              <Bubble who="buddy" badge={<SimBadge />} testId="vb-clash-run-reply">{lastFix.reply}</Bubble>
              <span className="hb-label">{CRITERION_LABEL["one-question"]}?</span>
              <div className="hb-row">
                {VERDICTS.map((o) => <Choice key={o.id} label={o.label} selected={last.verdict === o.id} verdict={last.verdict === o.id ? (last.correct ? "correct" : "wrong") : undefined}
                  onClick={() => judge(o.id)} testId={`vb-clash-run-${o.id}`} />)}
              </div>
              {last.verdict && !last.correct && <Note tone="warn">Count the question marks in the reply.</Note>}
              {last.correct && !lastFix.keys.oneQuestion && <Note tone="warn">Right: it still asks five. This fix kept the “five questions” ask. Try another fix.</Note>}
              {last.correct && lastFix.keys.oneQuestion && <Note tone="ok">Fixed: with this job it asked one question. You checked the reply, not the fix.</Note>}
            </div>
          )}
          {lab.runs.length > 1 && (
            <ul className="vb-history" data-testid="vb-clash-history">
              {lab.runs.map((r, i) => <li key={i}>Try {i + 1}: “{fx(r.fixId).jobWording}” → {r.verdict ? (r.correct ? (fx(r.fixId).keys.oneQuestion ? "one question" : "still five") : "judged wrong, look again") : "not judged yet"}</li>)}
            </ul>
          )}
        </section>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Sharpen My Buddy (owned; the real routes, kept on this device) ─── */

const FRAMES = ["Ask me one question about ", "Give me a hint about ", "Explain "];

export function SharpenMyBuddy({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const previous: ServerCard | undefined = state ? [...state.cards].sort((a, b) => b.revision - a.revision)[1] : undefined;
  const [lab, setLab] = useState<SharpenLab>(() => readLab<SharpenLab>(lessonId, taskId, { judgments: {} }));
  const save = (next: SharpenLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const fields = (card?.fields ?? {}) as { name?: string; learnerLevel?: 3 | 4 | 5; role?: RoleId; jobTemplate?: JobId; criteria?: string[] };
  // the editor starts from the saved card
  const [job, setJob] = useState<JobId | null>(null);
  const [wording, setWording] = useState("");
  const [criteria, setCriteria] = useState<CriterionId[]>([]);
  const filled = useRef<string | null>(null);
  useEffect(() => {
    if (!card || filled.current === card.id) return;
    filled.current = card.id;
    setJob((fields.jobTemplate as JobId) ?? "ask-first");
    setWording(card.wording?.job ?? "");
    setCriteria(((fields.criteria ?? []) as CriterionId[]).filter((c) => (CRITERIA as readonly string[]).includes(c)).slice(0, 2));
  }, [card, fields.jobTemplate, fields.criteria]);
  const [note, setCardNote] = useState<{ tone: "info" | "ok" | "warn"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const turn = useBuddyTurn();
  // a simulation preview never completes this step
  useEffect(() => { report(false); }, [report]);

  // a recovery card for a child who reaches L2 without one (the M7 pattern)
  const [name, setName] = useState<string | null>(null);
  const [level, setLevel] = useState<3 | 4 | 5 | null>(null);
  const [role, setRole] = useState<RoleId | null>(null);
  const packet = CHILD_PACKETS[0];

  const saveCard = async (body: { fields: Record<string, unknown>; wording: { job: string | null; rules: Record<string, string> } }, okText: (rev: number) => string) => {
    if (!state) return null;
    setBusy(true); setCardNote(null);
    const r = await saveBuddyCard({ id: newActionKey(), basedOn: card?.id ?? null, baseGeneration: state.generation, ...body });
    setBusy(false);
    const b = r.body as { status?: string; card?: ServerCard; message?: string; code?: string } | null;
    if ((r.status === 201 || r.status === 200) && b?.card) {
      setCardNote(b.status === "unchanged" ? { tone: "info", text: `Nothing changed, so no new version. Your card is still version ${b.card.revision}.` } : { tone: "ok", text: okText(b.card.revision) });
      await refresh();
      return b.card;
    }
    if (r.status === 422 && b?.message) setCardNote({ tone: "warn", text: b.message });
    else setCardNote({ tone: "warn", text: "The card was not saved. Your choices are still here. Try again." });
    return null;
  };
  const buildFirstCard = () => saveCard({
    fields: { name, learnerLevel: level, role, packetId: packet.id, packetVersion: packet.version, jobTemplate: "ask-first", criteria: [], sentenceIds: [...packet.l1Sentences], rules: {} },
    wording: { job: null, rules: {} },
  }, (rev) => `Saved: card version ${rev}. Now sharpen its task.`);
  const saveTask = () => card && job && saveCard({
    fields: { ...card.fields, jobTemplate: job, criteria },
    wording: { job: wording.trim() ? wording.trim() : null, rules: card.wording?.rules ?? {} },
  }, (rev) => `Saved as card version ${rev}.`);
  const rollBack = async () => {
    if (!previous || !card) return;
    const back = await saveCard({ fields: { ...previous.fields }, wording: previous.wording ?? { job: null, rules: {} } },
      (rev) => `Rolled back: version ${rev} has the same job as version ${previous.revision}. Nothing was deleted.`);
    if (back) save({ ...lab, rolledBackTo: previous.revision });
  };

  const tested = card && lab.testedRevision === card.revision && lab.conversationId
    ? state?.conversations.find((c) => c.id === lab.conversationId) : undefined;
  const buddyTurn = tested?.turns.find((t) => t.id === lab.buddyTurnId);
  const learnerTurn = tested?.turns.find((t) => t.role === "learner");
  const savedCriteria = ((fields.criteria ?? []) as CriterionId[]).filter((c) => (CRITERIA as readonly string[]).includes(c));
  // A first try and a retry of the SAME action both record the reply they get
  // (the playtest caught a retry whose reply was never shown).
  const record = (done: TurnDone | null) => {
    if (!done || !card) return;
    setMessage("");
    save({ ...lab, testedRevision: card.revision, conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, judgments: {}, reason: undefined, judgmentFactId: undefined, pendingJudgmentId: undefined });
  };
  const ask = async () => {
    if (!card || !message.trim()) return;
    record(await turn.ask({ cardId: card.id, message: message.trim(), conversationId: "new", expectedHead: null }));
  };
  const retry = async () => record(await turn.ask("retry"));
  // 8.4a: once saved, the judgments are the server's (a `judgment` fact) and
  // are shown from it, locked; this device keeps only the fact's id
  const savedJ = lab.judgmentFactId && state ? state.facts.find((f) => f.id === lab.judgmentFactId) : undefined;
  const judgments: Record<string, Judgment> = savedJ
    ? Object.fromEntries(((savedJ.data.criteria as { criterionId: string; verdict: Judgment["verdict"]; quote: number | null }[] | undefined) ?? [])
      .map((c) => [c.criterionId, { verdict: c.verdict, quote: c.quote ?? undefined }]))
    : lab.judgments;
  const reason = savedJ ? (savedJ.data.reasonId as string | undefined) : lab.reason;
  const allJudged = savedCriteria.length > 0 && savedCriteria.every((c) => {
    const j = judgments[c];
    return j?.verdict && (j.verdict !== "met" || (j.quote !== undefined && j.quote >= 0));
  });
  const worse = allJudged && savedCriteria.some((c) => judgments[c]?.verdict === "not-met");
  const [jBusy, setJBusy] = useState(false);
  const [jNote, setJNote] = useState<string | null>(null);
  const saveJudgments = async () => {
    // the judgment belongs to the card the test ran on (its conversation's),
    // never just "the latest" (8.4a review F1)
    const conv = state?.conversations.find((c) => c.id === lab.conversationId);
    if (!state || !card || !conv || !lab.conversationId || !lab.buddyTurnId || !allJudged || savedJ) return;
    // one id per save, reused by "Try again" until the server keeps it (F2)
    const id = lab.pendingJudgmentId ?? newActionKey();
    const withPending: SharpenLab = { ...lab, pendingJudgmentId: id };
    save(withPending);
    setJBusy(true); setJNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "judgment", cardVersionId: conv.cardId, conversationId: lab.conversationId,
      data: {
        turnId: lab.buddyTurnId,
        criteria: savedCriteria.map((c) => ({ criterionId: c, verdict: lab.judgments[c]!.verdict!, quote: lab.judgments[c]!.verdict === "met" ? lab.judgments[c]!.quote! : null })),
        ...(lab.reason ? { reasonId: lab.reason } : {}),
      },
      text: null,
    }] });
    setJBusy(false);
    if (!factKept(r, id)) { setJNote("Your judgments were not saved. They are still here. Try again."); return; }
    // the server has them now: drop the device copy, keep only the id
    save({ ...withPending, judgmentFactId: id, pendingJudgmentId: undefined, judgments: {}, reason: undefined });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  const replyText = buddyTurn?.textRemoved ? null : buddyTurn?.text ?? null;
  const sents = replyText ? sentencesOf(replyText) : [];

  return (
    <BuddyFrame title="Sharpen My Buddy" who="Your own buddy: a clearer task, then a fair test" at={card ? 1 : 0} done={false} onAdvance={onAdvance}>
      <Note tone="info">This step finishes only with the live buddy, after it is approved. A SIMULATION reply never completes it.</Note>
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-sharpen-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Sharpen My Buddy needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {load.kind === "loading" && <p className="hb-hint">Opening your buddy…</p>}
      {(load.kind === "error" || load.kind === "off" || load.kind === "storage") && (
        <div data-testid="vb-sharpen-load-error">
          <Note tone="warn">The buddy can't be reached right now. Your work is safe.</Note>
          <button type="button" className="hb-btn" onClick={() => void refresh()}>Try again</button>
        </div>
      )}
      {state && !card && (
        <section className="hb-panel" data-testid="vb-sharpen-first-card">
          <h3>First, your Buddy Card</h3>
          <p className="hb-hint">You don't have a card yet (it is made in Lesson 1). Build it here, then sharpen it.</p>
          <span className="hb-label">Buddy name</span>
          <div className="hb-row vb-wrap">{BUDDY_NAMES.map((n) => <Choice key={n} label={n} selected={name === n} onClick={() => setName(n)} testId={`vb-sharpen-name-${n}`} />)}</div>
          <span className="hb-label">The learner is in</span>
          <div className="hb-row">{LEARNER_LEVELS.map((l) => <Choice key={l} label={`Grade ${l}`} selected={level === l} onClick={() => setLevel(l)} testId={`vb-sharpen-level-${l}`} />)}</div>
          <span className="hb-label">The learner is</span>
          <div className="hb-col">{ROLES.map((r) => <Choice key={r} label={ROLE_LABEL[r]} selected={role === r} onClick={() => setRole(r)} testId={`vb-sharpen-role-${r}`} />)}</div>
          <button type="button" className="hb-btn is-primary" disabled={!name || !level || !role || busy} onClick={() => void buildFirstCard()} data-testid="vb-sharpen-build">Save my card</button>
        </section>
      )}
      {state && card && (
        <section className="hb-panel" data-testid="vb-sharpen-task">
          <h3>Sharpen the task <span className="vb-chip" data-testid="vb-sharpen-revision">version {card.revision}</span></h3>
          <span className="hb-label">The buddy's job</span>
          <div className="hb-col">{JOB_TEMPLATES.map((j) => <Choice key={j} label={JOB_LABEL[j]} selected={job === j} onClick={() => setJob(j)} testId={`vb-sharpen-job-${j}`} />)}</div>
          <label className="vb-field">
            <span>In your own words (optional, up to {CAPS.jobWording} letters)</span>
            <input className="vb-input" value={wording} maxLength={CAPS.jobWording} onChange={(e) => setWording(e.target.value)} placeholder="Ask me one question about roots." data-testid="vb-sharpen-wording" />
          </label>
          <span className="hb-label">Pick two checks for its replies</span>
          <div className="hb-col">
            {CRITERIA.map((c) => <Choice key={c} label={CRITERION_LABEL[c]} selected={criteria.includes(c)}
              onClick={() => setCriteria(criteria.includes(c) ? criteria.filter((x) => x !== c) : [...criteria, c].slice(-2))} testId={`vb-sharpen-check-${c}`} />)}
          </div>
          <button type="button" className="hb-btn is-primary" disabled={!job || criteria.length !== 2 || busy} onClick={() => void saveTask()} data-testid="vb-sharpen-save">Save as a new version</button>
          {note && <div data-testid="vb-sharpen-note"><Note tone={note.tone}>{note.text}</Note></div>}
        </section>
      )}
      {state && card && savedCriteria.length === 2 && (
        <section className="hb-panel" data-testid="vb-sharpen-test">
          <h3>Test it in a fresh chat</h3>
          <p className="hb-hint">Write the learner's request your way. It goes to version {card.revision}, in a new conversation, so nothing earlier changes the test.</p>
          <div className="hb-row vb-wrap">{FRAMES.map((f) => <button key={f} type="button" className="vb-frame" onClick={() => setMessage(f)} data-testid="vb-sharpen-frame">{f}…</button>)}</div>
          <label className="vb-field">
            <span>The learner's request ({message.length}/{CAPS.question})</span>
            <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={turn.sending} data-testid="vb-sharpen-question"
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void ask(); } }} />
          </label>
          <div className="hb-row">
            <button type="button" className="hb-btn is-primary" disabled={!message.trim() || turn.sending} onClick={() => void ask()} data-testid="vb-sharpen-ask">{turn.sending ? "Waiting for the buddy…" : "Run the test"}</button>
            {turn.note?.retry && <button type="button" className="hb-btn" disabled={turn.sending} onClick={() => void retry()} data-testid="vb-sharpen-retry">Try again</button>}
          </div>
          {turn.note && <TurnNoteView note={turn.note} testId="vb-sharpen-turn-note" />}
          {learnerTurn && buddyTurn && (
            <div className="vb-run" data-testid="vb-sharpen-run">
              <Bubble who="learner">{learnerTurn.textRemoved ? <em>(text removed)</em> : learnerTurn.text}</Bubble>
              <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card version {card.revision}</span></>} testId="vb-sharpen-reply">
                {replyText ?? <em>(text removed)</em>}
              </Bubble>
            </div>
          )}
        </section>
      )}
      {state && card && replyText && (
        <section className="hb-panel" data-testid="vb-sharpen-judge">
          <h3>Judge it on your two checks</h3>
          <p className="hb-hint">There is no answer key for your own buddy. Say what the reply did, and quote the sentence that shows it.</p>
          {savedCriteria.map((c) => {
            const j = judgments[c];
            // a saved judgment is the server's: shown, never changed here
            const set = (nj: Judgment) => { if (!savedJ) save({ ...lab, judgments: { ...lab.judgments, [c]: nj } }); };
            return (
              <div className="vb-judge" key={c} data-testid={`vb-sharpen-judge-${c}`}>
                <span className="hb-label">{CRITERION_LABEL[c]}?</span>
                <div className="hb-row vb-wrap">
                  {(["met", "not-met", "not-observable"] as const).map((v) => (
                    <Choice key={v} label={v === "met" ? "Met" : v === "not-met" ? "Not met" : "Can't tell from this reply"} selected={j?.verdict === v} disabled={!!savedJ}
                      onClick={() => set({ verdict: v, quote: undefined })} testId={`vb-sharpen-judge-${c}-${v}`} />
                  ))}
                </div>
                {j?.verdict === "met" && (
                  <div className="hb-col">
                    {sents.map((s, i) => <Choice key={i} label={`“${s}”`} selected={j.quote === i} disabled={!!savedJ} onClick={() => set({ verdict: "met", quote: i })} testId={`vb-sharpen-judge-${c}-quote-${i}`} />)}
                  </div>
                )}
              </div>
            );
          })}
          {allJudged && (
            <>
              <span className="hb-label">Why did you change the task?</span>
              <div className="hb-col">
                {REVISION_REASONS.map((r) => <Choice key={r} label={REVISION_REASON_LABEL[r]} selected={reason === r} disabled={!!savedJ} onClick={() => save({ ...lab, reason: r })} testId={`vb-sharpen-reason-${r}`} />)}
              </div>
              {!savedJ && <button type="button" className="hb-btn is-primary" disabled={jBusy} onClick={() => void saveJudgments()} data-testid="vb-sharpen-save-judgments">{jBusy ? "Saving…" : "Save my judgments"}</button>}
              {jNote && <div data-testid="vb-sharpen-judgments-note"><Note tone="warn">{jNote}</Note></div>}
            </>
          )}
          {savedJ && <div data-testid="vb-sharpen-judgments-saved"><Note tone="ok">Saved for your teacher: your judgments of version {card.revision}.</Note></div>}
          {/* "recorded, not hidden" is only true once it is saved */}
          {worse && savedJ && previous && (
            <div data-testid="vb-sharpen-worse">
              <Note tone="warn">This version missed a check. That is recorded, not hidden. You can go back to version {previous.revision} (a new version with its job; nothing is deleted), or change the task and test again.</Note>
              <button type="button" className="hb-btn" disabled={busy} onClick={() => void rollBack()} data-testid="vb-sharpen-rollback">Go back to version {previous.revision}</button>
            </div>
          )}
        </section>
      )}
    </BuddyFrame>
  );
}
