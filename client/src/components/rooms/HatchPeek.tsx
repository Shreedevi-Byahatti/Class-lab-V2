/**
 * The teacher's live view of a child's My Hatch work (Grades 3-5 "How AI
 * Actually Works", blip-l1…l9). docs/teacher-preview/PLAN.md phase 2.
 *
 * Everything shown is already saved: the `hatch` ledger rides in the child's
 * project row (store.ts `hatch`), so it reaches the teacher live like the rest
 * of `extra`. Nothing new is saved.
 *
 * Same honest limit as DoodlePeek: rows are per lesson, so this is THIS
 * lesson's ledger. A teaching set built in an earlier lesson isn't here.
 */
// Relative imports on purpose: the node test (hatchPeek.test.tsx) renders this
// file directly, and node can't resolve the app's "@/" alias.
import React, { useEffect, useMemo, useRef } from "react";
import type { HatchCard, HatchLab, HatchLedger, HatchRun } from "../../lib/hatch/types";
import { unpackPixels } from "../../lib/trainer/pack64";

const INK = "var(--ctp-text)";
const MUTED = "var(--ctp-subtext0)";
const MAX_THUMBS = 24;

/** A card's 32x32 drawing (the same look as the doodle bench's PixelThumb). */
const GRID = 32;
function Thumb({ card, ring, title }: { card: HatchCard; ring?: string; title?: string }) {
  const px = useMemo(() => (card.b64 ? unpackPixels(card.b64) : null), [card.b64]);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !px) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(GRID, GRID);
    for (let i = 0; i < GRID * GRID; i++) {
      const v = Math.round(255 - Math.min(1, px[i]) * 210);
      img.data[i * 4] = v; img.data[i * 4 + 1] = v - 6; img.data[i * 4 + 2] = v + 6; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [px]);
  const label = title ?? card.label ?? "no name yet";
  return (
    <canvas
      ref={ref}
      width={GRID}
      height={GRID}
      title={label}
      aria-label={label}
      style={{ width: 40, height: 40, imageRendering: "pixelated", borderRadius: 8, border: `3px solid ${ring ?? "#e6dff5"}`, background: "#fff" }}
    />
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg p-3" style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}>
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: MUTED }}>{title}</div>
      {children}
    </div>
  );
}

/** The card collection as the child sees it now: removed cards gone, renamed
 *  cards under their latest name, and each card's latest keep / set-aside
 *  decision with the child's reason (a set-aside card is NOT a teaching
 *  example: the lesson teaches exactly that; Buddy session check 2026-10-29). */
function currentCards(ledger: HatchLedger) {
  const removed = new Set(ledger.edits.filter((e) => e.kind === "remove").map((e) => e.cardId));
  const relabel = new Map<string, string | null>();
  const decision = new Map<string, { aside: boolean; reason?: string }>();
  for (const e of [...ledger.edits].sort((a, b) => a.at - b.at)) {
    if (e.kind === "label") relabel.set(e.cardId, e.label ?? null);
    if (e.kind === "include" || e.kind === "exclude") decision.set(e.cardId, { aside: e.kind === "exclude", reason: e.reason });
  }
  return ledger.cards
    .filter((c) => !removed.has(c.id) && c.collection === "my-hatch")
    .map((c) => ({ ...c, label: relabel.has(c.id) ? relabel.get(c.id)! : c.label, aside: decision.get(c.id)?.aside ?? false, asideReason: decision.get(c.id)?.reason }));
}

/** "donut" → "Donut", as the board shows names. */
const nameOf = (label: string | null) => (label ? label[0].toUpperCase() + label.slice(1) : "No name yet");

export function HatchPeek({ extra, taskId, live = true }: { extra?: Record<string, unknown> | null; taskId: string | null; live?: boolean }) {
  const ledger = (extra as { hatch?: HatchLedger } | null | undefined)?.hatch;
  const view = useMemo(() => {
    if (!ledger) return null;
    const cards = currentCards(ledger);
    const byId = new Map(ledger.cards.map((c) => [c.id, c]));
    const teach = cards.filter((c) => c.intent === "teach" && !c.aside);
    const aside = cards.filter((c) => c.intent === "teach" && c.aside);
    const groups = new Map<string, HatchCard[]>();
    for (const c of teach) {
      const k = nameOf(c.label);
      groups.set(k, [...(groups.get(k) ?? []), c]);
    }
    const runs = [...ledger.runs].sort((a, b) => b.at - a.at);
    const run: HatchRun | undefined = runs.find((r) => r.taskId === taskId) ?? runs[0];
    // Prepared board experiments (e.g. L2 "Sort the Queue"): the child's
    // answers on THIS step, else their latest board (staging check 2026-10-29:
    // a solved queue board saved only here).
    const labs = [...ledger.labs].sort((a, b) => b.at - a.at);
    const lab: HatchLab | undefined = labs.find((l) => l.taskId === taskId) ?? labs[0];
    return { teach, aside, groups, byId, run, runOnThisStep: !!run && run.taskId === taskId, lab, labOnThisStep: !!lab && lab.taskId === taskId, testSets: ledger.testSets, models: ledger.models, notes: ledger.notes };
  }, [ledger, taskId]);

  if (!view || (view.teach.length === 0 && view.aside.length === 0 && !view.run && !view.lab && view.testSets.length === 0)) {
    return (
      <Section title="My Hatch">
        <div className="text-[12px]" style={{ color: MUTED }}>No drawings or runs in this lesson yet. The step list above is live.</div>
      </Section>
    );
  }

  const { groups, run, byId } = view;
  const scored = run ? run.items.filter((i) => i.status === "scored") : [];
  const right = scored.filter((i) => i.predicted === i.expected).length;
  const version = run ? view.models.findIndex((m) => m.id === run.modelId) + 1 : 0;
  const testSet = run ? view.testSets.find((t) => t.id === run.testSetId) : undefined;

  return (
    <div className="flex flex-col gap-2" data-testid="peek-hatch">
      {view.lab && <LabWork lab={view.lab} onThisStep={view.labOnThisStep} />}
      {(view.teach.length > 0 || view.aside.length > 0) && (
      <Section title={`My Hatch now · ${view.teach.length} teaching ${view.teach.length === 1 ? "drawing" : "drawings"}`}>
        {!live && (
          <div className="text-[11px] mb-2 italic" style={{ color: MUTED }}>As it is now, not when this step was done.</div>
        )}
        {(
          <div className="flex flex-col gap-2">
            {[...groups.entries()].map(([label, list]) => (
              <div key={label}>
                <div className="text-[12px] font-bold mb-1" style={{ color: INK }}>{label} · {list.length}</div>
                <div className="flex flex-wrap gap-1">
                  {list.slice(0, MAX_THUMBS).map((c) => <Thumb key={c.id} card={c} />)}
                  {list.length > MAX_THUMBS && <span className="text-[11px] self-center" style={{ color: MUTED }}>+{list.length - MAX_THUMBS} more</span>}
                </div>
              </div>
            ))}
          </div>
        )}
        {view.aside.length > 0 && (
          <div className="mt-2" data-testid="hatch-aside">
            <div className="text-[12px] font-bold mb-1" style={{ color: INK }}>Set aside · {view.aside.length} (not teaching)</div>
            <div className="flex flex-col gap-1">
              {view.aside.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <Thumb card={c} ring="#d9d4e6" />
                  <span className="text-[11px]" style={{ color: MUTED }}>
                    named {nameOf(c.label)}{c.asideReason ? ` · “${c.asideReason}”` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Section>
      )}

      {run && (
        <Section title={`${view.runOnThisStep ? "Run on this step" : "Latest run"}${version > 0 ? ` · Hatch version ${version}` : ""}`}>
          <div className="text-[12px] mb-2" style={{ color: INK }}>
            {scored.length > 0 ? <><b>{right} of {scored.length}</b> right</> : "No answers scored"}
            {testSet ? <span style={{ color: MUTED }}> · test set “{testSet.name}”</span> : null}
            {typeof run.predictedMatches === "number" && (
              <span style={{ color: MUTED }}> · they guessed {run.predictedMatches} before running</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {run.items.slice(0, MAX_THUMBS).map((item, i) => {
              const card = byId.get(item.cardId);
              const ok = item.status === "scored" && item.predicted === item.expected;
              const ring = item.status !== "scored" ? "#d9d4e6" : ok ? "#7fd18b" : "#f08aa3";
              return (
                <div key={`${item.cardId}-${i}`} className="flex flex-col items-center gap-0.5" style={{ width: 64 }}>
                  {card ? <Thumb card={card} ring={ring} title={`${item.expected} → ${item.predicted ?? "no answer"}`} /> : <div style={{ width: 40, height: 40 }} />}
                  <div className="text-[10px] text-center leading-tight" style={{ color: MUTED }}>
                    {item.expected} → <span style={{ color: ok ? "var(--ctp-green)" : INK }}>{item.predicted ?? "?"}</span>
                  </div>
                  {item.judgment && (
                    <div className="text-[9px] text-center" style={{ color: MUTED }}>
                      they said: {item.judgment === "matches" ? "matches" : item.judgment === "different" ? "different" : "not sure"}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {view.notes.length > 0 && (
        <Section title="Their records">
          <div className="text-[12px]" style={{ color: INK }}>
            {Object.entries(view.notes.reduce<Record<string, number>>((acc, n) => ({ ...acc, [n.kind]: (acc[n.kind] ?? 0) + 1 }), {}))
              .map(([k, n]) => `${n} ${NOTE_WORDS[k] ?? k}`)
              .join(" · ")}
          </div>
        </Section>
      )}
    </div>
  );
}

const NOTE_WORDS: Record<string, string> = {
  journal: "Ghost Journal row(s)",
  limit: "honest limit(s)",
  "grid-read": "Ghost Map reading(s)",
  report: "report(s)",
  exhibit: "exhibit page(s)",
};

/** "queue2-rocket" → "rocket"; "dup2-robot-b" → "robot card B"; a child's own
 *  card id ("blip-l2-…:c3:…") → "their drawing". */
function itemName(id: string): string {
  if (id.includes(":")) return "their drawing";
  const rest = id.replace(/^[a-z]+\d+-/, "");
  const parts = rest.split("-");
  const last = parts[parts.length - 1];
  if (parts.length > 1 && /^[a-z]$/.test(last)) return `${parts.slice(0, -1).join(" ")} card ${last.toUpperCase()}`;
  return parts.join(" ");
}
const num = (v: unknown) => (typeof v === "number" ? v : null);
const str = (v: unknown) => (typeof v === "string" ? v : null);

/** Each board's saved record in the teacher's words (HatchStage recordHatchLab
 *  kinds). An unknown kind falls back to its name and plain fields. */
const LAB_WORDS: Record<string, { title: string; lines?: (d: Record<string, unknown>) => string[] }> = {
  "mixed-queue": { title: "Sort the queue" },
  "duplicate": { title: "Find the copy", lines: (d) => [
    str(d.removed) ? `Removed ${itemName(String(d.removed))}, the copy.` : "",
    num(d.claim) !== null ? `Fixed the shelf's claim to ${d.claim}.` : "",
  ] },
  "fresh-start": { title: "Started My Hatch here", lines: () => ["They chose to start My Hatch on this step."] },
  "keep-unchanged": { title: "Kept My Hatch as it is", lines: (d) => [str(d.reason) ? `Why: “${d.reason}”` : ""] },
  "label-fix": { title: "Fixed card names", lines: (d) => [Array.isArray(d.renamed) ? `Renamed ${d.renamed.length} ${d.renamed.length === 1 ? "card" : "cards"}.` : ""] },
  "lab-predict": { title: "Predicted, then checked", lines: (d) => [d.predicted !== undefined ? `Their guess: ${String(d.predicted)}.` : ""] },
  "control": { title: "Checked a control drawing", lines: (d) => [d.noSharedMatch ? "Recorded: none matched both times." : "Inspected one drawing as a control."] },
  "report-denominator": { title: "Wrote the report's numbers", lines: (d) => [num(d.matched) !== null && num(d.tested) !== null ? `${d.matched} of ${d.tested} matched.` : ""] },
  "provenance-fix": { title: "Fixed a leaked test drawing", lines: (d) => [str(d.claim) ? `Claim: ${d.claim}.` : ""] },
  "practice-copy": { title: "Made a practice copy of My Hatch" },
  "sabotage": { title: "Broke the practice copy on purpose", lines: (d) => {
    const dmg = d.damaged as { from?: string; to?: string } | undefined;
    return [dmg?.from && dmg?.to ? `Renamed one card from ${dmg.from} to ${dmg.to}.` : "", d.predicted !== undefined ? `Their guess: ${String(d.predicted)}.` : ""];
  } },
  "junk-fix": { title: "Removed a junk drawing" },
  "sabotage-report": { title: "Wrote the sabotage report" },
  "style-case": { title: "Found the weaker style", lines: (d) => [str(d.weaker) ? `Weaker group: ${d.weaker}.` : "", str(d.addition) ? `Added: ${d.addition}.` : ""] },
  "style-audit-note": { title: "Style audit note", lines: (d) => [str(d.note) ? `“${d.note}”` : ""] },
  "dashboard-fix": { title: "Fixed the dashboard", lines: (d) => [str(d.conclusion) ? `“${d.conclusion}”` : ""] },
};

/** One board's saved record: what the child chose for each item, how many wrong
 *  tries it took, or the board's own summary. Never raw ids. */
function LabWork({ lab, onThisStep }: { lab: HatchLab; onThisStep: boolean }) {
  const data = lab.data as { choices?: Record<string, unknown>; wrongTries?: unknown } & Record<string, unknown>;
  const words = LAB_WORDS[lab.kind];
  const title = words?.title ?? lab.kind.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  const choices = data.choices && typeof data.choices === "object" ? Object.entries(data.choices) : [];
  const wrong = typeof data.wrongTries === "number" ? data.wrongTries : null;
  const lines = words?.lines
    ? words.lines(data).filter(Boolean)
    : words ? [] : Object.entries(data)
      .filter(([, v]) => typeof v === "number" || typeof v === "boolean")
      .map(([k, v]) => `${k.replace(/([A-Z])/g, " $1").toLowerCase()}: ${String(v)}`);
  return (
    <Section title={`${onThisStep ? "Board work on this step" : "Latest board work"} · ${title}`}>
      {choices.length > 0 && (
        <div className="flex flex-col gap-0.5 mb-1">
          {choices.map(([item, answer]) => (
            <div key={item} className="text-[12px]" style={{ color: INK }}>
              <span style={{ color: MUTED }}>{itemName(item)} → </span>{String(answer) === "aside" ? "set aside" : String(answer)}
            </div>
          ))}
        </div>
      )}
      {lines.map((l, i) => <div key={i} className="text-[12px]" style={{ color: INK }}>{l}</div>)}
      {wrong !== null && (
        <div className="text-[11px]" style={{ color: MUTED }}>{wrong === 0 ? "Right first time" : `${wrong} wrong ${wrong === 1 ? "try" : "tries"} before getting it`}</div>
      )}
    </Section>
  );
}
