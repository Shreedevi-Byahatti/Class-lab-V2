/* ─── Module 8 L2 "Say What You Need" Studio boards (batch 8.3) ─────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW (docs/ai-studio/hatch-m8/batch-8.3-design.md),
 * the same contract as L1: every reply is the practice machine's, badged
 * SIMULATION and GENERATED from the server's fake provider
 * (data/buddy/voice-l2-sim.json, drift-tested); nothing completes, pays XP or
 * claims anything. A child's judgement is checked against keys computed from
 * each reply (one question? on topic?), never against what they hoped.
 *   1 · Vague or Clear?   (prepared: R4 vs R5)
 *   2 · Two Asks That Clash (prepared: R6 and its three displayed fixes)
 *   3 · Sharpen My Buddy  (owned: the real card and turn routes)
 * Redesigned 2026-10-29 (Suneet: "so many things at a time"): ONE question or
 * ONE activity per screen, steps under the title, earlier answers folded into
 * pills, the bottom band is the only "next". Same pattern as TestMyRules (L6). */
import { useEffect, useRef, useState } from "react";
import { Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l2-sim.json";
import { readLab, writeLab, type ClashLab, type Judgment, type SharpenLab, type VagueClearLab } from "@/lib/buddy/labs";
import {
  CAPS, CRITERIA, CRITERION_LABEL, JOB_LABEL, JOB_TEMPLATES, REVISION_REASONS, REVISION_REASON_LABEL,
  type CriterionId, type JobId,
} from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import type { ServerCard } from "@/lib/buddy/mirror";
import {
  AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, StepCard, TapSentences, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, useCardSave,
  type BoardProps, type TrackStep, type TurnDone,
} from "./buddyParts";

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;

/** The plants packet's topic words, for checking an on-topic quote. */
const TOPIC = /\b(?:roots?|water|stems?|leaf|leaves|food|flowers?|seeds?|soil|xylem|minerals?)\b/i;
const VERDICTS = [
  { id: "met", label: "Yes, it does", emoji: "✅" },
  { id: "not-met", label: "No, it doesn't", emoji: "❌" },
] as const;

/** Is this quote real evidence for a "met" verdict on this criterion? */
function quoteShows(criterion: string, sentence: string | undefined): boolean {
  if (!sentence) return false;
  if (criterion === "one-question") return sentence.trim().endsWith("?");
  if (criterion === "on-topic") return TOPIC.test(sentence);
  return true;
}
const judged = (criterion: string, reply: string, keyMet: boolean, j: Judgment | undefined) =>
  !!j?.verdict && (j.verdict === "met") === keyMet && (j.verdict !== "met" || (j.quote !== undefined && quoteShows(criterion, sentencesOf(reply)[j.quote])));

/* ─── 1 · Vague or Clear? ─────────────────────────────────────────────────
 * ✍️ what should the buddy do → 🎯 which topic → ✅ two checks → 🔍 judge
 * the two replies, one check on one reply per screen (4 screens). */

const ACTIONS = [
  { id: "ask-one", emoji: "❓", label: "Ask me one question about", ok: true, why: "" },
  { id: "tell-all", emoji: "📢", label: "Tell me everything about", ok: false, why: "That asks the buddy to dump an answer. Our buddy should help the learner think." },
  { id: "help", emoji: "🤝", label: "Help with", ok: false, why: "\"Help with\" still doesn't say what the buddy should do." },
] as const;
const TOPICS = [
  { id: "roots-water", emoji: "🌱", label: "how roots take in water", ok: true, why: "" },
  { id: "plants", emoji: "🌿", label: "plants", ok: false, why: "\"Plants\" is still a huge topic. Name one small part." },
] as const;
const CHECKS = [
  { id: "one-question", emoji: "❓", ok: true, why: "" },
  { id: "on-topic", emoji: "🎯", ok: true, why: "" },
  { id: "long", emoji: "📏", label: "It is long", ok: false, why: "A long reply isn't a better reply. Pick checks you can see in the words." },
  { id: "big-words", emoji: "🔤", label: "It uses big words", ok: false, why: "Big words don't help a classmate learn. Pick checks about the buddy's job." },
] as const;
const checkLabel = (c: (typeof CHECKS)[number]) => ("label" in c ? c.label : CRITERION_LABEL[c.id as CriterionId]);
const VAGUE_STEPS: TrackStep[] = [{ icon: "✍️", label: "Do what?" }, { icon: "🎯", label: "Topic" }, { icon: "✅", label: "Checks" }, { icon: "🔍", label: "Judge" }];
/** screen 0 action, 1 topic, 2 checks, 3-6 the four judgements */
const VAGUE_START = [0, 1, 2, 3];
const JUDGE_ITEMS = [
  { k: "A", fixture: "R4", c: "one-question" }, { k: "A", fixture: "R4", c: "on-topic" },
  { k: "B", fixture: "R5", c: "one-question" }, { k: "B", fixture: "R5", c: "on-topic" },
] as const;
const keyMetOf = (f: Fixture, c: string) => (c === "one-question" ? f.keys.oneQuestion : f.keys.onTopic);
const checksPicked = (lab: VagueClearLab) => lab.criteria.length === 2 && lab.criteria.every((c) => CHECKS.find((x) => x.id === c)?.ok);
/** Is screen `pos` answered right? (the first unanswered one is where a reload lands) */
function vagueReady(lab: VagueClearLab, pos: number): boolean {
  if (pos === 0) return !!ACTIONS.find((a) => a.id === lab.rewrite.action)?.ok;
  if (pos === 1) return !!TOPICS.find((t) => t.id === lab.rewrite.topic)?.ok;
  if (pos === 2) return checksPicked(lab);
  const it = JUDGE_ITEMS[pos - 3];
  const f = fx(it.fixture);
  return judged(it.c, f.reply, keyMetOf(f, it.c), lab.judgments[f.id]?.[it.c]);
}
const LAST_VAGUE = 6;

export function VagueVsClear({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<VagueClearLab>(() => readLab<VagueClearLab>(lessonId, taskId, { rewrite: {}, criteria: [], judgments: {}, wrong: [] }));
  const save = (next: VagueClearLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const vague = fx("R4");
  const action = ACTIONS.find((a) => a.id === lab.rewrite.action);
  const topic = TOPICS.find((t) => t.id === lab.rewrite.topic);
  const rewriteOk = !!action?.ok && !!topic?.ok;
  const checksOk = checksPicked(lab);
  const done = [0, 1, 2, 3, 4, 5, 6].every((p) => vagueReady(lab, p));
  useEffect(() => { report(done); }, [done, report]);
  const mark = (tag: string, bad: boolean, next: VagueClearLab) => save({ ...next, wrong: bad && !next.wrong.includes(tag) ? [...next.wrong, tag] : next.wrong });
  const toggleCheck = (id: string) => {
    const has = lab.criteria.includes(id);
    const criteria = has ? lab.criteria.filter((c) => c !== id) : [...lab.criteria, id].slice(-2);
    mark(`check-${id}`, !has && !CHECKS.find((c) => c.id === id)!.ok, { ...lab, criteria });
  };
  // a reload lands on the first screen not answered yet
  const [pos, setPos] = useState(() => { let p = 0; while (p < LAST_VAGUE && vagueReady(lab, p)) p++; return p; });
  const ready = vagueReady(lab, pos);
  const back = pos > 0 ? () => setPos(pos - 1) : undefined;
  const item = pos >= 3 ? JUDGE_ITEMS[pos - 3] : undefined;
  const f = item ? fx(item.fixture) : undefined;
  const j = item && f ? lab.judgments[f.id]?.[item.c] : undefined;
  const keyMet = item && f ? keyMetOf(f, item.c) : false;
  const v = j?.verdict;
  const verdictOk = v !== undefined && (v === "met") === keyMet;
  const sents = f ? sentencesOf(f.reply) : [];
  const quoteOk = !!item && v === "met" && j?.quote !== undefined && quoteShows(item.c, sents[j.quote]);
  const badCheck = lab.criteria.map((c) => CHECKS.find((x) => x.id === c)!).find((c) => !c.ok);

  useStepCta(taskId, ready
    ? (pos === LAST_VAGUE ? { label: "Next step →", onClick: onAdvance, finish: true, back } : { label: "Next →", onClick: () => setPos(pos + 1), back })
    : { label: pos === 2 ? (lab.criteria.length === 2 ? "Change a check first" : "Pick two checks first")
      : pos >= 3 ? (verdictOk && v === "met" ? "Tap the sentence first" : v ? "Try another answer" : "Pick one first")
      : (pos === 0 ? action : topic) ? "Try another one" : "Pick one first", disabled: true, back });
  useBoardSteps(taskId, VAGUE_STEPS, Math.min(pos, 3), back ? (i) => setPos(VAGUE_START[i]) : undefined);

  const pills = [
    ...(pos >= 1 && pos < 3 && action ? [{ k: "The buddy should", v: action.label }] : []),
    ...(pos === 2 && rewriteOk ? [{ k: "Your request", v: `“${action!.label} ${topic!.label}.”` }] : []),
    ...(pos >= 3 ? [{ k: "Your checks", v: lab.criteria.map((c) => checkLabel(CHECKS.find((x) => x.id === c)!).toLowerCase()).join(" · ") }] : []),
  ];

  return (
    <BuddyFrame title="Vague or Clear?" who="Juno's classmate typed a request that is too vague" at={done ? 2 : pos > 0 ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-vague-summary" />
      {pos === 0 && (
        <StepCard kicker="A classmate typed this" title="What should the buddy do?" testId="vb-vague-start">
          <Bubble who="learner">{vague.request}</Bubble>
          <p className="hb-hint">Build a clearer request. First, say what the buddy should do.</p>
          <BigChoices>
            {ACTIONS.map((a) => <BigChoice key={a.id} emoji={a.emoji} label={a.label} selected={lab.rewrite.action === a.id}
              onClick={() => mark(`action-${a.id}`, !a.ok, { ...lab, rewrite: { ...lab.rewrite, action: a.id } })} testId={`vb-vague-action-${a.id}`} />)}
          </BigChoices>
          {action && !action.ok && <Note tone="warn">{action.why}</Note>}
        </StepCard>
      )}
      {pos === 1 && (
        <StepCard kicker="Fix the request" title="What is the topic?" testId="vb-vague-topic">
          <BigChoices>
            {TOPICS.map((t) => <BigChoice key={t.id} emoji={t.emoji} label={t.label} selected={lab.rewrite.topic === t.id}
              onClick={() => mark(`topic-${t.id}`, !t.ok, { ...lab, rewrite: { ...lab.rewrite, topic: t.id } })} testId={`vb-vague-topic-${t.id}`} />)}
          </BigChoices>
          {topic && !topic.ok && <Note tone="warn">{topic.why}</Note>}
          {action && topic && <p className="vb-crew-note" data-testid="vb-vague-rewrite">“{action.label} {topic.label}.”</p>}
          {rewriteOk && <Note tone="info">This is your prediction of a clear request. You will try your own wording on your own buddy later in this lesson.</Note>}
        </StepCard>
      )}
      {pos === 2 && (
        <StepCard kicker="Before you read the replies" title="Pick two checks for a good reply" testId="vb-vague-checks">
          <BigChoices>
            {CHECKS.map((c) => <BigChoice key={c.id} emoji={c.emoji} label={checkLabel(c)} selected={lab.criteria.includes(c.id)} onClick={() => toggleCheck(c.id)} testId={`vb-vague-check-${c.id}`} />)}
          </BigChoices>
          {badCheck && <Note tone="warn">{badCheck.why}</Note>}
        </StepCard>
      )}
      {item && f && (
        <StepCard kicker={`Reply ${item.k} · ${pos - 2} of 4`} title={verdictOk && v === "met" ? "Tap the sentence that shows it" : `${CRITERION_LABEL[item.c]}?`} testId="vb-vague-judge">
          <div data-testid={`vb-vague-${item.k.toLowerCase()}`}>
            {/* one answer at a time: once the verdict is right, it folds into a pill */}
            {verdictOk && (
              <div className="vb-pills">
                <span className="vb-pill" data-testid={`vb-vague-${item.k.toLowerCase()}-${item.c}`}><b>Your check</b> {v === "met" ? "yes, it does" : "no, it doesn't"}</span>
                <button type="button" className="vb-pill-undo" onClick={() => save({ ...lab, judgments: { ...lab.judgments, [f.id]: { ...lab.judgments[f.id], [item.c]: { verdict: undefined, quote: undefined } } } })}
                  data-testid={`vb-vague-${item.k.toLowerCase()}-${item.c}-change`}>change</button>
              </div>
            )}
            <Bubble who="learner">{f.request}</Bubble>
            <Bubble who="buddy" badge={<SimBadge />}>
              <TapSentences text={f.reply} picked={j?.quote !== undefined ? sents[j.quote] : undefined} enabled={verdictOk && v === "met"} prefix={`vb-vague-${item.k.toLowerCase()}-${item.c}-quote`}
                onPick={(s) => save({ ...lab, judgments: { ...lab.judgments, [f.id]: { ...lab.judgments[f.id], [item.c]: { verdict: "met", quote: sents.indexOf(s) } } } })} />
            </Bubble>
          </div>
          {!verdictOk && (
            <BigChoices>
              {VERDICTS.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={v === o.id}
                onClick={() => save({ ...lab, judgments: { ...lab.judgments, [f.id]: { ...lab.judgments[f.id], [item.c]: { verdict: o.id, quote: undefined } } } })} testId={`vb-vague-${item.k.toLowerCase()}-${item.c}-${o.id}`} />)}
            </BigChoices>
          )}
          {v && !verdictOk && <Note tone="warn">Read the reply again. {item.c === "one-question" ? "Count the question marks." : "Does it talk about our topic at all?"}</Note>}
          {verdictOk && v === "met" && j?.quote !== undefined && !quoteOk && <Note tone="warn">That sentence doesn't show it. Find the one that does.</Note>}
          {verdictOk && v === "not-met" && <Note tone="ok">Right: there is no sentence to quote for it.</Note>}
          {done && <Note tone="ok">The clear request got one question on the topic; the vague one got neither. You judged them on what the replies did, with a quote, not on length.</Note>}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · Two Asks That Clash ─────────────────────────────────────────────
 * 🔎 spot the problem → 🔧 pick a fix → 🔍 judge what the fix did. */

const CLASH = [
  { id: "clash", emoji: "⚔️", label: "Its two asks clash: one question, and five at once", ok: true },
  { id: "topic", emoji: "📚", label: "The topic is wrong", ok: false },
  { id: "level", emoji: "🎓", label: "The learner's grade is wrong", ok: false },
  { id: "nothing", emoji: "🤷", label: "Nothing: the buddy will choose", ok: false },
] as const;
const FIXES = ["R6a", "R6b", "R6c"] as const;
const CLASH_STEPS: TrackStep[] = [{ icon: "🔎", label: "Spot it" }, { icon: "🔧", label: "Pick a fix" }, { icon: "🔍", label: "Check it" }];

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
  // a reload lands where the child stopped: the check, once a fix was tried
  const [pos, setPos] = useState<0 | 1 | 2>(() => (!clash?.ok ? 0 : last ? 2 : 1));
  const [fixPick, setFixPick] = useState<string | null>(null);
  // a fix that has been tried is on the page; going back would leave it unjudged
  const back = pos === 1 ? () => setPos(0) : undefined;
  const oneQuestion = !!lastFix?.keys.oneQuestion;

  useStepCta(taskId, pos === 0 ? (clash?.ok ? { label: "Next →", onClick: () => setPos(1) } : { label: clash ? "Try another one" : "Pick one first", disabled: true })
    : pos === 1 ? (fixPick ? { label: "Next →", onClick: () => { tryFix(fixPick); setFixPick(null); setPos(2); }, back } : { label: "Pick a fix first", disabled: true, back })
    : !last?.verdict ? { label: "Pick one first", disabled: true }
    : !last.correct ? { label: "Try another answer", disabled: true }
    : oneQuestion ? { label: "Next step →", onClick: onAdvance, finish: true }
    : { label: "Try another fix →", onClick: () => setPos(1) });
  useBoardSteps(taskId, CLASH_STEPS, pos, back ? () => back() : undefined);

  const pills = [
    ...(pos >= 1 ? [{ k: "The problem", v: "its two asks clash" }] : []),
    ...(pos === 2 && lastFix ? [{ k: "New job", v: `“${lastFix.jobWording}”` }] : []),
  ];
  return (
    <BuddyFrame title="Two Asks That Clash" who="Bo's practice buddy got a job that argues with itself" at={done ? 2 : pos > 0 ? 1 : 0} done={done} onAdvance={onAdvance} taskId={taskId}>
      <AnswerPills items={pills} testId="vb-clash-summary" />
      {pos === 0 && (
        <StepCard kicker="The card and what the buddy did" title="What needs fixing on this card?" testId="vb-clash-start">
          <p className="vb-job"><span>Job on the card:</span> “{start.jobWording}”</p>
          <Bubble who="learner">{start.request}</Bubble>
          <Bubble who="buddy" badge={<SimBadge />} testId="vb-clash-reply">{start.reply}</Bubble>
          <BigChoices>
            {CLASH.map((c) => <BigChoice key={c.id} emoji={c.emoji} label={c.label} selected={lab.clash === c.id} onClick={() => name(c.id)} testId={`vb-clash-${c.id}`} />)}
          </BigChoices>
          {clash && !clash.ok && <Note tone="warn">Read the job again, word by word. Can a buddy ask ONE question and FIVE questions at the same time?</Note>}
          {clash?.ok && <Note tone="ok">Yes. The two asks pull against each other, so the buddy has to pick one.</Note>}
        </StepCard>
      )}
      {pos === 1 && (
        <StepCard kicker="Each fix runs the same request again" title="Which fix will you try?" testId="vb-clash-fix">
          <BigChoices>
            {FIXES.map((id) => <BigChoice key={id} emoji="🔧" label={`“${fx(id).jobWording}”`} selected={fixPick === id} onClick={() => setFixPick(id)} testId={`vb-clash-try-${id}`} />)}
          </BigChoices>
        </StepCard>
      )}
      {pos === 2 && last && lastFix && (
        <StepCard kicker="Judge the reply itself, not the fix you hoped for" title={`${CRITERION_LABEL["one-question"]}?`} testId="vb-clash-run">
          <Bubble who="learner">{lastFix.request}</Bubble>
          <Bubble who="buddy" badge={<SimBadge />} testId="vb-clash-run-reply">{lastFix.reply}</Bubble>
          <BigChoices>
            {VERDICTS.map((o) => <BigChoice key={o.id} emoji={o.emoji} label={o.label} selected={last.verdict === o.id} onClick={() => judge(o.id)} testId={`vb-clash-run-${o.id}`} />)}
          </BigChoices>
          {last.verdict && !last.correct && <Note tone="warn">Count the question marks in the reply.</Note>}
          {last.correct && !oneQuestion && <Note tone="warn">Right: it still asks five. This fix kept the “five questions” ask. Try another fix.</Note>}
          {last.correct && oneQuestion && <Note tone="ok">Fixed: with this job it asked one question. You checked the reply, not the fix.</Note>}
          {lab.runs.length > 1 && (
            <AnswerPills testId="vb-clash-history" items={lab.runs.map((r, i) => ({
              k: `Try ${i + 1}`,
              v: `“${fx(r.fixId).jobWording}” → ${r.verdict ? (r.correct ? (fx(r.fixId).keys.oneQuestion ? "one question" : "still five") : "judged wrong, look again") : "not judged yet"}`,
            }))} />
          )}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Sharpen My Buddy (owned; the real routes, kept on this device) ───
 * 🎯 the job → ✏️ your words → ✅ two checks (saved as a new version) → 💬 a
 * fresh test chat → 🔍 judge each check, one per screen, then why, then save. */

const FRAMES = ["Ask me one question about ", "Give me a hint about ", "Explain "];
const SHARPEN_STEPS: TrackStep[] = [{ icon: "🎯", label: "Job" }, { icon: "✏️", label: "Words" }, { icon: "✅", label: "Checks" }, { icon: "💬", label: "Test" }, { icon: "🔍", label: "Judge" }];
const JOB_EMOJI: Record<JobId, string> = { "ask-first": "❓", "hint-ladder": "💡", "explain-then-ask": "📖" };
const CRITERION_EMOJI: Record<CriterionId, string> = { "one-question": "❓", "on-topic": "🎯", waits: "⏸️", "uses-notes": "📒", "says-missing": "🤷" };
const REASON_EMOJI: Record<(typeof REVISION_REASONS)[number], string> = { action: "🛠️", check: "✅", learner: "🧒" };
const VERDICT_TILES = [
  { id: "met", emoji: "✅", label: "Met" },
  { id: "not-met", emoji: "❌", label: "Not met" },
  { id: "not-observable", emoji: "🤷", label: "Can't tell from this reply" },
] as const;
const VERDICT_WORDS: Record<string, string> = { met: "met", "not-met": "not met", "not-observable": "can't tell" };
/** where each screen sits in the step list */
const stepOfScreen = (s: string): number => (s === "job" ? 0 : s === "words" ? 1 : s === "checks" ? 2 : s === "test" ? 3 : s === "saved" ? 5 : 4);

export function SharpenMyBuddy({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const previous: ServerCard | undefined = state ? [...state.cards].sort((a, b) => b.revision - a.revision)[1] : undefined;
  const [lab, setLab] = useState<SharpenLab>(() => readLab<SharpenLab>(lessonId, taskId, { judgments: {} }));
  const save = (next: SharpenLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const fields = (card?.fields ?? {}) as { name?: string; learnerLevel?: 3 | 4 | 5; role?: string; jobTemplate?: JobId; criteria?: string[] };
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
  const [message, setMessage] = useState("");
  /** after a reply, the child may write a different request */
  const [rewriting, setRewriting] = useState(false);
  const turn = useBuddyTurn();
  const cardSave = useCardSave();
  // a simulation preview never completes this step
  useEffect(() => { report(false); }, [report]);

  const saveTask = async () => {
    if (!card || !job) return;
    await cardSave.save(card.id, {
      fields: { ...card.fields, jobTemplate: job, criteria },
      wording: { job: wording.trim() ? wording.trim() : null, rules: card.wording?.rules ?? {} },
    }, (rev) => `Saved as card version ${rev}.`);
  };
  const rollBack = async () => {
    if (!previous || !card) return;
    const back = await cardSave.save(card.id, { fields: { ...previous.fields }, wording: previous.wording ?? { job: null, rules: {} } },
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
    setMessage(""); setRewriting(false);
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
  const judgedOne = (c: CriterionId) => { const j = judgments[c]; return !!j?.verdict && (j.verdict !== "met" || (j.quote !== undefined && j.quote >= 0)); };
  const allJudged = savedCriteria.length > 0 && savedCriteria.every(judgedOne);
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
    setScreen("saved");
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  const replyText = buddyTurn?.textRemoved ? null : buddyTurn?.text ?? null;
  const sents = replyText ? sentencesOf(replyText) : [];

  // ── which screen: a reload lands where the child stopped
  const [screen, setScreen] = useState<string | null>(null);
  const hasTwo = savedCriteria.length === 2;
  const firstOpenJudge = savedCriteria.findIndex((c) => !judgedOne(c));
  const landing = savedJ ? "saved" : replyText && hasTwo ? (firstOpenJudge >= 0 ? `judge-${firstOpenJudge}` : "why") : hasTwo ? "test" : "job";
  useEffect(() => { if (state && card && screen === null) setScreen(landing); }, [state, card, screen, landing]);
  const sc = card && state ? screen : null;
  const judgeIdx = sc?.startsWith("judge-") ? Number(sc.slice(6)) : -1;
  const jc = judgeIdx >= 0 ? savedCriteria[judgeIdx] : undefined;
  const jj = jc ? judgments[jc] : undefined;

  // is the editor the same as the saved card? (the test uses the SAVED card)
  const inSync = !!card && job === (fields.jobTemplate ?? "ask-first") && wording.trim() === (card.wording?.job ?? "")
    && criteria.length === savedCriteria.length && criteria.every((c) => savedCriteria.includes(c));
  const stopped = !!turn.note?.stop;
  // back one screen: only where nothing on the screen is saved to the server
  const backTo = sc === "words" ? "job" : sc === "checks" ? "words" : sc === "judge-1" ? "judge-0" : sc === "why" ? `judge-${savedCriteria.length - 1}` : null;
  const back = backTo ? () => setScreen(backTo) : undefined;
  const lastJudge = judgeIdx === savedCriteria.length - 1;
  useStepCta(taskId, !state || !card || sc === null ? null
    : sc === "job" ? (job ? { label: "Next →", onClick: () => setScreen("words"), back } : { label: "Pick one first", disabled: true })
    : sc === "words" ? { label: "Next →", onClick: () => { cardSave.setNote(null); setScreen("checks"); }, back }
    : sc === "checks" ? (criteria.length !== 2 ? { label: "Pick two checks first", disabled: true, back }
      : cardSave.busy ? { label: "Saving…", disabled: true, back }
      : !inSync ? { label: "Save your task first", disabled: true, back }
      : { label: "Next →", onClick: () => setScreen("test"), back })
    : sc === "test" ? (turn.sending ? { label: "Your buddy is answering…", disabled: true }
      : stopped ? { label: "Pause here", disabled: true }
      : replyText && !rewriting ? { label: "Next →", onClick: () => setScreen(hasTwo ? "judge-0" : "checks") }
      : { label: "Run the test first", disabled: true })
    : jc ? (!jj?.verdict ? { label: "Pick one first", disabled: true, back }
      : jj.verdict === "met" && jj.quote === undefined ? { label: "Tap the sentence first", disabled: true, back }
      : { label: "Next →", onClick: () => setScreen(lastJudge ? "why" : `judge-${judgeIdx + 1}`), back })
    : sc === "why" ? (jBusy ? { label: "Saving…", disabled: true, back } : { label: "Save your judgments first", disabled: true, back })
    : { label: "Next step →", onClick: onAdvance, finish: true });
  useBoardSteps(taskId, state && card && sc ? SHARPEN_STEPS : null, sc ? stepOfScreen(sc) : 0, back ? (i) => setScreen(["job", "words", "checks"][i] ?? "job") : undefined);

  const revision = card ? <div className="vb-pills"><span className="vb-pill" data-testid="vb-sharpen-revision">version {card.revision}</span></div> : null;

  return (
    <BuddyFrame title="Sharpen My Buddy" who="Your own buddy: a clearer task, then a fair test" at={card ? 1 : 0} done={false} onAdvance={onAdvance} taskId={taskId}>
      <Note tone="info">This step finishes only with the live buddy, after it is approved. A SIMULATION reply never completes it.</Note>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-sharpen" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-sharpen-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Sharpen My Buddy needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-sharpen" busy={cardSave.busy}
          onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}. Now sharpen its task.`)} />
      )}
      {state && card && sc !== null && (
        <>
          {revision}
          {sc === "job" && (
            <StepCard kicker="Sharpen the task" title="What should your buddy do?" testId="vb-sharpen-task">
              <BigChoices>
                {JOB_TEMPLATES.map((j) => <BigChoice key={j} emoji={JOB_EMOJI[j]} label={JOB_LABEL[j]} selected={job === j} onClick={() => setJob(j)} testId={`vb-sharpen-job-${j}`} />)}
              </BigChoices>
            </StepCard>
          )}
          {sc === "words" && (
            <StepCard kicker="Optional" title="Say it in your own words" testId="vb-sharpen-words">
              <label className="vb-field">
                <span>In your own words (up to {CAPS.jobWording} letters)</span>
                <input className="vb-input" value={wording} maxLength={CAPS.jobWording} onChange={(e) => setWording(e.target.value)} placeholder="Ask me one question about roots." data-testid="vb-sharpen-wording" />
              </label>
            </StepCard>
          )}
          {sc === "checks" && (
            <StepCard kicker="Then save it" title="Pick two checks for its replies" testId="vb-sharpen-checks">
              <BigChoices>
                {CRITERIA.map((c) => <BigChoice key={c} emoji={CRITERION_EMOJI[c]} label={CRITERION_LABEL[c]} selected={criteria.includes(c)}
                  onClick={() => setCriteria(criteria.includes(c) ? criteria.filter((x) => x !== c) : [...criteria, c].slice(-2))} testId={`vb-sharpen-check-${c}`} />)}
              </BigChoices>
              {/* the board's one activity here: saving the new version */}
              <div className="vb-step-actions">
                <button type="button" className="hb-btn is-primary vb-primary" disabled={!job || criteria.length !== 2 || cardSave.busy} onClick={() => void saveTask()} data-testid="vb-sharpen-save">
                  {cardSave.busy ? "Saving…" : "Save as a new version"}
                </button>
              </div>
              {cardSave.note && <div data-testid="vb-sharpen-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
            </StepCard>
          )}
          {sc === "test" && stopped && turn.note && (
            <StepCard kicker="Let's pause" title="This needs a grown-up" testId="vb-sharpen-stop">
              <TurnNoteView note={turn.note} testId="vb-sharpen-turn-note" />
              <button type="button" className="vb-pill-undo" onClick={() => { turn.setNote(null); setMessage(""); }} data-testid="vb-sharpen-other">Write a different request</button>
            </StepCard>
          )}
          {sc === "test" && !stopped && (
            <StepCard kicker={`Fresh chat · version ${card.revision}`} title="What will the learner say?" testId="vb-sharpen-test">
              <AnswerPills items={[{ k: "Checks", v: savedCriteria.map((c) => CRITERION_LABEL[c].toLowerCase()).join(" · ") }]} />
              {replyText && !rewriting && learnerTurn ? (
                <div className="vb-run" data-testid="vb-sharpen-run">
                  <Bubble who="learner">{learnerTurn.textRemoved ? <em>(text removed)</em> : learnerTurn.text}</Bubble>
                  <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card version {card.revision}</span></>} testId="vb-sharpen-reply">{replyText}</Bubble>
                  <button type="button" className="vb-pill-undo" onClick={() => setRewriting(true)} data-testid="vb-sharpen-rewrite">Write a different request</button>
                </div>
              ) : (
                <>
                  <p className="hb-hint">Write the learner's request your way. It goes to version {card.revision}, in a new conversation.</p>
                  <div className="hb-row vb-wrap">{FRAMES.map((f) => <button key={f} type="button" className="vb-frame" onClick={() => setMessage(f)} data-testid="vb-sharpen-frame">{f}…</button>)}</div>
                  <label className="vb-field">
                    <span>The learner's request ({message.length}/{CAPS.question})</span>
                    <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={turn.sending} data-testid="vb-sharpen-question"
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void ask(); } }} />
                  </label>
                  <div className="vb-step-actions">
                    <button type="button" className="hb-btn is-primary vb-primary" disabled={!message.trim() || turn.sending} onClick={() => void ask()} data-testid="vb-sharpen-ask">{turn.sending ? "Waiting for the buddy…" : "▶  Run the test"}</button>
                    {turn.note?.retry && <button type="button" className="hb-btn" disabled={turn.sending} onClick={() => void retry()} data-testid="vb-sharpen-retry">Try again</button>}
                  </div>
                  {turn.note && turn.note.tone !== "ok" && <TurnNoteView note={turn.note} testId="vb-sharpen-turn-note" />}
                </>
              )}
            </StepCard>
          )}
          {jc && (
            <StepCard kicker={`Check ${judgeIdx + 1} of ${savedCriteria.length}`} title={jj?.verdict === "met" ? "Tap the sentence that shows it" : `${CRITERION_LABEL[jc]}?`} testId={`vb-sharpen-judge-${jc}`}>
              {jj?.verdict && (
                <div className="vb-pills">
                  <span className="vb-pill" data-testid={`vb-sharpen-judged-${jc}`}><b>Your check</b> {VERDICT_WORDS[jj.verdict]}</span>
                  <button type="button" className="vb-pill-undo" onClick={() => save({ ...lab, judgments: { ...lab.judgments, [jc]: {} } })} data-testid={`vb-sharpen-judge-${jc}-change`}>change</button>
                </div>
              )}
              {replyText && (
                <div className="vb-run" data-testid="vb-sharpen-judge">
                  {learnerTurn && <Bubble who="learner">{learnerTurn.textRemoved ? <em>(text removed)</em> : learnerTurn.text}</Bubble>}
                  <Bubble who="buddy" badge={<SimBadge />}>
                    <TapSentences text={replyText} picked={jj?.quote !== undefined ? sents[jj.quote] : undefined} enabled={jj?.verdict === "met"} prefix={`vb-sharpen-judge-${jc}-quote`}
                      onPick={(s) => save({ ...lab, judgments: { ...lab.judgments, [jc]: { verdict: "met", quote: sents.indexOf(s) } } })} />
                  </Bubble>
                </div>
              )}
              {!jj?.verdict && (
                <BigChoices>
                  {VERDICT_TILES.map((t) => <BigChoice key={t.id} emoji={t.emoji} label={t.label}
                    onClick={() => save({ ...lab, judgments: { ...lab.judgments, [jc]: { verdict: t.id, quote: undefined } } })} testId={`vb-sharpen-judge-${jc}-${t.id}`} />)}
                </BigChoices>
              )}
            </StepCard>
          )}
          {sc === "why" && (
            <StepCard kicker="Last question" title="Why did you change the task?" testId="vb-sharpen-why">
              <p className="hb-hint">There is no answer key for your own buddy. Pick the reason that is true for you, then save.</p>
              <BigChoices>
                {REVISION_REASONS.map((r) => <BigChoice key={r} emoji={REASON_EMOJI[r]} label={REVISION_REASON_LABEL[r]} selected={reason === r} onClick={() => save({ ...lab, reason: r })} testId={`vb-sharpen-reason-${r}`} />)}
              </BigChoices>
              {/* the board's one activity here: saving the judgments */}
              <div className="vb-step-actions">
                <button type="button" className="hb-btn is-primary vb-primary" disabled={jBusy || !allJudged} onClick={() => void saveJudgments()} data-testid="vb-sharpen-save-judgments">{jBusy ? "Saving…" : "Save my judgments"}</button>
              </div>
              {jNote && <div data-testid="vb-sharpen-judgments-note"><Note tone="warn">{jNote}</Note></div>}
            </StepCard>
          )}
          {sc === "saved" && (
            <StepCard kicker="Saved" title="Your test is saved" testId="vb-sharpen-saved">
              <div data-testid="vb-sharpen-judgments-saved"><Note tone="ok">Saved for your teacher: your judgments of version {card.revision}.</Note></div>
              <AnswerPills testId="vb-sharpen-judgments-list" items={[
                ...savedCriteria.map((c) => ({ k: CRITERION_LABEL[c], v: `${VERDICT_WORDS[judgments[c]?.verdict ?? ""] ?? ""}${judgments[c]?.verdict === "met" && judgments[c]?.quote !== undefined ? `: “${sentencesOf(replyText ?? "")[judgments[c]!.quote!] ?? ""}”` : ""}` })),
                ...(reason ? [{ k: "Why", v: REVISION_REASON_LABEL[reason as (typeof REVISION_REASONS)[number]]?.toLowerCase() ?? reason }] : []),
              ]} />
              {/* "recorded, not hidden" is only true once it is saved */}
              {worse && previous && (
                <div data-testid="vb-sharpen-worse">
                  <Note tone="warn">This version missed a check. That is recorded, not hidden. You can go back to version {previous.revision} (a new version with its job; nothing is deleted), or change the task and test again.</Note>
                  <button type="button" className="hb-btn" disabled={cardSave.busy} onClick={() => void rollBack()} data-testid="vb-sharpen-rollback">Go back to version {previous.revision}</button>
                </div>
              )}
              {cardSave.note && <div data-testid="vb-sharpen-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
              <button type="button" className="vb-pill-undo" onClick={() => { setRewriting(false); setScreen("job"); }} data-testid="vb-sharpen-again">Change the task and test again</button>
            </StepCard>
          )}
        </>
      )}
    </BuddyFrame>
  );
}
