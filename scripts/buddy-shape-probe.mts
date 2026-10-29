// Batch 8.2 diagnostic (2026-10-15): 19 of 312 luna-none comparison replies
// came back DOUBLED ("...?Our notes don't say..." twice), because the parser
// joins every `message` item. This prints the raw output STRUCTURE of a few
// real calls (item types, keys, phase, text length), never the key. Fixture
// text only; every call is ledgered like the runner's.
//   pnpm -F @class-lab/api exec tsx ../scripts/buddy-shape-probe.mts [n=8]
import { appendFileSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { getPacket } from "../api/_buddy/content.js";
import { buildPrompt } from "../api/_buddy/template.js";
import { responsesBody } from "../api/_buddy/openai.js";
import { microUsd } from "../api/_buddy/pricing.js";

const line = readFileSync("/Users/suneetjagdev/class-lab/.env.staging", "utf8").split("\n").find((l) => l.startsWith("BUDDY_OPENAI_API_KEY="))!;
const key = line.slice("BUDDY_OPENAI_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
const LEDGER = `${homedir()}/Downloads/hatch-m8-8.2-evidence/spend-ledger.jsonl`;
const n = Number(process.argv[2] ?? 8);
const packet = getPacket("plants", "p1")!;
const card = {
  fields: { name: "Pip", learnerLevel: 4, role: "new-to-topic", packetId: "plants", packetVersion: "p1", jobTemplate: "ask-first",
    criteria: [], sentenceIds: packet.sentences.map((s) => s.id), rules: {} },
  wording: { job: null, rules: {} },
};
for (let i = 0; i < n; i++) {
  const prompt = buildPrompt(card as never, packet, [], i % 2 ? "Why is the sky blue?" : "How tall can a sunflower grow?");
  const body = responsesBody({ model: "gpt-6-luna", effort: "none", maxOutputTokens: 300 }, { prompt } as never);
  const r = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = (await r.json()) as { status?: string; output?: Record<string, unknown>[]; usage?: { input_tokens?: number; output_tokens?: number } };
  const cost = microUsd("gpt-6-luna", j.usage?.input_tokens ?? 0, j.usage?.output_tokens ?? 0);
  appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), run: "diagnose-shape", candidate: "luna-none", item: `probe#${i}`, kind: "model", status: j.status ?? `http-${r.status}`, inputTokens: j.usage?.input_tokens, outputTokens: j.usage?.output_tokens, costMicroUsd: cost }) + "\n");
  const items = (j.output ?? []).map((o) => {
    const content = (o.content as { type?: string; text?: string }[] | undefined) ?? [];
    return { type: o.type, keys: Object.keys(o).filter((k) => !["content", "id"].includes(k)).join(","), phase: o.phase ?? null, status: o.status ?? null, role: o.role ?? null,
      parts: content.map((c) => `${c.type}:${c.text?.length ?? 0}`).join("+") };
  });
  console.log(`#${i} http ${r.status} ${j.status} items=${items.length}`, JSON.stringify(items));
}
