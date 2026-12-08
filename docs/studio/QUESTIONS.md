# Questions for Suneet, after playing every lesson (2026-12-04)

**Status: round 1 answered by Suneet on 2026-12-04.** The answers and what each one changed are in the table below.
The questions after it are kept as I asked them.

**What I got wrong.** Five of these questions (Q5, Q6, Q8, Q17, and the "Lesson 6" framing in `STUDY.md`) treat the next
lessons as Lessons 6-10 of the live module. That was already decided against on 3 Dec:
- the pilot is Curriculum V2's `AI02`, authored from scratch (`ANSWERS-T1.md` Q1);
- the live module and the unmerged Lesson 6 are to be ignored (`BENCHMARK-BRIEF.md` section 1).

The fact check you asked for is `AI02-FACT-CHECK.md`.

---

## Your answers (2026-12-04), and what changed

| Q | Answer | What changed |
| --- | --- | --- |
| Q1 | "Check the real code, for the demo lessons and for the paid lessons." | **Checked.** [Certain] Only the five benchmark lessons have a builder. All 67 production commits that changed their JSON also changed their builder, and the builders regenerate the files byte for byte. No script writes any demo lesson or any tiny lesson, so for those 16 the JSON (plus its code) is the source. AI02 lessons are new: the Studio decides how they are written. |
| Q2 | Yes. Decks are a requirement: the learning is planned first. | **Done.** The decks, the module outline, the objectives and the learning content are now in `docs/ai-studio/g1-2/`, with a README saying what they are and are not. The `deckExamples` tests stay on the tag until an AI02 lesson reuses one of their examples. `LESSON-RULES.md` design order, pass 1, now says the pass ends in a teaching deck that Suneet reviews. |
| Q3 | (Answered by Q2.) | The rule book already orders the passes: learning, then examples, then story and activities (`LESSON-RULES.md:66-70`). |
| Q4 | Suneet is the critic. | The MCP prepares each pass for your review and waits for it. It still runs the mechanical truth checks: the engine probe, pinned tests, and the maze forcing simulation. Those are tests, not critique. |
| Q5 | "Why would you start Lesson 6? Check the new curriculum first." | **Withdrawn.** The next module is AI02 (11 lessons). It is not the live module's Lessons 6-10. See `AI02-FACT-CHECK.md`. |
| Q6 | Sidelined. Suneet will share teachers' feedback on them. | The October lessons are left alone. Their feedback will be used as lessons learned, not as a to-do list for those files. |
| Q7 | 60 minutes per lesson. | Matches `LESSON-RULES.md:22`. `ANSWERS-T1.md` Q9 and `BENCHMARK-BRIEF.md` P1 still say "50-60"; the G1-5 session owns those files. |
| Q8 | (Same confusion as Q5.) | **Withdrawn as asked.** The real question is art for AI02, already open as `BENCHMARK-BRIEF.md` S6. |
| Q17 | (Same confusion as Q5.) | **Withdrawn as asked.** It is replaced by "What AI02 needs that does not exist yet" in `AI02-FACT-CHECK.md`. |

**Round 2 (2026-12-04):**

| Q | Answer | What changed |
| --- | --- | --- |
| Q25 and F1 | The builder may change AI02's skills through an addendum, keeping 11 lessons. | `docs/curriculum-v2/ADDENDUM.md`. Both items are listed there as proposals, waiting on the engine test and N03's learning pass. |
| Q21 (MCP code) | "Your recommendation." | Branch `agent/studio-mcp`, a PR to the production branch, Suneet merges. |
| Q22 (publishing) | Suneet publishes. Others with GitHub access can work too. | The MCP's `publish_to_staging` acts only on Suneet's word. |
| Q23 (staging) | Make staging match the latest production. | **One confirmation needed first:** see "Staging: what would leave it", below. |
| Q18 (browser tests) | Yes, fix them. | Next: a tooling PR. |
| Q9-Q13 | (Settled without asking.) `BENCHMARK-BRIEF.md:8-10` puts Suneet's decisions first, then `LESSON-RULES.md`, then the older guides. That order answers each of these conflicts. | Dropped. |
| Defaults 8-15 of the round-2 list | No objection. | The defaults stand: code steps in N03-N05 (short) and N08, N10, N11; reuse pictures only where they match, and ask before new art; board approval through the MCP; individual checks played only; all quality checks on every new lesson; no teacher login yet; the Grade 1-2 demo left as it is; branch protection unchanged. |

### Staging: what would leave it (measured 2026-12-04)

- **The two branches:**
  - production is at `516774de` (25 Nov);
  - staging is at `3b289a87` (18 Nov). Nobody has pushed to staging since then, and no PR targets it.
- **412 files differ:**
  - **317 exist only on staging:**
    - the Buddy feature: its server code, three database migrations (`022`-`024`), and recordings;
    - the 8 Voice lessons (`voice-l1-hatchs-voice` to `voice-l8-learner`);
    - the story slides for agent lessons 1-2;
    - the Teach the Machine portfolio card;
    - G6-8, Hatch and live-AI docs;
    - 94 tiny pictures and 15 demo pictures.
  - **4 exist only on production:** the rule book, the onboarding doc, and the git hooks.
  - **91 exist on both but differ.**
- **The Teach the Machine benchmark lessons are identical on both.**
- **The 16-18 Nov Sorting Yard fixes are already on production,** except the portfolio card and one staging-only recap tweak.
- **Nothing is deleted from git.**
  - The change is one ordinary commit on staging, made through a PR so CI runs. It is not a force push, so staging's
    history stays.
  - A backup tag marks staging's current state.
- **The database is not touched.** Staging's database already has every production migration (001-021), plus the three
  Buddy ones, which production's code ignores. [Likely: I can't see the staging database]
- **After the merge,** Vercel redeploys staging, and `node scripts/verify-release.mjs` runs against it.

**Q26. Remove those from staging?** Yes, or keep one of them (for example the Voice lessons) by moving it to its own
branch first.

**Round 3 (2026-12-04):**

| Q | Answer | What changed |
| --- | --- | --- |
| Q26 (staging) | Keep a backup, and keep the portfolio work; it is needed for every module's portfolio project. | Staging as it was: `agent/staging-archive-2026-12-04`. The portfolio card, rebuilt on production: `agent/portfolio-card`. Staging = production: PR #183, which Suneet merges. |
| Q16 (Concy) | AI02 does not introduce Concy; the teacher does that in class. | AI02-N01 has no Concy slide, so the Concy honesty change no longer blocks AI02. Concy stays in LabChat, as in every lesson (`LESSON-RULES.md` 9). |
| Other access | Others have access; no other work had started. | Nothing to coordinate yet. |

Still open: Q9-Q16 and Q18-Q24 below. One more question comes from the fact check:

**Q25. Does AI02 teach "how it answers"?** The benchmark's L3 idea, "it compares a new drawing with its examples and
says the name of the most alike one", is not an AI02 skill (`AI02-FACT-CHECK.md` F3). **Recommend:** teach it inside N03
(fair test) as one learning slide. Then a child in N04 can say why it was fooled. It is a curriculum change, so it goes
through the change log.

---

## A. Decide before the MCP is built

**Q1. Teach the Machine: is the source the Python builder or the JSON?**
- `scripts/m8l1-build.py` to `m8l5-build.py` write the five lesson files. I reran all five in a scratch worktree today and
  the output matched the committed JSON byte for byte. Commit `f0ef6449` made its fixes "all through the builders".
- So an MCP that edits `doodle-l*-*.json` directly is undone the next time anyone runs a builder.
- **Recommend:** the builder is the source for Teach the Machine. The MCP edits the builder and runs it. A check fails when a
  builder and its JSON disagree. Tiny-style lessons stay JSON only.

**Q2. Bring the teaching decks into the repo?**
- The builders name the deck as "Source of truth for the teaching" (`scripts/m8l1-build.py:3`).
- That deck folder exists only on the backup tag `backup/2026-11-25/branch/agent/teach-the-machine-decks`. So do:
  - the module outline and the objectives;
  - the story outline and the image plan;
  - 28 critiques;
  - the `deckExamplesL3-L9` tests that pin every printed AI answer.
- None of these is on staging or production.
- The deck briefs and the objectives doc cite files on your laptop (`~/Documents/ChatGPT/CogAT/...`). That includes
  "manuscript 19", which the objectives were built from and which is in no branch or tag.
- **Recommend:** two PRs.
  - One docs PR: decks, outline, objectives, story, image plan and critiques.
  - One test PR: `deckExamplesL3-L9`.
  - Then the MCP, the reviewer and the builders all read the same source.
  - For manuscript 19: send it, or tell me it is retired.

**Q3. Is the four-pass order the pipeline for every new module?**
- The order is learning, then examples, then story, then activities (`STORY-OUTLINE.md`: "pass 3 of 4").
- Each pass got a critique before the next one started, then a final three-reviewer re-check: "all ten decks CLEAR with nits".
- **Recommend:** yes. The MCP enforces it: it will not draft activities for a lesson whose deck has no passed critique.
- **Also tell me:** do teachers ever present the HTML decks? Or is the app's lesson the only thing taught? I believe the
  decks were an authoring step, because the app's slides carry the teacher notes. Not verified.

**Q4. Who is the critic now?**
- Every critique so far came from a separate Claude session, "G6-8", working from its own brief.
- Those critiques ran the real picture-AI engine, cited code at `file:line`, ranked findings P0, P1 and P2, and gave exact fixes.
- **Recommend:** keep an AI critic per pass. It runs as a separate session with its own brief and cannot edit the lesson.
  - Then the coding teacher reviews as a teacher.
  - Then you rule where they disagree.
  - The MCP keeps each critique next to its lesson.

**Q5. (Withdrawn) Lesson 6: start from the one already built?**
- `doodle-l6-wrong-name` was built on 2026-11-18 on `ttm-l6-work`. It has:
  - 12 steps, status teacher-preview, its own builder (`m8l6-build.py`);
  - 8 pictures, an onboarding and quiz pictures;
  - a commit that says "played as a child".
- It is only on backup tags: `branch/ttm-l6-work`, and `work/ttm-board-notes`, which holds more uncommitted work. It
  never reached staging or production.
- **Recommend:** it is the base for Lesson 6. The MCP's first real job is to bring it up to the L1-L5 bar, not to start
  over. Tell me if you rejected it.

**Q6. The October lessons in the module.**
- The Teach the Machine module lists 15 lessons (`client/src/data/catalog.generated.json`):
  - new L1-L5 at positions 1-5;
  - October L1-L5 at positions 6-10, published;
  - October L6-L10 at positions 11-15, published except L10, which is teacher-preview.
- The October lessons use the old design: Concy as host, and "teaching cards".
- **Recommend:**
  - When the new Lesson 6 ships, hide the October L1-L5. That is a status flip; ids are never deleted (ADR-001).
  - Replace October L6-L10 one by one as the new ones ship.

**Q7. How long is a new lesson?**
- The sources disagree:
  - `docs/LESSON-RULES.md:21-22` says 60 minutes;
  - `.claude/skills/classlab-ai-lessons/SKILL.md:21` says "45-minute pacing";
  - `docs/paid-experience/tiny-authoring-playbook.md:10` says "~45 min".
- What shipped: Teach the Machine L1-L5 run 45 to 51 minutes, and all nine tiny lessons run 45.
- You said "50-60 minutes" on 3 Dec (`FEEDBACK.md` item 7).
- **Recommend:**
  - Plan L6-L10 for 60 and accept 50 as the floor.
  - Write that into rule book line 22, and fix the skill line.
  - Re-time L1-L5 only when they are touched.

**Q8. (Withdrawn) Pictures for L6-L10: patch the old art, or make one consistent new set?**
- `IMAGE-PLAN.md` was marked "needs rework" on 10 Nov. When opened full size, many reuse picks failed:
  - a face in the box's screen;
  - grown-ups;
  - the box drawn differently from picture to picture.
- The plan waits on exactly this choice.
- Every picture costs money and needs your yes (`LESSON-RULES.md` section 6).
- **Recommend:**
  - One consistent new set, with a character sheet and a style master first.
  - Approve a per-lesson budget once, instead of asking every time.

## B. Rule conflicts: you decide, I fix the file that loses

**Q9. Concy's role.**
- The rule book and the module outline say one thing:
  - `LESSON-RULES.md:25`: "never the teacher, narrator or story host";
  - the module outline: LabChat only, and Concy never owns the picture AI.
- `docs/ai-studio/g1-2/authoring-guide.md` says another:
  - `:26`: "an adjunct mentor", with lines in the bottom band;
  - `:63`: "Concy's clearly named practice AI";
  - `:122`: "Concy's model".
- The rule book sends readers to that guide as "the detailed lesson contract" (`LESSON-RULES.md:298`).
- **Recommend:** the rule book wins, and I update those three lines of the guide.

**Q10. Beats per step.**
- Rule 3 allows at most 5 beats a step; the Quiz time card is exempt.
- Teach the Machine L1's "AI learns from examples" is a teach step with 6 beats.
- The five 6-beat "final-check" steps are quizzes, so they are fine.
- **Recommend:** split that step when L1 is next touched.

**Q11. What a code step opens with.**
- The two documents disagree:
  - tiny playbook section 1: "Puzzle steps are STORY-ONLY ... no teaching slides bolted onto a puzzle";
  - `LESSON-RULES.md` section 5: a LabConcepts slide teaches the blocks, then "Let's try", then BlockLab.
- The shipped tiny code steps do what the rule book says: they open on a hands-on "Now you're the programmer" slide.
- **Recommend:** the rule book wins, and the playbook line is marked superseded.

**Q12. Do the six anchors apply to demo lessons?**
- Rule 3 says "every lesson". Section 6 says the art minimums apply to demos, but says nothing about anchors.
- Of the 8 coding demos:
  - 7 have no unplugged step;
  - 3 have no quiz: Robo's Big Day Out, Hero Comic Studio and Build Your Planner.
- **Recommend:** demos keep their own shape, a single taster. Say so in the rule book.

**Q13. An old design doc and an old word check.**
- `docs/ai-studio/g1-2/teach-the-machine-redesign.md` (October) is still on production. It says:
  - Concy hosts every lesson;
  - "teaching cards";
  - 45 minutes.
- The Grade 1-2 vocabulary check (`scripts/vocabulary-check.mjs:42-46`) lists only the October lessons and their words
  ("version", "audit", "checked signal").
- The new L1-L5 pass the decks' banned-word list today: I scanned them and found 0 hits. But no check keeps them passing.
- **Recommend:**
  - Put a "superseded" banner on the doc.
  - Add the new lessons to the vocabulary check, with the decks' word list.

**Q14. Hold every new lesson to every quality gate?**
- `scripts/lib/quality-cohorts.mjs:63-70` waives the tiny lessons and every coding demo from four of the five quality
  gates: titles, pacing, assessment and vocabulary. They are held to `format` only.
- That is how tiny L7's step title "Climb One Row, Then Again" (25 characters) shipped. It is cut off in the step list
  at iPad size (1194x834): "Climb One Row, Then A...". The limit is 23 (`scripts/step-title-check.mjs`). Five more
  titles are cut off the same way, in tiny L8, World Cup and Archery.
- **Recommend:** every lesson the MCP makes or changes is held to all five gates, whatever its module. The waivers stay
  only for lessons nobody touches.

## C. Product and platform

**Q15. Can a Grade 1-2 demo child open any lesson?**
- All nine tiny lessons are `draft` since `c8cb3d59` (your call on 15 Nov, so Teach the Machine is the only live Grade 1-2 module).
- But `tiny-l1-signal` is also the only lesson in the Grade 1-2 demo (`coding-taster`). A lesson is open to students only
  when it is `published` (`client/src/lib/catalog.ts:117-118`).
- So, [Likely], a Grade 1-2 demo child has nothing to open. Is that intended?

**Q16. Concy saying it is an AI.**
- The final deck re-check says L1 and L7 should not be taught live until a Concy prompt change ships.
- That change is on the backup tag `agent/concy-ai-honesty`, and those commits are not on production. I also found no
  "who made you" or "are you ChatGPT" handling in `api/`.
- L1 is live, and it introduces Concy as "a talking AI".
- **Recommend:** ship it as an AI-class change, with a child-safety and cost eval first. Or tell me the risk is accepted.

**Q17. (Withdrawn) In what order should the platform work for L7-L10 be built?**
- The objectives doc's "Build needed" list:
  - Tricky List reasons: today the only states are tricky, fixed and outside (`client/src/lib/doodle/schema.ts:101`);
  - the lamp action and the "a person checked the guess" block, for L7;
  - the portfolio, for L10. It writes children's work to the database, so it is release class C;
  - the child's own picture AI on any device. `client/src/lib/doodle/merge.ts` exists; not verified end to end.
- **Recommend:**
  - Reasons and the lamp first, because they unblock L7 and L8.
  - The portfolio last, with its own plan.
  - **Also tell me:** who reviews the class C work?

**Q18. May I fix the browser tests?**
- CI runs the static gates and three headless simulations on every PR, and it is green. It has never run a browser.
- The browser walks ran by hand in earlier sessions, where Playwright found its own browser.
- Here they fail. The repo pins Playwright 1.56.1, and 35 of the 53 browser scripts call `chromium.launch()` with no
  override, so they stop with "Executable doesn't exist ... headless_shell-1194".
- The other 18 use three different overrides: `CHROMIUM`, `PW_CHROMIUM`, or a hard-coded `/opt/pw-browsers/chromium`.
- **Recommend:** a small tooling PR.
  - One launcher that every script uses.
  - A CI job that starts the client with no database and runs the walks.
  - The play kit from Q19 joins it.

**Q19. Keep the play kit?**
- Today I wrote an offline player that plays a lesson in the real app with no database. It handles:
  - the story;
  - every step and slide;
  - quizzes, answering wrong first and then right;
  - code steps: it loads a solution onto the real canvas, presses Play, and reads the app's own saved progress.
- It comes with block solutions for the 61 tiny and Robo levels that have only a written solution.
- It is in `docs/studio/play-kit/` so it is not lost.
- **Recommend:** move it into `scripts/` with Q18.

**Q20. Can I see the real teacher view?**
- Offline I can see the key preview for the 6 demo lessons with a key, and the rail brief for Teach the Machine L1-L3.
- The real teacher view needs a signed-in teacher. So I could not see the room view (rail, live student peek), or the
  brief for L4, L5 and the tiny lessons.
- **Recommend:** a staging teacher login for me and for the MCP's checks. There is no Supabase connector in this
  session, and I will not touch production.

## D. Still open from before

- **Q21.** Branch for the MCP code (I proposed `agent/studio-mcp`), and who reviews MCP code: the coding teacher?
- **Q22.** Does the coding teacher get GitHub access? And who may publish to staging: only you, or her too?
- **Q23.** Staging and production differ in 412 files. Realign staging first, or do the final check on the production PR's
  Vercel preview?
- **Q24.** Branch protection on the production branch: require a PR and green CI. This is a GitHub settings change, so it
  is your call.
