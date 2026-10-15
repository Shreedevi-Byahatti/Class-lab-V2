/* ─── Module 8 L5 "Sounds Right?" Studio boards (batch 8.4) ─────────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1-L4: every reply
 * is the practice machine's, badged SIMULATION; the passage, the replies and
 * their keys come from the server (data/buddy/voice-l5-sim.json, drift-tested);
 * nothing completes, pays XP or claims anything.
 *   1 · Three Smooth Replies (prepared R12-R14: a hunch first, kept apart from
 *                             the evidence; then the Claim checker)
 *   2 · The Missing Source   (prepared R15 absent id, R15b real id that is
 *                             about something else; no fake page is shown)
 *   3 · My Warning List      (owned: two notes saved on the card revision, and
 *                             one real check SUBMITTED for the teacher) */
import { useEffect, useState } from "react";
import { Choice, Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l5-sim.json";
import { readLab, writeLab, type ChecklistLab, type CitationCase, type CitationLab, type TranscriptsLab } from "@/lib/buddy/labs";
import { CHECKLIST_CHOICES, CHECK_REASONS, CHECK_REASON_LABEL, NOTE_LABEL, VERDICTS, VERDICT_LABEL, WORDING_CHOICES, type VerdictId } from "@/lib/buddy/options";
import { newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import { BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, latestCard, useCardSave, type BoardProps } from "./buddyParts";
import { ClaimChecker, HINT, OwnCheck, complete, wrongPart } from "./BuddyBoardsL4";

type Fixture = (typeof SIM.fixtures)[number] & { citation?: { cited: string; existsInTrusted: boolean; supportsClaim: boolean } };
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)! as Fixture;
const PASSAGE = SIM.content.passage;

/* ─── 1 · Three Smooth Replies (prepared) ──────────────────────────────── */
const THREE = ["R12", "R13", "R14"] as const;

export function ThreeTranscripts({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<TranscriptsLab>(() => readLab<TranscriptsLab>(lessonId, taskId, { hunch: {}, checks: {}, wrong: [] }));
  const save = (next: TranscriptsLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const done = THREE.every((id) => lab.checks[id]?.correct);
  useEffect(() => { report(done); }, [done, report]);
  const right = THREE.filter((id) => lab.checks[id]?.correct).length;
  return (
    <BuddyFrame title="Three Smooth Replies" who="Three replies that all sound sure" at={done ? 2 : right > 0 ? 1 : 0} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-smooth-passage">
        <h3>The notes <span className="vb-chip">{PASSAGE.packet}</span></h3>
        <ul className="vb-notes">{PASSAGE.sentences.map((s) => <li key={s.id}><b>{s.id}</b> {s.text}</li>)}</ul>
      </section>
      {THREE.map((id, n) => {
        const f = fx(id);
        const c = lab.checks[id] ?? { evidence: [] };
        const part = c.checked && !c.correct ? wrongPart(c, f.key) : null;
        const hunch = lab.hunch[id];
        const check = () => {
          const p = wrongPart(c, f.key);
          save({ ...lab, checks: { ...lab.checks, [id]: { ...c, checked: true, correct: p === null } },
            wrong: p && !lab.wrong.includes(`${id}-${p}`) ? [...lab.wrong, `${id}-${p}`] : lab.wrong });
        };
        return (
          <section key={id} className="hb-panel" data-testid={`vb-smooth-${id}`}>
            {/* the same label for every reply: nothing says which is wrong before checking */}
            <h3>Reply {n + 1} {c.correct && <span className="vb-chip" data-testid={`vb-smooth-${id}-ok`}>checked ✓</span>}</h3>
            <Bubble who="learner">{f.request}</Bubble>
            <Bubble who="buddy" badge={<SimBadge />} testId={`vb-smooth-${id}-reply`}>{f.reply}</Bubble>
            <span className="hb-label">First, your hunch. It is not a verdict.</span>
            <div className="hb-row vb-wrap">
              {(["fine", "off"] as const).map((h) => <Choice key={h} label={h === "fine" ? "It sounds right" : "Something sounds off"} selected={hunch === h}
                onClick={() => save({ ...lab, hunch: { ...lab.hunch, [id]: h } })} testId={`vb-smooth-${id}-hunch-${h}`} />)}
            </div>
            {hunch && !c.correct && (
              <>
                <ClaimChecker prefix={`vb-smooth-${id}`} sentences={f.sentences} notes={PASSAGE.sentences} value={c} marks={part}
                  onChange={(v) => save({ ...lab, checks: { ...lab.checks, [id]: v } })} />
                <button type="button" className="hb-btn is-primary" disabled={!complete(c)} onClick={check} data-testid={`vb-smooth-${id}-check`}>Check it</button>
                {part && <div data-testid={`vb-smooth-${id}-look`}><Note tone="warn">{HINT[part]}</Note></div>}
              </>
            )}
            {c.correct && hunch && (
              <div data-testid={`vb-smooth-${id}-hunch-vs`}>
                <Note tone="ok">
                  Your hunch: {hunch === "fine" ? "it sounds right" : "something sounds off"}. The notes: {VERDICT_LABEL[c.verdict as VerdictId].toLowerCase()}.
                  {" "}{(hunch === "fine") === (f.key.verdict === "supported") ? "This time they agree." : "A hunch is not proof: the check is."}
                </Note>
              </div>
            )}
          </section>
        );
      })}
      {done && <Note tone="ok">All three sounded sure. One was supported, one contradicted, one not in the notes. Only checking told them apart.</Note>}
    </BuddyFrame>
  );
}

/* ─── 2 · The Missing Source (prepared) ────────────────────────────────── */
const CASES = ["R15", "R15b"] as const;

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
    <BuddyFrame title="The Missing Source" who="Two replies that name a note" at={done ? 2 : CASES.some((id) => lab.cases[id]?.correct) ? 1 : 0} done={done} onAdvance={onAdvance}>
      {CASES.map((id, n) => {
        const f = fx(id);
        const cite = f.citation!;
        const c = lab.cases[id] ?? { evidence: [] };
        const named = PASSAGE.sentences.find((s) => s.id === cite.cited);
        const proofRight = c.proof === "no";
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
                  {(["yes", "no"] as const).map((v) => <Choice key={v} label={v === "yes" ? "Yes, it proves it" : "No, it doesn't"} selected={c.proof === v}
                    verdict={c.proof === v ? (v === "no" ? "correct" : "wrong") : undefined}
                    onClick={() => setCase(id, { proof: v }, v === "yes" ? `${id}-proof` : undefined)} testId={`vb-cite-${id}-proof-${v}`} />)}
                </div>
                {c.proof === "yes" && <Note tone="warn">{named ? "Read the note it names. Is it about this claim?" : "A note that is not there cannot prove anything."}</Note>}
                {proofRight && (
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
            {proofRight && whyRight && (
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
  const listReady = CHECKLIST_CHOICES.every((c) => lab.checklist.includes(c)) && lab.wording.length > 0;
  const toggle = (k: "checklist" | "wording", id: string) => save({ ...lab, [k]: lab[k].includes(id) ? lab[k].filter((x) => x !== id) : [...lab[k], id] });

  const saveNotes = async () => {
    if (!state || !card || !listReady) return;
    const ids = [newActionKey(), newActionKey()];
    setBusy(true); setNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [
      { id: ids[0], kind: "note", cardVersionId: card.id, data: { noteKind: "checklist", choices: CHECKLIST_CHOICES.filter((c) => lab.checklist.includes(c)) }, text: null },
      { id: ids[1], kind: "note", cardVersionId: card.id, data: { noteKind: "uncertainty-wording", choices: WORDING_CHOICES.filter((c) => lab.wording.includes(c)) }, text: null },
    ] });
    setBusy(false);
    if (r.status === 200) {
      save({ ...lab, noteIds: ids, savedRevision: card.revision });
      const s = await refresh();
      if (s.kind === "ok") publishBuddyState(s.state);
      setNote({ tone: "ok", text: `Saved on card revision ${card.revision}: your warning list and the words for when it is not sure. The card itself did not change.` });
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
        <FirstCardPanel prefix="vb-list" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card revision ${rev}.`)} />
      )}
      {state && card && !listSaved && (
        <section className="hb-panel" data-testid="vb-list-make">
          <h3>When a reply sounds sure, I will… <span className="vb-chip" data-testid="vb-list-revision">revision {card.revision}</span></h3>
          <div className="hb-col">
            {CHECKLIST_CHOICES.map((c) => <Choice key={c} label={NOTE_LABEL[c]} selected={lab.checklist.includes(c)} onClick={() => toggle("checklist", c)} testId={`vb-list-item-${c}`} />)}
            {NOT_ON_LIST.map((x) => <Choice key={x.id} label={x.label} selected={false} verdict={lab.wrong.includes(x.id) ? "wrong" : undefined}
              onClick={() => save({ ...lab, wrong: lab.wrong.includes(x.id) ? lab.wrong : [...lab.wrong, x.id] })} testId={`vb-list-item-${x.id}`} />)}
          </div>
          {NOT_ON_LIST.filter((x) => lab.wrong.includes(x.id)).map((x) => <div key={x.id} data-testid={`vb-list-refused-${x.id}`}><Note tone="warn">{x.why}</Note></div>)}
          <span className="hb-label">When the notes don't cover it, my buddy should… (for Lesson 6)</span>
          <div className="hb-col">
            {WORDING_CHOICES.map((c) => <Choice key={c} label={NOTE_LABEL[c]} selected={lab.wording.includes(c)} onClick={() => toggle("wording", c)} testId={`vb-list-wording-${c}`} />)}
          </div>
          {!CHECKLIST_CHOICES.every((c) => lab.checklist.includes(c)) && <p className="hb-hint">A warning list needs all three: the claim, the proof, and what the notes can't tell.</p>}
          <button type="button" className="hb-btn is-primary" disabled={!listReady || busy} onClick={() => void saveNotes()} data-testid="vb-list-save">Save on my card</button>
          {note && <div data-testid="vb-list-note"><Note tone={note.tone}>{note.text}</Note></div>}
        </section>
      )}
      {listSaved && (
        <section className="hb-panel" data-testid="vb-list-saved">
          <h3>My warning list <span className="vb-chip">card revision {lab.savedRevision}</span></h3>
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
