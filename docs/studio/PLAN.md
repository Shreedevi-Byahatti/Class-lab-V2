# Codebr{AI}ns Studio: a CMS for building modules and lessons

Plan written 2026-11-30; decisions filled in 2026-12-03 (section 9). Nothing of the Studio is built yet.

**Status 2026-12-03**
- The lesson rules are merged: `docs/LESSON-RULES.md` is on production. One lesson = one 60-minute class.
- The curriculum is final: Curriculum V2, exported to `docs/curriculum-v2/` (see its README).
- The builder is a Claude Code session working in this GitHub repo; the G1-5 AI Studio session is PM and QA.
- Start with `docs/studio/HANDOVER.md`.

## 1. What we are building, in one line

A login-protected **Studio** inside ClassLab where a module goes from "idea in the curriculum sheet" to "lesson
live for children", one approved stage at a time. Every draft, approval, picture, finding and change is recorded in one
place instead of in chat and Downloads folders.

It copies what works in Adhyayan's CMS (a clear content tree, statuses, a change log, templates with data) and adds
what Adhyayan does not have and our Teach the Machine build needed most: planning stages, approvals with comments,
board and art review, QA findings, and AI-drafted content.

## 2. How Teach the Machine L1-L5 was actually built (the process we are encoding)

Reconstructed from the repo, the lesson rules and the working notes. Suneet approved almost every step by eye, in chat.

| # | Stage | What came out | Gate |
|---|---|---|---|
| 0 | Curriculum direction | Band curriculum (Grades 1-2 doc), one class = one lesson, a real "tangible outcome" | Suneet |
| 1 | Module outline + objectives | One row per lesson (the contract), learning objectives, module variety table | Critique by the other session, then Suneet |
| 2 | Learning content, pass 1 | Teaching-only decks (HTML slides, 14-19 per lesson; not Google Slides) | Deck critique, Suneet |
| 3 | Examples, pass 2 | Real examples pinned on the real engine (tests), never typed | Engine tests |
| 4 | Story, pass 3a | Story outline, onboarding slides; captions never state an AI result | Suneet |
| 5 | Art | Image plan, fal batches from a cast sheet + style master, fit-checked at 3 screen sizes | Suneet approves every set (costs money) |
| 6 | Activities, pass 3b | Each board storyboarded, then built as data for the shared templates (ChoiceTiles, MatchLinks, ...) | Board-by-board approval on one review page |
| 7 | Learning slides in the app | Coded diagrams, previewed on `/preview-learn.html` | Suneet |
| 8 | Lesson file | A ~500-line builder script per lesson writes the lesson JSON + onboarding + registrations | Automated checks |
| 9 | Teacher layer | Teacher brief on the rail, `teaches`, two teacher points, teacher key | Rail tests |
| 10 | Automated gates | typecheck, build, validate:lessons (13 sub-checks), client tests, catalog check, look-only audit | Must be green |
| 11 | Played QA | Child play (wrong answers first, 2 window sizes), teacher play with notes open, "Found this run" | Findings fixed |
| 12 | External critique | The other session critiques every pass to a no-P0 bar | No P0 left |
| 13 | Staging | Client-only branch, seeded room + paid student, Suneet plays it | Suneet |
| 14 | Prod | Port to a branch from prod, PR, release checks, play on prod | Only Suneet merges |

**Where it hurt (what the Studio must fix):** approvals lived only in chat; each lesson needed a hand-written builder
script; teacher text had to be edited in two places; art review was contact sheets in Downloads; the board review page
was a throwaway script; play logs were loose files; the lesson rules sit on an unmerged branch; and the
lesson length is inconsistent (the rules say 60 minutes, a test pins 45).

Not found: any videos for this module, or Google Slides. If either was part of it, it slots in as its own stage.

## 3. Key decisions (my recommendation first)

### D1. Lessons stay as files in the code; the Studio writes them and opens a change for approval

**Recommended.** Today a lesson is a JSON file baked into the app, and it reaches children only when a code change is
merged. The Studio keeps that: when a lesson is ready it **generates the lesson files and opens a pull request** to
staging (and later to prod). The pull request stays the safety gate, and every existing check still runs.

The alternative is to store lessons in the database and serve them live. That gives instant publishing, but it moves
every content edit into the "critical" risk class: the app has no server-side check of published status today, the
lesson player expects bundled files, and a bad edit would reach live classrooms with no review. We can add a small
"publish/unpublish without a deploy" switch later (the code already has a hook for it), once the Studio is proven.

### D2. The Studio runs on staging first

The Studio is an internal tool. It can live on the staging app with the staging database, so building and testing it
can never touch real classrooms or real data. Its only output to production is a pull request. Whether it ever needs to
run on prod is a later call.

### D3. Real login, checked on the server

Adhyayan's CMS checks passwords inside the web page (they ship in the page itself) and its content server has no access
checks at all. We will not copy that. The Studio uses ClassLab's existing teacher sign-in, and the server checks a
`studio_members` list (same pattern as the invite managers list) with three roles:
- **Admin** (Suneet): approves stages, publishes, manages members.
- **Editor**: drafts and edits; cannot approve their own stage or publish.
- **Reviewer**: comments, plays, logs findings; read-only otherwise.

### D4. AI drafts, people approve

Every stage has a "draft" action. Phase 1: drafts are written by the builder Claude session (the "other chat") from
the Studio's brief and rules, and pasted or pushed back in. Phase 2: a server-side "Generate draft" button calls the
model directly with the module brief, the approved earlier stages and the lesson rules as context, with spend caps and
the child-safety checks. No stage moves forward without a human approval.

## 4. The content tree

```
Curriculum   (band: Grades 1-2 / 3-5 / 6-8; demo or paid)          -> catalog curricula.json
  Module     (storyline, capstone, objectives, lesson table)        -> catalog modules.json + module manifest
    Lesson   (row: number, title, concept, objective, outcome)      -> lesson JSON (project)
      Step   (anchor tag, step type, beats, board or quiz)          -> task in the lesson JSON
        Board    (template + data, storyboard, approval)
        Picture  (slot, caption it must match, size checks)
      Onboarding slides, teacher brief, teacher key                -> onboarding .ts, rail fields, teacherKey
```

The Studio's database holds the **working state**: briefs, drafts, versions, approvals, comments, pictures under review,
findings. The lesson files in the code remain the **published truth**.

## 5. The pipeline, as Studio stages

Each lesson (and the module itself) moves through these stages. Every stage has: a status (Not started, Drafting, In
review, Changes requested, Approved), an owner, the artifacts, a comment thread, a version history, and the rules that
apply to it shown as a checklist.

**Module level**
1. **Direction**: import the module's rows from the curriculum Google Sheet.
2. **Module brief**: storyline, capstone (what the child owns at the end), objectives, one row per lesson, the variety
   check. Approve.

**Lesson level**
3. **Lesson plan**: the 5-section plan and the six anchors (intro, unplugged, debug, 3-question quiz, 5-question quiz,
   summary). Approve.
4. **Learning content**: teaching only, slide by slide. Approve.
5. **Examples**: real examples, pinned on the real engine where the lesson uses one. Approve.
6. **Story + onboarding**: at least 4 onboarding pictures, captions that never state an AI result. Approve.
7. **Boards and puzzles**: storyboard first (what it teaches, why it might confuse, three frames), then template + data,
   previewed live with the real templates. Approve board by board.
8. **Pictures**: image plan, generate (cost shown before spending), preview at the 3 window sizes, "picture matches the
   words" check. Approve each set.
9. **Teacher layer**: teacher brief, `teaches`, teacher points, teacher key. Approve.
10. **Build**: generate the lesson JSON, onboarding and registrations; run every automated check; show the results.
11. **QA**: child play and teacher play; findings logged per step with severity; the "Found this run" list.
12. **Critique**: external review findings in the same inbox; no P0 open.
13. **Staging**: open the pull request to staging; Suneet plays it there.
14. **Prod**: open the pull request to prod; release checks; play on prod. Only Suneet merges.

## 6. Screens

1. **Sign in**: the existing ClassLab sign-in; non-members see "Ask Suneet for access".
2. **Pipeline board**: every module as a row, stages as columns, colored by status; "waiting on me" filter.
3. **Curriculum**: bands and their modules; "Import from Google Sheet".
4. **Module page**: brief, storyline, capstone, the lesson table (one row per lesson with its stage progress), variety
   check, module-level comments and history.
5. **Lesson page**: tabs for Plan, Learning, Examples, Story, Boards, Pictures, Teacher, Build, QA, History. Each tab shows
   the stage status, the draft, the rules checklist and Approve / Request changes.
6. **Board studio**: pick a template, edit its data, live preview at the 3 window sizes, the six board layers checked.
7. **Picture library**: every picture with its slot, caption, size previews, cost, approval; regenerate with a note.
8. **Findings inbox**: all QA and critique findings, filterable by module, lesson, step, severity, status.
9. **Rules**: the lesson rules as one canonical page, the same text the generator and the checks use.
10. **Activity log**: every change, who made it, when, with a note (required after publishing, as in Adhyayan).

Actions on the pages: Generate draft, Request review, Approve, Request changes, Run checks, Preview, Open staging PR,
Open prod PR.

## 7. Who does what (the two chats + Suneet)

- **Suneet**: decides direction, approves every stage, merges.
- **Builder chat** (the other chat): drafts each stage from the Studio brief and the rules; builds the Studio itself in
  small pull requests.
- **This chat** (PM + QA): writes the briefs and acceptance checks for each piece of work, reviews what the builder
  produces against the rules, plays it as a child and as a teacher, and keeps the findings list. It flags drift early
  instead of at the end.

How the hand-off works depends on where the builder chat runs. A claude.ai Project can draft content and documents
from files we upload, but cannot change the ClassLab code. A Claude Code session on this Mac can do both. Building
the Studio itself needs the second.

## 8. Build order

| Phase | What | Risk class | Done when |
|---|---|---|---|
| P0 | Foundations: merge the lesson rules into the repo as the one source; settle 45 vs 60 minutes; add a lesson-shape check (anchors, beat caps, picture counts) to `validate:lessons` | Content tooling | Checks pass on L1-L5 |
| P1 | Studio shell on staging: sign-in + members, pipeline board, curriculum import from the Sheet, module page, lesson rows, stage status + approvals + comments + history | New tables (staging DB only) | Pilot module tracked end to end |
| P2 | Editors + export: plan/learning/story/teacher editors; "Build" writes lesson files and opens a staging PR | Logic | One lesson exported, checks green, played on staging |
| P3 | Board studio + picture library + findings inbox | Logic | Pilot lesson's boards and pictures approved in the Studio |
| P4 | In-Studio AI drafts with spend caps and safety checks | AI | Draft quality reviewed on the pilot module |

**Pilot:** the next module from the curriculum sheet, run through the Studio from Direction to staging.

## 9. Decisions (answered by Suneet, 2026-12-03)

| # | Question | Answer |
| --- | --- | --- |
| 1 | The curriculum source | Google Sheet "Codebr{AI}ns Modules & Projects", tabs ending in `v2` (Curriculum V2). Exported to `docs/curriculum-v2/` as CSV; the Studio imports from those files, so it needs no Google access. |
| 2 | Where the builder runs | Claude Code on the web, in this GitHub repo. It can change code and open PRs; it has no keys. |
| 3 | D1 and D2 | Approved. Lessons stay as files and the Studio opens PRs; the Studio runs on staging only. |
| 4 | Lesson length | One lesson per 60-minute class, planned for 50-60 minutes; 150 lessons per band. |
| 5 | Videos, Google Slides | Not part of the pipeline for now. |
| 6 | Access and roles | Suneet is Admin. Others: not decided yet; build the roles, add people later. |
| 7 | Pilot module | **AI02 Teach the Machine** (Grades 1-2), **authored from scratch** from Curriculum V2; its lesson count may change. The current Teach the Machine Lessons 1-5 (`doodle-l1-meet-ai` ... `doodle-l5-make-better`) are the quality benchmark; their pictures and boards may be reused. Existing `doodle-*` files are never edited. |
| 8 | Build order | Design the finished Studio first, then work backwards (`DESIGN-FIRST.md`). |
| 9 | Scope | Coding only: ignore every maths lesson and module. |
| 10 | Teacher key | Answers only. Teaching guidance lives in the teacher notes on the right rail, which every paid lesson gets. |

### What Curriculum V2 gives the Studio's import

- **Curriculum Master v2:** one row per module (48 core + 10 bridges), in the order children take them, with band,
  module number, module ID, bridge yes/no, track, lessons, AI access, environment, flagship project, learning outcomes,
  why the module exists, prerequisites and exit evidence.
- **Lesson Master v2:** 526 lesson rows (450 core + 76 bridge) with lesson ID, title, goal, skills taught for the first
  time, skills practiced, how practiced skills are used, project piece and AI access.
- **Skill Master v2:** 472 skills with ID (`<module>-S<n>`), definition, prerequisites, mastery evidence, best standard
  match, and the lessons that introduce, practice and assess each one.
- **Standards v2** (814 skill-to-standard matches, official wording verbatim) and **Coverage v2** (423 rows: the Notion
  topic plan and CSTA 2026, each with the skills that cover it).
- Skills are first-class in the content tree: a lesson introduces and practices skill IDs, and QA checks each skill.

## 10. Confidence

- **Verified** (read in code or files): the lesson JSON + schema + catalog model, three separate status axes, no
  lesson content in the database, admin = an email allowlist, the invite-managers pattern, the existing checks and
  scripts, the staging app and database exist, `setCatalogSnapshot` exists but nothing calls it; Adhyayan's tree,
  statuses, cloned-task drafts, version log, browser-side login and unprotected content server.
- **Inferred**: the L1-L5 stage order (from notes and files, not from watching it happen); that a staging-hosted Studio
  is acceptable for authoring.
- **Guessing / needs Suneet**: the contents of the curriculum sheet; where the builder chat runs; whether videos belong
  in the pipeline.
