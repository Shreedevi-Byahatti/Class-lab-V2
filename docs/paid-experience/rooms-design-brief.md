# Rooms — design brief (for the Rooms list + Room detail screens)

## What we're building
**Rooms** is the teacher's home for running classes. There are **two kinds**, switched by a toggle:

- **Demo** — a free trial. The teacher self-creates a room ("Create demo"), runs the **Robo** project, shares play links, teaches a one-off. Walk-in, disposable, high volume (5–6/day, they pile up).
- **Classroom** — the **paid** product. **Created by the backend** (not in-app): it maps a **teacher + a batch of students + one or more assigned modules** (e.g. *Coding Fundamentals*, the Tiny curriculum). Persistent, low volume, the real business.

Paid content (modules/lessons) is **teacher + admin only** — students never browse it; they only reach a lesson through a room they're in.

## The classroom flow (no scheduling — teacher gates progress by hand)
1. Backend creates a classroom → teacher + students + assigned module(s). Every lesson starts **locked**.
2. The teacher opens the room and **unlocks a lesson** (one tap, **one-way**). Unlock applies to **all students in the room** and **persists** — so a kid can self-practice it later.
3. The teacher **enters** an unlocked lesson to teach it, and **marks it complete** when the class has finished it (room-level completion).
4. Each **student** accrues their own per-lesson completion %, which also feeds a future student dashboard.
That's the whole model: **assign → unlock → teach → mark done.** No dates, no calendar.

## Screen 1 — Rooms list
- **Header:** "Rooms" + a **Demo / Classroom** toggle (with counts). "Create demo" button shows only on Demo.
- **Classroom tab:** a single list **ordered by lessons completed** (most-progressed batches first) — *not* by date. Each card: a status line (e.g. "2 lessons done" / "New batch"), **Group of N** or **1:1**, the student names, and a **View Details** action. The whole card opens the room.
- **Demo tab:** recent-first list; cards show readiness ("Ready · 2 kids" / "No students yet") + the lesson; clicking enters the Robo room directly.
- Search appears when a tab has many rooms.

## Screen 2 — Room detail (Classroom)
The teacher's cockpit. **No delete** (backend-owned), **no scheduling**.
- **Header:** room name · "Group of 2 · 1 lesson completed".
- **Module(s), collapsible.** Each module card: emoji, title, a "X completed · Y unlocked · Z lessons" line + a progress bar; click to collapse/expand.
- **Lesson cards** (reuse the *module-page* lesson card so it feels native): number/✓ badge · `Lesson N · concept` label · **title** · 2-line summary · wing 🏅 badge. Layered with room extras:
  - a **state pill** — *Completed · Unlocked · Locked · Coming soon*;
  - **right-column actions** by state — **🔓 Unlock** (locked) · **Enter →** + **Mark done** (unlocked) · **Revisit →** + **✓ Done** (completed);
  - a **per-student progress strip** (name + bar + %) under the summary, on unlocked/completed lessons only.

## Design principles
- **Lead with progress, not dates** — a classroom's spine is "how far is this batch."
- **Reuse the lesson card** so room ↔ module ↔ project feel like one system.
- **Calm, light, brand-colored** (white cards, mauve/green accents) — avoid gray slabs; keep rows compact, never stretched full-width.
- **Two levels of truth:** room-level completion (teacher-driven) + per-student progress (for the kid's own dashboard).

*Status: model + a working dev-mock exist; this brief is the spec to design the real screens.*
