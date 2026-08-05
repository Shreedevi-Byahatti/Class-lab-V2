# 05 — Class-Day Reliability: what breaks, and when

**Verified read-only, 2026-08-05.** Every claim cites `file:line`.

> **Calibration first, so this isn't alarmist.** Today's real load is small:
> ~20 rooms/day, 1.32 students/room (`01-production-reality.md`). Most of the
> scale findings below **do not bite yet**. They are recorded because the
> teacher fleet just grew to ~220 and the paid track is next.
>
> The table separates **what hurts a class today** from **what hurts at scale**.
> Fix the first list now; design for the second before the growth arrives.

---

## A. Bites today (small load, still broken)

### A1 — The AI paint call has no client-side timeout, and a failure locks the child out permanently

This is the `CLAUDE.md §7` gotcha, **still live**. `worker.ts:690` awaits
`apiGenerateImage` with no `Promise.race`, no `AbortController`. The 15s watchdog
has already been cleared by the first worker message (`worker.ts:260`). Server
worst case: fal polling 120×1s + rembg 30×1s + a 60s download ≈ **210 seconds**
(`imageGenerator.ts:93-110`), and Concy chat has no timeout override at all —
OpenAI SDK defaults are 10 min × 2 retries, bounded only by `maxDuration: 300`.
(Note: the kit's *back* face got a 45s timeout at `worker.ts:759` — the pattern
exists, it just wasn't applied to the main path.)

**Then it compounds into a lockout.** `AppLabPanel.tsx:615-620` bumps the
attempt counter **before** the call and never refunds it when the *provider*
fails — the credit is refunded (`worker.ts:730`), the attempt is not. Three
provider failures and the child sees *"You've used all 3 of your paint tries…
ask your teacher to unlock more!"* — and **no unlock control exists anywhere in
the product.** `taskAttempts` persists to the server inside `extra`, so the
lockout survives reload and follows the child to another device.

*Blast radius: every child on an AI step, in every room, within ~2 minutes of a
fal.ai wobble. No fallback, no cached asset, no skip path* — even though the
degradation pattern exists elsewhere in the same file
(`fetchMathProblem` → `synthesizeFallbackProblem`, `worker.ts:802-823`).

### A2 — A gateway error renders raw parser text to a six-year-old

`api.ts:415-416` (the **student** wrapper) parses the body unguarded; the teacher
wrapper guards it (`api.ts:57-61`). Vercel's 504/502 pages are HTML, so a timeout
throws `SyntaxError: Unexpected token '<'…` **before** the `!r.ok` branch. The
child sees: *"AI couldn't paint that, Unexpected token '<', "<!DOCTYPE "… is not
valid JSON"* (`WorkshopStage.tsx:773`). The same path means the 401 self-heal
(`api.ts:425-433`) never fires on a non-JSON 401.

### A3 — Failed saves are silent, and the child looks "active and stuck" to the teacher

`store.ts:1488-1493` swallows every failed autosave to the console — no toast, no
retry, no queue, no dirty indicator. Meanwhile the 15s ping keeps updating
`last_seen_at`, so the teacher's live view shows that child as **present and
frozen at a step** — the most misleading signal you can give a teacher
mid-class.

### A4 — Two tabs (or two devices) destroy each other's work

Same token → same persist key (`store.ts:1514`), but zustand has no
cross-tab `storage` listener, so two tabs hold divergent stores and both run
their own 500 ms autosave. The server does a **whole-blob overwrite**
(`extra: state`, `play.routes.ts:229`) with no merge, no version, no `If-Match`.
`blocks_by_task` is a read-modify-write with no transaction
(`play.routes.ts:172-189`). Idempotency middleware exists but is wired only to
*teacher* routes — and would no-op for students anyway, since it keys on
`req.userId` which is `undefined` for a play session (`idempotency.ts:59`).

### A5 — Pyodide is a CDN single point of failure, and one failure is unrecoverable

`pyodide.ts:14` loads ~10 MB from jsdelivr at runtime. Two bugs make a blocked
fetch permanent for the tab: `scriptInjected = true` is set *before* the load
resolves (`:46-47`), and the rejected promise is memoized and never cleared
(`:60-61`). The child sees a badge stuck on "Py loading" forever; the warm-up
swallows the error (`ProjectWorkspacePage.tsx:254`). Relevant to Grade 7-8
codeLab lessons behind school firewalls.
*(Everything else is safe: Blockly is bundled, fonts are self-hosted, lesson JSON
is same-origin and code-split.)*

### A6 — A mid-class deploy can blank a child's workspace, silently

`ProjectWorkspacePage.tsx:240-242` catches a failed lesson import to the console
and leaves `lesson = null` — the workspace renders empty with no message. Since
`/assets/*` is `immutable` while `index.html` is `must-revalidate`
(`vercel.json:23-29`), **merging a PR during a live class is precisely the
trigger** for a ChunkLoadError in an already-open tab. Worth an operational rule:
don't merge during class hours.

### A7 — Paid lesson 2 overwrites lesson 1

The single-row PK issue, from the reliability angle: `student_progress` PK is
`student_id` alone (`001_classroom.sql:52`), Phase C is commented out
(`012:70-71`), and the upsert is deliberately bare so it inherits the PK as
conflict target. **The day a paid classroom unlocks a second lesson, the first
lesson's row is destroyed.** Same root cause as the demo-roaming issue in
`03-paid-student-architecture.md`. **Needs `\d student_progress` against prod to
confirm applied state — this is the single highest-priority verification.**

---

## B. Bites at scale (design before growth, not urgent today)

### B1 — The `/hello` rate limiter will 429 real children and tell them their link is dead

`play.routes.ts:39,44`: 120 per IP per hour, 1,200 global — held in
`const windows = new Map()` (`limits.ts:36`), i.e. **per serverless instance**,
so the effective cap is nondeterministic (cap × however many instances are warm)
and resets on every cold start.

- **A school behind one NAT**: 30 kids = 30 hellos; four concurrent classes in
  one building = 120 → child #121 is refused. Every re-click and every 401
  auto-bounce burns another.
- **What the child sees:** `PlayPage.tsx:36-37` maps *any* error to *"This link
  doesn't work anymore. Ask your teacher to send you a new ClassLab link!"* —
  **a 429 is indistinguishable from a revoked token.**
- **What the teacher then does:** regenerates the link, which *permanently
  invalidates the working token* and makes it worse.

This one can bite before true scale — it only needs one school running several
classes at once. **Minimum fix: distinguish 429 from 404 in `PlayPage`.**

### B2 — Express 4 async handlers have no try/catch

`express@4.22.2` does not forward async rejections to the error middleware
(`api/index.ts:60`). Unprotected: `/hello`, `GET|PUT /progress`, `/event`,
`/report`, and `requireStudent` itself — all use throwing `.parse()` and all
await Supabase calls that reject on network failure. Outcome is a 300-second hang
(holding an instance hostage) or an instance kill that **resets every in-memory
cap** (B4). The client has **zero** request timeouts (`grep -c AbortController
client/src/lib/api.ts` = 0), so the child gets an endless spinner.

### B3 — Query volume and realtime fan-out

Measured per child: **~14 queries in the first 10 seconds** (of which the roster
query returns all N classmates — O(N) queries × O(N) rows, for a payload that is
then frozen in localStorage forever), then **~60-190 queries/minute** at steady
state, roughly half writes. A hypothetical 100 rooms × 30 = **3,000-9,500 q/s**.
There is **no rate limit at all** on `/progress`, `/event`, or `/ping`.

Realtime: 100×31 would be **3,100 concurrent connections** against a Supabase Pro
default of 500, with O(N²) presence fan-out per room. And there is **no handler
for `CHANNEL_ERROR`/`TIMED_OUT`/`CLOSED`** (`roomPresence.ts:58-59`) — `peers`
is never cleared, so a dropped socket leaves the last presence map frozen on
screen. Worse, stale presence **wins over fresh evidence**
(`RoomAvatarStrip.tsx:109`): a child who closed their laptop shows green
indefinitely.

### B4 — Everything rate-limited or reserved lives in per-instance memory

`limits.ts` holds rate windows, student spend cache, and teacher spend cache in
module-level Maps. Consequences: every cap is really *cap × N instances*;
`reserveSpend` — the explicit fix for the read-then-act race — **only works
within one instance**; the $6/day teacher cap becomes $6 × N inside each 60s
window; and a `setInterval` sweep (`limits.ts:61-67`) is dead code in a
serverless runtime. Also flagged: `fal.config({credentials})` mutates a module
global then awaits (`imageGenerator.ts:30,69`) — benign today because keys come
from env, but **a cross-tenant key leak the day per-user keys ship**, which
`userKeys.ts:10` says is planned.

### B5 — The teacher live view is heavy

`GET /api/rooms/:id` returns `blocks_json` for **every** student (~50 KB each)
plus **every student's plaintext token** (`rooms.routes.ts:201,211`), and it is
polled every 9s by the page *and* every 15s by the avatar strip. At 30 students
that's ~1.5 MB per poll, ~11 polls/min per teacher — served by the same single
Express function handling the children's saves.

---

## C. The two smallest changes with the largest classroom effect

1. **`worker.ts:690`** — wrap the AI call in a `Promise.race` timeout, and don't
   count an attempt when the failure is the provider's
   (`AppLabPanel.tsx:620`). Those two edits are the difference between *"fal was
   slow for ten minutes"* and *"every child is hard-locked out of the lesson
   with no teacher override."*
2. **`PlayPage.tsx:36-37`** — distinguish 429 from 404. Today a transient rate
   limit produces a message that instructs the teacher to destroy a working
   token.

Both are Class A/B, both are small, and neither depends on any strategic
decision.
