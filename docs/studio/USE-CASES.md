# Lesson Studio: use cases and how each is solved (D-1, round 3)

**Status: draft, for review.** Routes below point at the round-4 mock (commit `9d43392c`). The round-5 mock covers A6, A7, A12, B1, B3, B5, B6, B9, C1, C3 and D1 to D3 on the real lessons; see `MCP-FLOW.md` section 5. Section I choice 1 is superseded by `MCP-FLOW.md` (drafts in git). Every situation Suneet, a reviewer or Claude Code will hit in the Studio: how it is
handled, where it shows in the mocks (`docs/design/studio/index.html`, routes below), and what is still a decision.
Facts about today's code cite `file:line`. **Decide** marks what Suneet chooses; section I lists those choices.

---

## A. Making a lesson

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| A1 | See all modules and where each stands | Modules: one table (module, grade, lessons, status), a search box and a grade filter. | `#/modules` |
| A2 | See every lesson in a module | The module's lessons: one table (number, lesson, status in plain words, last change). A row opens the lesson editor. | `#/module` |
| A3 | New lesson from a curriculum row | The AI drafts the plan from the row's skills and evidence; the lesson starts at Lesson plan. | `#/new` |
| A4 | New lesson by copying one | Copies steps and boards with a new id; pictures are linked, not copied. The reuse rule runs again: a copied board that reads another lesson's work fails. | `#/new` |
| A5 | Blank lesson | Starts with the six anchors only. | `#/new` |
| A6 | Edit one step | Click the step in the editor's step list. The canvas shows it as a child sees it; the fields are on the right (title with a 23-character counter, kind, minutes, then board, picture, cards and teacher notes, each folded until needed). Changes save as you type; an edit reopens only the stage it touches. | `#/lesson` |
| A7 | Add, remove or reorder steps | "+ Add step" at the end of the step list; drag to reorder. Anchors and minutes are re-checked. A step keeps its id when its title changes, so children's progress is not lost. | `#/lesson` |
| A8 | Make a board | Select a step that has a board: its data is in the field panel, the live board is on the canvas, with Start, Wrong and Right states and Laptop, Tablet and Big sizes. The teacher's key reads the right answer from this data. | `#/lesson/s/7/wrong` |
| A9 | No template fits the board | "Request a template". It becomes an engineering task; boards that need it show "Waits for TR-1". Nobody hand-builds a one-off board. | `#/lesson/s/10` |
| A10 | Reuse a picture | Picture library with search and "used in". Each picture in a lesson is checked against its words. | `#/menu`, `#/lesson/s/12` |
| A11 | New art | A cost quote first; Suneet approves; then it is made (S6 default). | `#/lesson/s/12` |
| A12 | Teacher notes | Switch the canvas to Teacher: the rail shows the brief and the key, and the field panel opens Teacher notes. A missing teaching line is marked in the step list and fails a check (K1). The key is built from the answers, never typed. | `#/lesson/s/10/teacher` |
| A13 | One lesson uses another's work | The module's "⋯" menu, "What lessons hand on": each lesson that uses earlier work, the labeled fallback, and "Needs K2". A use with no fallback fails. | `#/module/carry` |

## B. Changing a lesson: the ways in, one way out

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| B1 | Change it in the editors | The default: the editor's field panel, or click the words on the canvas. Built first. | `#/lesson` |
| B2 | Change it by asking the AI | A chat panel on the lesson. The AI proposes a change as a diff; accepting makes a new version. It goes through the AI gate (child safety, cost caps) and is built after the editors. | `#/lesson/ai` |
| B3 | Change it from Claude Code | The Studio's MCP server offers `list_modules`, `list_lessons`, `read_lesson`, `propose_change`, `run_checks` and `preview_link`. It never offers approve, build, merge or delete. A change arrives as a draft version for a person to accept, and the session is attached to that version. | `#/lesson/versions` |
| B4 | Edit the lesson's JSON directly | Lesson "⋯" menu, "View code", then "Edit JSON". It saves as a new version and runs the same checks; a broken file cannot be saved. **Decide:** admins only (recommended). | `#/lesson/code` |
| B5 | See exactly what changed | Every save is a version. Compare any two: the JSON diff, plus a plain-words summary. | `#/lesson/versions` |
| B6 | Undo a change | "Restore" on an old version makes a new draft from it. History is never rewritten. | `#/lesson/versions` |
| B7 | Two people edit the same lesson | One open draft per lesson; others can look and comment. **Decide:** a lock (recommended) or merging two drafts. | Lesson bar |
| B8 | The lesson file changed outside the Studio | Someone edits the JSON in GitHub or locally without MCP. Build notices the file is not what the draft started from, shows a banner, and offers "compare and bring in". Nothing is overwritten silently. | `#/lesson/conflict` |
| B9 | Where do I see the code? | Lesson "⋯" menu, "View code": the lesson's JSON for the draft, staging and live, and what else Build writes (a line in `index.json`, the module entry, picture paths). "Open in GitHub" works once the build PR exists. | `#/lesson/code` |

Whichever way a change is made, it reaches children the same way: draft, checks, a person approves, Build opens a PR,
it is played on staging, and Suneet merges.

## C. Seeing it as a child and as a teacher

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| C1 | One step, as a child or a teacher | The real player and template, fed the step's draft data. The editor's canvas has a Child or Teacher switch; the teacher view adds the brief and the key. | `#/lesson`, `#/lesson/s/10/teacher` |
| C2 | One board at three window sizes | The canvas's Laptop, Tablet and Big switch, each at its true shape. | `#/lesson/s/7/child/1194` |
| C3 | Play the whole draft from start to end | **Not possible today without a build.** Lessons are compiled into the app: the player loads `@/data/projects/${id}.json` through a build-time import (`TopNav.tsx:54`, `RoomDetailPage.tsx:88`). A draft that is not a file cannot be played. Two fixes: (a) **draft preview (P1)**, a staging-only mode where the player loads a lesson from the Studio's API; (b) wait for the Vercel preview of the build PR, minutes per change. **Decide:** P1 (recommended); (b) stays as the last check. | `#/lesson/play` |
| C4 | Onboarding slides | **Not possible today without code.** Onboarding is a TypeScript file per lesson, wired by id (`onboarding.ts:416-423`). The Studio should not write TypeScript. **Decide:** widen K3 to move onboarding into the lesson file (recommended); otherwise onboarding stays hand-coded. | The editor's "Opening story", and View code |

## D. Shipping

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| D1 | Turn an approved draft into files | Build writes the files on a branch and opens a PR to `staging`. CI runs `pnpm validate:lessons`, typecheck and build. | `#/menu` |
| D2 | Check it on staging, then ship | Suneet plays it on the staging app as a child and as a teacher and merges; a second PR takes it to production. Deploy = merge; live in about a minute. | `#/menu` |
| D3 | What is where | The status pill on each lesson (Drafted, In review, On staging, Live), and Releases in the avatar menu for every build and code PR. | `#/lesson/status`, `#/menu` |
| D4 | Undo a release | Revert the merge (Vercel redeploys), or restore an older version and ship that. | `#/menu`, `#/lesson/versions` |
| D5 | A lesson needs a code change first | Releases (avatar menu) lists K1, K2, K3 and template requests as engineering PRs. The module page says why staging is blocked; a blocked lesson's status reads "Waiting for code". | `#/module/blocked` |

## E. Changing a lesson children already use

No AI02 lesson is live yet; these are designed now so the first live fix is not improvised.

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| E1 | Fix words only (a typo, a caption, a teacher note) | Fast lane: checks, Suneet approves, PR to production. Children keep their place. The Studio allows the fast lane only when the diff changes text fields and nothing else; any other change takes the full lane. | `#/lesson/live` |
| E2 | Change what a step asks the child to do | Same step id. Suneet chooses whether children who finished it must do it again: that sets a new `revision` on the step, and a finished step with an old revision no longer counts as done (`schema.ts:2041-2046`, `lib/taskRevision.ts:13-25`). | `#/lesson/live` |
| E3 | Add, remove or reorder steps | Safe for a child partway through: a stored step that no longer exists resumes them at their first unfinished step (`ProjectWorkspacePage.tsx:539-555`). Full lane, staging first. | `#/lesson/live` |
| E4 | Rename a lesson's id | Blocked once the lesson reaches staging. Children's progress is saved under the lesson id (`student_progress.project_id`, read at `play.routes.ts:82`). Titles can change freely. | `#/new` (id field) |
| E5 | Retire a lesson | Never deleted. Archived: hidden from new rooms, still playable for rooms that use it. **Decide:** confirm. | Lesson menu |
| E6 | A teacher finds a mistake mid-class | A finding on that lesson and step; if it is words only, the E1 fast lane. | `#/lesson/issues` |

## F. Reviewing and the team

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| F1 | What needs me | The inbox icon in the top bar, with a count: boards to approve, drafts from Claude Code, picture costs. | `#/inbox` |
| F2 | Problems found | The lesson's issues pill: failing checks, and findings from reviewers, QA play and teachers. A red dot marks each step with a problem. A P0 blocks staging. | `#/lesson/issues` |
| F3 | Who may do what | Admin approves everything; a reviewer approves plan, learning and teacher notes; the Studio AI only drafts; Claude Code acts as the signed-in person but never approves. | `#/menu` |
| F4 | Keep the Studio away from children | Staging app only, members only, server flag that fails closed. A non-member sees "Ask Suneet". | `#/menu`, `#/noaccess` |
| F5 | Who did what | Activity, with AI and Claude Code actions marked. | `#/menu` |

## G. When the curriculum or the rules change

| # | Use case | How the Studio solves it | Where you reach it |
| --- | --- | --- | --- |
| G1 | The curriculum rows change | The module's "⋯" menu, "Re-import curriculum rows", shows the changed rows and their effect. Approved lessons are never overwritten: a changed row raises a finding; a lesson still drafting gets a fresh draft. Maths rows are skipped. | `#/module/more` |
| G2 | A lesson rule changes | The rule is edited in `docs/LESSON-RULES.md` by PR. The checks re-run on every lesson; new failures become findings. The Studio keeps no copy of the rules. | `#/menu` |

## H. When something fails

| # | Use case | How the Studio solves it |
| --- | --- | --- |
| H1 | An AI draft fails or times out | The last saved version stays; nothing half-saved; retry. |
| H2 | The Studio says "passing" but CI fails | Designed out: the Studio runs the repo's own check scripts, the ones behind `pnpm validate:lessons`, on the draft. **Decide:** confirm the checks are run as the repo's scripts, not rewritten. |
| H3 | Picture costs run over | A spend cap per member and a quote per batch; over the cap is refused. |
| H4 | Staging is down | The Studio is down with it; production is untouched. Drafts live in the staging database (section I, choice 1). |

---

## I. Choices for Suneet (I recommend the first option in each)

1. **Where drafts live.** (a) Tables in the staging database; Build turns an approved draft into files. Fast and
   simple. (b) A git branch per lesson. One source of truth, but slow and full of merge conflicts.
2. **Draft preview (P1).** New, staging-only code so the player can play a draft lesson. Without it, every
   whole-lesson check waits for a Vercel build. It joins K1-K3 as a code change, and its plan goes to the lead first.
3. **Widen K3 to onboarding.** Move onboarding slides into the lesson file. Without it the Studio cannot make
   onboarding at all.
4. **Raw JSON editing.** Admins only. If it is needed often, the editors are missing something; that is a finding.
5. **One open draft per lesson,** with a lock.
6. **A fast lane for live lessons,** allowed only when the diff changes text fields alone.
7. **Retire, never delete,** a lesson that has reached staging.
