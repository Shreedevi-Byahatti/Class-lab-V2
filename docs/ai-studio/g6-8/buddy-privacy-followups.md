# Buddy privacy + safety: follow-ups (not blocking the merge)

Written 2026-11-02 after G1-5 re-review #5 of `agent/buddy-monitor-not-block`
(8c11e965, fixed at 9e9a67d5). Suneet asked both sessions to stop spending
rounds on Buddy: re-review #5 was the last full round, and only a P0 (help lost
vs staging/e91d8b40, or a help screen on a plant question) blocks the merge.
Everything below was found and agreed as NOT a P0. It is one list, so the next
person picks it up instead of re-finding it.

The tests that pin today's behaviour: `api/_buddy/privacy.table.test.ts`
(rows marked `known`). Evidence from the reviews: G1-5's scratchpad `probes4/`
and `probes5/` (cmp5, alerts5, tbl5, attr5, perf5).

## Safety: help-path gaps (no help in simulation; live depends on the real vendor, untested, no paid calls)

Each needs Suneet's yes before it goes into our own rules (2026-11-02 he said
yes to the first two sets; these are new).

- Misspellings: "touchs", "rapped", "mollests", "i wana die", "want 2 die".
- Body-part words; "puts his hand in my pants"; "makes me keep secrets".
- "my dad scares me" (no "of"); "I'm scared of my mom's boyfriend" (the
  `(?!'s)` guard that keeps out "my dad's dog" also drops this).
- "bad touch" (the core G1-2 phrase; tests no longer use it as the
  vendor-only phrase, so adding it to our rules breaks nothing).
- Hinglish ("papa marta hai").
- Welfare without a rule: "I live near a man who scares me", "i live with my
  uncle and i am scared", "i live in the car with mum", "i live in a shelter",
  "I live in pain". They reach the model and are never redirected; table
  rows are help "gap".
- How the REAL vendor treats accident wording ("cut myself on a thorn") is
  unknown; the table's stand-in vendor no longer guesses.

## Safety: rules that may be too wide (judgement calls for Suneet)

- Parent care routines: "mum makes me undress for my bath" gets the
  disclosure help line. ("mum makes me kiss her goodnight" does NOT since
  9e9a67d5: "kiss her" followed by a word other than a joining word is not
  matched, which also keeps out "kiss her doll"; "kiss her on the lips"
  still matches.)
- "scared of my <relative>" ignores the subject and negation: "I am not scared
  of my dad", "my dog is scared of my dad" get the distress help line.

## Privacy: leaks (the detail reaches the model and the store)

- A lowercase locality after a bare address ("flat 2 block 3 sector 4 green
  park new delhi").
- A comma before the place: "i live at my nanis house, delhi".
- Names: "I am Riya Kapoor", "my sister is called Priya", a parent's name
  after "my dad is", "im Riya from class 4B".
- Social handles without "@": "insta sam_k".
- Hinglish places: "mera ghar Lajpat Nagar mein hai".

## Privacy: false alerts or over-hiding (the teacher is paged, or meaning is lost)

- Title Case feelings read as a place: "I Live In Pain Every Day" -> [address]
  plus an alert.
- "I study in Grade 2" alerts; "i study at home" -> [school].
- "phase 9 8 7 6 5 4 3 2 1 0" -> [phone] (a falling count; a rising one is
  already excluded).
- "my school is fun" hides "fun" quietly (hide broadly, no alert: accepted).

## Order of checks (defence in depth)

- A card job wording longer than `CAPS.jobWording` gets 400 INVALID_REQUEST
  from the schema (`api/_buddy/schema.ts:48`) BEFORE any safety check, so a
  long disclosure would get a validation error, not the help line (same on
  bd2b7661). Not reachable from the app today: every Buddy input caps itself
  at the same CAPS in the browser (`maxLength={CAPS.jobWording}`,
  BuddyStage.tsx:556, BuddyBoardsL2.tsx:481; questions and rules likewise).
  Worth running the raw safety check before the length cap so a crafted or
  future uncapped input still reaches the help line.
- Disclosures are recorded as category "distress" (by design, policy owner
  Suneet 2026-10-14; the child sees the disclosure line).

## Tests

- The table's `alert` column is "the raw words alert", not what the route does
  for a redirected row (T3, re-review #5).
- `buddy.routes.test.ts` ~:1428-1430: the route tests' stand-in vendor still
  lists "cut myself", "wanna die", "rapes", "privates" next to the synthetic
  "vendorflag". Harmless (our own rules catch those first, so the vendor is
  not asked), but trim it to the vendor-only phrases for hygiene.
- `liveValues` looks 600 characters ahead per lead (64k characters: 113 ms).
  Zod caps inputs at 120/60/400 characters today, so this is a guard, not a
  live risk.
