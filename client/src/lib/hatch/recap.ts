/* The M7 "My Hatch" recap lines: the evidence card and the line for someone
 * at home, built ONLY from the child's saved ledger. Pure (no DOM, no store),
 * so the claims they make are unit-tested (hatch.test.ts). The pictures that
 * draw them live in components/concepts/HatchDiagrams.tsx.
 */
import { modelNumber, type HatchWorld } from "./fold";
import { hatchReport, hatchSecondCheckLabel } from "./evidence";

const NAME: Record<string, string> = { rocket: "Rocket", robot: "Robot", donut: "Donut", else: "Something Else" };

/** Word-wrap each line to `maxW`. A single word longer than the width is
 *  broken by characters so it still fits; no text is dropped. */
export function wrapLines(lines: string[], fs: number, maxW: number, measure: (t: string, fs: number) => number): string[] {
  const out: string[] = [];
  for (const line of lines) {
    let cur = "";
    for (const word of line.split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${word}` : word;
      if (measure(next, fs) <= maxW) { cur = next; continue; }
      if (cur) out.push(cur);
      if (measure(word, fs) <= maxW) { cur = word; continue; }
      let piece = "";
      for (const ch of word) {
        if (measure(piece + ch, fs) > maxW && piece) { out.push(piece); piece = ch; } else piece += ch;
      }
      cur = piece;
    }
    out.push(cur);
  }
  return out;
}


export type Evidence = { lines: string[]; thumbs: string[]; empty: boolean; parent: string[] };

/** The exhibit note's visitor-test source, read from fields the board saved.
 *  Older notes (saved before the fields existed) fall back to the saved
 *  `visitor` value, which always begins "practice drawings (solo)" for solo. */
export function exhibitVisitorSource(d: { visitorSource?: string; visitor?: string }): "solo-practice" | "partner" | "none" {
  if (d.visitorSource === "solo-practice" || d.visitorSource === "partner") return d.visitorSource;
  if (!d.visitor || d.visitor === "not run") return "none";
  return d.visitor.startsWith("practice drawings (solo)") ? "solo-practice" : "partner";
}

export function evidenceFor(world: HatchWorld, lessonId: string): Evidence {
  const here = (lid: string) => lid === lessonId;
  const learnerHere = [...world.cards.values()].filter((c) => here(c.lessonId) && c.source === "learner" && !c.removed);
  const teachHere = learnerHere.filter((c) => c.intent === "teach");
  const model = world.latestModel;
  const v = model ? modelNumber(world, model.id) : 0;
  const runsHere = world.runs.filter((r) => here(r.lessonId));
  const lastRun = runsHere[runsHere.length - 1];
  const thumbs = (lessonId.includes("l3") ? learnerHere.filter((c) => c.intent === "test") : teachHere).slice(-6).map((c) => c.b64);
  const lines: string[] = [];
  const parent: string[] = [];
  if (lessonId.includes("l1")) {
    if (!teachHere.length) return { lines: ["No cards saved in this lesson on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const j = lastRun?.items[0];
    lines.push(`You drew and named ${teachHere.length} teaching card${teachHere.length === 1 ? "" : "s"}.`);
    lines.push(v ? `My Hatch is saved as version ${v}.` : "My Hatch is not taught yet.");
    if (j) lines.push(`You checked one new drawing: it said ${NAME[j.predicted ?? ""] ?? "nothing"}, you said "${j.judgment === "matches" ? "matches" : j.judgment === "different" ? "different" : "not sure"}".`);
    parent.push(`Today your child drew and named ${teachHere.length} card${teachHere.length === 1 ? "" : "s"},`, `taught My Hatch${v ? ` (version ${v})` : ""}${j ? " and checked one prediction." : ". The check is still to do."}`);
  } else if (lessonId.includes("l2")) {
    const per = (k: string) => world.teaching.filter((c) => c.currentLabel === k).length;
    const aside = world.excluded.filter((c) => here(c.lessonId));
    const crew = world.teaching.some((c) => c.source === "prepared");
    if (!world.teaching.length) return { lines: ["No collection saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    lines.push(`Your collection: ${per("rocket")} rockets, ${per("robot")} robots, ${per("donut")} donuts.`);
    lines.push(aside.length ? `You set ${aside.length} aside: "${aside[0].excludeReason ?? "no reason saved"}".` : "Nothing set aside yet.");
    lines.push(v ? `Taught as version ${v}${crew ? ", with crew cards marked." : "."}` : "Not taught yet.");
    parent.push(`Today your child chose which drawings to teach`, `and set ${aside.length} aside with a reason${crew ? " (some cards came from the crew)." : "."}`);
  } else if (lessonId === "blip-l9-drop-day") {
    // My Exhibit, from the saved exhibit note only. An exhibit for an older
    // version is history and is said to be.
    const ex = world.notes.filter((n) => n.lessonId === lessonId && n.kind === "exhibit").slice(-1)[0];
    if (!ex) return { lines: ["No exhibit saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const d = ex.data as { version: number; matched: number; tested: number; tray?: string; decision: string; visitor?: string; visitorSource?: string; repairCheck?: string | null; explanation?: string };
    const current = ex.modelId === model?.id;
    const source = exhibitVisitorSource(d);
    lines.push(`My Exhibit: version ${d.version}, ${d.matched} of ${d.tested} matched${d.tray ? ` on the ${d.tray}` : ""}${current ? "." : " (history now)."}`);
    lines.push(d.decision.startsWith("changed") ? "You changed it, then checked it again." : "You kept it as it was.");
    // From the saved source, never from how a sentence happens to start. The
    // app knows a partner pseudonym was picked, not who really drew.
    lines.push(source === "solo-practice" ? `Visitor test: solo practice with prepared drawings, ${d.visitor?.split(": ")[1] ?? "saved"}.`
      : source === "partner" ? `Visitor test: a partner's drawings (${d.visitor}).` : "Visitor test: not run.");
    if (d.repairCheck) lines.push(`Repair check: ${d.repairCheck}.`);
    if (d.explanation) lines.push(`Limit: ${d.explanation}`);
    // Only what was recorded: a version, a score, who tested, a chosen limit.
    parent.push(
      `Today your child showed My Hatch (version ${d.version}): ${d.matched} of ${d.tested} matched on its report.`,
      `${source === "solo-practice" ? "They tested it alone on prepared practice drawings" : source === "partner" ? "A partner tested it with new drawings" : "The visitor test is still to do"}${d.explanation ? ", and they chose one honest limit to show with it." : "."}`,
    );
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l8-ghost-map") {
    // The current report (its version, tray and run) and the grid read. A
    // report on an older version is history and is said to be.
    const notes = world.notes.filter((n) => n.lessonId === lessonId);
    const rep = notes.filter((n) => n.kind === "report").slice(-1)[0];
    const read = notes.filter((n) => n.kind === "grid-read").slice(-1)[0];
    const fix = world.labs.filter((x) => x.lessonId === lessonId && x.kind === "report-fix").slice(-1)[0]?.data as { fixed: string } | undefined;
    if (!rep && !read) return { lines: ["No Ghost Map or report saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const current = !!rep && rep.modelId === model?.id;
    const r = rep?.data as { matched: number; tested: number; labels: string[] } | undefined;
    if (rep && r) {
      const tray = world.testSets.find((t) => t.id === rep.testSetId)?.role === "fresh" ? " on a fresh tray" : " on the Ghost Map tray";
      lines.push(`Report: version ${modelNumber(world, rep.modelId!)}${tray}, ${r.matched} of ${r.tested} matched${current ? "." : " (history now)."}`);
      lines.push(`Watch out: ${r.labels[0]}.`);
    } else lines.push("Report: not saved yet.");
    // Short, fixed lines per saved choice: these SVG lines do not wrap.
    const READ_LINE: Record<string, string> = {
      "closer-example": "Grid: a mistake traced to a closer example.",
      "never-taught": "Grid: outside objects took its closest name.",
      sample: "Grid: every scored drawing matched; a small tray.",
    };
    lines.push(read ? READ_LINE[read.choice ?? ""] ?? "Grid: read and explained." : "Grid: not read yet.");
    lines.push(fix ? `Practice report fixed: ${fix.fixed}.` : "Practice report: not fixed yet.");
    parent.push(`Today your child made a report for My Hatch${rep ? ` (version ${modelNumber(world, rep.modelId!)})` : ""}`, r ? `with ${r.matched} of ${r.tested} matched and two watch-outs.` : "and is still finishing it.");
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l7-ghosts") {
    // The Ghost Journal and the limit note are the child's own records.
    const notes = world.notes.filter((n) => n.lessonId === lessonId);
    const journal = notes.filter((n) => n.kind === "journal");
    const limit = notes.filter((n) => n.kind === "limit").slice(-1)[0];
    const tray = world.labs.filter((x) => x.lessonId === lessonId && x.kind === "ghost-tray").slice(-1)[0];
    const elseTaught = !!model && model.classOrder.includes("else");
    if (!journal.length && !limit && !tray) return { lines: ["No Ghost Journal saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    lines.push(tray ? "Lab Hatch: a close match still gave the mailbox the wrong name." : "Lab tray: not done yet.");
    const versions = new Set(journal.map((n) => n.modelId)).size;
    lines.push(`Ghost Journal: ${journal.length} wrong name${journal.length === 1 ? "" : "s"}${versions > 1 ? `, on ${versions} versions` : ""}.`);
    lines.push(elseTaught ? `My Hatch version ${v} has a Something Else name.` : `My Hatch version ${v} has three names.`);
    lines.push(limit ? `Limit: ${String((limit.data as { label: string }).label)}.` : "Limit note: not saved yet.");
    parent.push(`Today your child tested My Hatch on things it was never taught`, `and wrote down ${journal.length} wrong name${journal.length === 1 ? "" : "s"}${limit ? " and one honest limit." : "."}`);
    return { lines, thumbs: [...new Set(journal.map((n) => n.cardId ?? ""))].map((id) => world.cards.get(id)?.b64 ?? "").filter(Boolean).slice(0, 5), empty: false, parent };
  } else if (lessonId === "blip-l6-unfair") {
    // Per-style results from the saved audit; prepared cases named as practice.
    const lab = (kind: string) => world.labs.filter((x) => x.lessonId === lessonId && x.kind === kind).slice(-1)[0]?.data as Record<string, unknown> | undefined;
    const audit = lab("style-audit-note") as { before: Record<string, { m: number; t: number }>; after: Record<string, { m: number; t: number }> | null; gap: boolean; note: string } | undefined;
    const kase = lab("style-case") as { weaker: string } | undefined;
    const dash = lab("dashboard-fix") as unknown;
    if (!audit) return { lines: ["No style audit saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const fmt = (o: Record<string, { m: number; t: number }>) => Object.entries(o).map(([g, s]) => `${g === "boxy" ? "boxy" : "round"} ${s.m} of ${s.t}`).join(", ");
    lines.push(`My Hatch on the style tray: ${fmt(audit.before)}.`);
    lines.push(audit.after ? `After your example, same tray: ${fmt(audit.after)}.` : "No gap seen on these drawings.");
    lines.push(`Practice: ${kase ? `${kase.weaker === "boxy" ? "boxy" : "round"} robots missed` : "case not done"}${dash ? "; dashboard fixed." : "."}`);
    parent.push(`Today your child scored each drawing style on its own:`, `${fmt(audit.after ?? audit.before)}, on these drawings.`);
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l5-break-it") {
    // Everything here is a practice copy; the lines say so and read only labs facts.
    const lab = (kind: string) => world.labs.filter((x) => x.lessonId === lessonId && x.kind === kind).slice(-1)[0]?.data as Record<string, unknown> | undefined;
    const sab = lab("sabotage") as { damaged: { from: string; to: string }; before: { got: string }[]; after: { got: string }[] } | undefined;
    const rep = lab("sabotage-report") as { reason: string; copyFate: string; watchOut: string; myHatch: { sameAsCopy: boolean } } | undefined;
    const junk = lab("junk-fix") as { after: { check: string } } | undefined;
    if (!sab) return { lines: ["No practice copy broken on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const changed = sab.after.filter((a, i) => a.got !== sab.before[i].got).length;
    // Short lines: these SVG text lines do not wrap (a long one ran off the card).
    lines.push(`Practice copy: a ${NAME[sab.damaged.from] ?? sab.damaged.from} card renamed ${NAME[sab.damaged.to] ?? sab.damaged.to}.`);
    lines.push(changed ? `${changed} test answer${changed === 1 ? "" : "s"} changed.` : "No test answer changed.");
    lines.push(junk ? `Junk removed: the rocket reads ${NAME[junk.after.check] ?? junk.after.check}.` : "Junk repair: not done yet.");
    lines.push(rep ? `Copy ${rep.copyFate === "discard" ? "discarded" : "kept"}. My Hatch ${rep.myHatch.sameAsCopy ? "unchanged" : "never touched by it"}.` : "Report: not saved yet.");
    parent.push(`Today your child broke a PRACTICE copy on purpose:`, `${changed ? `${changed} answer${changed === 1 ? "" : "s"} changed` : "no answer changed"}${rep ? `, and they noted "${rep.watchOut}".` : "."}`);
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l4-new-eyes") {
    // Whose drawings, always: a partner (pseudonym) or the prepared town set.
    const setOf = (r: (typeof runsHere)[number]) => world.testSets.find((s) => s.id === r.testSetId);
    const check = runsHere.filter((r) => setOf(r)?.role === "check");
    const fresh = runsHere.filter((r) => setOf(r)?.role === "fresh");
    if (!check.length) return { lines: ["No other-hands test saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved test to describe yet."] };
    const who = (r: (typeof runsHere)[number]) => (setOf(r)?.name.split(": ")[1] ?? "another artist");
    const first = hatchReport(world, check[0].id)!;
    const last = hatchReport(world, check[check.length - 1].id)!;
    const fr = fresh.length ? hatchReport(world, fresh[fresh.length - 1].id) : null;
    const town = who(check[0]) === "the town set";
    lines.push(`${town ? "The town set (prepared)" : who(check[0])}: ${first.matched} out of ${first.tested} matched on version ${modelNumber(world, check[0].modelId)}.`);
    if (check.length > 1 && last.modelVersion !== first.modelVersion) lines.push(`After your change, version ${modelNumber(world, check[check.length - 1].modelId)}: ${last.matched} out of ${last.tested} (a repair check).`);
    // The second check is named by what it was, one label everywhere: only a
    // genuinely independent tray (a partner's new drawings) is "fresh".
    const frLabel = fr ? hatchSecondCheckLabel(fr.claim, who(fresh[fresh.length - 1]) === "the town set") : "";
    lines.push(fr ? `${frLabel}: ${fr.matched} out of ${fr.tested}.` : "Second check on new drawings: not done.");
    parent.push(`Today your child tested My Hatch on ${town ? "prepared town drawings" : "a partner's drawings"}:`, `${first.matched} out of ${first.tested} matched${fr ? `, then ${fr.matched} out of ${fr.tested} on ${fr.claim === "fresh" ? "fresh drawings by other hands" : "more prepared drawings (practice, not a fresh test)"}.` : "."}`);
    return { lines, thumbs: [...new Set(check.flatMap((r) => r.items.map((i) => i.cardId)))].map((id) => world.cards.get(id)?.b64 ?? "").filter(Boolean).slice(0, 6), empty: false, parent };
  } else {
    const check = runsHere.filter((r) => world.testSets.find((s) => s.id === r.testSetId)?.role === "check");
    const fresh = runsHere.filter((r) => world.testSets.find((s) => s.id === r.testSetId)?.role === "fresh");
    if (!check.length) return { lines: ["No test log saved on this screen yet."], thumbs, empty: true, parent: ["No saved test to describe yet."] };
    const first = hatchReport(world, check[0].id)!;
    const last = hatchReport(world, check[check.length - 1].id)!;
    const fr = fresh.length ? hatchReport(world, fresh[fresh.length - 1].id) : null;
    lines.push(`Version ${modelNumber(world, check[0].modelId)}: ${first.matched} out of ${first.tested} matched.`);
    if (check.length > 1 && last.modelVersion !== first.modelVersion) lines.push(`Version ${modelNumber(world, check[check.length - 1].modelId)}: ${last.matched} out of ${last.tested} (a repair check).`);
    lines.push(fr ? `Fresh check: ${fr.matched} out of ${fr.tested}${fr.claim === "fresh" ? "." : " (not a fresh test)."}` : "Fresh check: not done yet.");
    parent.push(`Today your child tested My Hatch on drawings kept out of teaching:`, `${first.matched} out of ${first.tested}${fr ? `, and ${fr.matched} out of ${fr.tested} on a fresh check.` : ". The fresh check is still to do."}`);
  }
  return { lines, thumbs, empty: false, parent };
}
