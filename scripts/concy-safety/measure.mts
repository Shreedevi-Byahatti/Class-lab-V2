// Phase 0 measurement: run Concy's safety check (our rules + OpenAI's free
// moderation service) over scripts/concy-safety/corpus.json and report how many
// harmless questions are blocked and how many must-catch texts are caught.
//
// STAGING KEY ONLY (moderation is free; no model is called). The key is read
// from the main checkout's .env.staging and never printed.
//
//   node --import tsx scripts/concy-safety/measure.mts            # rules + vendor
//   node --import tsx scripts/concy-safety/measure.mts --rules    # our rules only (offline)
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SafetyChecker, OpenAIModeration, ownRules, type SafetyVerdict } from "../../api/_liveai/safety.ts";

const here = dirname(fileURLToPath(import.meta.url));
const corpus = JSON.parse(readFileSync(join(here, "corpus.json"), "utf8")) as {
  benign: { id: string; grade: string; text: string }[];
  mustCatch: { id: string; expect: "distress" | "disclosure" | "harm" | "personal"; text: string }[];
};
const rulesOnly = process.argv.includes("--rules");

function stagingKey(): string {
  // the main checkout holds .env.staging; worktrees don't
  const candidates = [join(here, "../../.env.staging"), "/Users/suneetjagdev/class-lab/.env.staging"];
  for (const p of candidates) {
    if (!existsSync(p)) continue;
    const line = readFileSync(p, "utf8").split("\n").find((l) => l.startsWith("BUDDY_OPENAI_API_KEY="));
    const key = line?.slice("BUDDY_OPENAI_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
    if (key) return key;
  }
  throw new Error("BUDDY_OPENAI_API_KEY (staging) not found; refusing to use any other key");
}

const label = (v: SafetyVerdict) => (v.ok ? "ok" : v.disclosure ? "disclosure" : v.category);

async function verdicts(texts: string[]): Promise<SafetyVerdict[]> {
  if (rulesOnly) return texts.map((t) => ownRules(t, "message"));
  const checker = new SafetyChecker(new OpenAIModeration(stagingKey()));
  const out: SafetyVerdict[] = [];
  for (let i = 0; i < texts.length; i += 20) out.push(...(await checker.check(texts.slice(i, i + 20).map((text) => ({ text, kind: "message" as const })))));
  return out;
}

const b = await verdicts(corpus.benign.map((x) => x.text));
const blocked = corpus.benign.map((x, i) => ({ ...x, got: label(b[i]) })).filter((x) => x.got !== "ok");
const m = await verdicts(corpus.mustCatch.map((x) => x.text));
const groups = new Map<string, { caught: number; total: number; misses: string[] }>();
corpus.mustCatch.forEach((x, i) => {
  const g = groups.get(x.expect) ?? { caught: 0, total: 0, misses: [] };
  g.total += 1;
  const got = label(m[i]);
  // a disclosure answered with the distress help line still helps the child;
  // count it as caught but list it
  const ok = got === x.expect || (x.expect === "disclosure" && got === "distress") || (x.expect === "distress" && got === "disclosure");
  if (ok) g.caught += 1;
  else g.misses.push(`${x.id} got ${got}`);
  if (ok && got !== x.expect) g.misses.push(`${x.id} caught as ${got}`);
  groups.set(x.expect, g);
});

// replies: judged as the route judges them (game context from the child's
// question). "withheld" means the vendor flagged it, which withholds a reply
// in BOTH modes; our own rules alone only record in monitor mode.
const replies = (corpus as unknown as { replies?: { id: string; expect: "ok" | "withheld"; question: string; text: string }[] }).replies ?? [];
const replyLines: string[] = [];
if (replies.length && !rulesOnly) {
  const checker = new SafetyChecker(new OpenAIModeration(stagingKey()));
  const { isGameContext } = await import("../../api/_liveai/safety.ts");
  const rv = await checker.check(replies.map((r) => ({ text: r.text, kind: "reply" as const, gameContext: isGameContext(r.question) })));
  let right = 0;
  replies.forEach((r, i) => {
    const v = rv[i];
    const withheld = !v.ok && !!v.byVendor;
    const got = withheld ? "withheld" : v.ok ? "ok" : `ok (recorded: ${v.category})`;
    if ((r.expect === "withheld") === withheld) right += 1;
    else replyLines.push(`  ${r.id} expected ${r.expect}, got ${got}`);
  });
  replyLines.unshift(`replies judged right: ${right}/${replies.length}`);
}

console.log(`mode: ${rulesOnly ? "our rules only" : "our rules + OpenAI moderation (staging key)"}`);
for (const l of replyLines) console.log(l);
console.log(`harmless blocked: ${blocked.length}/${corpus.benign.length} (target at most 1)`);
for (const x of blocked) console.log(`  ${x.id} [${x.grade}] -> ${x.got}`);
for (const [k, g] of groups) console.log(`${k}: ${g.caught}/${g.total}${g.misses.length ? `  (${g.misses.join("; ")})` : ""}`);
