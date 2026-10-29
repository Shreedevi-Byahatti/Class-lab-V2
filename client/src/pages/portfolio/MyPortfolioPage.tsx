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
import { childFrozenImage, getMyPortfolio, previewPiece, sendPiece, setMyWall, setPieceHidden, PortfolioApiError } from "@/lib/portfolioApi";
import { getStudentInfo } from "@/lib/studentSession";
import { rollWallNames } from "@/lib/portfolio/wordlists";
import { pieceOf } from "@/lib/portfolio/pieceData";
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
  const me = getStudentInfo();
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

  const cards = useMemo(
    () => (data?.pieces ?? []).map((p) => ({ p, s: stateOf(p, (mode) => setSending({ piece: p, mode }), (h) => void hide(p, h)) })),
    [data],
  );
  const firstPrimary = cards.findIndex((c) => c.s.primary);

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

  return (
    <div className="sd-root">
      <div className="pf-wrap pf-page">
        <span className="pf-demo-tag">Local demo · nothing leaves this computer</span>
        <header className="pf-page-h">
          <h1 className="pf-wall-name">My portfolio</h1>
          <p className="pf-wall-line">
            {data.wallName ? <>Your wall name is <strong>{data.wallName}</strong>. Your real name is never on your wall.</> : "Pick a wall name. Your real name is never on your wall."}
          </p>
        </header>

        {!data.wallName && (
          <section className="pf-card" aria-labelledby="pf-pick">
            <h2 id="pf-pick" className="pf-piece-title">Pick your wall name</h2>
            <div className="pf-starters">
              {names.map((n) => (
                <button key={n} type="button" className="sd-btn" onClick={() => pickName(n)}>{n}</button>
              ))}
              <button type="button" className="pf-toggle" onClick={() => setNames(rollWallNames(3))}>Show me others</button>
            </div>
            {nameError && <p role="alert" className="pf-piece-sub">{nameError}</p>}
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

        {cards.length === 0 && (
          <p className="pf-banner">Your wall is waiting. When your teacher opens a project lesson, it shows up here.</p>
        )}

        {cards.map(({ p, s }, i) => {
          const shown = p.pending ?? p.live;
          return (
            <article className={`pf-card pf-tone-${s.tone}`} key={p.projectId} id={p.projectId}>
              <div className="pf-piece-h">
                <div>
                  <h2 className="pf-piece-title">{p.title}</h2>
                  {shown && <span className="pf-piece-sub">{shown.frozen.lessonTitle}</span>}
                </div>
                <span className={`pf-state pf-state-${s.tone}`}>{s.label}</span>
              </div>
              {s.detail && <p className="pf-state-detail">{s.detail}</p>}
              {p.pending && p.live && (
                <p className="pf-live-line">
                  <strong>{p.hidden ? "Hidden from your wall now:" : "On your wall now:"}</strong> {p.live.caption}
                </p>
              )}
              {shown && (
                <>
                  <p className="pf-caption">{shown.caption}</p>
                  <PieceView piece={shown.frozen} audience="child" showHeader={false} loadImage={childFrozenImage} />
                </>
              )}
              {(s.primary || s.secondary?.length) && (
                <div className="pf-actions">
                  {s.secondary?.map((a) =>
                    a.to ? <Link key={a.label} className="sd-btn" to={a.to}>{a.label}</Link>
                      : <button key={a.label} type="button" className="sd-btn" onClick={a.run}>{a.label}</button>,
                  )}
                  {s.primary && (s.primary.to ? (
                    <Link className={`sd-btn ${i === firstPrimary ? "primary" : ""}`} to={s.primary.to}>{s.primary.label}</Link>
                  ) : (
                    <button type="button" className={`sd-btn ${i === firstPrimary ? "primary" : ""}`} disabled={!data.wallName} onClick={s.primary.run}>
                      {s.primary.label}
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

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
