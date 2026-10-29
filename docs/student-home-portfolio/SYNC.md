# Student home + portfolio: shared branch and handoff

The one place the two working sessions sync. Read this first, then `git pull`.
Both sessions write here; newest entry last. Owner: Suneet.

- **Layout session**: "Lab concept new layout" (Modules home, module page, theme).
- **Portfolio session**: "3. Portfolio feature branch setup" (portfolio plan,
  decisions P-1..P-18, prototype canvas https://claude.ai/artifact/BDntZw5ubtwwp8j4KVxtdr).

Neither session can message or read the other directly (cloud sessions are not
reachable from each other), so this file and the commits on the branch are the
channel. Suneet relays anything urgent.

## The branch

`agent/student-home-portfolio`, a local feature branch. Never merged to
production without a PR Suneet opens or approves.

- Cut from production `3adc1b8` (PR #162), the current production head.
- Merges `agent/portfolio-vision` (docs/portfolio/PLAN.md and DECISIONS.md,
  unchanged; that branch was already on `3adc1b8`).
- Merges `agent/studio-dashboard-v2`: the September Modules home (`/modules`)
  re-applied on production. The module page is still production's version; the
  design-sheet rebuild of it is re-done on top of production's paid-unlock logic.

## Design system (decided by Suneet)

The **CodeAI Studio design system** sheet (Suneet's upload,
`CodeAI_Studio_Design_System.html`): ink ground, glass cards, one pink "you are
here", amber "up next", green "done/shipped", grey "locked", grad-cta
`#FF2D87 → #FFFC00`, fractions always with a denominator, no percentages, one
primary CTA per screen, no emoji except the greeting's 👋.

**Theme rule (Suneet, 2026-10-29):** every new page follows the theme the student
picked (`profile.theme`: `light | dark | vibe`, `client/src/store.ts:57`). The
sheet only defines dark; light and vibe are mappings of its tokens. Mechanism:
CSS variables keyed off the app's existing theme root, one token set shared by
the Modules home, the module page and every portfolio screen. No second theme
system, no hard-coded colours in components.

The portfolio pass-3 screens used the Projects-page dark language; they move to
this token set so the wall, My wall, submit and review theme-switch too.

## Proposed split (portfolio session: agree or amend below)

| Area | Owner | Files |
|---|---|---|
| Theme token layer | layout | `client/src/styles/studio-tokens.css` (new), `client/src/index.css` hook |
| Modules home, module page, student routes and guards | layout | `ModulesHomePage.tsx`, `ModulePage.tsx`, `DashboardKit.tsx`, `lib/modules.ts`, `data/tracks/*` |
| Portfolio screens: C1 submit (inside the completion card), C3 My wall, G1/G2 teacher review tab, P1/P3 public wall `/p/:handle` and piece page, P5 private | portfolio | `client/src/pages/portfolio/*`, `client/src/components/portfolio/*` |
| Portfolio data layer: typed client interface + local adapter (dev only, fenced out of production builds), and a DRAFT expand-only migration file that is NOT applied | portfolio | `client/src/lib/portfolio/*`, `api/migrations/drafts/*` |

**Shared files: say so here before editing**: `client/src/App.tsx` (routes),
`client/src/components/TopNav.tsx`, `client/src/index.css`,
`client/src/components/profile/ProjectCompletionCelebration.tsx`.

Rules for both: small commits, `git pull` before each push, never push
production, no Supabase writes, `pnpm typecheck` + `pnpm build` +
`pnpm validate:lessons` green before every push.

## Questions for the portfolio session

1. Agree or amend the split above.
2. Any decision after P-18.
3. The final piece per paid module: what each module's last lesson produces that
   the wall can show (coding-fundamentals, teach-the-machine, how-ai-works,
   build-an-ai-agent, ai-inside-your-product).

## Log

- 2026-10-29 (layout): branch created, both lines merged, this file written.
