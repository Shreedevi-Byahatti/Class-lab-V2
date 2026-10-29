/**
 * The teacher's live view of a child's My Hatch work (Grades 3-5 "How AI
 * Actually Works", blip-l1…l9). docs/teacher-preview/PLAN.md phase 2.
 *
 * Everything shown is already saved: the `hatch` ledger rides in the child's
 * project row (store.ts `hatch`), so it reaches the teacher live like the rest
 * of `extra`. Nothing new is saved.
 *
 * My Hatch is ONE thing built across nine lessons. The child's app folds every
 * lesson's ledger (lib/hatch/fold.ts), so cards and version numbers carry over.
 * The panel folds the same rows: the room route sends the child's other blip
 * lessons as `carry`, and this lesson's row is the live one. A step shows only
 * what was done ON it; the collection is shown "as it is now".
 */
// Relative imports on purpose: the node test (hatchPeek.test.ts) renders this
// file directly, and node can't resolve the app's "@/" alias.
import React, { useEffect, useMemo, useRef } from "react";
import { HATCH_CLASS_ORDER, type HatchCard, type HatchLab, type HatchLedger, type HatchNote, type HatchRun } from "../../lib/hatch/types";
import { modelNumber, resolveHatchWorld, type HatchCardState, type HatchWorld } from "../../lib/hatch/fold";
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

function Section({ title, children, testid }: { title: string; children: React.ReactNode; testid?: string }) {
  return (
    <div className="rounded-lg p-3" style={{ background: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }} data-testid={testid}>
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: MUTED }}>{title}</div>
      {children}
    </div>
  );
}

/** Class ids as the board names them ("else" is the class "Something Else"). */
const CLASS_NAMES: Record<string, string> = { rocket: "Rocket", robot: "Robot", donut: "Donut", else: "Something Else" };
const nameOf = (label: string | null | undefined) =>
  !label ? "No name yet" : CLASS_NAMES[label] ?? label[0].toUpperCase() + label.slice(1);

/** Who made a card, when it isn't simply the child in this lesson. */
function cardTag(c: HatchCardState): string | null {
  if (c.source === "prepared") return "crew card";
  if (c.legacy) return "brought back";
  if (c.artist && c.artist !== "me") return c.artist.startsWith("partner-") ? `drawn by partner ${c.artist.slice(8)}` : `drawn by ${c.artist}`;
  return null;
}

/** The rows the child's app folds: every carried lesson, this lesson live. */
export function hatchWorldFor(lessonId: string, live: HatchLedger | undefined, carry?: Record<string, { hatch?: unknown } | undefined>): HatchWorld | null {
  const rows: Record<string, unknown> = {};
  for (const [id, slots] of Object.entries(carry ?? {})) if (id !== lessonId && slots?.hatch) rows[id] = slots.hatch;
  if (live) rows[lessonId] = live;
  if (Object.keys(rows).length === 0) return null;
  return resolveHatchWorld(rows, HATCH_CLASS_ORDER as unknown as string[]);
}

export function HatchPeek({ extra, taskId, live = true, lessonId, carry }: {
  extra?: Record<string, unknown> | null;
  taskId: string | null;
  live?: boolean;
  /** this lesson (defaults to the ledger's own) */
  lessonId?: string;
  /** the child's other My Hatch lessons, from the room route */
  carry?: Record<string, { hatch?: unknown } | undefined>;
}) {
  const ledger = (extra as { hatch?: HatchLedger } | null | undefined)?.hatch;
  const lesson = lessonId ?? ledger?.lessonId ?? "";
  const view = useMemo(() => {
    const world = hatchWorldFor(lesson, ledger, carry);
    if (!world) return null;
    const groups = new Map<string, HatchCardState[]>();
    for (const c of world.teaching) {
      const k = nameOf(c.currentLabel);
      groups.set(k, [...(groups.get(k) ?? []), c]);
    }
    const onStep = <T extends { taskId: string; at: number }>(xs: T[]) =>
      taskId ? xs.filter((x) => x.taskId === taskId).sort((a, b) => b.at - a.at) : [];
    const notes = onStep(world.notes);
    // the run this step made, else the run a note on this step reads (L8 Ghost Map)
    const noteRun = notes.map((n) => n.runId).find(Boolean);
    const run: HatchRun | undefined = onStep(world.runs)[0] ?? world.runs.find((r) => r.id === noteRun);
    return { world, groups, labs: onStep(world.labs), notes, run, runOnThisStep: !!run && run.taskId === taskId };
  }, [ledger, carry, lesson, taskId]);

  if (!view || (view.world.myHatch.length === 0 && view.world.runs.length === 0 && view.world.labs.length === 0 && view.world.notes.length === 0)) {
    return (
      <Section title="My Hatch">
        <div className="text-[12px]" style={{ color: MUTED }}>No drawings or runs yet. The step list on the left is live.</div>
      </Section>
    );
  }

  const { world, groups, run } = view;
  const carried = world.myHatch.filter((c) => c.lessonId !== lesson).length;
  const kept = world.teaching.filter((c) => c.includeReason);

  return (
    <div className="flex flex-col gap-2" data-testid="peek-hatch">
      {view.labs.map((lab) => <LabWork key={lab.id} lab={lab} world={world} />)}
      {view.notes.map((n) => <NoteWork key={n.id} note={n} world={world} />)}

      {run && <RunView run={run} world={world} onThisStep={view.runOnThisStep} />}

      {world.myHatch.length > 0 && (
        <Section title={`My Hatch now · ${world.teaching.length} teaching ${world.teaching.length === 1 ? "drawing" : "drawings"}`} testid="hatch-now">
          {!live && (
            <div className="text-[11px] mb-2 italic" style={{ color: MUTED }}>As it is now, not when this step was done.</div>
          )}
          {carried > 0 && (
            <div className="text-[11px] mb-2" style={{ color: MUTED }}>Includes {carried} {carried === 1 ? "drawing" : "drawings"} from their other lessons.</div>
          )}
          <div className="flex flex-col gap-2">
            {[...groups.entries()].map(([label, list]) => (
              <div key={label}>
                <div className="text-[12px] font-bold mb-1" style={{ color: INK }}>{label} · {list.length}</div>
                <div className="flex flex-wrap gap-1">
                  {list.slice(0, MAX_THUMBS).map((c) => {
                    const tag = cardTag(c);
                    return (
                      <div key={c.id} className="flex flex-col items-center" style={{ width: 52 }}>
                        <Thumb card={c} ring={tag === "crew card" ? "#f5c36b" : undefined} title={tag ? `${nameOf(c.currentLabel)} · ${tag}` : undefined} />
                        {tag && <div className="text-[9px] text-center leading-tight" style={{ color: MUTED }}>{tag}</div>}
                      </div>
                    );
                  })}
                  {list.length > MAX_THUMBS && <span className="text-[11px] self-center" style={{ color: MUTED }}>+{list.length - MAX_THUMBS} more</span>}
                </div>
              </div>
            ))}
          </div>
          {kept.length > 0 && (
            <div className="mt-2 flex flex-col gap-0.5">
              {kept.map((c) => (
                <div key={c.id} className="text-[11px]" style={{ color: MUTED }}>Kept {nameOf(c.currentLabel)}: “{c.includeReason}”</div>
              ))}
            </div>
          )}
          {world.excluded.length > 0 && (
            <div className="mt-2" data-testid="hatch-aside">
              <div className="text-[12px] font-bold mb-1" style={{ color: INK }}>Set aside · {world.excluded.length} (not teaching)</div>
              <div className="flex flex-col gap-1">
                {world.excluded.map((c) => (
                  <div key={c.id} className="flex items-center gap-2">
                    <Thumb card={c} ring="#d9d4e6" />
                    <span className="text-[11px]" style={{ color: MUTED }}>
                      named {nameOf(c.currentLabel)}{c.excludeReason ? ` · “${c.excludeReason}”` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {world.latestModel && (
            <div className="text-[11px] mt-2" style={{ color: MUTED }}>
              Latest version: {modelNumber(world, world.latestModel.id)}{world.stale ? " · changed since it was taught" : ""}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

/** One run: version (counted across lessons, as the child sees it), score, and
 *  each answer by name. */
function RunView({ run, world, onThisStep }: { run: HatchRun; world: HatchWorld; onThisStep: boolean }) {
  const scored = run.items.filter((i) => i.status === "scored");
  const right = scored.filter((i) => i.predicted === i.expected).length;
  const version = modelNumber(world, run.modelId);
  const testSet = world.testSets.find((t) => t.id === run.testSetId);
  return (
    <Section title={`${onThisStep ? "Run on this step" : "The run they read on this step"}${version > 0 ? ` · Hatch version ${version}` : ""}`} testid="hatch-run">
      <div className="text-[12px] mb-2" style={{ color: INK }}>
        {scored.length > 0 ? <><b>{right} of {scored.length}</b> right</> : "No answers scored"}
        {testSet ? <span style={{ color: MUTED }}> · test set “{testSet.name}”</span> : null}
        {typeof run.predictedMatches === "number" && (
          <span style={{ color: MUTED }}> · they guessed {run.predictedMatches} before running</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {run.items.slice(0, MAX_THUMBS).map((item, i) => {
          const c = world.cards.get(item.cardId);
          const ok = item.status === "scored" && item.predicted === item.expected;
          const ring = item.status !== "scored" ? "#d9d4e6" : ok ? "#7fd18b" : "#f08aa3";
          const said = item.predicted ? nameOf(item.predicted) : "no answer";
          return (
            <div key={`${item.cardId}-${i}`} className="flex flex-col items-center gap-0.5" style={{ width: 72 }}>
              {c ? <Thumb card={c} ring={ring} title={`${nameOf(item.expected)} → ${said}`} /> : <div style={{ width: 40, height: 40 }} />}
              <div className="text-[10px] text-center leading-tight" style={{ color: MUTED }}>
                {nameOf(item.expected)} → <span style={{ color: ok ? "var(--ctp-green)" : INK }}>{item.predicted ? said : "?"}</span>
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
      <GhostGrid run={run} />
    </Section>
  );
}

/** The Ghost Map: what each kind of drawing was answered as (rows = what it
 *  was, columns = what Hatch said), rebuilt from the run itself. */
function GhostGrid({ run, mark }: { run: HatchRun; mark?: string }) {
  // what Hatch said, judged by the child or not
  const scored = run.items.filter((i) => i.predicted);
  const rows = [...new Set(scored.map((i) => i.expected))];
  const cols = [...new Set(scored.map((i) => i.predicted!))];
  if (rows.length < 2 && cols.length < 2) return null;
  const n = (r: string, c: string) => scored.filter((i) => i.expected === r && i.predicted === c).length;
  return (
    <table className="mt-2 text-[10.5px]" style={{ color: INK, borderCollapse: "collapse" }} data-testid="hatch-grid">
      <thead>
        <tr>
          <th className="px-1 text-left" style={{ color: MUTED, fontWeight: 600 }}>was ↓ / said →</th>
          {cols.map((c) => <th key={c} className="px-1" style={{ color: MUTED, fontWeight: 600 }}>{nameOf(c)}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r}>
            <td className="px-1" style={{ color: MUTED }}>{nameOf(r)}</td>
            {cols.map((c) => (
              <td key={c} className="px-1 text-center" style={{
                background: mark === `${r}>${c}` ? "rgba(203,166,247,0.25)" : r === c ? "rgba(166,227,161,0.15)" : n(r, c) ? "rgba(243,139,168,0.15)" : undefined,
                fontWeight: mark === `${r}>${c}` ? 800 : 500,
              }}>{n(r, c) || ""}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const JOURNAL_WHY: Record<string, string> = {
  "close-example": "It looks close to one of its examples",
  "never-taught": "It was never taught this kind of thing",
  "only-its-names": "It can only pick one of its own names",
  careless: "Hatch was being careless",
};

/** A record the child wrote about their Hatch's evidence (L7-L9), in words. */
function NoteWork({ note, world }: { note: HatchNote; world: HatchWorld }) {
  const d = (note.data ?? {}) as Record<string, unknown>;
  const v = note.modelId ? modelNumber(world, note.modelId) : 0;
  const ofV = v > 0 ? ` (version ${v})` : "";
  const c = note.cardId ? world.cards.get(note.cardId) : undefined;
  const lines: string[] = [];
  let title = "Their record";
  if (note.kind === "journal") {
    title = "Ghost Journal row";
    lines.push(`Hatch said ${nameOf(str(d.answer))} for a ${nameOf(str(d.expected)).toLowerCase()} drawing${ofV}.`);
    if (str(d.judgment)) lines.push(`They judged it: ${d.judgment === "matches" ? "matches" : d.judgment === "different" ? "different" : "not sure"}.`);
    if (note.choice) lines.push(`Why: “${JOURNAL_WHY[note.choice] ?? note.choice}”`);
  } else if (note.kind === "limit") {
    title = "Honest limit";
    lines.push(`“${str(d.label) ?? note.choice ?? ""}”${ofV}`);
  } else if (note.kind === "grid-read") {
    title = "Ghost Map reading";
    const [was, said] = (str(d.cell) ?? "").split(">");
    if (was && said) lines.push(was === said ? `They read the ${nameOf(was)} cell: answered right.` : `They read the cell where ${nameOf(was)} drawings were answered ${nameOf(said)}.`);
    if (str(d.label)) lines.push(`Their explanation: “${d.label}”`);
  } else if (note.kind === "report") {
    title = `Report${ofV}`;
    lines.push(note.choice === "repair" ? "Decision: repair it, then check again." : "Decision: keep it as it is.");
    if (num(d.matched) !== null && num(d.tested) !== null) lines.push(`${d.matched} of ${d.tested} matched.`);
    if (Array.isArray(d.labels)) for (const w of d.labels) lines.push(`Watch out: “${String(w)}”`);
  } else if (note.kind === "exhibit") {
    title = "My Exhibit";
    if (num(d.version) !== null) lines.push(`Version ${d.version}: ${d.matched ?? "?"} of ${d.tested ?? "?"} matched.`);
    if (str(d.visitor)) lines.push(`Visitor test: ${d.visitor}.`);
    if (str(d.repairCheck)) lines.push(`Repair check: ${d.repairCheck}.`);
    if (str(d.decision)) lines.push(`Decision: ${d.decision}.`);
    if (str(d.observation)) lines.push(`Observation: “${d.observation}”`);
    if (str(d.explanation)) lines.push(`Explanation: “${d.explanation}”`);
    if (Array.isArray(d.watchOuts)) for (const w of d.watchOuts) lines.push(`Watch out: “${String(w)}”`);
  }
  const run = note.kind === "grid-read" && note.runId ? world.runs.find((r) => r.id === note.runId) : undefined;
  return (
    <Section title={`On this step · ${title}`} testid="hatch-note">
      <div className="flex gap-2 items-start">
        {c && <Thumb card={c} />}
        <div className="flex flex-col gap-0.5">
          {lines.map((l, i) => <div key={i} className="text-[12px]" style={{ color: INK }}>{l}</div>)}
        </div>
      </div>
      {run && <GhostGrid run={run} mark={str(d.cell) ?? undefined} />}
    </Section>
  );
}

/** "queue2-rocket" → "rocket"; "dup2-robot-b" → "robot card B"; a child's own
 *  card id (`<lesson>:c3…`) → its name in their collection. */
function itemName(id: string, world?: HatchWorld): string {
  if (id.includes(":")) {
    const c = world?.cards.get(id);
    return c ? `their ${nameOf(c.currentLabel).toLowerCase()} drawing` : "their drawing";
  }
  const rest = id.replace(/^[a-z]+\d+-/, "");
  const parts = rest.split("-");
  const last = parts[parts.length - 1];
  if (parts.length > 1 && /^[a-z]$/.test(last)) return `${parts.slice(0, -1).join(" ")} card ${last.toUpperCase()}`;
  return parts.join(" ");
}
function num(v: unknown) { return typeof v === "number" ? v : null; }
function str(v: unknown) { return typeof v === "string" ? v : null; }
/** A board's guess: a number, a class, or one of the child's cards. */
const guessWords = (v: unknown, world: HatchWorld) =>
  typeof v === "string" ? (v.includes(":") ? itemName(v, world) : nameOf(v)) : String(v);

/** Each board's saved record in the teacher's words (HatchStage recordHatchLab
 *  kinds). An unknown kind shows its title only, never raw fields. */
const LAB_WORDS: Record<string, { title: string; lines?: (d: Record<string, unknown>, w: HatchWorld) => string[] }> = {
  "mixed-queue": { title: "Sort the queue" },
  "duplicate": { title: "Find the copy", lines: (d) => [
    str(d.removed) ? `Removed ${itemName(String(d.removed))}, the copy.` : "",
    num(d.claim) !== null ? `Fixed the shelf's claim to ${d.claim}.` : "",
  ] },
  "fresh-start": { title: "Started My Hatch here", lines: () => ["They chose to start My Hatch on this step."] },
  "keep-unchanged": { title: "Kept My Hatch as it is", lines: (d) => [str(d.reason) ? `Why: “${d.reason}”` : ""] },
  "label-fix": { title: "Fixed card names", lines: (d) => [Array.isArray(d.renamed) ? `Renamed ${d.renamed.length} ${d.renamed.length === 1 ? "card" : "cards"}.` : ""] },
  "lab-predict": { title: "Predicted, then checked", lines: (d, w) => [d.predicted !== undefined && d.predicted !== null ? `Their guess: ${guessWords(d.predicted, w)}.` : ""] },
  "control": { title: "Checked a control drawing", lines: (d) => [d.noSharedMatch ? "Recorded: none matched both times." : "Inspected one drawing as a control."] },
  "report-denominator": { title: "Wrote the report's numbers", lines: (d) => [num(d.matched) !== null && num(d.tested) !== null ? `${d.matched} of ${d.tested} matched.` : ""] },
  "provenance-fix": { title: "Fixed a leaked test drawing", lines: (d) => [str(d.claim) ? `Claim: ${d.claim}.` : ""] },
  "practice-copy": { title: "Made a practice copy of My Hatch" },
  "sabotage": { title: "Broke the practice copy on purpose", lines: (d, w) => {
    const dmg = d.damaged as { from?: string; to?: string } | undefined;
    return [dmg?.from && dmg?.to ? `Renamed one card from ${nameOf(dmg.from)} to ${nameOf(dmg.to)}.` : "", d.predicted !== undefined ? `Their guess: ${guessWords(d.predicted, w)}.` : ""];
  } },
  "junk-fix": { title: "Removed a junk drawing" },
  "sabotage-report": { title: "Wrote the sabotage report" },
  "style-case": { title: "Found the weaker style", lines: (d) => [str(d.weaker) ? `Weaker group: ${d.weaker}.` : "", str(d.addition) ? `Added: ${d.addition}.` : ""] },
  "style-audit-note": { title: "Style audit note", lines: (d) => [str(d.note) ? `“${d.note}”` : ""] },
  "dashboard-fix": { title: "Fixed the dashboard", lines: (d) => [str(d.conclusion) ? `“${d.conclusion}”` : ""] },
  // L7-L9
  // Each row: the drawing, what the CHILD said it really is, what HATCH answered,
  // and the child's verdict on that answer. Said apart, so Hatch's answers never
  // read as the child's labels (G1-5 verify: "Fins → Rocket" looked like theirs).
  "ghost-tray": { title: "Checked six drawings on Lab Hatch", lines: (d) => {
    const rows = Array.isArray(d.rows) ? (d.rows as { kind?: string; read?: string | null; answer?: string | null; judgment?: string }[]) : [];
    const verdict = (j?: string) => (j === "matches" ? "matches" : j === "different" ? "different" : j === "unclear" ? "can't tell" : "not judged");
    const wrong = rows.filter((r) => r.judgment && r.judgment !== "matches").length;
    return [
      ...rows.map((r) =>
        `${nameOf(r.kind ?? null)} drawing: they said it is ${r.read === "unclear" ? "can't tell" : nameOf(r.read ?? null)} · Hatch answered ${nameOf(r.answer ?? null)} · their verdict: ${verdict(r.judgment)}`),
      rows.length ? `They marked ${wrong} of ${rows.length} of Hatch's answers as not matching.` : "",
      str(d.reason) ? `Why a close match can be wrong: “${d.reason}”` : "",
    ];
  } },
  "else-repair": { title: "Added a Something Else tray", lines: (d) => {
    const b = d.before as { robot?: string; other?: string } | undefined;
    const a = d.after as { robot?: string; other?: string } | undefined;
    return [
      num(d.moved) !== null ? `Moved ${d.moved} ${d.moved === 1 ? "card" : "cards"} into Something Else.` : "",
      b && a ? `Before: robot → ${nameOf(b.robot)}, other → ${nameOf(b.other)}. After: robot → ${nameOf(a.robot)}, other → ${nameOf(a.other)}.` : "",
    ];
  } },
  "report-fix": { title: "Fixed a pooled report", lines: (d) => [
    str(d.pooled) && str(d.fixed) ? `Pooled score ${d.pooled} → this tray only ${d.fixed}.` : "",
    num(d.version) !== null ? `For version ${d.version}.` : "",
  ] },
  "stale-exhibit": { title: "Spotted an out-of-date exhibit", lines: (d) => [str(d.old) && str(d.now) ? `Old score ${d.old}, now ${d.now}.` : ""] },
};

/** One board's saved record: what the child chose for each item, how many wrong
 *  tries it took, or the board's own summary. Never raw ids. */
function LabWork({ lab, world }: { lab: HatchLab; world: HatchWorld }) {
  const data = lab.data as { choices?: Record<string, unknown>; wrongTries?: unknown } & Record<string, unknown>;
  const words = LAB_WORDS[lab.kind];
  const title = words?.title ?? lab.kind.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  const choices = data.choices && typeof data.choices === "object" ? Object.entries(data.choices) : [];
  const wrong = typeof data.wrongTries === "number" ? data.wrongTries : null;
  const lines = words?.lines ? words.lines(data, world).filter(Boolean) : [];
  return (
    <Section title={`Board work on this step · ${title}`} testid="hatch-lab">
      {choices.length > 0 && (
        <div className="flex flex-col gap-0.5 mb-1">
          {choices.map(([item, answer]) => (
            <div key={item} className="text-[12px]" style={{ color: INK }}>
              <span style={{ color: MUTED }}>{itemName(item, world)} → </span>{String(answer) === "aside" ? "set aside" : nameOf(String(answer)).toLowerCase()}
            </div>
          ))}
        </div>
      )}
      {lines.map((l, i) => <div key={i} className="text-[12px]" style={{ color: INK }}>{l}</div>)}
      {wrong !== null && (
        <div className="text-[11px]" style={{ color: MUTED }}>{wrong === 0 ? "Right first time" : `${wrong} wrong ${wrong === 1 ? "try" : "tries"} before getting it`}</div>
      )}
      {choices.length === 0 && lines.length === 0 && wrong === null && (
        <div className="text-[12px]" style={{ color: MUTED }}>Done.</div>
      )}
    </Section>
  );
}
