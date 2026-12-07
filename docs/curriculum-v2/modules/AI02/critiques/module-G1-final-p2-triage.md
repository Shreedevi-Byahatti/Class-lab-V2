# AI02 G1: triage of the 76 open P2 findings

Checked against the worktree at `c6b766d2` ("Suneet's decisions (2026-12-08): S01 narrowed; iPad fallback accepted"),
which landed while this triage ran. Every `MODULE-PLAN.md:NNN` below is a line in that version
(`docs/curriculum-v2/modules/AI02/MODULE-PLAN.md`). The served contract was read with `effectiveModule("AI02")`
(0 problems). Open ids were listed with
`node -e 'const m=require("./docs/curriculum-v2/modules/AI02/module.json"); console.log(m.findings.filter(x=>x.severity==="P2"&&!x.resolved).map(x=>x.id).join(" "))'`
(76 ids).

## 1. Counts

| Class | Findings |
| --- | --- |
| obsolete | 58 |
| still applies | 10 |
| won't fix | 1 |
| fixed separately (S01/S07 overlap, done in `c6b766d2`) | 7 |
| **Total** | **76** |

Still applies: G1.2.7, G1.3.9, G1.5.7, G1.5.8, G1.7.8, G1.8.4, G1.11.1, G1.12.3, G1.12.4, G1.13.4. Four of these
(G1.5.7, G1.8.4, G1.13.4, G1.5.8) are fixed in the plan but not in the addendum, which the lesson planners read as the
contract.

## 2. The findings

| Ids | Class | Evidence (file:line, short quote) | Fix (exact wording, or reason) |
| --- | --- | --- | --- |
| G1.12.4 (N01) | still applies | `MODULE-PLAN.md:204` "guess with a thumb, then check" contradicts `MODULE-PLAN.md:201` "shows a guess with 1 or 2 fingers by the face (circle or triangle), checks it with thumbs" | `MODULE-PLAN.md:204`: replace "guess with a thumb, then check" with "guess the name with 1 or 2 fingers by the face (circle or triangle), then check with thumbs". Optional, same sentence (204-205): "call each swap for the learned machine with 1 or 2 fingers" becomes "choose with 1 or 2 fingers which of two drawings goes into the learned machine's tray (the teacher swaps it in)", so the two uses of 1 or 2 fingers in N01 are not confused. |
| G1.2.8, G1.6.13 (N01) | obsolete | `MODULE-PLAN.md:198` "shows 1 or 2 fingers for the machine whose answer changed"; `:204-205` "call each swap for the learned machine with 1 or 2 fingers"; `:215-216` "the teacher does the swap on the shared screen as the children call it" | None (see the optional clarity edit in G1.12.4). |
| G1.7.6 (N01, N05) | obsolete | `MODULE-PLAN.md:200` "The prepared trays make sure one answer changes"; S06 `:134`, `:296` "for a mistake (one its own AI makes, or a given one)" | None. |
| G1.1.19 (N01) | obsolete | No deck-minutes claim left: the only teacher-talk time is `MODULE-PLAN.md:470` "(about 20 minutes, in short chunks with doing in between), not a limit" | None. |
| G1.7.8 (N02) | still applies | (j) was fixed at `MODULE-PLAN.md:541` ("`PixelThumb` draws the 32 by 32 grids ... Reuse those"), but N02's own gap still says `MODULE-PLAN.md:240` "no grid diagram in the app. Stand-in: a slide grid labeled "like this"". The bench already draws the child's finished drawing as its 32 by 32 grid at 170 px (`client/src/lib/blockly/stages/DoodleBench.tsx:483`, `PixelThumb pixels={pixels} size={170}`) and every tray card the same way (`:249`, `:271`); `PixelThumb` is `DoodleBenchKit.tsx:51`, a 32 by 32 canvas with `imageRendering: "pixelated"`. So (j)'s "Not in the AI02 stages" is also too strong. | `MODULE-PLAN.md:240`: "**Gap:** the bench already shows each drawing as its 32 by 32 grid (`PixelThumb`, `DoodleBench.tsx:483`), but marks no squares. Stand-in: show a drawing large on the bench, or the old `m8l4-box`, or a slide grid labeled "like this" (build item j)." And `MODULE-PLAN.md:541` Today cell: "The bench draws every card as a 32 by 32 `PixelThumb` (`DoodleBench.tsx:249`, `:483`) with no squares marked; the old `m8l4-box` shows the real crop and stretch (`DoodleM8L4Activities.tsx:6`)". |
| G1.3.5, G1.5.5, G1.6.10, G1.8.6, G1.9.6, G1.11.4, G1.12.6 (N02, N06) | fixed separately | Done in `c6b766d2`: `MODULE-PLAN.md:128` S01 mastery "Names six new examples correctly before teaching them"; N02 `:229`, `:231-233` "(Finding an example with the wrong name waits for N06, where S07 teaches it.)" (so G1.11.4's N02 wrong-name set is gone); N06 `:315-317`; `addendum.json` entry 12 N06 row now "names six new drawings before teaching them" | None here. |
| G1.8.7 (N03, N11) | obsolete | N03 `MODULE-PLAN.md:254-255` "the teacher shows the pile and the AI's tray on the shared screen, and children show 1 or 2 fingers per card"; N11 `:423-424` "(the bench's test pad until build item h ships the page)" | None. |
| G1.3.8 (N03) | obsolete | The S13 check moved to N03 and is spelled out: `MODULE-PLAN.md:252-253` "predicts the answer for a new drawing, checks it, says whether the AI was right, and says that it can be wrong" | None. |
| G1.10.3, G1.13.2 (N03, section 8, Q1) | obsolete | `MODULE-PLAN.md:510-511` "S14 is served"; `:512-513` "N03 serves S13: entry 14 lists S13 in N03's "All skills in this lesson""; served N03 row lists S13 in "All skills in this lesson"; `:520` "None open" | None. Residue: `ADDENDUM.md:48` and `addendum.json:244` (entry 12) still say N03 is "Not served" / "NOT SERVED"; append "(now served: entry 14)". |
| G1.11.1 (N04, N08) | still applies | Whole-class practice was added at `MODULE-PLAN.md:274-275` "children show fingers for one of their numbered cards", but the module's one sign set has no such sign: `MODULE-PLAN.md:475` "1 or 2 fingers by the face for a choice;". One hand shows at most five. | `MODULE-PLAN.md:475`: "1 or 2 fingers by the face for a choice; 1 to 5 fingers by the face for one of the child's numbered cards (S14's whole-class prediction; number at most five cards);" |
| G1.9.3, G1.11.3, G1.12.1, G1.13.5 (N04-N08, S14 wording) | obsolete | `MODULE-PLAN.md:132` S14 mastery "using the matched example when the app shows one, right or wrong"; served S14 mastery is the same; critique 14 records "G1.13.1-5 fixed". Lesson lines that name the app (`:276`, `:362`) describe this app's lesson, not the skill. | None. |
| G1.1.10, G1.1.11, G1.2.12, G1.3.3, G1.7.7, G1.10.2, G1.14.1, G1.14.2 (N04, truth rule 4) | obsolete | No "corner" and no "bigger" anywhere in the plan; tiny is `MODULE-PLAN.md:450` "Tiny drawings can fool it. The size floor ... refuses them"; turned drawings have counts at `:440-444`; `:444` "Never seen: a turned circle (0 of 36, 0 of 16, 0 of 6)"; `:442-444` "A tilt ... only as a near tie ... one clean case in round 5a did not reproduce): never on a slide", and "differently for each AI"; `:444-445` "Wobbling or mirroring did not turn a right answer wrong above the size floor"; `:446-448` names both AIs for squashing; `:449` "A drawing that already fools it can stay fooled when wobbly or mirrored" | None. |
| G1.2.9 (citations) | obsolete | `MODULE-PLAN.md:436` cites `DoodleBench.tsx:399` (checked: `classify(examples, classOrder, pixels, 1)`); `:446` cites `engine.ts:98-128`, which spans the crop-and-rescale comment (`:99-102`) and code (`:104-128`) | None. |
| G1.2.6 (S05 name) | obsolete | `MODULE-PLAN.md:133` "**S05.v3** Tricky examples that fool an AI", the served name | None. |
| G1.6.11 (N06) | obsolete | `MODULE-PLAN.md:319` "The examples pass probe-gates at least one test drawing that lands on the wrong card." | None. |
| G1.2.5, G1.3.1 (N06, N09 wording) | obsolete | `MODULE-PLAN.md:324-325` "Stand-in: a prepared tray loaded into the lesson (the legacy `doodle-l6-mystery` data has one)" with no leftover "The benchmark lesson"; `:458` Sam's set is not called benchmark | None. |
| G1.5.7 (N07) | still applies (addendum) | Plan fixed: `MODULE-PLAN.md:340-341` "the S04 check, on four new circle or triangle drawings (a drawing of neither kind is not marked right or wrong". But the served N07 contract still reads `addendum.json:363` "AI02-S04: tests drawings of neither kind [individual check, 3-5 min: tests their AI on four new drawings, marks each answer right or wrong ...]" | `addendum.json:363`, the "to" text: replace "AI02-S04: tests drawings of neither kind [" with "AI02-S04: tests four new circle or triangle drawings (a drawing of neither kind is "neither", not right or wrong) [" |
| G1.8.3 (N07) | obsolete | `MODULE-PLAN.md:339` "draw a cat, a fish, a tree" | None. |
| G1.1.12 (N07) | obsolete | `MODULE-PLAN.md:345` "**Scope note:** teaching it a new kind (cats) is a real fix, the S06 move, but not this lesson's job." | None. |
| G1.1.13 (N07) | obsolete | `MODULE-PLAN.md:347` "booth guide: "neither" is a person's answer"; "not sure" kept as the child's other answer at `:479` and `:343-344` | None. |
| G1.2.4, G1.3.7 (N07 gap) | obsolete | `MODULE-PLAN.md:349-350` ""Neither" exists in the bench and the world stage ..., and a booth guide exists (`client/src/lib/doodle/booth.ts`), all used today only by `doodle-` lessons" | None. |
| G1.3.2, G1.7.10 ("neither" wording) | obsolete | S08's act is now "neither" (`MODULE-PLAN.md:336`), matching the world stage's button; build item (g) `:538` lists all four wordings and makes one word | None. |
| G1.6.9 (signs) | obsolete | `MODULE-PLAN.md:473-474` "arms crossed at the chest (neither: "not a circle, not a triangle")" | None. |
| G1.8.4 (N08) | still applies (addendum) | Plan fixed: `MODULE-PLAN.md:364` the neither-kind drawing is stopped at the check, `:367`; S14 check `:362` "using the matched example on the bench (the world stage does not show it yet)". But the served N08 contract still says `addendum.json:378` "AI02-S14: predicts which example a drawing is most like, and explains each trip to a world with the example the app shows", and the world stage does not show it (`MODULE-PLAN.md:545`, build item n) | `addendum.json:378`, the "to" text: replace "and explains each trip to a world with the example the app shows [" with "and explains the answer with the example the bench shows (the world stage does not show it yet) [" |
| G1.6.8 (N08) | obsolete | `MODULE-PLAN.md:364` "send a drawing of neither kind (it always gets one of the two names) and stop it at the check"; `:367` | None. |
| G1.11.2, G1.12.5 (N08) | obsolete | `MODULE-PLAN.md:360-361` "(a tap once build item o ships; until then, names it aloud on camera, one child at a time)"; (o) `:546` covers "N04-N08 (S14)" | None needed. The N08 Gap line (`:370-373`) still does not repeat (o); optional clause at the end of `:373`: "; the card tap waits for build item o (stand-in above)". |
| G1.2.10 (N08) | obsolete | `MODULE-PLAN.md:371-372` "the child's `SAFE01` character (stand-in: a labeled "your character")"; (k) `:542` | None. |
| G1.8.2 (N09) | obsolete | `MODULE-PLAN.md:387-388` the demonstration uses "a prepared AI taught by one person, from before N05"; `:401-402` "Whether the child's own AI does worse is never claimed"; `:460-462` | None. |
| G1.13.4 (N09) | still applies (addendum) | Plan fixed: `MODULE-PLAN.md:457-460` "runs on one prepared AI from before N05, `doodle-l1-teacher`, with Sam's set ... `doodle-practice` is not used for it". But `ADDENDUM.md:46` (entry 10) still names the other AI: "probe-pinned clean drawings (`vis-triangle-1` on `doodle-practice`, gap 0.076; G1.6.1, G1.7.1, G1.10.1)" | `ADDENDUM.md:46`: replace that parenthesis with "(Sam's set, `doodle-l9-friend`, on `doodle-l1-teacher`: `sam-sideways` named circle, gap 0.066; `doodle-practice` is not used; G1.6.1, G1.7.1, G1.10.1, G1.13.4)" |
| G1.6.12 (N09) | obsolete | `MODULE-PLAN.md:390` "(the teacher plays the drawer and answers on camera)"; `:488-489` | None. |
| G1.5.6, G1.10.5 (mastery whatever the AI answers) | obsolete | S13 `MODULE-PLAN.md:126` "says whether the AI was right, and says that it can be wrong"; S10 `:138` definition "say why it can do worse", mastery "compares the two counts" | None. |
| G1.2.11 (N11) | obsolete | N11's S10 no longer needs visitor drawings: `MODULE-PLAN.md:421` "S10 (shows the "Fair for everyone" score before and after)" | None. |
| G1.1.17 (N09-N11) | won't fix | `doodle-l9-friend` is cited (`MODULE-PLAN.md:458`); guest handling is pointed at (`:80`, `:86-87`). The rest are code ids for the build pass: `teacher-guest`/`family-guest` card sources (`client/src/lib/doodle/types.ts:29`) and the world stage's `visitorPack` (`WorldStage.tsx:386`), a prepared visitor set that the family-at-home Expo (`:423-426`) no longer uses. | Reason: implementation detail for build items (f) and (h), not a learning-plan claim; cite them in those build PRs. |
| G1.7.9, G1.10.4 (build item h) | obsolete | `MODULE-PLAN.md:539` (h) includes "`raster.ts`, `strokes.ts` and the pack drawings", "a pen-size test", "**saving the N08 blocks**" and "a reason tag on each Tricky List entry (today `{cardId, said, status}`, `types.ts:175-176`)"; page 3 `:49` "The reason tag is new data (build item h)" | None. |
| G1.13.3 (build item m) | obsolete | `MODULE-PLAN.md:544` "Built in the studio tools (`teach` and `pen` options, commit `d22b415`); the running probe server needs a restart" | None. |
| G1.8.5 (section 2) | obsolete | `MODULE-PLAN.md:43-44` "After every answer a person decides: 👍, 👎, or 🚫 "neither" for a kind it never learned (S08); the AI itself always gives one of its names." | None. |
| G1.1.14 (prerequisites) | obsolete | The plan no longer states a prerequisite chain (no "prerequisite" in `MODULE-PLAN.md`); order is stated at `:164-165`. The served contract gives S01 the prerequisite S12, which is taught first (N01, `:144`). | None. |
| G1.1.15 (rests) | obsolete | `MODULE-PLAN.md:179` "**Rests:** S12 from N01 to N07; S02 from N03 to N09"; S11 is now taught in N07 (`:155`), so its long rest is gone | None. |
| G1.1.16, G1.3.6 (downstream list) | obsolete | No `AI03-N01` claim; AI04 is listed: `MODULE-PLAN.md:111` "`AI04-L01`", `:112-113` "`AI04-S09`; S04's counting by `AI04-S03`. The next band's `AI04` builds on most of AI02." (AI04-S11 builds on S08 and S13: `skill-master.csv`, covered by "most of AI02") | None. |
| G1.2.7 (downstream list) | still applies | `MODULE-PLAN.md:112-113` "Built on later: ... S14 by `AI04-S09`; S04's counting by `AI04-S03`." The list is not complete: `DATA01-S08` has prerequisite AI02-S04 (`skill-master.csv:305`), and AI05, AI06, AI08, AI09 and PROD07 skills also build on AI02. It also states "S14 by `AI04-S09`" as fact, while `skill-master.csv:665` gives AI04-S09 only AI02-S12 and `:506` says it "could build on S14". | `MODULE-PLAN.md:112-113`: "Built on later, for example: S09's "when" idea by `CT02-S01`; S13 by `AI03-S01` and `SPC01-S04`; S12 by `SAFE02-S03`; S04's counting by `DATA01-S08` and `AI04-S03`; S14 could be by `AI04-S09` (flagged, section 8). The next band's `AI04` builds on most of AI02." |
| G1.9.4, G1.9.5, G1.12.2 (flagged ripples) | obsolete | `MODULE-PLAN.md:503-504` "`DATA01-N04`'s S10 check (still needs it to do worse, with no count and no permission); the `standards.csv` rating of S12 on E1-ALG-ML-02"; `:506` "the `standards.csv` note that S11 is met "in AI02-N01" (now N07)"; also in `addendum.json` entry 10 and entry 12 ripples and `ADDENDUM.md:48` | None. |
| G1.5.8 (S14 curriculum row) | still applies (addendum) | Standard and prerequisites were added (`addendum.json:226` onward: "Standard code": "E1-ALG-ML-02", prerequisites S03, S04) and AI04-S09 is flagged (`MODULE-PLAN.md:506`). But the served S14 has no "Strand" and no "Alignment (match)", and `standards.csv` has no AI02-S14 row. | In `addendum.json` entry 11, AI02-S14: add `"Strand"` (an owner pick: AIUSE, as S12 and S13 on the same standard, or AIDATA) and `"Alignment (match)": "PARTIAL"`; add "`standards.csv` has no S14 row" to entry 11's flagged list. Curriculum bookkeeping, not a plan edit. |
| G1.2.13, G1.1.18 (questions for Suneet) | obsolete | `MODULE-PLAN.md:520` "None open."; entry 1 is superseded (`:496` "S05.v3 (6, supersedes entry 1's S05.v2)"); the old Q3 on S14 is gone | None. |
| G1.14.3 (addendum entry 1) | obsolete | `ADDENDUM.md:37` "**Corrected by entry 6** (round 5c): squashing thin can turn a right answer wrong"; same in `addendum.json` entry 1 "why" | None. |
| G1.9.7 (entry range) | obsolete | `MODULE-PLAN.md:8` "(entries 1-14)"; `:119` "addendum entries 1-14" | None. |
| G1.12.3 (entry lists) | still applies | The two lists now agree (2, 6, 7, 8, 10, 11, 12), but both still say only 13 was added, though round 5 also added entry 14 (`ADDENDUM.md:50`): `MODULE-PLAN.md:19` "entry 13 added)" and `:499` "and added 13." | `MODULE-PLAN.md:19`: "entry 13 added" becomes "entries 13 and 14 added". `MODULE-PLAN.md:499`: "and added 13." becomes "and added 13 and 14." |
| G1.3.4 (deck brief) | obsolete | `DECK-BRIEF.md:74-75` "**Bigger and moved** follow from the same code but were not probed: never print them as tested." (commit `2e64eafe`) | None for this finding. But the deck brief is stale on other points; see section 4, item 1. |
| G1.3.9 (wrap width) | still applies (cosmetic) | Non-table lines over 120 characters: `MODULE-PLAN.md:19` (160), `:201` (161), `:293` (147), `:430` (130), `:445` (138), `:500` (196), `:504` (138); 121 to 123 at `:43`, `:44`, `:84`, `:506`. Ragged short lines at `:256`, `:300-301`, `:388`, `:424`, `:448`, `:460`. | Re-wrap those paragraphs at 120 columns. No wording change. |

## 3. Most worth fixing before freeze

Only still-applies items that change what a teacher or child meets, most important first.

1. **G1.12.4, N01 (pilot, built first).** `MODULE-PLAN.md:204` still says "guess with a thumb, then check", which
   contradicts N01's own check at `:201` (1 or 2 fingers for the name, thumbs to check). Replace it with "guess the
   name with 1 or 2 fingers by the face (circle or triangle), then check with thumbs". While editing that sentence,
   say what "call each swap ... with 1 or 2 fingers" chooses: "choose with 1 or 2 fingers which of two drawings goes
   into the learned machine's tray (the teacher swaps it in)".
2. **G1.7.8, N02 (built first).** `MODULE-PLAN.md:240` says "no grid diagram in the app" and offers only a "like this"
   slide. The bench already shows the child's finished drawing as its real 32 by 32 grid at 170 px
   (`DoodleBench.tsx:483`), so the N02 demonstration ("this is how my AI sees it") can use the real grid. Fix `:240` and
   the Today cell of (j) at `:541` as in the table.
3. **G1.5.7, N07 contract.** The served N07 row still makes the S04 check "tests drawings of neither kind"
   (`addendum.json:363`), the opposite of the plan (`MODULE-PLAN.md:340-341`). A planner who follows the contract would
   assess S04 on drawings that cannot be marked right or wrong. One-phrase fix in the table.
4. **G1.8.4, N08 contract.** The served N08 row says the S14 check "explains each trip to a world with the example the
   app shows" (`addendum.json:378`), but the world stage does not show it (`MODULE-PLAN.md:545`). The plan runs the
   check on the bench (`:362`). One-phrase fix in the table.
5. **G1.11.1, N04 signs.** N04's whole-class S14 practice uses fingers for numbered cards (`MODULE-PLAN.md:274-275`),
   but the module's one sign set (`:475`) has only "1 or 2 fingers". Add the 1-to-5 sign (at most five numbered cards).
6. **G1.13.4, N09 demonstration.** `ADDENDUM.md:46` names `vis-triangle-1` on `doodle-practice` for the N09
   demonstration; the plan's truth rule 9 (`MODULE-PLAN.md:457-460`) uses Sam's set on `doodle-l1-teacher` and says
   `doodle-practice` is not used. Align the addendum so the N09 deck uses the one pinned AI.

The other four still-applies items (G1.2.7 downstream list, G1.12.3 entry numbers, G1.5.8 S14 strand, G1.3.9 wrap)
are bookkeeping and change nothing a teacher or child sees.

## 4. Also found (outside the 76 open P2s)

1. **`DECK-BRIEF.md` is stale since round 3, and N01/N02 decks are built from it** ("Read this whole file before the
   first slide", `DECK-BRIEF.md:5`; last change `2e64eafe`). Against the current plan:
   - `:91` puts S11 in N01 ("S11: what people and computers each do well (a sort)"); S11 is taught in N07
     (`MODULE-PLAN.md:155`), and the served N01 row has only S12 and S13. Also "The Tricky List starts here" should say
     it is the class's list (`MODULE-PLAN.md:482`).
   - `:73-74` "squashed and wobbly drawings do not fool it"; the plan says squashing thin rarely does
     (`MODULE-PLAN.md:446-449`).
   - `:77` "Tiny is unproven"; the plan says tiny drawings can fool it and the size floor refuses them (`:450`).
   - `:84-85` "Never ask a child to guess which exact example it used; predict the name only"; S14's mastery asks the
     child to predict which example a drawing is most like (`MODULE-PLAN.md:132`, `:273`).
   - `:94` "`AI02-S05.v2`: turned only" (now S05.v3, `:133`); `:95` N07 "Not sure" (now "neither", `:336`);
     `:58` and `:86` sign set has no "neither" sign (`:473-474`).
   This matters more for N01 and N02 than most P2s above.
2. **Classmate fallback leftover.** `MODULE-PLAN.md:487` (section 7) "a classmate visitor is the fallback" contradicts
   N11's fallback at `:429-430` ("the teacher visits that child's stand from the shared screen, or the child draws as
   the visitor"), which replaced the classmate because it cannot run remotely (G1.6.6). The same leftover is in the
   served N11 row (`addendum.json:408`) and `ADDENDUM.md:48`. Fix `:487`: "the teacher visiting from the shared screen,
   or the child drawing as the visitor, is the fallback".
3. **"Points" in the served N05 row.** `addendum.json:328` "AI02-S14: points to the example the app shows as most
   alike"; the sign rules forbid "pointing at the screen" (`MODULE-PLAN.md:476`). Use "names the example the app shows
   as most alike".
4. **Stale "Not served" note.** `ADDENDUM.md:48` and `addendum.json:244` (entry 12) still say N03 cannot serve S13;
   entry 14 fixed that (`MODULE-PLAN.md:512-513`).
