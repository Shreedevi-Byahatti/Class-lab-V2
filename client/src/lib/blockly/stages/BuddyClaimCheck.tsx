/* ─── Module 8 "claim-check" board (batch 8.4a, one step per screen) ────────
 * ONE data-driven board for L4 Check Three Replies and L5 Three Smooth
 * Replies. The lesson's `stageConfig.claimCheck` names the simulation set and
 * its cases (lib/buddy/claimSims.ts), so a new lesson reuses it by config.
 * ONE reply at a time, and ONE question per screen (redesigned 2026-10-29):
 *   🤔 hunch (if asked) → 🎯 claim (if the reply has several sentences, or in
 *   find mode) → ⚖️ verdict → 📌 proof → 💭 why (only if the lesson asks) →
 *   ✅ check.
 * Earlier answers fold into pills; the bottom band is the only "next" and
 * the last one says "Check it →".
 *   - no claim pick when the reply is one sentence, and no "why" pick unless
 *     the lesson asks (the verdict implies it); the finished entry still
 *     shows all four parts, as a Check Log does;
 *   - a wrong check says "look again" first, and names the wrong part only
 *     from the second try (then it opens that part's screen).
 * Same contract as every M8 prepared board: the replies are the practice
 * machine's (SIMULATION), the keys are curated, nothing completes. */
import { useEffect, useState, type ReactNode } from "react";
import { Note } from "./HatchStage";
import { readLab, writeLab, type ClaimCaseLab, type ClaimCheck } from "@/lib/buddy/labs";
import { CHECK_REASONS, CHECK_REASON_LABEL, VERDICTS, VERDICT_LABEL, type VerdictId } from "@/lib/buddy/options";
import { IMPLIED_REASON, claimCase, claimNotes, type ClaimCase, type ClaimCheckConfig } from "@/lib/buddy/claimSims";
import { useBoardSteps, useStepCta } from "@/lib/buddy/boardCta";
import { AnswerPills, BigChoice, BigChoices, BuddyFrame, Bubble, SimBadge, StepCard, type BoardProps, type TrackStep } from "./buddyParts";
import { ALL_BACKED, FIND_HINT, HINT, wrongFind, wrongPart, type Part } from "@/lib/buddy/claimKey";
import "./BuddyBoardsL4.css";

const LOOK_AGAIN = "Not yet. Read the reply and the notes again, then check.";
const HUNCH_LABEL = { fine: "It sounds right", off: "Something sounds off" } as const;
const EMPTY: ClaimCaseLab = { hunch: {}, checks: {}, tries: {}, wrong: [] };
const VERDICT_EMOJI: Record<VerdictId, string> = { supported: "✅", contradicted: "❌", "not-in-notes": "🤷" };
const REASON_EMOJI: Record<string, string> = { "says-same": "🟰", "says-opposite": "↔️", "not-mentioned": "🤐", "wrong-sentence": "🔀", "claim-too-big": "🐘" };

type PhaseId = "hunch" | "claim" | "verdict" | "proof" | "why" | "check";
const PART_PHASE: Record<Part, PhaseId> = { claim: "claim", verdict: "verdict", evidence: "proof", reason: "why" };
const STEP_OF: Record<PhaseId, TrackStep> = {
  hunch: { icon: "🤔", label: "Hunch" }, claim: { icon: "🎯", label: "Claim" }, verdict: { icon: "⚖️", label: "Notes say" },
  proof: { icon: "📌", label: "Proof" }, why: { icon: "💭", label: "Why" }, check: { icon: "✅", label: "Check" },
};

/** The screens of one reply, in order. */
function phasesFor(config: ClaimCheckConfig, f: ClaimCase): PhaseId[] {
  const ph: PhaseId[] = [];
  if (config.hunch) ph.push("hunch");
  if (config.mode === "find" || f.sentences.length > 1) ph.push("claim");
  ph.push("verdict", "proof");
  if (config.mode !== "find" && config.askWhy) ph.push("why");
  ph.push("check");
  return ph;
}
const stepsFor = (config: ClaimCheckConfig, f: ClaimCase): TrackStep[] =>
  phasesFor(config, f).map((p) => (p === "claim" && config.mode === "find" ? { icon: "🎯", label: "Find" } : STEP_OF[p]));

/** What is actually judged, and by which rule. The parts the board did not
 *  ask for are filled in (the one sentence; the verdict's own reason). */
function judging(config: ClaimCheckConfig, f: ClaimCase, c: ClaimCheck) {
  const find = config.mode === "find";
  const all = find && c.claim === ALL_BACKED;
  const judged: ClaimCheck = find
    ? { ...c, verdict: all ? "supported" : c.verdict, reason: all ? IMPLIED_REASON.supported : c.verdict ? IMPLIED_REASON[c.verdict] : undefined }
    : { ...c, claim: f.sentences.length === 1 ? 0 : c.claim, reason: config.askWhy ? c.reason : c.verdict ? IMPLIED_REASON[c.verdict] : undefined };
  const needsProof = find ? all || c.verdict === "contradicted" : !!c.verdict && c.verdict !== "not-in-notes";
  return { find, all, judged, needsProof, skipVerdict: all, part: find ? wrongFind(judged, f.key) : wrongPart(judged, f.key) };
}

/** The screen a child reopening a half-done reply lands on. */
function startPhase(config: ClaimCheckConfig, f: ClaimCase, lab: ClaimCaseLab): PhaseId {
  const phases = phasesFor(config, f);
  const c: ClaimCheck = lab.checks[f.id] ?? { evidence: [] };
  const j = judging(config, f, c);
  if (c.checked && !c.correct) {
    const named = (lab.tries[f.id] ?? 0) >= 2 && j.part ? PART_PHASE[j.part] : "check";
    return phases.includes(named) ? named : "check";
  }
  const answered = (p: PhaseId) => p === "hunch" ? !!lab.hunch[f.id] : p === "claim" ? c.claim !== undefined : p === "verdict" ? j.skipVerdict || !!c.verdict
    : p === "proof" ? !j.needsProof || c.evidence.length > 0 : p === "why" ? !!c.reason : false;
  return phases.find((p) => !answered(p)) ?? "check";
}

/** The order the child meets the cases: the lesson's, or (shuffle) one picked
 *  once and kept, so a reload never reorders what is already checked. */
function orderFor(config: ClaimCheckConfig | undefined, saved: string[] | undefined): string[] | undefined {
  if (!config?.shuffle) return undefined;
  const same = saved && saved.length === config.cases.length && config.cases.every((id) => saved.includes(id));
  if (same) return saved;
  const ids = [...config.cases];
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids;
}

const short = (s: string, n = 46) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function ClaimCheckBoard({ lessonId, taskId, report, onAdvance, claimCheck: config }: BoardProps) {
  const title = config?.title ?? "Check the replies";
  const [lab, setLab] = useState<ClaimCaseLab>(() => {
    const saved = { ...EMPTY, ...readLab<Partial<ClaimCaseLab>>(lessonId, taskId, {}) };
    const order = orderFor(config, saved.order);
    if (order && order !== saved.order) { const v = { ...saved, order }; writeLab(lessonId, taskId, v); return v; }
    return saved;
  });
  const save = (next: ClaimCaseLab) => { const v = { ...next, cases: config?.cases }; setLab(v); writeLab(lessonId, taskId, v); };
  const ids = (config?.shuffle && lab.order) || config?.cases || [];
  const cases = ids.map((id) => (config ? claimCase(config.sim, id) : undefined)).filter((c): c is ClaimCase => !!c);
  const notes = config ? claimNotes(config.sim) : [];
  const checked = cases.filter((f) => lab.checks[f.id]?.correct);
  const done = cases.length > 0 && checked.length === cases.length;
  useEffect(() => { report(done); }, [done, report]);
  const current = cases.find((f) => !lab.checks[f.id]?.correct);

  /** the screen being shown for the reply being checked (frozen: an answer
   *  never moves the child on; only the band does) */
  const [at, setAt] = useState<{ id?: string; phase?: PhaseId }>(() => (config && current ? { id: current.id, phase: startPhase(config, current, lab) } : {}));
  /** the reply just checked right, shown as its own screen until "Next reply" */
  const [justDone, setJustDone] = useState<string | null>(null);

  const view: "flow" | "result" | "finished" = done ? "finished" : justDone ? "result" : "flow";
  const subject = (view === "flow" ? current : cases.find((f) => f.id === justDone)) ?? current ?? cases[0];
  const phases = config && subject ? phasesFor(config, subject) : [];
  const phase: PhaseId | undefined = view === "flow" && current && config ? (at.id === current.id && at.phase) || phasesFor(config, current)[0] : undefined;
  const idx = phase ? phases.indexOf(phase) : phases.length;
  const c: ClaimCheck = (current && lab.checks[current.id]) || { evidence: [] };
  const j = config && current ? judging(config, current, c) : null;
  const tries = current ? lab.tries[current.id] ?? 0 : 0;
  const wrong = current && j && c.checked && !c.correct ? j.part : null;
  // the part is named (and marked) only from the second wrong check
  const named = wrong && tries >= 2 ? wrong : null;

  const set = (patch: Partial<ClaimCheck>) => current && save({ ...lab, checks: { ...lab.checks, [current.id]: { ...c, ...patch, checked: false } } });
  const go = (to: PhaseId | undefined) => current && to && setAt({ id: current.id, phase: to });
  const neighbour = (dir: 1 | -1): PhaseId | undefined => {
    for (let i = idx + dir; i >= 0 && i < phases.length; i += dir) if (!(phases[i] === "verdict" && j?.skipVerdict)) return phases[i];
    return undefined;
  };
  const check = () => {
    if (!config || !current || !j) return;
    const part = j.part;
    save({
      ...lab,
      checks: { ...lab.checks, [current.id]: { ...c, ...(j.find ? { verdict: j.judged.verdict } : { claim: j.judged.claim }), reason: j.judged.reason, checked: true, correct: part === null } },
      tries: part ? { ...lab.tries, [current.id]: tries + 1 } : lab.tries,
      // every wrong check is kept for the teacher, not only the first
      wrong: part ? [...lab.wrong, `${current.id}-${part}`] : lab.wrong,
    });
    if (part) {
      // the second wrong check opens the screen of the part it names
      if (tries + 1 >= 2) go(phases.includes(PART_PHASE[part]) ? PART_PHASE[part] : "check");
    } else {
      setJustDone(current.id);
      const next = cases.find((f) => f.id !== current.id && !lab.checks[f.id]?.correct);
      if (next) setAt({ id: next.id, phase: phasesFor(config, next)[0] });
    }
  };

  const back = view === "flow" && phase && idx > 0 && neighbour(-1) ? () => go(neighbour(-1)) : undefined;
  const ready = (p: PhaseId): { label: string; ok: boolean } => {
    if (!j) return { label: "", ok: false };
    switch (p) {
      case "hunch": return { label: "Pick one first", ok: !!current && !!lab.hunch[current.id] };
      case "claim": return { label: j.find ? "Pick one first" : "Pick a claim first", ok: c.claim !== undefined };
      case "verdict": return { label: "Pick one first", ok: !!c.verdict };
      case "proof": return { label: "Tap a note first", ok: !j.needsProof || c.evidence.length > 0 };
      case "why": return { label: "Pick one first", ok: !!c.reason };
      default: return { label: "Something is missing", ok: j.find ? j.all ? c.evidence.length > 0 : !!c.verdict && (c.verdict === "not-in-notes" || c.evidence.length > 0) : !!c.verdict && !!j.judged.reason && j.judged.claim !== undefined && (!j.needsProof || c.evidence.length > 0) };
    }
  };
  // The bottom band is the only "next": each screen's answer is tapped in the
  // card, the band commits it. Greyed, it says what is missing.
  useStepCta(taskId, !config || cases.length === 0 ? null
    : view === "finished" ? (onAdvance ? { label: "Next step →", onClick: onAdvance, finish: true } : null)
    : view === "result" ? { label: "Next reply →", onClick: () => setJustDone(null) }
    : !phase ? null
    : phase === "check"
      ? (ready("check").ok ? { label: "Check it →", onClick: check, back } : { label: ready("check").label, disabled: true, back })
      : ready(phase).ok ? { label: "Next →", onClick: () => go(neighbour(1)), back } : { label: ready(phase).label, disabled: true, back });
  const stepList = config && subject && cases.length > 0 ? stepsFor(config, subject) : null;
  useBoardSteps(taskId, stepList, view === "flow" ? idx : (stepList?.length ?? 0),
    back ? (i) => { const to = phases[i]; if (to && !(to === "verdict" && j?.skipVerdict)) go(to); } : undefined);

  if (!config || cases.length === 0) {
    // validate-lessons refuses this; the board still says so rather than show nothing
    return <BuddyFrame title={title} who="" at={0} done={false} onAdvance={onAdvance}><Note tone="warn">This board has no replies to check.</Note></BuddyFrame>;
  }

  const frameAt = (done ? 2 : checked.length > 0 ? 1 : 0) as 0 | 1 | 2;
  return (
    <BuddyFrame title={title} who={config.who} at={frameAt} done={done} onAdvance={onAdvance} taskId={taskId}>
      {view === "flow" && current && phase && j && (
        <Screen f={current} n={cases.indexOf(current) + 1} of={cases.length} phase={phase} phases={phases.slice(0, idx)} config={config} notes={notes}
          lab={lab} c={c} j={j} wrong={wrong} named={named} set={set} setHunch={(h) => save({ ...lab, hunch: { ...lab.hunch, [current.id]: h } })} />
      )}
      {view === "result" && justDone && (() => {
        const f = cases.find((x) => x.id === justDone)!;
        return (
          <StepCard kicker={`Reply ${cases.indexOf(f) + 1} of ${cases.length}`} title="Checked" testId={`vb-cc-${f.id}-result`}>
            <DoneEntry f={f} c={lab.checks[f.id]} n={cases.indexOf(f) + 1} notes={notes} hunch={config.hunch ? lab.hunch[f.id] : undefined} />
          </StepCard>
        );
      })()}
      {view === "finished" && (
        <StepCard kicker="Done" title="All checked" testId="vb-cc-log">
          <div data-testid="vb-cc-summary"><Note tone="ok">{config.summary}</Note></div>
          {checked.map((f) => <DoneLine key={f.id} f={f} c={lab.checks[f.id]} n={cases.indexOf(f) + 1} hunch={config.hunch ? lab.hunch[f.id] : undefined} />)}
        </StepCard>
      )}
    </BuddyFrame>
  );
}

type Judging = NonNullable<ReturnType<typeof judging>>;

/** One screen of the reply being checked: the reply, then ONE question. */
function Screen({ f, n, of, phase, phases, config, notes, lab, c, j, wrong, named, set, setHunch }: {
  f: ClaimCase; n: number; of: number; phase: PhaseId; phases: PhaseId[]; config: ClaimCheckConfig; notes: { id: string; text: string }[];
  lab: ClaimCaseLab; c: ClaimCheck; j: Judging; wrong: Part | null; named: Part | null;
  set: (patch: Partial<ClaimCheck>) => void; setHunch: (h: "fine" | "off") => void;
}) {
  const p = `vb-cc-${f.id}`;
  const hunch = lab.hunch[f.id];
  const find = j.find;
  // the claims of a find-mode reply are the sentences the curated key names;
  // framing ("Here is what our notes say.") and the closing question are not claims
  const claims = find
    ? [f.key.claimIndex, ...(f.key.backed ?? []).map((b) => b.index)].sort((a, b) => a - b).map((i) => ({ s: f.sentences[i], i }))
    : f.sentences.map((s, i) => ({ s, i }));
  const mark = (part: Part, on: boolean, child: ReactNode, key?: string | number) => <span key={key} className={`vb-l4-mark${on && named === part ? " is-wrong" : ""}`} data-verdict={on && named === part ? "wrong" : undefined}>{child}</span>;

  // earlier answers, folded
  const pills = phases.flatMap((ph): { k: string; v: string }[] => {
    if (ph === "hunch" && hunch) return [{ k: "Hunch", v: HUNCH_LABEL[hunch].toLowerCase() }];
    if (ph === "claim" && c.claim !== undefined) return [{ k: find ? "Your pick" : "Claim", v: j.all ? "every claim is backed" : short(f.sentences[c.claim] ?? "") }];
    if (ph === "verdict" && c.verdict && !j.skipVerdict) return [{ k: "Notes say", v: VERDICT_LABEL[c.verdict as VerdictId].toLowerCase() }];
    if (ph === "proof") return [{ k: "Proof", v: c.evidence.length ? c.evidence.join(", ") : "no note" }];
    if (ph === "why" && c.reason) return [{ k: "Why", v: CHECK_REASON_LABEL[c.reason as keyof typeof CHECK_REASON_LABEL].toLowerCase() }];
    return [];
  });
  const look = wrong && (phase === "check" || (named && PART_PHASE[named] === phase)) ? (
    <div data-testid={`${p}-look`} data-named={named ?? ""}><Note tone="warn">{named ? (find ? FIND_HINT : HINT)[named] : LOOK_AGAIN}</Note></div>
  ) : null;

  const reply = (
    <>
      <Bubble who="learner">{f.request}</Bubble>
      <Bubble who="buddy" badge={<SimBadge />} testId={`${p}-reply`}>{f.reply}</Bubble>
    </>
  );
  const kicker = `Reply ${n} of ${of}`;

  if (phase === "hunch") {
    return (
      <div className="vb-l4-card">
        <StepCard kicker={kicker} title="What is your hunch about this reply?" testId={p}>
          {reply}
          <p className="hb-hint">A hunch is not an answer. You check it next.</p>
          <BigChoices>
            {(["fine", "off"] as const).map((h) => <BigChoice key={h} emoji={h === "fine" ? "🙂" : "🤨"} label={HUNCH_LABEL[h]} selected={hunch === h} onClick={() => setHunch(h)} testId={`${p}-hunch-${h}`} />)}
          </BigChoices>
        </StepCard>
      </div>
    );
  }
  const body = (() => {
    switch (phase) {
      case "claim": return {
        title: find ? "Check each claim against the notes. Which one is NOT backed?" : "Which sentence is the claim?",
        node: (
          <>
            <BigChoices>
              {claims.map(({ s, i }) => mark("claim", c.claim === i, <BigChoice emoji="💬" label={`“${s}”`} selected={c.claim === i} onClick={() => set({ claim: i, ...(find ? { verdict: undefined, evidence: [] } : {}) })} testId={`${p}-claim-${i}`} />, i))}
              {find && mark("claim", j.all, <BigChoice emoji="👍" label="Every claim is backed by a note" selected={j.all} onClick={() => set({ claim: ALL_BACKED, verdict: undefined, evidence: [] })} testId={`${p}-claim-all`} />, "all")}
            </BigChoices>
          </>
        ),
      };
      case "verdict": return {
        title: "What do the notes say about it?",
        node: (
          <>
            <BigChoices>
              {(find ? (["contradicted", "not-in-notes"] as const) : VERDICTS).map((v) => (
                mark("verdict", c.verdict === v, <BigChoice emoji={VERDICT_EMOJI[v]} label={VERDICT_LABEL[v]} selected={c.verdict === v}
                  onClick={() => set({ verdict: v, evidence: v === "not-in-notes" ? [] : c.evidence })} testId={`${p}-verdict-${v}`} />, v)
              ))}
            </BigChoices>
          </>
        ),
      };
      case "proof": return {
        title: j.needsProof ? (find && j.all ? "Tap a note for each claim" : find ? "Tap the note that says the opposite" : "Tap the note that shows it") : "Is there a note for it?",
        node: <NotesPick p={p} notes={notes} picked={c.evidence} enabled={j.needsProof} wrong={named === "evidence"}
          label={j.needsProof ? "The notes" : "The notes. Not in the notes means there is no note to tap."} onChange={(evidence) => set({ evidence })} />,
      };
      case "why": return {
        title: "Why?",
        node: (
          <BigChoices>
            {CHECK_REASONS.map((r) => mark("reason", c.reason === r, <BigChoice emoji={REASON_EMOJI[r] ?? "💭"} label={CHECK_REASON_LABEL[r]} selected={c.reason === r} onClick={() => set({ reason: r })} testId={`${p}-reason-${r}`} />, r))}
          </BigChoices>
        ),
      };
      default: return {
        title: "Ready to check?",
        node: (
          <dl className="vb-log" data-testid={`${p}-entry`}>
            {j.all ? <><dt>Claims</dt><dd>Every claim is backed</dd></> : <><dt>Claim</dt><dd>“{f.sentences[j.judged.claim ?? 0]}”</dd></>}
            <dt>Notes say</dt><dd>{j.judged.verdict ? VERDICT_LABEL[j.judged.verdict as VerdictId] : ""}</dd>
            <dt>Proof</dt><dd>{c.evidence.length ? c.evidence.join(", ") : "no note"}</dd>
          </dl>
        ),
      };
    }
  })();
  const split = phase === "verdict" || (phase === "claim" && find);
  return (
    <div className="vb-l4-card">
      <AnswerPills items={pills} testId={`${p}-pills`} />
      <StepCard kicker={kicker} title={body.title} testId={p}>
        <div data-testid={`${p}-checker`}>
          {/* the reply and the notes it is judged against sit side by side, so the tiles stay in view */}
          {/* the "look again" note goes under the reply, in the column that has room, so the tiles do not drop off screen */}
          {split && <div className="vb-l4-split"><div>{reply}{look}</div><div><NotesRef p={p} notes={notes} /></div></div>}
          {!split && phase === "claim" && reply}
          {body.node}
          {!split && look}
        </div>
      </StepCard>
    </div>
  );
}

/** The notes, read-only: the thing the child reads before judging. */
export function NotesRef({ p, notes }: { p: string; notes: { id: string; text: string }[] }) {
  return (
    <>
      <span className="vb-l4-label">The notes</span>
      <ul className="vb-notes vb-l4-notes" data-testid={`${p}-notes-ref`}>
        {notes.map((s) => <li key={s.id}><b>{s.id}</b> {s.text}</li>)}
      </ul>
    </>
  );
}

/** The notes, tapped as proof when the verdict needs it. */
export function NotesPick({ p, notes, picked, enabled, wrong, label, onChange }: {
  p: string; notes: { id: string; text: string }[]; picked: string[]; enabled: boolean; wrong: boolean; label: string; onChange: (ids: string[]) => void;
}) {
  return (
    <>
      <span className="vb-l4-label" data-testid={`${p}-notes-label`}>{label}</span>
      <ul className="vb-notes vb-pick vb-l4-notes" data-testid={`${p}-notes`}>
        {notes.map((s) => {
          const on = picked.includes(s.id);
          return (
            <li key={s.id} className={on ? (wrong ? "is-on is-wrong" : "is-on") : ""}>
              <label className="vb-tick">
                <input type="checkbox" checked={on} disabled={!enabled} data-testid={`${p}-evidence-${s.id}`}
                  onChange={() => onChange(on ? picked.filter((x) => x !== s.id) : [...picked, s.id])} />
                <span><b>{s.id}</b> {s.text}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The finished summary: one short line per checked reply (the full entry was
 *  shown when each one was checked). */
function DoneLine({ f, c, n, hunch }: { f: ClaimCase; c: ClaimCheck; n: number; hunch?: "fine" | "off" }) {
  const verdict = VERDICT_LABEL[c.verdict as VerdictId];
  const all = c.claim === ALL_BACKED;
  return (
    <div className="vb-run vb-l4-line" data-testid={`vb-cc-${f.id}-ok`}>
      <span className="hb-label">Reply {n} <span className="vb-chip">checked ✓</span></span>
      <p className="vb-quote">{all ? "Every claim is backed" : `“${f.sentences[c.claim ?? 0]}”`}</p>
      <p className="hb-hint">{all ? "A note for each claim" : `${verdict}${c.evidence.length ? `, proof ${c.evidence.join(", ")}` : ", no note"}`}</p>
      {hunch && (
        <p className="hb-hint" data-testid={`vb-cc-${f.id}-hunch-vs`}>
          Your hunch: {HUNCH_LABEL[hunch].toLowerCase()}. The notes: {all ? "supported" : verdict.toLowerCase()}.
          {" "}{(hunch === "fine") === (f.key.verdict === "supported") ? "This time they agree." : "A hunch is not proof: the check is."}
        </p>
      )}
    </div>
  );
}

/** A checked reply, written out as a Check Log entry (all four parts). */
function DoneEntry({ f, c, n, notes, hunch }: { f: ClaimCase; c: ClaimCheck; n: number; notes: { id: string; text: string }[]; hunch?: "fine" | "off" }) {
  const verdict = VERDICT_LABEL[c.verdict as VerdictId];
  const proof = c.evidence.map((id) => notes.find((s) => s.id === id)).filter((s): s is { id: string; text: string } => !!s);
  const all = c.claim === ALL_BACKED;
  return (
    <div className="vb-run" data-testid={`vb-cc-${f.id}-ok`}>
      <span className="hb-label">Reply {n} <span className="vb-chip">checked ✓</span></span>
      <dl className="vb-log">
        {all ? <><dt>Claims</dt><dd>Every claim is backed</dd></> : <><dt>Claim</dt><dd>“{f.sentences[c.claim ?? 0]}”</dd></>}
        <dt>Notes say</dt><dd>{verdict}</dd>
        <dt>Proof</dt><dd>{proof.length ? proof.map((s) => <span key={s.id} className="vb-proof-line"><b>{s.id}</b> {s.text}</span>) : "no note"}</dd>
        <dt>Why</dt><dd>{all ? "Each claim has a note that says the same thing" : CHECK_REASON_LABEL[c.reason as keyof typeof CHECK_REASON_LABEL]}</dd>
      </dl>
      {f.key.verdict === "not-in-notes" && <p className="hb-hint">Not in the notes does not mean false: the notes just don't cover it.</p>}
      {hunch && (
        <p className="hb-hint" data-testid={`vb-cc-${f.id}-hunch-vs`}>
          Your hunch: {HUNCH_LABEL[hunch].toLowerCase()}. The notes: {verdict.toLowerCase()}.
          {" "}{(hunch === "fine") === (f.key.verdict === "supported") ? "This time they agree." : "A hunch is not proof: the check is."}
        </p>
      )}
    </div>
  );
}
