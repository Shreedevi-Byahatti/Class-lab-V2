# Batch 8.7: Module 8 rework, L1-L8 (lesson rules pass)

**Why.** Suneet asked for the M8 Voice lessons to be reworked against the G6-8 lesson rules. The G6-8 session ran the review on 2026-10-29. Its counts were re-checked here:
- 56 of 56 L2-L8 questions are `recognize`;
- the step order repeats;
- 31 instructions are over 20 words;
- "practise" appears ×20.

**Suneet's decisions (2026-10-29):**
- do it now;
- 4-5 story slides per lesson, whichever tells the story best;
- unplugged steps need **no printing**;
- keep the word "version", but teach it once, in L7.

**Not in this batch:** live AI (see "Not changed").

## Global rules (every lesson)

### 1. One name per thing (child-facing text only)
| Thing | The ONLY name | Never |
|---|---|---|
| The picture machine | **the Eye** (L1 may say "Hatch's Eye, the picture model" once) | picture sorter, picture model (after L1), image model |
| The words machine | **the Voice** (L1 may say "the Voice, a talking AI" once) | language model, talking AI (after L1), the AI (when you mean the Voice) |
| What the child builds | **your buddy** / **study buddy** | bot, assistant |
| The card | **Buddy Card** / **your card** | profile, config |

### 2. Words (child-facing only; code identifiers, server ids and enums do NOT change)
| Word | Use instead |
|---|---|
| verdict | your answer / what you decided |
| independent (source/check) | a different source / checked somewhere else |
| mechanism | machine / how it works |
| language model | the Voice |
| audit note | fix note |
| release checklist | ready checklist (the server note kind `release-checklist` stays) |
| version (L1-L6 only) | your new card / your old card / "card 2" |
| practise / practises | practice / practices |
| colour, favourite, metres | color, favorite, meters |

- **"version" is taught in L7** (look-closely or make-sense: "Each time you save a change, you make a new version: version 1, version 2.") and used freely in L7-L8.
- **At most ONE new word per lesson**, and it is named in look-closely:
  - L1 study buddy
  - L2 request
  - L3 context
  - L4 claim
  - L5 hunch
  - L6 rule
  - L7 version
  - L8 self-review
- Other new-sounding words are swapped for plain ones.

### 3. Instructions
- Every task `instructions`: **at most 20 words, ONE action**, the main one. The board's screens carry the rest.
- Short sentences, Grade-3 words, no em dashes, US spelling.

### 4. Titles
- Every step title names what the step is about. No title repeats across lessons.
- Rename every "Crew Check", "Ready to Explain" and "What We Learned". Example: L2 crew-check → "Clear or Not?"; big-check → "Requests, Tested"; recap → "My Clearer Buddy".
- Also update `theory.title` to match.
- **Task ids stay** (see "Not changed").

### 5. Quizzes (crew-check 3, big-check 5)
- **Each big-check has exactly ONE `level: "apply"` transfer question.** It is a NEW situation, outside the lesson's example and topic. Model: live blip-l1 big-check Q1 ("A photo app learned…"). Examples: a homework helper for spelling, a museum robot guide, a recipe helper, a weather app. The other 4 stay `recognize`.
- **Replace every question that tests how the app works** instead of the lesson's idea, with one about the idea. Known ones:
  - L1 "recorded reply label" and "can't answer right now";
  - L3 "What should be saved with a reply?";
  - L4 "Who reviews a live explanation…" and "What ties a saved verdict…";
  - L5 "Must a live AI make a mistake…";
  - L6 "Is an app blocking…" and "What must be saved…";
  - L7 "Why practise on the prepared practice card?", "timed out" and "keep every try in the log";
  - L8 "What can you explain to a parent from your screen?".
  Judge any others by the same test.
- **Answer position.** Across a lesson's 8 questions, the correct option sits at index 0, 1, 2 and 3 exactly twice each, in an irregular order (not 0,1,2,3,0,1,2,3).
  - The key must never be the uniquely longest option (validate enforces this).
  - Moving an option keeps its own feedback with it.
- Update each question's `objective` ("Qn. Key: …"), `reveal` and `teacherNote` to the new key.
  - The 🗝️ answer key must stay complete: `pnpm check:teacher-key` must pass.

### 6. Unplugged steps: nothing to print
- The teacher shows or reads the material from the lesson screen. Children use plain paper, a whiteboard, fingers, or their voice.
- Rewrite the step's beats and teacherNote so no cards, sheets, strips or folded keys are needed.
- Every unplugged step ends with **one debrief beat**: the teacher asks one question, and the key is in teacherNote.
- Each unplugged step gets a **social mode** (below). Say it in the instruction ("With a partner, …").

### 7. Step order and social mode (all 8 orders now differ)
Key:
- U = unplugged
- C = look-closely concept
- C2 = make-sense concept
- B = practice board
- D = debug board (can't pass without finding the fault)
- O = the child's own buddy board
- Q3 = crew-check
- Q5 = big-check
- R = recap

| Lesson | Old | New | Unplugged mode |
|---|---|---|---|
| L1 (10) | U C B B Q3 C2 D O Q5 R | **unchanged** (already its own) | whole class |
| L2 | U C B Q3 D C2 O Q5 R | **U C B D Q3 C2 O Q5 R** | pairs: one reads an instruction, the partner draws |
| L3 | C B U Q3 C2 B D Q5 R | **unchanged** | small groups sort on paper or a whiteboard |
| L4 | U C B Q3 C2 D O Q5 R | **U C B C2 Q3 D O Q5 R** | whole class: claims on screen, children show 1, 2 or 3 fingers |
| L5 | U C B Q3 D C2 O Q5 R | **C U B Q3 D O C2 Q5 R** | pairs: one reads in a sure voice, one in an unsure voice |
| L6 | U C B Q3 C2 D O Q5 R | **U C D Q3 C2 B O Q5 R** (wait-or-go first, then write-the-rules, then test) | pairs: act out tutor and learner |
| L7 | U C B Q3 D C2 O Q5 R | **unchanged** | pairs: swap challenges; the partner says what a good tutor does |
| L8 | C U B Q3 C2 D O Q5 R | **unchanged** | solo (D7: everything is the child's own test, a self-review) |

- **When a step moves**, check that every board's prerequisites still come before it (cards, notes, rules), and that beat text which points forward or back ("next you'll…", "in the last step…") still reads true.
- Quizzes must never be adjacent; recap last; unplugged in steps 1-3.
- Hands-on pacing must stay within 45-85% (validate checks this).

### 8. Small fixes from the review
- L1 Q2: the teacher note says "leaves" but the feedback says "roots" (voice-l1-hatchs-voice.json:356,362). Make them agree with the key.
- "favourite colour" (voice-l3-context.json:249) and "2 metres deep" (VoiceDiagramsL3.tsx:113) → US spelling.
- L3 paper sort: add the debrief line.

### 5a. Answer position ON SCREEN (found during the build)
- The quiz shows a non-strict lesson's options in a seeded order, not the JSON order (ConceptBeats.tsx ~1719-1727; the seed is the caption and beat index). Balancing the JSON index alone left screens bunched: L3 showed 6 of 8 keys in slot A.
- `scripts/balance-quiz-screen.mjs` therefore picks each key's JSON index so that, per lesson, the key sits in each SCREEN slot A-D exactly twice, never the same slot twice in a row, AND each JSON index is still used twice. It changed 2-5 questions per lesson, by swapping two options, each with its own feedback.
- Result: screen 16/16/16/16 across the module.
- **A caption edit re-seeds that question's shuffle**, so re-run the script after changing any quiz caption.

## Onboarding (main session, not the builders)
- L1-L5 go from 3 to 5 story slides: problem, idea, today's job, twist, mission. The existing three are kept, and two new paintings per lesson are added (10 shots, ~$1.50; Suneet OK'd fal spend).
- Each new image is viewed against its words before wiring.
- L6-L8 already have 5.

## Ownership (who edits what; nobody else touches these)
| Builder | Lessons | Files |
|---|---|---|
| A | L1, L2 | voice-l1/l2 JSON, BuddyStage.tsx (L1 boards), BuddyBoardsL2.tsx, VoiceDiagrams.tsx, VoiceDiagramsL2.tsx, voice-playtest.mjs, voice-l2-playtest.mjs |
| B | L4, L5 | voice-l4/l5 JSON, BuddyBoardsL4/L5.tsx, BuddyClaimCheck.tsx, lib/buddy/claimKey.ts, claimSims.ts (+ claimSims.test.ts if text changes), VoiceDiagramsL4/L5.tsx, voice-l4/l5-playtest.mjs |
| C | L3, L6 | voice-l3/l6 JSON, BuddyBoardsL3/L6.tsx, lib/buddy/labs.ts, lib/buddy/options.ts, VoiceDiagramsL3/L6.tsx, voice-l3/l6-playtest.mjs |
| D | L7, L8 | voice-l7/l8 JSON, BuddyBoardsL7/L8.tsx, lib/buddy/scenarios.ts, VoiceDiagramsL7/L8.tsx, voice-l7/l8-playtest.mjs |
| main | all | *-slides.ts, onboarding.ts, buddyParts.tsx, art, catalog/concept-index regen, this doc |

A change needed in a file you don't own goes to the main session.

## Not changed (and why)
- **Task ids** (`crew-check`, `big-check`, `what-we-learned`). Children never see them. Saved progress, recaps (`readLab`, server facts) and playtests key on them, so renaming adds risk for nothing a child sees. Titles change instead.
- **"Check Log" stays.** It is not a mistake log: it holds every claim the child checked, including correct ones. L4 teaches that checking a correct answer is good work. Calling it "Mistake Log" would teach the opposite. The G6-8 Mistake Log is a different feature.
- **Hands-on count stays at 4 per lesson.** Variety comes from the order, the interaction, the thinking type and the social mode instead. Adding a 5th board per lesson means new boards, a larger build that Suneet has not asked for.
- **L4 and L5 both use the claim-check board.** It is one data-driven board (Suneet's 8.4a decision), but the interaction differs: L4 checks claims; L5 makes a hunch first and then finds the unbacked claim. In L5 the board now sits after a concept slide (C U B), not in the same slot as L4's.
- **Live AI is not in this batch.** Buddy replies stay SIMULATION. Going live needs:
  - the D9 held-out safety pass marks, which are not met (distress 5/8);
  - packet teacher review;
  - Suneet's own go for the item-5 paid re-run;
  - the shared layer's Buddy mapping (PHASE-1-CONTRACT §8, D14).
  The owned boards never "complete" in a simulation preview by design (Codex 8.1: no completion or XP in a preview). The lesson can still be played end to end: the rail's → arrow moves on, and prepared boards say "I did it!".
