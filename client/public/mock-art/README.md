# Mock art (placeholders for the local demo)

Everything in this folder is PLACEHOLDER mock art, made so the local team
showcase stops showing empty art boxes. Each cover and lesson image carries a
small violet "MOCK ART" pill in its lower right corner (inset 24px from the right edge
of the home band's centre crop, so it shows in every size the app uses).

These are flat vector placeholders. The How AI Works art is cinematic 3D, so do
not read this set as the direction for the final art.

Replace it with real art before any production PR. Nothing here is final, and
none of it should reach a classroom as is.

## build-an-ai-agent/

The Grades 6-8 module "Build an AI Agent" (`client/src/data/modules/build-an-ai-agent.json`).

| File | Used for |
|---|---|
| `cover.webp` | Module cover: Module 7 `art` in `client/src/data/tracks/ai-studio-g6-8.json` (the module page header) |
| `backdrop-wide.webp` | The `/home` backdrop (`backdrop` in the same track file): the same workshop as the lesson art, out of focus (wall, pegboard strip, bench, one lamp) with the bot standing on the floor, so nothing reads as a stray shape behind the cards. It has no pill, because the page fades and scrims it |
| `l1.webp` ... `l10.webp` | `thumbnail` of `agent-l1-full-command` ... `agent-l10-handover` (`client/src/data/projects/`) |
| `*-tile.webp` | Small variants written by `pnpm gen:tiles` (do not edit by hand) |
| `src/*.svg` | The vector sources the webps were rendered from (1440x803, the size of the How AI Works covers; the backdrop is 1920x960) |

One recurring helper bot (geometric, made for these mocks, not an existing
mascot) appears in every picture, in one setting: a dim workshop (back wall,
pegboard strip, a bench along the wall, one warm lamp). Each lesson's main prop
has one dominant colour so the rows tell apart at the 90px tile size. The
person in L8 and L10 is the same generic cartoon character (simple dot eyes
and mouth): a role only, not a real person, and never named.

## Replacing it

1. Put the real cover and lesson pictures somewhere outside `mock-art/`.
2. Point each lesson's `thumbnail`, and the track's `backdrop` and `art`, at them.
3. Run `pnpm gen:tiles`, then `pnpm validate:lessons`.
4. Delete this folder.
