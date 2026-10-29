// The child's own portfolio site (Suneet's reset, SYNC 33375bfc): every piece
// they can put on their wall, its state, and one thing to do next. Shown at
// /portfolio for a child when the portfolio is on (lib/portfolio/enabled.ts).
//
// One gradient button per screen (sheet rule): only the first card that has
// something to do gets it.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "@/styles/studio-tokens.css";
import "@/styles/studio-kit.css";
import "@/components/portfolio/portfolio.css";
import { PieceView } from "@/components/portfolio/PieceView";
import { SendPieceSheet } from "@/components/portfolio/SendPieceSheet";
import { childFrozenImage, getMyPortfolio, previewPiece, sendPiece, setFavourite, setMyWall, setPieceHidden, PortfolioApiError } from "@/lib/portfolioApi";
import { getStudentInfo } from "@/lib/studentSession";
import { rollWallNames } from "@/lib/portfolio/wordlists";
import { pieceOf } from "@/lib/portfolio/pieceData";
import { getLesson, getModule } from "@/lib/catalog";
import { moduleView, studentScope, type StudentScope } from "@/lib/modules";
import { getModuleManifest } from "@/lib/moduleData";
import { tileFor } from "@/lib/lessonArt";
import { useStudentInfo } from "@/hooks/useStudentInfo";
import { useStudentProgress, type LessonProgress } from "@/hooks/useStudentProgress";
import { WallAvatar } from "@/components/portfolio/WallView";
import { portfolioEnabled } from "@/lib/portfolio/enabled";
import type { MyPiece, MyPortfolio } from "@/lib/portfolio/types";
import { useStore } from "@/store";

type Action = { label: string; run?: () => void; to?: string; href?: string };
type CardState = { label: string; tone: "grey" | "amber" | "green" | "note"; detail?: string; primary?: Action; secondary?: Action[] };

function stateOf(p: MyPiece, open: (mode: "first" | "again" | "update") => void, hide: (h: boolean) => void): CardState {
  // "Open the lesson" resumes where the child is (QA2-05). Only the "fix it"
  // flow after a teacher note jumps to the piece's own step.
  const fix = pieceOf(p.projectId)?.fixStep;
  const lesson: Action = { label: "Open the lesson", to: `/projects/${p.projectId}` };
  const fixLesson: Action = { label: "Open the lesson", to: `/projects/${p.projectId}${fix ? `?step=${encodeURIComponent(fix)}` : ""}` };
  if (!p.open) return { label: "Your teacher opens this one", tone: "grey" };
  const pend = p.pending;
  // The live version stays the child's to hide or show at any time, even while
  // a newer one waits (owner rule "hide/replace any time", P-23).
  const liveToggle: Action[] = !p.live ? [] : p.hidden
    ? [{ label: "Show it on my wall", run: () => hide(false) }]
    : [{ label: "Hide it", run: () => hide(true) }];
  if (pend?.status === "with_teacher") {
    return {
      label: "With my teacher", tone: "amber",
      detail: p.live ? "The one on your wall stays up until your teacher and your grown-up say yes." : undefined,
      secondary: liveToggle.length ? liveToggle : undefined,
    };
  }
  if (pend?.status === "sent_back") {
    return {
      label: "My teacher sent a note", tone: "note", detail: pend.returnNote ?? undefined,
      primary: { label: "Send it again", run: () => open("again") }, secondary: [...liveToggle, fixLesson],
    };
  }
  if (pend?.status === "teacher_approved") {
    return {
      label: "Waiting for a grown-up", tone: "amber", detail: "Your teacher said yes. Now a grown-up at home looks at it.",
      secondary: liveToggle.length ? liveToggle : undefined,
    };
  }
  if (p.live && p.hidden) {
    return { label: "Hidden from my wall", tone: "grey", primary: { label: "Show it on my wall", run: () => hide(false) } };
  }
  if (p.live) {
    return {
      label: "On my wall", tone: "green",
      secondary: [{ label: "Hide it", run: () => hide(true) }, { label: "Send a new version", run: () => open("update") }, lesson],
    };
  }
  // Not finished yet: the lesson is the way forward, so it is the main action
  // and the reason shows before the child tries to send (QA1-14).
  if (p.notReady) return { label: "Not on your wall yet", tone: "grey", detail: p.notReady, primary: lesson };
  return { label: "Not on your wall yet", tone: "grey", primary: { label: "Send to my teacher", run: () => open("first") }, secondary: [lesson] };
}

export function MyPortfolioPage() {
  const [data, setData] = useState<MyPortfolio | null>(null);
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState<{ piece: MyPiece; mode: "first" | "again" | "update" } | null>(null);
  const [names, setNames] = useState<string[]>(() => rollWallNames(3));
  const [nameError, setNameError] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const [celebrateDone, setCelebrateDone] = useState(0);
  const me = getStudentInfo();
  const { session } = useStudentInfo();
  const progress = useStudentProgress();
  // The same scope as /home (layout's helpers; additive-only contract, SYNC).
  const scope = useMemo(
    () => (session?.type === "paid" ? studentScope({ grade: session.grade, activeProjectId: session.projectId, unlocked: session.unlocked }) : null),
    [session],
  );
  const location = useLocation();
  const theme = useStore((st) => st.profile.theme);
  const avatarId = useStore((st) => st.profile.avatarId);

  const load = useCallback(() => {
    setFailed(false);
    getMyPortfolio().then(setData).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  // D2 (syncWallLook): the wall and the parent page follow the child's current
  // theme and avatar. Re-sent whenever My wall opens and Settings changed them.
  useEffect(() => {
    if (!data) return;
    if (data.look?.theme === theme && (data.look?.avatarId ?? null) === (avatarId ?? null)) return;
    setMyWall({ look: { theme, avatarId: avatarId ?? null } }).then(setData).catch(() => { /* the wall keeps its old look */ });
  }, [data, theme, avatarId]);

  // /portfolio?send=<projectId> (from the end-of-lesson card) opens the sheet.
  useEffect(() => {
    const want = new URLSearchParams(location.search).get("send");
    const p = want && data?.pieces.find((x) => x.projectId === want);
    if (p && data?.wallName && p.open && !p.pending && !p.live && !p.notReady) setSending({ piece: p, mode: "first" });
  }, [location.search, data]);

  async function pickName(n: string) {
    setNameError(null);
    try {
      setData(await setMyWall({ wallName: n }));
    } catch (e) {
      setNameError(e instanceof PortfolioApiError ? e.message : "That didn't work. Try again.");
      setNames(rollWallNames(3));
    }
  }
  async function hide(p: MyPiece, h: boolean) {
    setData(await setPieceHidden(p.projectId, h));
  }

  const cardOf = useMemo(
    () => new Map((data?.pieces ?? []).map((p) => [p.projectId, stateOf(p, (mode) => setSending({ piece: p, mode }), (h) => void hide(p, h))])),
    [data],
  );
  const rowsForPrimary = data ? wallRows(data, scope, progress.of, me?.type === "paid") : [];
  const firstPrimaryRow = rowsForPrimary.findIndex((r) => r.piece && cardOf.get(r.piece.projectId)?.primary);
  // "It's on your wall!" once per version that went live (SPEC §3.3 banner key).
  const celebrate = useMemo(
    () => (data?.pieces ?? []).find((p) => p.live && !p.hidden && !wasSeen(me?.id, p.live.id)) ?? null,
    // celebrateDone re-reads the seen keys after a close
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, celebrateDone],
  );

  if (failed) {
    return (
      <div className="sd-root"><div className="pf-wrap pf-page">
        <p className="pf-banner" role="alert">Your portfolio didn't load.</p>
        <button type="button" className="sd-btn" onClick={load}>Try again</button>
      </div></div>
    );
  }
  if (!data) return <div className="sd-root"><div className="pf-wrap pf-page"><p className="pf-piece-sub">Loading…</p></div></div>;

  const publicUrl = data.linkId ? `${window.location.origin}/public-wall.html?l=${data.linkId}` : null;

  const paid = me?.type === "paid";
  const rows = wallRows(data, scope, progress.of, paid);

  return (
    <div className="sd-root">
      <div className="pf-wrap pf-page">
        <span className="pf-demo-tag">Local demo · nothing leaves this computer</span>
        <header className="pf-wall-h">
          <WallAvatar avatarId={avatarId ?? null} wallName={data.wallName ?? me?.name ?? "?"} />
          <div>
            <h1 className="pf-wall-name">My wall</h1>
            <p className="pf-wall-line">
              {paid ? "One final piece for each module. My teacher checks it first." : "My project goes here. My teacher checks it first."}
            </p>
          </div>
        </header>

        {(!data.wallName || rolling) ? (
          <section className="pf-card" aria-labelledby="pf-pick">
            <h2 id="pf-pick" className="pf-piece-title">{data.wallName ? "Roll a new wall name" : "Pick your wall name"}</h2>
            <p className="pf-piece-sub">Your real name is never on your wall.{data.wallName ? " Your wall's link stays the same." : ""}</p>
            <div className="pf-starters">
              {names.map((n) => (
                <button key={n} type="button" className="sd-btn" onClick={() => void pickName(n).then(() => setRolling(false))}>{n}</button>
              ))}
              <button type="button" className="pf-toggle" onClick={() => setNames(rollWallNames(3))}>Show me others</button>
              {data.wallName && <button type="button" className="pf-toggle" onClick={() => setRolling(false)}>Keep {data.wallName}</button>}
            </div>
            {nameError && <p role="alert" className="pf-piece-sub">{nameError}</p>}
          </section>
        ) : (
          <section className="pf-card pf-name-row">
            <span className="pf-sheet-k">My wall name</span>
            <strong className="pf-name-v">{data.wallName}</strong>
            <button type="button" className="pf-toggle" onClick={() => { setNames(rollWallNames(3)); setRolling(true); }}>Roll a new one</button>
          </section>
        )}

        {publicUrl && (
          <section className="pf-card pf-share">
            <div>
              <h2 className="pf-piece-title">Your wall is shared</h2>
              <p className="pf-piece-sub">Anyone with this link can see the pieces on your wall.</p>
            </div>
            <a className="sd-btn" href={publicUrl} target="_blank" rel="noreferrer">See it as others will</a>
          </section>
        )}

        {!data.pieces.some((p) => p.live || p.pending) && (
          <WallIntro pieces={data.pieces} paid={paid} />
        )}

        {rows.map((row, i) => {
          const p = row.piece;
          const s = p ? cardOf.get(p.projectId)! : null;
          const shown = p ? (p.pending ?? p.live) : null;
          const fav = !!p && data.favourite === p.projectId;
          const canFav = !!p?.live && !p.hidden;
          const art = p ? getLesson(p.projectId)?.thumbnail ?? null : null;
          return (
            <article className={`pf-card pf-mcard${s ? ` pf-tone-${s.tone}` : ""}`} key={row.key} id={p?.projectId}>
              <div className={`pf-mcard-pic${shown ? "" : " is-empty"}`}>
                {shown ? (
                  <PieceView piece={shown.frozen} audience="child" variant="hero" loadImage={childFrozenImage} />
                ) : art && p?.open ? (
                  <img className="pf-cover" src={tileFor(art)} alt="" />
                ) : (
                  <div className="pf-mcard-slot" aria-hidden>
                    <svg viewBox="0 0 24 24" width="28" height="28"><rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
                  </div>
                )}
              </div>
              <div className="pf-mcard-body">
                <div className="pf-mcard-top">
                  <span className="pf-eyebrow">{row.title}</span>
                  {row.counts && <span className="pf-mcard-count">{row.counts.done} of {row.counts.total} {row.counts.unit} done</span>}
                </div>
                {row.counts && (
                  <div className="pf-bar" role="progressbar" aria-label={`${row.counts.done} of ${row.counts.total} ${row.counts.unit} done`}
                    aria-valuemin={0} aria-valuemax={row.counts.total} aria-valuenow={row.counts.done}>
                    <span style={{ width: `${row.counts.total ? (100 * row.counts.done) / row.counts.total : 0}%` }} />
                  </div>
                )}
                <h2 className="pf-piece-title">{p ? p.title : "Final project"}</h2>
                {s ? <span className={`pf-state pf-state-${s.tone}`}>{s.label}</span> : <span className="pf-state pf-state-grey">Coming soon</span>}
                {!p && <p className="pf-state-detail">This module's final project is on its way. It shows up here when it's ready.</p>}
                {s?.detail && <p className="pf-state-detail">{s.detail}</p>}
                {p?.pending && p.live && (
                  <p className="pf-live-line">
                    <strong>{p.hidden ? "Hidden from your wall now:" : "On your wall now:"}</strong> {p.live.caption}
                  </p>
                )}
                {/* DEMO FIXTURE: the Grades 6-8 capstones don't save their card yet
                    (CT-4), so pnpm demo seeds a sample one (QA3-08). */}
                {portfolioEnabled() && p?.open && p.role === "capstone" && <span className="pf-demo-tag">Demo fixture · sample card lines, the lesson doesn't save them yet</span>}
                {shown && (
                  <>
                    <p className="pf-caption">{shown.caption}</p>
                    {shown.wallNote && (
                      <div className="pf-teacher">
                        <div className="pf-teacher-k">From my teacher</div>
                        <p className="pf-teacher-v">{shown.wallNote}</p>
                      </div>
                    )}
                  </>
                )}
                {(s?.primary || s?.secondary?.length || canFav) && (
                  <div className="pf-actions pf-mcard-actions">
                    {canFav && (
                      <button type="button" className={`sd-btn pf-fav${fav ? " is-on" : ""}`} aria-pressed={fav}
                        onClick={() => void setFavourite(fav ? null : p!.projectId).then(setData)}>
                        {fav ? "★ My favourite" : "☆ Make it my favourite"}
                      </button>
                    )}
                    {s?.secondary?.map((a) =>
                      a.to ? <Link key={a.label} className="sd-btn" to={a.to}>{a.label}</Link>
                        : <button key={a.label} type="button" className="sd-btn" onClick={a.run}>{a.label}</button>,
                    )}
                    {s?.primary && (s.primary.to ? (
                      <Link className={`sd-btn ${i === firstPrimaryRow ? "primary" : ""}`} to={s.primary.to}>{s.primary.label}</Link>
                    ) : (
                      <button type="button" className={`sd-btn ${i === firstPrimaryRow ? "primary" : ""}`} disabled={!data.wallName} onClick={s.primary.run}>
                        {s.primary.label}
                      </button>
                    ))}
                  </div>
                )}
                {shown && (
                  <details className="pf-more">
                    <summary>See all of it</summary>
                    <PieceView piece={shown.frozen} audience="child" showHeader={false} loadImage={childFrozenImage} />
                  </details>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {celebrate && (
        <OnYourWall
          piece={celebrate}
          onClose={() => {
            markSeen(me?.id, celebrate.live!.id);
            setCelebrateDone((d) => d + 1);
          }}
        />
      )}

      {sending && (
        <SendPieceSheet
          title={sending.piece.title}
          mode={sending.mode}
          initialCaption={sending.mode === "first" ? "" : (sending.piece.pending ?? sending.piece.live)?.caption ?? ""}
          ownNames={me?.name ? [me.name] : []}
          loadPreview={() => previewPiece(sending.piece.projectId)}
          loadImage={childFrozenImage}
          send={async (caption) => {
            try {
              const r = await sendPiece(sending.piece.projectId, caption);
              return "refused" in r ? { ok: false as const, message: r.message } : { ok: true as const };
            } catch (e) {
              return { ok: false as const, message: e instanceof PortfolioApiError ? e.message : "Not sent. Try again." };
            }
          }}
          onClose={(sent) => {
            setSending(null);
            if (sent) load();
          }}
        />
      )}
    </div>
  );
}

/** Before anything is on the wall or waiting: what the wall is, how a piece
 *  gets there, and which project will be the first one (P-30: every paid child
 *  sees Portfolio, so this must read well with nothing ready yet). */
function WallIntro({ pieces, paid }: { pieces: MyPiece[]; paid: boolean }) {
  const first = pieces.find((p) => p.open && !p.notReady) ?? pieces.find((p) => p.open) ?? pieces[0];
  const lessonTitle = first ? getLesson(first.projectId)?.title?.replace(/[\p{Extended_Pictographic}\u200D\uFE0F]/gu, "").trim() : null;
  const moduleTitle = first?.moduleId ? getModule(first.moduleId)?.title ?? null : null;
  let firstLine: string;
  if (!first) {
    firstLine = paid
      ? "Your module's final project shows up here once it is ready. Your teacher opens it when your class gets there."
      : "When you finish your project, it shows up here.";
  } else if (!first.open) {
    firstLine = `Your first piece will be ${first.title}${moduleTitle ? `, the final project of ${moduleTitle}` : ""}. Your teacher opens it when your class gets there.`;
  } else if (first.notReady) {
    firstLine = `Your first piece will be ${first.title}${lessonTitle ? `, from ${lessonTitle}` : ""}. Finish that lesson, then send it.`;
  } else {
    firstLine = `${first.title} is ready. Send it to your teacher below.`;
  }
  return (
    <section className="pf-card pf-intro" aria-label="How your wall works">
      <h2 className="pf-piece-title">Your wall shows off what you build</h2>
      <ol className="pf-intro-steps">
        <li><strong>You finish a project</strong> and send it to your teacher.</li>
        <li><strong>Your teacher checks it.</strong> They can say yes or send you a note.</li>
        <li><strong>A grown-up at home says yes</strong>, and it goes on your wall under your wall name.</li>
      </ol>
      <p className="pf-state-detail">{firstLine}</p>
    </section>
  );
}

// ── Module rows (the design's one card per module, screenshot 14) ──────────

type WallRow = {
  key: string;
  /** The eyebrow: the module's title, or a demo's lesson title. */
  title: string;
  counts: { done: number; total: number; unit: "lessons" | "steps" } | null;
  piece: MyPiece | null;
};

/** One row per module in the child's scope (the same list as /home), each
 *  with its final piece or an empty slot; a demo child gets one row per demo
 *  piece, counted in steps. The only place the wall reads layout's helpers. */
function wallRows(data: MyPortfolio, scope: StudentScope | null, of: (projectId: string) => LessonProgress, paid: boolean): WallRow[] {
  const rows: WallRow[] = [];
  const used = new Set<string>();
  if (paid && scope) {
    for (const id of scope.modules) {
      const manifest = getModuleManifest(id);
      const counts = manifest ? moduleView(manifest, { audience: "student", scope, progress: of }).counts : null;
      const piece = data.pieces.find((p) => p.moduleId === id && p.role === "capstone") ?? null;
      if (piece) used.add(piece.projectId);
      rows.push({ key: id, title: getModule(id)?.title ?? manifest?.title ?? id, counts: counts ? { ...counts, unit: "lessons" } : null, piece });
    }
  }
  for (const p of data.pieces) {
    if (used.has(p.projectId)) continue;
    const lp = of(p.projectId);
    rows.push({
      key: p.projectId,
      title: p.role === "capstone" ? (getModule(p.moduleId)?.title ?? p.title) : (cleanTitle(getLesson(p.projectId)?.title) ?? p.title),
      counts: lp.taskCount ? { done: lp.stepsDone, total: lp.taskCount, unit: "steps" } : null,
      piece: p,
    });
  }
  return rows;
}

const cleanTitle = (t: string | undefined) => t?.replace(/[\p{Extended_Pictographic}\u200D\uFE0F]/gu, "").replace(/\s+/g, " ").trim();

// ── "It's on your wall!" (the design's Celebrate moment, screenshot 13) ───────

const seenKey = (studentId: string | undefined, versionId: string) => `classlab_portfolio_seen:${studentId ?? "?"}:${versionId}:published`;
function wasSeen(studentId: string | undefined, versionId: string): boolean {
  try { return localStorage.getItem(seenKey(studentId, versionId)) === "1"; } catch { return true; } // no storage: never nag
}
function markSeen(studentId: string | undefined, versionId: string): void {
  try { localStorage.setItem(seenKey(studentId, versionId), "1"); } catch { /* the banner may show again */ }
}

function OnYourWall({ piece, onClose }: { piece: MyPiece; onClose(): void }) {
  const v = piece.live!;
  return (
    <div className="pf-sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="pf-sheet-panel sd-root pf-onwall" role="dialog" aria-modal="true" aria-labelledby="pf-onwall-t" onClick={(e) => e.stopPropagation()}>
        <div className="pf-eyebrow">A grown-up said yes</div>
        <h2 id="pf-onwall-t" className="pf-onwall-title">It's on your wall!</h2>
        <PieceView piece={v.frozen} audience="child" variant="hero" loadImage={childFrozenImage} />
        {v.wallNote && (
          <div className="pf-teacher">
            <div className="pf-teacher-k">From my teacher</div>
            <p className="pf-teacher-v">{v.wallNote}</p>
          </div>
        )}
        <button type="button" className="sd-btn primary" autoFocus onClick={onClose}>See my wall</button>
      </div>
    </div>
  );
}
