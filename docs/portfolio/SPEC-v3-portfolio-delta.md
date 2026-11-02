# SPEC v3 portfolio delta: Suneet's reset, as built

Status: **PROPOSED, 2026-10-29** (the §4 decisions are DECIDED). This is the portfolio session's list of every
SPEC v2 portfolio row that Suneet's reset changes (SYNC `33375bfc`, P-17 kept in
`ab53fd81`). It covers both coding demos and paid capstones on the wall
(PIECE-CONTRACT.md). Each row says what replaces it and where the local build
does it. Layout folds this into SPEC v3; nothing here changes SPEC.md directly
(§10.1: a SYNC entry plus an ack).

**Proven only locally.** Everything below runs in `pnpm demo` against the fake
server:
- `scripts/portfolio-demo-flow.mjs`: 61 API checks;
- `scripts/portfolio-demo-ui.mjs`: 28 checks clicked in a browser;
- `scripts/portfolio-demo-webapp.mjs`: 13 browser checks on the planner piece.

The real api, migration and public deploy (PR-6, PR-7) are not written.

## 1. The model in one paragraph

A wall piece is one lesson marked in its file:
- every coding demo lesson, as `role: "demo"`;
- each paid module's capstone, as `role: "capstone"`, one per module (P-17).

The child sends it. The teacher approves it or sends it back. A grown-up
approves it on a **separate parent link** that the teacher shares. Only then is
it public, at the unguessable link.

- There is no try limit. A new version goes through teacher then parent again,
  and the old one stays up until then.
- The child can hide a piece at once, and show the same version again without a
  new approval.
- There is no paper slip, no consent row, and no wall-level share switch.

## 2. Rows replaced

| SPEC v2 | Was | Now | Built in |
|---|---|---|---|
| Header, §1 purpose 3 | The teacher records a parent's signed paper yes | The parent approves each piece on the parent link | `engine.ts` `parentApprove`; `src/public/main.tsx` FamilyPage |
| §1 Q&A "portfolio link" | The link goes home on a printed card after the slip | The parent page shows the public link once something is published; the child sees it on My portfolio (B4 kept) | `engine.ts` `familyView`, `myPortfolio` |
| §2 routes | `/p/*` only | `/p/<linkId>[/<projectId>]` public, `/f#<code>` parent. Locally both are `/public-wall.html`, and PR-7 rewrites them | `client/public-wall.html` |
| §3.3 My wall | Share switch, consent states, try strip, `finalPieceState` (7 states) | One card per offered piece. States: closed ("Your teacher opens this one"), not sent, with my teacher, note, waiting for a grown-up, on my wall, hidden. Actions: send, send again, send a new version, hide, show | `pages/portfolio/MyPortfolioPage.tsx` |
| §3.4 Send sheet | "Try 1 of 3" label | Version label not shown; any number of versions | `components/portfolio/SendPieceSheet.tsx` |
| §3.4 completion line | Paid final only | Also demo lessons; the offer depends on the child (`wallOfferFor`); no auto-close while the offer shows | `ProjectCompletionCelebration.tsx` (layout moves `offerFor` to `studentScope`) |
| §3.5 queue row | "Try N of 3" | "version N"; demo or module project | `components/portfolio/teacher/TeacherPortfolio.tsx` |
| §3.5 Approve label | "goes public now" when the wall is public | "Approve · goes to the parent": a teacher's yes never publishes by itself | same |
| §3.6 Walls | Slips, Slips returned, link cards, Withdraw, Make private | Per child: on the wall, waiting for the parent, with you, parent link (make / remake, shown once), new public link, reports | same |
| §3.7 pill | "2 waiting for a slip" | "1 reported · 3 to check · 2 waiting for a parent" (`/api/portfolio/summary`), on demo rooms too (P-24). The Rooms badge counts to check + reported, never waiting for a parent | `lib/portfolio/summary.ts`, `lib/portfolioSummary.ts`, `RoomWaitingPill.tsx`; `RoomsListPage` slot; `TopNav` badge |
| §3.10 misses | + asking, ready, declined, expired consent | Not published, hidden, taken down, unknown, retired, room archived, open report | `engine.ts` `isPublic` |
| §3.11 grown-up stop | Hides; the teacher confirms (B1) | **Kept** on the public page. Also: the parent's own "Stop sharing everything" on the parent page unpublishes all and replaces the public link, with no teacher step (the parent link authenticates them) | `engine.ts` `parentStop`, `report` |
| §4.1 piece key | `moduleId` | `projectId` (demos have no module identity), so `/p/<linkId>/<projectId>` | `engine.ts`, routes |
| §4.5 tries | D9: 3 tries; `portfolio_tries` | **Dropped.** One pending version per piece; a newer send supersedes the pending one | `engine.ts` `send` |
| §4.7 going public | Slip, return strip, password batch, link card | Parent link: the teacher makes it, the parent opens `/f#<code>` and approves or "Not now" per piece. Only a sha256 of the code is stored; a remake retires the old code | `engine.ts` `mintParentLink`, `studentByParentCode` |
| §4.8 table | Switch off / make private / withdraw / rotate | Child hide (instant); parent stop (unpublish all + new link); teacher new public link; teacher take-down | `engine.ts` |
| §6 row 1 | Nothing public without a recorded consent | Nothing public without the parent's approval of **that version** | `engine.ts` `parentApprove`, `isPublic` |
| §6 row 2 | A child cannot record consent | A child cannot approve: the parent route takes `X-Parent-Token`, never a play token (checked: 401) | routes; `portfolio-demo-flow.mjs` |
| §6 row 3 | `frozenSha` checked by the teacher | Checked by the teacher **and** the parent: both approve the same bytes | `engine.ts` `review`, `parentApprove` |
| §6 row 27 | A teacher can record a Yes with no slip | **New residual:** the parent link is a bearer code. Whoever holds it can approve, including a child handed the link. Mitigations: the code is never in a child payload; the teacher can remake it; the parent page shows the child's first name so a wrong link is noticed | `engine.ts`; D-new-1 |
| §8.3 tables | `portfolio_walls`, `_links`, `_consents`, `_tries`, `_submissions`, `_reports` | `walls` (+ `parent_token_hash`), `links`, `pieces` (student, project, role, module, hidden, live, pending), `versions` (+ `teacher_approved_at`, `published_at`, `parent_not_now_at`, `hidden_fields`), `reports`. No consents or tries tables | `engine.ts` `PortfolioState` |
| §8.4 fences | `localAdapter` (localStorage mock) | Dropped: the demo fake server answers the real routes, and the client uses one HTTP client. Fence: `client/demo/**` is serve-only, and `vite.demo.config.ts` refuses `build` | layout's shell |
| §9.1 `PieceKind`, `finalPiece` | 4 kinds in `lib/modules.ts`; manifest `finalPiece` | 8 kinds in `lib/portfolio/types.ts` (`web-app` is frozen code, P-25); the marker lives in the lesson file and the catalog; the manifest names the slot (layout ACK #1-2) | PIECE-CONTRACT.md |
| §9.3 port | `PortfolioPort` with `triesUsed`, `recordParentAnswers`, `withdrawConsent`, `setShareIntent` | The reset-model routes (SYNC `f491540a`) | `lib/portfolioApi.ts`, `src/public/publicClient.ts` |
| D4 | Signed slip, recorded by the teacher | Parent approves on the parent link | |
| D8 | The teacher approves each piece; the parent says yes once | The teacher **and** the parent approve each version | |
| D9 | Hard 3 tries | No limit | |
| D17 | A new try only from an approved piece | A new version at any time; one pending at once | |
| D18 | Take-down, then a same-try resend | Take-down, then any new version (teacher then parent again) | |
| D21 | Consent lifetime, 12 months | No consent row. A piece stays up until hidden, taken down, stopped, archived or deleted. **Open:** a time limit for demo pieces (Suneet) | |
| D22, D23 | Slip recording, slip text | Dropped. **New:** how the teacher gets the parent link to the family (D-new-2) | |
| D24 | Consent rows kept 1 year | Superseded and hidden versions purged after 90 days (unchanged); no consent rows | |
| D26 | Report; grown-up stop | Kept, plus the parent's own stop (above) | |

## 3. Rows that stand unchanged

§3.8-§3.9 (wall and piece page: wall name only, no real name, grade, teacher or
room), §3.10's single miss, §4.2 (wall names rolled, never typed, unique per
room), §4.3 (freeze at send; server-side freezers), §4.6 take-down, §4.13
(noindex, no-store, no-referrer; one generic preview, D27), §6 rows 5-10, 12-17,
20-21, 23, 26 and 28, and D19, D20, D25, D33 and D34.

## 4. New decisions (Suneet took all four defaults, 2026-10-29; DECISIONS.md P-21 to P-24)

| # | Decision | Decided |
|---|---|---|
| D-new-1 | Accept the parent link as a bearer code (residual above), or add a second factor (for example the child's first name typed by the parent) | Bearer code, remakeable |
| D-new-2 | How the parent link reaches the family: the teacher copies it into a message, prints a card, or ClassLab emails it | The teacher copies it (Walls tab) |
| D-new-3 | Does a parent approve each version, or once per piece and then trust later versions the teacher approves? | Each version |
| D-new-4 | Demo pieces: how long they stay after the trial, and whether they move to a paid wall | Per room; down with the room |

## 5. Not built yet (portfolio)

- **Real server (PR-6): drafted and tested locally, not applied** (2026-11-02,
  `docs/portfolio/drafts/README.md`). It needs a staging rehearsal, the client's
  server flag, and the release ladder before any switch-on.
- **Public deploy (PR-7):** the rewrite for `/p/*` and `/f`, plus rate limits.
- **Piece kinds:** every coding demo kind is built; `web-app` is frozen code
  run in a locked frame, not a screenshot (P-25). The Hatch and doodle exhibits
  wait for How AI Works L10 and `doodle-l10-expo`.
