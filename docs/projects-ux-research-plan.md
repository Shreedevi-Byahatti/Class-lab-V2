# Projects page — UX research plan + use-case map (v1)

*Why this doc: we have been iterating the Projects surfaces visually. Before more polish,
this pins down WHO looks at each screen, WHAT they are trying to do, what every element
MEANS to them, and what we should test with real users vs fix immediately. Scope:
`/projects` (catalog, module detail, demo stage, showcase) on staging.*

---

## 1 · The audiences (three, not one)

| Audience | Age / context | Reads | Ignores | One job on this page |
|---|---|---|---|---|
| **Student (K–G2 core)** | 6–8, classroom, often shared device, early reader | Art, big titles, ONE glowing button, their own name | Minutes, concept names, grade labels, small text | "Where do I tap to play MY thing?" |
| **Teacher** | Prepping before class, or live with 20 kids | Lesson numbers, durations, concepts, grade fit, what's next | Gamification chrome (XP, gems) | "What is my class doing today / next, and can I rehearse it fast?" |
| **Parent (demo showcase)** | Over the kid's shoulder after a demo | Outcome proof ("finished!"), what a term looks like, credibility | Game chrome | "Was this real learning, and what does enrolling buy?" |

**The core rule that falls out:** every element on a student-visible surface is either
**kid-fuel** (story, art, one action) or **adult-metadata** (minutes, concepts, grade,
counts). Kid-fuel gets the visual budget; adult-metadata gets demoted (small, secondary,
or teacher-mode-only). Today the page mixes them at equal weight — that is the
"information level" problem.

---

## 2 · Use-case inventory (actor × state → what the screen must do)

Primary action = the ONE thing the screen should make unmissable. Verdict = current
staging build.

### Student — demo
| # | State | User's question | Primary action | Info needed | Verdict |
|---|---|---|---|---|---|
| U1 | First open of teacher's link | "What is this?" | ▶ Play (one button) | Title, art, teacher-picked framing | ✅ good |
| U2 | Returning, mid-project | "Continue my game" | ▶ Resume (same button, resumed) | Progress hint | ⚠️ button copy doesn't change ("Play now" vs resume) |
| U3 | Finished demo | "I did it!" (kid) / "what next" (parent) | Celebrate; parent path to plans | Proof of completion, what enrolling unlocks | ✅ built; copy tone to test with parents |

### Student — enrolled
| # | State | User's question | Primary action | Info needed | Verdict |
|---|---|---|---|---|---|
| U4 | First ever visit | "Where do I start?" | ▶ Start Lesson 1 (StartHero) | Which world, why exciting | ✅ built |
| U5 | **Mid-module (THE common case)** | "Take me back" | ▶ Continue Lesson N — ONE tap | Which lesson, tiny progress cue | ⚠️ works on home; **module hero breaks it (see audit A1)** |
| U6 | Module finished | "What's next?" | Next world / replay | Celebration, next-world pointer | ❌ not designed yet |
| U7 | Browsing the path ("what's coming?") | "What's after this?" | Tap a row → peek inside | Story order, states, art | ⚠️ right shape; adult-metadata too loud (A4, A5) |
| U8 | Wants an unlocked quick project | "Can I play something now?" | ▶ Play on a quick card | Which are open to me | ⚠️ paid-save-403 policy still open |

### Teacher
| # | State | User's question | Primary action | Info needed | Verdict |
|---|---|---|---|---|---|
| U9 | Prep: "what will my class do next?" | rehearse next lesson | Open lesson N | Lesson order, **minutes**, **concepts**, grade fit | ✅ mostly; minutes/concepts must STAY for teachers |
| U10 | Browsing other grades / courses | compare content | chip filters | grade bands, counts | ✅ new chip bar |
| U11 | Picking a demo to send home | choose + share | (share flow lives in Rooms) | time-to-complete, grade fit | ⚠️ fine here; cross-link to Rooms later |
| U12 | Live in class (projector) | "today's lesson, big" | open current lesson fast | class's current lesson | ❌ that's Rooms' job — don't overload Projects; add a cross-link |

### Empty / edge (built in the empty-state pass)
U13 grade with no worlds · U14 filter with nothing · U15 bad demo link · U16 finished-demo
with no catalog · U17 coming-soon teasers — ✅ all built; copy verify in study.

---

## 3 · Element-by-element meaning audit (the screenshot's card, then the rest)

**A1 — Module hero CTA ("▶ Start Lesson 1").** Three faults: (1) it duplicates row 1's
Start button visible right below; (2) it lies in state U5 — a kid mid-module gets "Start
Lesson 1" when the truthful action is "Continue Lesson 4"; (3) two glowing CTAs (hero +
row) split the "one obvious tap" rule. **Fix: hero CTA is state-aware and singular —
"▶ Continue Lesson N · Step x/y" (or Start Lesson 1 only when truly fresh) — and row CTAs
become quiet ghosts except the current row.**

**A2 — "0/9 done" + progress bar.** Same fact twice. Kids can't parse "0/9"; the bar
alone (with a fill) is the kid-signal. **Fix: bar + "x of 9" as one small label; drop the
duplicated counter.**

**A3 — "✦ NEW" badge on the module.** New relative to what? For a fresh account
everything is "new" — the badge carries no information and spends attention. **Fix: NEW
only when content is newly added to an existing account's shelf (catalog delta), not on
first sight of everything.**

**A4 — "MODULE · 9 LESSONS · GRADE 1-2" kicker.** "GRADE 1-2" is adult-metadata on a
student surface (a kid is already scoped to their grade — it answers no question they
have). **Fix: student sees "MODULE · 9 LESSONS"; grade chip renders in teacher mode
only.** (Already the rule on cards; the module hero violates it.)

**A5 — Concept chips ("Block Programming · Commands · Drawing with Code").** Adult
vocabulary. Kids don't choose based on "Commands"; teachers/parents do read it as
curriculum proof. **Fix: keep, but demote for students (smaller, muted, max 2) and keep
full for teacher mode. Long-term: kid-facing concept icons (🧭 🔁 🎨) instead of words.**

**A6 — Per-row "⏱ 45 min".** Useful to teachers (pacing) — noise to a 7-year-old, and
badly wrong per-lesson right now (every row says 45 min because it inherits the project
estimate; rows are ~10–15 min beats). **Fix: teacher-mode-only at row level until we have
honest per-lesson estimates.**

**A7 — "● You are here" on Lesson 1 with zero progress.** False state — the kid isn't
anywhere yet. **Fix: "here" marker only when any progress exists; a fresh module marks
row 1 "Up next / Start here".**

**A8 — Row chevron ("tap a step to see what's inside").** Right idea (future quiz/
checkpoint layers) — but a kid's tap on the ROW should go PLAY, not expand. **Fix: row
tap = primary action; chevron alone expands. Verify hit-targets in study T1.**

**A9 — Crumb "Projects / Modules / Coding Fundamentals".** "Modules" is not a place a
student ever navigated to. **Fix: student crumb = "← All projects"; full crumb is
teacher-only.**

**A10 — Duplicate module title path.** Hero says the story hook; the crumb + banner +
THE PATH label all repeat structure. Minor; tighten spacing, keep.

---

## 4 · The study (lightweight, this week — not a lab)

**T1 · Kid usability probe (n=3–5, 5 min each, staging paid link).** Tasks, observed
taps + hesitations, no prompting: (1) "find where you left off" (U5), (2) "start today's
lesson", (3) "show me what comes after". Success = ≤2 taps, no adult help. Watch: does
anyone read chips/minutes? Does the path metaphor read as a sequence?

**T2 · Teacher interviews (n=2–3, 15 min, screen-share staging).** Prompts: "It's the
night before class — walk me through what you'd tap." "What's missing before you'd use
this weekly?" "What on this screen do you never need?" Capture verbatims; count which
elements they point at (minutes/concepts predicted high-value).

**T3 · Parent probe (n=2, 5 min, finished-demo screen).** "What is this screen telling
you?" "What would you do next?" Success = they name the kid's achievement AND find the
plans path unaided; tone check on the enroll nudge (helpful vs salesy).

**Instrument staging first:** wire a minimal client event log (page view, tap target,
mode) into the existing policy-sink/audit pattern so T1 taps don't rely on note-taking.
(Server piece rides the existing events tables; staging-only flag.)

**Success bar to move on:** U1/U4/U5 in ≤2 taps unaided (kids); teachers name minutes+
concepts as useful and nothing as blocking; parents articulate the offer unprompted.

---

## 5 · Sequence — what happens when

1. **Now (heuristic fixes; no study needed — they're violations, not hypotheses):**
   A1 state-aware hero CTA · A2 dedupe counter · A4 grade chip teacher-only on hero ·
   A6 row minutes teacher-only · A7 honest "you are here" · A9 student crumb. Ship to
   staging behind the normal gates.
2. **Next:** instrument staging (tap events) → run T1–T3 → fold findings into a v2 of
   this doc with decisions (keep/kill per element).
3. **Test-don't-guess list (needs study, not opinion):** concept chips as icons vs words
   for kids (A5) · NEW-badge semantics (A3) · row-tap vs chevron split (A8) · demo
   resume copy (U2) · U6 module-finished celebration design.
4. **Deferred structural:** P7-lite bulk progress (real per-lesson states, feeds honest
   "you are here") · paid-on-demo save policy (U8) · Rooms cross-link for U12.

*Owner: Suneet. Build: agents on `staging` only. This doc lives beside the platform
checklist; fold study outcomes back here, not into a new doc.*
