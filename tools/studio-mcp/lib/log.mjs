// The module's run log and its scorecard. Every check, critique, publish and review is one line in
// modules/<M>/runs.jsonl (append-only; .gitattributes merges it by union, so two branches never fight over it), and
// SCORECARD.md is rebuilt from that log every time: the history of every lesson, what the critic found, what Suneet
// found, whether they agreed, and what it cost. The evals plan (docs/studio/EVALS.md) is measured from this file.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ROOT, lessonKey, moduleDir } from "./paths.mjs";

/** Problem types, from the failure log in docs/studio/EVALS.md. Critics and Suneet's labels use the same list. */
export const MODES = {
  F1: "learning in the notes; thin slides",
  F2: "too much teacher talk for the 60 minutes",
  F3: "vague line that teaches nothing",
  F4: "empty space or small text on a slide",
  F5: "required curriculum skill or term not taught",
  F6: "a check gives the answer away",
  F7: "spelling or words rules",
  F8: "wrong or unproven claim about the AI",
  F9: "too hard or unclear for the age",
  other: "other",
};

// One log per lesson (decks/NN/runs.jsonl) and one for the module's own events (runs.jsonl), so lessons made on
// separate branches never write the same file (Suneet, 2026-12-08: one branch per lesson). SCORECARD.md is rebuilt
// from all of them and is not committed (.gitignore): a generated file that every branch rewrote clashed on merge.
const logFile = (m, lesson) => (lesson === undefined ? join(moduleDir(m), "runs.jsonl") : join(moduleDir(m), "decks", lessonKey(lesson), "runs.jsonl"));
const parse = (p) => (existsSync(p) ? readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : []);

export function readLog(moduleId) {
  const decks = join(moduleDir(moduleId), "decks");
  const files = [logFile(moduleId), ...(existsSync(decks) ? readdirSync(decks).map((k) => join(decks, k, "runs.jsonl")) : [])];
  const seen = new Set();
  return files.flatMap(parse).filter((e) => { const k = JSON.stringify(e); return seen.has(k) ? false : seen.add(k); })
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

export function logEvent(moduleId, ev) {
  const line = { at: ev.at ?? new Date().toISOString(), ...ev, ...(ev.lesson !== undefined ? { lesson: lessonKey(ev.lesson) } : {}) };
  const file = logFile(moduleId, ev.lesson);
  mkdirSync(join(file, ".."), { recursive: true });
  appendFileSync(file, JSON.stringify(line) + "\n");
  writeScorecard(moduleId);
  return line;
}

export const checkMode = (m) => {
  if (m && !(m in MODES)) throw new Error(`mode must be one of ${Object.keys(MODES).join(", ")} (${Object.values(MODES).join("; ")})`);
  return m || "other";
};

const n = (x) => (x === undefined || x === null || x === "" ? "" : String(x));
const usd = (x) => (x ? `$${x.toFixed(2)}` : "");

/** Rebuild SCORECARD.md from the log. Returns its text. */
export function writeScorecard(moduleId) {
  const log = readLog(moduleId);
  const lessons = [...new Set(log.filter((e) => e.lesson).map((e) => e.lesson))].sort();
  const rows = [], agree = [], modeCount = {};
  for (const k of lessons) {
    const ev = log.filter((e) => e.lesson === k);
    const pubs = ev.filter((e) => e.event === "published");
    const last = pubs.at(-1);
    const crit = ev.filter((e) => e.event === "critique");
    const reviews = ev.filter((e) => e.event === "review");
    const verdictOf = (pr) => {
      const rs = reviews.filter((r) => r.pr === pr);
      if (rs.some((r) => r.outcome === "rejected")) return "rejected";
      const changed = rs.some((r) => ["comments", "changes requested"].includes(r.outcome));
      if (rs.some((r) => r.outcome === "approved")) return changed ? "approved after changes" : "approved as sent";
      return changed ? "changes asked" : "waiting";
    };
    const cost = ev.filter((e) => e.event === "cost");
    rows.push(`| ${k} | ${n(last?.pass ?? ev.at(-1)?.pass)} | ${pubs.length} | ${n(last?.slides)} | ${last ? `${last.slideWords} / ${last.notesWords}` : ""} | ${n(last?.talkMinutes)} | ${crit.length} | ${crit.reduce((s, c) => s + (c.counts?.P0 ?? 0) + (c.counts?.P1 ?? 0), 0)} | ${last ? verdictOf(last.pr) : ""} | ${usd(cost.reduce((s, c) => s + (c.usd ?? 0), 0))} ${cost.length ? `/ ${cost.reduce((s, c) => s + (c.minutes ?? 0), 0)} min` : ""} |`);
    // Did the critic agree with Suneet? Publishing needs the critic's pass, so every reviewed version is one where the
    // critic said pass: Suneet approving it is agreement; rejecting it or asking for changes is a miss.
    for (const p of pubs) {
      const outcome = verdictOf(p.pr);
      if (outcome !== "waiting") agree.push({ lesson: k, pr: p.pr, version: p.version, outcome, missed: ev.filter((x) => x.event === "label" && x.pr === p.pr && x.by === "Suneet").map((x) => x.mode) });
    }
  }
  for (const e of log) {
    if (e.event === "critique") for (const [m, c] of Object.entries(e.modes ?? {})) (modeCount[m] ??= { critic: 0, suneet: 0, builder: 0 }).critic += c;
    if (e.event === "label") { const who = e.by === "Suneet" ? "suneet" : "builder"; (modeCount[e.mode] ??= { critic: 0, suneet: 0, builder: 0 })[who]++; }
  }
  const agreed = agree.filter((a) => a.outcome === "approved as sent").length;
  // The module's own gates (module.json), read directly so the log stays free of the gate logic.
  let gate = null;
  try { gate = JSON.parse(readFileSync(join(moduleDir(moduleId), "module.json"), "utf8")); } catch {}
  const modCrit = log.filter((e) => e.event === "critique" && e.target === "module");
  const moduleLines = [
    "## The module", "",
    `- **Stage:** ${gate?.stage ?? "learning"} (G1 learning plan, G2 story and project, G3 stress test, then open for lessons).`,
    `- **Approved by Suneet:** ${gate?.approvals?.length ? gate.approvals.map((a) => `${a.gate} on ${a.at} (PR ${a.pr})`).join("; ") : "nothing yet"}.`,
    `- **Module critiques:** ${modCrit.length}${modCrit.length ? ` (${modCrit.map((c) => `${c.gate}${c.lens ? `/${c.lens}` : ""}: ${c.verdict}`).join(", ")})` : ""}.`,
    ...(gate?.inReview ? [`- **Waiting for Suneet:** ${gate.inReview.gate}, PR ${gate.inReview.pr}.`] : []),
    `- **Pilot lesson:** ${gate?.pilot ?? "01"}: reviewed by Suneet pass by pass. The others are reviewed once, finished.`, "",
  ];
  const text = [
    `# ${moduleId} scorecard`, "",
    `Generated from \`runs.jsonl\` by the Lesson Studio; do not edit by hand. Last event: ${log.at(-1)?.at?.slice(0, 16).replace("T", " ") ?? "none"} UTC.`, "",
    ...moduleLines,
    "## Lessons", "",
    "| Lesson | Pass | Versions sent to Suneet | Slides | Words on slides / in notes | Teacher talk (min) | Critic rounds | P0+P1 found by the critic | Suneet's verdict | Cost (API-price estimate) / time |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...(rows.length ? rows : ["| | | | | | | | | No lessons yet | |"]), "",
    "## Did the critic agree with Suneet?", "",
    `Every version sent to Suneet had already passed the critic. **${agreed} of ${agree.length}** reviewed versions were approved as sent.`, "",
    "| Lesson | Version | PR | Suneet | Problems Suneet found that the critic passed |", "| --- | --- | --- | --- | --- |",
    ...(agree.length ? agree.map((a) => `| ${a.lesson} | ${n(a.version)} | ${n(a.pr)} | ${a.outcome} | ${a.missed.map((m) => `${m} ${MODES[m] ?? ""}`).join("; ")} |`) : ["| | | | No reviewed versions yet | |"]), "",
    "## Problems found, by type", "",
    "| Type | | Critic | Suneet | Builder review |", "| --- | --- | --- | --- | --- |",
    ...Object.entries(MODES).filter(([m]) => modeCount[m]).map(([m, d]) => `| ${m} | ${d} | ${modeCount[m].critic} | ${modeCount[m].suneet} | ${modeCount[m].builder} |`),
    ...(Object.keys(modeCount).length ? [] : ["| | No problems logged yet | | | |"]), "",
    "## Recent events", "",
    ...log.slice(-15).reverse().map((e) => `- ${String(e.at).slice(0, 16).replace("T", " ")} · ${e.lesson ? `lesson ${e.lesson} · ` : ""}${e.event}${e.pass ? ` (${e.pass})` : ""}${e.verdict ? `: ${e.verdict}` : ""}${e.outcome ? `: ${e.outcome}` : ""}${e.pr ? ` · PR ${e.pr}` : ""}${e.mode ? ` · ${e.mode} ${MODES[e.mode] ?? ""}` : ""}${e.note ? ` · ${e.note}` : ""}`),
  ].join("\n") + "\n";
  writeFileSync(join(moduleDir(moduleId), "SCORECARD.md"), text);
  return text;
}

export const scorecardPath = (m) => relative(ROOT, join(moduleDir(m), "SCORECARD.md"));
