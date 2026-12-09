/**
 * The Lessons 3–6 bench modes (see DoodleBench.tsx for demo · learn · test):
 *
 *   evidence  L3 · pick a real trial from this lesson, say what you noticed
 *             and what you would try next → an EvidenceCard. When every trial
 *             matched, the card is honestly "No mismatch found in these tries".
 *   compare   L4 · the probes this lesson tested on the OLD model are tried
 *             again on the NEW one ("tried before"), then fresh tests, then
 *             the child picks the conclusion the record supports → a
 *             ChangeRecord whose summary is derived, never typed.
 *   audit     L5 · every training card with its label; "looks right" or
 *             "I meant …"; a relabel mints a new dataset version and Teach
 *             runs again; a clean audit is a full result → an AuditRecord.
 */
import { useMemo, useState } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { classify, type Verdict } from "@/lib/trainer/engine";
import { strokesToPixels, isBlank, inputHash } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { addCard, addEvidence, mintDataset, mintModel, recordAudit, recordChange, recordTrial, type Result } from "@/lib/doodle/ledger";
import { roleForNewTrial } from "@/lib/doodle/fold";
import { AI02_PREFIX } from "@/lib/doodleWorld";
import type { Judgment, Trial } from "@/lib/doodle/types";
import { BIG, CARD, GHOST, GREEN, INK, MUTED, OFF, Pill, PixelThumb, TrialStrip, cardPixels, judgmentWord, modelExamples, type ModeProps } from "./DoodleBenchKit";
import { TeachMoment } from "./DoodleTeachMoment";

const NOTICED = ["The guess matched my drawing", "It picked the other shape", "My drawing was wobbly", "My drawing was upside down", "It looks like a card in the tray", "It was not sure"];
const NEXT_TRY = ["A wobbly one", "An upside-down one", "A very small one", "A different shape", "The same shape again", "Something outside both groups"];

/* ── shared: a fresh-test pad that records judged trials on the current model ─ */
function FreshTests({ world, ledger, apply, a, b, classOrder, classOf, taskId, need, label, setNote }: ModeProps & { need: number; label: string }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [relabel, setRelabel] = useState(false);
  const examples = useMemo(() => modelExamples(world), [world]);
  const model = world.currentModel!;
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const done = (world.trialsByModel.get(model.id) ?? []).filter((t) => t.taskId === taskId && t.role !== "tried-before").length;
  const guess = () => {
    if (blank) { setNote("Add a drawing first."); return; }
    const v = classify(examples, classOrder, pixels, 1);
    if (!v) { setNote("The picture tool gave no result this time."); return; }
    setVerdict(v); setRelabel(false); setNote(null);
  };
  const judge = (judgment: Judgment, corrected?: string) => {
    if (!verdict) return;
    const intended = judgment === "matches" ? verdict.classId : judgment === "not-what-i-drew" ? corrected! : null;
    const c = apply(addCard(ledger, { source: "child", drawnAs: intended ? "test" : "outside", intendedClassId: intended, b64: packPixels(pixels) }));
    if (!c) return;
    const card = c.ledger.cards.find((x) => x.id === c.id)!;
    apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected: corrected ?? null, role: roleForNewTrial(world, card, classOrder, inputHash(pixels)), taskId }));
    setStrokes([]); setVerdict(null);
  };
  if (done >= need) return <div style={{ ...CARD, fontWeight: 800, color: "#065f46" }}>✅ {label}: {done} of {need} done.</div>;
  const got = classOf(verdict?.classId);
  return (
    <div style={{ ...CARD, display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }} data-testid="doodle-fresh">
      <div className="flex flex-col gap-2">
        <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>✏️ {label} <Pill tone="#1d4ed8" bg="#dbeafe">{done} of {need}</Pill></div>
        <DrawPad strokes={strokes} onChange={setStrokes} onStrokeStart={() => setVerdict(null)} label="Draw a new test" size={170} testId="doodle-test-pad" />
        <DrawPadControls strokes={strokes} onChange={(s) => { setStrokes(s); setVerdict(null); }} />
      </div>
      <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 220 }}>
        {!verdict ? <button type="button" data-testid="doodle-guess" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={guess}>🔍 Guess</button> : (
          <div className="flex flex-col gap-2" data-testid="doodle-verdict">
            <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>Your AI says: {got?.emoji} {got?.label}</div>
            <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>Does that match your drawing?</div>
            {!relabel ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" style={GREEN} onClick={() => judge("matches")}>✅ Yes, it matches</button>
                <button type="button" style={GHOST} onClick={() => setRelabel(true)}>✏️ Not what I drew</button>
                <button type="button" style={GHOST} onClick={() => judge("neither")}>🚫 Neither group</button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" style={BIG} onClick={() => judge("not-what-i-drew", a.id)}>{a.emoji} {a.label}</button>
                <button type="button" style={BIG} onClick={() => judge("not-what-i-drew", b.id)}>{b.emoji} {b.label}</button>
                <button type="button" style={GHOST} onClick={() => setRelabel(false)}>Back</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── EVIDENCE (L3) ───────────────────────────────────────────────────────── */
export function EvidenceMode(p: ModeProps) {
  const { world, ledger, apply, classOf, win, taskId } = p;
  const [pick, setPick] = useState<string | null>(null);
  const [noticed, setNoticed] = useState<string | null>(null);
  const [nextTry, setNextTry] = useState<string | null>(null);
  const mine = ledger.trials.filter((t) => t.role !== "practice");
  const saved = ledger.evidence.filter((e) => e.taskId === taskId);
  if (saved.length) { win(true); }
  const anyMismatch = mine.some((t) => t.judgment !== "matches");
  const trial = mine.find((t) => t.id === pick);
  const kind = trial ? (trial.judgment === "matches" ? "no-mismatch-found" : "mismatch") : "no-mismatch-found";
  const save = () => {
    if (!noticed || !nextTry) return;
    const r = apply(addEvidence(ledger, { taskId, kind: trial ? kind : "no-mismatch-found", trialIds: trial ? [trial.id] : [], noticed, nextTry }, world.evidence.length));
    if (r) win(true);
  };
  if (saved.length) {
    const e = saved[0];
    const t = ledger.trials.find((x) => x.id === e.trialIds[0]);
    const card = t?.cardId ? world.cards.get(t.cardId) : undefined;
    return (
      <div style={CARD} data-testid="doodle-evidence-saved">
        <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>{e.kind === "mismatch" ? "🔎 My confusion card" : "🔎 No mismatch found in these tries"}</div>
        <div className="flex items-center gap-3 flex-wrap" style={{ fontWeight: 700, color: MUTED }}>
          {card && <PixelThumb pixels={cardPixels(card)} size={56} />}
          {t && <span>The guess: {classOf(t.returned)?.emoji} · {judgmentWord(t.judgment)}</span>}
          <span>I noticed: <b>{e.noticed}</b></span>
          <span>Next I would try: <b>{e.nextTry}</b></span>
        </div>
      </div>
    );
  }
  if (mine.length === 0) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Run your tests first. Then come back and pick one.</div>;
  return (
    <div className="flex flex-col gap-3">
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>1 · Pick one try to keep. {anyMismatch ? "A surprising guess is useful evidence." : "Every guess matched. Pick the most interesting one."}</div>
        <div className="flex flex-wrap gap-2">
          {mine.map((t) => {
            const card = t.cardId ? world.cards.get(t.cardId) : undefined;
            return (
              <button type="button" key={t.id} onClick={() => setPick(t.id)} aria-label={`try: guess ${t.returned}, ${t.judgment}`} style={{ ...CARD, cursor: "pointer", padding: 8, borderColor: pick === t.id ? "#7c3aed" : "#e9e2f7", display: "flex", alignItems: "center", gap: 8 }}>
                <PixelThumb pixels={card ? cardPixels(card) : null} size={44} />
                <span style={{ fontWeight: 800, fontSize: 13, color: MUTED }}>{classOf(t.returned)?.emoji} · {judgmentWord(t.judgment)}</span>
              </button>
            );
          })}
        </div>
      </div>
      {pick && (
        <div style={CARD}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>2 · What did you notice?</div>
          <div className="flex flex-wrap gap-2">{NOTICED.map((x) => <button type="button" key={x} onClick={() => setNoticed(x)} style={noticed === x ? BIG : GHOST}>{x}</button>)}</div>
        </div>
      )}
      {noticed && (
        <div style={CARD}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>3 · Next, I would try…</div>
          <div className="flex flex-wrap gap-2">{NEXT_TRY.map((x) => <button type="button" key={x} onClick={() => setNextTry(x)} style={nextTry === x ? BIG : GHOST}>{x}</button>)}</div>
        </div>
      )}
      {nextTry && <button type="button" data-testid="doodle-evidence-save" style={GREEN} onClick={save}>💾 Save my {kind === "mismatch" ? "confusion card" : "card"}</button>}
    </div>
  );
}

/* ── COMPARE (L4) ────────────────────────────────────────────────────────── */
const CONCLUSIONS: { id: "went-up" | "went-down" | "same" | "mixed"; label: string }[] = [
  { id: "went-up", label: "It changed: better now" }, { id: "went-down", label: "It changed: worse now" }, { id: "same", label: "It stayed the same" }, { id: "mixed", label: "Mixed results" },
];
export function CompareMode(p: ModeProps) {
  const { config, world, ledger, apply, classOrder, classOf, win, setNote, taskId } = p;
  const [nudge, setNudge] = useState<string | null>(null);
  const model = world.currentModel;
  const examples = useMemo(() => modelExamples(world), [world]);
  // probes: this lesson's fresh tests that were run on an OLDER model
  const probes = ledger.trials.filter((t) => t.cardId && model && t.modelId !== model.id && t.role === "new-test");
  const retests = model ? ledger.trials.filter((t) => t.modelId === model.id && t.role === "tried-before" && t.taskId === taskId) : [];
  const retestFor = (cardId: string) => retests.find((r) => r.cardId === cardId);
  const allRetested = probes.length > 0 && probes.every((pr) => retestFor(pr.cardId!));
  const freshNeed = config.fresh ?? 2;
  const freshDone = model ? ledger.trials.filter((t) => t.modelId === model.id && t.taskId === taskId && t.role !== "tried-before").length : 0;
  const change = ledger.changes.find((c) => model && c.afterModelId === model.id);
  if (change) win(true);

  // AI02 (Curriculum V2, ages 6-8): the same record in a child's words, and one question (below)
  if (ledger.lessonId.startsWith(AI02_PREFIX)) return <Ai02SameDrawing {...p} />;
  if (!model) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Teach the new version first.</div>;
  if (probes.length === 0) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>
    <div style={{ fontSize: 15, color: INK, marginBottom: 4 }}>📓 You have no before-tests yet.</div>
    <div style={{ fontSize: 13.5, fontWeight: 700 }}>Go back to the before-test step in the list on the right and make them. There is nothing to compare against until you do.</div>
  </div>;

  const retestAll = () => {
    let l = ledger;
    for (const pr of probes) {
      if (retestFor(pr.cardId!)) continue;
      const card = world.cards.get(pr.cardId!); const px = card ? cardPixels(card) : null;
      if (!px) continue;
      const v = classify(examples, classOrder, px, 1);
      if (!v) continue;
      // the intended group is what the child said before; the judgment follows from it
      const intended = pr.judgment === "matches" ? pr.returned : pr.corrected ?? card?.intendedClassId ?? null;
      const judgment: Judgment = intended === null ? "neither" : v.classId === intended ? "matches" : "not-what-i-drew";
      const r = recordTrial(l, { modelId: model.id, cardId: pr.cardId, inputHash: pr.inputHash, returned: v.classId, judgment, corrected: judgment === "not-what-i-drew" ? intended : null, role: "tried-before", taskId });
      if (r.ok) l = r.ledger;
    }
    apply({ ok: true, ledger: l } as Result);
  };
  const conclude = (id: (typeof CONCLUSIONS)[number]["id"]) => {
    const pairs = probes.map((pr) => ({ cardId: pr.cardId!, beforeTrialId: pr.id, afterTrialId: retestFor(pr.cardId!)!.id }));
    const before = probes[0].modelId;
    const probe = recordChange(ledger, { beforeModelId: before, afterModelId: model.id, pairs });
    if (!probe.ok) { setNote("Could not compare these tries."); return; }
    if (probe.summary !== id) { setNudge(`Look at your record again. Compare the same drawing before and after.`); return; }
    setNudge(null);
    const r = apply(probe);
    if (r) win(true);
  };

  return (
    <div className="flex flex-col gap-3">
      <div style={CARD} data-testid="doodle-compare">
        <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>🔁 Tried before: the same drawings, old learner vs new learner</div>
        <div className="flex flex-col gap-2">
          {probes.map((pr) => {
            const card = world.cards.get(pr.cardId!); const rt = retestFor(pr.cardId!);
            return (
              <div key={pr.id} className="flex items-center gap-3 flex-wrap" style={{ fontWeight: 700, color: MUTED, fontSize: 13.5 }}>
                <PixelThumb pixels={card ? cardPixels(card) : null} size={48} />
                <span>Before: {classOf(pr.returned)?.emoji} {judgmentWord(pr.judgment)}</span>
                <span>→</span>
                <span data-testid="doodle-after">{rt ? <>After: {classOf(rt.returned)?.emoji} {judgmentWord(rt.judgment)}</> : "After: not tried yet"}</span>
              </div>
            );
          })}
        </div>
        {!allRetested && <button type="button" data-testid="doodle-retest" style={{ ...BIG, marginTop: 10 }} onClick={retestAll}>🔁 Try the same drawings again</button>}
      </div>
      {allRetested && <FreshTests {...p} need={freshNeed} label="New drawings on the new learner" />}
      {allRetested && freshDone >= freshNeed && !change && (
        <div style={CARD}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>🧭 Choose the conclusion your record supports</div>
          <div className="flex flex-wrap gap-2">{CONCLUSIONS.map((c) => <button type="button" key={c.id} style={GHOST} onClick={() => conclude(c.id)}>{c.label}</button>)}</div>
          {nudge && <div role="status" style={{ marginTop: 8, fontWeight: 800, color: "#9a3412" }}>{nudge}</div>}
        </div>
      )}
      {change && <div style={{ ...CARD, fontWeight: 900, color: "#065f46" }} data-testid="doodle-change">✅ Your record says: {CONCLUSIONS.find((c) => c.id === change.summary)?.label}. You made a change with a reason, and your evidence shows what happened next.</div>}
      {model && <TrialStrip world={world} modelId={model.id} taskId={taskId} classOf={classOf} title="📓 New drawings on the new learner" />}
    </div>
  );
}

/* ── COMPARE, AI02: "Try the same drawing again" (N02) ─────────────────────
 * The same real retest as CompareMode (the child's step-8 drawing, run on their AI after Teach again), in words a
 * six-year-old reads: Before / After, "fits" or "does not fit", then ONE question: did the answer change? "It
 * changed" is right when the record shows a changed answer (better, worse or both: changed is not better), "It
 * stayed the same" when it did not. No fresh tests, no "learner", no "conclusion". The record stays the ledger's. */
const fitWord = (j: Judgment) => j === "matches" ? "fits 👍" : j === "not-what-i-drew" ? "does not fit 👎" : j === "unclear" ? "not sure" : j === "neither" ? "neither" : "no answer";
function Ai02SameDrawing({ world, ledger, apply, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const [nudge, setNudge] = useState<string | null>(null);
  const model = world.currentModel;
  const examples = useMemo(() => modelExamples(world), [world]);
  const probes = ledger.trials.filter((t) => t.cardId && model && t.modelId !== model.id && t.role === "new-test");
  const retests = model ? ledger.trials.filter((t) => t.modelId === model.id && t.role === "tried-before" && t.taskId === taskId) : [];
  const retestFor = (cardId: string) => retests.find((r) => r.cardId === cardId);
  const allRetested = probes.length > 0 && probes.every((pr) => retestFor(pr.cardId!));
  const change = ledger.changes.find((c) => model && c.afterModelId === model.id);
  if (change) win(true);
  if (!model) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Press Teach again first.</div>;
  if (probes.length === 0) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Test a new drawing first (step 8). Then come back.</div>;
  const retestAll = () => {
    let l = ledger;
    for (const pr of probes) {
      if (retestFor(pr.cardId!)) continue;
      const card = world.cards.get(pr.cardId!); const px = card ? cardPixels(card) : null;
      if (!px) continue;
      const v = classify(examples, classOrder, px, 1);
      if (!v) continue;
      const intended = pr.judgment === "matches" ? pr.returned : pr.corrected ?? card?.intendedClassId ?? null;
      const judgment: Judgment = intended === null ? "neither" : v.classId === intended ? "matches" : "not-what-i-drew";
      const r = recordTrial(l, { modelId: model.id, cardId: pr.cardId, inputHash: pr.inputHash, returned: v.classId, judgment, corrected: judgment === "not-what-i-drew" ? intended : null, role: "tried-before", taskId });
      if (r.ok) l = r.ledger;
    }
    apply({ ok: true, ledger: l } as Result);
  };
  const answer = (changed: boolean) => {
    const pairs = probes.map((pr) => ({ cardId: pr.cardId!, beforeTrialId: pr.id, afterTrialId: retestFor(pr.cardId!)!.id }));
    const probe = recordChange(ledger, { beforeModelId: probes[0].modelId, afterModelId: model.id, pairs });
    if (!probe.ok) { setNote("Could not compare these tries."); return; }
    const didChange = probes.some((pr) => retestFor(pr.cardId!)!.returned !== pr.returned);
    if (changed !== didChange) { setNudge("Look again: what did it say before? What does it say after?"); return; }
    setNudge(null);
    if (apply(probe)) win(true);
  };
  const said = (c: string | null | undefined) => { const k = classOf(c); return k ? `${k.emoji} ${k.label}` : "nothing"; };
  return (
    <div className="flex flex-col gap-3" data-testid="doodle-compare">
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, fontSize: 18, marginBottom: 8 }}>🔁 The same drawing: before and after Teach again</div>
        <div className="flex flex-col gap-2">
          {probes.map((pr) => {
            const card = world.cards.get(pr.cardId!); const rt = retestFor(pr.cardId!);
            return (
              <div key={pr.id} className="flex items-center gap-4 flex-wrap" style={{ fontWeight: 800, color: INK, fontSize: 16 }}>
                <PixelThumb pixels={card ? cardPixels(card) : null} size={64} />
                <span>Before: {said(pr.returned)} · {fitWord(pr.judgment)}</span>
                <span>→</span>
                <span data-testid="doodle-after">{rt ? <>After: {said(rt.returned)} · {fitWord(rt.judgment)}</> : "After: press the button"}</span>
              </div>
            );
          })}
        </div>
        {!allRetested && <button type="button" data-testid="doodle-retest" style={{ ...BIG, marginTop: 12 }} onClick={retestAll}>🔁 Try the same drawings again</button>}
      </div>
      {allRetested && !change && (
        <div style={CARD}>
          <div style={{ fontWeight: 900, color: INK, fontSize: 18, marginBottom: 8 }}>Did the answer change?</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" style={GHOST} data-testid="same-changed" onClick={() => answer(true)}>It changed</button>
            <button type="button" style={GHOST} data-testid="same-stayed" onClick={() => answer(false)}>It stayed the same</button>
          </div>
          {nudge && <div role="status" style={{ marginTop: 8, fontWeight: 800, color: "#9a3412" }}>{nudge}</div>}
        </div>
      )}
      {change && <div style={{ ...CARD, fontWeight: 900, color: "#065f46", fontSize: 16 }} data-testid="doodle-change">✅ You found out: {change.summary === "same" ? "it stayed the same" : "it changed"}. Changed or the same, both are fine. Changed does not mean better.</div>}
    </div>
  );
}

/* ── AUDIT (L5) ──────────────────────────────────────────────────────────── */
export function AuditMode(p: ModeProps) {
  const { config, world, ledger, apply, a, b, classOrder, classOf, win, setNote, taskId } = p;
  const [reviewed, setReviewed] = useState<Record<string, string>>({}); // cardId → label kept/changed
  const [teaching, setTeaching] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const ds = world.currentDataset;
  const audit = ledger.audits.find((x) => x.taskId === taskId);
  const freshNeed = config.fresh ?? 2;
  // Counted EXACTLY as FreshTests displays it below. These had drifted: the gate
  // read this lesson's raw ledger and counted `tried-before` retests, while the
  // counter read the folded model and excluded them. A child could therefore
  // finish the step while the screen still said "0 of 2" — the step passed on
  // trials the child was never shown credit for.
  const freshDone = world.currentModel
    ? (world.trialsByModel.get(world.currentModel.id) ?? []).filter((t) => t.taskId === taskId && t.role !== "tried-before").length
    : 0;
  if (audit && freshDone >= freshNeed) win(true);
  if (!ds) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>
    <div style={{ fontSize: 15, color: INK, marginBottom: 4 }}>🧠 Your picture learner is not taught yet.</div>
    <div style={{ fontSize: 13.5, fontWeight: 700 }}>Open Lesson 2 from the list on the right and press Teach. Then come back and check its labels.</div>
  </div>;
  const cards = ds.cardIds.map((id) => world.cards.get(id)).filter(Boolean) as NonNullable<ReturnType<typeof world.cards.get>>[];
  const allReviewed = cards.every((c) => reviewed[c.id]);
  const changed = cards.filter((c) => reviewed[c.id] && reviewed[c.id] !== ds.labels[c.id]).length;

  const finish = () => {
    setTeaching(true);
    let l = ledger; let datasetId: string | null = null;
    if (changed > 0) {
      const labels: Record<string, string> = {};
      for (const c of cards) labels[c.id] = reviewed[c.id];
      const d = mintDataset(l, { cardIds: ds.cardIds, labels, classOrder, reason: "relabel", basedOn: ds.id });
      if (!d.ok) { setNote("Could not save the relabel."); setTeaching(false); return; }
      l = d.ledger; datasetId = d.id;
      const m = mintModel(l, { datasetId: d.id, k: 1, classOrder, source: "child" });
      if (m.ok) l = m.ledger;
    }
    const r = recordAudit(l, { taskId, checked: cards.length, changed, datasetId });
    if (r.ok) { apply(r as Result<{ id: string }>); if (changed > 0) setPlayKey((k) => k + 1); } else setNote("Could not save the audit.");
    window.setTimeout(() => setTeaching(false), 900);
  };

  return (
    <div className="flex flex-col gap-3">
      {!audit ? (
        <div style={CARD} data-testid="doodle-audit">
          <div style={{ fontWeight: 900, color: INK, marginBottom: 8 }}>🔎 Check each drawing. Does the label say what you meant? <Pill>{Object.keys(reviewed).length} of {cards.length} checked</Pill></div>
          <div className="flex flex-col gap-2">
            {cards.map((c) => {
              const cur = ds.labels[c.id]; const rev = reviewed[c.id];
              return (
                <div key={c.id} className="flex items-center gap-3 flex-wrap" style={{ padding: 6, borderRadius: 12, background: rev ? (rev === cur ? "#ecfdf5" : "#fff7ed") : "#faf8ff" }}>
                  <PixelThumb pixels={cardPixels(c)} size={48} />
                  <span style={{ fontWeight: 900, color: INK, minWidth: 110 }}>Label: {classOf(cur)?.emoji} {classOf(cur)?.label}</span>
                  {!rev ? (
                    <>
                      <button type="button" style={GREEN} onClick={() => setReviewed((m) => ({ ...m, [c.id]: cur }))}>✅ Looks right</button>
                      <span style={{ fontWeight: 800, color: MUTED }}>or I meant:</span>
                      {[a, b].filter((x) => x.id !== cur).map((x) => <button type="button" key={x.id} style={GHOST} onClick={() => setReviewed((m) => ({ ...m, [c.id]: x.id }))}>{x.emoji} {x.label}</button>)}
                    </>
                  ) : <span style={{ fontWeight: 800, color: rev === cur ? "#065f46" : "#9a3412" }}>{rev === cur ? "checked" : `changed to ${classOf(rev)?.emoji} ${classOf(rev)?.label}`}</span>}
                </div>
              );
            })}
          </div>
          {/* Sticky: eight cards push this past the fold, and the child was
           *  left looking at a half-hidden button under the Tips strip with no
           *  sign the step had a way out. A bigger tray only makes that worse,
           *  so pin the way out instead of trimming rows to fit today's eight.
           *  The bench keeps 56px of bottom padding for the Tips strip, and the
           *  bar sticks ABOVE it, so when no strip is showing the next rows
           *  scrolled by visibly BELOW the pinned bar. The skirt below covers
           *  that gap with a real element, not a shadow: a shadow would hide the
           *  rows but still let a tap land on a hidden "or I meant" button. */}
          <div style={{ position: "sticky", bottom: -12, marginTop: 10, padding: "10px 0 12px", background: "#fff", borderTop: "2px solid #f1ecfb" }}>
            <div aria-hidden style={{ position: "absolute", left: 0, right: 0, top: "100%", height: 56, background: "#fff" }} />
            <button type="button" data-testid="doodle-audit-finish" style={{ ...(changed ? GREEN : BIG), ...(allReviewed && !teaching ? {} : OFF) }} disabled={!allReviewed || teaching} onClick={finish}>
              {teaching ? "Saving…" : changed ? `⚡ Teach again (${changed} label${changed > 1 ? "s" : ""} changed)` : "✅ Finish my audit (no changes needed)"}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ ...CARD, fontWeight: 900, color: "#065f46" }} data-testid="doodle-audit-done">
          {audit.changed > 0 ? `You checked ${audit.checked} examples and changed ${audit.changed} label${audit.changed > 1 ? "s" : ""}. Your learner was taught again.` : `You checked ${audit.checked} examples. No changes were needed. That is real work too.`}
        </div>
      )}
      {audit && audit.changed > 0 && (
        <TeachMoment cards={cards} state="awake" remembered={cards.length} playKey={playKey} concy={`Taught again! Your AI remembers ${cards.length} drawings.`} />
      )}
      {audit && world.currentModel && <FreshTests {...p} need={freshNeed} label="Fresh tests after the audit" />}
      {audit && world.currentModel && <TrialStrip world={world} modelId={world.currentModel.id} taskId={taskId} classOf={classOf} />}
    </div>
  );
}

export type { Trial };
