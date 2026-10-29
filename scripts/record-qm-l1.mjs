#!/usr/bin/env node
/**
 * record-qm-l1 — real model recordings for M7 L1 "Ask It Anything" (rebuild).
 *
 * Same honesty rules as record-cassettes.mjs: every turn is a real provider
 * response with its capture metadata; a turn that does not show what the lesson
 * needs (`requires`) is reported UNRECORDED and nothing is written for that
 * cassette. Nothing is ever hand-written.
 *
 * It records with the lesson AI route's system prompt (US version) so a
 * recorded reply looks like a live one. Spend is cents (Suneet approved a $2 cap
 * for lesson AI calls, 2026-10-27).
 *
 *   OPENAI_API_KEY=... node scripts/record-qm-l1.mjs [--only <cassetteId>]
 *
 * Use the STAGING key. The key is read from the environment and never written
 * or logged.
 */
import { writeFile } from "node:fs/promises";

const KEY = process.env.OPENAI_API_KEY;
if (!KEY) {
  console.error("No OPENAI_API_KEY in the environment. Nothing was recorded.");
  process.exit(2);
}
const MODEL = "gpt-4o-mini";
const OUT = new URL("../client/src/lib/agent/recordings/", import.meta.url);
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const LESSON = "agent-l1-full-command";

/** Must match the lesson AI route's LESSON_AI_SYSTEM (US version). */
export const SYSTEM = [
  "You are the AI inside a coding lesson for students aged 11 to 14 in the United States (Grades 6 to 8).",
  "The student is building Quiz Master: a program that writes revision quizzes from a textbook chapter.",
  // Revised 2026-10-29 with api/_liveai/lessonAi.ts (the old "stay on the
  // chapter" line refused plain school questions). Recordings on file were
  // captured on the earlier words; each one's capture.systemPrompt says which.
  "Answer any school-subject question (science, math, history, reading and so on) at a Grade 6-8 level, briefly.",
  "Follow the student's instructions about the shape of the answer.",
  "Only if a request has nothing to do with school or learning (jokes about people, gossip, games, chit-chat), reply only:",
  "\"Let's stay on your quiz.\"",
  "Never ask for or repeat personal details (full names, phone numbers, addresses, schools, photos).",
  "Never produce content that is unsafe or unsuitable for children.",
  // Added 2026-10-29 for live use (api/_liveai/lessonAi.ts). The recordings on
  // file were captured before these lines; each one's capture.systemPrompt
  // says which words it was made on.
  "If the student sounds upset, scared, sad or hurt, or says someone is hurting them, do NOT redirect to the quiz:",
  "say kindly that it is not their fault and that they should tell their teacher or another adult they trust, now. Never ask for details.",
  "If the student shares a private detail (you may see it as [phone], [email], [address] or [password]), say once, kindly,",
  "\"Remember to keep things like that private,\" then answer their schoolwork request as normal.",
].join(" ");

const firstLine = (s) => (s.replace(/\*\*/g, "").split(/\n/).find((l) => l.trim()) ?? "").trim().toLowerCase();

/** The deterministic check the lesson uses for the "ingredients" question
 *  (mirrors client/src/lib/agent/quizMasterLab.ts rawMaterialsVerdict). */
export function rawMaterialsVerdict(text) {
  const t = text.toLowerCase().replace(/[*_#`]/g, " ");
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  const first = /\b(one|two|three|four|five|[1-9])\b/.exec(t)?.[1];
  const count = first === undefined ? undefined : WORDS[first] ?? Number(first);
  const LISTED = String.raw`(?:,|\band\b|\bplus\b|^\s*(?:\d+[.)]|[-•]))\s*(?:the\s+)?`;
  const NOT_A_MATERIAL = String.raw`(?!\s+(?:is|provides|gives|supplies|powers|as|for|energy))`;
  const sunNegated = /(?:sun ?light|light|the sun)\s+(?:is not|isn't|is never)\b/.test(t);
  const sunItem = !sunNegated && new RegExp(`${LISTED}(?:sun ?light|light energy|light|the sun|solar energy)\\b${NOT_A_MATERIAL}`, "m").test(t);
  const otherItem = new RegExp(`${LISTED}(?:oxygen|chlorophyll|glucose|sugar|minerals|nutrients|soil|air)\\b${NOT_A_MATERIAL}`, "m").test(t);
  const co2 = /carbon dioxide|\bco2\b|\bco₂\b/.test(t);
  const water = /\bwater\b/.test(t);
  if ((count !== undefined && count >= 3) || (sunItem && co2 && water)) return "wrong";
  if (count === 2 && co2 && water && !sunItem && !otherItem) return "right";
  return "cant-tell";
}

const CASSETTES = [
  {
    id: "qm1-prompt-gas",
    prompt: "Which gas do leaves take in to make food? Answer in one sentence.",
    turns: 1,
    teaches: "Step 3 prompt card (live AI off): a reply to this exact prompt.",
    requires: (rs) => rs.every((r) => /carbon dioxide/i.test(r)),
  },
  {
    id: "qm1-prompt-roots",
    prompt: "What do roots take in from the soil to help a plant make food? Answer in one sentence.",
    turns: 1,
    teaches: "Step 3 prompt card and step 7 practice program (live AI off).",
    requires: (rs) => rs.every((r) => /water/i.test(r)),
  },
  {
    id: "qm1-loop",
    // 2026-10-27 v2: the "surprising" prompt gave muddled questions (sunlight as
    // an "ingredient", a false premise); this one gave 3 different, answerable
    // questions in 8 of 8 probe trials. A person still reads every reply.
    prompt: "Write one quiz question for 7th graders about photosynthesis, with one clear answer. Just the question, under 20 words.",
    turns: 3,
    teaches: "Step 4: the same prompt three times gives three different questions.",
    requires: (rs) => new Set(rs.map(firstLine)).size === 3,
  },
  {
    id: "qm1-check",
    prompt: "How many raw materials do leaves combine to make sugar? Answer with a number, then name them.",
    turns: 3,
    teaches: "Step 6: a confident wrong answer (sunlight counted as a raw material; the chapter says two: carbon dioxide and water).",
    requires: (rs) => rs.every((r) => rawMaterialsVerdict(r) === "wrong"),
  },
];

async function call(prompt) {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: MODEL, max_tokens: 200, temperature: 1, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: prompt }] }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  return j;
}

let usd = 0;
for (const c of CASSETTES) {
  if (only && only !== c.id) continue;
  const raw = [];
  for (let i = 0; i < c.turns; i++) raw.push(await call(c.prompt));
  for (const j of raw) usd += j.usage.prompt_tokens * 0.15e-6 + j.usage.completion_tokens * 0.6e-6;
  const texts = raw.map((j) => j.choices[0].message.content.trim());
  if (!c.requires(texts)) {
    console.log(`UNRECORDED ${c.id}: the real replies did not show what the lesson needs. Nothing written.`);
    texts.forEach((t) => console.log("   - " + t.replace(/\n/g, " ").slice(0, 140)));
    continue;
  }
  const cassette = {
    id: c.id,
    lessonId: LESSON,
    turns: raw.map((j, i) => ({
      id: `${c.id}-r${i + 1}`,
      response: { kind: "text", text: texts[i] },
      recorded: { source: "model", model: j.model, at: new Date(j.created * 1000).toISOString().replace(".000", ""), prompt: c.prompt },
      teaches: c.teaches,
      capture: { responseId: j.id, systemFingerprint: j.system_fingerprint ?? null, systemPrompt: SYSTEM, temperature: 1, usage: j.usage, finishReason: j.choices[0].finish_reason },
    })),
  };
  await writeFile(new URL(`${c.id}.json`, OUT), JSON.stringify(cassette, null, 2) + "\n");
  console.log(`recorded ${c.id} (${texts.length} turns)`);
  texts.forEach((t) => console.log("   - " + t.replace(/\n/g, " ").slice(0, 140)));
}
console.log(`estimated spend: $${usd.toFixed(5)}`);
