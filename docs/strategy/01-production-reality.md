# 01 — Production Reality (the evidence base)

**Queried live from production Supabase on 2026-08-05** (read-only REST reads
with the service-role key). Every other document in this folder argues from
these numbers. Re-run the queries in §7 to refresh.

---

## 1. The funnel, end to end

| Stage | Count | Rate |
|---|---|---|
| Students created (roster rows) | **950** | — |
| Ever opened their play link (`last_seen_at` set) | **772** | 81% |
| **Never opened the link** | **178** | **19% lost at step one** |
| Active on a **later day** than they were created | **211** | 27% of openers |
| One-and-done (same-day only) | 561 | **73% of openers** |
| Completed a lesson (`completed_at` stamped) | **109** | 14% of openers |
| **Paid students** (`type='paid'`) | **5** | **0.5% of all students** |

Read that as a sentence: *of 950 children provisioned, 178 never showed up, 561
came once and never returned, 109 finished something, and 5 are paying.*

## 2. Rooms: this is a 1:1 business running on classroom software

| Room size | Rooms | Share |
|---|---|---|
| **1 student** | **547** | **75%** |
| 2 students | 149 | 20% |
| 3 students | 11 | 1.5% |
| 4-7 students | 13 | 2% |
| 0 students | 4 | — |

**Average 1.32 students per room.** 95% of rooms are 1-2 children.

Meanwhile `classes.kind` (`'group' | 'one_on_one'`, `001_classroom.sql:31`) is
written as the literal `"group"` on **every** room (`rooms.routes.ts:141`) and
is never read or rendered anywhere. The roster UI, avatar strip, and live class
view are all group-shaped. **The product's core assumption does not match its
core usage.**

## 3. Volume and operators

| Metric | Value |
|---|---|
| Rooms total | 724 (154 archived, 21%) |
| Rooms created per day (last 10 days) | 10-32, **~20/day steady** |
| Teachers with ≥1 room | 65 |
| Teachers with 6+ rooms | 33 |
| Teachers with 21+ rooms | 11 |
| Busiest teacher | **51 rooms** |

~20 new rooms every single day is a real, running daily operation — not a pilot.
A teacher with 51 rooms is navigating a list built for someone with three.

## 4. What is actually taught

| Project | Rooms |
|---|---|
| `robo-big-day-out` | **654** (90%) |
| `world-cup-penalties` | 65 |
| `tiny-l1-signal` | 2 |
| `archery-game` | 2 |
| `tiny-l4-events` | 1 |

**The trial class is Robo, 9 times out of 10.** The entire 9-lesson paid Tiny
curriculum has been used in **3 rooms ever**. World Cup earned 65 rooms since
launch, which is the strongest signal in this table: new content gets adopted
fast when teachers know it exists.

## 5. Identity leakage (the Learner gap, in data)

- 950 student rows carry only **726 distinct names**.
- **122 names appear in more than one room** — the same child, re-created from
  scratch each session, with no link between their records.
- Top repeats include real names (`vineet` ×9, `muhammad` ×8, `priyanka` ×7)
  alongside obvious test rows (`champ` ×20, `a` ×14, `test` ×7).

Every repeat is a child whose history, XP, portfolio and (future) wallet were
abandoned when a teacher made them a new room. See `04-learner-and-wallet.md`.

## 6. Data footprint

| Table | Rows |
|---|---|
| `student_progress` | 783 |
| ...with `completed_at` | 109 |
| `student_events` | 4,639 |

`student_progress` at 783 rows for 950 students is consistent with the
single-row-per-student primary key (`001_classroom.sql:52`): **no child can
have history for more than one lesson.** See `02-student-lifecycle.md` §P0.

## 7. Re-running these numbers

Read-only REST reads against production (service-role key from `api/.env`); no
writes, safe to repeat. Pattern used:

```bash
SU=$(grep '^SUPABASE_URL=' api/.env | cut -d= -f2-)
KEY=$(grep '^SUPABASE_SERVICE_ROLE_KEY=' api/.env | cut -d= -f2-)
curl -s -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Prefer: count=exact" \
  -o /dev/null -w '%header{content-range}\n' \
  "$SU/rest/v1/students?select=id&type=eq.paid&limit=1"
```

Swap the table/filter for each metric (`classes?type=eq.classroom`,
`student_progress?completed_at=not.is.null`, etc.). For distributions, fetch
`select=class_id&limit=2000` and aggregate locally.

## 8. The five numbers to put on a wall

1. **0.5%** — demo-to-paid conversion.
2. **75%** — rooms that are 1:1, in a product built for classrooms.
3. **19%** — children provisioned who never opened the link.
4. **73%** — openers who never came back a second day.
5. **90%** — trials taught on a single lesson (Robo).
