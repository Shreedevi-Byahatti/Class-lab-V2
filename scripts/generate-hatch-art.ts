/**
 * Story stills for My Hatch, Module 7 L1-L9 (briefs in docs/ai-studio/hatch-m7/art-status.md).
 *
 * Two references keep the cast consistent across stills:
 *   scripts/art-refs/hatch.jpg       Hatch as most shipped stills draw it (from l6-census)
 *   scripts/art-refs/hatch-crew.jpg  the crew, three children taken from existing stills:
 *                                    A l8-mapmaker, B l6-wrong-bin, C l4-swap-day
 * L1-L3 never name the children. From L4 the words do, always the same way:
 * Juno = B (straight hair, her robots are boxy), Vik = A (messy hair, round
 * robots), Bo = C (braids). A still that pairs a child with a style must match.
 *
 *   pnpm art:hatch --dry-run    list shots; no key, no cost
 *   pnpm art:hatch              make missing shots (~$0.15 each, nano-banana-pro)
 *   pnpm art:hatch --only <id>  one shot
 * Existing files are skipped: delete one to redo it. Nothing is wired into a
 * lesson automatically. Look at every image against its words first.
 * Key: FAL_KEY in the environment, else FAL_KEY_FILE (only its FAL_KEY line is read).
 */
import { fal } from "@fal-ai/client";
import { writeFile } from "node:fs/promises";
import { existsSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "client", "public", "tiny", "blip");
const HATCH_REF = join(ROOT, "scripts", "art-refs", "hatch.jpg");
const CREW_REF = join(ROOT, "scripts", "art-refs", "hatch-crew.jpg");
const EDIT = "fal-ai/nano-banana-pro/edit";
const PLAIN = "fal-ai/nano-banana-pro";
const MAX_W = 1440, JPEG_Q = 80, WEBP_Q = 80;
const DRY = process.argv.includes("--dry-run");
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;

const STYLE =
  "Cinematic 3D storybook illustration, Pixar-like soft rendering, shallow depth of field, warm volumetric " +
  "light against cool shadows, rich but gentle colour, wholesome, made for 8-11 year olds. 16:9 widescreen. " +
  "Keep every important subject inside the central 4:3 area. " +
  "Absolutely no text, no words, no letters, no numbers, no ticks, no tally marks, no logos, no watermark, no UI.";
const HATCH = (n: number) =>
  `Image ${n} is THE robot, Hatch: draw it exactly like Image ${n}. A small boxy robot the size of a school backpack, ` +
  "rounded lavender-grey cube head, a dark violet visor band holding two round glowing amber eyes, a short stalk with a " +
  "small purple ball antenna, round violet ear discs, a small boxy body with stubby arms and legs. It has NO mouth. " +
  "On the front of its body, four small round sockets in a row. Copy only the robot from that picture, not its background";
const CREW = (n: number) =>
  `Image ${n} shows the crew, left to right: a boy with messy brown hair in a cream, red and brown striped jumper and jeans; ` +
  "a girl with straight brown shoulder-length hair in a cream and pink striped jumper and jeans; a girl with long braids " +
  "in a denim jacket. Whenever a child appears, use one of these three with the same face, hair and clothes. " +
  "Copy only the children, not their backgrounds";
const CARDS =
  "Every drawing card is a white card with ONE child's crayon drawing: a rocket, a boxy robot, or a pink frosted donut. " +
  "No other subjects on the cards, and never a drawing of Hatch itself";

type Shot = { id: string; refs: ("hatch" | "crew")[]; spec: string; for: string; noCards?: boolean };
const SHOTS: Shot[] = [
  { id: "hatch-crew-crate", refs: ["crew"], noCards: true, for: "L1 slide 1: crate behind the school, the crew asks you",
    spec: "Golden hour behind a red-brick school. A weathered wooden crate sits in long grass, warm light leaking between its slats, an old brown book lying on its lid. All three children kneel around the crate, curious; the boy points at the light in the slats. No robot visible yet. Nothing else lies on the grass: no papers or cards" },
  { id: "hatch-eye-dark", refs: ["hatch"], noCards: true, for: "L1 slide 2 'Its Eye is dark' + L1 my-hatch 'starts empty'",
    spec: "Looking down into an open wooden crate lined with straw. Hatch sits inside, asleep: its two face eyes are DARK and unlit, and all four sockets on its body are dark. Soft daylight from above. The crate holds only straw and Hatch: no cards, papers or drawings anywhere. Quiet, waiting" },
  { id: "hatch-eye-awake", refs: ["hatch"], noCards: true, for: "L1 recap 'The Eye is awake'",
    spec: "The same open wooden crate lined with straw, same framing. Hatch sits up awake: its two face eyes glow warm amber, and ONLY THE LEFTMOST of the four sockets on its body glows amber; the other three sockets stay dark. The crate holds only straw and Hatch: no cards, papers, drawings or pinboard anywhere. Gentle, hopeful" },
  { id: "hatch-blank-card", refs: ["hatch", "crew"], for: "L1 slide 3 + L1 look-closely beat + L3 thumbnail: show it a card",
    spec: "A dim classroom at dusk. In the foreground, the boy's hands and striped sleeves hold up a single BLANK white card towards Hatch. Hatch leans in to look, its eyes glowing softly onto the card" },
  { id: "hatch-drop-yard", refs: ["hatch"], for: "L2 slide 1: crates of drawings spill across the schoolyard",
    spec: "A sunny morning schoolyard. Several wooden crates have tipped over and hundreds of drawing cards are spilled across grass and tarmac. Hatch stands among the cards, looking down at one" },
  { id: "hatch-cards-sort", refs: ["hatch", "crew"], for: "L2 slide 3 + L2 thumbnail: which examples belong?",
    spec: "A classroom table. The boy and the girl with braids sort drawing cards into three neat piles, rockets, robots and donuts, plus one small separate pile. The girl holds up one smudged, unclear scribble card and studies it thoughtfully. Hatch watches from the table edge" },
  { id: "hatch-six-cards", refs: ["hatch", "crew"], for: "L3 slide 2 'you are the checker' + L3 make-sense 'those six are familiar'",
    spec: "A wooden table. Exactly SIX drawing cards lie face up in one row in front of Hatch: two rockets, two robots, two donuts. The girl with straight brown hair points along the row, counting them. Calm and careful. Nothing marks any card as right or wrong" },
  { id: "hatch-same-six", refs: ["hatch", "crew"], for: "L3 make-sense: compare two versions on the same six drawings (NEUTRAL)",
    spec: "Seen from the front, a long wooden table with TWO straight horizontal rows of drawing cards, one row behind the other. EACH row has EXACTLY SIX cards in this order, left to right: rocket, rocket, robot, robot, donut, donut. Both rows are identical. Hatch sits at the end of the table between the rows, its eyes glowing the same calm amber. The boy and the girl with braids lean over, comparing the two rows card by card, faces neutral and focused. A sealed paper envelope of more cards lies to one side. Nothing shows which row did better: no marks, no stars, no glow on either row" },
  // ── L4 New Eyes (batch 3). Crew names in words: Juno = girl with straight
  // hair, Vik = boy with messy hair, Bo = girl with braids (batch-3-plan.md).
  { id: "hatch-l4-three-styles", refs: ["hatch", "crew"], noCards: true, for: "L4 slide 1 + thumbnail: Juno, Vik and Bo send drawings in different styles",
    spec: "A classroom table seen from the front. Each of the three children holds up ONE white card with a child's crayon drawing of a ROBOT. All three cards show ROBOTS, never a rocket or a donut, and each robot is drawn in a clearly different style: the card of the girl with straight hair shows a robot with a square BOXY body and square head (she is Juno, and her robots are always boxy); the boy's card shows a robot with a big ROUND ball body and round head; the card of the girl with braids shows a tall, thin, stick-legged robot. Hatch sits on the table looking from card to card, curious" },
  { id: "hatch-l4-swap", refs: ["hatch", "crew"], noCards: true, for: "L4 slide 2: you are the tester; a partner draws, you check My Hatch (replaces l4-swap-day: animal cards, Hatch with a mouth)",
    spec: "Two classroom desks pushed together. On the left, the boy draws a ROUND robot in crayon on a white card, hiding it behind his raised hand like a secret. On the right, the girl with braids holds a closed paper envelope of sealed cards and watches Hatch, which sits on the desk between them, eyes glowing, waiting. Every visible drawing is a crayon ROBOT, ROCKET or pink DONUT, never an animal, flower or person. Playful, fair, a little secretive" },
  { id: "hatch-l4-question", refs: ["hatch"], noCards: true, for: "L4 slide 3: will Hatch work on somebody else's drawings?",
    spec: "Close on Hatch on a wooden table at dusk. In front of it lies ONE white card with a crayon drawing of a round-bodied robot in a loose, sketchy style, unlike anything near it. Hatch leans toward the card, eyes glowing softly, thinking. Nothing else on the table. Quiet, wondering mood" },
  { id: "hatch-l4-payoff", refs: ["hatch", "crew"], for: "L4 recap: tested on other hands",
    spec: "The three children and Hatch at a table with three shallow wooden trays: one of rockets, one of robots, one of donuts. The trays hold drawing cards in many different styles from different hands: boxy and round robots, finned and booster rockets, plain and sprinkled donuts. The children smile at the trays; Hatch looks on, eyes warm. Calm, satisfied, end of a careful day" },
  // ── L5 Break and Repair: a suspicious card, a visibly separate practice
  // copy, a repaired delivery. Never the child's saved crate destroyed.
  { id: "hatch-l5-suspicious", refs: ["hatch", "crew"], noCards: true, for: "L5 slide 1 + thumbnail: a suspicious card reaches the Lab",
    spec: "The Lab workbench in soft morning light. The girl with straight hair holds up ONE white card showing a crayon drawing of a boxy ROBOT, but a small round sticker on its corner shows a tiny ROCKET icon instead: the sticker does not match the drawing. The boy and the girl with braids lean in, puzzled and curious. Hatch sits beside them on the bench, safe and calm. No mess, nothing broken" },
  { id: "hatch-l5-copy", refs: ["hatch", "crew"], noCards: true, for: "L5 slide 2: experiment on a practice copy, never My Hatch",
    spec: "A workshop table split in two. On the RIGHT, the real Hatch sits safely on a raised shelf, eyes calm. On the LEFT, a separate small wooden practice tray marked with bright striped tape holds a few white drawing cards: this is a practice copy, clearly apart from Hatch. The boy kneels at the practice tray, about to swap a small name sticker on one card, while the girl with braids watches the real Hatch on its shelf. Careful, safe, playful" },
  { id: "hatch-l5-payoff", refs: ["hatch", "crew"], for: "L5 recap: broken on purpose, repaired",
    spec: "The three children carry a neat wooden tray of correctly sorted drawing cards toward a delivery box, smiling. Hatch walks beside them on the floor, eyes warm and steady, unharmed. The workshop behind is tidy. A sense of a job finished properly" },
  // ── L6 Who Is Missing?: Juno's misdeliveries, an honest crew review, no villain.
  { id: "hatch-l6-misdelivery", refs: ["hatch", "crew"], noCards: true, for: "L6 slide 1 + thumbnail: Juno's boxy robots keep going to the wrong tray",
    spec: "A sorting table with three shallow wooden trays. The girl with straight hair looks puzzled, holding up a card with a crayon drawing of a BOXY robot (square body, square head) that she just found in the ROCKET tray, which otherwise holds rocket drawings. In the robot tray behind, only ROUND robots (ball-shaped bodies). Hatch sits beside the trays, calm, not guilty. The boy and the girl with braids look on kindly. Nobody is upset at anyone: it is a puzzle, not a blame scene" },
  { id: "hatch-l6-review", refs: ["hatch", "crew"], noCards: true, for: "L6 slide 3: does it work equally well for every drawing style?",
    spec: "Seen from the front, a table with TWO equal rows of FOUR white cards each: the top row shows four BOXY robots (square bodies), the bottom row shows four ROUND robots (ball bodies). The three children study the two rows together, calm and fair-minded, the girl with braids pointing at the boxy row. Hatch sits at the end of the table between the rows. No marks, ticks or numbers anywhere" },
  { id: "hatch-l6-payoff", refs: ["hatch", "crew"], noCards: true, for: "L6 recap: every style checked",
    spec: "The girl with straight hair places ONE white card with a crayon drawing of a BOXY robot onto a shelf that holds round robot cards, smiling. The boy and the girl with braids watch approvingly. Hatch sits beside the shelf, eyes warm. Calm, fair, finished" },
  // ── L7 Ghosts in Its Eyes (batch 4). Slide 1 reuses l7-ghost. Outside
  // objects (a mailbox, a ball) appear as crayon drawings, never as words.
  { id: "hatch-l7-role", refs: ["hatch", "crew"], noCards: true, for: "L7 slide 2: you are the ghost hunter; keep a journal of wrong names",
    spec: "The Lab at dusk beside a short wooden conveyor belt. The girl with straight hair holds an open blank notebook and a pencil, ready to write. The boy points at ONE white card on the belt showing a crayon drawing of a MAILBOX on a post. The girl with braids leans in to look. Hatch sits at the end of the belt, eyes glowing softly, looking at the mailbox card. Curious, careful, investigating. Nothing written in the notebook" },
  { id: "hatch-l7-mission", refs: ["hatch"], noCards: true, for: "L7 slide 3: can a close match still be the wrong answer?",
    spec: "Three wooden bins in a row on a workbench, each with a small crayon picture taped to its front: a rocket, a robot, a pink donut. Hatch hovers just above the middle (robot) bin holding ONE white card with a crayon drawing of a MAILBOX on a post, about to drop it in, hesitating. Warm window light. No fourth bin. No words anywhere" },
  { id: "hatch-l7-payoff", refs: ["hatch", "crew"], noCards: true, for: "L7 recap: ghosts written down",
    spec: "The three children and Hatch around a small table. The girl with braids holds a small closed notebook against her chest, smiling. On the table lie two white cards with crayon drawings: a MAILBOX on a post and a striped BALL. Hatch looks at them calmly, eyes warm. Satisfied, calm, end of a careful day" },
  // ── L8 The Ghost Map (batch 4). Exact counts live in the coded grid; the
  // paintings never show numbers or a filled-in score.
  { id: "hatch-l8-eve", refs: ["hatch", "crew"], noCards: true, for: "L8 slide 1 + thumbnail: the evening before Drop Day; a rival promises perfection",
    spec: "The Lab in the evening before a school fair. Through the big window, colourful bunting is strung across the schoolyard, and across the yard a flashy rival stand glows with a big golden trophy shape on top. The rival stand has NO sign board at all: no banner, no lettering, no words anywhere on it. Inside, the boy and the girl with straight hair pin a large BLANK sheet of paper to a cork board; the girl with braids holds a stack of drawing cards. Hatch, drawn EXACTLY as in Image 1 (the small boxy lavender robot with the violet visor, two round amber eyes, NO mouth, a short antenna with a purple ball), sits on the table watching. Hopeful, determined, a little nervous" },
  { id: "hatch-l8-role", refs: ["hatch", "crew"], for: "L8 slide 2: you are the mapmaker; place every result on one grid",
    spec: "On the classroom floor, a big square grid drawn in chalk: three rows and three columns of empty squares, no numbers or letters. The girl with straight hair kneels and places white drawing cards into the squares; a few cards sit in squares off the diagonal. The boy hands her the next card. The girl with braids watches with a blank clipboard. Hatch sits at the edge of the grid looking at it. Focused, playful" },
  { id: "hatch-l8-mission", refs: ["hatch"], noCards: true, for: "L8 slide 3: how can a report show where My Hatch needs care?",
    spec: "Close on Hatch sitting on a table in front of a cork board. Pinned to the board is a large sheet with a plain grid of EMPTY squares, three by three, faint pencil lines, no marks, no numbers, no writing. Hatch looks up at it thoughtfully, one hand raised. Soft evening lamp light" },
  { id: "hatch-l8-payoff", refs: ["hatch", "crew"], noCards: true, for: "L8 recap: a report you can trust, pinned up for Drop Day",
    spec: "The three children pin a finished poster onto a cork board beside bright fair bunting. The poster shows only a small grid of pale green and pale orange squares with no numbers and no writing at all. The children smile. Hatch, drawn EXACTLY as in Image 1 (the small boxy lavender robot with the violet visor, two round amber eyes, NO mouth, a short antenna with a purple ball), sits on a low stool beside them looking up at the poster. Proud, honest, ready" },
  // ── L9 Drop Day (batch 4, the Module 7 capstone). Visitors are generic
  // children and families, never the crew. No numbers on any poster.
  { id: "hatch-l9-doors", refs: ["hatch", "crew"], noCards: true, for: "L9 slide 1 + thumbnail: doors open on Drop Day; the crew's honest stand",
    spec: "A bright school hall on fair day, doors wide open, colourful bunting, families walking in. At a small table stand the three children of the crew. Hatch, drawn EXACTLY as in Image 1 (the small boxy lavender robot with the violet visor, two round amber eyes, NO mouth, a short antenna with a purple ball), sits on the table. Behind them a poster shows only a small grid of pale green and pale orange squares, with no numbers and no writing. Welcoming, a little nervous, proud" },
  { id: "hatch-l9-role", refs: ["hatch", "crew"], noCards: true, for: "L9 slide 2: you are the presenter; a visitor tests the exhibit",
    spec: "At the crew's fair table, a young visitor: a smaller BOY with short black curly hair and a yellow raincoat, who looks nothing like any of the three crew children, holds up ONE white card with a crayon drawing of a ROCKET in front of Hatch. Hatch, drawn EXACTLY as in Image 1 (no mouth), looks at the card. The boy of the crew watches closely holding a blank clipboard; the girl with braids smiles at the visitor. Curious, friendly, fair" },
  { id: "hatch-l9-mission", refs: ["hatch", "crew"], noCards: true, for: "L9 slide 3: can I show what my model does and explain its limits?",
    spec: "The girl with straight hair stands beside the crew's poster of pale coloured squares (no numbers, no writing) and points to one square while explaining to a curious grown-up visitor. Hatch, drawn EXACTLY as in Image 1 (no mouth), sits on the table next to her. Honest, calm, confident" },
  { id: "hatch-l9-payoff", refs: ["hatch", "crew"], noCards: true, for: "L9 recap: the Eye earned; the Voice is next",
    spec: "The end of the fair, warm evening light, the hall nearly empty, a little confetti on the floor. The three children of the crew sit happily around Hatch on the table. Hatch, drawn EXACTLY as in Image 1 (no mouth), has the LEFTMOST of the four round sockets on its body glowing bright amber, and the SECOND socket just beginning to glow a soft purple. Proud, peaceful, a hint of what comes next" },
  { id: "hatch-queue-donut", refs: [], for: "L2 crew-check Q2: a donut right after three rockets",
    spec: "A close, slightly top-down view of ONE straight row of exactly FOUR drawing cards on a wooden table, left to right: a rocket, a rocket, a rocket, then a clear pink frosted donut with sprinkles. Plain white cards, child crayon drawings, nothing else on the table" },
];

function resolveFalKey(): string | null {
  const ok = (v?: string) => !!v && v.length > 8 && /^[\x20-\x7e]+$/.test(v);
  if (ok(process.env.FAL_KEY?.trim())) return process.env.FAL_KEY!.trim();
  for (const f of [process.env.FAL_KEY_FILE, join(ROOT, "api/.env")].filter((x): x is string => !!x)) {
    try {
      const v = readFileSync(f, "utf8").split(/\r?\n/).find((l) => l.startsWith("FAL_KEY="))?.slice(8).trim().replace(/^["']|["']$/g, "");
      if (ok(v)) return v!;
    } catch { /* next */ }
  }
  return null;
}
const prompt = (s: Shot, n: { hatch?: number; crew?: number }) =>
  [n.hatch ? HATCH(n.hatch) : "", n.crew ? CREW(n.crew) : "", `New scene: ${s.spec}`, s.noCards ? "" : CARDS, STYLE].filter(Boolean).join(". ") + ".";
const sh = (cmd: string, args: string[]) => { try { execFileSync(cmd, args, { stdio: "pipe" }); return true; } catch { return false; } };
const kb = (p: string) => Math.round(statSync(p).size / 1024);

async function main() {
  const shots = SHOTS.filter((s) => !ONLY || s.id === ONLY);
  const todo = shots.filter((s) => !existsSync(join(OUT, `${s.id}.jpg`)));
  console.log(`My Hatch stills: ${shots.length} shot(s), ${todo.length} to make (~$${(todo.length * 0.15).toFixed(2)})`);
  if (DRY) { for (const s of shots) console.log(`  ${s.id}  [${s.refs.join("+") || "no refs"}]  ${s.for}`); return; }
  const key = resolveFalKey();
  if (!key) { console.error("No usable FAL_KEY."); process.exit(1); }
  fal.config({ credentials: key });
  const up = (f: string) => fal.storage.upload(new Blob([readFileSync(f)], { type: "image/jpeg" }));
  const urls = { hatch: todo.some((s) => s.refs.includes("hatch")) ? await up(HATCH_REF) : "", crew: todo.some((s) => s.refs.includes("crew")) ? await up(CREW_REF) : "" };
  const failed: string[] = [];
  for (const s of todo) {
    const png = join(OUT, `${s.id}.png`), jpg = join(OUT, `${s.id}.jpg`), webp = join(OUT, `${s.id}.webp`);
    try {
      console.log(`[gen] ${s.id}`);
      const n: { hatch?: number; crew?: number } = {};
      const image_urls: string[] = [];
      for (const r of s.refs) { image_urls.push(urls[r]); n[r] = image_urls.length; }
      const input = { prompt: prompt(s, n), num_images: 1, output_format: "png", aspect_ratio: "16:9", ...(image_urls.length ? { image_urls } : {}) };
      const r = (await fal.subscribe(image_urls.length ? EDIT : PLAIN, { input })) as { data?: { images?: { url: string }[] } };
      const url = r.data?.images?.[0]?.url;
      if (!url) throw new Error("no image returned");
      await writeFile(png, Buffer.from(await (await fetch(url)).arrayBuffer()));
      if (!sh("sips", ["-Z", String(MAX_W), "-s", "format", "jpeg", "-s", "formatOptions", String(JPEG_Q), png, "--out", jpg])) throw new Error("jpeg conversion failed");
      unlinkSync(png);
      if (!sh("python3", ["-c", `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB")\nim.save(sys.argv[2],"WEBP",quality=${WEBP_Q},method=6)`, jpg, webp])) throw new Error("webp conversion failed");
      console.log(`      ${s.id}: jpg ${kb(jpg)} KB, webp ${kb(webp)} KB`);
    } catch (e) { failed.push(s.id); console.error(`  ! ${s.id}: ${(e as Error).message}`); }
  }
  if (failed.length) { console.log(`\nFAILED: ${failed.join(", ")}`); process.exit(1); }
  console.log("\nDone. View every image against its words before wiring it.");
}
main();
