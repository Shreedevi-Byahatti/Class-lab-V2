# Authoring rules the Studio must enforce

The rules are **not** restated here; this page says where they live and what the Studio must do with them. The
canonical rule books win over anything else, including this page.

## The rule books (read all three in full)

| File | What it rules |
| --- | --- |
| `docs/LESSON-RULES.md` | Everything about a lesson: class format, the six anchors, learning slides, boards and puzzles, quizzes, code steps, art and pictures, words on screen, the teacher's side, AI and child safety, QA, how work flows. |
| `docs/ai-studio/g1-2/PLAY-DESIGN-RULES.md` | Grades 1-2 quizzes and boards: design tokens, the only allowed text sizes, layouts that follow the answers, the Check button, the feedback strip, preview pages. |
| `docs/ai-studio/g1-2/authoring-guide.md` | How a Grades 1-2 lesson is authored on the engine, including which steps play in LabConcepts (teaching, quizzes) and which in Studio activity mode (pure puzzles). |

## What each rule becomes in the Studio

Every stage page shows the rules that apply to it as a checklist. Where a rule can be checked by a script, the Studio
runs the check and shows the result; the rest are checklist items a reviewer ticks with a note.

| Rule (see the rule books) | Studio behaviour |
| --- | --- |
| Design in passes, each agreed before the next: core learning only, then examples, then story and activities | Stages in this order; a stage cannot start until the one before is approved. The learning stage holds concepts only. |
| Six anchors: introduction, unplugged, debug, quiz of 3, quiz of 5, summary; everything else flexible | Lesson-plan stage shows the six slots; automated check on the built lesson. No fixed step count. |
| Keep the learning slides; they are the live teacher's explain time | Never suggest cutting learning slides to fix pacing; flag thin ideas instead. |
| One step per screen; one decision visible at a time | Board studio previews every board state; reviewer checklist item per board. |
| The six layers of a board; only tappable things look tappable; answers never on the picture's row | Board studio uses the real templates; automated check that only buttons carry borders inside an activity display. |
| Puzzles look like puzzles; not one frame stamped on every board | Board storyboard step (what it teaches, why it may confuse, three frames) before any build. |
| Picture minimums (at least 4 onboarding, 4-5 in-lesson story, 9-10 total) and every picture matches its words | Picture library counts per lesson; each picture is approved against the exact words of every slide that uses it. Art costs money: show the cost and ask before generating. |
| Standard text sizes only; never scale text | Preview at 1470x695 and 1194x834 only shows real sizes. |
| Teacher layer (Suneet, 2026-12-03): the 🗝️ key shows **answers only**, derived from the lesson, never retyped. Teaching guidance lives in the **teacher notes** on the right rail (teacher-only), which every paid lesson gets, as in the benchmark lessons | Teacher stage edits the notes per step; the key is generated. The rail preview shows the teacher view and the child view side by side. |
| Lesson length: planned for 50-60 minutes of a 60-minute class | Show the planned minutes per step and per lesson; under 50 is a finding. |
| Classes are remote (teacher and children on a video call); the rail shows what is new now, never prep lists or invented banners | No field for materials or prep banners; nothing is added to a lesson or the rail that nobody asked for. |
| Concy is the help chat for when no teacher is there; it never teaches or narrates | No Concy narration or hosting in drafts. Where AI is allowed in a module is set by Curriculum V2's AI Access column. |
| Gates pass AND someone plays it as a child and as a teacher; layout faults are defects; every review ends with "Found this run" | QA stage holds play logs per step, findings with severity, and the "Found this run" list. |
| US English, plain words, no em dashes; no "ClassLab" in anything children, parents or the public see (the public name is Codebr{AI}ns) | Automated copy checks on every draft. |

## The benchmark

Teach the Machine Lessons 1-5 (`doodle-l1-meet-ai` ... `doodle-l5-make-better`, Grades 1-2) are Suneet's quality
bar for every new lesson: curated learning slides, board templates, picture minimums, rail teacher notes. New modules
are written from scratch and must be at least this good; their pictures and boards may be reused where they fit.
