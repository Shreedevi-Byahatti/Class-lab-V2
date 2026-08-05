# 04 — Child Data & Trust: engineering facts

**Verified read-only, 2026-08-05.** Every claim cites `file:line`.

> **What this document is and is not.** It is an inventory of what the system
> collects, stores, exposes, sends to third parties, and can delete — the raw
> engineering facts a compliance review would need. **It is not legal advice and
> makes no compliance determination.** Whether any item below is a problem under
> COPPA, GDPR-K, or India's DPDP is a question for a qualified lawyer. The
> purpose here is to make sure that when someone asks, the answers exist.
>
> **Why now:** you are onboarding ~220 teachers this week and moving toward
> paid classrooms with parent-facing surfaces. Every item below gets harder to
> fix as the row count grows.

---

## 1. What is collected about a child

**Server-side identity** (`students`, `001_classroom.sql:40-47` + later):
child's **name** as the teacher typed it (free text), **grade**, a permanent
**plaintext token**, `created_at`, `last_seen_at` (rewritten on every request,
`playAuth.ts:91-99`), `type`. No DOB, email, address, or photo column.

**Server-side work product** (`student_progress.extra`, written verbatim from
the client at `play.routes.ts:229`) — per child, per lesson:

- **The child's AI chat transcript** — last 30 turns, verbatim
  (`store.ts:1470-1474`)
- **Free-text notes** the child typed (`notesPerTask`)
- **Character sheets** the child authored (hero names, etc.)
- **Code the child wrote** (`codeBuffers`)
- **Public URLs of the child's whiteboard drawings** (`whiteboardSnapshots`)
- Blockly programs (also extracted to `blocks_json` / `blocks_by_task`), attempt
  counts, timings, image-generation prompts

**Server-side events** (`student_events`): `quiz_answer` rows carry **the
question text, the child's chosen answer, whether they were right, and how many
attempts** (`ConceptBeats.tsx:144-156`); `ai_call` rows carry **the first 200
characters of the child's image prompt** (`play.routes.ts:363`).

**Client-side** (localStorage): the token in plaintext, `classlab_student_info`
(the child's name **plus every classmate's `{id, name, grade}`**), and a zustand
bucket keyed `class-lab-v1:stu-<full token>` holding the child's name and the
**uncapped** project state — all chat turns, all notes, all code.

---

## 2. The facts most likely to matter, ranked

### F1 — There is no deletion capability for any child record. Not one route.

The only `router.delete` in the entire API is for a teacher's own library asset
(`library.routes.ts:46`). `students.deleted_at`/`deleted_by` exist
(`006a:128-130`) and are **read** but **never written anywhere in the repo**.
Room archive is a soft flag that blocks login; no row is removed.

**A parent erasure request today requires:** hand-written SQL against production
(deleting the `students` row cascades progress + events), a **separate** delete
of `bug_reports` (no FK, not covered by the cascade), a **manual** Supabase
Storage sweep of `students/{id}/**` plus whiteboard PNGs under the teacher's
folder (`deleteStorageFolder` exists at `storage.ts:29-35` and is **called from
nowhere**), and physical access to every device the child used. There is no
tooling, no admin UI, no script.

### F2 — Every generated child asset is in a world-readable bucket.

`004_library_and_states.sql:58-69` creates the `class-lab` bucket as
`public = true` with an **unconditional** public-read policy. Child images are
stored at `students/{studentId}/{projectId}/{timestamp}-{filename}`
(`play.routes.ts:352-355`) and served as permanent unsigned URLs — no auth, no
expiry. (Note also that `body.filename` is not sanitised on this path, unlike
`buildStoragePath` at `storage.ts:53`.)

### F3 — One child's play link exposes the whole class roster.

`POST /api/play/hello` requires only the token and returns **every classmate's
`{id, name, grade}`** (`play.routes.ts:66-70, :94`), which is then written to
that child's localStorage (`PlayPage.tsx:21-31`). Any parent, sibling, or person
holding one child's bookmark has the first names and grades of the whole class,
on disk.

### F4 — The play link is a permanent, non-expiring bearer credential.

`token_expires_at` exists (`006a:119`) and is checked (`playAuth.ts:71-72`), but
**no code path ever writes it** — the column is always NULL, so the check never
fires. Whoever holds the URL *is* the child, indefinitely: reads/writes progress,
spends AI budget, appears in the room. The teacher is also encouraged to paste
the child's **name** next to the credential into WhatsApp (`playLink.ts:11`).
Defences: 128-bit entropy and 120 `/hello` attempts per IP-hour.

### F5 — `bug_reports` has no RLS, and it holds child identifiers.

It is the **only table across all 18 migrations without
`enable row level security`** (`008_bug_reports.sql:9-28`), and it stores
`student_id`, `message`, `url`, `user_agent`, and a 60 KB `context` blob
(Blockly program, console errors, device info). The omission is deliberate per
its own comment; in a PostgREST-exposed schema this is worth a second look.

### F6 — What leaves the building, and what rides along.

**OpenAI** receives up to 20 turns of the child's raw typing, the system prompt's
embedded `currentCode`, and — from the App Lab chat — **the child's full Blockly
workspace JSON** (`ChatPanel.tsx:107-108`, `aiAssist.ts:176-211`).
**fal.ai** receives child-composed image prompts and, for edits, **our public
bucket URLs of the child's prior images** (`imageGenerator.ts:76-84`).
**Anthropic:** key present, zero call sites.

**No child identifier is attached to any third-party request** — no id, no name,
no `user`/`metadata` field. That is a genuinely good default. Correlation exists
only locally, in a `/tmp` log holding fal `request_id` + the first 120 prompt
characters (`falLog.ts:6-16`).

### F7 — Children's names are broadcast on an anon-key Realtime channel.

`roomPresence.ts:60-66` tracks `{kind, id, name, currentTaskId, completedCount}`
on channel `room:<roomId>`, joined with the browser **anon key and no session**
(`supabase.ts:11-13`). Presence channels are not governed by the table RLS
policies.

### F8 — Zero consent capture, anywhere.

A case-insensitive repo-wide grep for `consent|coppa|gdpr|parental|guardian|
privacy polic|dpdp|age.gate|date.of.birth` returns **only lesson content**
(a word problem about a birthday party). No consent column, no consent screen,
no age gate, no privacy-policy link, no parent-facing surface of any kind. The
only age signal is `students.grade`, typed by a teacher.

### F9 — The audit trail records writes only, never reads.

`audit.ts:10-19` covers 9 write actions, explicitly "PII-touching writes only —
not reads" (`006a:71`). **There is no record of any access to a child's data** —
not the teacher endpoint that returns the child's chat transcript and notes
(`rooms.routes.ts:406`), not `/hello`'s roster, not Realtime subscriptions.
Writes are fire-and-forget (a failed insert is a `console.warn`).

### F10 — Retention: nothing is ever pruned.

The only cleanup in the codebase is a 24-hour sweep of `idempotency_keys`
(`idempotency.ts:37-43`); `vercel.json` defines no crons. `student_events`,
`student_progress`, `students`, `bug_reports`, `audit_events`, and every Storage
object are unbounded and permanent. Note the coupling: `student_events` is also
the basis of lifetime AI spend accounting (`limits.ts:88-92`), so pruning it
would reset spend caps — retention and cost control are entangled.

### F11 — Access scope is otherwise sound.

Teacher reads are owner-filtered everywhere (`ownedRoom()` +
`.eq("teacher_id", …)` on every route; RLS policies scope direct reads). No
cross-teacher path exists. **Admins have no student-data surface at all** — the
only admin-gated routes are the teacher-invite ones. The service-role key
bypasses RLS by construction and — per `CLAUDE.md §4` — the **production**
service-role key sits in every developer's local `.env`.

### F12 — What the dormant share player would expose.

If re-enabled as written (`applab.routes.ts:20` currently hard-404s), the public
surface would be: the child's **handle** (derived from their real name,
`store.ts:515`), the project title, their Blockly program, and their pet sprite
URL — with no auth. Worth designing deliberately *before* switching it on, since
`03-paid-student-architecture.md` recommends exactly that switch.

---

## 3. The cheap fixes (high trust value, low effort)

These are small, additive, and mostly independent of the bigger strategy:

1. **Write `token_expires_at`** on mint (F4) — the check already exists; give
   demo links a horizon and add a "refresh link" teacher action.
2. **Enable RLS on `bug_reports`** (F5) — one statement.
3. **Stop returning the full roster to every child** (F3) — `/hello` needs the
   child's own record; the avatar strip could take names without grades.
4. **Move child-generated assets to signed URLs** or a private bucket (F2).
5. **Write `deleted_at` from a real "remove student" route**, and wire
   `deleteStorageFolder` — this converts an erasure request from a manual SQL
   session into a button (F1).
6. **Log reads of child work product** (F9) — one line in the two endpoints that
   return chat/notes.
7. **Sanitise the storage filename** on the student image path (F2).

## 4. The strategic ones (do with the Learner model)

- Consent and parent identity have no home today because **there is no parent
  entity**. Both land naturally with the Learner model
  (`06-learner-and-wallet.md`) — consent belongs on a person, not a roster row.
- Retention policy needs the spend-accounting entanglement broken first (F10):
  once a real ledger exists (`06`), `student_events` becomes prunable.
- Deletion becomes tractable once a Learner owns its assets, progress, and
  wallet — today the graph is spread across five tables and a public bucket with
  no owner concept.

## 5. Two honest caveats

- **I am not a lawyer and this is not a compliance assessment.** Several items
  above may be entirely acceptable for your jurisdiction, contract structure
  (schools as data controllers), and age bands. The point is that the *facts*
  are now written down and checkable.
- **Nothing here is evidence of a breach.** No misuse was found; access controls
  for teachers are correctly owner-scoped. These are exposure surfaces and
  missing capabilities, not incidents.
