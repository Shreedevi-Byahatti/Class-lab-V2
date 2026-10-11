/**
 * In-lesson art for Teach the Machine (doodle-l1 … doodle-l10).
 *
 * WHY THIS EXISTS. The module opened every lesson on a painted five-slide
 * story, then dropped to line diagrams for the other 87 steps: 0 painted
 * images and 0 scenes inside the lessons, while the Tiny lessons a Grade 1
 * child also takes open every puzzle step on a painted picture (played audit,
 * 2026-09-24). This script paints one picture per story, guided, practice and
 * celebrate step, plus the six world backgrounds the `world` stage already had
 * a slot for (WorldConfig.art) but never filled.
 *
 * TWO CHARACTERS, KEPT APART.
 *   Concy   the mentor. Locked to ONE reference (scripts/art-refs/concy.jpg,
 *           chosen 2026-09-24) with nano-banana-pro/edit, so the same sprite
 *           appears in every picture. Never inside the machine, never on its
 *           screen.
 *   DEVICE  the picture learner, described in words exactly as the decks do
 *           (lib/doodle-art-sheets.ts). A tool: no face, no eyes, ever.
 * Passing a deck image as a second reference was tried and rejected: the
 * model copies that slide's composition, so the lesson would repeat its own
 * opening story. The studio is described in words instead.
 *
 * Run (needs FAL_KEY; costs ~$0.15 per image):
 *     pnpm art:doodle-lesson --dry-run     # list the shots, nothing spent
 *     pnpm art:doodle-lesson               # generate what is missing, then optimize
 *     pnpm art:doodle-lesson --only l3     # one lesson (or --only worlds)
 * Existing files are skipped. Redo one: delete its .jpg/.webp and re-run.
 *
 * Output:
 *   client/public/tiny/doodle/beats/<lesson>-<stepId>.jpg + .webp  (beats go
 *     through OptImage, which needs the webp twin)
 *   client/public/tiny/doodle/worlds/<worldId>.webp  (a plain <img> in
 *     WorldStage, so webp only)
 * scripts/doodle-art-check.mjs fails on a missing twin or an orphan file.
 */
import { fal } from "@fal-ai/client";
import { writeFile, mkdir } from "node:fs/promises";
import { readFileSync, existsSync, unlinkSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { STUDIO, DEVICE, STYLE } from "./lib/doodle-art-sheets";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BEAT_DIR = join(ROOT, "client", "public", "tiny", "doodle", "beats");
const WORLD_DIR = join(ROOT, "client", "public", "tiny", "doodle", "worlds");
const CONCY_REF = join(ROOT, "scripts", "art-refs", "concy.jpg");
// Round 2 (2026-10-11): words alone let the children change face and the machine turn into a
// lightbox or console. Both are now locked to a picture, the way Concy is.
const CAST_REF = join(ROOT, "scripts", "art-refs", "cast.jpg");
const MACHINE_REF = join(ROOT, "scripts", "art-refs", "machine.jpg");
const EDIT = "fal-ai/nano-banana-pro/edit";
const PLAIN = "fal-ai/nano-banana-pro";
const DRY = process.argv.includes("--dry-run");
const ONLY = (() => { const i = process.argv.indexOf("--only"); return i >= 0 ? process.argv[i + 1] : null; })();
const MAX_W = 1440, JPEG_Q = 80, WEBP_Q = 80;

function resolveFalKey(): string | null {
  const fromEnv = process.env.FAL_KEY?.trim();
  if (fromEnv && fromEnv.length > 8) return fromEnv;
  // FAL_KEY_FILE: an env file OUTSIDE this checkout (a git worktree has no api/.env of its own)
  const files = [process.env.FAL_KEY_FILE, join(ROOT, "api/.env"), join(ROOT, ".env")].filter((f): f is string => !!f);
  for (const file of files) {
    try {
      const line = readFileSync(file, "utf8").split(/\r?\n/).find((l) => l.startsWith("FAL_KEY="));
      const v = line?.slice("FAL_KEY=".length).trim().replace(/^["']|["']$/g, "");
      if (v && v.length > 8) return v;
    } catch { /* next */ }
  }
  return null;
}

/* ── the rules added to every Concy picture ──────────────────────────────── */

const CONCY =
  "Image 1 is Concy, the mentor: a small round glowing sprite, a soft gradient from coral orange to rose pink, " +
  "two big kind dark eyes, a small smile, tiny rounded arms, and one curl of warm light on top. Keep this EXACT " +
  "character: same shape, colours, eyes and curl. Do NOT redesign it and do NOT add clothes or props to it. Show " +
  "it ONCE, upright, about the size of a child's hand, floating in the air. Concy is separate from the machine: never " +
  "inside it, never on or reflected in its screen. Its tiny arms are always EMPTY: it never holds, carries or touches any object";

// The first batch redesigned the machine whenever a shot mentioned its lever
// or lamp (a grey console, a slanted base, a metal TV), and its glass showed
// reflections that read as a face or as Concy inside it. Both ruled out here.
const MACHINE =
  "There is EXACTLY ONE machine in the whole picture. The machine is ONE simple pale birch wooden box exactly as described, sitting flat on the bench: no base, no " +
  "stand, no console, no extra panels, no metal casing. Its glass screen is MATTE, plain and blank, softly lit: it shows " +
  "nothing at all, no reflections, no figures, no shapes";

const CARDS_SHAPES = "Every paper card shows only a crayon circle or a crayon triangle, no other shapes";

// The first celebration test put the child's head exactly behind the machine,
// so it read as a child with a TV for a head. Rejected, and ruled out here.
const CHILD =
  "Any child in frame is shown only as hands, or from DIRECTLY behind with their WHOLE head clearly visible (hair " +
  "or a knitted hat), standing apart from the machine. No child's face, eyes, nose or cheek is visible, not even in " +
  "profile or at the edge of the frame. A child's head is never hidden behind, covered by, or lined up with the " +
  "machine";

type Beat = { lesson: string; step: string; spec: string; cards?: string; realKids?: boolean; out?: string };
const B = (lesson: string, step: string, spec: string, cards?: string, realKids?: boolean): Beat => ({ lesson, step, spec, cards, realKids });

// The hands-and-back-of-head rule above made children read as floating hats and
// cut-off hands (Suneet, 2026-10-11: "those are not real childs"). Cartoon faces
// are fine, so a shot with realKids shows whole children instead.
const REAL_KIDS =
  "Every child is a real-looking 7-year-old kid in the same Pixar-like 3D style: a whole person with head, shoulders, " +
  "arms and hands, natural child proportions, simple everyday clothes, and a friendly, kind cartoon face. Each child " +
  "sits or stands at the bench fully inside the picture: never a floating head, never cut off by the edge of the frame, " +
  "never hidden behind or lined up with the machine";
const STYLE_REAL_KIDS = STYLE.replace("Hands and backs of heads only, never a child's face. ", "");
// The fair's name in the studio description got painted onto signs; these prompts leave it out.
const STUDIO_UNNAMED = STUDIO.replace(" called the Doodle Expo", "");
const CLOUD = "Paper cards show only a crayon circle, a crayon triangle, or a crayon cloud, nothing else";

/* ── the 44 in-lesson pictures, in lesson order ──────────────────────────── */

const BEATS: Beat[] = [
  // L1 · Welcome to the Doodle Studio
  B("l1", "the-invitation", "A wide view of one small EMPTY maker stand in the craft fair hall, paper bunting above, sunlight pouring in, the machine sitting quietly on the bench. Concy floats beside the empty stand, waving hello as if inviting the viewer to start. Mood: something good is about to begin"),
  B("l1", "meet-the-picture-learner", "The machine on the bench beside a small wooden rack of ready-made cards, three circles and three triangles. A child's hand holds up one NEW card with a crayon circle. Concy floats near the card with one tiny arm raised like a child ready to answer first. Mood: say your guess before you look"),
  B("l1", "try-your-own-drawing", "Close on a child's hand drawing a fresh crayon triangle on a blank card on the bench, the machine softly out of focus behind. Concy leans in over the card with a curious, thinking look. Mood: my own drawing, what will it say?"),
  B("l1", "studio-begun", "A small maker stand with the machine on the LEFT end of the bench and ONE card with a crayon circle pinned proudly on the stand wall. A child stands at the RIGHT end, seen from behind, the back of their head in a knitted hat, clearly apart from the machine. Concy twirls above the middle of the bench with a few soft sparkles. Mood: proud, the studio has begun"),

  // L2 · Teach With Your Drawings
  B("l2", "your-examples", "The bench from above: a tin of chunky wax crayons tipped over and a small stack of fresh blank cards. A child's hand picks up the first crayon. Concy hugs one blank card, delighted. Mood: your own drawings are about to become the teaching"),
  B("l2", "draw-two-and-two", "Two shallow wooden trays on the bench. A child's hand places a card with a crayon triangle into the right-hand tray, its small brown paper name tag showing only a drawn triangle. Concy points at the name tag. Mood: a drawing and its group, together"),
  B("l2", "four-and-four-teach", "Two wooden trays, each holding four cards, circles on the left and triangles on the right. A child's hand pushes down a small brass lever fixed to the side of the same wooden box, and the machine's one small round lamp glows warm green. Concy cheers with both tiny arms up. Mood: the moment it is taught"),
  B("l2", "one-new-drawing", "One single card with a fresh crayon circle lies ALONE on a small wooden board set apart from the two trays, a test spot, not a tray. Concy hovers over it holding very still, looking closely. Mood: a new drawing, kept out of the trays"),
  B("l2", "first-model", "The stand with two neat trays of cards and the machine's small lamp glowing a soft steady green. A child seen from behind rests both hands on the bench. Concy floats happily above the trays with soft sparkles. Mood: my first taught learner"),

  // L3 · A Guess Is Not a Promise
  B("l3", "become-the-tester", "A big round magnifying glass resting on the bench over one fresh blank card, the machine softly lit behind it. Concy peers through the magnifying glass from above, one big eye enlarged. Mood: time to find out what is true"),
  B("l3", "four-fair-tries", "Seen from a low angle along the bench: four fresh cards in a straight row, a crayon circle, a crayon triangle, another circle drawn a new way and another triangle drawn a new way, each card clearly different. Two small child hands straighten the last card. The machine sits small in the soft background. Concy floats above the row, pointing at the cards one by one as if counting. Mood: a careful, fair little test"),
  B("l3", "confusion-card", "An open notebook on the bench with one paper card pinned to its page, a crayon triangle on it, and a stubby pencil beside it. Concy peeks over the top edge of the notebook, curious. Mood: keeping what really happened"),
  B("l3", "notebook-truth", "A closed notebook standing proudly on the stand with one card peeking out of it. Concy hugs the notebook's spine with both tiny arms, beaming. Mood: an honest notebook"),

  // L4 · Not Every Drawing Looks the Same
  B("l4", "the-guest-draws-differently", "Three cards standing on the bench, each with a crayon triangle drawn a different way: one with its point at the BOTTOM, one tilted, one tall and thin. Concy floats beside the point-at-the-bottom triangle and tilts sideways to look at it, curious. Mood: the same shape, drawn another way"),
  B("l4", "before-test", "One card on a small wooden test board in front of the machine, with a crayon TRIANGLE drawn upside down: a flat edge at the top and its one point at the bottom, a closed three-sided shape, not an arrow. Concy floats beside it very still, watching the machine, waiting. Mood: test first, before changing anything"),
  B("l4", "add-with-a-purpose", "A child's hand adds ONE card with a crayon triangle pointing DOWN into the triangle tray, where the other triangles all point up. Concy points right at that one new card. Mood: one example, added on purpose"),
  B("l4", "compare", "Two short rows of the same three cards side by side on the bench, the left row in cool shadow, the right row in warm light. Concy floats between the rows, looking from one to the other. Mood: before and after, side by side"),
  B("l4", "changed-for-a-reason", "The stand with its two trays, and in the triangle tray one pointing-down triangle card catches the light. Concy nods happily beside it. Mood: a change with a reason"),

  // L5 · The Mixed-Up Tray
  B("l5", "inspect-before-repair", "Two trays; in the circle tray one card clearly shows a neat crayon TRIANGLE among the circles. A child's hand hovers above it, not touching yet. Concy points at the odd card with a puzzled look. Mood: look before you fix"),
  B("l5", "audit-my-tray", "A child's finger moves along a neat row of cards on the bench, one card at a time. Concy follows the finger, looking closely at each card in turn. Mood: checking every card, one by one"),
  B("l5", "checked-collection", "The two trays perfectly tidy, every card straight and in its right tray. Concy floats above them with soft sparkles, satisfied. Mood: a checked collection"),

  // L6 · The Mystery Drawing
  B("l6", "only-two-names", "Two small wooden drawers on the bench, one front showing only a drawn circle, the other only a drawn triangle. A card with a crayon CLOUD lies in front of them. Concy looks from drawer to drawer, puzzled. Mood: what if it fits neither?", CLOUD),
  B("l6", "mystery-trials", "A child's hand holds up a card with a crayon CLOUD beside the machine. Concy gives a big questioning shrug with both tiny arms. Mood: the tool only has two names", CLOUD),
  B("l6", "explain-the-limit", "A small blank easel sign stands on the stand showing only a drawn circle and a drawn triangle, for guests to see. Concy points at the sign like a helpful guide. Mood: tell guests what it can do"),
  B("l6", "person-in-charge", "A child seen from behind raises one hand to give Concy a tiny high five above the bench, the machine quiet at the side. Mood: a person decides, not the tool"),

  // L7 · Make Drawings Do Something
  B("l7", "signals-need-a-response", "Above the LEFT end of the bench, well away from the machine, floats a soft round window of light showing an underwater scene with a fish. Below it, a card with a crayon circle lies on the bench. Concy floats beside the window, far from the machine, gazing up at it amazed. Mood: a drawing that makes something happen"),
  B("l7", "build-response-one", "Chunky rounded toy-like building blocks in yellow, blue and purple snapped together in a short stack on the bench, completely blank, no writing. Concy places the top block. A small window of light above shows an underwater scene. Mood: building the first rule"),
  B("l7", "make-both-work", "Two short stacks of chunky blank toy blocks on the bench. Above one floats a small window of an underwater scene with a fish, above the other a small window of a starry sky with a rocket. Concy floats between them, delighted. Mood: two drawings, two worlds"),
  B("l7", "draw-check-discover", "A child's hand has just drawn a crayon triangle on a card; above the bench a small window of starry sky shows a rocket blasting off. Concy cheers. Mood: it worked, draw and discover"),
  B("l7", "creation-taking-shape", "The stand with two small glowing windows hovering above it, one underwater, one starry sky. Concy twirls between them with sparkles. Mood: it is taking shape"),

  // L8 · The Studio Swap
  B("l8", "let-another-person-try", "A visitor's hand in a bright green sleeve draws at the stand while the maker, seen from behind in a knitted hat, watches with hands behind their back. Concy floats beside the maker with one tiny arm to its mouth, keeping quiet. Mood: let someone else try"),
  B("l8", "fresh-hand-fresh-test", "A visitor's sheet of cards drawn in a different, bolder crayon style lies on the bench. The visitor's green-sleeved hand picks one card. Concy watches closely. Mood: a fresh pair of hands"),
  B("l8", "revise-with-a-reason", "The maker's hand swaps one chunky blank toy block in a short stack for another. Concy points at the swapped block with a thoughtful look. Mood: one change, for a reason"),
  B("l8", "ask-a-guest-again", "Only the visitor's green-sleeved hand is in frame, holding a card up to the machine again; no other people in the picture. Concy crosses its tiny arms hopefully. Mood: did the change help?"),
  B("l8", "met-a-real-user", "The visitor and the maker, both seen from behind, give each other a high five over the stand. Concy sparkles above them. Mood: it met a real user"),

  // L9 · Make It Ready for Guests
  B("l9", "guest-wont-know", "A new visitor arrives at the stand, seen from behind, looking around. Concy holds up a small blank sign with only a drawn arrow pointing at the drawing pad. Mood: a guest does not know where to start"),
  B("l9", "watch-a-guest", "The maker sits back from the stand with hands in their lap, watching a visitor's hands draw. Concy sits very still beside the maker, watching too. Mood: watch, do not rescue"),
  B("l9", "ready-for-expo", "The finished stand with fresh bunting and a small easel sign that shows ONLY a drawn circle and a drawn triangle, with no words or letters on it at all. Concy floats proudly beside it. Mood: ready for the Expo"),

  // L10 · The Doodle Expo
  B("l10", "your-stand", "Expo day: a bright hall with little stands in the soft background and just two visitors, both seen from DIRECTLY behind, walking toward the child's own stand in the foreground. Nobody faces the camera. Concy bounces excitedly above the stand. Mood: today it becomes an exhibit"),
  B("l10", "build-the-change", "The maker's hand swaps one chunky blank toy block, and the small window of light above the bench now shows a sunny flower garden. Concy is delighted. Mood: one change that makes it yours"),
  B("l10", "teach-one-more", "A child's hand adds one more card, drawn in a looser style, to each of the two trays; the machine's lever is down and its lamp glows green. Concy cheers. Mood: one more example each"),
  B("l10", "retest-after-teaching", "Two fresh cards, a circle and a triangle, on the small test board in front of the machine. Concy peers at them closely. Mood: a new version needs a new test"),
  B("l10", "final-visitor-test", "A visitor's hand draws at the stand; among the cards on the bench is one with a crayon CLOUD set a little apart. Concy points at the cloud card. Mood: the last visitor, and the one that fits neither", CLOUD),
  B("l10", "first-ai-exhibit", "The finished stand at the end of Expo day with a small ribbon tied to its corner, warm last light, a few visitors seen from behind. Concy celebrates with big sparkles. Mood: my first exhibit"),

  // ── redesign (docs/ai-studio/g1-2/teach-the-machine-redesign.md Part B) ──
  // The machine "answers" by pushing a small paper card up out of its top slot
  // (the slot l6-mystery-trials already shows), never on its screen.
  // L6 · The Sneaky Wrong Card
  B("l6", "silly-guesses", "Only a child's hand and sleeve are in frame, coming in from the LEFT edge, holding up a card with a neat crayon TRIANGLE beside the machine; no other person anywhere in the picture. A small paper answer card pokes up out of the slot on TOP of the machine, and that answer card shows a crayon CIRCLE. Concy covers its eyes with one tiny arm and giggles. Mood: a silly guess!"),
  B("l6", "find-the-sneaky-card", "A big round magnifying glass held over a shallow wooden tray of circle cards; under the glass ONE card clearly shows a crayon TRIANGLE among the circles. Concy peeks through the glass from above like a little detective. Mood: find the sneaky card"),
  B("l6", "wobbly-is-ok", "Two shallow wooden trays, circles on the left and triangles on the right. In the triangle tray one card shows a very wobbly, shaky crayon triangle, clearly still a closed three-sided triangle, catching the light among neater triangles. Concy gives it a happy thumbs up. Mood: wobbly is OK"),
  // L7 · Things It Never Learned
  B("l7", "a-cloud", "A child's hand holds up a card with a crayon CLOUD beside the machine. A small paper answer card pokes up out of the slot on TOP of the machine, and that answer card shows a crayon CIRCLE. Concy stares at the cloud card with its mouth open in surprise, both tiny arms raised. Mood: a cloud?!", CLOUD),
  B("l7", "three-answers", "Two small wooden drawers on the bench, one front showing only a drawn circle, the other only a drawn triangle. Beside them a child's hand holds up a small round wooden paddle painted with a simple red no-entry sign: a red ring with one red diagonal line. Concy points from the drawers to the paddle, delighted. Mood: it has two answers, you have three", CLOUD),
  // L8 · Make It Do Something
  B("l8", "first-you-check", "A child's hand presses a big round green tick button on the bench beside a card with a crayon CIRCLE. Just above the bench, a soft round window of light is starting to open, showing an underwater scene with a fish. Concy points from the tick button up to the window, excited. Mood: first you check, then it moves"),
  B("l8", "catch-a-wrong-guess", "A card with a crayon CLOUD drawing (only the drawing, no words or letters anywhere on it) lies on the bench. A small paper answer card pokes up out of the slot on TOP of the machine, showing a crayon CIRCLE. Only ONE child's hand and sleeve are in frame, coming in from the LEFT edge, holding up a small round wooden paddle painted with a big red X; no other person or hands anywhere. Above the bench, a round window of light stays dark and closed. Concy gives a proud thumbs up. Mood: a wrong guess caught, nothing moves", CLOUD),
  // L9 · A Friend's Turn
  B("l9", "star-one-for-the-expo", "A small cork board standing on the bench with five paper cards pinned on it in a row, each showing a crayon circle or a crayon triangle drawn in a different, wobbly way. Concy presses a big shiny gold star sticker onto ONE of the cards, proudly. Mood: pick the best one to show the guests"),
  B("l7", "say-neither", "A card with a crayon CLOUD lies on the bench in front of the machine. A child's hand proudly lifts a small round wooden paddle painted with a simple red no-entry sign (a red ring with one red diagonal line) above the cloud card. Concy cheers with both tiny arms up and soft sparkles. Mood: you can say Neither!", CLOUD),

  // ── L3 test designer and L7 booth checker (docs/ai-studio/g1-2/l3-l7-variety-outline.md, Art) ──
  // L3 · Test It With New Drawings: the hand-over, a partner draws what the tester has not seen
  B("l3", "hand-it-over", "Two children sit side by side at the bench, both whole and fully in the picture. The child on the LEFT, in a knitted hat and a blue jumper, has turned away from the bench and covers their own eyes with both hands, smiling, playfully not peeking. The child on the RIGHT, in a bright green jumper, leans over the bench and draws a fresh crayon circle on a blank card, hidden behind a small upright folded paper screen so the other child cannot see it. The machine sits further back at the left of the bench. Concy floats between the two children holding one tiny arm to its mouth, keeping the secret. Mood: a new drawing you have not seen",
    undefined, true),
  // L7 · Things It Never Learned: the mixed delivery arrives at the booth
  B("l7", "mixed-delivery", "A small open wooden crate sits on the bench beside the machine, with six paper cards standing up in it in one row so every drawing shows clearly. Each card has ONE crayon drawing, left to right: a circle, a triangle, a fluffy cloud, a five-pointed star, a heart, and a sixth card torn in half whose drawing is only the left half of a circle, an open curved arc that is clearly unfinished. Concy floats just above the crate, peeking in at the cards, excited. No people. Mood: a delivery has arrived, what is in it?",
    "Paper cards show only these crayon drawings: a circle, a triangle, a cloud, a star, a heart, or half a circle, nothing else"),
  // L7 · finale: the child's booth guide goes up on the stand
  B("l7", "booth-guide-up", "A child in a knitted hat and a blue jumper stands at the RIGHT side of the stand, whole and fully in the picture, seen side-on, reaching up with both hands to pin a large paper poster to the stand wall and smiling proudly at it. The poster is split into two columns by one drawn line. The LEFT column shows a crayon circle and a crayon triangle, each with a small green tick beside it. The RIGHT column shows a crayon cloud and a crayon star, each with a small empty drawn speech bubble beside it. The machine sits on the bench at the LEFT, below the poster, with nothing on top of it. Concy floats beside the poster clapping its tiny arms, proud. Mood: my booth guide is up",
    "Paper drawings show only a crayon circle, a crayon triangle, a crayon cloud or a crayon star, nothing else", true),
];

/* ── repaint pass, 2026-10-11 ─────────────────────────────────────────────────
 * A played review of every image L1-L9 shows found children drawn as cut-off
 * hands, floating hats and heads hidden behind things (Suneet: "those are not
 * real childs"), pictures that showed the wrong moment (two triangle trays, a
 * rocket launching before any check, Concy placing the child's star), screens
 * showing pictures, and an off-model machine and Concy. Every flagged picture is
 * repainted with whole children and the moment its words describe. One cast
 * keeps the module one story. Redo one: delete its files and re-run. */
const KID = "the booth child (the LEFT child in Image 2): a 7-year-old BOY with SHORT straight brown hair that ends above his ears (never a bob, never chin-length, never long hair) under a brown knitted beanie and a plain blue jumper";
const SAM = "Sam (the MIDDLE child in Image 2): a 7-year-old with curly black hair and a plain bright green jumper";
const GUEST = "the visitor (the RIGHT child in Image 2): a 7-year-old with two puffy pigtails and a plain yellow jumper";
const ANSWER = "A small paper answer card pokes up out of a slot on TOP of the machine";
const TRIS = "Paper cards show only crayon circles and crayon triangles; a triangle may point up, down or sideways, always a closed three-sided shape";

const REFS_KIDS =
  "Image 2 shows the three recurring children, left to right: the booth child, Sam and the visitor. Whenever one of " +
  "them is in the scene, draw the SAME face, hair and clothes as in Image 2: a plain jumper, never overalls, a pinafore " +
  "or dungarees. Background children must not look like them: no other brown beanies, green jumpers or yellow jumpers. " +
  "Copy only the children from Image 2, not its background";
const REFS_MACHINE = (n: number) =>
  `Image ${n} is THE machine: draw it exactly like Image ${n}, an upright pale birch box shaped like a vintage television ` +
  "with its rounded screen facing forward, violet-grey metal corner caps, one small round lamp and one brass dial on its " +
  "front. Never a flat lightbox, tablet, console or computer; no desk lamp on it or beside it; no other box with metal " +
  "corners anywhere. Copy only the machine from that picture, not its background";
const HARD =
  "Every triangle drawing is a flat, CLOSED shape with exactly three straight sides, coloured in: never an arrow, chevron, " +
  "stem, tail or tree, and never a picture of a crayon or pencil. Direction is shown only by which edge is flat. " +
  "Posters, signs, banners and boxes are blank or show only a drawn shape: no words or letters anywhere. " +
  "A card shows only its drawing, never a word. Every circle and triangle on a card is coloured in with crayon, not a thin outline, " +
  "and there are no squares or other shapes. Only the machine has violet-grey metal corner caps: tables and trays have plain wooden corners. " +
  "There is exactly ONE booth child: never two children dressed alike";

const REPAINT: Record<string, { spec: string; cards?: string }> = {
  // L1
  "l1-the-invitation": { spec: "A wide view of one small EMPTY maker stand in the craft fair hall, paper bunting above, sunlight pouring in, the machine sitting quietly on the bench. Concy floats beside the empty stand, waving hello as if inviting the viewer to start. No people anywhere in the picture. Mood: something good is about to begin" },
  "l1-meet-the-picture-learner": { spec: `The machine on the bench beside a small wooden rack of ready-made cards, three crayon circles and three crayon triangles, each card with a small brown paper name tag tied on that shows only the same drawn shape. ${KID} stands at the bench looking at the rack, curious. Concy floats beside the rack, gesturing toward the cards as if showing them. Mood: pictures with names` },
  "l1-try-your-own-drawing": { spec: `${KID} sits at the bench, seen from the side, drawing a fresh crayon triangle on a blank card. The machine sits a little further along the bench. Concy leans in over the card with a curious, thinking look. Mood: my own drawing, what will it say?` },
  // L2
  "l2-your-examples": { spec: `${KID} sits at the bench pulling a chunky wax crayon out of a tipped-over tin beside a small stack of blank cards. Concy floats beside, delighted, arms empty. Mood: your own drawings are about to become the teaching` },
  "l2-draw-two-and-two": { spec: `Two shallow wooden trays on the bench, each with a small paper name tag tied with string to its front rim: the LEFT tray's tag shows only a drawn CIRCLE, the RIGHT tray's tag shows only a drawn TRIANGLE. ${KID} places a card with a crayon triangle into the RIGHT tray. Concy points at the two name tags. Mood: a drawing and its group, together` },
  "l2-four-and-four-teach": { spec: `Two wooden trays on the bench, the LEFT holding four circle cards and the RIGHT holding four triangle cards. ${KID} stands beside the bench and pushes down a small brass lever fixed to the side of the machine, and its one small round lamp glows warm green. Concy cheers with both tiny arms up. Mood: the moment it is taught` },
  "l2-one-new-drawing": { spec: `Exactly TWO wooden trays at the back of the bench, one of circle cards and one of triangle cards. In front of the machine, one card with a fresh crayon circle lies ALONE on a small wooden test board, apart from the trays. ${KID} leans in to look at it. Concy, at its usual size, hovers over the card holding very still. Mood: a new drawing, kept out of the trays` },
  "l2-first-model": { spec: `The stand with exactly two neat trays of cards, circles and triangles, and the machine's small lamp glowing a soft steady green. ${KID} sits at the bench, proud, both hands resting beside the trays. Concy floats happily above the trays with soft sparkles. Mood: my first taught learner` },
  // L3
  "l3-become-the-tester": { spec: `At the stand, ${GUEST} holds out two NEW cards, a crayon circle and a crayon triangle, to ${KID}, who reaches to take them. A big round magnifying glass lies on the bench. Concy floats nearby, curious, arms empty. Mood: drawings it has never seen` },
  "l3-four-fair-tries": { spec: `${KID} sits at the bench beside an OPEN notebook whose page shows four empty drawn boxes. In front of it lie exactly four cards in a row, each with one orange drawing: a big coloured-in circle, a small coloured-in circle, a coloured-in triangle, and a triangle outline with a small gap in one side. No other drawings on the bench. Concy floats beside the open notebook, pointing at its page. Mood: a careful, fair little test`, cards: TRIS },
  "l3-notebook-truth": { spec: `An OPEN notebook lies on the bench with four small cards tucked into its pages, each with a small drawn tick or cross beside it. ${KID} sits behind it holding the page open, proud. Concy floats beside the notebook, not touching it. No toys or figures with faces anywhere. Mood: an honest notebook` },
  "l3-confusion-card": { spec: `${KID} holds up a card with a crayon triangle pointing DOWN beside the machine. ${ANSWER}, and that answer card shows a crayon CIRCLE. Concy looks at the answer card thoughtfully. Mood: could new teaching pictures help?`, cards: TRIS },
  // L4
  "l4-the-guest-draws-differently": { spec: `At the bench, ${GUEST} turns a card so its crayon triangle points DOWN. Beside it lie two more triangle cards: one pointing sideways, one tall and thin. ${KID} watches, surprised. Concy tilts sideways to look at the point-down triangle. Mood: the same shape, drawn another way`, cards: TRIS },
  "l4-compare": { spec: `${KID} sits at the bench holding a crayon and finishing a drawing of an UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom) on a fresh card; a finished card with a triangle lying on its SIDE (flat edge on the left, one corner on the right) lies beside it. ${GUEST} leans in beside, eager to try them. Concy floats above, excited. Mood: make your own challenge`, cards: TRIS },
  "l4-changed-for-a-reason": { spec: `Three of the visitor's cards lie flat in a row on the bench, each with one orange coloured-in triangle: the first is UPSIDE-DOWN (flat edge along the top, corner at the bottom), the second is upright, the third is tall and thin. ${KID} points at the upside-down one, thinking. Concy floats beside it, wondering. No other drawings on the bench. Mood: did your AI ever see one upside down?`, cards: TRIS },
  "l4-add-with-a-purpose": { spec: `A shallow wooden tray of cards on the bench; every card in the tray shows an UPRIGHT triangle (flat edge along the bottom, one corner at the top). ${KID} adds ONE card that shows an UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom) into that tray. Concy points right at that one new card. Mood: one new kind, added on purpose`, cards: TRIS },
  // L5
  "l5-inspect-before-repair": { spec: `Two trays on the bench: the LEFT tray holds four crayon circle cards and EXACTLY ONE crayon triangle card among them; the RIGHT tray holds only triangle cards. ${KID} points at the one triangle in the circle tray, surprised. Concy points at it too. Mood: one card in the wrong tray` },
  "l5-audit-my-tray": { spec: `${KID} sits at the bench lifting cards one at a time out of a tray of crayon circle cards, looking closely at each; a tray of triangle cards waits beside it. Concy watches closely. Mood: checking every card, one by one` },
  "l5-checked-collection": { spec: `${KID} sits at the bench holding up two small cards side by side that show the very SAME drawing, an UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom) coloured orange: the left card has a small sad-face sticker in its corner, the right card a small happy-face sticker. Behind them one tray holds only circle cards and another only triangle cards. Concy smiles beside them. Mood: before and after, both kept`, cards: TRIS },
  // L6
  "l6-silly-guesses": { spec: `${KID} holds up a card with a neat crayon TRIANGLE beside the machine and laughs. ${ANSWER}, and that answer card shows a crayon CIRCLE. Concy giggles with its eyes OPEN, one tiny arm pointing at the answer card. Mood: a silly guess!` },
  "l6-wobbly-is-ok": { spec: `Two shallow wooden trays, circles on the left and triangles on the right. ${KID} proudly holds up a card whose crayon triangle is clearly WOBBLY: shaky, crooked lines and uneven sides, but still a closed three-sided triangle. Concy gives a happy thumbs up. Mood: wobbly is OK` },
  // L7
  "l7-a-cloud": { spec: `At the stand, ${GUEST} holds up a card with a crayon CLOUD beside the machine. ${ANSWER}, and that answer card shows a crayon CIRCLE. ${KID} stands beside, surprised. Concy stares at the cloud card in surprise, both tiny arms raised. Mood: a cloud?!`, cards: CLOUD },
  "l7-mixed-delivery": { spec: `A small open wooden crate sits on the bench beside the machine, with six paper cards standing up in it in one row so every drawing shows clearly. Each card has ONE thin crayon outline drawing, left to right: a circle, a triangle, a fluffy cloud, a five-pointed star, a heart, and a sixth card torn in half whose drawing is only the left half of a circle outline, a thin open curved line that is clearly unfinished. There are NO other cards anywhere on the bench. Concy floats just above the crate, peeking in, excited. No people. Mood: a delivery has arrived, what is in it?`, cards: "Paper cards show only these crayon drawings: a circle, a triangle, a cloud, a star, a heart, or half a circle, nothing else" },
  "l7-booth-guide-up": { spec: `${KID} stands at the RIGHT side of the stand, seen side-on, reaching up with both hands to pin a large paper poster to the stand wall and smiling proudly at it. The poster is split into two columns by one drawn line. The LEFT column shows a crayon circle and a crayon triangle, each with a small green tick beside it. The RIGHT column shows a crayon cloud and a crayon star, each with a small empty drawn speech bubble beside it. The machine sits on the bench at the LEFT, below the poster. Concy floats beside the poster clapping, proud. No other people in the picture. Mood: my booth guide is up`, cards: "Paper drawings show only a crayon circle, a crayon triangle, a crayon cloud or a crayon star, nothing else" },
  // L7 story slides 2-3: the booth child must be the same boy as slide 1 (cast drift, 2026-10-11)
  "l7-three-answers": { spec: `Two small wooden drawers on the bench, one front showing only a drawn circle, the other only a drawn triangle. ${KID} stands beside them, whole, holding up a small round wooden paddle painted with a simple red no-entry sign: a red ring with one red diagonal line. The machine sits on the bench. Concy points from the drawers to the paddle, delighted. No other children in the foreground. Mood: it has two answers, you have three`, cards: CLOUD },
  "l7-say-neither": { spec: `A card with a crayon CLOUD lies on the bench in front of the machine. ${KID}, face visible, proudly lifts a small round wooden paddle painted with a simple red no-entry sign (a red ring with one red diagonal line) above the cloud card. Concy cheers with both tiny arms up and its eyes open. Mood: you can say Neither!`, cards: CLOUD },
  // older pictures whose child was not the cast's booth boy (in-lesson check, 2026-10-11)
  "l1-studio-begun": { spec: `A small maker stand with the machine on the LEFT end of the bench and ONE card with a crayon circle pinned proudly on the stand wall. ${KID} stands at the RIGHT end of the bench, whole, face visible in three-quarter view, smiling, clearly apart from the machine. Concy twirls above the middle of the bench with a few soft sparkles. Mood: proud, the studio has begun` },
  "l7-signals-need-a-response": { spec: `${KID} sits at the bench, whole, face visible in three-quarter view, drawing an orange crayon circle on a card. Above the LEFT end of the bench, well away from the machine, a soft round window of light opens showing an underwater scene with a fish. Concy floats beside the window, gazing up at it amazed. Mood: a drawing that makes something happen` },
  "l3-hand-it-over": { spec: `Two children sit side by side at the bench. ${KID}, on the LEFT, has turned away from the bench and covers his own eyes with both hands, smiling, playfully not peeking. ${SAM}, on the RIGHT, leans over the bench and draws a fresh crayon circle on a blank card, hidden behind a small upright folded paper screen. The machine sits further back at the left of the bench. Concy floats between the two children holding one tiny arm to its mouth, keeping the secret. Mood: a new drawing you have not seen` },
  "l4-before-test": { spec: `One card on a small wooden test board in front of the machine, showing an orange coloured-in UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom). ${GUEST} stands across the bench, whole, face visible, having just put her card down, waiting to see. ${KID} stands at the bench beside it, whole, face visible, watching the machine and waiting. Concy floats beside the card very still. Mood: the visitor is ready; test first, before changing anything` },
  // L8 (block steps keep the l7- file names)
  "l7-creation-taking-shape": { spec: `${KID} stands at the stand pointing up at two small glowing windows of light hovering above the bench, one showing an underwater scene with a fish, one a starry sky with a rocket. Concy floats between the windows, excited. Mood: choose what your booth will do` },
  "l7-build-response-one": { spec: `${KID} stacks chunky rounded toy-like building blocks in yellow, blue and purple into a short stack on the bench, completely blank, no writing. Above the stack floats a small window of light showing an underwater scene with a fish. Concy cheers nearby, arms empty. No crates or boxes with metal corners anywhere. Mood: building the first rule` },
  "l7-make-both-work": { spec: `Two short stacks of chunky blank toy blocks on the bench. Above one floats a small window of an underwater scene with a fish, above the other a small window of a starry sky with a rocket. ${KID} adds the top block to the second stack. Two cards lie on the bench, one with a crayon circle and one with a crayon triangle. Concy floats between them, delighted. Mood: two drawings, two worlds` },
  "l7-draw-check-discover": { spec: `A finished card with a crayon TRIANGLE lies on the bench. ${KID} presses a big round green tick button beside it. Above the bench a small window of starry sky shows a rocket blasting off. Concy cheers. Mood: you checked it, and it moved` },
  "l8-first-you-check": { spec: `A card with a crayon CIRCLE lies on the bench. ${KID} presses the EDGE of a big round green button with one fingertip; the top of the button shows a large, clear white tick mark with both strokes fully visible, not covered by the finger. Just above the bench a soft round window of light is opening, showing an underwater scene with a fish swimming forward. Concy floats to the side of the window, not in front of it, pointing from the button up to the window, excited. Mood: first you check, then it moves` },
  "l8-catch-a-wrong-guess": { spec: `A card with a crayon CLOUD drawing lies on the bench. ${ANSWER}, and that answer card shows a crayon CIRCLE. ${KID} holds up a small round wooden paddle painted with a big red X. Above the bench a round window of light stays dark and closed. Concy gives a proud thumbs up. Mood: a wrong guess caught, nothing moves`, cards: CLOUD },
  "l8-fresh-hand-fresh-test": { spec: `${SAM} sits at the booth drawing a bold, wobbly crayon circle on a card in their own way. ${KID} stands beside, watching with interest. The machine sits on the bench. Concy floats small, off to one side. Mood: a friend draws in their own way` },
  "l8-let-another-person-try": { spec: `${SAM} sits at the booth drawing a crayon triangle; two finished cards lie beside Sam. ${KID} stands nearby with both hands clasped behind their back, watching, not helping. Concy floats beside ${"the booth child"} with one tiny arm to its mouth. Mood: watch, do not help their hand` },
  // L9
  "l9-star-one-for-the-expo": { spec: `A small cork board on the bench with five of Sam's paper cards pinned in a row, each a crayon circle or triangle drawn in a different, imperfect way; one is a wobbly orange circle left open at the top. ${KID} presses a big shiny gold star sticker ONTO that wobbly orange circle card, so the sticker overlaps its corner. There are no star-shaped holes or cut-outs. The machine sits on the bench beside the board. Concy floats nearby, smiling, arms empty. Mood: pick the best one to show the guests` },
};

const NEW_BEATS: Beat[] = [
  B("l1", "three-new-drawings", `${KID} sits at the bench looking closely at exactly THREE new cards laid in a row in front of the machine: a crayon circle, a crayon triangle and another circle drawn a new way, holding a big round magnifying glass. Concy floats beside the row. Mood: you are the checker`, undefined, true),
  B("l1", "guess-goes-wrong", `${KID} holds up a card with a crayon TRIANGLE beside the machine. ${ANSWER}, and that answer card shows a crayon CIRCLE. The child looks from the card to the answer, comparing. Concy tilts its head, puzzled. Only the booth child is at this stand and there is no other machine anywhere. Mood: it guesses, you check`, undefined, true),
  B("l9", "expo-next", `Expo day in the bright hall: ${KID} stands at their own stand pointing at a poster where one card with a gold star is pinned, while ${SAM} and ${GUEST} look on, interested. The machine sits on the bench. Concy floats small above the stand. Mood: next, show and explain at the Expo`, undefined, true),
  // story decks and thumbnails (were hands-only, off-model machines, screens showing pictures)
  { ...B("l2", "deck-3", `${KID} ties a small brown paper name tag, showing only a drawn triangle, to a card with a crayon triangle. The machine sits behind on the bench. Concy watches closely. Mood: a picture needs its name, too`, undefined, true), out: "l2-3" },
  { ...B("l2", "deck-5", `${KID} sits at the bench sorting cards into EXACTLY two trays, crayon circles into one and crayon triangles into the other, checking each card. The machine waits beside, its own small lamp dark. Concy points helpfully at a tray. Mood: make and check your teaching cards`, undefined, true), out: "l2-5" },
  { ...B("l3", "deck-1", `${KID} holds up a card with a fresh crayon circle toward the machine, whose screen is plain and blank; ${GUEST} stands beside holding more new cards. Concy floats nearby, curious. Mood: test it with new drawings`, undefined, true), out: "l3-1" },
  { ...B("l3", "deck-4", `${KID} sits at the bench writing in an open notebook with a pencil; a card with a crayon triangle is pinned to the page. Concy peeks over the notebook, curious. Mood: write down what really happens`, undefined, true), out: "l3-4" },
  { ...B("l3", "deck-5", `${GUEST} draws a fresh crayon circle on a blank card at the bench while ${KID} watches. The machine waits with a blank screen. Concy wonders above them. Mood: can your AI name a fresh drawing?`, undefined, true), out: "l3-5" },
  { ...B("l4", "deck-1", `${KID} and ${GUEST} stand at the bench, giggling, holding up a card with a crayon triangle pointing DOWN toward the machine. Concy giggles too. Mood: trick it!`, TRIS, true), out: "l4-1" },
  { ...B("l4", "deck-3", `${KID} holds a card showing an orange coloured-in UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom) in front of the machine, whose screen is plain and blank. Every poster on the walls is blank. Concy floats beside, wondering, one tiny arm to its chin. Mood: what might it call this?`, TRIS, true), out: "l4-3" },
  { ...B("l4", "deck-5", `${KID} holds up a card showing an UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom) coloured pink, toward the machine again; beside it on the bench lies an earlier card with the very SAME pink upside-down triangle. No marks drawn on the bench. Concy watches, curious. Mood: test it again, the same picture`, TRIS, true), out: "l4-5" },
  { ...B("l5", "deck-1", `${KID} proudly holds up one new card showing an UPSIDE-DOWN triangle (flat edge along the top, one corner at the bottom), beside a tray of cards that each show an UPRIGHT triangle (flat edge along the bottom, one corner at the top). Plain wooden table corners. Concy cheers. Mood: fix it with a new kind`, TRIS, true), out: "l5-1" },
];

/* ── the six world backgrounds (no Concy, no machine, no people) ──────────── */

type World = { id: string; spec: string };
const WORLDS: World[] = [
  { id: "ocean", spec: "An underwater scene: soft blue water with light rays from above, a sandy floor with coral and shells along the bottom edge and sides" },
  { id: "space", spec: "Outer space: a deep blue-violet sky with soft stars, a ringed planet in one top corner, a grey moon surface along the bottom edge" },
  { id: "garden", spec: "A sunny flower garden: green grass along the bottom, tall flowers and a little white picket fence at the sides, a bright sky" },
  { id: "castle", spec: "A friendly storybook castle on a gentle hill in the middle distance, a green meadow along the bottom, a warm peach sunset sky" },
  { id: "jungle", spec: "A lush jungle clearing: big green leaves and palm trunks framing the sides, soft sunbeams, a mossy floor along the bottom" },
  { id: "snow", spec: "A snowy valley: soft white hills, pine trees at the sides, gentle falling snow, no snowman" },
];
const WORLD_RULES =
  "A background for a children's animation, 16:9, cinematic 3D storybook, Pixar-like soft rendering, bright cheerful colour, " +
  "made for 6-8 year olds, rendered as soft rounded 3D like an animated film, never a flat 2D painting. Keep the CENTRE of the picture open and uncluttered, because an animated character will appear there. " +
  "No characters, no animals, no people, no text, no letters, no logos, no watermark";

/* ── paths ───────────────────────────────────────────────────────────────── */

const beatBase = (b: Beat) => b.out ?? `${b.lesson}-${b.step}`;
const beatDir = (b: Beat) => (b.out ? join(BEAT_DIR, "..") : BEAT_DIR);
const beatJpg = (b: Beat) => join(beatDir(b), `${beatBase(b)}.jpg`);
const beatPng = (b: Beat) => join(beatDir(b), `${beatBase(b)}.png`);
const beatWebp = (b: Beat) => join(beatDir(b), `${beatBase(b)}.webp`);
export const beatPublic = (b: Beat) => (b.out ? `/tiny/doodle/${b.out}.jpg` : `/tiny/doodle/beats/${beatBase(b)}.jpg`);
const worldPng = (w: World) => join(WORLD_DIR, `${w.id}.png`);
const worldWebp = (w: World) => join(WORLD_DIR, `${w.id}.webp`);

const beatPrompt = (b: Beat) => b.realKids
  ? `${CONCY}. ${REFS_KIDS}. ${REFS_MACHINE(3)}. New scene: ${b.spec}. ${STUDIO_UNNAMED}. ${DEVICE}. ${MACHINE}. No cable is plugged into the machine. ${REAL_KIDS}. ${STYLE_REAL_KIDS} ${b.cards ?? CARDS_SHAPES}. ${HARD}.`
  : `${CONCY}. New scene: ${b.spec}. ${STUDIO}. ${DEVICE}. ${MACHINE}. Nothing stands on top of the machine and no cable is plugged into it. ${CHILD}. ${STYLE} ${b.cards ?? CARDS_SHAPES}.`;
const worldPrompt = (w: World) => `${w.spec}. ${WORLD_RULES}.`;

/* ── generate ────────────────────────────────────────────────────────────── */

async function run(endpoint: string, input: Record<string, unknown>, out: string) {
  const r = (await fal.subscribe(endpoint, { input: { ...input, num_images: 1, output_format: "png", aspect_ratio: "16:9" } })) as { data?: { images?: { url: string }[] } };
  const url = r.data?.images?.[0]?.url;
  if (!url) throw new Error("no image returned");
  await writeFile(out, Buffer.from(await (await fetch(url)).arrayBuffer()));
}

function tryRun(cmd: string, args: string[]) { try { execFileSync(cmd, args, { stdio: "pipe" }); return true; } catch { return false; } }
const toJpeg = (src: string, dst: string) => tryRun("sips", ["-Z", String(MAX_W), "-s", "format", "jpeg", "-s", "formatOptions", String(JPEG_Q), src, "--out", dst]);
const toWebp = (src: string, dst: string) =>
  tryRun("python3", ["-c", `import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGB")\nw, h = im.size\ns = min(1, ${MAX_W} / max(w, h))\nif s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)\nim.save(sys.argv[2], "WEBP", quality=${WEBP_Q}, method=6)`, src, dst]);
const kb = (p: string) => Math.round(statSync(p).size / 1024);

const ALL_BEATS: Beat[] = [
  ...BEATS.map((b) => (REPAINT[beatBase(b)] ? { ...b, ...REPAINT[beatBase(b)], realKids: true } : b)),
  ...NEW_BEATS,
];
for (const k of Object.keys(REPAINT)) if (!BEATS.some((b) => beatBase(b) === k)) throw new Error(`repaint for unknown beat ${k}`);

async function main() {
  const beats = ONLY === "worlds" ? [] : ONLY ? ALL_BEATS.filter((b) => b.lesson === ONLY) : ALL_BEATS;
  const worlds = !ONLY || ONLY === "worlds" ? WORLDS : [];
  const todoB = beats.filter((b) => !existsSync(beatJpg(b)));
  const todoW = worlds.filter((w) => !existsSync(worldWebp(w)));
  console.log(`Teach the Machine in-lesson art: ${beats.length} beat(s), ${worlds.length} world(s); ${todoB.length + todoW.length} to make`);
  if (DRY) {
    for (const b of beats) console.log(`  ${beatPublic(b)}${existsSync(beatJpg(b)) ? "  (on disk)" : ""}\n      ${b.spec.slice(0, 110)}…`);
    for (const w of worlds) console.log(`  /tiny/doodle/worlds/${w.id}.webp${existsSync(worldWebp(w)) ? "  (on disk)" : ""}`);
    console.log("\nDry run: no key used, nothing spent.");
    return;
  }
  const key = resolveFalKey();
  if (!key) { console.error("No usable FAL_KEY (api/.env or FAL_KEY=…)."); process.exit(1); }
  fal.config({ credentials: key });
  await mkdir(BEAT_DIR, { recursive: true });
  await mkdir(WORLD_DIR, { recursive: true });
  const up = (f: string) => fal.storage.upload(new Blob([readFileSync(f)], { type: "image/jpeg" }));
  const concy = todoB.length ? await up(CONCY_REF) : "";
  const cast = todoB.some((b) => b.realKids) ? await up(CAST_REF) : "";
  const machine = todoB.some((b) => b.realKids) ? await up(MACHINE_REF) : "";

  const failed: string[] = [];
  for (const b of beats) {
    try {
      // a .png already on disk (e.g. an approved style-test frame) is used as is
      if (!existsSync(beatJpg(b)) && !existsSync(beatPng(b))) { console.log(`[gen] ${beatBase(b)}`); await run(EDIT, { prompt: beatPrompt(b), image_urls: b.realKids ? [concy, cast, machine] : [concy] }, beatPng(b)); }
      if (existsSync(beatPng(b))) { if (!toJpeg(beatPng(b), beatJpg(b))) throw new Error("jpeg conversion failed"); unlinkSync(beatPng(b)); }
      if (!existsSync(beatWebp(b)) && !toWebp(beatJpg(b), beatWebp(b))) throw new Error("webp conversion failed (pip3 install pillow)");
      console.log(`      ${beatBase(b)}: jpg ${kb(beatJpg(b))} KB, webp ${kb(beatWebp(b))} KB`);
    } catch (e) { failed.push(beatBase(b)); console.error(`  ! ${beatBase(b)}: ${(e as Error).message}`); }
  }
  for (const w of worlds) {
    try {
      if (!existsSync(worldWebp(w))) {
        if (!existsSync(worldPng(w))) { console.log(`[gen] world ${w.id}`); await run(PLAIN, { prompt: worldPrompt(w) }, worldPng(w)); }
        if (!toWebp(worldPng(w), worldWebp(w))) throw new Error("webp conversion failed (pip3 install pillow)");
        unlinkSync(worldPng(w));
      }
      console.log(`      world ${w.id}: webp ${kb(worldWebp(w))} KB`);
    } catch (e) { failed.push(`world ${w.id}`); console.error(`  ! world ${w.id}: ${(e as Error).message}`); }
  }
  if (failed.length) { console.log(`\nFAILED: ${failed.join(", ")}`); process.exit(1); }
  console.log("\nAll done.");
}

main().catch((e) => { console.error(e); process.exit(1); });
