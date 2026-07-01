# Cohort + Subscription Experience — Concept v1

*Status: ideation draft for reaction. No code yet. Workstream A of the "paid project experience."*

## What we're designing
A **subscribed student** belongs to a **specific classroom (cohort)** that runs a
**structured, multi-project course**. Projects **unlock one at a time, at scheduled live
class sessions** — like a real weekly class, not a self-serve drip. Lesson 1 opens at the
first class; the next opens at the next session; the kid moves through a 10-project
storyline across the term.

This is the opposite of today's product, which is a single 45-min invite-only *demo* of
one project. We're turning that demo into the front door of a **paid, scheduled, season-long
class.**

## Grounding: what already exists vs. what's net-new
| Capability | Today | For this |
|---|---|---|
| Teacher → classroom → students (`classes`, `students`) | ✅ exists | reuse |
| Per-**project** progress (`student_progress` PK `(student_id, project_id)`) | ✅ exists (DB already multi-project!) | reuse — the hard part is done |
| Orgs / multi-tenancy | ✅ exists | reuse |
| One project pinned per room (`classes.project_id`) | ⚠️ hardcoded single | **replace** with a course + schedule |
| A **course/module** grouping ordered projects | ❌ none | **new** |
| A **schedule** (session dates) + **per-project unlock time** | ❌ none | **new** |
| **Subscription / entitlement** gate | ❌ none (invite-only) | **new** |

**The key insight:** the database already supports many projects per student. What's
missing is the *container* (a course), the *calendar* (sessions), and the *gate*
(subscription). All additive — no rewrite of the engine or progress model.

## Proposed data model (additive, grounded in existing tables)
```
courses                 (the storyline module — e.g. "Coding Fundamentals: Season 1")
  id, org_id, title, description, project_count

course_projects         (ordered list — the 10 projects)
  course_id, project_id (→ existing projects/lesson JSON), sequence (1..10), title

classes (existing)      ── add: course_id  (replaces single project_id)
                        ── a classroom now runs a COURSE, not one project

class_sessions          (the schedule — one row per live class)
  id, class_id, sequence, course_project_id, starts_at (tz!), duration_min, status

student_unlocks         (derived/cached, or computed at request time)
  student_id, project_id, unlocked_at   ← set when its session opens

subscriptions           (the gate)
  id, subject (student or org), plan, status, current_period_end, [stripe_*]
```
**Unlock rule (scheduled live cohort):** project N is unlocked for a student when
`class_sessions[N].starts_at <= now()` **and** the student's subscription is active. The
`/api/play/hello` response changes from "here is your one project" to "here is your course
map: which projects are unlocked, which are locked + when they open."

## The actors & their journeys

### Subscribed student (the hero)
1. Opens their play link → lands on a **Course Map** (not straight into one project).
2. Sees the 10-project storyline as a path: ✅ done · ▶️ unlocked-now · 🔒 locked (with a
   countdown "opens Tue 4:00pm — that's your next class!").
3. At class time, today's project is live; they build it (often with the teacher).
4. Finishes → it becomes a **replayable artifact** in their portfolio; the next node lights
   up as "opens at your next class."

### Parent (the payer — and the retention lever)
The demo-conversion data is unambiguous: **the differentiators are parent-facing, not
kid-facing.** Bake those mechanics into the *paid* experience so each session also renews
conviction:
- Every project ends in a **shareable artifact** ("your child published a real game") —
  the #1 conversion/retention marker.
- A scripted **"name the concept" beat** — the kid + screen announce *"I made a LOOP — the
  thing every engineer uses,"* so the parent registers learning, not play.
- A **between-sessions "Tonight's Mission"** (no new unlock needed) that proves the child
  can apply the concept solo — the real renewal trigger.
- A **parent-facing progress view**: concepts mastered, projects shipped, what's next.

### Teacher (runs the live cohort)
- Sees the class roster + the **session schedule**; today's session pins the project that's
  live for everyone.
- The unlock is *session-driven*: starting/holding session N is what opens project N. (Keeps
  the live-cohort feel and the teacher in control of pacing.)
- Mixed-pace handling per project (floor / headline / ceiling) carried over from the lesson
  plan, so slow and fast kids both finish.

## The core new screen — the Course Map (student)
```
  CODING ADVENTURE · Season 1            ⭐ 3 / 10 projects
  ┌───────────────────────────────────────────────────────┐
  │  ✅────✅────✅────▶️────🔒────🔒────🔒 ··· 🔒          │
  │   1     2     3    [4]    5     6     7        10        │
  │                    ▲                                     │
  │            "Patterns Made Easy"                          │
  │            🔓 OPEN NOW — your class is live!  [ Start ]  │
  │                                                          │
  │   next: "Catch the Birds"  🔒 opens Tue 4:00pm (in 2d)   │
  └───────────────────────────────────────────────────────┘
```
This screen — the season path with unlock states + countdowns to the next live class — is
the heart of the "paid, structured class" feeling. It's also where the storyline lives
(each node is a beat in the narrative).

## MVP vs. later
- **MVP (make the experience real):** course container + ordered projects + class schedule
  + scheduled unlock + the Course Map screen. Subscription can start as a **simple
  entitlement flag** (admin-granted) — real billing/Stripe is a separate, later track.
- **Later:** self-serve billing, parent dashboard, automated "Tonight's Mission" delivery,
  cohort analytics, make-up/absent handling, multi-course catalog.

## Open product decisions (for Suneet)
1. **Subscription unit:** does a *parent* subscribe a *child*, or a *school/org* subscribe a
   cohort? (Changes where the entitlement lives — student vs org.)
2. **What the subscription gates:** the whole course up front, or month-by-month? Does
   lapsing lock future projects only, or also the replayable past ones?
3. **Absent kid:** if a student misses session N, does project N auto-unlock anyway (catch
   up solo) or stay locked until they attend? (Live-cohort purists say attend; retention
   says let them catch up.)
4. **Unlock trigger precision:** strictly `session.starts_at <= now`, or teacher taps
   "open this project" live (manual gate, more control, less automation)?
5. **Billing now or later:** stub entitlement (admin flag) for the MVP, or wire real Stripe
   from the start?

## How this connects to the content (Workstream B)
The course's 10 projects ARE the BrightChamps Coding Fundamentals ladder, re-skinned as one
storyline — see `coding-fundamentals-10project-module.md`. Each project is a lesson JSON
validated by `pnpm validate:lessons`; the course just orders them and the schedule drips them.
