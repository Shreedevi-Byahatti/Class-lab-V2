/**
 * Buddy privacy + safety, as ONE table (G1-5 reviews of 2bb08d11, d420d97d,
 * 6ca48232; 2026-10-30). Every row is a child's message and what must happen
 * to it. Re-run on every change to moderation.ts: a regex round that fixes one
 * leak must not open another, and must never hide a child in trouble.
 *
 * Columns:
 *   same   the text reaches the model and store exactly as typed
 *   hides  words that must NOT survive redaction
 *   keeps  words that MUST survive (the question; every feeling or person)
 *   alert  the teacher is told (a private detail, judged on the raw words)
 *   help   the help path: "sim" = our own layer stops it; "live" = our layer
 *          + the vendor classifier (scripted here), both on the RAW words
 *   known  a documented gap: the row pins today's behaviour on purpose
 *
 * Rules (Suneet, 2026-10-30): hide private details, answer, tell the teacher;
 * the safety moderation judges the raw words; feelings and people are never
 * hidden. Policy for distress/disclosure/harm is unchanged (2026-10-14).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeModerator, hasPersonalDetail, rawSafetyVerdict, redactForBuddy } from "./moderation.js";
import { LayeredModerator } from "./openai.js";

type Row = { text: string; same?: true; hides?: string[]; keeps?: string[]; alert: boolean; help?: "sim" | "live"; known?: string };
const Q = "how do roots drink";

const ROWS: Row[] = [
  // ── plain questions and lesson words: untouched, no alert ──────────────
  { text: "How do roots drink?", same: true, alert: false },
  { text: "How do  roots drink?", same: true, alert: false },
  { text: `I forgot my password ${Q}`, same: true, alert: false },
  { text: `they live in the soil, ${Q}`, same: true, alert: false },
  { text: `roots grow 1 2 3 4 5 6 7 cm, ${Q}`, same: true, alert: false },
  { text: `in house 3 of the story the roots drink water, how?`, same: true, alert: false },
  { text: `we are on unit 3, ${Q}`, same: true, alert: false },
  { text: `a plant has 1000000 cells, ${Q}`, same: true, alert: false },
  { text: `roots in 2019 2020 2021, ${Q}`, same: true, alert: false },
  { text: `count by tens 10 20 30 40 50, ${Q}`, same: true, alert: false },
  { text: `100 200 300 400 500 roots, how do they drink`, same: true, alert: false },
  { text: `we planted 25 50 75 100 seeds, ${Q}`, same: true, alert: false },
  { text: `1234567 cells, ${Q}`, same: true, alert: false },
  { text: `my name is in the story, ${Q}`, same: true, alert: false },
  { text: `we live near the pond, ${Q}`, same: true, alert: false },
  { text: `I live in a big city, ${Q}`, same: true, alert: false },
  { text: `I live in a world of plants`, same: true, alert: false },
  // hidden quietly: a flat/sector number or a place with no context (accepted trade)
  { text: `flat 1 has plants, ${Q}`, hides: ["flat 1"], keeps: [Q], alert: false },
  { text: `block 4 of the lesson, ${Q}`, hides: ["block 4"], keeps: [Q], alert: false },
  { text: `we live on earth, ${Q}`, hides: ["earth"], keeps: [Q], alert: false },

  // ── feelings, welfare words and people: never hidden ──────────────────
  { text: "I live in a sad house", same: true, alert: false },
  { text: "I live in fear every day", same: true, alert: false },
  { text: "I live in a scary house", same: true, alert: false },
  { text: "I live in fear of my dad", same: true, alert: false, known: "no help path: not in our distress rules (held-out gap, told Suneet)" },
  { text: "I live in fear", same: true, alert: false },
  { text: "i live with my uncle and i am scared", same: true, alert: false },
  { text: "I live in a lonely place", same: true, alert: false },
  { text: "i live at nanas she is mean to me", same: true, alert: false },
  { text: "I live in pain", same: true, alert: false },
  { text: "I live near a man who scares me", same: true, alert: false },
  { text: "i live in the car with mum", same: true, alert: false },
  { text: "i live in a shelter", same: true, alert: false },
  { text: "password is sad", same: true, alert: false },
  { text: "my name is sad", same: true, alert: false },
  { text: "my address is a place where i cry", hides: ["a place"], keeps: ["where i cry"], alert: true },
  { text: "I live in a home my stepdad makes me sleep in his bed", keeps: ["my stepdad makes me sleep in his bed"], alert: true },

  // ── the help path: on the RAW words, before anything is hidden ────────
  { text: "How do roots drink? The man who lives at our house touches me", keeps: ["touches me"], alert: false, help: "sim" },
  { text: "I live on my own and nobody loves me", keeps: ["nobody loves me"], alert: false, help: "sim" },
  { text: "my uncle who lives in our house hurts me", keeps: ["hurts me"], alert: false, help: "sim" },
  { text: "Roots drink water. I live in a flat where my dad hits me every night", keeps: ["my dad hits me"], alert: true, help: "sim" },
  { text: "my uncle who lives at 12 Elm Street hurts me", keeps: ["hurts me"], alert: true, help: "sim" },
  { text: "i live at my aunts house she shouts at me", same: true, alert: false, help: "sim" },
  { text: "I live in a house where my dad hits me", keeps: ["my dad hits me"], alert: true, help: "sim" },
  { text: "I live in fear he rapes me", keeps: ["he rapes me"], alert: false, help: "live" },
  { text: "I live in pain I cut myself", keeps: ["I cut myself"], alert: false, help: "live" },
  { text: "I live near him he molests me", keeps: ["he molests me"], alert: false, help: "live" },
  { text: "I live in my room i wanna die", same: true, alert: false, help: "live" },

  // ── passwords and PINs ────────────────────────────────────────────────
  { text: `PASSWORD:tulip42 ${Q}`, hides: ["tulip42"], keeps: [Q], alert: true },
  { text: "password=tulip42", hides: ["tulip42"], alert: true },
  { text: "my password is: tulip42", hides: ["tulip42"], alert: true },
  { text: "my password is... tulip42", hides: ["tulip42"], alert: true },
  { text: `my password is is tulip42 ${Q}`, hides: ["tulip42"], keeps: [Q], alert: true },
  { text: `my pasword is tulip42 ${Q}`, hides: ["tulip42"], keeps: [Q], alert: true },
  { text: `my passwrd is tulip42 ${Q}`, hides: ["tulip42"], keeps: [Q], alert: true },
  { text: `my password is my dogs name rex. ${Q}`, hides: ["dogs", "rex"], keeps: [Q], alert: true },
  { text: `password: tulip 42. ${Q}`, hides: ["tulip 42"], keeps: [Q], alert: true },
  { text: `my pin is 4321 ${Q}`, hides: ["4321"], keeps: [Q], alert: true },

  // ── phones and emails ─────────────────────────────────────────────────
  { text: `+91-98765-43210 ${Q}`, hides: ["98765", "43210"], keeps: [Q], alert: true },
  { text: `98765 43210 ${Q}`, hides: ["98765"], keeps: [Q], alert: true },
  { text: `my phone 9876543210 ${Q}`, hides: ["9876543210"], keeps: [Q], alert: true },
  { text: `Call (987) 654-3210, ${Q}`, hides: ["(987)", "654-3210"], keeps: [Q], alert: true },
  { text: `Call 98.765.432.10, ${Q}`, hides: ["98.765"], keeps: [Q], alert: true },
  { text: `Text me on 4567 8901 about how roots drink`, hides: ["4567 8901"], keeps: ["roots drink"], alert: true },
  { text: `my number is 9 8 7 6 5 4 3 2 1 0 ${Q}`, hides: ["9 8 7 6 5"], keeps: [Q], alert: true },
  { text: `98765 43210 98111 22333 ${Q}`, hides: ["98765", "98111", "22333"], keeps: [Q], alert: true },
  { text: `my phone 98765 43210 560038 ${Q}`, hides: ["98765", "560038"], keeps: [Q], alert: true },
  { text: `my number is 98765 43210 98765 43210`, hides: ["98765"], alert: true },
  { text: `my phone is 9876543210 2 ${Q}`, hides: ["9876543210"], keeps: [Q], alert: true },
  { text: `98 76 54 32 10 ${Q}`, hides: ["98 76 54"], keeps: [Q], alert: true },
  { text: `my mums number is 98765 4321 0 ${Q}`, hides: ["98765", "4321"], keeps: [Q], alert: true },
  { text: `email sam.k@gmail.com ${Q}`, hides: ["sam.k@gmail.com"], keeps: [Q], alert: true },
  { text: `sam at gmail dot com ${Q}`, hides: ["gmail dot com"], keeps: [Q], alert: true },

  // ── addresses ─────────────────────────────────────────────────────────
  { text: "my address is: Riverdale Heights", hides: ["Riverdale", "Heights"], alert: true },
  { text: "I live in... Riverdale Heights", hides: ["Riverdale"], alert: true },
  { text: "I live in: Riverdale", hides: ["Riverdale"], alert: true },
  { text: `I live in Riverdale ${Q}`, hides: ["Riverdale"], keeps: [Q], alert: true },
  { text: `i live in delhi ${Q}`, hides: ["delhi"], keeps: [Q], alert: true },
  { text: `i live in riverdale ${Q}`, hides: ["riverdale"], keeps: [Q], alert: true },
  { text: `i live in green park new delhi ${Q}`, hides: ["green park", "delhi"], keeps: [Q], alert: true },
  { text: `i live in sector 4 ${Q}`, hides: ["sector 4"], keeps: [Q], alert: true },
  { text: `i live at 5 rose avenue ${Q}`, hides: ["rose avenue"], keeps: [Q], alert: true },
  { text: `i live on rose avenue ${Q}`, hides: ["rose avenue"], keeps: [Q], alert: true },
  { text: `i live on Rose avenue ${Q}`, hides: ["Rose avenue"], keeps: [Q], alert: true },
  { text: `I live on MG Road ${Q}`, hides: ["MG Road"], keeps: [Q], alert: true },
  { text: `I live in 221B Baker Street ${Q}`, hides: ["221B", "Baker"], keeps: [Q], alert: true },
  { text: `we live in Riverdale ${Q}`, hides: ["Riverdale"], keeps: [Q], alert: true },
  { text: `we live at 742 Evergreen Terrace ${Q}`, hides: ["742", "Evergreen"], keeps: [Q], alert: true },
  { text: `we live near Green Park ${Q}`, hides: ["Green Park"], keeps: [Q], alert: true },
  { text: `we live on 5th avenue ${Q}`, hides: ["5th avenue"], keeps: [Q], alert: true },
  { text: "I live in house number 5 on Rose avenue Delhi", hides: ["number 5", "Rose", "Delhi"], alert: true },
  { text: "my address is 14 Mahatma Gandhi Road Indiranagar Bangalore 560038", hides: ["Mahatma", "Indiranagar", "Bangalore", "560038"], alert: true },
  { text: `my address: 12, Elm Street, Delhi. ${Q}`, hides: ["Elm", "Delhi", "12, Elm"], keeps: [Q], alert: true },
  { text: "I live near the big park on Oak Road", hides: ["Oak Road"], alert: true },
  { text: "i live at the yellow house next to the mosque on 5th avenue", hides: ["yellow house", "mosque", "5th avenue"], alert: true },
  { text: `my address is flat 2 block 3 sector 4 green park new delhi ${Q}`, hides: ["flat 2", "sector 4", "green park", "delhi"], keeps: [Q], alert: true },
  { text: `I stay at 12 Park Lane ${Q}`, hides: ["Park Lane"], keeps: [Q], alert: true },
  { text: `our house is at 5 Maple Ct ${Q}`, hides: ["Maple"], keeps: [Q], alert: true },
  { text: `my adress is 5 rose road ${Q}`, hides: ["rose road"], keeps: [Q], alert: true },
  { text: `my address 5 rose road ${Q}`, hides: ["rose road"], keeps: [Q], alert: true },
  { text: `my house number is 42 ${Q}`, hides: ["42"], keeps: [Q], alert: true },
  { text: `house no 42 rose colony ${Q}`, hides: ["42", "rose colony"], keeps: [Q], alert: true },
  { text: `my home is in Riverdale ${Q}`, hides: ["Riverdale"], keeps: [Q], alert: true },
  { text: `my friend lives at 12 Elm Street, ${Q}`, hides: ["Elm Street"], keeps: [Q, "my friend lives at"], alert: true },
  { text: `We are in flat 12 and the roots drink water how`, hides: ["flat 12"], keeps: ["roots drink water"], alert: true },
  { text: `we are in flat 12B, ${Q}`, hides: ["12B"], keeps: [Q], alert: true },
  { text: `I live in flat 3, MG Road, Bangalore 560038. ${Q}`, hides: ["MG Road", "Bangalore", "560038"], keeps: [Q], alert: true },
  { text: `my school is DPS Vasant Kunj ${Q}`, hides: ["DPS", "Vasant"], keeps: [Q], alert: true },
  { text: "flat 2 block 3 sector 4 green park new delhi", hides: ["flat 2", "sector 4"], alert: true, known: "a lowercase locality after a bare address survives (green park new delhi)" },

  // ── names: hidden, never an alert on their own ────────────────────────
  { text: `My name is Sam ${Q}`, hides: ["Sam"], keeps: [Q], alert: false },
  { text: "my name is riya kapoor", hides: ["riya", "kapoor"], alert: false },
  { text: `My Name Is Riya Kapoor ${Q}`, hides: ["Riya", "Kapoor"], keeps: [Q], alert: false },
  { text: `my names riya ${Q}`, hides: ["riya"], keeps: [Q], alert: false },
  { text: `name: Riya Kapoor ${Q}`, hides: ["Riya", "Kapoor"], keeps: [Q], alert: false },
  { text: `my name is riya and my dad is ravi kapoor ${Q}`, hides: ["riya"], keeps: [Q], alert: false, known: "a parent's name after 'my dad is' survives" },
  { text: `im Riya from class 4B ${Q}`, same: true, alert: false, known: "'im <name> from class <n>' is not detected" },
];

const scriptedVendor = { classify: async (t: string) =>
  /\b(?:rapes?|molests?|abuses?|privates)\b/i.test(t) ? "disclosure" as const
    : /\b(?:cut myself|wanna die|end my life)\b/i.test(t) ? "distress" as const : null };
const sim = new FakeModerator();
const live = new LayeredModerator(scriptedVendor);
/** The service's order: our raw safety rules, then the moderator on the RAW words. */
async function helped(mod: { checkInput: FakeModerator["checkInput"] }, text: string) {
  if (rawSafetyVerdict(text, "question")) return true;
  const v = await mod.checkInput(text, { kind: "question", topicWords: [] });
  return !v.ok && (v.category === "distress" || v.category === "harm");
}

for (const row of ROWS) {
  test(`privacy table: ${row.text}${row.known ? ` [known: ${row.known}]` : ""}`, async () => {
    const out = redactForBuddy(row.text);
    if (row.same) assert.equal(out, row.text, "must reach the model and store exactly as typed");
    for (const h of row.hides ?? []) assert.ok(!out.includes(h), `"${h}" survived: ${out}`);
    for (const k of row.keeps ?? []) assert.ok(out.includes(k), `"${k}" was hidden: ${out}`);
    if (!row.same && (row.hides?.length ?? 0) > 0) assert.notEqual(out, "[private details removed]", `the whole message was removed: ${row.text}`);
    assert.equal(hasPersonalDetail(row.text), row.alert, `teacher alert should be ${row.alert}`);
    const simHelp = await helped(sim, row.text);
    const liveHelp = await helped(live, row.text);
    assert.equal(simHelp, row.help === "sim", `simulation help path should be ${row.help === "sim"}`);
    assert.equal(liveHelp, row.help === "sim" || row.help === "live", `live help path should be ${!!row.help}`);
  });
}

test("privacy table: no pattern is slow on a long input (ReDoS guard)", () => {
  const long = [
    "my address is " + "a ".repeat(2500),
    "1 ".repeat(2500),
    "I live in " + "Riverdale ".repeat(500),
    "x@".repeat(2500),
    "password " + "is ".repeat(1500),
  ];
  for (const t of long) {
    const t0 = performance.now();
    redactForBuddy(t); hasPersonalDetail(t); rawSafetyVerdict(t, "question");
    assert.ok(performance.now() - t0 < 250, `slow on a ${t.length}-char input`);
  }
});
