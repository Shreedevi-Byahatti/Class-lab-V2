# Coding Environment Capability Response

> **Read this first — framing correction.** The ask assumes a *self-hosted Scratch/TurboWarp*
> environment. What we actually run (**ClassLab**) is a **custom Blockly-based guided-coding
> platform — not Scratch, not a TurboWarp fork, and not a free-sprite creative sandbox.** Many
> answers below therefore mark Scratch-specific expectations (real-time co-editing of one
> project, `.sb3`, free draggable sprites/costumes, shared multiplayer gameplay) as **NOT
> POSSIBLE today**. Per your request, we've chosen honest "not possible + workaround" over
> optimistic. The headline: **the Lemon-Catch two-kids-one-game shape is not buildable on
> ClassLab as it exists** — see Section "Lemon Catch verdict."

## Summary (5 lines)
- **What it is:** ClassLab — a self-hosted, guided, *single-player-per-kid* coding-lesson platform built on **Blockly 12**, with a sandboxed Web-Worker interpreter that drives pre-built "stage" mini-games (maze, pen/turtle-draw, paint, etc.). It is **not** Scratch.
- **What it runs on:** React 18 SPA (Vite) in a school browser, no installs; Express serverless API on Vercel; Supabase (Postgres + Realtime + storage).
- **Real strengths for a teacher-hosted workshop:** name-only, **no-PII, no-signup** student join by link; **live teacher visibility** — presence, per-student progress, and a **read-only realtime mirror of each kid's block workspace**; built-in step-by-step guided instructions; custom art; a public **view-only play/share link** (good for the parent-share moment).
- **Hard gaps vs this ask:** no real-time co-editing of one project, no shared/multiplayer running game, no free Scratch sprites, no `.sb3` import/export, no iframe/postMessage embed bridge, no staging env.
- **Bottom line:** great as a *guided, monitored, single-player* coding classroom; **a poor fit for a co-built, co-played Scratch game** without significant new engine work — or using real Scratch/TurboWarp for the workshop itself.

## Answers

### 3. Access & sessions
- **A1 — [CONTEXT]** Custom **Blockly 12** platform (React 18 SPA + sandboxed Web-Worker execution driving pre-built stages). **Not** vanilla Scratch 3 GUI, **not** TurboWarp, **not** a Scratch fork — it shares *no* code or file format with Scratch. Divergence from "Scratch" is total (different block engine, different execution model, no sprite/costume/clone model).
- **A2 — [PARTIAL / UNVERIFIED]** Hosted on **Vercel** (serverless) + **Supabase**. Region: _[FILL IN — Vercel edge + Supabase project region]_. Uptime/capacity: **no published SLA and no load-tested concurrency numbers** — honestly not benchmarked. `[ROADMAP: load test before any scaled use]`.
- **A3 — [PARTIAL]** No ephemeral "create session → single join code" API today. Model: a teacher creates a **room/class** (bound to a project); each **student** gets a **permanent play-link** (`/play/<token>`). Rooms + students *can* be created via our API, but it returns per-student links, not one session code. `[ROADMAP: a session-code wrapper — small.]`
- **A4 — [SUPPORTED TODAY]** ✅ Students join by link + **display name only. No email, no phone, no password, no PII inside the tool.** (Only teachers are authenticated, invite-only Supabase accounts.)
- **A5 — [PARTIAL]** Rooms are not hard-capped at 3; a room = a class. Host vs participant roles exist (teacher = authenticated host; kids = play-token participants). Enforcing *exactly* 2 kids + host is config, not built. `[ROADMAP: small.]`
- **A6 — [SUPPORTED TODAY]** ✅ Rejoin with the same play link recovers the student's identity **and** saved workspace (persisted per student+project in Supabase). Role persists.
- **A7 — [PARTIAL]** Rooms persist independent of the teacher's tab; no scheduled start and no auto-expiry/session-lifetime today. `[ROADMAP: scheduled + expiring sessions — small-medium.]`

### 4. Collaboration & teacher powers
- **B1 — [NOT POSSIBLE today + workaround]** ❌ **No real-time co-editing of one project.** Each kid has their own Blockly workspace; there is no CRDT/OT shared document. Workaround → B2.
- **B2 — [SUPPORTED TODAY, with a caveat]** ✅ Each kid works in their **own** copy and the **teacher sees both live** via a **read-only Blockly mirror** (Supabase Realtime) + a live progress panel. ❌ **Merging two workspaces into one project at the end is NOT possible** (no shared-project model, no `.sb3`).
- **B3 — [NOT POSSIBLE]** ❌ Per-kid sprite ownership inside one shared project — no shared project exists. The "both build, neither copies" rule can only be enforced by giving each kid a **different task/workspace**, not different sprites in one game.
- **B4 — [PARTIAL — genuine strength on the read side]** Teacher can: **view each kid's workspace live (read-only mirror)** ✅, **see live presence + per-student progress** ✅. Cannot yet: push/broadcast a project state to all `[ROADMAP]`, lock/unlock editing ❌, spotlight one kid ❌, reset a sprite to a checkpoint ❌, take control of a kid's workspace ❌.
- **B5 — [SUPPORTED TODAY]** ✅ No in-tool chat or audio exists — nothing to turn off. Runs cleanly alongside your call infra.
- **B6 — [NOT POSSIBLE]** ❌ No shared/multiplayer running stage. Each kid runs their own program against their own stage instance; two machines **cannot** drive one shared running game. Play is per-kid (or mirrored on the teacher's screen). **This is a hard blocker for "each kid controls their own sprite in one game."**

### 5. Content & progress
- **C1 — [PARTIAL]** Preload a starter program: ✅ via our **lesson JSON + Blockly `starterBlocks`** (a pre-placed workspace), and we keep a template library. ❌ Loading a Scratch **`.sb3`** — different, incompatible format.
- **C2 — [PARTIAL]** Custom sprite/backdrop assets: ✅ via our asset pipeline (PNG in storage / AI-generated), shown in the stage. Caveat: assets attach to our **stage model**, not a Scratch sprite/costume picker — your Champ City cast can be *stage art*, not free draggable Scratch sprites.
- **C3 — [SUPPORTED TODAY]** ✅ In-tool step-by-step instructions are **core** — a guided sidebar with per-step instructions, hints, and success checks. (This is the thing ClassLab is built around.)
- **C4 — [PARTIAL / mostly SUPPORTED]** Read project state: ✅ task-completion events + a live student-progress stream + the read-only workspace mirror (block JSON) are all available. Block-level checkpoint detection ("kid's Player now has a when-flag + forever") is **feasible** from the mirrored workspace JSON, but not yet exposed as a tidy checkpoint API. `[ROADMAP: formalize — small.]`
- **C5 — [PARTIAL]** Internal **Supabase Realtime** streams exist (presence, student_progress, task-done). **No external webhooks**, and "green-flag pressed" isn't emitted as an event today. `[ROADMAP: external webhook/WS bridge — small-medium.]`
- **C6 — [PARTIAL]** ✅ A public **view-only play/share link** exists (no-auth read-only player) — good for the parent-share moment. ❌ **`.sb3` export** — not possible (Blockly, not Scratch). Embeddable player = the same public link; **no formal embed SDK yet.**

### 6. Embedding, branding, safety, ops
- **D1 — [SUPPORTED TODAY]** ✅ Already fully white-labeled to ClassLab — **there is no Scratch community, gallery, remix, comments, or signup prompt to remove** (it isn't Scratch). Re-skinning to your brand/logo/colors is config-level.
- **D2 — [NOT POSSIBLE today + roadmap]** ❌ No iframe-host contract, no postMessage bridge, no CSP `frame-ancestors` for embedding. This is exactly the integration the Buddy Arena shell needs. `[ROADMAP: a `<classlab-embed>` web component + postMessage API — create session, progress events, save/share — medium.]`
- **D3 — [SUPPORTED TODAY]** ✅ Students: display-name only, opaque token, **no PII**; workspace state in Supabase. **No third-party trackers** in the client (self-hosted fonts; Pyodide loads from a CDN *only* for Python). Scheduled project purge `[ROADMAP: small]`.
- **D4 — [PARTIAL / UNVERIFIED]** Modern school browsers (Chrome/Edge/Safari) with Web Workers. **No verified low-RAM / 4G testing; no offline support.** `[ROADMAP: verify device/network floor.]`
- **D5 — [SUPPORTED TODAY]** ✅ Base is **Blockly (Apache-2.0 / BSD, permissive)** + our proprietary code — commercially fine to brand and run. **No Scratch/TurboWarp code**, so their GPL/derivative-license concerns do not apply here.
- **D6 — [PARTIAL — a real gap]** Vercel-hosted; deploy = merge to the production branch (ships ~1 min). **No staging environment today** — a genuine risk for a pilot. Cost at ~500 sessions/mo: serverless + Supabase, modest but **not benchmarked**. `[ROADMAP: stand up staging before any pilot.]`
- **D7 —** Worth knowing you didn't ask: the **live read-only block mirror + realtime progress** is genuinely strong for a teacher-hosted session, and the **no-PII, name-only join** already satisfies your non-negotiable. Demos available on request.

## Lemon Catch verdict (Section 7)
**Neither of your two shapes (B1 co-edit, or B2 parallel-then-merge) delivers Lemon Catch on ClassLab.** ClassLab has **no free Scratch sprites, no shared project, and no multiplayer stage**, so a game where Kid 1 owns the Player sprite, Kid 2 owns the Lemon, and both play live in one running game is **not buildable today**, and two workspaces **cannot be merged** into one game. The closest ClassLab can do now: two kids do **parallel guided builds** (each their own task/workspace), the teacher monitors both live, and each plays **their own** result — *not one shared game*.

To get the true co-build/co-play Lemon-Catch experience you have two honest paths:
1. **Run the workshop on actual Scratch or TurboWarp** (recommended if co-edit + multiplayer are non-negotiable — those are native there), and use ClassLab only for the paid student's regular guided curriculum.
2. **Invest in ClassLab**: a free sprite/game stage + real-time co-editing + multiplayer input + an iframe/postMessage bridge. This is a **large, multi-month** build, not a config change.

## API & embed docs
No formal public API/embed docs yet. The stable contracts we can share today: the **lesson JSON schema** (`client/src/data/projects/schema.ts`, Zod) and the native **Blockly workspace-serialization JSON** used for programs. There is **no postMessage/iframe SDK yet** (see D2). Available on request.

## Sandbox access
_[FILL IN before sending:_ deployed URL, and how to create a test room/session (teacher login + "New Room" → student play links). Note: there is **no self-serve session-code flow** yet; a test room must be created by a teacher account we provision. No staging env today — a sandbox would be against production, so use disposable test rooms.]_

## Known limits & honest sharp edges
- **It is not Scratch.** No `.sb3`, no free draggable sprites/costumes/clones, no real-time co-editing of one project, no shared multiplayer gameplay. The Lemon-Catch shape is out of scope today.
- **No iframe/postMessage bridge** — the Buddy Arena shell can't yet embed or drive it (D2).
- **No staging environment**; deploys go straight to production (D6).
- **Session model is rooms + permanent per-student links**, not ephemeral join codes (A3).
- **Region, uptime, concurrency, and device/network floor are not benchmarked** (A2, D4).
- **Teacher controls are read-heavy**: excellent live *visibility* (mirror + progress), but no lock/spotlight/take-control/broadcast/reset yet (B4).
- **Strengths that DO match your non-negotiables**: no-PII name-only join (A4), teacher-authority + big-screen guided flow (C3), no in-tool chat to police (B5), permissive licensing (D5), a public parent-share play link (C6).
