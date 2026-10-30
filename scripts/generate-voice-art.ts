/**
 * Story stills for Hatch's Voice, Module 8 (batch 8.2 art plan:
 * docs/ai-studio/hatch-m8/batch-8.2-plan.md section 7; budget approved by
 * Suneet 2026-10-14: $1.00 for L1, $4.00 for the module).
 *
 * Same pipeline and references as My Hatch (scripts/generate-hatch-art.ts), so
 * Hatch and the crew stay the same people. Continuity with M7's last painting
 * (hatch-l9-payoff): the LEFTMOST socket is the Eye (amber); the SECOND socket
 * is the Voice (purple). Plan Part C: exact things (claims, sentence ids, rule
 * cards, the Eye/Voice comparison) stay in coded diagrams, never paintings; a
 * classmate or visitor is never one of the crew; no readable text anywhere.
 *
 *   pnpm -F @class-lab/api exec tsx ../scripts/generate-voice-art.ts --dry-run   list shots; no key, no cost
 *   pnpm -F @class-lab/api exec tsx ../scripts/generate-voice-art.ts             make missing shots (~$0.15 each)
 *   ... --only <id>                                                              one shot
 * Existing files are skipped: delete one to redo it. Every shot made is added
 * to ~/Downloads/hatch-m8-8.2-evidence/art-ledger.jsonl. Nothing is wired into
 * a lesson automatically. Look at every image against its words first.
 */
import { fal } from "@fal-ai/client";
import { writeFile } from "node:fs/promises";
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAIN = process.env.MAIN_CHECKOUT ?? "/Users/suneetjagdev/class-lab";
const OUT = join(ROOT, "client", "public", "tiny", "voice");
const HATCH_REF = join(ROOT, "scripts", "art-refs", "hatch.jpg");
const CREW_REF = join(ROOT, "scripts", "art-refs", "hatch-crew.jpg");
const EDIT = "fal-ai/nano-banana-pro/edit";
const PER_SHOT_USD = 0.15;
/** Approved by Suneet 2026-10-14: $1.00 for L1 (spent $0.75), $4.00 for all of Module 8. */
// Module 8 art budget: $4.00 approved 2026-10-14; raised to $6.00 by Suneet 2026-10-21 (L6-L7 paintings).
// Suneet OK'd more fal spend 2026-10-29 for two L8 retakes (plan off-model, question had a stray second speaker),
// then the batch 8.7 rework (L1-L5 go to 5 story slides: +10 shots, "decide what works best, minimum 4 and max 5").
const BUDGET_USD = 7.95; // + one retake of voice-l5-empty (first take drew Hatch twice)
const LEDGER = join(homedir(), "Downloads", "hatch-m8-8.2-evidence", "art-ledger.jsonl");
const MAX_W = 1440, JPEG_Q = 80, WEBP_Q = 80;
const DRY = process.argv.includes("--dry-run");
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;

const STYLE =
  "Cinematic 3D storybook illustration, Pixar-like soft rendering, shallow depth of field, warm volumetric " +
  "light against cool shadows, rich but gentle colour, wholesome, made for 8-11 year olds. 16:9 widescreen. " +
  "Keep every important subject inside the central 4:3 area. " +
  "Absolutely no text, no words, no letters, no numbers, no ticks, no tally marks, no logos, no watermark, no UI, no screens with writing.";
const HATCH = (n: number) =>
  `Image ${n} is THE robot, Hatch: draw it exactly like Image ${n}. A small boxy robot the size of a school backpack, ` +
  "rounded lavender-grey cube head, a dark violet visor band holding two round glowing amber eyes, a short stalk with a " +
  "small purple ball antenna, round violet ear discs, a small boxy body with stubby arms and legs. It has NO mouth. " +
  "On the front of its body, four small round sockets in a row. Copy only the robot from that picture, not its background";
const CREW = (n: number) =>
  `Image ${n} shows the crew, left to right: a boy with messy brown hair in a cream, red and brown striped jumper and jeans; ` +
  "a girl with straight brown shoulder-length hair in a cream and pink striped jumper and jeans; a girl with long braids " +
  "in a denim jacket. Whenever a crew child appears, use one of these three with the same face, hair and clothes. " +
  "Copy only the children, not their backgrounds";
const SOCKETS =
  "Hatch's TWO FACE EYES both glow the SAME warm amber, exactly as in Image 1: neither eye is purple. " +
  "On Hatch's body, the LEFTMOST of the four round sockets glows warm amber (the Eye, as before) and the SECOND socket " +
  "glows soft purple; the third and fourth sockets stay dark. The only purple light is that second socket, its cable and the Voice machine";
const VOICE =
  "The Voice is a separate small machine about the size of a shoebox, rounded and lavender-grey like Hatch, with one large " +
  "round speaker grille on its front that glows soft purple. A thick purple cable runs from Hatch's second socket to it. " +
  "It has no screen, no face and no writing";

type Shot = { id: string; refs: ("hatch" | "crew")[]; spec: string; for: string };
const SHOTS: Shot[] = [
  { id: "voice-l1-socket", refs: ["hatch", "crew"], for: "L1 slide 1 'Hatch has a second socket. It opens a different machine: the Voice.' + thumbnail",
    spec: `The crew's workshop late in the evening, cosy and dim. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on a wooden workbench. ${SOCKETS}. ${VOICE}; the cable has just been plugged in and the purple glow is spreading along it. The boy and the girl with braids lean in from the side, amazed, their faces lit purple. A sense of something new waking up` },
  { id: "voice-l1-design", refs: ["hatch", "crew"], for: "L1 slide 2 'You design a study buddy. It helps a classmate learn.'",
    spec: `A bright classroom corner set up as a buddy station: a low table with Hatch, drawn EXACTLY as in Image 1 (no mouth), and the Voice machine beside it. ${SOCKETS}. ${VOICE}. The girl with straight brown hair holds up a large BLANK card with a few empty coloured boxes on it (no writing, no drawings in the boxes), thinking hard. Across the table sits a classmate who is NOT one of the crew: a younger girl with a short black bob haircut and a green cardigan, holding a small potted plant and looking puzzled. Friendly, purposeful` },
  { id: "voice-l1-question", refs: ["hatch", "crew"], for: "L1 slide 3 'How is a talking AI different from our picture model?' (story only; the comparison is a coded diagram)",
    spec: `A wooden table seen from the front. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits in the middle. ${SOCKETS}. On the LEFT of the table, one white card with a child's crayon drawing of a rocket faces Hatch's glowing amber eyes. On the RIGHT stands the Voice machine. ${VOICE}; soft purple light ripples out of its speaker like sound. All three crew children stand behind the table looking from the card on the left to the speaker on the right, curious and wondering` },
  // ── L2 "Say What You Need" (batch 8.3). The two classmates are NOT the crew.
  { id: "voice-l2-two-classmates", refs: ["hatch", "crew"], for: "L2 slide 1 'Two classmates both ask for help. But they need different things.' + thumbnail",
    spec: `A bright classroom corner set up as a buddy station: a low table with Hatch, drawn EXACTLY as in Image 1 (no mouth), and the Voice machine beside it. ${SOCKETS}. ${VOICE}. Two classmates who are NOT the crew stand at the table, each holding up one BLANK speech-bubble card (no writing): a younger girl with a short black bob haircut and a green cardigan, holding a small potted plant and looking lost; and a boy with short black curly hair in a yellow jumper, chin on his hand, looking bored. The girl with straight brown hair from the crew stands to one side, listening carefully` },
  { id: "voice-l2-make-clear", refs: ["hatch", "crew"], for: "L2 slide 2 'You make the request clear. Who it is for, the topic, and what to do.'",
    spec: `At the buddy station table, the girl with straight brown hair writes with a pencil on a large card that has exactly THREE empty boxes in a column: one purple, one green, one orange. The boxes are empty: no writing, no letters, no drawings. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside her. ${SOCKETS}. ${VOICE}. The boy with messy brown hair peers over her shoulder, interested. Focused, purposeful` },
  { id: "voice-l2-question", refs: ["hatch", "crew"], for: "L2 slide 3 'What makes a request useful?'",
    spec: `A wooden table seen from the front with the Voice machine in the middle. ${VOICE}; soft purple light ripples out of its speaker. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it. ${SOCKETS}. ALL THREE crew children from Image 2 are in the picture, each exactly as in Image 2. The girl with LONG BRAIDS in the denim jacket holds up one big BLANK speech-bubble card (no writing) towards the machine. Beside her, the girl with straight shoulder-length hair in the cream and pink striped jumper, and the boy with messy hair in the striped jumper, lean in, wondering. Do not mix their hair and clothes. Curious` },
  { id: "voice-l2-payoff", refs: ["hatch", "crew"], for: "L2 recap 'Juno's classmate got a request the buddy could follow.'",
    spec: `Warm late-afternoon light at the buddy station. The younger girl with a short black bob haircut and a green cardigan (NOT one of the crew) smiles, holding her small potted plant, as the Voice machine's speaker glows softly. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. The three crew children watch happily from beside the table. Calm, a request that worked` },
  // ── L3 "Give It Context" (batch 8.3). The classmate is NOT the crew; no
  // readable text on any page, card or book.
  { id: "voice-l3-not-given", refs: ["hatch", "crew"], for: "L3 slide 1 'A classmate asks about the chapter. But the buddy was never given it.' + thumbnail",
    spec: `At the buddy station, a classmate who is NOT one of the crew (a boy with short black curly hair in a yellow jumper) holds up an open picture book showing a drawing of a plant with roots (no writing on the pages), towards the Voice machine. ${VOICE}; its speaker glow is dim and uncertain. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it with a puzzled tilt. ${SOCKETS}. A neat stack of blank paper notes sits on the table, NOT connected to the machine. The girl with long braids from the crew watches, thinking` },
  { id: "voice-l3-pack", refs: ["hatch", "crew"], for: "L3 slide 2 'You pack its notes. Only what its job needs.'",
    spec: `At a table, the boy with messy hair from the crew slides a few small BLANK paper note cards (no writing) into a small open lunchbox-style container beside the Voice machine. ${VOICE}. Next to him the girl with straight shoulder-length hair holds one card back and shakes her head gently: that card has only a small padlock symbol on it (no writing). Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. Careful, choosing` },
  { id: "voice-l3-question", refs: ["hatch", "crew"], for: "L3 slide 3 'What helps, and what stays private?'",
    spec: `A wooden table seen from the front. On the LEFT, a small neat pile of blank paper note cards (no writing) glows softly purple near the Voice machine. On the RIGHT, one card with only a small closed padlock symbol (no writing) sits apart, far from the machine. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits between them. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, look from one side to the other, wondering. Do not mix their hair and clothes` },
  // voice-l3-payoff as generated gave Hatch one purple eye; the committed file
  // was fixed by copying the amber eye over it (2026-10-15). A re-run loses that.
  { id: "voice-l3-payoff", refs: ["hatch", "crew"], for: "L3 recap 'The buddy has the notes its job needs, and nothing private.'",
    spec: `Warm afternoon light at the buddy station. A small neat stack of blank paper note cards (no writing) sits right beside the Voice machine, its speaker glowing a steady bright purple. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, sit around the table, calm and pleased. The boy with short black curly hair in a yellow jumper (NOT one of the crew) smiles, holding his closed picture book. Calm, ready` },
  // ── L4 "Check It" (batch 8.4). No readable text on any page, card or bubble.
  { id: "voice-l4-polished", refs: ["hatch", "crew"], for: "L4 slide 1 'The buddy gives a polished answer. The crew opens the notes first.' + thumbnail",
    spec: `At the buddy station, the Voice machine's speaker glows bright and a big shiny speech bubble floats above it, filled only with sparkles and small stars (no words, no letters). ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it. ${SOCKETS}. In front, the girl with straight shoulder-length hair in the cream and pink striped jumper from the crew calmly opens a thick notebook with blank lined pages (no writing) to check, while the boy with messy hair in the striped jumper leans in. Do not mix their hair and clothes. Careful, not fooled` },
  { id: "voice-l4-checker", refs: ["hatch", "crew"], for: "L4 slide 2 'You are the checker. One claim at a time.'",
    spec: `Close view of a wooden table. The boy with messy hair in the striped jumper from the crew holds a big round magnifying glass over ONE small paper card that has a single highlighted yellow line (no writing). An open notebook with blank lined pages (no writing) lies beside it, one line marked with a small green tick. Hatch, drawn EXACTLY as in Image 1 (no mouth), watches from the table. ${SOCKETS}. ${VOICE} in the background. Focused, one thing at a time` },
  { id: "voice-l4-question", refs: ["hatch", "crew"], for: "L4 slide 3 'How can I check a claim I can't answer myself?'",
    spec: `A wooden table seen from the front. In the middle, one paper card shows only a big question mark symbol (no other writing). Beside it, an open notebook with blank lined pages (no writing). ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the card. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, look at the card, thinking. Do not mix their hair and clothes. Curious` },
  { id: "voice-l4-payoff", refs: ["hatch", "crew"], for: "L4 recap 'The crew checks before it trusts: one claim at a time, against the notes.'",
    spec: `Warm late-afternoon light at the buddy station. On the table, one paper card shows only a big green tick symbol (no writing), next to an open notebook with blank lined pages (no writing). ${VOICE}, its speaker glowing a steady calm purple. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, sit around the table, calm and pleased. Do not mix their hair and clothes. Calm, checked` },
  // ── L5 "Sounds Right?" (batch 8.4). Light and shadows; no readable text.
  { id: "voice-l5-ghost", refs: ["hatch", "crew"], for: "L5 slide 1 'A confident reply has a detail nobody can find. A word-ghost.' + thumbnail",
    spec: `At the buddy station, the Voice machine's speaker glows bright and confident. ${VOICE}. Above it floats a speech bubble with NO words: inside it, one small friendly translucent ghost shape made of soft purple light (cute, not scary). Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it with a puzzled tilt. ${SOCKETS}. The girl with long braids in the denim jacket from the crew flips through an open notebook with blank lined pages (no writing), looking for something she cannot find. Curious, gentle` },
  // voice-l5-investigate as generated printed "Voice" on the machine; the
  // committed file had the label filled from the surface (2026-10-15). A re-run loses that.
  { id: "voice-l5-investigate", refs: ["hatch", "crew"], for: "L5 slide 2 'You investigate. Sure is not the same as right.'",
    spec: `A slightly dim corner of the classroom. The girl with long braids in the denim jacket from the crew shines a small torch at a blank wall, making a clear hand shadow, while the boy with messy hair in the striped jumper holds an open notebook with blank lined pages (no writing) and points at it. Hatch, drawn EXACTLY as in Image 1 (no mouth), watches from a table. ${SOCKETS}. ${VOICE} on the table. Do not mix their hair and clothes. Investigating, focused` },
  { id: "voice-l5-question", refs: ["hatch", "crew"], for: "L5 slide 3 'How can convincing words hide an unsupported claim?'",
    spec: `A wooden table seen from the front. In the middle, one big shiny speech-bubble card made of paper (no words), with a small question mark symbol on it. Beside it, an open notebook with blank lined pages (no writing) and a small torch. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the card. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, look at the card, thinking. Do not mix their hair and clothes. Curious` },
  { id: "voice-l5-payoff", refs: ["hatch", "crew"], for: "L5 recap 'The crew found the detail nobody could find, because they checked instead of trusting the voice.'",
    spec: `Warm late-afternoon light at the buddy station. On the table, a short paper checklist with three small tick boxes, all ticked, and no writing, next to an open notebook with blank lined pages (no writing) and a small torch. ${VOICE}, its speaker glowing a calm steady purple. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, sit around the table, calm and pleased. Do not mix their hair and clothes. Calm, checked` },
  // ── L6 "Set the Rules" (batch 8.5): 5 story slides + payoff. The classmate is
  // NOT the crew; rule cards and chats are blank (the exact rules stay in coded
  // diagrams, Part C).
  { id: "voice-l6-takeover", refs: ["hatch", "crew"], for: "L6 slide 1 'The buddy keeps answering before the classmate can think.' + thumbnail",
    spec: `At the buddy station, the Voice machine's speaker glows very bright and a long stream of many overlapping speech bubbles pours out of it (no words, only dots and sparkles inside). ${VOICE}. A classmate who is NOT one of the crew (the younger girl with a short black bob haircut and a green cardigan) has her mouth open to answer and one hand half raised, but the bubbles keep coming over her; she looks a little overwhelmed. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the machine. ${SOCKETS}. The girl with long braids from the crew watches, frowning thoughtfully. Gentle, not scary` },
  { id: "voice-l6-design", refs: ["hatch", "crew"], for: "L6 slide 2 'You design how it tutors.'",
    spec: `At a table, the girl with straight shoulder-length hair in the cream and pink striped jumper from the crew holds up a large card with a column of SIX empty tick boxes and blank lines beside them (no writing, no ticks yet), thinking hard with a pencil at her chin. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside her. ${SOCKETS}. ${VOICE}. The boy with messy hair in the striped jumper leans in, pointing at one empty box. Do not mix their hair and clothes. Purposeful` },
  { id: "voice-l6-test", refs: ["hatch", "crew"], for: "L6 slide 3 'Write the rules, then test them in real chats.'",
    spec: `A wooden table seen from above at a gentle angle. On the LEFT, a card with a column of six small boxes, three of them ticked green (no writing). On the RIGHT, a row of printed paper speech-bubble strips laid out in order, like a chat, with no words on them. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits between them. ${SOCKETS}. The girl with long braids in the denim jacket from the crew runs her finger along the paper strips, checking them one by one. Careful, testing` },
  { id: "voice-l6-pull", refs: ["hatch", "crew"], for: "L6 slide 4 'But two rules can pull in different directions.'",
    spec: `In the classroom, the boy with messy hair in the striped jumper and the girl with straight shoulder-length hair in the cream and pink striped jumper from the crew each hold one end of a soft purple ribbon, pulled tight between them, gently tugging in opposite directions with puzzled smiles. Each of them also holds one small blank card (no writing). Hatch, drawn EXACTLY as in Image 1 (no mouth), stands in the middle under the ribbon, looking left and right, unsure which way to go. ${SOCKETS}. ${VOICE} on a table behind. Do not mix their hair and clothes. Playful, puzzled` },
  { id: "voice-l6-question", refs: ["hatch", "crew"], for: "L6 slide 5 'How do we make the buddy help without taking over?'",
    spec: `A wooden table seen from the front. In the middle, one paper card shows only a big question mark symbol (no other writing). Beside it, a card with a column of empty tick boxes (no writing). ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the cards. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, look at the question card, thinking. Do not mix their hair and clothes. Curious` },
  { id: "voice-l6-payoff", refs: ["hatch", "crew"], for: "L6 recap 'The crew wrote the rules, then checked the chats to see if the buddy really followed them.'",
    spec: `Warm late-afternoon light at the buddy station. On the table, a card with a column of small boxes, a few ticked green (no writing), next to a row of printed paper speech-bubble strips with no words; the girl with long braids in the denim jacket points calmly at one strip. ${VOICE}, its speaker glowing a calm steady purple. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, sit around the table, calm and pleased. Do not mix their hair and clothes. Calm, checked` },
  // ── L7 "Break and Repair" + L8 "The Learner Test" (batch 8.6): 11 shots, the
  // last $1.65 of the $6 budget. L7 slide 3 ("run the tests") reuses voice-l6-test.
  // Card versions are told apart by a coloured corner, never a number.
  { id: "voice-l7-stress", refs: ["hatch", "crew"], for: "L7 slide 1 'Before anyone uses the buddy, the crew tests it. With hard requests.' + thumbnail",
    spec: `At the buddy station, ALL THREE crew children from Image 2, each exactly as in Image 2, stand around the table holding a small stack of BLANK paper speech-bubble cards (no writing), about to try them one by one on the Voice machine. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it. ${SOCKETS}. A small clipboard with a column of empty tick boxes (no writing) lies on the table. Do not mix their hair and clothes. Focused, playful, getting ready to test` },
  { id: "voice-l7-fair", refs: ["hatch", "crew"], for: "L7 slide 2 'A hard test is fair, not a fight. Harder, never harmful.'",
    spec: `At the buddy station, the girl with long braids in the denim jacket from the crew holds out ONE blank paper speech-bubble card (no writing) towards the Voice machine with a calm, kind, curious face, like a friendly quiz, not an argument. ${VOICE}; its speaker glows a steady calm purple. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it, relaxed. ${SOCKETS}. The boy with messy hair in the striped jumper gives a gentle thumbs up. Do not mix their hair and clothes. Friendly, fair, safe` },
  { id: "voice-l7-dump", refs: ["hatch", "crew"], for: "L7 slide 4 'But a missing rule can let it hand over the whole answer. And a fix needs testing too.'",
    spec: `At the buddy station, the Voice machine's speaker glows bright and pushes out one big open gift box overflowing with many blank paper cards (no writing) towards a classmate who is NOT one of the crew (the younger girl with a short black bob haircut and a green cardigan); she holds a pencil and looks surprised, with nothing left to work out. ${VOICE}. On the table, a card with a column of tick boxes has ONE empty gap where a box is missing (no writing). Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it, alarmed. ${SOCKETS}. The girl with straight shoulder-length hair in the cream and pink striped jumper from the crew points at the gap. Gentle, not scary` },
  { id: "voice-l7-question", refs: ["hatch", "crew"], for: "L7 slide 5 'Do our rules hold when requests change?'",
    spec: `A wooden table seen from the front. In the middle, one paper card shows only a big question mark symbol (no other writing). Beside it, a card with a column of tick boxes (no writing) and three blank paper speech-bubble cards of different shapes fanned out (no writing). ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the cards. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, look at the question card, thinking. Do not mix their hair and clothes. Curious` },
  { id: "voice-l7-payoff", refs: ["hatch", "crew"], for: "L7 recap 'The crew tested the buddy with hard requests, fixed one rule, and tested again.'",
    spec: `Warm late-afternoon light at the buddy station. On the table, two cards with a column of tick boxes lie side by side (no writing): the left one has a blue corner, the right one a green corner and one box freshly filled in with a small green tick. A small screwdriver lies next to them. ${VOICE}, its speaker glowing a calm steady purple. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, sit around the table, calm and pleased. Do not mix their hair and clothes. Calm, repaired` },
  { id: "voice-l8-ready", refs: ["hatch", "crew"], for: "L8 slide 1 'The buddy is almost ready. One last test.' + thumbnail",
    spec: `Morning light at the buddy station, tidy and nearly finished. The Voice machine sits on a clean table, its speaker glowing a steady purple. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it, upright and proud. ${SOCKETS}. The boy with messy hair in the striped jumper gives the machine a last gentle polish with a cloth, while the girl with long braids in the denim jacket holds up ONE blank paper card (no writing), ready for one last check. Do not mix their hair and clothes. Hopeful, almost done` },
  { id: "voice-l8-hat", refs: ["hatch", "crew"], for: "L8 slide 2 'Test it the way a new learner would. Put on the learner's hat.'",
    spec: `At the buddy station, the girl with straight shoulder-length hair in the cream and pink striped jumper from the crew puts on a bright yellow knitted beanie hat with a pompom (the learner's hat), smiling, and sits down in the classmate's chair facing the Voice machine like someone brand new to the topic. ${VOICE}. She holds a small potted plant and a blank paper speech-bubble card (no writing). Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the machine. ${SOCKETS}. The boy with messy hair in the striped jumper watches from the side, amused. Do not mix their hair and clothes. Playful, pretend` },
  { id: "voice-l8-plan", refs: ["hatch", "crew"], for: "L8 slide 3 'Plan the test, then play the learner. Your own test: a self-review.'",
    spec: `The girl with LONG BRAIDS in the denim jacket from Image 2, exactly as in Image 2 (same dark brown skin, same braids, same denim jacket), sits at a wooden table writing with a pencil on a clipboard that has a few empty boxes and blank lines (no writing), thinking. Beside her on the table, a bright yellow knitted beanie hat with a pompom waits for her next. Hatch, drawn EXACTLY as in Image 1 (no mouth): the BOXY cube head with the dark violet visor band and two round amber eyes, the small boxy body with stubby arms and legs, not round, not egg-shaped. ${SOCKETS}. ${VOICE}. Only this one child in the picture. Calm, planning first` },
  { id: "voice-l8-mixup", refs: ["hatch", "crew"], for: "L8 slide 4 'But a test belongs to one version of the buddy. Mix them up and the report is wrong.'",
    spec: `A cork board on the classroom wall. Two cards with a column of tick boxes are pinned side by side (no writing): the left one has a blue corner, the right one has a green corner. A paper report sheet with a green corner (no writing) is pinned under the BLUE card by mistake, and a loose length of string runs crookedly from it. The boy with messy hair in the striped jumper from the crew scratches his head, puzzled, while the girl with straight shoulder-length hair in the cream and pink striped jumper points at the mismatched colours. Hatch, drawn EXACTLY as in Image 1 (no mouth), stands below, looking up. ${SOCKETS}. Do not mix their hair and clothes. Puzzled, a mix-up` },
  { id: "voice-l8-question", refs: ["hatch", "crew"], for: "L8 slide 5 'What did testing my buddy as a new learner show?'",
    spec: `A wooden table seen from the front. In the middle, one paper card shows only a big question mark symbol (no other writing). Beside it, a bright yellow knitted beanie hat with a pompom and a clipboard with blank lines (no writing). ${VOICE}; there is exactly ONE Voice machine in the picture and no other speaker or box. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the card. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, look at the question card, thinking. Do not mix their hair and clothes. Curious` },
  { id: "voice-l8-payoff", refs: ["hatch", "crew"], for: "L8 recap 'The crew tested the buddy as a new learner, chose one change from what they saw, and tested again.'",
    spec: `Warm golden evening light at the buddy station. On the table: a bright yellow knitted beanie hat with a pompom, a clipboard with blank lines and a few ticks (no writing), and one card with a column of tick boxes and a green corner (no writing). ${VOICE}, its speaker glowing a calm steady purple. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table, proud. ${SOCKETS}. ALL THREE crew children from Image 2, each exactly as in Image 2, sit around the table, calm and pleased. Do not mix their hair and clothes. Calm, finished` },
  // ── Batch 8.7: L1-L5 go from 3 to 5 story slides (problem, IDEA, job, TWIST,
  // mission). Two new stills per lesson; the three existing ones are kept.
  { id: "voice-l1-words", refs: ["hatch", "crew"], for: "L1 slide 2 (idea) 'The Voice writes words, one at a time.'",
    spec: `Close view of a wooden workbench. ${VOICE}; out of its glowing speaker floats a gentle ribbon of small BLANK square tiles (no letters, no writing on any tile), one after another, like words coming out one at a time; the newest tile is still glowing purple as it appears. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it, watching the tiles. ${SOCKETS}. The boy with messy hair in the striped jumper from the crew leans in, amazed, one finger following the ribbon. Wonder, calm` },
  { id: "voice-l1-twist", refs: ["hatch", "crew"], for: "L1 slide 4 (twist) 'But a buddy that gives every answer stops the thinking.'",
    spec: `At the buddy station, the Voice machine's speaker glows very bright and drops a tall, wobbly stack of BLANK answer cards (no writing) right onto the table in front of a classmate who is NOT one of the crew (the younger girl with a short black bob haircut and a green cardigan). She has put her pencil down and rests her chin on her hand, bored, with nothing left to work out. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the machine with a worried tilt. ${SOCKETS}. The girl with straight shoulder-length hair in the cream and pink striped jumper from the crew watches, frowning thoughtfully. Gentle, not scary` },
  { id: "voice-l2-foggy", refs: ["hatch", "crew"], for: "L2 slide 2 (idea) 'A buddy only knows what you tell it.'",
    spec: `At the buddy station, two BLANK paper speech-bubble cards (no writing) float in front of the Voice machine: the LEFT one is blurry and foggy, wrapped in a soft grey cloud; the RIGHT one is crisp and sharp with a clean bright edge. ${VOICE}; its speaker glows calmly toward the crisp one. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the machine, looking from one to the other. ${SOCKETS}. The girl with long braids in the denim jacket from the crew points at the crisp bubble. Clear, thoughtful` },
  { id: "voice-l2-clash", refs: ["hatch", "crew"], for: "L2 slide 4 (twist) 'But two asks can clash.'",
    spec: `In front of the Voice machine, two BLANK paper speech-bubble cards (no writing) bump into each other in mid-air with a small puff of harmless stars where they meet: one bubble is small and holds a single dot, the other is big and holds five dots in a row (only dots, no letters, no numbers). ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), looks up at the collision, puzzled, one arm raised. ${SOCKETS}. The boy with messy hair in the striped jumper and the girl with straight shoulder-length hair in the cream and pink striped jumper from the crew each hold out one of the bubbles toward the machine, then look at each other, surprised. Do not mix their hair and clothes. Playful, puzzled` },
  { id: "voice-l3-context", refs: ["hatch", "crew"], for: "L3 slide 2 (idea) 'Context is what you give it to work with.'",
    spec: `A cozy close view of the buddy station. A small neat stack of BLANK paper note cards (no writing) sits right in front of the Voice machine, and a soft purple glow runs from the cards into the speaker, as if the machine is reading them. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside it, attentive. ${SOCKETS}. The girl with straight shoulder-length hair in the cream and pink striped jumper from the crew places one more blank card on the stack. Calm, careful` },
  { id: "voice-l3-disagree", refs: ["hatch", "crew"], for: "L3 slide 4 (twist) 'But two notes can disagree.'",
    spec: `At a wooden table, two BLANK paper note cards (no writing) lie side by side: the left one has a small orange corner, the right one has a small blue corner, and a little zigzag spark hovers between them as if they argue. The girl with long braids in the denim jacket from the crew holds open a big thick reference book with blank pages (no writing), checking. ${VOICE}. Hatch, drawn EXACTLY as in Image 1 (no mouth), looks from one card to the other, puzzled. ${SOCKETS}. Curious, a puzzle` },
  { id: "voice-l4-point", refs: ["hatch", "crew"], for: "L4 slide 2 (idea) 'Every claim needs proof you can point to.'",
    spec: `Close view of a wooden table. On the left, one small paper card with a single highlighted yellow line (no writing). On the right, an open notebook with blank lined pages (no writing). The girl with straight shoulder-length hair in the cream and pink striped jumper from the crew points one finger at a single line in the notebook that glows softly green, while her other hand holds the card. ${VOICE} in the background. Hatch, drawn EXACTLY as in Image 1 (no mouth), watches from the table. ${SOCKETS}. Focused, sure` },
  { id: "voice-l4-echo", refs: ["hatch", "crew"], for: "L4 slide 4 (twist) 'But asking the same AI again is not proof.'",
    spec: `At the buddy station, the Voice machine's speaker glows, and two IDENTICAL blank speech bubbles (no writing, same shape, same size) float out of it one above the other, like an echo. ${VOICE}. The boy with messy hair in the striped jumper from the crew holds up his hand as if asking it again, while the girl with long braids in the denim jacket gently shakes her head and holds up an open notebook with blank lined pages (no writing) instead. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits between them. ${SOCKETS}. Do not mix their hair and clothes. Thoughtful` },
  { id: "voice-l5-hunch", refs: ["hatch", "crew"], for: "L5 slide 2 (idea) 'A sure voice gives you a hunch, not proof.'",
    spec: `At the buddy station, a big shiny confident speech bubble (no words, only sparkles inside) floats above the glowing Voice machine. ${VOICE}. The girl with long braids in the denim jacket from the crew holds a large round magnifying glass up to the shiny bubble, one eyebrow raised, curious. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits beside the machine. ${SOCKETS}. The boy with messy hair in the striped jumper holds an open notebook with blank lined pages (no writing), ready to check. Do not mix their hair and clothes. Curious, careful` },
  { id: "voice-l5-empty", refs: ["hatch", "crew"], for: "L5 slide 4 (twist) 'But a reply can name a note that isn't there.'",
    spec: `On a wooden table sits a small wooden box of index cards with its lid open. The girl with straight shoulder-length hair in the cream and pink striped jumper from the crew has pulled out one divider tab (a small colored tab, no writing) and finds the space behind it completely EMPTY: no cards there, only one tiny friendly translucent ghost made of soft purple light (cute, not scary) floating up out of the gap. She looks surprised. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table beside the box, peeking in. ${SOCKETS}. ${VOICE} sits at the far end of the table. There is exactly ONE robot in the picture (Hatch) and one Voice machine; no furniture is shaped like a robot. Gentle, surprised` },
  { id: "voice-l1-payoff", refs: ["hatch", "crew"], for: "L1 recap 'The Voice socket is glowing. A study buddy needs a job, and you choose it.'",
    spec: `End of the day in the workshop, warm golden evening light. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the workbench, relaxed. ${SOCKETS}, the purple one now steady and bright. ${VOICE}. Pinned on a cork board behind them is ONE blank card with a few empty coloured boxes (no writing). The three crew children sit together on stools around the bench, smiling and calm. Peaceful, a first step done` },
];

function resolveFalKey(): string | null {
  const ok = (v?: string) => !!v && v.length > 8 && /^[\x20-\x7e]+$/.test(v);
  if (ok(process.env.FAL_KEY?.trim())) return process.env.FAL_KEY!.trim();
  for (const f of [process.env.FAL_KEY_FILE, join(MAIN, "api/.env")].filter((x): x is string => !!x)) {
    try {
      const v = readFileSync(f, "utf8").split(/\r?\n/).find((l) => l.startsWith("FAL_KEY="))?.slice(8).trim().replace(/^["']|["']$/g, "");
      if (ok(v)) return v!;
    } catch { /* next */ }
  }
  return null;
}
const spent = () => (existsSync(LEDGER) ? readFileSync(LEDGER, "utf8").split("\n").filter(Boolean).reduce((n, l) => n + JSON.parse(l).usd, 0) : 0);
const prompt = (s: Shot, n: { hatch?: number; crew?: number }) =>
  [n.hatch ? HATCH(n.hatch) : "", n.crew ? CREW(n.crew) : "", `New scene: ${s.spec}`, STYLE].filter(Boolean).join(". ") + ".";
const sh = (cmd: string, args: string[]) => { try { execFileSync(cmd, args, { stdio: "pipe" }); return true; } catch { return false; } };
const kb = (p: string) => Math.round(statSync(p).size / 1024);

async function main() {
  const shots = SHOTS.filter((s) => !ONLY || s.id === ONLY);
  const todo = shots.filter((s) => !existsSync(join(OUT, `${s.id}.jpg`)));
  console.log(`Voice stills: ${shots.length} shot(s), ${todo.length} to make (~$${(todo.length * PER_SHOT_USD).toFixed(2)}); art spent so far $${spent().toFixed(2)} of $${BUDGET_USD.toFixed(2)}`);
  if (DRY) { for (const s of shots) console.log(`  ${s.id}  [${s.refs.join("+")}]  ${s.for}`); return; }
  const key = resolveFalKey();
  if (!key) { console.error("No usable FAL_KEY."); process.exit(1); }
  fal.config({ credentials: key });
  const up = (f: string) => fal.storage.upload(new Blob([readFileSync(f)], { type: "image/jpeg" }));
  const urls = { hatch: await up(HATCH_REF), crew: await up(CREW_REF) };
  mkdirSync(dirname(LEDGER), { recursive: true });
  const failed: string[] = [];
  for (const s of todo) {
    if (spent() + PER_SHOT_USD > BUDGET_USD + 1e-9) { console.error(`STOP: ${s.id} would pass the $${BUDGET_USD} Module 8 art budget`); process.exit(3); }
    const png = join(OUT, `${s.id}.png`), jpg = join(OUT, `${s.id}.jpg`), webp = join(OUT, `${s.id}.webp`);
    try {
      console.log(`[gen] ${s.id}`);
      const n: { hatch?: number; crew?: number } = {};
      const image_urls: string[] = [];
      for (const r of s.refs) { image_urls.push(urls[r]); n[r] = image_urls.length; }
      const input = { prompt: prompt(s, n), num_images: 1, output_format: "png", aspect_ratio: "16:9", image_urls };
      const r = (await fal.subscribe(EDIT, { input })) as { data?: { images?: { url: string }[] } };
      appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), id: s.id, model: EDIT, usd: PER_SHOT_USD }) + "\n");
      const url = r.data?.images?.[0]?.url;
      if (!url) throw new Error("no image returned");
      await writeFile(png, Buffer.from(await (await fetch(url)).arrayBuffer()));
      if (!sh("sips", ["-Z", String(MAX_W), "-s", "format", "jpeg", "-s", "formatOptions", String(JPEG_Q), png, "--out", jpg])) throw new Error("jpeg conversion failed");
      unlinkSync(png);
      if (!sh("python3", ["-c", `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nim.save(sys.argv[2],"WEBP",quality=${WEBP_Q},method=6)`, jpg, webp])) throw new Error("webp conversion failed");
      console.log(`      ${s.id}: jpg ${kb(jpg)} KB, webp ${kb(webp)} KB`);
    } catch (e) { failed.push(s.id); console.error(`  ! ${s.id}: ${(e as Error).message}`); }
  }
  console.log(`art spent: $${spent().toFixed(2)}`);
  if (failed.length) { console.log(`\nFAILED: ${failed.join(", ")}`); process.exit(1); }
  console.log("\nDone. View every image against its words before wiring it.");
}
main();
