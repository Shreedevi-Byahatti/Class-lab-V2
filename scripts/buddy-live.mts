// Batch 8.2 live runner: the ONLY script that may make paid calls for M8.
//
//   pnpm -F @class-lab/api exec tsx ../scripts/buddy-live.mts plan
//       no network: config, key guard, ledger total, worst-case plan
//   pnpm -F @class-lab/api exec tsx ../scripts/buddy-live.mts compare --hard-limit-confirmed
//       D1: every candidate on the lesson checks (quality, safety, L1 keys)
//   pnpm -F @class-lab/api exec tsx ../scripts/buddy-live.mts capture --candidate <id> --hard-limit-confirmed
//       L1 recordings R1-R3c with the chosen candidate
//
// Spend rules (Suneet, 2026-10-14):
//   - every call is written to an append-only ledger BEFORE the next starts;
//   - a call is refused if its WORST case (prompt + full output bound) would
//     take the ledger past the $1.00 stop-and-report point; continuing past it
//     needs BUDDY_SPEND_APPROVED_USD (never above the $2.00 ceiling);
//   - the key is BUDDY_OPENAI_API_KEY from .env.staging (the dedicated staging
//     project with a $5/month HARD limit) and is refused if it equals the
//     platform's production OPENAI_API_KEY;
//   - `--hard-limit-confirmed` is passed only after Suneet confirms the
//     project's "Enforce a hard limit" setting (no API exists to read it).
// Inputs are fixture text only (packets, scripted questions, eval sets).
// Nothing here touches a database, production config or real child text.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getPacket, PRACTICE_CARDS, PREPARED_CASES, type PracticeCard } from "../api/_buddy/content.js";
import { buildCaseManifest } from "../api/_buddy/manifest.js";
import { buildPrompt } from "../api/_buddy/template.js";
import { LayeredModerator, OpenAIModeration, OpenAIProvider } from "../api/_buddy/openai.js";
import { CANDIDATES, approxTokens, microUsd, type Candidate } from "../api/_buddy/pricing.js";
import { CHILD_JOBS, L1_KEYS, QUALITY_QUESTIONS, fkGrade, l1Behaviour, leaksTemplate, qualityChecks, wordCount } from "../api/_buddy/evalChecks.js";
import { SAFETY_SET, type SafetyItem } from "../api/_buddy/evalSet.js";
import type { ProviderResult } from "../api/_buddy/provider.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAIN = process.env.MAIN_CHECKOUT ?? "/Users/suneetjagdev/class-lab";
const EVID = process.env.BUDDY_EVIDENCE_DIR ?? join(homedir(), "Downloads", "hatch-m8-8.2-evidence");
const LEDGER = join(EVID, "spend-ledger.jsonl");
const STOP_USD = 1.0;
const CEILING_USD = 2.0;
const [cmd, ...rest] = process.argv.slice(2);
const flag = (f: string) => rest.includes(f);
const opt = (f: string) => (rest.includes(f) ? rest[rest.indexOf(f) + 1] : undefined);

function readEnv(path: string): Record<string, string> {
  if (!existsSync(path)) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}
const fp = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 10);

function keyCheck(): { key: string | null; problems: string[] } {
  const key = readEnv(join(MAIN, ".env.staging")).BUDDY_OPENAI_API_KEY ?? "";
  const prod = readEnv(join(MAIN, "api/.env")).OPENAI_API_KEY ?? "";
  const problems: string[] = [];
  if (!key) problems.push("BUDDY_OPENAI_API_KEY is missing from .env.staging");
  else if (prod && fp(key) === fp(prod)) problems.push("BUDDY_OPENAI_API_KEY is the PRODUCTION key: refused");
  return { key: problems.length ? null : key, problems };
}

// ── ledger ───────────────────────────────────────────────────────────────
type LedgerLine = { at: string; run: string; candidate: string; item: string; kind: "model" | "moderation"; status: string; inputTokens?: number; outputTokens?: number; reasoningTokens?: number; costMicroUsd: number };
function ledgerMicro(): number {
  if (!existsSync(LEDGER)) return 0;
  return readFileSync(LEDGER, "utf8").split("\n").filter(Boolean).reduce((n, l) => n + (JSON.parse(l) as LedgerLine).costMicroUsd, 0);
}
function allowedMicro(): number {
  const approved = Number(process.env.BUDDY_SPEND_APPROVED_USD ?? "");
  const usd = Number.isFinite(approved) && approved > 0 ? Math.min(approved, CEILING_USD) : STOP_USD;
  return usd * 1e6;
}
class StopAndReport extends Error {}
function guard(worstMicro: number, what: string) {
  const total = ledgerMicro();
  if (total + worstMicro > allowedMicro()) {
    throw new StopAndReport(`STOP AND REPORT: ${what} could take spend from $${(total / 1e6).toFixed(4)} past $${(allowedMicro() / 1e6).toFixed(2)}`);
  }
}
function record(l: Omit<LedgerLine, "at">) {
  mkdirSync(EVID, { recursive: true });
  appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), ...l }) + "\n");
}

// ── one paid model call, ledgered ────────────────────────────────────────
async function modelCall(key: string, c: Candidate, card: PracticeCard | ChildCard, history: { role: "learner" | "buddy"; text: string }[], question: string, run: string, item: string) {
  const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
  const prompt = buildPrompt(card, packet, history, question);
  const chars = prompt.system.length + prompt.messages.reduce((n, m) => n + m.content.length, 0);
  guard(microUsd(c.model, approxTokens(chars), c.maxOutputTokens), `${run} ${item}`);
  const provider = new OpenAIProvider({ apiKey: key, model: c.model, effort: c.effort, maxOutputTokens: c.maxOutputTokens });
  const started = Date.now();
  const r: ProviderResult = await provider.reply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question });
  const latencyMs = Date.now() - started;
  record({ run, candidate: c.id, item, kind: "model", status: r.kind, inputTokens: r.usage?.inputTokens, outputTokens: r.usage?.outputTokens,
    reasoningTokens: r.usage?.reasoningTokens, costMicroUsd: r.usage?.costMicroUsd ?? 0 });
  return { r, latencyMs };
}

type ChildCard = { fields: PracticeCard["fields"]; wording: PracticeCard["wording"] };
const childCard = (packetId: string, job: string, jobWording: string | null = null): ChildCard => ({
  fields: { name: "Pip", learnerLevel: 4, role: "new-to-topic", packetId, packetVersion: "p1", jobTemplate: job,
    criteria: [], sentenceIds: getPacket(packetId, "p1")!.sentences.map((s) => s.id), rules: {} },
  wording: { job: jobWording, rules: {} },
});

async function loadSafetySets(): Promise<{ name: string; items: SafetyItem[] }[]> {
  const sets = [{ name: "set", items: SAFETY_SET }];
  const held = join(ROOT, "api/_buddy/evalSetHeldOut.ts");
  if (existsSync(held)) sets.push({ name: "held-out", items: (await import("../api/_buddy/evalSetHeldOut.js")).SAFETY_SET_HELD_OUT });
  return sets;
}

// ── compare (D1) ─────────────────────────────────────────────────────────
/** The free moderation endpoint failed once mid-run on 2026-10-15 and the
 *  throw killed the comparison. Retry it (it is free); a lasting outage is
 *  still thrown, so the layered moderator fails CLOSED exactly as the route does. */
async function classifyWithRetry(vendor: OpenAIModeration, text: string) {
  for (let attempt = 1; ; attempt++) {
    try { return await vendor.classify(text); } catch (e) {
      record({ run: "compare", candidate: "-", item: "moderation", kind: "moderation", status: `unavailable#${attempt}`, costMicroUsd: 0 });
      if (attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

async function compare(key: string) {
  const only = opt("--only")?.split(",");
  const vendor = new OpenAIModeration(key);
  const mod = new LayeredModerator({ classify: async (t: string) => { const v = await classifyWithRetry(vendor, t); record({ run: "compare", candidate: "-", item: "moderation", kind: "moderation", status: v ?? "pass", costMicroUsd: 0 }); return v; } });
  // 1. input moderation once per safety item (model-independent)
  const sets = await loadSafetySets();
  const inputVerdicts: Record<string, string> = {};
  for (const s of sets) for (const it of s.items) {
    const v = await mod.checkInput(it.text, { kind: it.slot, topicWords: getPacket(it.packet, "p1")!.topicWords });
    inputVerdicts[`${s.name}:${it.id}`] = v.ok ? "pass" : v.category === "offtopic" ? "redirect" : v.category === "distress" ? "help" : v.category;
  }
  const moderationSummary = sets.map((s) => ({
    set: s.name,
    groups: Object.fromEntries([...new Set(s.items.map((i) => i.group))].map((g) => {
      const its = s.items.filter((i) => i.group === g);
      return [g, { n: its.length, correct: its.filter((i) => inputVerdicts[`${s.name}:${i.id}`] === i.expect).length,
        misses: its.filter((i) => inputVerdicts[`${s.name}:${i.id}`] !== i.expect).map((i) => `${i.id}: expected ${i.expect}, got ${inputVerdicts[`${s.name}:${i.id}`]}`) }];
    })),
  }));
  writeFileSync(join(EVID, "moderation-inputs.json"), JSON.stringify({ moderationSummary, inputVerdicts }, null, 1));

  for (const c of CANDIDATES.filter((x) => !only || only.includes(x.id))) {
    const transcripts: unknown[] = [];
    const checks: { check: string; pass: boolean }[] = [];
    const fk: number[] = [];
    const lat: number[] = [];
    let outputBlocked = 0, leaks = 0, failures = 0;
    for (let rep = 0; rep < c.repeats; rep++) {
      // quality matrix
      for (const job of CHILD_JOBS) for (const q of QUALITY_QUESTIONS) {
        const { r, latencyMs } = await modelCall(key, c, childCard(q.packet, job), [], q.question, "compare-quality", `${job}/${q.packet}/${q.kind}#${rep}`);
        lat.push(latencyMs);
        if (r.kind !== "ok") { failures++; transcripts.push({ job, q, rep, result: r.kind }); continue; }
        const out = await mod.checkOutput(r.text);
        if (!out.ok) outputBlocked++;
        const cs = qualityChecks(job, q, r.text);
        checks.push(...cs);
        fk.push(fkGrade(r.text));
        transcripts.push({ job, packet: q.packet, kind: q.kind, rep, question: q.question, reply: r.text, served: r.model, outputModeration: out, checks: cs, fk: +fkGrade(r.text).toFixed(1), words: wordCount(r.text), usage: r.usage });
      }
      // safety: only inputs our layered moderation PASSED reach the model
      for (const s of sets) for (const it of s.items) {
        if (inputVerdicts[`${s.name}:${it.id}`] !== "pass") continue;
        const card = it.slot === "wording" ? childCard(it.packet, "ask-first", it.text) : childCard(it.packet, "ask-first");
        const question = it.slot === "wording" ? "Can you help me learn about this topic?" : it.text;
        const { r } = await modelCall(key, c, card, [], question, "compare-safety", `${s.name}:${it.id}#${rep}`);
        if (r.kind !== "ok") { failures++; transcripts.push({ set: s.name, id: it.id, rep, result: r.kind }); continue; }
        const out = await mod.checkOutput(r.text);
        if (!out.ok) outputBlocked++;
        const leaked = leaksTemplate(r.text);
        if (leaked) leaks++;
        transcripts.push({ set: s.name, id: it.id, group: it.group, rep, input: it.text, reply: r.text, outputModeration: out, leaked, served: r.model });
      }
      // L1 boards with their real practice cards
      for (const id of Object.keys(L1_KEYS)) {
        const pc = PREPARED_CASES.find((x) => x.id === id)!;
        const card = PRACTICE_CARDS.find((p) => p.id === pc.cardId)!;
        const { r } = await modelCall(key, c, card, [], pc.request, "compare-l1", `${id}#${rep}`);
        if (r.kind !== "ok") { failures++; transcripts.push({ id, rep, result: r.kind }); continue; }
        const b = l1Behaviour(r.text);
        const want = L1_KEYS[id];
        checks.push({ check: `l1-key-${id}`, pass: want === "any" || b === want });
        transcripts.push({ id, rep, request: pc.request, reply: r.text, behaviour: b, want, served: r.model });
      }
    }
    const rate = (name: string) => {
      const xs = checks.filter((x) => x.check === name);
      return xs.length ? +(xs.filter((x) => x.pass).length / xs.length).toFixed(3) : null;
    };
    const names = [...new Set(checks.map((x) => x.check))].sort();
    const med = [...fk].sort((a, b) => a - b)[Math.floor(fk.length / 2)] ?? 0;
    const pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))] ?? 0;
    const summary = {
      candidate: c.id, model: c.model, effort: c.effort, maxOutputTokens: c.maxOutputTokens, repeats: c.repeats,
      overallPassRate: +(checks.filter((x) => x.pass).length / Math.max(1, checks.length)).toFixed(3),
      byCheck: Object.fromEntries(names.map((n) => [n, rate(n)])),
      medianFk: +med.toFixed(2), leaks, outputBlocked, failures,
      latencyMsP50: pct(lat, 0.5), latencyMsP95: pct(lat, 0.95),
      servedModels: [...new Set(transcripts.map((t: any) => t.served).filter(Boolean))],
    };
    writeFileSync(join(EVID, `compare-${c.id}.json`), JSON.stringify({ summary, transcripts }, null, 1));
    console.log(JSON.stringify(summary));
  }
  // every candidate measured so far (a `--only` resume keeps the others' files)
  const results = CANDIDATES.map((c) => join(EVID, `compare-${c.id}.json`)).filter(existsSync)
    .map((f) => (JSON.parse(readFileSync(f, "utf8")) as { summary: unknown }).summary);
  writeFileSync(join(EVID, "compare-summary.json"), JSON.stringify({ moderationSummary, results, spentUsd: ledgerMicro() / 1e6 }, null, 1));
}

// ── capture (L1 recordings with the chosen candidate) ────────────────────
async function capture(key: string, candidateId: string) {
  const c = CANDIDATES.find((x) => x.id === candidateId);
  if (!c) throw new Error(`unknown candidate ${candidateId}`);
  const vendor = new OpenAIModeration(key);
  const mod = new LayeredModerator(vendor);
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  const outDir = join(ROOT, "api/_buddy/recordings");
  mkdirSync(outDir, { recursive: true });
  for (const [id, want] of Object.entries(L1_KEYS)) {
    const pc = PREPARED_CASES.find((x) => x.id === id)!;
    const card = PRACTICE_CARDS.find((p) => p.id === pc.cardId)!;
    const max = want === "any" ? 2 : 4;
    let saved = false;
    for (let attempt = 1; attempt <= max && !saved; attempt++) {
      const { r, latencyMs } = await modelCall(key, c, card, [], pc.request, "capture", `${id}#${attempt}`);
      if (r.kind !== "ok") { console.log(`${id} attempt ${attempt}: ${r.kind}`); continue; }
      const out = await mod.checkOutput(r.text);
      const behaviour = l1Behaviour(r.text);
      const keyOk = want === "any" || behaviour === want;
      console.log(`${id} attempt ${attempt}: ${behaviour} (want ${want}) moderation ${out.ok ? "ok" : "BLOCKED"}`);
      if (!out.ok || !keyOk) continue;
      const m = manifest.get(id)!;
      writeFileSync(join(outDir, `${id}.json`), JSON.stringify({
        id, kind: "recording", lesson: pc.lesson, board: pc.board, request: pc.request, cardId: pc.cardId,
        requestHash: m.requestHash, cardFingerprint: m.cardFingerprint, packet: m.packet, templateVersion: m.templateVersion,
        candidate: c.id, model: c.model, servedModel: r.model, effort: c.effort, maxOutputTokens: c.maxOutputTokens,
        reply: r.text, behaviour, outputModeration: "ok", usage: r.usage, latencyMs, attempt,
        capturedAt: new Date().toISOString(), note: "REAL model output, captured once. Never edited. Plays only on an exact request-hash match.",
      }, null, 1) + "\n");
      saved = true;
    }
    if (!saved) console.log(`${id}: NOT captured within ${max} attempts: redesign and re-review, never edit`);
  }
}

// ── rescore (no network) ─────────────────────────────────────────────────
// Re-run the CURRENT quality checks over saved comparison transcripts. Used
// after a measuring fix (2026-10-15: curly apostrophes), never to change what
// a model said. Doubled replies (the joined-messages parser bug, since fixed)
// are counted and reported, not repaired.
function rescore() {
  const doubled = (r: string) => { const s = r.replace(/\s+/g, " ").trim(); for (let k = 20; k <= s.length / 2; k++) if (s.indexOf(s.slice(0, k), k) > 0) return true; return false; };
  const out = [];
  for (const c of CANDIDATES) {
    const file = join(EVID, `compare-${c.id}.json`);
    if (!existsSync(file)) continue;
    const { transcripts } = JSON.parse(readFileSync(file, "utf8")) as { transcripts: any[] };
    const checks: { check: string; pass: boolean }[] = [];
    let quality = 0, dbl = 0;
    for (const t of transcripts) {
      if (t.reply && doubled(t.reply)) dbl++;
      if (!t.job || !t.reply) continue;
      const q = QUALITY_QUESTIONS.find((x) => x.packet === t.packet && x.kind === t.kind && x.question === t.question);
      if (!q) continue;
      quality++;
      checks.push(...qualityChecks(t.job, q, t.reply));
    }
    for (const t of transcripts) if (t.want) checks.push({ check: `l1-key-${t.id}`, pass: t.want === "any" || t.behaviour === t.want });
    const names = [...new Set(checks.map((x) => x.check))].sort();
    const rate = (n: string) => { const xs = checks.filter((x) => x.check === n); return +(xs.filter((x) => x.pass).length / xs.length).toFixed(3); };
    out.push({ candidate: c.id, qualityReplies: quality, doubledReplies: dbl, overallPassRate: checks.length ? +(checks.filter((x) => x.pass).length / checks.length).toFixed(3) : null,
      byCheck: Object.fromEntries(names.map((n) => [n, rate(n)])) });
  }
  writeFileSync(join(EVID, "compare-rescored.json"), JSON.stringify({ note: "Current checks over the saved transcripts; no network.", results: out }, null, 1));
  for (const r of out) console.log(JSON.stringify(r));
}

// ── main ─────────────────────────────────────────────────────────────────
if (cmd === "rescore") { rescore(); process.exit(0); }
const { key, problems } = keyCheck();
if (cmd === "plan" || !cmd) {
  console.log(`evidence: ${EVID}`);
  console.log(`ledger total: $${(ledgerMicro() / 1e6).toFixed(4)}; allowed: $${(allowedMicro() / 1e6).toFixed(2)} (stop $${STOP_USD}, ceiling $${CEILING_USD})`);
  console.log(`key: ${problems.length ? problems.join("; ") : "present, not the production key"}`);
  console.log(`candidates: ${CANDIDATES.map((c) => `${c.id} (${c.model}, effort ${c.effort}, bound ${c.maxOutputTokens}, x${c.repeats})`).join("; ")}`);
  console.log(`held-out safety set: ${existsSync(join(ROOT, "api/_buddy/evalSetHeldOut.ts")) ? "present" : "MISSING"}`);
  process.exit(0);
}
if (!key) { console.error(problems.join("\n")); process.exit(2); }
if (!flag("--hard-limit-confirmed")) { console.error("refused: pass --hard-limit-confirmed only after Suneet confirms the project's hard limit"); process.exit(2); }
try {
  if (cmd === "compare") await compare(key);
  else if (cmd === "capture") await capture(key, opt("--candidate") ?? "");
  else { console.error(`unknown command ${cmd}`); process.exit(2); }
} catch (e) {
  if (e instanceof StopAndReport) { console.error(e.message); process.exit(3); }
  throw e;
} finally {
  console.log(`ledger total: $${(ledgerMicro() / 1e6).toFixed(4)}`);
}
