/**
 * Onboarding story art for Teach the Machine (doodle-l1 … doodle-l10).
 *
 * Fifty slides — five per lesson — in the same cinematic storybook register
 * the Tiny lessons ship (client/public/tiny/l3/hook-livingroom.jpg): 16:9,
 * soft volumetric light, the subject small in a big warm world, no text
 * anywhere in frame.
 *
 * Two things are described IDENTICALLY in every prompt so the module looks
 * like ONE place across fifty images:
 *   STUDIO — the Doodle Studio bench and the Expo hall around it.
 *   DEVICE — the picture learner. A TOOL on a bench: no face, no eyes, no
 *            limbs. The curriculum is explicit that the classifier is not the
 *            mentor and must never look like a creature being fed, so the art
 *            may not give it one (docs: "My Picture Learner", a neutral tool).
 * Children appear as HANDS and over-the-shoulder backs, never faces — the same
 * dodge the shipped art uses, and it keeps fifty images from needing one
 * consistent child.
 *
 * Run locally (needs FAL_KEY; not in the repo):
 *
 *     pnpm art:doodle --dry-run     # list the 50 shots, no key, no cost
 *     pnpm art:doodle               # generate the missing ones, then optimize
 *     pnpm art:doodle --only l4     # just one lesson's five
 *
 * Existing files are SKIPPED, so a re-run costs nothing and redoing one slide
 * is: delete its .jpg/.webp and run again. Cost is one image per shot
 * (nano-banana-pro, $0.15 each at time of writing — 50 shots ≈ $7.50).
 *
 * Output: client/public/tiny/doodle/<lesson>-<n>.jpg + the .webp twin that
 * OptImage requires (a missing twin renders the grey placeholder, not the
 * art). The slides files already point at these paths, derived from the same
 * lesson key and index, so there is no wiring step to forget.
 */
import { fal } from "@fal-ai/client";
import { writeFile, mkdir, access } from "node:fs/promises";
import { readFileSync, existsSync, unlinkSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "client", "public", "tiny", "doodle");
const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";
const DRY = process.argv.includes("--dry-run");
const ONLY = (() => {
  const i = process.argv.indexOf("--only");
  return i >= 0 ? process.argv[i + 1] : null;
})();
const MAX_W = 1440, JPEG_Q = 80, WEBP_Q = 80;

function resolveFalKey(): string | null {
  const fromEnv = process.env.FAL_KEY?.trim();
  if (fromEnv && fromEnv.length > 8) return fromEnv;
  for (const rel of ["api/.env", ".env"]) {
    try {
      const line = readFileSync(join(ROOT, rel), "utf8").split(/\r?\n/).find((l) => l.startsWith("FAL_KEY="));
      const v = line?.slice("FAL_KEY=".length).trim().replace(/^["']|["']$/g, "");
      if (v && v.length > 8) { console.log(`[key] using FAL_KEY from ${rel}`); return v; }
    } catch { /* next */ }
  }
  return null;
}
const FAL_KEY = DRY ? null : resolveFalKey();
if (!DRY && !FAL_KEY) {
  console.error("\nNo usable FAL_KEY found.\n  • put it in api/.env as   FAL_KEY=your_real_key\n  • or for one run:         FAL_KEY=… pnpm art:doodle\n");
  process.exit(1);
}
if (FAL_KEY) fal.config({ credentials: FAL_KEY });

/* ── the two sheets, repeated verbatim in every prompt ───────────────────── */

const STUDIO =
  "The setting is a child's maker stand at a bright indoor craft fair called the Doodle Expo: a pale birch " +
  "workbench at a small child's height, strung paper bunting overhead, shallow wooden trays, loose paper " +
  "cards, chunky wax crayons, and warm afternoon light falling through a high window";

const DEVICE =
  "On the bench sits the picture learner: a small tabletop machine the size of a bread bin, pale birch wood " +
  "with soft violet-grey metal corners, a large rounded glass screen like a vintage television, one brass " +
  "dial and a single small round lamp. It is plainly an INSTRUMENT: it has NO face, NO eyes, NO mouth, NO " +
  "limbs and no expression of any kind";

const STYLE =
  "Cinematic 3D storybook illustration, Pixar-like soft rendering, shallow depth of field, warm golden light " +
  "against gentle cool shadow, bright cheerful colour, wholesome and inviting, made for 6-8 year olds. " +
  "16:9 widescreen, the subject small in a big friendly world with generous negative space. " +
  "Hands and backs of heads only, never a child's face. " +
  "Absolutely no text, no words, no letters, no numbers, no logos, no watermark, no UI, no captions. " +
  "Every sign, banner, bunting flag, label plate, name tag and box front in frame is BLANK or carries " +
  "only a simple drawn shape — never lettering of any kind, not even blurred or in the background.";

/* ── the fifty shots ─────────────────────────────────────────────────────── */

type Shot = { lesson: string; n: number; caption: string; spec: string };
const S = (lesson: string, n: number, caption: string, spec: string): Shot => ({ lesson, n, caption, spec });

const SHOTS: Shot[] = [
  // ── L1 · Welcome to the Doodle Studio ────────────────────────────────────
  S("l1", 1, "The Doodle Expo is coming.",
    "A wide view of a bright hall being set up for a children's craft fair, three small empty maker stands in a row with paper bunting above them and sunlight pouring in. Nobody there yet. Mood: something good about to begin"),
  S("l1", 2, "Could a drawing make a world react?",
    "Close on a sheet of paper where a child's hand has drawn one wobbly crayon circle; floating just above the paper, a small soft-edged window of light shows an underwater scene with one bubble rising. Mood: a wish, half-imagined"),
  S("l1", 3, "Two jobs. Steps, or examples.",
    "An overhead view of the workbench split by a strip of light: on the left three arrow cards laid in a row like instructions, on the right a small neat stack of paper cards each with a simple drawn shape and a paper name tag. Mood: two kinds of help, side by side"),
  S("l1", 4, "It guesses. You check.",
    "A child's hand holds a paper card with a hand-drawn crayon TRIANGLE up beside the machine, whose glass screen shows a glowing CIRCLE. The hand points between the two, comparing them. Mood: careful, curious checking"),
  S("l1", 5, "Make it. Test it. Show it.",
    "A finished little maker stand seen from behind the child, who is a small silhouette; a visitor leans in from the other side, interested. Warm bunting light. Mood: proud, ready to share"),

  // ── L2 · Teach With Your Drawings ────────────────────────────────────────
  S("l2", 1, "Your drawings. Your machine.",
    "Close on the bench: a tin of chunky wax crayons tipped over, a stack of blank paper cards, and the machine waiting quietly behind them, its lamp dark. Mood: a blank page, full of promise"),
  S("l2", 2, "Big or small, a circle is a circle.",
    "Three paper cards laid on the bench, each with a hand-drawn crayon circle: one large and bold, one tiny, one drawn off to the side of its card. Warm top light, soft shadows. Mood: the same idea, three ways"),
  S("l2", 3, "A drawing and its name, together.",
    "Macro close-up of one paper card with a crayon triangle on it and a small brown paper name tag tied to its corner with string. Mood: two halves that only work together"),
  S("l2", 4, "Saved is not taught yet.",
    "Two shallow wooden trays on the bench, each holding a few paper cards; behind them the machine sits with its glass screen completely dark and its lamp unlit. Mood: everything ready, nothing started"),
  S("l2", 5, "Press Teach. Then test one new drawing.",
    "A child's hand pushing a chunky brass lever down on the side of the machine; its round lamp has just lit a warm green and a soft glow spills across the bench. Mood: the moment it wakes"),

  // ── L3 · A Guess Is Not a Promise ────────────────────────────────────────
  S("l3", 1, "You taught it. Now test it.",
    "A big round magnifying glass resting on the bench over one fresh blank paper card, the machine softly lit behind it. Mood: time to find out what is true"),
  S("l3", 2, "A copy is not a new test.",
    "Two paper cards side by side on the bench showing the very same drawn circle, one of them with a crisp new paper tag tied on. A child's hand hesitates above them. Mood: spot the difference that is not there"),
  S("l3", 3, "Four fair tries.",
    "Four fresh paper cards laid in a neat row across the bench, two with hand-drawn crayon circles and two with hand-drawn crayon triangles, the machine waiting at the end of the row. Mood: an honest little experiment set up"),
  S("l3", 4, "Keep the picture, not just a score.",
    "An open notebook on the bench with one paper card pinned to the page showing a hand-drawn crayon TRIANGLE, and a stubby pencil resting beside it as if a note has just been written. Mood: keeping the evidence"),
  S("l3", 5, "Be a kind detective.",
    "Two children seen from behind at the bench; one is pointing at the machine's screen, not at the other child, while the other listens. Mood: curious together, blaming nobody"),

  // ── L4 · Not Every Drawing Looks the Same ────────────────────────────────
  S("l4", 1, "A triangle upside down.",
    "A child's hand turning a paper card around so its drawn triangle points downward, caught mid-rotation with a light motion blur. Mood: a small surprising idea"),
  S("l4", 2, "More copies, or more kinds?",
    "Two wooden trays on the bench seen from above: the left holds cards that all look identical, the right holds cards showing the same shape drawn at different angles and sizes. Mood: same amount, different variety"),
  S("l4", 3, "Test before you change.",
    "The machine's glass screen glowing softly with a single simple circle while a child's hand holds up a paper card showing a crayon triangle that points DOWNWARD. Keep the background soft and out of focus with no banners or signage of any kind. Mood: finding out first"),
  S("l4", 4, "Add one example with a reason.",
    "A child's hand lowering one single new paper card carefully into a wooden tray that already holds several. Warm focused light on that one card. Mood: deliberate, not random"),
  S("l4", 5, "Same drawings again. Then new ones.",
    "Two rows of paper cards on the bench: the top row each marked with a small red ribbon, the bottom row plain and fresh. Mood: keeping track of what is what"),

  // ── L5 · The Mixed-Up Tray ───────────────────────────────────────────────
  S("l5", 1, "A card in the wrong tray.",
    "Overhead close-up of a wooden tray full of cards drawn with circles, and sitting among them one card that clearly shows a triangle. Mood: one thing quietly out of place"),
  S("l5", 2, "Find the misplaced cards.",
    "A straight overhead view of two wooden trays side by side on the bench, lit evenly and clearly. The left tray holds cards drawn with CIRCLES only; the right tray holds cards drawn with TRIANGLES only. These two shapes are the only shapes anywhere in the picture. Mood: an inspection about to begin"),
  S("l5", 3, "Practice on a spare copy first.",
    "A smaller spare wooden tray set apart on one side of the bench with a strip of masking tape across its edge, the child's own trays untouched in the background. Mood: safe to practise here"),
  S("l5", 4, "Wobbly is not wrong.",
    "A child's hand holding one paper card up to the window light; the triangle drawn on it is shaky and lopsided but complete. Mood: imperfect and perfectly fine"),
  S("l5", 5, "Now check your own tray.",
    "Over-the-shoulder view of a child going through a wooden tray of cards one at a time, one card lifted halfway out. Mood: patient, careful work"),

  // ── L6 · The Mystery Drawing ─────────────────────────────────────────────
  S("l6", 1, "Only two names.",
    "Close on the front of the machine, which has exactly two small wooden drawers set into it, each with a blank brass label plate. Mood: only two places anything can go"),
  S("l6", 2, "Two drawers and a human tray.",
    "The machine with its two drawers on the bench, and beside it, clearly separate, a plain wooden tray that belongs to the child. Mood: the machine's choices, and yours"),
  S("l6", 3, "Try a cloud. Try a zigzag.",
    "A paper card on the bench with a fluffy cloud drawn on it in crayon, and another beside it with a sharp zigzag line. Mood: neither of these fits anywhere"),
  S("l6", 4, "A guess is not a command.",
    "A small brass gate or latch on the bench between the machine and a softly glowing window of light, the gate still closed. Shot low and close on the gate; nothing in frame carries lettering. Mood: nothing passes without permission"),
  S("l6", 5, "Tell a guest the limit.",
    "A little hand-made card sign propped on the stand facing outward to visitors, showing exactly two hand-drawn crayon shapes side by side: one CIRCLE and one TRIANGLE. No writing on the sign, only those two shapes. Mood: honest and welcoming"),

  // ── L7 · Make Drawings Do Something ──────────────────────────────────────
  S("l7", 1, "A checked drawing is a signal.",
    "A paper card with a hand-drawn crayon circle passing through a small open brass gate on the bench, a warm ribbon of light trailing from it toward a glowing window. The machine carries no name plate and no engraving. Mood: permission granted, something begins"),
  S("l7", 2, "Two worlds. Your choice.",
    "Two soft-edged windows of light hovering above the workbench: one showing a calm underwater scene, the other a deep starry sky. Mood: two doors, both yours"),
  S("l7", 3, "When → open → play.",
    "Three chunky coloured wooden blocks stacked neatly on the bench, amber on top, blue in the middle, violet at the bottom, like a little tower of instructions. Mood: order matters"),
  S("l7", 4, "Check my code first.",
    "A child's hand pressing a small round test button on the bench; the stack of coloured blocks beside it glows faintly in sequence. Mood: a safe rehearsal"),
  S("l7", 5, "Draw, check, discover.",
    "The whole bench in one wide shot: paper and crayons at the front, the machine in the middle, and a glowing window at the back showing a fish swimming. Mood: the whole idea, working"),

  // ── L8 · The Studio Swap ─────────────────────────────────────────────────
  S("l8", 1, "Someone else draws differently.",
    "Two different children's hands each drawing a TRIANGLE on their own paper card at the same bench — the same shape twice, but one is neat and even while the other is wobbly, stretched and lopsided. Mood: everyone's hand is their own"),
  S("l8", 2, "Guess problem, or program problem?",
    "Four small framed pictures propped in a row on the bench like a strip of evidence, the second one lit slightly brighter than the others. Mood: following a trail"),
  S("l8", 3, "I expected. I saw. Could you try.",
    "Two children seen from behind at the stand, one gesturing toward the glowing window while the other listens with folded arms. Mood: a friendly, useful conversation"),
  S("l8", 4, "One change, one reason.",
    "A child's hand lifting one single coloured block out of a stack of three on the bench, the others left exactly where they are. Mood: change one thing only"),
  S("l8", 5, "Ask a guest again.",
    "A visitor leaning over the bench drawing on a fresh paper card while the young maker watches from one side. Mood: testing it for real, again"),

  // ── L9 · Make It Ready for Guests ────────────────────────────────────────
  S("l9", 1, "A guest will not know our lessons.",
    "A visitor arriving at the little stand and pausing, hands at their sides, unsure where to start. Seen from behind the bench. Mood: a kind problem to solve"),
  S("l9", 2, "Draw, guess, check, discover.",
    "Four small picture cards pegged in a row on a string across the front of the stand like instructions: the first shows a crayon drawing a circle, the second a glowing screen, the third a large tick mark, the fourth a little fish. No words on any card. Mood: clear and easy to follow"),
  S("l9", 3, "Build your exhibit page.",
    "A small display board being assembled on the bench, paper drawings and notes pinned to it in a tidy arrangement, a few pins still loose. Mood: putting the story together"),
  S("l9", 4, "Watch a guest use it.",
    "A child standing back from the bench with hands behind their back while a visitor reaches for the crayons. Seen from behind the child. Mood: watching, not rescuing"),
  S("l9", 5, "Finish the important things first.",
    "Three small wooden boxes in a row on the bench, one nearly full of paper cards, one half full, one nearly empty. Each box front carries a blank card tied on with string — no writing anywhere. Mood: sorting what matters most"),

  // ── L10 · The Doodle Expo ────────────────────────────────────────────────
  S("l10", 1, "Expo day.",
    "The hall at its busiest: several small maker stands lit up, bunting overhead, visitors moving between them in soft focus. Mood: the big day, warm and alive"),
  S("l10", 2, "One change that makes it yours.",
    "A child's hand swapping one coloured block in a stack on the bench; the glowing window behind has just changed from blue to a warm green. Mood: your own mark on it"),
  S("l10", 3, "A final visitor.",
    "A grown-up leaning down at the little stand to take a proper turn, drawing on a card, seen from behind the young maker. Mood: taken seriously"),
  S("l10", 4, "Show, explain, repair.",
    "A child seen from behind gesturing at their own stand while two other children stand and listen. Mood: telling the story of what you made"),
  S("l10", 5, "Approved, then shared.",
    "The finished stand at the end of the day with a small ribbon tied to its corner and the last warm light across the bench. Mood: complete, and allowed to be seen"),
];

const shots = ONLY ? SHOTS.filter((s) => s.lesson === ONLY) : SHOTS;
const promptFor = (s: Shot) => `${s.spec}. ${STUDIO}. ${DEVICE}. ${STYLE}`;
const pngPath = (s: Shot) => join(OUT_DIR, `${s.lesson}-${s.n}.png`);
const jpgPath = (s: Shot) => join(OUT_DIR, `${s.lesson}-${s.n}.jpg`);
const webpPath = (s: Shot) => join(OUT_DIR, `${s.lesson}-${s.n}.webp`);
const publicPath = (s: Shot) => `/tiny/doodle/${s.lesson}-${s.n}.jpg`;

/* ── generate ────────────────────────────────────────────────────────────── */

async function exists(p: string) { try { await access(p); return true; } catch { return false; } }

async function generate(shot: Shot): Promise<boolean> {
  if (await exists(jpgPath(shot))) { console.log(`[skip] ${shot.lesson}-${shot.n}.jpg already there`); return false; }
  console.log(`\n[gen] ${shot.lesson}-${shot.n} → ${ENDPOINT}\n      ${shot.caption}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: { prompt: promptFor(shot), num_images: 1, output_format: "png", aspect_ratio: "16:9" },
  });
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status = (await fal.queue.status(ENDPOINT, { requestId: request_id, logs: false })) as { status: string };
    if (status.status === "COMPLETED") {
      const result = (await fal.queue.result(ENDPOINT, { requestId: request_id })) as { data?: { images?: { url: string }[] } };
      const url = result.data?.images?.[0]?.url;
      if (!url) throw new Error(`no image returned for ${shot.lesson}-${shot.n}`);
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      await writeFile(pngPath(shot), buf);
      console.log(`      wrote ${Math.round(buf.length / 1024)} KB png`);
      return true;
    }
    if (status.status === "FAILED") throw new Error(`fal FAILED for ${shot.lesson}-${shot.n}`);
  }
  throw new Error(`timed out waiting for ${shot.lesson}-${shot.n}`);
}

/* ── optimize: png → jpeg + the .webp twin OptImage requires ─────────────── */

function tryRun(cmd: string, args: string[]) { try { execFileSync(cmd, args, { stdio: "pipe" }); return true; } catch { return false; } }
function toJpeg(src: string, dst: string) {
  if (tryRun("sips", ["-Z", String(MAX_W), "-s", "format", "jpeg", "-s", "formatOptions", String(JPEG_Q), src, "--out", dst])) return "sips";
  const py = `import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGB")\nw, h = im.size\ns = min(1, ${MAX_W} / max(w, h))\nif s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)\nim.save(sys.argv[2], "JPEG", quality=${JPEG_Q}, optimize=True)`;
  return tryRun("python3", ["-c", py, src, dst]) ? "pillow" : null;
}
function toWebp(src: string, dst: string) {
  const py = `import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=${WEBP_Q}, method=6)`;
  if (tryRun("python3", ["-c", py, src, dst])) return "pillow";
  return tryRun("sips", ["-s", "format", "webp", "-s", "formatOptions", String(WEBP_Q), src, "--out", dst]) ? "sips" : null;
}
const kb = (p: string) => Math.round(statSync(p).size / 1024);

function optimize(shot: Shot) {
  const png = pngPath(shot), jpg = jpgPath(shot), webp = webpPath(shot);
  if (existsSync(png)) {
    if (!toJpeg(png, jpg)) { console.error(`  ! could not convert ${png} (install Pillow: pip3 install pillow)`); return; }
    unlinkSync(png);
    console.log(`      jpeg ${kb(jpg)} KB`);
  }
  if (existsSync(jpg) && !existsSync(webp)) {
    if (!toWebp(jpg, webp)) { console.error(`  ! could not write the .webp twin for ${jpg} — the slide will show the placeholder`); return; }
    console.log(`      webp ${kb(webp)} KB`);
  }
}

/* ── run ─────────────────────────────────────────────────────────────────── */

async function main() {
  console.log(`Teach the Machine onboarding art — ${shots.length} shot(s)${ONLY ? ` (--only ${ONLY})` : ""}`);
  if (DRY) {
    for (const s of shots) console.log(`  ${s.lesson}-${s.n}  ${publicPath(s)}\n      "${s.caption}"\n      ${promptFor(s).slice(0, 150)}…`);
    const todo = shots.filter((s) => !existsSync(jpgPath(s))).length;
    console.log(`\n${todo} would be generated, ${shots.length - todo} already on disk. No key used, nothing spent.`);
    return;
  }
  await mkdir(OUT_DIR, { recursive: true });
  let made = 0;
  for (const s of shots) {
    try { if (await generate(s)) made++; optimize(s); }
    catch (e) { console.error(`  ! ${s.lesson}-${s.n}: ${(e as Error).message}`); }
  }
  const missing = shots.filter((s) => !existsSync(jpgPath(s)) || !existsSync(webpPath(s)));
  console.log(`\n${made} generated. ${shots.length - missing.length}/${shots.length} complete (jpg + webp twin).`);
  if (missing.length) { console.log("MISSING:", missing.map((s) => `${s.lesson}-${s.n}`).join(", ")); process.exit(1); }
}
void main();
