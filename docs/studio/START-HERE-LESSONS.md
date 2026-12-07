# Start here: making a lesson with the Lesson Studio

For anyone making a Curriculum V2 lesson after Suneet (2026-12-08). Suneet makes `AI02-N01` and `AI02-N02`: they are
the standard. You make the next lessons the same way. One lesson at a time, one session per lesson.

## What a lesson is (for now)

A lesson made here is three things, all checked by the Studio before Suneet sees them:
1. **The teaching deck:** the slides a live teacher teaches from, with short teacher notes.
2. **The AI examples:** every AI answer a slide shows, tested on the real picture AI and locked to that slide.
3. **A critique:** a fresh critic checks the deck against the lesson's plan before it goes to Suneet.

The in-app activities are built later, from the approved deck. You do not build them.

## Before you start (once)

- You need Claude Code on the web (claude.ai/code) and access to the GitHub repository `loadingpeacefully/class-lab`.
- Use a **plain Claude Code session**, not a thread inside a Claude project: a project thread starts without the
  Studio's tools.

## Each lesson, step by step

1. **Open a new session** on claude.ai/code. Repository: `loadingpeacefully/class-lab`. Branch: the lesson's own
   branch, `agent/studio-ai02-nNN` (for lesson 3: `agent/studio-ai02-n03`). Each lesson already has one.
2. **Type this** (change the lesson number):

   > Use the lesson-studio skill. Make lesson AI02-N03 from the approved module plan, in the same way and to the same
   > standard as the approved lessons N01 and N02. Start with studio_start_here.

3. **Let it work.** It reads the plan, the rules and Suneet's finished lessons, writes the slides, checks them, has a
   critic review them, tests every AI answer it shows, and fixes what the critic finds. It may ask you questions:
   answer them, or say "your call".
4. **When it says the lesson is sent to Suneet**, it gives you a pull request link. Send Suneet the link. You are done
   with that lesson until he comments.
5. **If Suneet asks for changes**, open a session on the same branch and type:

   > Use the lesson-studio skill. Suneet reviewed AI02-N03: read his comments with studio_get_feedback and fix them.

## Rules

- **One lesson per branch, one branch per session.** Never work on two lessons in one session.
- **Only Suneet merges.** Never merge a pull request, and never touch `claude/relaxed-galileo-vspgn` or `main` (the
  live app).
- **Before you stop**, ask the session to "save the work" (`studio_save_work`), so nothing lives only in the session.
- **If the session has no `studio_` tools**, you opened a project thread: close it and open a plain session (step 1).
- **Cost:** sessions use your Claude plan's usage limits; there is no separate bill.

## Where things are

- The module plan (what each lesson teaches): `docs/curriculum-v2/modules/AI02/MODULE-PLAN.md`.
- How a deck is made: `docs/curriculum-v2/modules/AI02/DECK-BRIEF.md`. The rule book: `docs/LESSON-RULES.md`.
- The tools: `tools/studio-mcp/README.md`.
