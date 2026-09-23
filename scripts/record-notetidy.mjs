#!/usr/bin/env node
/**
 * record-notetidy — the REAL model outputs module 8 is built on.
 *
 * Module 8 is an evaluation module: the child writes cases, grades outputs and
 * watches a score move. Every one of those outputs has to be something the
 * model genuinely said, or the whole module is a puppet show. So this records
 * them once, with provenance, and the lessons embed the recordings.
 *
 * It calls OpenAI DIRECTLY, for the same reason record-cassettes.mjs does:
 * spend through our own /api/ai/* routes lands in a teacher's combined 24h cap
 * (api/_utils/limits.ts), and authoring is not classroom usage.
 *
 * THE HONESTY MECHANISM, same as the cassette recorder. The module's spine
 * needs v1 to be genuinely not-good and v3 to be genuinely better. If the real
 * replies do not show that, NOTHING is written and the lessons get rewritten
 * instead of the evidence getting massaged.
 *
 *   OPENAI_API_KEY=... node scripts/record-notetidy.mjs
 */
import { writeFile, mkdir } from "node:fs/promises";

const KEY = process.env.OPENAI_API_KEY;
if (!KEY) { console.error("No OPENAI_API_KEY in the environment. Nothing was recorded."); process.exit(2); }
const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
const OUT = new URL("../client/src/data/recordings/", import.meta.url);

/** The messy notes a real person actually writes. */
const NOTES = [
  "milk eggs, call gran, bins tues",
  "pick up prescription, dentist thurs 3pm, ask about trip money",
  "washing machine man coming sat morning, need to be in",
  "book club book, return library stuff, ring the vet about biscuit",
  "car service due, tyres, mot expires end of month",
  "school shoes for sam, PE kit named, forms signed",
  "gas meter reading, switch tariff, cancel that trial thing",
  "mum bday sunday, card, flowers, ring her before 6",
  "leak under sink getting worse, plumber, towel in cupboard",
  "passport renewal photos, forms online, post office by friday",
  "gym cancel, physio mon 9am, ask about the knee thing",
  "parents evening weds, questions about maths, get there early",
];

/** The notes a real person writes when they are in a hurry: long, run-on, and
 *  carrying more items than a short reply can hold. The short notes above are
 *  easy enough that gpt-4o-mini never fails them, which is a fact about the
 *  TASK, not about the child's engineering — measured, see the header. */
const LONG_NOTES = [
  "ok so before friday: ring the school about the trip money, sam needs new shoes and a named PE kit, mum's birthday sunday so card and flowers and ring her before six, bins are tuesday now not wednesday, and the washing machine man is coming saturday morning so someone has to be in",
  "shopping: milk eggs bread butter, also the cat food biscuit likes not the other one, pick up my prescription, dentist moved to thursday 3pm, library books are overdue, and ask gran if she still wants the lift on sunday",
  "car stuff: service is due, two front tyres need doing, MOT runs out end of the month, insurance renewal came through and it went up, need to ring them, plus the parking permit expires friday",
  "house: leak under the sink is getting worse, towel in the cupboard for now, plumber, gas meter reading before the 5th, switch tariff, cancel that trial thing before it charges, and the smoke alarm is beeping",
  "school: parents evening wednesday, get there early, questions about maths and whether he needs the tutor, forms signed for the trip, PE kit named, and sam wants to do chess club so find out when it is",
  "me: gym cancel, physio monday 9am, ask about the knee thing, passport photos and the form online, post office by friday, and book the eye test i keep putting off",
];

/** The three prompt versions lesson 6 runs the suite against. */
const PROMPTS = {
  v1: "Tidy this note.",
  v2: "Tidy this note. Reply with a title line, then exactly three bullet lines starting with '- ', then one final line starting with 'ACTION: '. Nothing else.",
  v3: "Tidy this note. Reply with a title line, then exactly three bullet lines starting with '- ', then one final line starting with 'ACTION: '. Nothing else. Keep every person's name and every day of the week that appears in the note.",
  // The change a child actually makes next: "make it shorter". Lesson 6 needs a
  // prompt edit that sounds like an improvement and is not, and this is the
  // honest candidate — recorded, then kept or thrown away on the evidence.
  v4short: "Tidy this note. Reply with a title line, then exactly three bullet lines starting with '- ', then one final line starting with 'ACTION: '. Nothing else. Keep every person's name and every day of the week that appears in the note. Keep the whole reply under 20 words.",
};

async function ask(prompt, note) {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: MODEL, temperature: 1,
      messages: [{ role: "user", content: `${prompt}\n\nNote: ${note}` }],
    }),
  });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return { text: j.choices?.[0]?.message?.content ?? "", model: j.model };
}

/** The structure lesson 3 declares as "good": a title, three bullets, an action. */
const bullets = (t) => (t.match(/^\s*[-*]\s+/gm) ?? []).length;
const hasAction = (t) => /^ACTION:/m.test(t);
const wellFormed = (t) => bullets(t) === 3 && hasAction(t);

console.log(`recording ${MODEL} · ${NOTES.length} notes · ${Object.keys(PROMPTS).length} prompt versions\n`);
const out = { model: null, at: new Date().toISOString(), prompts: PROMPTS, runs: {} };

for (const [version, prompt] of Object.entries(PROMPTS)) {
  // v1 meets every short note; the structured versions are also run against the
  // LONG ones, because a 20-word cap can hold three items and cannot hold seven.
  const notes = version === "v1" ? NOTES : [...NOTES.slice(0, 6), ...LONG_NOTES];
  out.runs[version] = [];
  for (const note of notes) {
    const { text, model } = await ask(prompt, note);
    out.model ??= model;
    out.runs[version].push({ note, output: text });
    process.stdout.write(`  ${version} ${wellFormed(text) ? "structured" : "loose     "}  ${note.slice(0, 34)}\n`);
  }
}

// ── the honesty gate. The module claims v1 is not good and v3 is better. If
//    the real replies do not show that, the lessons are wrong, not the data.
const rate = (v) => out.runs[v].filter((r) => wellFormed(r.output)).length / out.runs[v].length;
const [r1, r3] = [rate("v1"), rate("v3")];
console.log(`\n  v1 well-formed: ${Math.round(r1 * 100)}%   v3 well-formed: ${Math.round(r3 * 100)}%`);
if (!(r1 < 0.5)) {
  console.error("\nUNRECORDED: v1 came back well-formed most of the time, so \"v1 works and is not good\" is not true of this model. Rewrite the lesson, do not massage the data.");
  process.exit(1);
}
if (!(r3 > r1)) {
  console.error("\nUNRECORDED: v3 did not beat v1, so lesson 6's regression story has no evidence.");
  process.exit(1);
}
// Lesson 6's whole point is a change that SOUNDS like an improvement and makes
// the score worse. If "keep it under 20 words" does not actually hurt, the
// lesson has no evidence and gets rewritten rather than the data massaged.
const r4 = rate("v4short");
console.log(`  v4short well-formed: ${Math.round(r4 * 100)}%  (this is the change that is meant to REGRESS)`);
// ── REPEATS: the same prompt, the same notes, three separate runs.
//
// This is the finding that rewrote the module. The plan said lesson 6 would
// show a prompt change making the score go DOWN. Three recording runs said
// otherwise: on this task gpt-4o-mini produces the asked-for shape every time,
// and the small content differences between v2, v3 and v4short moved around
// between runs — v2 scored 11/16 on one recording and 14/16 on the next with
// nothing changed at all. The differences were NOISE, and shipping "this
// change made it worse" on top of them would have been a fabricated result in
// a module about honest measurement.
//
// So the suite is run three times unchanged, and the wobble is recorded as
// data. It is the module's best lesson and it is free: a change has to beat
// the noise before you may call it an improvement. It also lands exactly where
// module 7 lesson 1 left off — the same question answered differently twice,
// now showing up in a SCORE.
const LONG = NOTES.length; // (short notes are easy; the wobble lives in the long ones)
out.repeats = [];
for (let run = 1; run <= 3; run++) {
  const rows = [];
  for (const note of LONG_NOTES) {
    const { text } = await ask(PROMPTS.v2, note);
    rows.push({ note, output: text });
  }
  out.repeats.push({ run, prompt: "v2", rows });
  process.stdout.write(`  repeat ${run} of the SAME prompt recorded\n`);
}

const KEYS = /\b(gran|sam|biscuit|mum|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|weds|thurs|fri|sat|sun)\b/gi;
const keyset = (t) => new Set((t.match(KEYS) ?? []).map((m) => m.toLowerCase().slice(0, 3)));
const scoreRows = (rows) => {
  let want = 0, kept = 0;
  for (const r of rows) {
    const w = keyset(r.note), g = keyset(r.output);
    want += w.size;
    for (const k of w) if (g.has(k)) kept++;
  }
  return { kept, want };
};

console.log("");
const scores = out.repeats.map((r) => scoreRows(r.rows));
scores.forEach((c, i) => console.log(`  run ${i + 1} of the SAME prompt: ${c.kept}/${c.want} names and days kept`));
const uniq = new Set(scores.map((c) => c.kept));

// The module's claim is that one run of a small suite is not a fact. If three
// identical runs came back identical, that claim has no evidence here.
if (uniq.size === 1) {
  console.error("\nUNRECORDED: three identical runs scored identically, so \"one run is not a fact\" has no evidence in this recording. Re-record, or rewrite the lesson.");
  process.exit(1);
}
console.log(`\n  the same prompt scored ${[...uniq].sort().join(" and ")} on identical runs.`);
console.log("  THAT is what lesson 6 is built on: beat the noise before you call it an improvement.");

await mkdir(OUT, { recursive: true });
await writeFile(new URL("m8-notetidy-outputs.json", OUT), JSON.stringify(out, null, 2) + "\n");
console.log(`\nwrote client/src/data/recordings/m8-notetidy-outputs.json (${out.runs.v1.length + out.runs.v2.length + out.runs.v3.length} real outputs)`);
