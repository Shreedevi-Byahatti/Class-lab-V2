# Studio: design first, then build backwards

Added 2026-12-03 at Suneet's request. This **replaces the task order in HANDOVER.md section 6 after T1**. The decisions
in HANDOVER.md section 4 (D1-D4, pilot AI02, staging only) still stand.

Suneet's direction: start from the **end state**. First design what the Studio looks like and how a person uses it,
end to end, and agree it. Only then work backwards into the data model, the routes and the checks. Nothing technical is
built before the design is approved.

## Before any design: full context

You must know the product as well as the people who built its lessons. Read, in this order:

1. `docs/studio/CONTEXT.md`: the map of ClassLab: every Grades 1-5 lesson and module, the demo lessons, the lesson
   anatomy, every board template, the right rail, the teacher surfaces, admin and preview pages, the design system.
2. `docs/studio/AUTHORING-RULES.md`: Suneet's rules for lessons, slides, boards, pictures and the teacher layer. The
   Studio must turn these into checklists and checks.
3. `docs/studio/FEEDBACK.md`: extra feedback Suneet will add; incorporate every item.
4. Then look at the real thing, not only the files: open the lesson JSON, the slides and the board components that
   `CONTEXT.md` points to for the benchmark (Teach the Machine `doodle-l1-meet-ai` ... `doodle-l5-make-better`), one
   Blip / My Hatch lesson and one coding demo lesson, and the preview harness pages it lists.

**Readiness check (the G1-5 session runs it).** Before designing, add `docs/studio/CONTEXT-CHECK.md` to your kickoff PR
answering, from the repo and with file paths: (a) how a Grades 1-2 lesson is put together step by step, from onboarding
to summary; (b) the board templates and which lesson uses which; (c) what the right rail shows a teacher and a child;
(d) where demo and paid lessons differ; (e) the six lesson anchors and the picture minimums; (f) how a lesson reaches
children today (files, checks, PR, staging, production). The G1-5 session marks each answer correct or not; design
starts when all six are correct. **Status: passed on 2026-12-03** (`ANSWERS-CONTEXT-CHECK.md`).

## The design task (D-1): the Studio's end state

Deliver `docs/design/studio/` as clickable static HTML mock screens (no backend) plus `docs/studio/DESIGN.md`. Use
ClassLab's own design system (tokens and components named in `CONTEXT.md`); no new visual language.

It must answer:

1. **Where the Studio lives.** Inside ClassLab (for example an `/studio` area for admins and authors, next to the
   existing admin and settings pages) or a separate app. Recommend one with reasons: auth reuse, the lesson player and
   board templates for live preview, deploy risk, staging-only gate. Suneet decides.
2. **The end-to-end flow** a person follows, from "a module row in Curriculum V2" to "a lesson live for children":
   every stage in `PLAN.md` section 5, who acts at each one, what they see, and what approval looks like.
3. **The screens** in `PLAN.md` section 6, each as a mock with realistic content (never lorem ipsum): the new AI02
   module being authored from the curriculum's AI02 rows, held against the benchmark lessons: pipeline board, curriculum import, module page, lesson page with its stage tabs, board studio with
   live preview at the three window sizes, picture library, findings inbox, rules page, activity log.
4. **Live preview.** How an author sees a slide, a board and the right rail exactly as a child and as a teacher will,
   using the real player and templates.
5. **What the AI drafts and what a person must approve,** stage by stage.
6. **One lesson, outside the full pipeline (Suneet's question, 2026-12-03).** Suneet must be able to create one new
   lesson, or change one existing lesson, without running a whole module through every stage. Design:
   - **The buttons.** "New lesson" (from a curriculum row, or blank) and "Edit lesson" on any built lesson. Editing an
     approved lesson reopens only the stages the change touches (for example: edit one board, so Boards reopens and
     Build, QA and Staging rerun); every other stage stays approved.
   - **Ways to make the change,** all landing in the same place: (a) edit directly in the stage editors;
     (b) **chat inside the Studio**: a panel on the lesson page where Suneet types a request ("make step 4 one
     question per screen") and the AI proposes the change as a visible diff against the draft, which he accepts or
     rejects; (c) an **MCP server** exposing the Studio (list and read lessons, propose a change, run checks, open the
     PR), so Claude Code or a Claude chat can work on a lesson from outside with the same rules.
   - **One path to children, whichever way the change was made:** the change becomes a draft, the checks run, a
     person approves, Build writes the lesson files and opens a PR, it is played on staging, Suneet merges. No route
     writes to production directly.
   - Show each of (a), (b) and (c) in the mocks with a real example on an AI02 lesson, and recommend which to build
     first. Phase the AI chat and the MCP after the manual editors (both call AI, so both go through the AI gate in
     `CLAUDE.md`: child safety, cost caps).

Mock every screen at 1470x695 (Suneet's laptop) and 1194x834 (tablet). Review gate: Suneet approves the design; the G1-5
session reviews it against `AUTHORING-RULES.md` and `CONTEXT.md` first.

## Then backwards (only after the design is approved)

| Step | Output |
| --- | --- |
| D-2 | Data model and routes derived from the approved screens: tables, server checks, the staging-only gate, how "Build" writes lesson files and opens a PR. A migration draft Suneet applies to staging by hand. |
| D-3 | The foundations the screens need: the curriculum import from `docs/curriculum-v2/` and the automated lesson-shape checks (former tasks T3 and T2). |
| D-4 | The Studio shell on staging, screen by screen, in the order the design puts them. |

Each step is its own small PR against `staging`, reviewed by the G1-5 session and approved by Suneet.
