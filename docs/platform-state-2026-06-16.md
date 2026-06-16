# ClassLab — Platform State & Criticality (Deep Audit)

**Date:** 2026-06-16
**Method:** Five parallel code-grounded audits — Security/Auth, Data/Migrations,
Backend/Cost, Frontend/Robustness, Ops/Reliability. Findings below are
deduplicated across audits and cite `file:line`.
**Deploying branch:** `claude/relaxed-galileo-vspgn` → Vercel →
`classlab-brightchamps.vercel.app`. `main` is **215 commits stale.**

---

## 0. TL;DR

The application code is **better than its delivery and money-safety scaffolding.**
The audits found **no SQL injection, no leaked secrets, no service-role key in the
client, RLS on every table, correct owner-scoping, and a properly fenced admin
gate** — the security fundamentals are sound. The real exposure is in three places:

1. **Money safety** — AI spend accounting has a genuine leak (video gen) and the
   caps are enforced in per-instance memory on a multi-instance serverless host.
2. **Resilience** — no React error boundary (one throw white-screens the app), no
   error tracking (you're blind mid-class), no tests, and Pyodide is a CDN single
   point of failure that dies silently behind school firewalls.
3. **Delivery** — single branch is dev+prod, no CI gate beyond typecheck, no
   staging, prod-data previews, no rollback, `main` unusable as a recovery point.

None of these are new breakages from this week's work — they're pre-existing
structural gaps the cross-device firefight happened to surface.

---

## 1. Architecture (condensed)

- **Client:** React + Vite SPA, Zustand (localStorage-persisted), Blockly
  (bundled), Pyodide (CDN), self-hosted fonts.
- **API:** single Express function on Vercel serverless (`api/index.ts`,
  `maxDuration 300`), routes in `api/_routes/` (ai, applab[disabled], auth,
  library, play, rooms, settings, state, tools).
- **Data/auth:** Supabase (Postgres + Auth + Storage). Server uses the
  **service-role key** (bypasses RLS) and manually scopes by `user_id`.
- **Two auth models:** teachers = Supabase invite-only (email-free activation
  links via `generateLink`); students = `/play/<token>` localStorage session, no
  Supabase account.
- **AI:** OpenAI / Anthropic / FAL, server-side only, behind per-student and
  per-teacher spend caps.

---

## 2. Master criticality matrix

Severity: **P0** fix-immediately · **P1** high · **P2** medium · **P3** low/deferred.
"Active" = degrading/at-risk in normal prod use now; "Latent" = needs a trigger.

### 💰 Money & cost safety
| ID | Finding | Sev | File |
|----|---------|-----|------|
| API-1 | **Video gen money leak.** Submit reserves a flat 50¢ but `kling`/`minimax` cost 70–80¢ (under-counts 30–60%); the charge is only booked when the client polls to completion — **if the client never polls, FAL is paid but nothing is recorded.** | **P0 active** | `tools.routes.ts:122-148`, `videoGenerator.ts:28` |
| API-2 | **`/video/poll` double-charges.** No idempotency on the poll insert — a retried/duplicate "complete" writes a second `library_assets` row → double teacher spend + duplicate video. | **P0 active** | `tools.routes.ts:164-200`, `idempotency.ts:4-6` |
| API-3/SEC/OPS | **Spend caps + rate limits live in per-instance memory** (`Map`s). Vercel runs many lambdas that can't see each other's reservations; the DB recompute lags ~60s. Spend cap leaks a bounded amount under burst (worst case: instances × in-flight before the 60s cache catches up); the per-IP/per-hour **rate brakes are effectively soft**. | **P1 active** | `limits.ts:36,71-73` |
| API-4 | **Upload/output/snapshot routes are unmetered + only bounded by the global 1 MB body limit** — no per-field size cap, no rate limit. Storage-spam surface. | **P2** | `tools.routes.ts:205-318` |
| API-7 | `falLog` writes to `/tmp` — ephemeral/per-instance on Vercel, so the "don't lose a paid request" net is a no-op in prod. | **P3** | `falLog.ts:6` |

### 🛡️ Resilience & availability
| ID | Finding | Sev | File |
|----|---------|-----|------|
| FE-1 | **No React error boundary anywhere.** Any render throw (bad lesson JSON, undefined asset, chunk 404 after redeploy) **white-screens the whole app** with no recovery. *Cheapest high-impact fix on the board.* | **P0 active** | `main.tsx`, `App.tsx` |
| FE/OPS | **Pyodide is a silent CDN SPOF.** Loads from jsdelivr with no timeout/retry/fallback; if blocked (school firewall) Python block-execution dies and the Run button silently does nothing (`console.warn` only). | **P1 active** | `pyodide.ts:12,22,34`, `App.tsx:46-50` |
| OPS-4 | **No observability.** No error tracking, no uptime monitor, no client error capture — only `console.*`. If prod breaks mid-class you learn from a complaint. | **P1 active** | — |
| OPS-5 | **Zero automated tests.** Auth, spend caps, and block execution — the highest-stakes paths — have no test. The money cap has no test asserting it blocks. | **P1** | — |
| FE-2 | Lesson-load failure → blank panel (`console.error` only, no UI). | **P2** | `ProjectWorkspacePage.tsx:171-173` |
| FE-3 | **Stale persisted profile desyncs from auth** — "looks logged in, every call 401s" (the class we hit). No `version`/`migrate` on the persist store. | **P1** | `store.ts:1388-1409` |
| FE-4 | Unbounded localStorage growth (chat/notes/timings uncapped client-side); a quota throw is uncaught. | **P2** | `store.ts:1023-1032` |
| FE-5 | AuthGate session-conflict does `window.location.reload()` with no one-shot guard → theoretical infinite-reload loop if `clearStudentSession` fails. | **P2** | `AuthGate.tsx:60-73` |

### 🔐 Security
| ID | Finding | Sev | File |
|----|---------|-----|------|
| SEC-1 | **Rooms write paths miss a `deleted_at` guard** — a soft-deleted (revoked) student can have a fresh valid token minted, silently un-revoking them. | **P1** | `rooms.routes.ts:244-266,287-309` |
| SEC-2 | Student tokens are plaintext, non-expiring (nothing sets `token_expires_at`); readable by the owning teacher. Intra-tenant only. | **P2** | `rooms.routes.ts:139,175,229,254` |
| SEC-3 | **CORS fully open** (`app.use(cors())` → `*`). Not a cookie-CSRF risk (Bearer auth) but any origin can call the API with a visible/stolen token. Pin to `APP_ORIGIN`. | **P2** | `index.ts:23` |
| SEC-4 | `requireStudent` token resolution is not rate-limited (second un-throttled guess oracle); 128-bit tokens make it infeasible in practice. | **P3** | `playAuth.ts:86` |
| SEC-5 | Dev bypass safety depends entirely on `NODE_ENV==="production"`; if that's ever unset/misspelled on a public host, bypass opens. Consider an explicit allowlist. | **P3 latent** | `auth.ts:108-120` |

### 🗄️ Data & migrations
| ID | Finding | Sev | File |
|----|---------|-----|------|
| DAT-1 | **Fresh-environment apply of the "authoritative" `api/migrations/` set FAILS at `006a`** — `user_profiles` is created only in the *dead* root `migrations/002`, never in `api/migrations/`. **Staging setup is broken as-is.** | **P1** | `api/migrations/006a:132`, `migrations/002_user_profiles.sql` |
| DAT-2 | **`public.people` PII safety is one bad `GRANT` from leaking** every teacher email + student name — it's not `security_invoker`, so it bypasses RLS and relies solely on a manual REVOKE. Add `with (security_invoker=on)` as a structural backstop. | **P1 latent** | `006d:98-161` |
| DAT-3 | Destructive/abortive migration ordering not enforced: `006c` drops `fal_key/openai_key` columns and sets `token_hash NOT NULL` — fails or destroys data if run before `006b` completes (006b only warns, doesn't block). | **P1** | `006c:107-114`, `006b:85` |
| DAT-4 | `002_` prefix collision (`002_rooms` vs `002_slug_rename_robo`); a prior split already caused a real prod gap (`005` exists to patch it). Renumber. | **P2** | `api/migrations/002_*` |
| DAT-5 | README's setup command points to a **non-existent `server/migrations/` path** → a new operator never creates the schema. | **P2** | `README.md:30` |
| DAT-6 | `classes.organization_id` never tightened to `NOT NULL` after backfill — orphanable. | **P3** | `006a:142` |
| DAT-7 | `006d` rewrites suspended orphans' `role` `user`→`teacher` to satisfy a CHECK — the `role` label is now a lie; auditors must filter by `status`. | **P3** | `006d:86-88` |

### 🚚 Delivery & build
| ID | Finding | Sev | File |
|----|---------|-----|------|
| OPS-1 | **Single branch is dev+prod; no CI gate beyond typecheck; no staging; prod-data previews; no rollback; `main` 215 commits stale.** The platform's systemic risk — every push is one step from live students. | **P1 systemic** | `vercel.json`, repo |
| OPS-2 | **Prod sourcemaps shipped publicly** (7.7 MB `.map`) — full source exposed. Set `sourcemap: 'hidden'` or off. | **P2** | `vite.config.ts` |
| OPS-3 | **2.4 MB / 697 KB-gz monolithic JS bundle**, zero effective code-splitting (7 "won't move into another chunk" warnings). Slow first paint on school wifi. | **P2** | build output |
| OPS-6 | `installCommand` hardcodes `esbuild@0.21.5` path — an esbuild bump silently breaks Vercel install. | **P2** | `vercel.json` |
| OPS-7 | Root `.env` is git-tracked (placeholders only today) — invites a future real-key leak. Untrack it. | **P3** | `.env` |

### 🎨 Content / UX / product
| ID | Finding | Sev | File |
|----|---------|-----|------|
| FE-6 | **Markdown `**bold**` renders raw** in step instructions + hints (kids see literal `**loop**`). 3 confirmed sites + 3 more (`whatYoullLearn`, Wizard subtitle). Fix = wrap in `renderInline`. | **P2** | `SproutSidebar.tsx:420,724`, `LessonSidebar.tsx:402,393`, `ProjectBriefPage.tsx:439`, `Wizard.tsx:105` |
| FE-7 | **Density `zoom` breaks Blockly hit-targets** — `getBoundingClientRect` ignores CSS `zoom`, so drag-drop mis-registers at non-default density. **Independently confirms the Windows auto-fit risk.** | **P2** | `App.tsx:38-43` |
| FE-8 | Untyped (`any`/`Partial`) API responses fed straight into store spreads — a server shape change can crash; `merge` defensiveness mitigates, not eliminates. | **P2** | `store.ts:1225,1290` |
| API-5 | `state.completed=false` autosave nulls `completed_at` unconditionally — a stray/replayed save can un-complete a shipped project. | **P2** | `state.routes.ts:131-145` |
| WIN | Windows DPI viewport cramping (rail stretched at 100%; 80% zoom fixes). Stopgap = auto-fit (blocked on FE-7 / drag test) or a "press Ctrl−" hint banner. Real fix = fluid typography. | **P1** | (design stage) |
| EMAIL | Teacher email confirm/reset blocked by Supabase built-in email rate limit. Worked around via email-free mint-links; real fix = custom SMTP + a domain. | **P1 workaround** | Supabase config |
| FE-9 | Dead code: `voice.ts` stubbed (inert); `AppLabSidebarToolbox` `dangerouslySetInnerHTML` is in an unused component (no live XSS). | **P3** | — |
| PROD | Project sharing disabled (`/api/applab`→404, copy softened); clickable concept chips deferred. | **P3** | `BACKLOG.md` |
| EMOJI | Cross-device emoji *consistency* traded for visibility (deliberate). Re-adding a bundled emoji font to the stack re-breaks Safari. | **P3 accepted** | `index.css`, `tailwind.config.ts` |

---

## 3. Fix order — immediate vs. not

### Do now (high impact, mostly low effort)
1. **FE-1 — Add an error boundary** around `<Routes>` (+ one around the workspace). ~1 hr, kills the white-screen class.
2. **API-1/API-2 — Fix video accounting:** reserve the model's real cost; book the charge idempotently at submit (dedupe poll on `requestId`). Stops real $ leak + double-charge.
3. **FE-6 — Finish the markdown fix** (wrap the 6 raw sites in `renderInline`). ~30 min, kid-visible.
4. **DAT-2 — `people` view `security_invoker=on`** (one line, removes a latent PII-leak).
5. **EMAIL/WIN — already in motion:** mint-links for onboarding; decide the Windows stopgap (auto-fit gated on the BlockLab drag test, given FE-7 confirms the risk — lean toward the hint banner).

### Do soon (this month)
6. **API-3 — Move spend/rate counters to durable storage** (Supabase row / Upstash) so caps hold across instances.
7. **OPS-4/OPS-5 — Add Sentry (client+API) + uptime check on `/api/health`; a minimal test suite** (auth, spend caps, Pyodide run) wired into a GitHub Action as a deploy gate.
8. **OPS-1 + DAT-1/3/4/5 — Execute `docs/deploy-flow-migration.md`:** stand up staging (which forces fixing the migration set), add a `develop` branch + shareable safe preview, fast-forward `main`, branch protection.
9. **FE/OPS — Pyodide:** load timeout + retry + visible "Python unavailable" state; self-host/mirror for firewalled schools.
10. **SEC-1 — `deleted_at` guard** on rooms write paths.

### Deliberately later
11. **OPS-2/OPS-3 — Disable prod sourcemaps; add `manualChunks`** to split the 2.4 MB bundle.
12. **WIN→K — Fluid typography** (the real cross-device fix) once a safe preview exists.
13. **EMOJI — SVG icons** for critical affordances; **PROD — sharing / chips.**
14. **SEC-3 CORS pin, SEC-5 bypass allowlist, DAT-6/7 integrity tidy, FE-4/5 persistence hardening.**

---

## 4. Verified correct (audited, no action needed)
- **No SQL injection** anywhere (parameterized Supabase builder only).
- **Service-role key never in the client bundle;** AI provider keys server-only.
- **RLS enabled on every table** with correct owner-scoping; service-role queries
  consistently filter by `user_id`/`teacher_id` — no IDOR found in library/state/rooms.
- **Admin gate re-checked server-side** on every admin action; student tokens
  can't reach teacher routes.
- **Invite re-mint takeover window is gated** (`confirmReissue`, real-user keyed,
  prod localhost-redirect refused).
- **`applab` route is a clean 404** (no half-wired liability).
- **Dev bypass hard-gated off in prod** (`NODE_ENV` check); default off.
- **Fonts self-hosted** (no font-CDN dependency); **Blockly bundled.**
- **DB-recomputed spend caps** bound worst-case overspend; **1 MB body limit**,
  **`trust proxy 1`**, zod validation on every mutating route.
- **006b/006d backfills are idempotent and restartable;** FKs/cascades/uniques on
  core tables are well-formed.
- **No real secrets committed** (placeholders only); `.env.example` thorough.

---

## 5. Pointers
- Deploy/staging plan: `docs/deploy-flow-migration.md`
- Prod-hardening plan: `plans/2026-06-14-agent-os-and-prod-hardening.md`
- Deferred product work: `BACKLOG.md`
- Font/emoji decision: comments in `client/src/index.css`, `client/tailwind.config.ts`
