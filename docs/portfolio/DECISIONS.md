# Portfolio: decision log

Every decision about the portfolio and the learner record, newest last. Each entry says
who decided, what, why, and what it rules out. The plan that builds on these is
[`PLAN.md`](PLAN.md). Claims about today's code cite `file:line` on prod `3adc1b8`.

Format: **Decided** (closed, build on it) · **Open** (do not build) · **Objection**
(a recorded disagreement that the owner has not yet ruled on).

---

## 2026-10-22, discussion 1 (Suneet + Claude)

### Starting point
- Suneet: the current portfolio "publishes every single project". Checked: it does not
  publish anything. `/portfolio` lists every project opened, merged from server and local
  state, with no share, download or print (`client/src/pages/PortfolioPage.tsx:9-20`,
  `BACKLOG.md` "Portfolio page"). It also shows dollars spent, which is a teacher-account
  number, not something for a child (`PortfolioPage.tsx:92`).
- The real problem: it is a list of everything opened, not a showcase of chosen work.

### P-1 · Decided · Submit, review, publish
A child submits a finished build to the teacher. The teacher reviews it and either
approves or sends it back. Only approved work appears publicly. (Suneet)

### P-2 · Decided · The public page is a showcase, shaped like a profile
An open link to one page, a "wall" of the child's approved projects, laid out like a
personal profile page. (Suneet)
- Copy from profile pages: a header, pinned pieces, a wall, a page per piece.
- Leave out: activity or streak graphs, likes, followers, comments, search, a directory
  of profiles. Reason: social comparison and streak pressure on 6–8-year-olds. (Claude,
  not yet objected to.)

### P-3 · Decided · No real full name in the URL
Suneet's example `classlab/portfolio/suneetjagdev` used a full name. Claude objected:
a public page tied to a child's full name can be found and scraped and stays linked to
them. `BACKLOG.md` already lists "no real names" as a must for this feature. Direction
agreed in discussion: a handle, no surname, `noindex`, takedown at any time.
- **Note:** the existing profile handle is **seeded from the roster name**
  (`client/src/store.ts:732-733`), so it is often the child's real name. It cannot be
  reused as the public handle as-is.

### P-4 · Decided · Progress storage stays as it is
Claude's review of progress handling: one blob per (student, lesson), saved whole on
every change (`client/src/store.ts:2447-2458`, `api/_routes/play.routes.ts:266`), merged on
load by rules copied three times (`store.ts:1898`, `:1948`, `:2110`). Verdict: harder to
work on than it should be, but no rewrite. Suneet: current work is sufficient for today.

### P-5 · Decided · A portfolio entry is a frozen copy
The live lesson keeps changing after submission, so a submission copies exactly what the
teacher reviewed. The live progress system is not read by the public page. (Claude,
accepted into the plan.)

### P-6 · Decided · Reset becomes a new attempt, limited per lesson
Suneet. The old attempt is kept, not erased; completion means "finished at least once".
- **Correction recorded:** students cannot reset today; reset is hidden for student
  sessions because it would re-grant usage budgets
  (`client/src/components/settings/SettingsModal.tsx:260-263`). The new attempt therefore
  must not restore AI spend, credits, per-task attempt counts or concepts earned.
- Open: how many attempts, and whether a teacher can grant more (PLAN Q3).

### P-7 · Decided (deferred) · Teacher dashboard shows only the active lesson
Suneet: not a blocker, because the teacher is in the room and guides children to the
right lesson.
- **Objection (Claude):** that answers children opening the wrong lesson; the gap is the
  teacher not *seeing* a child still on the old lesson (`api/_routes/rooms.routes.ts:99`,
  `:240`). Recorded, not acted on.

### P-8 · Decided · Fix the "completed lessons" count
It counts unlocked lessons, not finished ones (`api/_routes/rooms.routes.ts:89-93`). Show
opened and finished separately. (Suneet)

### P-9 · Decided (deferred) · Two devices overwriting each other
Wait for when home practice becomes a supported feature. (Suneet)

### P-10 · Decided · Work survives the room
Archiving a room locks every child out (`api/_utils/playAuth.ts:81`); deleting a teacher
cascades to rooms, students and progress (`api/migrations/001_classroom.sql:20,29,42,52`).
Archive becomes read-only access; published work blocks deletion; deletion on request
becomes an explicit, audited action. (Claude proposed, Suneet accepted.)

### P-11 · Decided · Plan these alongside the portfolio
The attempt, archive and count work is planned together with the portfolio, not as
separate projects. (Suneet)

### P-12 · Decided · Public visibility is a setting in the student dashboard
Suneet: the student dashboard's settings get an option for whether the portfolio is
publicly visible.
- **Objection (Claude):** a toggle a 6-year-old can flip makes their page public with no
  adult involved, which breaks "nothing public without an adult approving" (P-3,
  `BACKLOG.md` child-safety line). Proposed amendment: the child's switch can always turn
  the page **private** at once; turning it **public** asks a grown-up (parent or teacher)
  to confirm. Pending Suneet's ruling. The design shows both states so the choice can be
  made on the mockup.

### P-13 · Decided · Design first
Layout, UX and UI of the portfolio come before any build, and are the most important
part. (Suneet)

### Still open
PLAN.md §8: Q1 card wording · Q3 attempt limit · Q4 what can be published in v1 · Q5
profile per room vs lasting · Q6 who approves. Q2 is replaced by P-12.

---

## 2026-10-22, design pass 1 (Claude, for review)

First layout mockup: https://claude.ai/artifact/BDntZw5ubtwwp8j4KVxtdr (private canvas,
six screens). Nothing below is decided until Suneet reviews it.

**Proposed design rules** (each one is the reasoning behind a screen):
- **Two looks on purpose.** The public page is a warm, light "showcase" look so a parent
  on a phone sees an exhibition. The in-app screens (submit, my wall, review) use the
  app's own dark theme (`client/src/index.css:25-43`), so the child never feels they
  have left ClassLab.
- **The phone is the main public screen**, because the link reaches family through
  messaging apps. Desktop is the bigger version of the same order: header, favourites,
  wall, ideas used.
- **Each piece has a page you can run, not just a picture**, and a "how I built it"
  snapshot of the blocks. That is what separates this from a photo gallery.
- **The child's own words come first** ("I made…"), with sentence starters for children
  who cannot yet write a full line.
- **Statuses the child can read:** Not sent yet · Waiting for my teacher · My teacher
  sent a note · On my wall.
- **The teacher approves the exact frozen copy** and can add a note that appears on the
  wall. The teacher also sees whether the child's wall is private or public before
  approving.
- **The visibility setting is drawn both ways** (P-12): a Tweaks switch on the "My wall"
  screen flips between A (the child's switch alone) and B (going public waits for a
  grown-up; going private is instant), so the choice can be made on the screen.
- **Wall name is picked from generated animal + colour names**, never typed, so a real
  name cannot get into the URL (P-3).

## 2026-10-22, design pass 2 (after Suneet: "not following the app's design system")

Pass 1 was wrong: it used an invented look (cream, Fredoka) and put the in-app
screens in the dark theme, but the app's default theme is light
(`client/src/App.tsx:50`, `theme ?? "light"`). Pass 1's "two looks on purpose" rule is
withdrawn.

Pass 2 was rebuilt from screenshots of the real app (rendered locally with every network
call stubbed) and from the real tokens:
- **Kid-facing screens** (public wall, piece page, "My wall") use the approved Projects
  page language (`client/src/pages/projectsDesign.css`): deep-indigo ground with the
  lab-bench backdrop, glassy cards with 16:9 lesson art, uppercase kicker pills, status
  pills, mauve→pink active pills, pink→gold "Play" buttons. In-app, it sits under the
  real white TopNav with "Portfolio" as the active pill.
- **Send to my teacher** extends the existing "You did it!" card
  (`client/src/components/profile/ProjectCompletionCelebration.tsx:133-240`), which today
  says "…is now in your portfolio." That line is where submission replaces auto-adding.
- **Teacher review** is a tab on the existing room page in the light Catppuccin Latte
  look (`client/src/index.css:81-99`, `.card` / `.btn` components): the same cards,
  uppercase status dots and gradient "Enter room →" style as Rooms and room detail.
- Real assets: the avatar sprite, the logo and the lessons' own thumbnails.

## 2026-10-22, critique of pass 2 + three directions (Claude, for review)

Suneet was not convinced by pass 2 and asked for a holistic critique plus better options.
Pass 2 was rendered locally and reviewed. Main problems found:
- **The covers are ClassLab's stock lesson art, not the child's work.** Every child who
  finishes Robo gets the same card, so a wall reads like the catalogue. The app already
  prefers the child's own creation for the finale
  (`client/src/components/profile/ProjectCompletionCelebration.tsx:101-121`).
- **It copies the Projects page's layout, not only its style**, so a portfolio looks like
  a shop of lessons.
- No single memorable moment; filler chips ("6 things I made", "Making since…"), the
  favourites repeated in the wall, an "Ideas I've used" strip nobody reads.
- Child screens and the parents' page share one look, though they serve different
  people (a child collecting vs a parent admiring).

Reference research (agent report, sources checked 2026-10-22): Seesaw / ClassDojo
approval with **Send Back**, Tynker's frozen showcase snapshot, Book Creator's private
link + QR + one-tap unpublish, Artsonia's kids' art museum with screen names, ScratchJr's
adult gate on sharing, itch.io's play-on-the-page.

Three phone-first directions added on the canvas page "Directions to pick from":
- **A · Gallery opening**: the parents' page as an exhibition, one framed piece per
  screen with a museum placard and a "Teacher's pick" ribbon.
- **B · Card collection**: the child's page as a binder of cards per module, earned
  cards foil-framed, the pending one striped, future lessons as empty silhouettes.
- **C · Maker's sketchbook**: dotted paper, taped photos, the child's words in
  handwriting, the blocks on a sticky note.
Recommendation (pending): A for the public page, B for the child's own in-app wall.

## 2026-10-22, P-14 · Decided · Pass 2 is the base; directions A/B/C dropped

Suneet: "I don't like either. The previous one had more potential." The three
directions stay on the canvas for the record but are not pursued.

Pass 3 (canvas page "Pass 3 (newest)", public desktop page only so far) keeps pass 2's
look and fixes the critique underneath it:
- **Each card shows what the child made**, by lesson type: their route drawn over the
  maze, their own drawings with what the AI guessed, their answers (½ ¼ ¼, 3+7…) over
  the lesson scene, their comic itself. Stock art alone is no longer a cover.
- **One big favourite** at the top instead of three equal cards, so the page opens on
  the child's best piece.
- **The child's words lead each card**, the lesson name comes second.
- Filler removed: count chips, the repeated favourites row, "Ideas I've used".
- Greeting in the child's voice: "Hi, I'm Brave Otter!"
Open: whether each lesson type can actually capture these outputs (the route, the
drawings, the answers). Only the comic and painted-rocket outputs are confirmed to exist
today (`ProjectCompletionCelebration.tsx:101-121`).

## 2026-10-22, pass 3: the full screen set (Claude, for review)

Suneet: "carry pass 3 to the other screens, and design all required screens." Canvas
page "Pass 3 (newest)" now holds 18 screens, each rendered locally and checked:

- **Public (anyone with the link):** P1 wall desktop · P2 wall phone · P3 piece desktop ·
  P4 piece phone · P5 "this wall is private" (also shown for a taken-down piece, so the
  link reveals nothing) · P6 WhatsApp link preview image (1200×630).
- **The child:** C1 send to my teacher (inside the existing "You did it!" card) · C2 "my
  teacher said yes" · C3 my wall (statuses, one favourite, visibility switch with the
  A/B tweak, wall name, link + QR) · C4 teacher's note (fix this try, or start a new one)
  · C5 start a new try (3 tries, what is kept) · C6 pick a wall name (rolled, never typed)
  · C7 empty wall · C8 class has ended, read-only (PLAN C1).
- **Grown-ups:** G1 teacher work-to-check tab (the child's output, their blocks, note,
  teacher's pick) · G2 teacher on-walls tab (take down) · G3 classroom card with the honest
  count (PLAN A) and a "to check" badge · G4 parent says yes to sharing (only if P-12 goes
  to option B).

Design rules applied across the set:
- **First person on public pages** ("My route", "How I built it", "From my teacher"), so
  the product never guesses a child's gender.
- **One favourite**, not three: it is the big piece at the top of the wall.
- **"Send back" keeps the same try** (fix and resend); a **new try** is a separate,
  limited choice. Neither removes anything already on the wall.
- **The child's output leads every card**; lesson art alone is never a cover.

Still open: P-12 A vs B (G4 exists only for B) · PLAN Q1 card wording · Q3 try limit
(drawn as 3) · Q4 what can be published in v1 · Q5 · Q6 · and what each lesson type can
actually capture as output.

## 2026-10-23, decisions on the open questions (Suneet)

### P-15 · Decided · Visibility is option B
Going public waits for a grown-up (parent) to say yes; going private is instant. This
resolves the P-12 objection. Screen G4 (parent says yes) is part of the flow.

### P-16 · Decided · 3 tries per final piece
A child gets 3 tries in total (PLAN Q3). Whether a teacher can grant more is not decided.

### P-17 · Decided · Final pieces only, and only the latest approved version
Only each module's final piece can be submitted and published (PLAN Q4). The wall shows
one piece per module: the latest version the teacher approved. Earlier tries are kept
for the teacher but never shown on the wall.

### P-18 · Decided · Completion is a separate metric
Finishing lessons is progress, not a portfolio piece. Progress shows as a bar (the
child's own My wall, the teacher's classroom card) and never on the public page.

**Effect on the static pass-3 screens:** P1/P2 ("Everything I've made"), C3 (six pieces
from single lessons) and the Submit step on ordinary lessons predate P-17. The
interactive prototype (canvas page "Prototype") follows P-15 to P-18 and supersedes them
where they differ.

## 2026-10-23, interactive prototype (Claude, for testing)

Canvas page "Prototype (play it)", one artboard (`Proto.dc.html`) with shared state and
a role switcher: Child (iPad) · Teacher (laptop) · Parent (phone) · Someone with the
link (phone). Follows P-15 to P-18. A checklist panel tracks the 7-step happy path and
says what to do next; "Also try" lists the side paths.

Paths that work end to end (checked in a headless browser, 0 script errors):
- Happy path: finish the final lesson → send → teacher approves (note, ⭐) → child sees
  "It's on your wall!" → child turns sharing on → parent message → parent says yes →
  open the link → watch it run. All 7 checklist steps tick.
- Send back: an empty note is refused ("Write what Aarav should fix") → child reads the
  note → fix the same try and resend, or start a new try (try counter, 3 in all).
- Teacher takes a piece down → it leaves the public page; child sees "Taken down".
- Parent turns sharing off → the link shows "This wall is private right now".
- Completion is shown as a progress bar per module; Maths shows a locked final piece.

Known prototype shortcuts (not product decisions): one child (Aarav) and one teacher;
the Teach the Machine piece is pre-approved; the parent's message is a mock inbox, not a
real SMS/WhatsApp; the route is a drawn mock, not real lesson output.

---

## Reset model (Suneet, 2026-10-29)

### P-19 · Decided · The portfolio is the child's evolving site
The child's own portfolio website, like a developer's best projects. The teacher
marks a piece ready, and a grown-up approves it on the parent link; only then is it
public. **Supersedes P-15's G4 phone message, P-16 (no try limit now), the paper slip
(D4, D22, D23) and the frozen try (D17).** P-17 stands: one piece per paid module,
its capstone. SYNC `33375bfc`, `ab53fd81`; delta in `SPEC-v3-portfolio-delta.md`.

### P-20 · Decided · Coding demos go on the wall too
Every coding demo lesson (never maths) is a wall piece, for the new family to see
what the child built in the trial. A lesson says so in its own file
(`portfolio.role`: `demo` or `capstone`); nothing is inferred from position
(PIECE-CONTRACT.md).

### P-21 · Decided · The parent link is a bearer code (D-new-1)
Whoever holds the parent link can approve. Kept that way, with no second factor.
Mitigations: the code is stored only as a hash, never reaches a child's device, can be
remade by the teacher (the old one stops working), and the parent page shows the
child's first name so a wrong link is noticed.

### P-22 · Decided · The teacher copies the parent link (D-new-2)
From the Walls tab, into whatever message the school already uses. No printed card,
no ClassLab email or SMS in v1.

### P-23 · Decided · The parent approves every version (D-new-3)
A new or changed piece goes teacher → parent again; the old version stays up until
the parent approves the new one. Hiding is instant, and showing the same version again
needs no new approval.

### P-24 · Decided · Demo pieces live with their room (D-new-4)
A demo piece stays on that room's wall and comes down when the room is deleted or
archived. It does not move to the child's paid wall (no cross-room identity in v1).

### P-25 · Decided · The planner piece is its frozen code, not a screenshot
Suneet, 2026-10-29, replacing the PIECE-CONTRACT plan of "a screenshot taken in the
child's browser at send, never the live app". Why: a browser-made image is bytes the
child's device uploads, so the server cannot check it. It would also show tasks typed
into the app, which only live in that browser and never pass the name check.

The server freezes the three files it already holds. The wall shows a still, and a
**Try it** button runs the app in a locked frame: no network, no storage kept, no
leaving the page. Visitors' typing is gone when they leave.

### P-26 · Decided · Real server: normalized tables, the TS engine decides, one atomic save
Suneet, 2026-10-29 ("use both recommendations"). Every portfolio write touches one
child only: send, review, parent approve, hide, report, stop sharing.

Storage is normalized tables: walls, pieces, versions and reports. The database
constraints are a backstop: one live and one pending version per piece, a unique wall
name per class, and a unique link. The tested TypeScript engine applies the rules. One
SQL function saves that child's changed rows in a single transaction, and refuses if
the rows changed since they were read.

This replaces SPEC §8.3's one-SQL-function-per-action sketch, so each rule is written
once. **Parked** until the local showcase milestone. It does not authorise applying a
migration, pushing to staging or deploying. The migration number is assigned when the
draft is applied: 025 and 026 are reserved by the live-AI layer, and 027 by PR-S.

### P-27 · Decided · The API gets a generated copy of the engine, with a drift check
Suneet, 2026-10-29. The API has never loaded client code at runtime, and the
2026-08-08 outage was a missing `.js` in exactly that kind of import.

A script copies the pure engine and an extract of the marked lessons into `api/`
with strict `.js` imports. A `--check` in `validate:lessons` fails when the copy
drifts. The api stays self-contained, and the existing ESM guard covers it. Parked
with P-26.

### P-28 · Decided · Every wall piece has a picture and a moving moment
Suneet, 2026-10-29: a text-only card is not acceptable. Every card shows a picture, and
a moving moment drawn from the child's own work, each with a pause control (WCAG 2.2.2):

| Kind | Picture | Moving moment |
|---|---|---|
| maze-run (Robo, Tiny) | the level's real board, sprites and art | the robot runs the child's **saved program** on it, replayed by MazeStage's own rules at freeze; Watch any level; no saved program means the board still, never a guessed path |
| game-run (World Cup, archery) | the lesson's art (`portfolio.art`) | the win moment: a ball into the net, then the trophy, or an arrow into the target. **Not a shot replay:** the stages don't save shots (Suneet chose this for now) |
| python-output | the lesson's art | what the program really printed, printing line by line |
| comic | the comic page | a reading tour: each panel of the 2x2 page, then the page |
| web-app | the app in a phone, as a still | **on a tap** ("Play demo"): a short demo of the child's own app (typed tasks added by their code), in the locked frame; "Stop demo" gives the still |
| sheet (Grades 6-8 capstones; no lesson art exists) | a drawn helper-bot card, headed by the child's first visible line | the lines write in; the bot blinks and its signal pulses |

The planner's code runs only on a tap, "Play demo" or "Try it", never on view (Suneet,
2026-10-29, replacing a first version that played on view). The locked frame holds
either way: no network, no leaving the frame, nothing kept. The browser test proves an
untapped tampered app never runs, and that a tapped one is stopped. The endless-loop
residual stays on tap only.


### P-29 · Decided · Home leads with the lesson the teacher just opened (QA3-05)
Suneet, 2026-10-29, relayed by layout (SYNC `670bbdec`). When the teacher opens a new
lesson, the child's home leads with it. A lesson already in progress stays reachable,
but it is not the main action. Owner: layout (StudentHomePage, studentHome.ts).

### P-30 · Decided · Every paid child sees Portfolio, with a real empty state (QA3-07; reverses D14)
Suneet, 2026-10-29. Layout shows the nav item to every paid child, always. Portfolio
owns the empty state on `/portfolio` (built, `MyPortfolioPage` `WallIntro`). It says:
- what the wall holds;
- the three steps: finish, the teacher checks, a grown-up says yes;
- which project will be the first piece: its title, and the module it ends, or the
  lesson to finish;
- that the teacher opens it.

It reads well with no pieces at all, and with only locked capstones.

### P-31 · Decided · `/rooms` stays as it is (QA3-11)
Suneet, 2026-10-29. It still opens on the Demo Room tab. No change.

### P-32 · Decided · Mock art for Build an AI Agent (QA2-04, QA3-02)
Suneet, 2026-10-29. Layout adds a cover and ten lesson pictures, clearly marked as mock
("mock art"), wired through the lessons' `thumbnail` and the manifest `art`. They are
listed in the limitations, and PROD-DELTA marks them revert-or-replace before any
production PR.

### P-33 · Decided · Match the CodeAI Studio design exactly, restore everything
Suneet, 2026-10-29 (relayed by layout, SYNC `455032e1`). This reverses every SPEC v2
decision that removed sheet elements from the paid home and module pages: D10, D12 and
D13 (stars, minutes, Sort, class numbers, rings, locked module cards), the track grid,
UP NEXT and Preview, "products shipped", the chips and the rail. Where the sheet needs
data that doesn't exist, the value is a labelled demo value, never a silent fake. Owner:
layout (`/home`, `/modules/:id`, chrome).

For the portfolio, Suneet's matching ask is to match the **portfolio prototype**
(`docs/portfolio/design/screenshots/`) where no later decision dropped an element:
- the module cards with progress;
- the avatar header;
- the wall name with "Roll a new one";
- picture-first cards;
- the "It's on your wall!" moment.

The share switch, the three tries and the parent-message flow stay dropped (the reset,
P-19 to P-24).

### P-34 · Decided · My favourite is back; Teacher's pick stays out
Suneet, 2026-10-29. This partly reverses D16:
- The child can make one piece on their wall their **favourite**. It shows first, full
  width, with a "My favourite" tag on the public wall.
- The teacher's **"Teacher's pick" ⭐ stays out**.
- Built in `engine.ts` `setFavourite` and the demo route
  `POST /api/play/portfolio/favourite`.
- PR-6 adds `favourite_project_id` (nullable) to the walls table.

### P-35 · Decided · Nav sets: the child's four; teachers add Rooms and What's New
Suneet, 2026-10-29 (layout, SYNC `4c1a397b`).
- **Students:** Projects, Library, Concepts and Portfolio.
- **Teachers:** the same four, plus Rooms and What's New.

This brings back the teacher's Portfolio item and supersedes D15's nav removal.
`/portfolio` still sends a teacher to Rooms (`App.tsx:170`). A child's wall is never
reachable by a teacher, which `portfolio-demo-ui` checks. Owner: layout (TopNav).
