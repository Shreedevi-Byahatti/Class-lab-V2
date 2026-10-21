/* ─── Module 8 "claim-check" board (batch 8.4a) ─────────────────────────────
 * ONE data-driven board for L4 Check Three Replies and L5 Three Smooth
 * Replies. The lesson's `stageConfig.claimCheck` names the simulation set and
 * its cases (lib/buddy/claimSims.ts), so a new lesson reuses it by config.
 * Lighter than the four-part Claim checker it replaces on these steps:
 *   - one reply at a time; the notes are shown once and tapped as proof;
 *   - no claim pick when the reply is one sentence, and no "why" pick unless
 *     the lesson asks (the verdict implies it); the finished entry still
 *     shows all four parts, as a Check Log does;
 *   - a wrong check says "look again" first, and names the wrong part only
 *     from the second try.
 * Same contract as every M8 prepared board: the replies are the practice
 * machine's (SIMULATION), the keys are curated, nothing completes. */
import { useEffect, useRef, useState } from "react";
import { Choice, Note } from "./HatchStage";
import { readLab, writeLab, type ClaimCaseLab, type ClaimCheck } from "@/lib/buddy/labs";
import { CHECK_REASONS, CHECK_REASON_LABEL, VERDICTS, VERDICT_LABEL, type VerdictId } from "@/lib/buddy/options";
import { IMPLIED_REASON, claimCase, claimNotes, type ClaimCase, type ClaimCheckConfig } from "@/lib/buddy/claimSims";
import { BuddyFrame, Bubble, SimBadge, type BoardProps } from "./buddyParts";
import { HINT, wrongPart } from "@/lib/buddy/claimKey";

const LOOK_AGAIN = "Not yet. Read the reply and the notes again, then check.";
const HUNCH_LABEL = { fine: "It sounds right", off: "Something sounds off" } as const;
const EMPTY: ClaimCaseLab = { hunch: {}, checks: {}, tries: {}, wrong: [] };

export function ClaimCheckBoard({ lessonId, taskId, report, onAdvance, claimCheck: config }: BoardProps) {
  const title = config?.title ?? "Check the replies";
  const [lab, setLab] = useState<ClaimCaseLab>(() => ({ ...EMPTY, ...readLab<Partial<ClaimCaseLab>>(lessonId, taskId, {}) }));
  const save = (next: ClaimCaseLab) => { const v = { ...next, cases: config?.cases }; setLab(v); writeLab(lessonId, taskId, v); };
  const cases = (config?.cases ?? []).map((id) => (config ? claimCase(config.sim, id) : undefined)).filter((c): c is ClaimCase => !!c);
  const notes = config ? claimNotes(config.sim) : [];
  const checked = cases.filter((f) => lab.checks[f.id]?.correct);
  const done = cases.length > 0 && checked.length === cases.length;
  useEffect(() => { report(done); }, [done, report]);
  const current = cases.find((f) => !lab.checks[f.id]?.correct);
  // a reply that opens after the last one was checked scrolls into view (not
  // on first load: the board's title stays where the child expects it)
  const firstId = useRef(current?.id);
  const scrollIn = current !== undefined && current.id !== firstId.current;

  if (!config || cases.length === 0) {
    // validate-lessons refuses this; the board still says so rather than show nothing
    return <BuddyFrame title={title} who="" at={0} done={false} onAdvance={onAdvance}><Note tone="warn">This board has no replies to check.</Note></BuddyFrame>;
  }
  return (
    <BuddyFrame title={title} who={config.who} at={done ? 2 : checked.length > 0 ? 1 : 0} done={done} onAdvance={onAdvance}>
      {/* the reply being checked first, so it is always at the top */}
      {current && (
        <CaseCard key={current.id} f={current} n={cases.indexOf(current) + 1} of={cases.length} config={config} notes={notes} lab={lab} save={save} scrollIn={scrollIn} />
      )}
      {done && <div data-testid="vb-cc-summary"><Note tone="ok">{config.summary}</Note></div>}
      {checked.length > 0 && (
        <section className="hb-panel" data-testid="vb-cc-log">
          <h3>Checked</h3>
          {checked.map((f) => <DoneEntry key={f.id} f={f} c={lab.checks[f.id]} n={cases.indexOf(f) + 1} notes={notes} hunch={config.hunch ? lab.hunch[f.id] : undefined} />)}
        </section>
      )}
    </BuddyFrame>
  );
}

function CaseCard({ f, n, of, config, notes, lab, save, scrollIn }: {
  f: ClaimCase; n: number; of: number; config: ClaimCheckConfig; notes: { id: string; text: string }[];
  lab: ClaimCaseLab; save: (next: ClaimCaseLab) => void; scrollIn: boolean;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const lookRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scrollIn) cardRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, [scrollIn]);
  const p = `vb-cc-${f.id}`;
  const oneSentence = f.sentences.length === 1;
  const c: ClaimCheck = lab.checks[f.id] ?? { evidence: [] };
  const hunch = lab.hunch[f.id];
  const tries = lab.tries[f.id] ?? 0;
  // what is actually judged: the parts the board did not ask for are filled
  // in (the one sentence; the verdict's own reason)
  const judged: ClaimCheck = { ...c, claim: oneSentence ? 0 : c.claim, reason: config.askWhy ? c.reason : c.verdict ? IMPLIED_REASON[c.verdict] : undefined };
  const wrong = c.checked && !c.correct ? wrongPart(judged, f.key) : null;
  // the part is named (and marked) only from the second wrong check
  const named = wrong && tries >= 2 ? wrong : null;
  const set = (patch: Partial<ClaimCheck>) => save({ ...lab, checks: { ...lab.checks, [f.id]: { ...c, ...patch, checked: false } } });
  const needsProof = !!c.verdict && c.verdict !== "not-in-notes";
  const ready = judged.claim !== undefined && !!c.verdict && !!judged.reason && (!needsProof || c.evidence.length > 0);
  const check = () => {
    const part = wrongPart(judged, f.key);
    save({
      ...lab,
      checks: { ...lab.checks, [f.id]: { ...c, claim: judged.claim, reason: judged.reason, checked: true, correct: part === null } },
      tries: part ? { ...lab.tries, [f.id]: tries + 1 } : lab.tries,
      // every wrong check is kept for the teacher, not only the first
      wrong: part ? [...lab.wrong, `${f.id}-${part}`] : lab.wrong,
    });
  };
  const open = !config.hunch || !!hunch;
  // the answer to "Check it" sits under a long notes list: bring it into view
  // so the tap is never met with nothing (seen at 1366x768, 8.4a)
  useEffect(() => { if (wrong) lookRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [wrong, tries]);

  return (
    <section className="hb-panel" data-testid={`${p}`} ref={cardRef}>
      {/* the same heading for every reply: nothing says which is wrong before checking */}
      <h3>Reply {n} of {of}</h3>
      <Bubble who="learner">{f.request}</Bubble>
      <Bubble who="buddy" badge={<SimBadge />} testId={`${p}-reply`}>{f.reply}</Bubble>
      {config.hunch && (
        <>
          <span className="hb-label">First, your hunch. It is not a verdict.</span>
          <div className="hb-row vb-wrap">
            {(["fine", "off"] as const).map((h) => <Choice key={h} label={HUNCH_LABEL[h]} selected={hunch === h}
              onClick={() => save({ ...lab, hunch: { ...lab.hunch, [f.id]: h } })} testId={`${p}-hunch-${h}`} />)}
          </div>
        </>
      )}
      {open && (
        <div className="vb-checker" data-testid={`${p}-checker`}>
          {!oneSentence && (
            <>
              <span className="hb-label">Which sentence is the claim?</span>
              <div className="hb-col">
                {f.sentences.map((s, i) => <Choice key={i} label={`“${s}”`} selected={c.claim === i}
                  verdict={c.claim === i && named === "claim" ? "wrong" : undefined}
                  onClick={() => set({ claim: i })} testId={`${p}-claim-${i}`} />)}
              </div>
            </>
          )}
          <span className="hb-label">What do the notes say about it?</span>
          <div className="hb-row vb-wrap">
            {VERDICTS.map((v) => <Choice key={v} label={VERDICT_LABEL[v]} selected={c.verdict === v}
              verdict={c.verdict === v && named === "verdict" ? "wrong" : undefined}
              onClick={() => set({ verdict: v, evidence: v === "not-in-notes" ? [] : c.evidence })} testId={`${p}-verdict-${v}`} />)}
          </div>
          <span className="hb-label" data-testid={`${p}-notes-label`}>
            {c.verdict === "not-in-notes" ? "The notes. Not in the notes means there is no note to tap." : needsProof ? "The notes. Tap the note that shows it." : "The notes"}
          </span>
          <ul className="vb-notes vb-pick" data-testid={`${p}-notes`}>
            {notes.map((s) => {
              const on = c.evidence.includes(s.id);
              return (
                <li key={s.id} className={on ? (named === "evidence" ? "is-on is-wrong" : "is-on") : ""}>
                  <label className="vb-tick">
                    <input type="checkbox" checked={on} disabled={!needsProof} data-testid={`${p}-evidence-${s.id}`}
                      onChange={() => set({ evidence: on ? c.evidence.filter((x) => x !== s.id) : [...c.evidence, s.id] })} />
                    <span><b>{s.id}</b> {s.text}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {config.askWhy && (
            <>
              <span className="hb-label">Why?</span>
              <div className="hb-col">
                {CHECK_REASONS.map((r) => <Choice key={r} label={CHECK_REASON_LABEL[r]} selected={c.reason === r}
                  verdict={c.reason === r && named === "reason" ? "wrong" : undefined}
                  onClick={() => set({ reason: r })} testId={`${p}-reason-${r}`} />)}
              </div>
            </>
          )}
          <button type="button" className="hb-btn is-primary" disabled={!ready} onClick={check} data-testid={`${p}-check`}>Check it</button>
          {wrong && (
            <div data-testid={`${p}-look`} data-named={named ?? ""} ref={lookRef}>
              <Note tone="warn">{named ? HINT[named] : LOOK_AGAIN}</Note>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** A checked reply, written out as a Check Log entry (all four parts). */
function DoneEntry({ f, c, n, notes, hunch }: { f: ClaimCase; c: ClaimCheck; n: number; notes: { id: string; text: string }[]; hunch?: "fine" | "off" }) {
  const verdict = VERDICT_LABEL[c.verdict as VerdictId];
  const proof = c.evidence.map((id) => notes.find((s) => s.id === id)).filter((s): s is { id: string; text: string } => !!s);
  return (
    <div className="vb-run" data-testid={`vb-cc-${f.id}-ok`}>
      <span className="hb-label">Reply {n} <span className="vb-chip">checked ✓</span></span>
      <dl className="vb-log">
        <dt>Claim</dt><dd>“{f.sentences[c.claim ?? 0]}”</dd>
        <dt>Verdict</dt><dd>{verdict}</dd>
        <dt>Proof</dt><dd>{proof.length ? proof.map((s) => <span key={s.id} className="vb-proof-line"><b>{s.id}</b> {s.text}</span>) : "no note"}</dd>
        <dt>Why</dt><dd>{CHECK_REASON_LABEL[c.reason as keyof typeof CHECK_REASON_LABEL]}</dd>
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
