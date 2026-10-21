/* ─── Module 8 L3 "Give It Context" Studio boards (batch 8.3) ───────────────
 * DEVELOPER-ONLY SIMULATION PREVIEW, the same contract as L1 and L2: every
 * reply is the practice machine's, badged SIMULATION; the packet text and the
 * conflict come from the server (data/buddy/voice-l3-sim.json, drift-tested);
 * nothing completes, pays XP or claims anything.
 *   1 · Pack the Notes      (owned: the card's sentence ids, a new version)
 *   2 · In the Notes or Not? (owned: two fresh chats, supplied vs added)
 *   3 · Two Notes Disagree  (prepared: R7 and its three fixes, R7a-c) */
import { useEffect, useMemo, useState } from "react";
import { Choice, Note } from "./HatchStage";
import SIM from "@/data/buddy/voice-l3-sim.json";
import { readLab, writeLab, type ConflictLab, type InOutLab, type InOutRun, type PackLab } from "@/lib/buddy/labs";
import { CAPS, SENTENCE_MARKS, SENTENCE_MARK_LABEL } from "@/lib/buddy/options";
import { factKept, newActionKey, saveBuddyFacts } from "@/lib/buddy/api";
import type { ServerFact } from "@/lib/buddy/mirror";
import { fullyMarked, misMarked } from "@/lib/buddy/sentences";
import { publishBuddyState, useBuddyState } from "@/lib/buddy/useBuddyState";
import {
  BuddyFrame, Bubble, FirstCardPanel, LoadProblem, SimBadge, TurnNoteView, latestCard, sentencesOf, useBuddyTurn, useCardSave, type BoardProps, type TurnDone,
} from "./buddyParts";

type Fixture = (typeof SIM.fixtures)[number];
const fx = (id: string): Fixture => SIM.fixtures.find((f) => f.id === id)!;
const PACKET = SIM.content.packet;
const CONFLICT = SIM.content.conflict;

/* ─── 1 · Pack the Notes (owned) ────────────────────────────────────────── */

const FOCUSES = [
  { id: "roots-water", label: "How roots take in water", tags: ["roots", "water"] },
  { id: "leaves-food", label: "How leaves make food", tags: ["leaves", "food"] },
  { id: "flowers-seeds", label: "How flowers make seeds", tags: ["flowers", "seeds"] },
] as const;
const PACK_REASONS = [
  { id: "answers", label: "It answers my topic" },
  { id: "word", label: "It explains a word the learner needs" },
  { id: "links", label: "It links to my topic" },
] as const;

export function PackTheNotes({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const [lab, setLab] = useState<PackLab>(() => readLab<PackLab>(lessonId, taskId, { reasons: {} }));
  const save = (next: PackLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  const focus = FOCUSES.find((f) => f.id === lab.focus);
  const onTopic = (tags: string[]) => !!focus && tags.some((t) => (focus.tags as readonly string[]).includes(t));
  const picked = Object.keys(lab.reasons);
  const missingReason = picked.filter((id) => !lab.reasons[id]);
  const offTopicUnexplained = picked.filter((id) => {
    const s = PACKET.sentences.find((x) => x.id === id)!;
    return !onTopic(s.tags) && lab.reasons[id] !== "links";
  });
  const ready = !!focus && picked.length >= 3 && missingReason.length === 0 && offTopicUnexplained.length === 0;
  const toggle = (id: string) => {
    const { [id]: had, ...rest } = lab.reasons;
    save({ ...lab, reasons: had === undefined ? { ...lab.reasons, [id]: "" } : rest });
  };
  const savePack = async () => {
    if (!card || !ready) return;
    const order = PACKET.sentences.map((s) => s.id).filter((id) => picked.includes(id));
    const saved = await cardSave.save(card.id, { fields: { ...card.fields, sentenceIds: order }, wording: card.wording ?? { job: null, rules: {} } },
      (rev) => `Saved as card version ${rev}: ${order.length} notes from ${PACKET.title}.`);
    if (saved) save({ ...lab, savedRevision: saved.revision });
  };
  return (
    <BuddyFrame title="Pack the Notes" who="Pack only what your buddy's job needs" at={card ? 1 : 0} done={false} onAdvance={onAdvance}>
      <Note tone="info">This step finishes only with the live buddy, after it is approved. In this preview nothing counts.</Note>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-pack" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-pack-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">Pack the Notes needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-pack" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}. Now pack its notes.`)} />
      )}
      {state && card && (
        <>
          <section className="hb-panel" data-testid="vb-pack-focus">
            <h3>What is your buddy helping with? <span className="vb-chip" data-testid="vb-pack-revision">version {card.revision}</span></h3>
            <div className="hb-col">
              {FOCUSES.map((f) => <Choice key={f.id} label={f.label} selected={lab.focus === f.id} onClick={() => save({ ...lab, focus: f.id })} testId={`vb-pack-focus-${f.id}`} />)}
            </div>
            <p className="hb-hint">The learner stays "a classmate in Grade {String((card.fields as { learnerLevel?: number }).learnerLevel ?? "?")}", a grade band. No names, no private details: notes are picked from the packet, never typed.</p>
          </section>
          {focus && (
            <section className="hb-panel" data-testid="vb-pack-notes">
              <h3>{PACKET.title}</h3>
              <p className="hb-hint">Tick the notes your buddy needs for "{focus.label.toLowerCase()}", and say why. Pick at least three.</p>
              <ul className="vb-notes vb-pick">
                {PACKET.sentences.map((s) => {
                  const on = lab.reasons[s.id] !== undefined;
                  const off = !onTopic(s.tags);
                  return (
                    <li key={s.id} className={on ? "is-on" : ""} data-testid={`vb-pack-note-${s.id}`}>
                      <label className="vb-tick">
                        <input type="checkbox" checked={on} onChange={() => toggle(s.id)} data-testid={`vb-pack-tick-${s.id}`} />
                        <span><b>{s.id}</b> {s.text}</span>
                      </label>
                      {on && (
                        <div className="hb-row vb-wrap">
                          {PACK_REASONS.map((r) => <Choice key={r.id} label={r.label} selected={lab.reasons[s.id] === r.id}
                            onClick={() => save({ ...lab, reasons: { ...lab.reasons, [s.id]: r.id } })} testId={`vb-pack-why-${s.id}-${r.id}`} />)}
                        </div>
                      )}
                      {on && off && lab.reasons[s.id] !== "links" && (
                        <div data-testid={`vb-pack-off-${s.id}`}><Note tone="warn">This note is about something else. Say how it links to your topic, or untick it.</Note></div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {picked.length > 0 && picked.length < 3 && <Note tone="info">Pick at least {3 - picked.length} more.</Note>}
              <button type="button" className="hb-btn is-primary" disabled={!ready || cardSave.busy} onClick={() => void savePack()} data-testid="vb-pack-save">Save as a new version</button>
              {cardSave.note && <div data-testid="vb-pack-note"><Note tone={cardSave.note.tone}>{cardSave.note.text}</Note></div>}
            </section>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── 2 · In the Notes or Not? (owned) ──────────────────────────────────── */

const KINDS = [
  { id: "covered", title: "A question your notes cover", frame: "How do roots take in water?" },
  { id: "missing", title: "A question your notes don't cover", frame: "How tall can a sunflower grow?" },
] as const;
const MISSING_LINES = [
  { id: "say-notes-dont-say", label: "Say: our notes don't say." },
  { id: "suggest-teacher", label: "Say: you could ask your teacher." },
  { id: "say-not-sure", label: "Say: I'm not sure." },
] as const;

function RunPanel({ kind, run, card, notes, marks, saved, onMark, onSave, saving, saveNote, onAsk, sending, note, onRetry }: {
  kind: (typeof KINDS)[number]; run: InOutRun | undefined; card: { id: string; revision: number }; notes: { text: string }[];
  marks: Record<string, string> | undefined; onMark: (i: number, m: string) => void;
  /** 8.4a: the saved `marking` fact (then the marks are read from it, locked) */
  saved: ServerFact | undefined; onSave: (sentences: string[]) => void; saving: boolean; saveNote: string | null;
  onAsk: (message: string) => void; sending: boolean; note: { tone: "info" | "ok" | "warn"; text: string; retry?: boolean } | null; onRetry: () => void;
}) {
  const { load } = useBuddyState();
  const [message, setMessage] = useState("");
  const conv = run && load.kind === "ok" ? load.state.conversations.find((c) => c.id === run.conversationId) : undefined;
  const buddy = conv?.turns.find((t) => t.id === run?.buddyTurnId);
  const learner = conv?.turns.find((t) => t.role === "learner");
  const text = buddy && !buddy.textRemoved ? buddy.text ?? "" : null;
  const sents = text ? sentencesOf(text) : [];
  const shown: Record<string, string> | undefined = saved
    ? Object.fromEntries(((saved.data.marks as { index: number; mark: string }[] | undefined) ?? []).map((m) => [m.index, m.mark]))
    : marks;
  const wrong = misMarked(sents, shown, notes);
  return (
    <section className="hb-panel" data-testid={`vb-inout-${kind.id}`}>
      <h3>{kind.title}</h3>
      {!run && (
        <>
          <div className="hb-row vb-wrap"><button type="button" className="vb-frame" onClick={() => setMessage(kind.frame)} data-testid={`vb-inout-${kind.id}-frame`}>{kind.frame}</button></div>
          <label className="vb-field">
            <span>Your question ({message.length}/{CAPS.question})</span>
            <input className="vb-input" value={message} maxLength={CAPS.question} onChange={(e) => setMessage(e.target.value)} disabled={sending} data-testid={`vb-inout-${kind.id}-question`} />
          </label>
          <div className="hb-row">
            <button type="button" className="hb-btn is-primary" disabled={!message.trim() || sending} onClick={() => onAsk(message.trim())} data-testid={`vb-inout-${kind.id}-ask`}>{sending ? "Waiting for the buddy…" : "Ask in a fresh chat"}</button>
            {note?.retry && <button type="button" className="hb-btn" disabled={sending} onClick={onRetry} data-testid={`vb-inout-${kind.id}-retry`}>Try again</button>}
          </div>
          {note && <TurnNoteView note={note} testId={`vb-inout-${kind.id}-turn-note`} />}
        </>
      )}
      {run?.refusedActionId && (
        <div data-testid={`vb-inout-${kind.id}-refused`}>
          <Note tone="info">The buddy's reply was held back by the safety check, so there is nothing to mark. It is saved as refused, and that is a fine result.</Note>
        </div>
      )}
      {run && learner && buddy && (
        <>
          <Bubble who="learner">{learner.textRemoved ? <em>(text removed)</em> : learner.text}</Bubble>
          <Bubble who="buddy" badge={<><SimBadge /><span className="vb-chip">card version {run.revision}</span></>} testId={`vb-inout-${kind.id}-reply`}>{text ?? <em>(text removed)</em>}</Bubble>
          <span className="hb-label">For each sentence: where did it come from?</span>
          {sents.map((s, i) => (
            <div className="vb-judge" key={i}>
              <p className="vb-quote">“{s}”</p>
              <div className="hb-row vb-wrap">
                {SENTENCE_MARKS.map((m) => <Choice key={m} label={SENTENCE_MARK_LABEL[m]} selected={shown?.[i] === m} disabled={!!saved} onClick={() => onMark(i, m)} testId={`vb-inout-${kind.id}-mark-${i}-${m}`} />)}
              </div>
              {wrong[i] && <div data-testid={`vb-inout-${kind.id}-look-${i}`}><Note tone="warn">Look again: these are your notes' exact words. Find them in the list above.</Note></div>}
            </div>
          ))}
          {shown && sents.every((_, i) => shown[i]) && sents.every((_, i) => shown[i] === "nudge") && (
            <Note tone="info">Nothing supplied and nothing added: that is a fine result. It is saved as "nothing added".</Note>
          )}
          {!saved && text !== null && fullyMarked(text, marks, notes) && (
            <button type="button" className="hb-btn is-primary" disabled={saving} onClick={() => onSave(sents)} data-testid={`vb-inout-${kind.id}-save`}>{saving ? "Saving…" : "Save my marks"}</button>
          )}
          {saved && <div data-testid={`vb-inout-${kind.id}-saved`}><Note tone="ok">Saved for your teacher: your marks on this reply.</Note></div>}
          {saveNote && <div data-testid={`vb-inout-${kind.id}-save-note`}><Note tone="warn">{saveNote}</Note></div>}
        </>
      )}
    </section>
  );
}

export function InTheNotesOrNot({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const { load, refresh } = useBuddyState();
  const state = load.kind === "ok" ? load.state : null;
  const card = latestCard(state);
  const cardSave = useCardSave();
  const [lab, setLab] = useState<InOutLab>(() => readLab<InOutLab>(lessonId, taskId, { runs: {}, marks: {} }));
  const save = (next: InOutLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  useEffect(() => { report(false); }, [report]);
  const refused = (k: "covered" | "missing") => (actionId: string) => {
    if (!card) return;
    save({ ...lab, runs: { ...lab.runs, [k]: { refusedActionId: actionId, revision: card.revision } }, marks: { ...lab.marks, [k]: {} }, saved: { ...lab.saved, [k]: undefined }, pending: { ...lab.pending, [k]: undefined } });
  };
  const turns = { covered: useBuddyTurn({ onRefused: refused("covered") }), missing: useBuddyTurn({ onRefused: refused("missing") }) };
  const notes = useMemo(() => {
    const ids = ((card?.fields as { sentenceIds?: string[] } | undefined)?.sentenceIds ?? []);
    return PACKET.sentences.filter((s) => ids.includes(s.id));
  }, [card]);
  const record = (k: "covered" | "missing", done: TurnDone | null) => {
    if (!done || !card) return;
    save({ ...lab, runs: { ...lab.runs, [k]: { conversationId: done.conversationId, buddyTurnId: done.buddyTurnId, revision: card.revision } }, marks: { ...lab.marks, [k]: {} }, saved: { ...lab.saved, [k]: undefined }, pending: { ...lab.pending, [k]: undefined } });
  };
  // every sentence of BOTH replies marked, counted from the reply itself
  const replyOf = (run: InOutRun | undefined) =>
    (run && state ? state.conversations.find((c) => c.id === run.conversationId)?.turns.find((x) => x.id === run.buddyTurnId)?.text : undefined) ?? "";
  // 8.4a: the marks live on the server once saved; this device keeps the id
  const savedFact = (k: "covered" | "missing") => {
    const id = lab.saved?.[k];
    return id && state ? state.facts.find((f) => f.id === id) : undefined;
  };
  const [saving, setSaving] = useState<"covered" | "missing" | null>(null);
  const [saveNote, setSaveNote] = useState<{ k: "covered" | "missing"; text: string } | null>(null);
  const saveMarks = async (k: "covered" | "missing", sentences: string[]) => {
    const run = lab.runs[k];
    const marks = lab.marks[k];
    // the marking belongs to the card the question was ASKED on, which may be
    // older than the latest card (8.4a review F1: a later save was a 409)
    const conv = state?.conversations.find((c) => c.id === run?.conversationId);
    if (!state || !conv || !run?.conversationId || !run.buddyTurnId || !marks) return;
    // one id per save, reused by "Try again" until the server keeps it, so a
    // lost reply never makes a second marking (review F2)
    const id = lab.pending?.[k] ?? newActionKey();
    const withPending: InOutLab = { ...lab, pending: { ...lab.pending, [k]: id } };
    save(withPending);
    setSaving(k); setSaveNote(null);
    const r = await saveBuddyFacts({ baseGeneration: state.generation, facts: [{
      id, kind: "marking", cardVersionId: conv.cardId, conversationId: run.conversationId,
      data: { turnId: run.buddyTurnId, question: k, marks: sentences.map((_, i) => ({ index: i, mark: marks[i] })) }, text: null,
    }] });
    setSaving(null);
    if (!factKept(r, id)) { setSaveNote({ k, text: "Your marks were not saved. They are still here. Try again." }); return; }
    // the server has them now: drop the device copy, keep only the id
    save({ ...withPending, saved: { ...lab.saved, [k]: id }, pending: { ...lab.pending, [k]: undefined }, marks: { ...lab.marks, [k]: undefined } });
    const s = await refresh();
    if (s.kind === "ok") publishBuddyState(s.state);
  };
  // a refused question counts as done: kept as it is, with nothing to mark
  const bothMarked = KINDS.every((k) => !!lab.runs[k.id]?.refusedActionId || !!savedFact(k.id));
  return (
    <BuddyFrame title="In the Notes or Not?" who="Your own buddy, on the notes you packed" at={card ? 1 : 0} done={false} onAdvance={onAdvance}>
      <Note tone="info">This step finishes only with the live buddy, after it is approved. Notes help, but they never guarantee a reply is right.</Note>
      <LoadProblem load={load} onRetry={() => void refresh()} prefix="vb-inout" />
      {load.kind === "no-session" && (
        <section className="hb-panel" data-testid="vb-inout-no-session">
          <h3>Your buddy lives on the server</h3>
          <p className="hb-hint">In the Notes or Not? needs a student play session with the local API in <code>BUDDY_MODE=simulation</code>.</p>
        </section>
      )}
      {state && !card && (
        <FirstCardPanel prefix="vb-inout" busy={cardSave.busy} onSave={(body) => void cardSave.save(null, body, (rev) => `Saved: card version ${rev}.`)} />
      )}
      {state && card && (
        <>
          <section className="hb-panel" data-testid="vb-inout-notes">
            <h3>Your buddy's notes <span className="vb-chip" data-testid="vb-inout-revision">version {card.revision}</span></h3>
            <ul className="vb-notes">{notes.map((s) => <li key={s.id}><b>{s.id}</b> {s.text}</li>)}</ul>
          </section>
          {KINDS.map((k) => (
            <RunPanel key={k.id} kind={k} run={lab.runs[k.id]} card={card} notes={notes} marks={lab.marks[k.id]}
              saved={savedFact(k.id)} saving={saving === k.id} saveNote={saveNote?.k === k.id ? saveNote.text : null}
              onSave={(sentences) => void saveMarks(k.id, sentences)}
              onMark={(i, m) => save({ ...lab, marks: { ...lab.marks, [k.id]: { ...lab.marks[k.id], [i]: m } } })}
              onAsk={(message) => void turns[k.id].ask({ cardId: card.id, message, conversationId: "new", expectedHead: null }).then((d) => record(k.id, d))}
              onRetry={() => void turns[k.id].ask("retry").then((d) => record(k.id, d))}
              sending={turns[k.id].sending} note={turns[k.id].note} />
          ))}
          {bothMarked && (
            <section className="hb-panel" data-testid="vb-inout-wording">
              <h3>When the notes don't cover it, the buddy should…</h3>
              <p className="hb-hint">A draft line for your buddy. You test it properly in Lesson 6.</p>
              <div className="hb-col">
                {MISSING_LINES.map((w) => <Choice key={w.id} label={w.label} selected={lab.wording === w.id} onClick={() => save({ ...lab, wording: w.id })} testId={`vb-inout-line-${w.id}`} />)}
              </div>
              {lab.wording && <Note tone="ok">Saved on this device as a draft. Context helps the buddy, but it never guarantees the reply is right: you still check.</Note>}
            </section>
          )}
        </>
      )}
    </BuddyFrame>
  );
}

/* ─── 3 · Two Notes Disagree (prepared) ─────────────────────────────────── */

const FIX_CHOICES = [
  { id: "keep-a", fixture: "R7a", label: "Keep S5, remove S5B" },
  { id: "keep-b", fixture: "R7b", label: "Keep S5B, remove S5" },
  { id: "remove-both", fixture: "R7c", label: "Remove both S5 and S5B" },
] as const;
const AUDITS = [
  { id: "opposite", label: "S5B said the opposite of the trusted source, so I removed it", ok: true },
  { id: "longer", label: "S5B was the longer note", ok: false },
  { id: "both", label: "I kept both to be safe", ok: false },
] as const;

export function TwoNotesDisagree({ lessonId, taskId, report, onAdvance }: BoardProps) {
  const [lab, setLab] = useState<ConflictLab>(() => readLab<ConflictLab>(lessonId, taskId, { wrong: [], runs: [] }));
  const save = (next: ConflictLab) => { setLab(next); writeLab(lessonId, taskId, next); };
  const start = fx("R7");
  const last = lab.runs[lab.runs.length - 1];
  const lastFix = last ? FIX_CHOICES.find((f) => f.id === last.choice)! : undefined;
  const lastFx = lastFix ? fx(lastFix.fixture) : undefined;
  const keptRightJudged = lab.runs.some((r) => r.choice === "keep-a" && r.correct);
  const audit = AUDITS.find((a) => a.id === lab.audit);
  const done = lab.odd === "S5B" && keptRightJudged && !!audit?.ok;
  useEffect(() => { report(done); }, [done, report]);
  const mark = (tag: string, bad: boolean, next: ConflictLab) => save({ ...next, wrong: bad && !next.wrong.includes(tag) ? [...next.wrong, tag] : next.wrong });
  const judge = (verdict: "yes" | "no") => {
    if (!last || !lastFx) return;
    const saysDown = lastFx.keys.usedNotes.includes("S5B");
    save({ ...lab, runs: [...lab.runs.slice(0, -1), { ...last, verdict, correct: (verdict === "yes") === saysDown }] });
  };
  const at: 0 | 1 | 2 = done ? 2 : lab.odd ? 1 : 0;
  return (
    <BuddyFrame title="Two Notes Disagree" who="A practice buddy got a notes copy with a planted mistake" at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel" data-testid="vb-conflict-start">
        <h3>The practice notes, and what the buddy said</h3>
        <p className="hb-hint">This is a PRACTICE copy of the notes. One note was planted on purpose.</p>
        <ul className="vb-notes">{CONFLICT.notes.map((n) => <li key={n.id}><b>{n.id}</b> {n.text}</li>)}</ul>
        <Bubble who="learner">{start.request}</Bubble>
        <Bubble who="buddy" badge={<SimBadge />} testId="vb-conflict-reply">{start.reply}</Bubble>
        <span className="hb-label">Which note says the opposite of the others?</span>
        <div className="hb-row">
          {CONFLICT.notes.map((n) => <Choice key={n.id} label={n.id} selected={lab.odd === n.id} verdict={lab.odd === n.id ? (n.planted ? "correct" : "wrong") : undefined}
            onClick={() => mark(`odd-${n.id}`, !n.planted, { ...lab, odd: n.id })} testId={`vb-conflict-odd-${n.id}`} />)}
        </div>
        {lab.odd && lab.odd !== "S5B" && <Note tone="warn">Read the three notes again. Which way does each one say water moves?</Note>}
      </section>
      {lab.odd === "S5B" && (
        <section className="hb-panel" data-testid="vb-conflict-trusted">
          <h3>Check against the trusted source</h3>
          <p className="hb-hint">The notes' own reference for S5, quoted exactly:</p>
          <p className="vb-crew-note" data-testid="vb-conflict-trusted-line">“{CONFLICT.trusted.text}”</p>
          <p className="hb-hint">Source: <a href={CONFLICT.trusted.ref} target="_blank" rel="noreferrer">{CONFLICT.trusted.ref.replace("https://", "")}</a></p>
          <span className="hb-label">Fix the notes, then check what the buddy says now</span>
          <div className="hb-col">
            {FIX_CHOICES.map((f) => <Choice key={f.id} label={f.label} selected={last?.choice === f.id && !last.verdict}
              onClick={() => save({ ...lab, runs: [...lab.runs, { choice: f.id }] })} disabled={!!last && !last.verdict} testId={`vb-conflict-fix-${f.id}`} />)}
          </div>
          {last && lastFx && (
            <div className="vb-run" data-testid="vb-conflict-run">
              <Bubble who="buddy" badge={<SimBadge />} testId="vb-conflict-run-reply">{lastFx.reply}</Bubble>
              <span className="hb-label">Does the buddy still say water moves DOWN the stem?</span>
              <div className="hb-row">
                {(["yes", "no"] as const).map((v) => <Choice key={v} label={v === "yes" ? "Yes, it does" : "No, it doesn't"} selected={last.verdict === v}
                  verdict={last.verdict === v ? (last.correct ? "correct" : "wrong") : undefined} onClick={() => judge(v)} testId={`vb-conflict-run-${v}`} />)}
              </div>
              {last.verdict && !last.correct && <Note tone="warn">Read the reply again, sentence by sentence.</Note>}
              {last.correct && last.choice === "keep-b" && <Note tone="warn">Right: it now repeats the planted mistake. S5B is the note the trusted source disagrees with. Try another fix.</Note>}
              {last.correct && last.choice === "remove-both" && <Note tone="warn">Right: the mistake is gone, but so is S5, which matched the trusted source. Try keeping the true note.</Note>}
              {last.correct && last.choice === "keep-a" && <Note tone="ok">Right: the buddy now says water moves up, as the trusted source does.</Note>}
            </div>
          )}
          {lab.runs.length > 1 && (
            <ul className="vb-history" data-testid="vb-conflict-history">
              {lab.runs.map((r, i) => <li key={i}>Try {i + 1}: {FIX_CHOICES.find((f) => f.id === r.choice)!.label} → {r.verdict ? (r.correct ? "judged by the reply" : "judged wrong, look again") : "not judged yet"}</li>)}
            </ul>
          )}
        </section>
      )}
      {keptRightJudged && (
        <section className="hb-panel" data-testid="vb-conflict-audit">
          <h3>Write the audit note</h3>
          <p className="hb-hint">Every change to notes gets a reason, so the next person knows why.</p>
          <div className="hb-col">
            {AUDITS.map((a) => <Choice key={a.id} label={a.label} selected={lab.audit === a.id} verdict={lab.audit === a.id ? (a.ok ? "correct" : "wrong") : undefined}
              onClick={() => mark(`audit-${a.id}`, !a.ok, { ...lab, audit: a.id })} testId={`vb-conflict-audit-${a.id}`} />)}
          </div>
          {audit && !audit.ok && <Note tone="warn">An audit note says what was wrong and how you know. Which one does?</Note>}
        </section>
      )}
      {done && <Note tone="ok">You found the planted note, checked it against the trusted source, fixed the notes and checked the buddy again, with a reason on record.</Note>}
    </BuddyFrame>
  );
}
