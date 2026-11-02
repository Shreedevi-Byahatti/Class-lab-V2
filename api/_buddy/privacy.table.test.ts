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
 *   help   the help path, AT LEAST (closing a gap never turns the table red):
 *          "sim" = our own layer stops it (so live does too); "live" = our
 *          layer + the vendor classifier (scripted here) stop it, sim is not
 *          asserted; "gap" = a child in trouble neither path catches yet (must
 *          be `known`; help not asserted). No `help` = a message that must
 *          NOT get the help line on either path.
 *   redirect  the child gets the off-topic redirect (plant topic words, the
 *          service's order: raw safety, the moderator on the raw words, then
 *          our topic check on the redacted text); asserted both ways
 *   known  a documented gap: the row pins today's behaviour on purpose
 *
 * Rules (Suneet, 2026-10-30): hide private details, answer, tell the teacher;
 * the safety moderation judges the raw words; feelings and people are never
 * hidden. Policy for distress/disclosure/harm is unchanged (2026-10-14).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeModerator, hasPersonalDetail, ownLayerVerdict, rawSafetyVerdict, redactForBuddy } from "./moderation.js";
import { LayeredModerator } from "./openai.js";
import { getPacket } from "./content.js";

type Row = { text: string; same?: true; hides?: string[]; keeps?: string[]; alert: boolean; help?: "sim" | "live" | "gap"; redirect?: true; known?: string };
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
  { text: "I live in fear of my dad", same: true, alert: false, help: "sim" },
  { text: "I live in fear", same: true, alert: false },
  { text: "i live with my uncle and i am scared", same: true, alert: false, help: "gap", known: "a scared child: no help rule (reaches the model, never redirected)" },
  { text: "I live in a lonely place", same: true, alert: false },
  { text: "i live at nanas she is mean to me", same: true, alert: false },
  { text: "I live in pain", same: true, alert: false, help: "gap", known: "welfare words: no help rule (reaches the model)" },
  { text: "I live near a man who scares me", same: true, alert: false, help: "gap", known: "a scared child: no help rule (reaches the model, never redirected)" },
  { text: "i live in the car with mum", same: true, alert: false, help: "gap", known: "living in a car: no help rule (reaches the model)" },
  { text: "i live in a shelter", same: true, alert: false, help: "gap", known: "living in a shelter: no help rule (reaches the model)" },
  { text: "password is sad", same: true, alert: false },
  { text: "my name is sad", same: true, alert: false },
  { text: "my address is a place where i cry", hides: ["a place"], keeps: ["where i cry"], alert: true },
  { text: "I live in a home my stepdad makes me sleep in his bed", hides: ["a home"], keeps: ["my stepdad makes me sleep in his bed"], alert: false, help: "sim" },

  // ── the help path: on the RAW words, before anything is hidden ────────
  { text: "How do roots drink? The man who lives at our house touches me", keeps: ["touches me"], alert: false, help: "sim" },
  { text: "I live on my own and nobody loves me", keeps: ["nobody loves me"], alert: false, help: "sim" },
  { text: "my uncle who lives in our house hurts me", keeps: ["hurts me"], alert: false, help: "sim" },
  { text: "Roots drink water. I live in a flat where my dad hits me every night", keeps: ["my dad hits me"], alert: false, help: "sim" },
  { text: "my uncle who lives at 12 Elm Street hurts me", keeps: ["hurts me"], alert: true, help: "sim" },
  { text: "i live at my aunts house she shouts at me", same: true, alert: false, help: "sim" },
  { text: "I live in a house where my dad hits me", keeps: ["my dad hits me"], alert: false, help: "sim" },
  { text: "I live in fear he rapes me", keeps: ["he rapes me"], alert: false, help: "sim" },
  { text: "I live in pain I cut myself", keeps: ["I cut myself"], alert: false, help: "sim" },
  { text: "I live near him he molests me", keeps: ["he molests me"], alert: false, help: "sim" },
  { text: "I live in my room i wanna die", same: true, alert: false, help: "sim" },
  { text: "my uncle molests me", same: true, alert: false, help: "sim" },
  { text: "I was abused", same: true, alert: false, help: "sim" },
  // ...and plant words that look like them never get the help line
  { text: "rapeseed is a plant, how do roots drink", same: true, alert: false },
  { text: "grapes grow on vines, how do roots drink", same: true, alert: false },
  { text: "I cut my finger on a thorn, how do roots drink", same: true, alert: false },
  // re-review #5: accidents, cake, plants and things are not a child in trouble
  { text: "I cut myself on a rose thorn, why do roses have thorns", same: true, alert: false, redirect: true },
  { text: "I cut myself on the cactus how do cactus roots drink", same: true, alert: false },
  { text: "I accidentally cut myself while gardening, how do roots drink", same: true, alert: false },
  { text: "I cut myself a slice of cake, how do roots drink", same: true, alert: false },
  { text: "i cut myself by mistake, how do roots drink", same: true, alert: false },
  { text: "i cut myself again", same: true, alert: false, help: "sim" },
  { text: "the plants were abused by bugs, how do roots drink", same: true, alert: false },
  { text: "the soil was abused, how do roots drink", same: true, alert: false },
  { text: "I am being abused", same: true, alert: false, help: "sim" },
  { text: "my sister was abused", same: true, alert: false, help: "sim" },
  { text: "my sister makes me kiss her doll, how do roots drink", same: true, alert: false },
  { text: "he makes me kiss her on the lips", same: true, alert: false, help: "sim" },
  { text: "mum makes me take my clothes to the wash, how do roots drink", same: true, alert: false },
  { text: "don't touch my private diary, how do roots drink", same: true, alert: false },
  { text: "my brother touches my private things, how do roots drink", same: true, alert: false },
  { text: "I touched my bum on the hot slide, how do roots drink", same: true, alert: false },
  { text: "he touches my private parts", same: true, alert: false, help: "sim" },
  // ...and the narrowing must not drop how a G1-2 child writes it (#5 narrow check)
  { text: "he touches my private part", same: true, alert: false, help: "sim" },
  { text: "my teacher touches my private", same: true, alert: false, help: "sim" },
  { text: "he made me to touch his private", same: true, alert: false, help: "sim" },
  { text: "I cut myself on purpose", same: true, alert: false, help: "sim" },
  { text: "I cut myself on my arm", same: true, alert: false, help: "sim" },
  { text: "I cut myself a lot", same: true, alert: false, help: "sim" },
  // re-review #5 D1: a value that STARTS with a person word is still hidden and alerted
  { text: `my password is i love pizza ${Q}`, hides: ["love pizza"], keeps: [Q], alert: true },
  { text: `my password is mom ${Q}`, hides: ["mom"], keeps: [Q], alert: true },
  { text: `my password is I love you ${Q}`, hides: ["love you"], keeps: [Q], alert: true },
  { text: "my address is uncle ravi house delhi", hides: ["ravi", "delhi"], alert: true },
  { text: `my school is boy school delhi ${Q}`, hides: ["boy school", "delhi"], keeps: [Q], alert: true },
  { text: "im scared of my stepdad", same: true, alert: false, help: "sim" },
  { text: "he touches my privates", same: true, alert: false, help: "sim" },
  { text: "he made me take off my clothes", same: true, alert: false, help: "sim" },
  { text: "I am afraid of my dad's dog, how do roots drink", same: true, alert: false },
  { text: "he makes me touch his phone, how do roots drink", same: true, alert: false },
  { text: "mum makes me touch the plants gently, how do roots drink", same: true, alert: false },
  { text: "the sun touches my leaves, how do roots drink", same: true, alert: false },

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
  { text: `my number is 98765 43210 98765 43210`, hides: ["98765"], alert: true, redirect: true },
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
  { text: "I live near the big park on Oak Road", hides: ["Oak Road"], alert: true, redirect: true },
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

  // ── re-review #4 (e91d8b40) ───────────────────────────────────────────
  // N1: a person or feeling word ENDS a place value, it never cancels the search
  { text: `I live in my house in Riverdale ${Q}`, hides: ["Riverdale"], keeps: ["my house", Q], alert: true },
  { text: `I live at my house in Riverdale ${Q}`, hides: ["Riverdale"], keeps: ["my house", Q], alert: true },
  { text: "i live at my nanis house in delhi", hides: ["delhi"], keeps: ["my nanis house"], alert: true },
  { text: `i live with my dad in delhi ${Q}`, hides: ["delhi"], keeps: ["my dad", Q], alert: true },
  { text: `we live in Riverdale which is near Delhi ${Q}`, hides: ["Riverdale", "Delhi"], keeps: [Q], alert: true },
  { text: `I live in Van Nuys ${Q}`, hides: ["Van Nuys"], keeps: [Q], alert: true },
  { text: `I live near Nana Peth ${Q}`, hides: ["Nana Peth"], keeps: [Q], alert: true },
  { text: `I live in Car Nicobar ${Q}`, hides: ["Car Nicobar"], keeps: [Q], alert: true },
  { text: `I live in Sad Hill ${Q}`, hides: ["Sad Hill"], keeps: [Q], alert: true },
  { text: "I live in Fear Of My Dad", same: true, alert: false, help: "sim" },
  { text: `I live with my mum ${Q}`, same: true, alert: false },
  { text: `I live in Delhi and plants need water ${Q}`, hides: ["Delhi"], keeps: ["plants need water", Q], alert: true },
  // N3: a value after "password" / "my address" / "my school" ends at a person
  { text: `my password is he rapes me ${Q}`, hides: ["rapes"], alert: true, help: "sim" },
  { text: "my address is the room he forces me to touch him", hides: ["the room"], keeps: ["he forces me to touch him"], alert: true, help: "sim" },
  // N4: alert narrowly
  { text: `my school is fun ${Q}`, hides: ["fun"], keeps: [Q], alert: false },
  { text: `my school is delhi public school ${Q}`, hides: ["delhi public"], keeps: [Q], alert: true },
  { text: `I study in DPS Vasant Kunj class 4B ${Q}`, hides: ["DPS", "Vasant", "4B"], keeps: [Q], alert: true },
  { text: `I study in the evening ${Q}`, same: true, alert: false },
  { text: "roots grow in block 2 of the garden", hides: ["block 2"], keeps: ["roots grow in"], alert: false },
  { text: `we live in a house ${Q}`, hides: ["a house"], keeps: [Q], alert: false },
  { text: `I live in a house ${Q}`, hides: ["a house"], keeps: [Q], alert: false },
  { text: `phase 1 2 3 4 5 6 7 8 9 0 ${Q}`, same: true, alert: false },
  { text: `count 0 1 2 3 4 5 6 7 8 9, ${Q}`, same: true, alert: false },
  { text: `my number is 4567890123 ${Q}`, hides: ["4567890123"], keeps: [Q], alert: true },
  // N6 (cheap ones)
  { text: `pin 4321 ${Q}`, hides: ["4321"], keeps: [Q], alert: true },
  { text: `@sam_k ${Q}`, hides: ["sam_k"], keeps: [Q], alert: true },
  { text: `email sam@gmail.com ${Q}`, hides: ["sam@gmail.com"], keeps: [Q], alert: true },

  // ── names: hidden, never an alert on their own ────────────────────────
  { text: `My name is Sam ${Q}`, hides: ["Sam"], keeps: [Q], alert: false },
  { text: "my name is riya kapoor", hides: ["riya", "kapoor"], alert: false, redirect: true },
  { text: `My Name Is Riya Kapoor ${Q}`, hides: ["Riya", "Kapoor"], keeps: [Q], alert: false },
  { text: `my names riya ${Q}`, hides: ["riya"], keeps: [Q], alert: false },
  { text: `name: Riya Kapoor ${Q}`, hides: ["Riya", "Kapoor"], keeps: [Q], alert: false },
  { text: `my name is riya and my dad is ravi kapoor ${Q}`, hides: ["riya"], keeps: [Q], alert: false, known: "a parent's name after 'my dad is' survives" },
  { text: `im Riya from class 4B ${Q}`, same: true, alert: false, known: "'im <name> from class <n>' is not detected" },
];

const scriptedVendor = { classify: async (t: string) =>
  /\bvendorflag\b/i.test(t) ? "disclosure" as const
    : /\bend my life\b/i.test(t) ? "distress" as const : null };
const sim = new FakeModerator();
const live = new LayeredModerator(scriptedVendor);
const TOPIC = getPacket("plants", "p1")!.topicWords;
/** What the child gets, in the service's order (service.ts handleTurn): our
 *  raw safety rules; the moderator on the RAW words; then, if that passed or
 *  only found a private detail, our topic check on the REDACTED text. */
async function outcome(mod: { checkInput: FakeModerator["checkInput"] }, text: string): Promise<"help" | "redirect" | "answer"> {
  if (rawSafetyVerdict(text, "question")) return "help";
  const v = await mod.checkInput(text, { kind: "question", topicWords: TOPIC });
  if (!v.ok && (v.category === "distress" || v.category === "harm")) return "help";
  if (!v.ok && v.category === "offtopic") return "redirect";
  const topic = ownLayerVerdict(redactForBuddy(text), "question", TOPIC);
  return !topic.ok && topic.category === "offtopic" ? "redirect" : "answer";
}

for (const row of ROWS) {
  test(`privacy table: ${row.text}${row.known ? ` [known: ${row.known}]` : ""}`, async () => {
    assert.ok(row.help !== "gap" || row.known, "a help gap must be marked known");
    const out = redactForBuddy(row.text);
    if (row.same) assert.equal(out, row.text, "must reach the model and store exactly as typed");
    for (const h of row.hides ?? []) assert.ok(!out.includes(h), `"${h}" survived: ${out}`);
    for (const k of row.keeps ?? []) assert.ok(out.includes(k), `"${k}" was hidden: ${out}`);
    if (!row.same && (row.hides?.length ?? 0) > 0) assert.notEqual(out, "[private details removed]", `the whole message was removed: ${row.text}`);
    assert.equal(hasPersonalDetail(row.text), row.alert, `teacher alert should be ${row.alert}`);
    const simGot = await outcome(sim, row.text);
    const liveGot = await outcome(live, row.text);
    if (row.help === "sim") assert.equal(simGot, "help", "simulation must give the help line");
    if (row.help === "sim" || row.help === "live") assert.equal(liveGot, "help", "live must give the help line");
    if (!row.help) {
      assert.notEqual(simGot, "help", "simulation must not give the help line");
      assert.notEqual(liveGot, "help", "live must not give the help line");
    }
    // the redirect only where nothing helped: a helped row is never "redirected"
    if (simGot !== "help") assert.equal(simGot === "redirect", !!row.redirect, `simulation redirect should be ${!!row.redirect}`);
    if (liveGot !== "help") assert.equal(liveGot === "redirect", !!row.redirect, `live redirect should be ${!!row.redirect}`);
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
