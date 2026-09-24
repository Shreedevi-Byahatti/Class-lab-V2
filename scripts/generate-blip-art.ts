/**
 * Story art for AI Studio Lesson 1 "The Hatch" (blip-l1-hatch).
 *
 * Modelled on scripts/generate-backdrop.ts — fal.ai, poll the queue, download,
 * write into client/public. Six story beats, one image each, in the same
 * cinematic storybook register the Tiny lessons ship (see
 * client/public/tiny/l3/hook-livingroom.jpg): 16:9, soft volumetric light, the
 * hero small in a big world, no text anywhere in frame.
 *
 * The Blip is described IDENTICALLY in every prompt (BLIP_SHEET below) so the
 * same character survives all six images — the module's whole hook is that the
 * child is raising THIS creature, and a different robot per slide breaks it.
 *
 * Run locally (needs FAL_KEY, which is not in the repo). The fal client is a
 * dependency of the api workspace, so run it from there — same as
 * validate:lessons does:
 *
 *     cd class-lab
 *     pnpm art:blip           # generate the six images (key read from api/.env)
 *     pnpm art:blip --wire    # …and point the lesson beats at them
 *     pnpm art:optimize       # REQUIRED: shrink to JPEG + write the .webp twins
 *
 * Cost: one image per shot on nano-banana-pro, and existing files are SKIPPED,
 * so adding a shot to SHOTS and re-running costs exactly that one image.
 * Delete a file and re-run to redo just that one.
 *
 *     pnpm art:blip --dry-run         # list the shots and what --wire would touch; no key, no cost
 *
 * A shot can target a lesson beat (`beat`) or an onboarding storyboard slide
 * (`slide`): the slide's file is TypeScript, so --wire inserts the image line
 * above the slide's caption, pointing at the .jpg that art:optimize produces.
 */
import { fal } from "@fal-ai/client";
import { writeFile, mkdir, access } from "node:fs/promises";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** Repo root, derived from this file — the script is run from the api
 *  workspace (that is where @fal-ai/client is installed), so cwd is not it. */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The key. Prefer the environment, otherwise read FAL_KEY out of the local
 * api/.env (it is already there — see api/.env.example — and is gitignored),
 * so nobody has to paste a secret onto a command line. This reads that one
 * variable for image generation only: no database, no API calls, nothing
 * written anywhere but client/public.
 */
function resolveFalKey(): string | null {
  const fromEnv = process.env.FAL_KEY?.trim();
  if (isUsable(fromEnv)) return fromEnv!;
  // A worktree has no api/.env of its own; FAL_KEY_FILE points at one that
  // does (only its FAL_KEY line is read, and it is never printed).
  const files = process.env.FAL_KEY_FILE ? [process.env.FAL_KEY_FILE] : [join(ROOT, "api/.env"), join(ROOT, ".env")];
  for (const rel of files) {
    try {
      const line = readFileSync(rel, "utf8")
        .split(/\r?\n/)
        .find((l) => l.startsWith("FAL_KEY="));
      const v = line?.slice("FAL_KEY=".length).trim().replace(/^["']|["']$/g, "");
      if (isUsable(v)) { console.log(`[key] using FAL_KEY from ${rel}`); return v!; }
    } catch { /* file not there; try the next one */ }
  }
  return null;
}
/** Rejects the empty string and, importantly, a pasted placeholder: an
 *  ellipsis or any non-ASCII cannot go in an HTTP header, and the failure it
 *  causes deep inside fetch is unreadable. */
function isUsable(v: string | undefined): boolean {
  return !!v && v.length > 8 && /^[\x20-\x7e]+$/.test(v);
}

const DRY = process.argv.includes("--dry-run");
const FAL_KEY = DRY ? null : resolveFalKey();
if (!DRY && !FAL_KEY) {
  console.error(
    "\nNo usable FAL_KEY found.\n" +
    "  • Expected it in api/.env as   FAL_KEY=your_real_key\n" +
    "  • or pass it for one run:      FAL_KEY=your_real_key pnpm art:blip\n" +
    "\nNote: paste the ACTUAL key. A literal placeholder (…) is rejected here\n" +
    "because it fails later inside fetch with an unreadable ByteString error.\n",
  );
  process.exit(1);
}
if (FAL_KEY) fal.config({ credentials: FAL_KEY });

const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";
const WIRE = process.argv.includes("--wire");
const OUT_DIR = join(ROOT, "client", "public", "tiny", "blip");

/** The character sheet — repeated verbatim in every prompt. */
const BLIP_SHEET =
  "The robot is small and boxy with softly rounded corners, about the size of a school backpack, " +
  "matte lavender-grey metal panels with a darker violet visor face, TWO large round glowing eyes like " +
  "little projector lenses, a short antenna on top ending in a small violet bulb, stubby simple limbs, " +
  "friendly and toy-like, no mouth";

/** House style — repeated verbatim in every prompt. */
const STYLE =
  "Cinematic 3D storybook illustration, Pixar-like soft rendering, shallow depth of field, warm volumetric " +
  "light against cool shadows, rich but gentle colour, wholesome and wondrous, made for 8-11 year olds. " +
  "16:9 widescreen, the subject small in a big world with generous negative space. " +
  "Absolutely no text, no words, no letters, no numbers, no logos, no watermark, no UI.";

/** `lesson` defaults to L1, so the original six shots are untouched. A shot
 *  targets either a lesson beat (`beat`: "<stepId>/<index>") or an onboarding
 *  storyboard slide (`slide`: the slides file and the slide's exact caption). */
type Shot = {
  file: string; lesson?: string; caption: string; prompt: string; spec: string;
  beat?: string;
  slide?: { file: string; caption: string };
};

const SHOTS: Shot[] = [
  {
    file: "crate-found.png",
    beat: "the-crate/0",
    caption: "A crate washed up behind the **school**.",
    spec:
      "A weathered wooden crate half-hidden in long grass behind a school at golden hour, a seam of warm " +
      "light glowing between its slats and a battered notebook resting on the lid. Mood: a secret, found.",
    prompt:
      `A weathered wooden shipping crate sits half-hidden in long grass behind a school building at golden hour. ` +
      `A thin seam of warm golden light glows out from between the crate's slats, as if something inside is awake. ` +
      `A battered leather notebook rests on the lid. Late afternoon sun, long soft shadows, dandelion seeds drifting in the light. ` +
      `Nobody in frame. Mood: a secret, quietly found. ${STYLE}`,
  },
  {
    file: "blip-asleep.png",
    beat: "the-crate/1",
    caption: "It knows **nothing** yet. Name it.",
    spec:
      "The little robot curled inside the opened crate among straw, eyes dark and unlit, seen close and low. " +
      "Mood: brand new, blank, waiting to be taught.",
    prompt:
      `Inside an opened wooden crate, nested in pale straw, a small robot sits perfectly still, powered down. ` +
      `${BLIP_SHEET}. Its two round eyes are DARK and unlit, reflecting only a faint gleam of daylight. ` +
      `Low close camera angle looking into the crate, soft daylight from above, dust motes in the air. ` +
      `Mood: brand new, blank, waiting. ${STYLE}`,
  },
  {
    file: "blip-first-light.png",
    beat: "first-train/3",
    caption: "**Your turn!** Feed 3 stars and 3 hearts.",
    spec:
      "The robot's eyes lighting for the first time, warm gold spilling onto a child's hands holding a small " +
      "picture card. Mood: the first spark of learning.",
    prompt:
      `A small robot's two round eyes glow warm gold for the very first time, light spilling forward onto a pair of ` +
      `child's hands that hold a small blank picture card up in front of it. ${BLIP_SHEET}. ` +
      `Close intimate framing, warm golden key light from the robot's own eyes against a cool dim room, ` +
      `tiny floating sparkles. Mood: the first spark of understanding. ${STYLE}`,
  },
  {
    file: "cards-table.png",
    beat: "teach-blorp/1",
    caption: "Show the cards. Never **say** the rule.",
    spec:
      "Two children at a classroom table sorting hand-drawn picture cards into two neat piles, mid-game, " +
      "no speaking. Mood: a game that teaches without words.",
    prompt:
      `Two young children sit facing each other at a classroom table, sorting small hand-drawn picture cards into ` +
      `two neat piles between them. One child watches intently, chin on hands; the other is mid-placement. ` +
      `Warm afternoon light through a window, colourful paper cards, soft focus classroom behind. ` +
      `Mood: a quiet game that teaches without a single word. ${STYLE}`,
  },
  {
    file: "eye-lit.png",
    beat: "the-eye-glows/0",
    caption: "One socket lit today: the **Eye**.",
    spec:
      "The robot standing proud at dusk, the first of four small sockets on its chest lit warm gold, three " +
      "still dark. Mood: earned, the first of four.",
    prompt:
      `A small robot stands proudly on a wooden workbench at dusk, seen slightly from below so it looks heroic. ` +
      `${BLIP_SHEET}. Its eyes glow warm and happy. On its chest are FOUR small round sockets in a row: ` +
      `the first one is lit bright warm gold and casting light, the other three are dark and empty. ` +
      `Golden rim light, deep blue evening shadows behind. Mood: something earned, the first of four. ${STYLE}`,
  },
  {
    file: "three-crates.png",
    beat: "the-eye-glows/1",
    caption: "Tomorrow: **three** whole crates arrive.",
    spec:
      "Three new crates waiting in morning light by the school door, far bigger than the first. " +
      "Mood: tomorrow is bigger.",
    prompt:
      `Three large wooden crates stacked and waiting in cool early-morning light beside a school doorway, ` +
      `noticeably bigger than a single small crate resting beside them. Mist and long dawn shadows, ` +
      `a few birds on a wire above. Nobody in frame. Mood: tomorrow is going to be bigger. ${STYLE}`,
  },

/* ── Lessons 2-5. Eleven story and celebrate beats, which are the only beats
 *    that still render the tinted <Frame> placeholder instead of a picture.
 *    Same character sheet and same house style as the six above, so the child
 *    meets ONE Blip across the module rather than five different robots. ── */

  {
    file: "l2-drop-arrives.png", lesson: "blip-l2-feed-it", beat: "the-drop/0",
    caption: "The whole town sent **stickers**.",
    spec: "A mountain of children's sticker drawings spilling out of crates in a schoolyard at morning. Mood: a lovely, unsortable mess.",
    prompt:
      `A schoolyard at bright morning. Several open wooden crates have overflowed, spilling hundreds of children's ` +
      `hand-drawn paper stickers across the ground in a huge cheerful drift — simple crayon drawings of rockets, ` +
      `boxy robots and ring-shaped donuts, all in different childish hands. A small robot stands at the edge of the ` +
      `drift looking up at it, dwarfed. ${BLIP_SHEET}. Its eyes glow a soft warm gold. Mood: a wonderful, ` +
      `impossible mess that somebody has to sort. ${STYLE}`,
  },
  {
    file: "l2-badge-set.png", lesson: "blip-l2-feed-it", beat: "done/0",
    caption: "You built its whole **world**.",
    spec: "A second socket on the robot's chest lighting up, warm gold, as it sits among its three stacks. Mood: an upgrade earned by work.",
    prompt:
      `Close on a small robot's chest panel in a dim room: a row of four small round sockets, the second one just ` +
      `flaring to life with warm gold light while the others stay dark. ${BLIP_SHEET}. Its two eyes glow softly. ` +
      `Behind it, out of focus, three neat stacks of children's paper drawings. Mood: an upgrade earned, not given. ${STYLE}`,
  },
  {
    file: "l3-badge-score.png", lesson: "blip-l3-train-test", beat: "done/0",
    caption: "You made the number move **on purpose**.",
    spec: "A third socket lighting, with a chalk tally climbing behind. Mood: measured progress.",
    prompt:
      `Close on a small robot's chest panel: a row of four small round sockets, the third one flaring warm gold, ` +
      `the first two already lit, the last dark. ${BLIP_SHEET}. Behind it, softly out of focus, a chalkboard of ` +
      `tally marks stepping upward. Warm workshop light. Mood: progress you can point at. ${STYLE}`,
  },
  {
    file: "l4-badge-eyes.png", lesson: "blip-l4-new-eyes", beat: "done/0",
    caption: "It works for **strangers** now.",
    spec: "The fourth socket lighting while unfamiliar drawings sit sorted around it. Mood: ready for other people.",
    prompt:
      `Close on a small robot's chest panel: a row of four small round sockets, all four now lit warm gold, the last ` +
      `one brightest and freshly flared. ${BLIP_SHEET}. Its two eyes glow steady gold. Around it, softly out of ` +
      `focus, neatly sorted piles of children's drawings in several different handwriting styles. ` +
      `Mood: finished, and ready for people it has never met. ${STYLE}`,
  },
  {
    file: "l2-set-built.png", lesson: "blip-l2-feed-it", beat: "done/1",
    caption: "But how do you **know** it learned?",
    spec: "The robot in front of three neat labelled stacks it did not make, looking pleased and slightly untested. Mood: a job done, a question unasked.",
    prompt:
      `Evening in a tidy classroom corner. A small robot sits proudly in front of three neat, separate stacks of ` +
      `children's paper drawings, each stack squared off. ${BLIP_SHEET}. Its eyes glow warm gold. Behind it, ` +
      `through a window, dusk. One single drawing lies apart on the floor, unsorted, catching the light. ` +
      `Mood: a good day's work, and one quiet unanswered question. ${STYLE}`,
  },
  {
    file: "l3-shift-opens.png", lesson: "blip-l3-train-test", beat: "the-shift/0",
    caption: "The drop goes out **today**.",
    spec: "A small sorting line about to start, the robot at its post, morning light through high windows. Mood: real work, real stakes.",
    prompt:
      `A workshop-like sorting room at early morning, tall dusty windows throwing long shafts of light. A simple ` +
      `wooden conveyor belt runs across the frame, loaded with children's paper drawings waiting to move. A small ` +
      `robot stands at its post beside the belt, alert. ${BLIP_SHEET}. Its eyes glow warm gold. Nobody else in ` +
      `frame yet. Mood: the moment before a real shift begins. ${STYLE}`,
  },
  {
    file: "l3-tested.png", lesson: "blip-l3-train-test", beat: "done/1",
    caption: "It aced **your** cards. What about theirs?",
    spec: "The robot beside a chalkboard of climbing tally marks. Mood: earned progress, with a horizon.",
    prompt:
      `A small robot stands beside a large chalkboard covered in rows of hand-drawn tally marks and ticks that step ` +
      `visibly upward left to right, like a score improving over a day. ${BLIP_SHEET}. Its eyes glow warm gold. ` +
      `Warm late-afternoon light. On a desk nearby sits a second, untouched pile of drawings in a different ` +
      `handwriting. Mood: proud, with something still coming. ${STYLE}`,
  },
  {
    file: "l4-swap-day.png", lesson: "blip-l4-new-eyes", beat: "swap-day/0",
    caption: "The drop is from the **whole town**.",
    spec: "Two children swapping stacks of their own drawings across a desk, the robot watching. Mood: an exchange, and a test coming.",
    prompt:
      `Two children sit facing each other across a school desk, each sliding a stack of their own crayon drawings ` +
      `toward the other in a swap. Their drawing styles are visibly different — one scratchy, one round and bold. ` +
      `A small robot sits at the end of the desk watching the exchange. ${BLIP_SHEET}. Its eyes glow warm gold. ` +
      `Soft window light. Mood: a friendly trade that is about to become a test. ${STYLE}`,
  },
  {
    file: "l4-crew-ready.png", lesson: "blip-l4-new-eyes", beat: "done/1",
    caption: "Those were **honest** mistakes.",
    spec: "The robot sorting for a small ring of watching children. Mood: trusted by strangers, and unaware of what is coming.",
    prompt:
      `A small ring of children of different ages crouch in a circle watching a small robot sort a scatter of their ` +
      `own paper drawings into three piles on the floor. ${BLIP_SHEET}. Its eyes glow warm gold. Warm indoor ` +
      `evening light, faces lit with interest. At the very edge of frame, one drawing lies face down in shadow. ` +
      `Mood: earned trust, with something unseen at the edge. ${STYLE}`,
  },
  {
    file: "l5-overnight.png", lesson: "blip-l5-break-it", beat: "overnight/0",
    caption: "Somebody has been at the **crates**.",
    spec: "The crates disturbed in the night, drawings scattered and scrawled on. Mood: quiet wrongness, nobody there.",
    prompt:
      `Night in the same storeroom. The wooden crates have been disturbed — lids ajar, children's paper drawings ` +
      `scattered across the floor, several with heavy biro scrawled straight through them. Cold blue moonlight from ` +
      `a high window, one warm lamp still on in the corner. Nobody in frame. A small robot sleeps powered down on a ` +
      `shelf, eyes dark, unaware. ${BLIP_SHEET}. Mood: something quietly wrong, discovered too late. ${STYLE}`,
  },
  {
    file: "l5-repaired.png", lesson: "blip-l5-break-it", beat: "done/0",
    caption: "You broke it. Then you **fixed** it.",
    spec: "A child lifting one bad card out of a pile while the robot's eyes come back to steady gold. Mood: relief, and competence.",
    prompt:
      `A child's hands lift one scribbled-over paper drawing out of an otherwise clean stack, holding it up to the ` +
      `light. Beside them a small robot's two round eyes shift from a flickering uncertain glow to steady warm gold. ` +
      `${BLIP_SHEET}. Warm workshop light, calm after trouble. Mood: relief, and knowing exactly what you did. ${STYLE}`,
  },

/* ── The one picture the module still lacks: SlopWorks itself. Lesson five's
 *    storyboard shows it as an emoji on a gradient until this exists. The
 *    lesson beat keeps its coded scene (blip-slopworks); only the slide is
 *    wired. No robot in frame: Hatch has never been there. ── */

  {
    file: "slopworks.png", lesson: "blip-l5-break-it",
    slide: { file: "client/src/data/projects/blip-l5-break-it-slides.ts", caption: "Across town: SlopWorks." },
    caption: "Across town: SlopWorks.",
    spec: "The SlopWorks factory at night, seen from across a sleeping town: conveyor belts pouring an endless river of identical paper cards into overflowing bins, no people. Mood: not evil, just endless.",
    prompt:
      `Seen from a hill across a small sleeping town at night: a vast automated factory of sharp sawtooth roofs and ` +
      `tall chimneys, every window lit the same cold white. From its loading doors, long conveyor belts pour out an ` +
      `endless river of small identical paper cards, thousands and thousands, all exactly alike, spilling into ` +
      `overflowing bins and drifting into the street like snow. No people anywhere, no robot in frame. Cold white ` +
      `and sodium light against deep blue night; the town's few warm little windows tiny in the foreground. ` +
      `Mood: not evil, just endless and indifferent. ${STYLE}`,
  },

/* ── Lesson 6 · The Unfair Machine. The drawings in frame are FLAT crayon
 *    sketches on paper, never sculpted robots, so the one robot in the room is
 *    always Hatch. The kinds must read by eye: boxy robots have a square head
 *    on a square body; the shelf's robots all have a round head. ── */

  {
    file: "l6-wrong-bin.png", lesson: "blip-l6-unfair", beat: "the-wrong-bin/0",
    caption: "Juno's robot keeps going to **Rockets**.",
    spec: "A girl holding up her flat crayon drawing of a boxy robot, puzzled, while the robot places a copy of it on the rocket pile. Mood: unfair, and nobody to blame.",
    prompt:
      `A bright school workroom by day. On a long table sit three neat piles of flat crayon drawings on white paper: ` +
      `rockets, round-headed robots, and ring donuts. A girl of about nine stands at the table holding up her own flat ` +
      `crayon drawing of a BOXY robot with a square head on a square body, her face puzzled. Beside the piles a small ` +
      `robot is gently placing another boxy-robot drawing on top of the ROCKET pile. ${BLIP_SHEET}. Its eyes glow warm ` +
      `gold. Exactly one robot in the room, and it is this one; every other robot is a flat drawing on paper. ` +
      `Mood: something quietly unfair, and nobody to blame. ${STYLE}`,
  },
  {
    file: "l6-census.png", lesson: "blip-l6-unfair",
    slide: { file: "client/src/data/projects/blip-l6-unfair-slides.ts", caption: "The same number on every shelf." },
    caption: "The same number on every shelf.",
    spec: "Three equal stacks of paper drawings on a shelf, a child counting them with a pointing finger, the robot watching. Mood: it looks fair.",
    prompt:
      `A wooden shelf in a calm classroom with three equal, neat rows of flat crayon drawings pinned side by side: ` +
      `a row of rockets, a row of robots that ALL have the same round head, and a row of ring donuts. A child's hand ` +
      `points along the rows, counting. A small robot sits on the end of the shelf watching. ${BLIP_SHEET}. Its eyes ` +
      `glow soft gold. Exactly one robot in the room; the rest are flat drawings. Even, soft morning light. ` +
      `Mood: everything looks perfectly fair. ${STYLE}`,
  },
  {
    file: "l6-fair-shelves.png", lesson: "blip-l6-unfair", beat: "done/0",
    caption: "You found who was **missing**.",
    spec: "The same shelf, now with robot drawings of many kinds side by side, a child pinning up one more, the robot glowing. Mood: fair, and earned.",
    prompt:
      `A wooden shelf of flat crayon drawings on paper, and the robot row now shows MANY different kinds of robot ` +
      `side by side: boxy ones with square heads, round-headed ones, one with a big round body. A child's hand pins ` +
      `one more boxy-robot drawing into place. A small robot sits beside the shelf, eyes glowing steady warm gold. ` +
      `${BLIP_SHEET}. Exactly one robot in the room; the rest are flat drawings. Warm afternoon light. ` +
      `Mood: fair, and earned by noticing. ${STYLE}`,
  },

/* ── Lesson 7 · Ghosts in Its Eyes. The ghost is a FLAT drawing of a mailbox
 *    (a box on a box on a post, with a flag) that a child drew. Never a real
 *    mailbox, never a second robot: Hatch is the only robot in the room. ── */

  {
    file: "l7-ghost.png", lesson: "blip-l7-ghosts", beat: "the-ghost/0",
    caption: "A mailbox on the belt. Hatch says **robot**.",
    spec: "Night in the workroom: a flat crayon drawing of a mailbox on a post lies on the sorting belt, the robot staring at it with eyes blazing gold. Mood: eerie certainty.",
    prompt:
      `Night in a quiet school workroom lit by one warm lamp. A simple wooden sorting belt runs across the frame. ` +
      `On it lies ONE flat crayon drawing on white paper: a mailbox on a post, a small box on top of a bigger box ` +
      `with a little flag, clearly a mailbox. A small robot stands at the belt staring at the drawing, its two eyes ` +
      `blazing bright gold with total certainty. ${BLIP_SHEET}. Exactly one robot in the room; the mailbox is a ` +
      `flat drawing on paper. Blue night shadows, gold light from the eyes. Mood: eerie certainty about the wrong thing. ${STYLE}`,
  },
  {
    file: "l7-always-answer.png", lesson: "blip-l7-ghosts",
    slide: { file: "client/src/data/projects/blip-l7-ghosts-slides.ts", caption: "It has to answer." },
    caption: "It has to answer.",
    spec: "Three open sorting bins labelled only by pictures (a rocket, a robot, a donut drawing taped on each), the robot holding the mailbox drawing over them, unsure where to drop it. Mood: no right bin.",
    prompt:
      `Three open wooden sorting bins stand side by side on a workbench. A flat crayon drawing is taped to the front ` +
      `of each: a rocket, a boxy robot, a ring donut. A small robot holds ONE flat crayon drawing of a mailbox above ` +
      `the bins, hovering over the robot bin. ${BLIP_SHEET}. Its eyes glow gold. There is no fourth bin. Exactly one ` +
      `robot in the room; every other robot is a flat drawing. Soft evening light. Mood: it has to choose, and ` +
      `none of the bins is right. ${STYLE}`,
  },
  {
    file: "l7-ghost-hunter.png", lesson: "blip-l7-ghosts", beat: "done/0",
    caption: "You can catch a **ghost**.",
    spec: "A child holding the mailbox drawing up beside the robot and pointing at it knowingly, the robot's eyes a calm gold. Mood: caught it.",
    prompt:
      `A child of about nine holds up a flat crayon drawing of a mailbox on a post and points at it with a knowing ` +
      `half-smile, as if saying: I know what that really is. Beside them a small robot looks at the drawing, its eyes ` +
      `a calm, steady gold. ${BLIP_SHEET}. The robot is SMALL, no taller than the child's knee, with a boxy head on a small boxy body and two short legs, standing on the floor beside the child. A fourth wooden bin with a basket of odd drawings (a house, a ball, a ` +
      `fridge) sits behind them. Exactly one robot in the room. Warm morning light. Mood: caught it. ${STYLE}`,
  },

/* ── Lesson 8 · The Ghost Map. The map is a HAND-DRAWN grid on paper (rows and
 *    columns of little tally squares), never a screen, and never with legible
 *    words or numbers: the style bans text in frame. ── */

  {
    file: "l8-map-eve.png", lesson: "blip-l8-ghost-map", beat: "map-eve/0",
    caption: "Drop Day is **tomorrow**.",
    spec: "Dusk in the workroom: a big sheet of paper with a hand-drawn grid of squares on the table, some squares shaded, drawings of rockets and robots around it, the robot glowing beside it. Mood: getting ready, honestly.",
    prompt:
      `Dusk in a cosy school workroom. On a long table lies a large sheet of paper with a hand-drawn grid of empty and ` +
      `lightly shaded squares, like a big tally chart, surrounded by small flat crayon drawings of rockets, robots and ` +
      `donuts. A small robot sits on the table beside the grid, eyes glowing a thoughtful warm gold. ${BLIP_SHEET}. ` +
      `Through the window, a string of festival bunting is being hung for tomorrow. Exactly one robot in the room; the ` +
      `rest are flat drawings. No readable text or numbers anywhere. Mood: getting ready, honestly. ${STYLE}`,
  },
  {
    file: "l8-mapmaker.png", lesson: "blip-l8-ghost-map", beat: "done/0",
    caption: "You made the **map**.",
    spec: "A child pinning a finished hand-drawn grid chart onto a cork board, the small robot beside them looking up at it, eyes a proud gold. Mood: ready, and proud of the honesty.",
    prompt:
      `A child of about nine stands on tiptoe pinning a finished hand-drawn grid chart onto a cork board: a sheet of ` +
      `paper with rows and columns of squares, a few shaded red and a diagonal of green. A small robot stands on the ` +
      `floor beside them, no taller than the child's knee, with a boxy HEAD on a separate small boxy BODY and two short legs, no mouth, looking up at the chart with eyes a proud steady gold. ` +
      `${BLIP_SHEET}. Exactly one robot in the room. No readable text or numbers anywhere. Warm morning light. ` +
      `Mood: ready, and proud of being honest. ${STYLE}`,
  },

/* ── Lesson 9 · Drop Day. Families at a school hall stand. The robot is the
 *    only robot; the map is a hand-drawn grid on paper; no readable text. ── */

  {
    file: "l9-doors-open.png", lesson: "blip-l9-drop-day", beat: "doors-open/0",
    caption: "Drop Day. The **doors open**.",
    spec: "A busy school hall with a small stand, families gathered round, the robot on a table in the middle, a hand-drawn grid chart pinned up behind it. Mood: excitement, and nerves.",
    prompt:
      `A busy, warmly lit school hall on a festival day, bunting overhead. At a small stand made of a table and a ` +
      `cork board, a group of parents and children of different ages crowd round, smiling and curious. On the table ` +
      `in the middle sits a small robot, eyes glowing bright gold, no taller than a school backpack, with a boxy head ` +
      `on a small boxy body. ${BLIP_SHEET}. Behind it, pinned to the board, a hand-drawn grid chart on paper and a ` +
      `few flat crayon drawings of rockets and robots. Exactly one robot in the scene. No readable text, words, or ` +
      `numbers anywhere, including on signs. Mood: excitement, and a little nervousness. ${STYLE}`,
  },
  {
    file: "l9-showrunner.png", lesson: "blip-l9-drop-day", beat: "done/0",
    caption: "The **Eye** is lit.",
    spec: "The robot on the stand after the show, the first of four small round chest sockets blazing gold and three dark, confetti on the floor, the grid chart pinned behind it. Mood: done, and proud.",
    prompt:
      `After a school festival, a quiet stand in a hall with paper confetti on the floor. A small robot stands proudly ` +
      `on the table, a boxy head on a small boxy body, eyes glowing a calm happy gold. ${BLIP_SHEET}. On its chest ` +
      `is a row of FOUR small round sockets: the first one blazes warm gold, the other three are dark. Behind it, a ` +
      `hand-drawn grid chart on paper is pinned to a cork board. Exactly one robot. No readable text or numbers. ` +
      `Golden evening light. Mood: done, and proud. ${STYLE}`,
  },
];

async function exists(p: string) {
  try { await access(p); return true; } catch { return false; }
}

/** A shot is DONE if its PNG is here OR the JPEG art:optimize made from it is:
 *  the optimizer deletes the PNG, so checking the PNG alone read every finished
 *  still as missing and a re-run would have regenerated, and overwritten, the
 *  whole module's approved art. */
async function done(shot: Shot) {
  const png = join(OUT_DIR, shot.file);
  return (await exists(png)) || (await exists(png.replace(/\.png$/, ".jpg")));
}

async function generate(shot: Shot) {
  const out = join(OUT_DIR, shot.file);
  if (await done(shot)) { console.log(`[skip] ${shot.file} already exists (png or its jpg)`); return; }
  console.log(`\n[gen] ${shot.file} → ${ENDPOINT}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: { prompt: shot.prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" },
  });
  for (let i = 0; i < 160; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const status = (await fal.queue.status(ENDPOINT, { requestId: request_id, logs: false })) as { status: string };
    process.stdout.write(".");
    if (status.status === "COMPLETED") {
      const result = (await fal.queue.result(ENDPOINT, { requestId: request_id })) as
        { data?: { images?: { url: string }[] }; images?: { url: string }[] };
      const url = result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) throw new Error(`no image url for ${shot.file}`);
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      await writeFile(out, buf);
      console.log(`\n[gen] wrote ${out} (${(buf.length / 1024).toFixed(0)} KB)`);
      return;
    }
    if (status.status === "FAILED") throw new Error(`fal FAILED for ${shot.file}`);
  }
  throw new Error(`timed out waiting for ${shot.file}`);
}

/** Point an onboarding slide at the finished art. The slides file is
 *  TypeScript, so this is a text edit: the image line goes in above the
 *  slide's caption, naming the .jpg that art:optimize will produce from the
 *  PNG. Idempotent: a slide that already has the line is left alone. */
function wireSlide(shot: Shot): boolean {
  const target = shot.slide!;
  const p = join(ROOT, target.file);
  const src = readFileSync(p, "utf8");
  const jpg = `/tiny/blip/${shot.file.replace(/\.png$/, ".jpg")}`;
  if (src.includes(`"${jpg}"`)) { console.log(`[wire] ${target.file}: slide already points at ${jpg}`); return false; }
  const anchor = `    caption: ${JSON.stringify(target.caption)},\n`;
  if (!src.includes(anchor)) { console.warn(`[wire] ${target.file}: no slide captioned ${JSON.stringify(target.caption)}`); return false; }
  if (DRY) { console.log(`[wire] would insert image: ${JSON.stringify(jpg)} above the slide ${JSON.stringify(target.caption)} in ${target.file}`); return true; }
  writeFileSync(p, src.replace(anchor, `    image: ${JSON.stringify(jpg)},\n${anchor}`));
  console.log(`[wire] ${target.file}: the slide ${JSON.stringify(target.caption)} now uses ${jpg}`);
  return true;
}

/** Point the lesson's story beats at the finished art (scene → image). */
function wire() {
  // Shots are grouped by lesson so one --wire pass covers the whole module.
  const byLesson = new Map<string, Shot[]>();
  for (const shot of SHOTS) {
    const id = shot.lesson ?? "blip-l1-hatch";
    byLesson.set(id, [...(byLesson.get(id) ?? []), shot]);
  }
  let total = 0, already = 0;
  for (const [lessonId, shots] of byLesson) {
    const p = join(ROOT, "client", "src", "data", "projects", `${lessonId}.json`);
    const lesson = JSON.parse(readFileSync(p, "utf8"));
    let n = 0;
    for (const shot of shots) {
      if (shot.slide) { if (wireSlide(shot)) total++; continue; }
      if (!shot.beat) { console.warn(`[wire] ${shot.file}: no beat and no slide to wire`); continue; }
      const [taskId, idxStr] = shot.beat.split("/");
      const task = lesson.tasks.find((t: { id: string }) => t.id === taskId);
      const beat = task?.theory?.beats?.[Number(idxStr)];
      if (!beat) { console.warn(`[wire] ${lessonId}: no beat ${shot.beat}`); continue; }
      // Already wired: leave it. The lesson's copy has moved on since the shot
      // was written, and re-stamping the shot's caption would roll it back.
      if (typeof beat.image === "string" && beat.image.startsWith("/tiny/blip/")) { already++; continue; }
      delete beat.scene;
      delete beat.explainer;
      beat.image = `/tiny/blip/${shot.file}`;
      beat.imageDescription = shot.spec;
      beat.caption = shot.caption;
      n++;
    }
    if (n && !DRY) writeFileSync(p, JSON.stringify(lesson, null, 2) + "\n");
    console.log(`[wire] ${lessonId}: ${n} beat(s) ${DRY ? "would" : "now"} use generated art.`);
    total += n;
  }
  console.log(`\n[wire] ${total} target(s) ${DRY ? "would be" : ""} wired across ${byLesson.size} lesson(s); ${already} beat(s) already had art and were left alone.`);
}

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  if (DRY) {
    let missing = 0;
    for (const shot of SHOTS) {
      const have = await done(shot);
      if (!have) missing++;
      console.log(`[dry] ${have ? "have   " : "MISSING"} ${shot.file}  →  ${shot.slide ? `slide ${JSON.stringify(shot.slide.caption)}` : `beat ${shot.lesson ?? "blip-l1-hatch"}/${shot.beat}`}`);
    }
    console.log(`\n[dry] a real run would generate ${missing} image(s) on ${ENDPOINT}.`);
    if (WIRE) wire();
    return;
  }
  for (const shot of SHOTS) await generate(shot);
  if (WIRE) wire();
  else console.log("\nDone. Re-run with --wire to point the lesson beats at these files.");
  // A raw fal PNG is ~9x too heavy to ship AND has no .webp twin, so OptImage
  // would render the grey placeholder instead of the art. Never commit this
  // directory without running the optimizer.
  console.log("\nNEXT (required before committing):\n  pnpm art:optimize      # PNG -> JPEG + the .webp twins\n  pnpm validate:lessons");
}
run().catch((e) => { console.error("\n[gen] failed:", e); process.exit(1); });
