# 01 — Production Reality (the evidence base)

**Queried live from production Supabase, 2026-08-05. Corrected 2026-08-05 after
review.** Every other document in this folder argues from these numbers.

---

## 0. Read this before using any number below

**What the database can and cannot tell you.**

The product's rows measure *rows*, not children and not customers. Two things
break the naive reading, and an earlier draft of this document got both wrong:

1. **`students.type = 'paid'` is not a conversion signal.** No UI or script has
   ever created a paid classroom (`rooms.routes.ts:131` defaults to demo; the
   create dialog never sends `type`). All 3 rooms with `type='classroom'` are
   named **"Test Classroom"**, and all 5 rows with `type='paid'` are named
   **"Test Kid 1/2"** — every one created on **2026-07-06**, the day the feature
   was being built, and 4 of the 5 never opened a link. **The paid track has
   never run in production.** Any "conversion rate" computed from this column is
   meaningless.
2. **One child produces many rows.** Because a student row is scoped to a room
   and rooms are created per session (`02-operating-model.md` §5), the same child
   re-enrolled next week becomes a *new* row with a new token and zero progress.
   952 rows contain **707 distinct real names**; **108 names appear in 2+
   rooms**, and **66 of those children demonstrably opened links in more than
   one room.** So row-level retention **understates** per-child retention — a
   returning child looks like a brand-new one-and-done.

**The real conversion number lives outside the product.** Per BrightChamps'
own systems: **61 conversions from 550 unique students ≈ 11%.** That number
cannot be derived from, corroborated by, or attributed inside ClassLab — which
is itself the most important finding in this folder (§4).

---

## 1. What the product actually records

Row counts, stated as what they are:

| Measure | Value | What it actually means |
|---|---|---|
| Student rows | 952 | enrollment rows, not children |
| ...after dropping obvious test names | 864 | |
| Distinct real names | **707** | closer to a child count, still imperfect |
| Names in 2+ rooms | 108 (265 rows) | the same child, re-created |
| Children who opened links in 2+ rooms | **66** | provable repeat attendance, invisible to row metrics |
| Rows that never opened their link | 178 (19%) | **a real leak — a child who was provisioned and never arrived** |
| Rows active on a later day than created | 211 | understates reality (see §0.2) |
| Rows with a completed lesson | 109 | |
| `student_progress` rows | 783 | ≤1 per student — the single-row PK |
| `student_events` rows | 4,639 | mostly session-opens; nothing reads them |

**The one row-level number that stands on its own is 19% never opened.** That
is not distorted by identity fragmentation: a provisioned child who never
clicked is a leak regardless of how many rows they have. Nothing in the product
detects or chases it.

## 2. Rooms: a 1:1 business running on classroom software

| Room size | Rooms | Share |
|---|---|---|
| **1 student** | **547** | **75%** |
| 2 students | 149 | 20% |
| 3-7 students | 26 | 3.5% |
| 0 students | 4 | — |

**Average 1.32 students per room.** Meanwhile `classes.kind` (which permits
`'one_on_one'`) is written as the literal `"group"` on every room
(`rooms.routes.ts:141`) and is never read anywhere. This finding is unaffected
by the corrections above.

## 3. Volume and operators

| Metric | Value |
|---|---|
| Rooms total | 724 (154 archived) |
| Rooms created per day | 10-32, **~20/day steady** |
| Teachers with ≥1 room | 65 · 33 have 6+ · 11 have 21+ · busiest **51** |
| Trial lesson | **`robo-big-day-out` — 654 rooms (90%)** |
| `world-cup-penalties` | 65 rooms since launch |
| The 9-lesson paid Tiny course | **3 rooms, ever** |

World Cup earning 65 rooms since launch is the strongest positive signal here:
new content gets adopted fast when teachers know it exists.

## 4. The finding that replaces the bogus conversion rate

**~61 children converted to paid, and the product recorded none of it.**

Every one of those conversions happened in sales systems ClassLab cannot see,
and every converted child either continued in a demo room or left the product
entirely — because the paid track was never switched on. Consequences:

- The product **cannot tell you which lesson, teacher, or trial length
  converts.** There is no trial outcome field, no `converted_from_room_id`, no
  ops view (`02-operating-model.md` §6).
- A converted child's **trial history is orphaned** — the most persuasive
  artifact in a renewal conversation is abandoned at the moment of sale.
- The 11% is an achievement the product had no hand in measuring and currently
  cannot help improve.

**This is a better problem than a low conversion rate.** The business motion
works. The instrumentation, the identity model, and the paid delivery track are
what's missing — and when the paid track *is* switched on, it must not disturb
a motion that is already converting at 11%.

## 5. Re-running these numbers

Read-only REST reads with the service-role key from `api/.env`. Pattern:

```bash
SU=$(grep '^SUPABASE_URL=' api/.env | cut -d= -f2-)
KEY=$(grep '^SUPABASE_SERVICE_ROLE_KEY=' api/.env | cut -d= -f2-)
curl -s -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Prefer: count=exact" \
  -o /dev/null -w '%header{content-range}\n' \
  "$SU/rest/v1/students?select=id&limit=1"
```

For distributions, fetch `select=name,class_id,last_seen_at&limit=2000` and
aggregate locally — **and drop test names before drawing any conclusion.**

## 6. The numbers worth putting on a wall

1. **11%** — real trial-to-paid conversion (61/550), measured **outside** the product
2. **0** — conversions the product recorded, out of those 61
3. **75%** — rooms with exactly one child, in software built for classrooms
4. **19%** — children provisioned who never opened their link
5. **90%** — trials taught on a single lesson (Robo)
6. **952 → 707** — enrollment rows to distinct children: the identity gap, in data

## 7. Correction log

**2026-08-05.** The first draft led with "0.5% conversion (5 paid of 950)" and
"73% one-and-done." Both were wrong:

- The paid figure counted **development test rows** as customers. The same draft
  separately documented that no UI can create a paid classroom — the two claims
  contradicted each other and the contradiction was not caught.
- The retention figure counted **rows as children**, so a child returning in a
  new room was counted as a fresh one-and-done.

Both errors ran in the same direction — they made the product look like it was
failing at conversion and retention, when the real finding is that the product
**cannot see** conversion and retention at all. Corrected above; the artifact
and README were corrected to match.
