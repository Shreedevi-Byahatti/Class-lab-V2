# My Hatch · Batch 3 (M7 L4-L6) · mechanism plan

Source: `module-7-detailed-plan.txt` (M7L4 New Eyes, M7L5 Break and Repair,
M7L6 Who Is Missing?), `implementation-contract.txt`, and the 2026-10-12 lessons
in `docs/ai-studio/g1-2/authoring-guide.md`. Written before code, as CLAUDE.md
requires for contract or data-model changes.

## Ledger additions (backward compatible, no DB migration)

| Field | Where | Why |
|---|---|---|
| `artist?: string` | `HatchCard` | L4: who drew a test card, as a pseudonym (a crew name, "partner", or "town set"). Never a real name. |
| `style?: string` | `HatchCard` | L6: the style group a test card belongs to ("boxy robot", "round robot"). Set at reservation and fixed, like the label. |

L5's practice copy needs **no** ledger change. It is a `labs` fact, the way
prepared Lab experiments already work:
- the copied cards (ids, pixels and labels of My Hatch's taught set at a named
  version);
- the one damaged label;
- the before, after-damage and after-repair runs, computed with the same engine.

So the damaged label can never reach My Hatch's datasets or models, and "My
Hatch unchanged" is a direct fingerprint comparison, not a promise.

Older ledgers fold unchanged, because missing fields mean "no artist or style".
The union-by-id merge is untouched.

## Steps and ids

- Same shape as L1-L3: no onboarding step (three painted slides), one unplugged
  step, LabConcepts teaching, three Studio boards, a crew-check quiz (3 items) and
  a big-check quiz (5 items) directly before the recap.
- Kept ids are only `big-check` and `what-we-learned`. Each carries
  `revision: "hatch-2026-10"` so an old completion stays as history.
- Board steps get new ids, so they never inherit legacy credit.

### L4 New Eyes (`blip-l4-new-eyes`)

| Step | Kind | Mechanism |
|---|---|---|
| paper-swap | unplugged | Partners swap one robot and one rocket. Solo: the labelled town set. |
| look-closely | concepts | Two people's robots; generalisation; an unfamiliar style failing at its nearest memory. |
| other-hands | board | The child picks a source: "a partner draws" (pseudonym) or "the town set (prepared, not peer work)". Three drawings with intended names are recorded BEFORE Run. A check run on the current My Hatch, with item-by-item results. Nothing pretends a visitor exists. |
| crew-check | quiz | Q1-Q3 |
| make-sense | concepts | Copies of one style add no new style. One added example can change other answers too, so recheck both. |
| new-artist-claim | board (prepared) | A practice report says "new artist", but one item is a crop of a teaching drawing. The child opens provenance (shared origin), replaces the item with an independent prepared card, reruns, and the claim is revised to "practice report". Saved as a `labs` fact. |
| my-variety | board | If the other-hands run missed, add a DIFFERENT example of that style. A pixel twin of the test drawing is refused. Teach, recheck the same tray plus a control, then fresh other-hand cards. If nothing missed, the child records why no change was needed. |
| big-check | quiz | Q4-Q8 |
| what-we-learned | recap | Answers "will it work on somebody else's drawings?" from the saved run only. |

### L5 Break and Repair (`blip-l5-break-it`)

| Step | Kind | Mechanism |
|---|---|---|
| paper-fault | unplugged | Six cards, one removable label. Solo: a sealed fault card. |
| look-closely | concepts | Wrong label vs unrelated junk; one evidence-based diagnosis. |
| sandbox-sabotage | board | "Make a practice copy" copies My Hatch's taught set into a labelled Lab copy (a labs fact). The child corrupts ONE label, predicts which fixed test might change, and runs it. No effect is reported as no effect. My Hatch is untouched. |
| crew-check | quiz | Q1-Q3 |
| junk-fault | board (prepared) | Junk filed under Robot. Inspect the nearest match, remove or reclassify it, teach the practice copy, and rerun the affected test and a control. The data correction and the check are both gated. |
| make-sense | concepts | One change at a time; before / after damage / after repair; more examples do not guarantee a repair. |
| sabotage-report | board | A three-row report on the same items: before damage, after damage, after repair, with versions and one reason. The sandbox is explicitly restored or discarded. My Hatch's dataset fingerprint and latest model id are shown unchanged. A watch-out note is saved for the exhibit. |
| big-check | quiz | Q4-Q8 |
| what-we-learned | recap | |

### L6 Who Is Missing? (`blip-l6-unfair`)

| Step | Kind | Mechanism |
|---|---|---|
| look-closely | concepts | Results by style; 2/4 vs 4/4 with equal test counts. Exact quantities are coded diagrams, not paintings. |
| style-case | board (prepared) | A style-coverage case with equal-size groups. The child names the weaker-served style from per-group results, then picks the relevant missing variety (not the biggest pile). |
| paper-groups | unplugged | Eight paper outcomes, four per style; count matched out of tested per group. |
| crew-check | quiz | Q1-Q3 |
| make-sense | concepts | Full shelves can still miss a form. Counts alone prove nothing. k=1 means the closest example, not a vote. |
| style-audit | board | Audit My Hatch with a named, independent, style-labelled prepared tray (equal per group). Per-group results are saved. Add a justified example or record "no observed gap". Compare versions on the same items and show side effects; the note says "on these drawings". |
| denominator-dashboard | board (prepared) | "Equally good" from 2/2 vs 2/4: restore the denominators, change the conclusion, then recheck with equal-size fresh prepared groups. |
| big-check | quiz | Q4-Q8 |
| what-we-learned | recap | |

## Shared rules carried from round 2

- Validity is per lesson (`lessonTaught`). Comparison evidence binds model, test
  set, base run and current run (`comparisonEvidence`). A control or fresh result
  never carries over to a new version.
- Historical credit and XP stay; current validity gates both forward controls.
- Every report shows unclear and no-answer outside the score.

## Art

- Plan briefs: the three crew styles and the swap (L4); a suspicious delivery and
  a visibly separate Lab copy, never the child's crate destroyed (L5); Juno's
  misdeliveries and an honest crew review, with no villain (L6).
- Crew names: the plan names Juno, Vik and Bo in L4. They map to the three
  reference children in `scripts/art-refs/hatch-crew.jpg`. Juno = B (straight hair,
  pink stripes), Vik = A (curly hair, red stripes), Bo = C (braids, denim). The
  mapping is fixed here and used the same way in words and art.
- Existing stills are reused only after being viewed against their words.
