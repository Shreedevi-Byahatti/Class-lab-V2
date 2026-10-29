# Portfolio design files

Source: the private design canvas https://claude.ai/artifact/BDntZw5ubtwwp8j4KVxtdr
(owner Suneet), exported 2026-10-29 from version `1793073566-d7d5`. Decisions are
in [../DECISIONS.md](../DECISIONS.md); the critique is in
[../../student-home-portfolio/REVIEW-portfolio.md](../../student-home-portfolio/REVIEW-portfolio.md).

## What is here

- `screenshots/`: 22 WebP screenshots, 1440 × 900, one per prototype state, so
  nobody has to run the canvas. They were captured by playing the prototype end
  to end in a headless browser (0 script errors).
  - Child: `01`-`05`, `09`, `10`, `13`-`15`
  - Teacher: `06`-`08`, `11`, `12`
  - Parent: `17`-`19`
  - Someone with the link: `16`, `20`-`22`
- `canvas/`: raw sources. `Proto.dc.html` (the prototype), the 18 pass-3 screens
  and `canvas.json` (the canvas layout).
  - They run only inside the canvas, which supplies `support.js`.
  - Images point at `/_blob/<id>`, the canvas's copies of repo assets; see the
    table below.
- `RESEARCH-references.md`: the reference research (Seesaw, ClassDojo, Tynker,
  Book Creator, Artsonia, ScratchJr, itch.io and others).

## Which files are current

**Current for flow and behaviour:** `canvas/Proto.dc.html` and its screenshots. It
follows P-15 to P-18 (2026-10-23):
- going public waits for a grown-up;
- 3 tries;
- one final piece per module, latest approved version only;
- completion as a separate progress bar.

**Not current for the look.** Every file here predates two later decisions, which
take precedence:
- **the CodeAI Studio design sheet** (`docs/student-home-portfolio/design-system/`):
  its tokens, its one pink "you are here", no emoji except the greeting's 👋, one
  primary CTA per screen, fractions not percentages. The prototype uses emoji and
  the older Projects-page pink→gold;
- **the theme rule** (SYNC.md): in-app screens follow the student's light, dark or
  vibe theme. The prototype is dark only.

**Overridden since the prototype:**
- **D4** (agreed in SYNC.md, awaiting Suneet's confirmation): the parent does not
  approve on a phone. The parent signs a paper slip and the teacher records
  "Parent said yes". The prototype's parent screens (`17`-`19`) and `Parent3` show
  the dropped design.
- **REVIEW-portfolio.md** proposes changes not yet in any screen:
  - a random link id instead of `/p/<wall-name>`;
  - a generic link preview;
  - a per-child "Walls" roster for the teacher;
  - the personal-details checkbox and the name check before Approve;
  - wall private when the room is archived.
- **Content:** the prototype shows *Robo's Big Day Out* as Coding Fundamentals'
  final lesson. The real final is L10 "Home at Last", not built yet.

## Pass-3 screens (`canvas/*3.dc.html`)

| Screen | Status |
|---|---|
| `Private3` (P5) | current |
| `Note3` (C4), `NewTry3` (C5) | current (flow); look superseded |
| `NamePick3` (C6) | current: names are rolled from word lists, never typed |
| `Empty3` (C7) | current (flow) |
| `Archived3` (C8) | current, plus: the public wall goes private at archive (review §1.4) |
| `Submit3` (C1), `Celebrate3` (C2) | current, but shown **only on a module's final lesson** (P-17) |
| `Piece3` (P3), `PiecePhone3` (P4) | layout current; the content uses a non-final lesson |
| `Review3` (G1) | partly current; needs grouping by module, the personal-details checkbox and the name check (review §1.2) |
| `Rooms3` (G3) | wording superseded by D10: "3 finished by all 14" |
| `Main3` (P1), `Phone3` (P2) | **superseded:** "Everything I've made" shows single-lesson and maths pieces; P-17 allows one final piece per module (see screenshot `20`) |
| `MyWall3` (C3) | **superseded:** six single-lesson pieces; the prototype's module cards with a progress bar replace it (screenshot `14`) |
| `OnWalls3` (G2) | **superseded:** a list of pieces; the review proposes a per-child roster (§1.3) |
| `Parent3` (G4) | **superseded by D4** |
| `LinkCard3` (P6) | **superseded:** a generic preview, no child work (review §1.1) |

**Superseded and not exported** (still on the canvas, for history only): pass 1
(invented look), pass 2 (`Main`, `Phone`, `Piece`, `Submit`, `MyWall`, `Review`:
stock lesson art as covers) and directions A / B / C (rejected 2026-10-22, P-14).

## `/_blob/` ids → repo assets

| Blob id | Repo file (`client/public/…`) |
|---|---|
| `3ff3beda91085f96d04d42d88c207ad6` | `avatars-sprite.webp` |
| `1d82829020c2044b5f4dac93a282b354` | `logo.webp` |
| `1ae4ded816e69fcb0d0dc86969213a0c` | `home-backdrop.webp` |
| `57731618c06d742ddb1ca354cf0e58b9` | `robo/slide-1.webp` |
| `6a9ab85c675c9432337e3a43f41e2c41` | `tiny/candy/grand-opening.webp` |
| `a24a961b14829ca7df73d8deca6acdaf` | `tiny/bridge/bridge-build-hero.webp` |
| `8c370fb000eea3284b6e95406194853a` | `tiny/tower/maya-hello.webp` |
| `b5bf7d2d33901905c49bf79dc532ae6c` | `tiny/doodle/beats/l8-fresh-hand-fresh-test.webp` |
| `f58eb712a726807757ad29cab9603fca` | `demo/comic/cover-16x9.webp` |

The maze route, the doodles and the maths answers drawn over these pictures are
mockups, not real lesson output.
