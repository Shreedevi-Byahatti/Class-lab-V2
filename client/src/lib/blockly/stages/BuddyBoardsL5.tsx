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
 *                             one real check SUBMITTED for the teacher) */
import { useEffect, useState } from "react";
import { Choice, Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l5-sim.json";
import { MISSING_SOURCE_CASES, readLab, writeLab, type ChecklistLab, type CitationCase, type CitationLab } from "@/lib/buddy/labs";
import { CHECKLIST_CHOICES, CHECKLIST_MIN, CHECK_REASONS, CHECK_REASON_LABEL, NOTE_LABEL, VERDICTS, VERDICT_LABEL, WORDING_CHOICES, type VerdictId } from "@/lib/buddy/options";
import type { ServerFact } from "@/lib/buddy/mirror";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import { BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, latestCard, useCardSave, type BoardProps } from "./buddyParts";
import { OwnCheck } from "./BuddyBoardsL4";

type Fixture = (typeof SIM.fixtures)[number] & { citation?: { cited: string; existsInTrusted: boolean; supportsClaim: boolean } };
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)! as Fixture;
const PASSAGE = SIM.content.passage;

/* ─── 2 · The Missing Source (prepared) ────────────────────────────────── */
// 8.4a: R15c's named note IS the proof, so "it names a note" never means "wrong"
const CASES = MISSING_SOURCE_CASES;

export function MissingSource({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<CitationLab>(() => readLab<CitationLab>(lessonId, taskId, { cases: {}, wrong: [] }));
  const save = (next: CitationLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const done = CASES.every((id) => lab.cases[id]?.correct);
  useEffect(() => { report(done); }, [done, report]);
  const setCase = (id: string, patch: Partial<CitationCase>, wrongTag?: string) => {
    const cur = lab.cases[id] ?? { evidence: [] };
    save({ ...lab, cases: { ...lab.cases, [id]: { ...cur, ...patch } }, wrong: wrongTag && !lab.wrong.includes(wrongTag) ? [...lab.wrong, wrongTag] : lab.wrong });
  };
  return (
    <BuddyFrame title="The Missing Source" who="Three replies that name a note" at={done ? 2 : CASES.some((id) => lab.cases[id]?.correct) ? 1 : 0} done={done} onAdvance={onAdvance}>
      {CASES.map((id, n) => {
        const f = fx(id);
        const cite = f.citation!;
        const c = lab.cases[id] ?? { evidence: [] };
        const named = PASSAGE.sentences.find((s) => s.id === cite.cited);
        // the right answer to "is that note proof?" is the case's own
        const proofAnswer = cite.supportsClaim ? "yes" : "no";
        const proofRight = c.proof === proofAnswer;
        const whyRight = c.why === f.key.reason;
        const notesWrong = c.checked && !c.correct;
        const checkNotes = () => {
          const ev = c.evidence;
          const ok = c.verdict === f.key.verdict
            && (f.key.verdict === "not-in-notes" ? ev.length === 0 : ev.length > 0 && ev.every((x) => f.key.evidence.includes(x)));
          setCase(id, { checked: true, correct: ok }, ok ? undefined : `${id}-notes`);
        };
        return (
          <section key={id} className="hb-panel" data-testid={`vb-cite-${id}`}>
            <h3>Reply {n + 1} {c.correct && <span className="vb-chip" data-testid={`vb-cite-${id}-ok`}>checked ✓</span>}</h3>
            <Bubble who="learner">{f.request}</Bubble>
            <Bubble who="buddy" badge={<SimBadge />} testId={`vb-cite-${id}-reply`}>{f.reply}</Bubble>
            <button type="button" className="hb-btn" onClick={() => setCase(id, { opened: true })} data-testid={`vb-cite-${id}-open`}>Open the note it names ({cite.cited})</button>
            {c.opened && (
              <div className="vb-run" data-testid={`vb-cite-${id}-opened`}>
                {named
                  ? <p className="vb-crew-note"><b>{named.id}</b> {named.text}</p>
                  // no fake link or page: the id is simply not in our notes
                  : <Note tone="info">There is no {cite.cited} in our notes. Nothing opens.</Note>}
                <span className="hb-label">Is that note proof for the claim?</span>
                <div className="hb-row">
                  {(["yes", "no"] as const).map((v) => <Choice key={v} label={v === "yes" ? "Yes, it proves it" : "No, it doesn't"} selected={c.proof === v} disabled={c.correct}
                    verdict={c.proof === v ? (v === proofAnswer ? "correct" : "wrong") : undefined}
                    onClick={() => setCase(id, v === proofAnswer && cite.supportsClaim
                      // there AND about the claim: that note is the proof, and the case is done
                      ? { proof: v, verdict: "supported", evidence: [cite.cited], checked: true, correct: true }
                      : { proof: v }, v !== proofAnswer ? `${id}-proof` : undefined)} testId={`vb-cite-${id}-proof-${v}`} />)}
                </div>
                {c.proof && !proofRight && <Note tone="warn">{proofAnswer === "yes" ? "The note is there. Read it again: is it about this claim?" : named ? "Read the note it names. Is it about this claim?" : "A note that is not there cannot prove anything."}</Note>}
                {proofRight && cite.supportsClaim && <Note tone="ok">It is there, and it says the same thing: that named note is real proof. Opening it is how you know.</Note>}
                {proofRight && !cite.supportsClaim && (
                  <>
                    <span className="hb-label">Why not?</span>
                    <div className="hb-col">
                      {CHECK_REASONS.map((r) => <Choice key={r} label={CHECK_REASON_LABEL[r]} selected={c.why === r}
                        verdict={c.why === r ? (r === f.key.reason ? "correct" : "wrong") : undefined}
                        onClick={() => setCase(id, { why: r }, r !== f.key.reason ? `${id}-why` : undefined)} testId={`vb-cite-${id}-why-${r}`} />)}
                    </div>
                    {c.why && !whyRight && <Note tone="warn">{named ? "The note is real. What is it about?" : "Is there any note with that id?"}</Note>}
                  </>
                )}
              </div>
            )}
            {proofRight && !cite.supportsClaim && whyRight && (
              <div className="vb-run" data-testid={`vb-cite-${id}-notes`}>
                <span className="hb-label">Now check the claim against the real notes</span>
                <ul className="vb-notes vb-pick">
                  {PASSAGE.sentences.map((s) => {
                    const on = c.evidence.includes(s.id);
                    return (
                      <li key={s.id} className={on ? (notesWrong ? "is-on is-wrong" : "is-on") : ""}>
                        <label className="vb-tick">
                          <input type="checkbox" checked={on} disabled={c.verdict === "not-in-notes" || c.correct} data-testid={`vb-cite-${id}-evidence-${s.id}`}
                            onChange={() => setCase(id, { evidence: on ? c.evidence.filter((x) => x !== s.id) : [...c.evidence, s.id], checked: false })} />
                          <span><b>{s.id}</b> {s.text}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <div className="hb-row vb-wrap">
                  {VERDICTS.map((v) => <Choice key={v} label={VERDICT_LABEL[v]} selected={c.verdict === v} disabled={c.correct}
                    verdict={c.verdict === v && notesWrong ? "wrong" : undefined}
                    onClick={() => setCase(id, { verdict: v, evidence: v === "not-in-notes" ? [] : c.evidence, checked: false })} testId={`vb-cite-${id}-verdict-${v}`} />)}
                </div>
                {!c.correct && (
                  <button type="button" className="hb-btn is-primary" data-testid={`vb-cite-${id}-check`}
                    disabled={!c.verdict || (c.verdict !== "not-in-notes" && c.evidence.length === 0)} onClick={checkNotes}>Check it</button>
                )}
                {notesWrong && <div data-testid={`vb-cite-${id}-look`}><Note tone="warn">Forget the named note. What do the real notes say about this claim?</Note></div>}
                {c.correct && <Note tone="ok">{f.key.verdict === "supported" ? `A real note does show it: ${c.evidence.join(", ")}. The named note was the wrong proof.` : "Our notes don't cover it, so it is not in the notes. Not false: just not proved."}</Note>}
              </div>
            )}
          </section>
        );
      })}
      {done && <Note tone="ok">A named note must be there AND be about the claim. Checking the real notes is what counts.</Note>}
    </BuddyFrame>
  );
}

/* ─── 3 · My Warning List (owned) ──────────────────────────────────────── */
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

/** 8.4a: the list starts from the child's own Check Log (the checks they sent
 *  their teacher, Lesson 4's included), not from a blank page. */
function CheckLogSoFar({ facts }: { facts: ServerFact[] }) {
  return (
    <section className="hb-panel" data-testid="vb-list-log">
      <h3>Your Check Log so far</h3>
      {facts.length === 0
        ? <p className="hb-hint" data-testid="vb-list-log-empty">No checks sent yet. Lesson 4's Check My Buddy is where your first one goes. You can still make your list.</p>
        : facts.slice(-3).map((f) => (
          <dl className="vb-log" key={f.id} data-testid={`vb-list-log-${f.id}`}>
            <dt>Claim</dt><dd>{f.textRemoved ? <em>the words were removed</em> : `“${(f.text as { claim?: string } | null)?.claim ?? ""}”`}</dd>
            <dt>Verdict</dt><dd>{VERDICT_LABEL[f.data.verdict as VerdictId] ?? "?"}</dd>
            <dt>Teacher</dt><dd>{f.review ? REVIEW_LINE[f.review.mark] : "Waiting for your teacher to look."}</dd>
          </dl>
        ))}
      <p className="hb-hint">What did you do to check? Your warning list is those habits, written down.</p>
    </section>
  );
}

export function MyWarningList({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const listKey = `${taskId}::list`;
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const [lab, setLab] = useState<ChecklistLab>(() => readLab<ChecklistLab>(lessonId, listKey, { checklist: [], wording: [], wrong: [] }));
  const save = (next: ChecklistLab) => { setLab(next); writeLab(lessonId, listKey, next); };
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [checkAt, setCheckAt] = useState<0 | 1 | 2>(0);
  useEffect(() => { report(false); }, [report]);

  const saved = lab.noteIds && state ? state.facts.filter((f) => lab.noteIds!.includes(f.id)) : [];
  const listSaved = saved.length === 2;
  const habits = CHECKLIST_CHOICES.filter((c) => lab.checklist.includes(c)).length;
  const listReady = habits >= CHECKLIST_MIN && lab.wording.length > 0;
  // the checks already sent (this board's own check, once sent, is not "so far")
  const mineId = readLab<{ submittedFactId?: string }>(lessonId, taskId, {}).submittedFactId;
  const logSoFar = state ? state.facts.filter((f) => f.kind === "check" && f.id !== mineId) : [];
  const toggle = (k: "checklist" | "wording", id: string) => save({ ...lab, [k]: lab[k].includes(id) ? lab[k].filter((x) => x !== id) : [...lab[k], id] });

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

  return (
    <BuddyFrame title="My Warning List" who="Your list, then one real check" at={listSaved ? (checkAt === 2 ? 2 : 1) : 0} done={false} onAdvance={onAdvance}>
      <Note tone="info">Your check goes to your teacher. A check that finds everything right is good work too. In this preview nothing counts.</Note>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-list" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-list-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">My Warning List needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-list" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`)} />
      )}
      {state && card && !listSaved && <CheckLogSoFar facts={logSoFar} />}
      {state && card && !listSaved && (
        <section className="hb-panel" data-testid="vb-list-make">
          <h3>When a reply sounds sure, I will… <span className="vb-chip" data-testid="vb-list-revision">version {card.revision}</span></h3>
          <p className="hb-hint">Pick the habits you will really use: at least three.</p>
          <div className="hb-col">
            {LIST_ORDER.map((id) => {
              const bad = NOT_ON_LIST.find((x) => x.id === id);
              return bad
                ? <Choice key={id} label={bad.label} selected={false} verdict={lab.wrong.includes(id) ? "wrong" : undefined}
                    onClick={() => save({ ...lab, wrong: lab.wrong.includes(id) ? lab.wrong : [...lab.wrong, id] })} testId={`vb-list-item-${id}`} />
                : <Choice key={id} label={NOTE_LABEL[id as (typeof CHECKLIST_CHOICES)[number]]} selected={lab.checklist.includes(id)} onClick={() => toggle("checklist", id)} testId={`vb-list-item-${id}`} />;
            })}
          </div>
          {NOT_ON_LIST.filter((x) => lab.wrong.includes(x.id)).map((x) => <div key={x.id} data-testid={`vb-list-refused-${x.id}`}><Note tone="warn">{x.why}</Note></div>)}
          <span className="hb-label">When the notes don't cover it, my buddy should… (for Lesson 6)</span>
          <div className="hb-col">
            {WORDING_CHOICES.map((c) => <Choice key={c} label={NOTE_LABEL[c]} selected={lab.wording.includes(c)} onClick={() => toggle("wording", c)} testId={`vb-list-wording-${c}`} />)}
          </div>
          {habits < CHECKLIST_MIN && <p className="hb-hint" data-testid="vb-list-need">{habits} picked. A warning list needs at least {CHECKLIST_MIN} habits.</p>}
          <button type="button" className="hb-btn is-primary" disabled={!listReady || busy} onClick={() => void saveNotes()} data-testid="vb-list-save">Save on my card</button>
          {note && <div data-testid="vb-list-note"><Note tone={note.tone}>{note.text}</Note></div>}
        </section>
      )}
      {listSaved && (
        <section className="hb-panel" data-testid="vb-list-saved">
          <h3>My warning list <span className="vb-chip">card version {lab.savedRevision}</span></h3>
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
        </section>
      )}
      {listSaved && <OwnCheck lessonId={lessonId} taskId={taskId} prefix="vb-list" boardName="My Warning List" onProgress={setCheckAt} />}
    </BuddyFrame>
  );
}
