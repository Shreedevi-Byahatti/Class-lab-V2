// The public shell (SPEC §3.8-§3.11, §7): its own entry, with no store, session,
// router or Supabase. One page, two views:
//   ?l=<linkId>[&p=<projectId>]  the child's public wall (anyone with the link)
//   #f=<code>                    the parent's view, from the teacher's parent link;
//                                the code sits after "#", so no server log or
//                                Referer header ever carries it.
// In production PR-7 rewrites /p/* and /f to this page; locally it is
// /public-wall.html.
import "../fonts-self-hosted.css";
import "../index.css";
import "../styles/studio-tokens.css";
import "../styles/studio-kit.css";
import "../components/portfolio/portfolio.css";
import { createRoot } from "react-dom/client";
import { useCallback, useEffect, useState } from "react";
import type { FamilyView, PublicPiece, PublicWall, ReportReason, Unavailable } from "../lib/portfolio/types";
import { WallView } from "../components/portfolio/WallView";
import { PieceView } from "../components/portfolio/PieceView";
import * as api from "./publicClient";
import { portfolioEnabled } from "../lib/portfolio/enabled";

/** Only in `pnpm demo`: the shell PR-7 deploys must never say "demo". */
const DemoTag = ({ children, wall }: { children: string; wall?: boolean }) => {
  if (!portfolioEnabled()) return null;
  const tag = <span className="pf-demo-tag">{children}</span>;
  return wall ? <div className="pf-wall">{tag}</div> : tag; // the wall's own column
};

const params = new URLSearchParams(location.search);
const familyCode = new URLSearchParams(location.hash.slice(1)).get("f");

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="sd-root" style={{ minHeight: "100vh" }}>
      <div className="pf-wrap pf-page" style={{ margin: "0 auto" }}>{children}</div>
    </div>
  );
}

/** One page for every miss (SPEC §3.10): it never says whether a wall exists. */
const Nothing = () => (
  <Shell>
    <DemoTag wall>Local demo · pretend data · public page</DemoTag>
    <h1 className="pf-wall-name">There's nothing to see at this link.</h1>
    {/* No link into the app: a public visitor has no account there (QA3-19). */}
    <p className="pf-wall-line">If someone shared it with you, ask them for a new one.</p>
  </Shell>
);

// ── public wall ─────────────────────────────────────────────────────────────

function Report({ linkId, projectId }: { linkId: string; projectId?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [done, setDone] = useState(false);
  if (done) {
    return <p className="pf-piece-sub" role="status">{reason === "grown_up_stop" ? "Thanks. Anything shared at this link is hidden now. If it is your child's, their teacher will check with your family." : "Thanks. A grown-up at ClassLab will look at it."}</p>;
  }
  if (!open) return <button type="button" className="pf-toggle" onClick={() => setOpen(true)}>Report a problem</button>;
  const reasons: [ReportReason, string][] = [
    ["personal_info", "It shows someone's personal details"], ["unkind", "Something on it is unkind"],
    ["not_theirs", "This isn't this child's own work"], ["grown_up_stop", "I'm this child's grown-up: stop sharing"], ["other", "Something else"],
  ];
  return (
    <fieldset className="pf-card" style={{ gap: 8 }}>
      <legend className="pf-label">What's wrong?</legend>
      {reasons.map(([r, label]) => (
        <label key={r} className="pf-piece-sub"><input type="radio" name="reason" onChange={() => setReason(r)} /> {label}</label>
      ))}
      <div className="pf-actions">
        <button type="button" className="sd-btn" onClick={() => setOpen(false)}>Cancel</button>
        <button type="button" className="sd-btn primary" disabled={!reason} onClick={async () => {
          await api.report({ linkId, projectId: reason === "grown_up_stop" ? null : projectId ?? null, reason: reason! });
          setDone(true);
        }}>Send</button>
      </div>
    </fieldset>
  );
}

function PublicPage({ linkId, projectId }: { linkId: string; projectId: string | null }) {
  const [wall, setWall] = useState<PublicWall | PublicPiece | Unavailable | null>(null);
  useEffect(() => {
    (projectId ? api.getPiece(linkId, projectId) : api.getWall(linkId)).then(setWall).catch(() => setWall({ unavailable: true }));
  }, [linkId, projectId]);
  // D2: the child's look, else light. The single-piece read carries the wall's
  // look too, so a piece link matches the wall it came from.
  useEffect(() => {
    if (wall && !("unavailable" in wall)) document.documentElement.setAttribute("data-theme", wall.theme ?? "light");
  }, [wall]);
  if (!wall) return <Shell><p className="pf-piece-sub">Loading…</p></Shell>;
  if ("unavailable" in wall) return <Nothing />;
  if ("pieces" in wall) {
    return (
      <Shell>
        <DemoTag wall>Local demo · pretend data · public page</DemoTag>
        <WallView wall={wall} mode="public" pieceHref={(id) => `?l=${encodeURIComponent(linkId)}&p=${encodeURIComponent(id)}`} loadImage={async (pid) => api.publicImageUrl(linkId, pid)} />
        <div className="pf-foot pf-wall"><Report linkId={linkId} /></div>
      </Shell>
    );
  }
  return (
    <Shell>
      <DemoTag wall>Local demo · pretend data · public page</DemoTag>
      <p className="pf-wall-line"><a href={`?l=${encodeURIComponent(linkId)}`}>← The whole wall</a></p>
      {/* The design's piece page (screenshot 21): the piece first, then its
          module, title, the child's line and the teacher's note. */}
      <article className="pf-card pf-wcard">
        <PieceView piece={wall.frozen} audience="public" showHeader={false} loadImage={async () => api.publicImageUrl(linkId, wall.projectId)} />
        {wall.eyebrow && <div className="pf-eyebrow">{wall.eyebrow}</div>}
        <h1 className="pf-wcard-title">{wall.title}</h1>
        <p className="pf-caption">{wall.caption}</p>
        {wall.wallNote && (
          <div className="pf-teacher"><div className="pf-teacher-k">From my teacher</div><p className="pf-teacher-v">{wall.wallNote}</p></div>
        )}
      </article>
      <div className="pf-foot"><Report linkId={linkId} projectId={wall.projectId} /></div>
    </Shell>
  );
}

// ── parent view ─────────────────────────────────────────────────────────────

function FamilyPage({ code }: { code: string }) {
  const [view, setView] = useState<FamilyView | null | "bad">(null);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => api.getFamily(code).then((v) => setView(v ?? "bad")), [code]);
  useEffect(() => void load(), [load]);
  // D2: the parent sees the wall in the child's look, like the public does.
  useEffect(() => {
    if (view && view !== "bad") document.documentElement.setAttribute("data-theme", view.theme ?? "light");
  }, [view]);
  if (view === null) return <Shell><p className="pf-piece-sub">Loading…</p></Shell>;
  if (view === "bad") return <Nothing />;
  const link = view.linkId ? `${location.origin}/public-wall.html?l=${view.linkId}` : null;
  return (
    <Shell>
      <DemoTag>Local demo · grown-up's page</DemoTag>
      <header className="pf-page-h">
        <h1 className="pf-wall-name">{view.childFirstName}'s ClassLab wall</h1>
        <p className="pf-wall-line">
          On the wall it shows as <strong>{view.wallName ?? "a made-up name"}</strong>, never {view.childFirstName}'s real name.
          Nothing goes on it until you say yes here.
        </p>
      </header>
      {msg && <p className="pf-banner" role="status">{msg}</p>}

      {view.awaiting.length === 0 && view.published.length === 0 && (
        <p className="pf-banner">Nothing is waiting for you right now. When {view.childFirstName}'s teacher checks a project, it shows up here.</p>
      )}

      {view.awaiting.map((a, i) => (
        <article className="pf-card" key={a.version.id}>
          <div className="pf-piece-h">
            <h2 className="pf-piece-title">{a.title}</h2>
            <span className="pf-state pf-state-amber">Waiting for you</span>
          </div>
          <p className="pf-state-detail">{view.childFirstName}'s teacher checked this. Can it go on the wall?</p>
          {a.replacesLive && (
            <p className="pf-live-line">This is a new version. It replaces the one on the wall now.</p>
          )}
          <p className="pf-caption">{a.version.caption}</p>
          {a.version.wallNote && (
            <div className="pf-teacher"><div className="pf-teacher-k">From the teacher</div><p className="pf-teacher-v">{a.version.wallNote}</p></div>
          )}
          <PieceView piece={a.version.frozen} audience="public" showHeader={false} loadImage={(ref) => api.familyImage(code, ref)} />
          {a.skills.length > 0 && (
            <div>
              <div className="pf-teacher-k">What {view.childFirstName} practised</div>
              <ul className="pf-skills">{a.skills.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          )}
          <div className="pf-actions">
            <button type="button" className="sd-btn" onClick={async () => { await api.notNow(code, a.version); setMsg("Okay. It stays off the wall."); }}>Not now</button>
            <button type="button" className={`sd-btn ${i === 0 ? "primary" : ""}`} onClick={async () => {
              const r = await api.approve(code, a.version);
              setMsg(r.status === 200 ? "It's on the wall now." : r.body?.message ?? "That didn't work. Reload the page.");
              await load();
            }}>Yes, put it on the wall</button>
          </div>
        </article>
      ))}

      {view.published.length > 0 && (
        <section className="pf-card">
          <h2 className="pf-piece-title">On the wall now</h2>
          <ul className="pf-skills">{view.published.map((p) => <li key={p.version.id}>{p.title}{p.hidden ? " (hidden by your child)" : ""}</li>)}</ul>
          {link && <ShareLink link={link} />}
          <div className="pf-actions">
            <button type="button" className="sd-btn" onClick={async () => {
              if (!confirm("Take everything off the wall? Links you already shared will stop working.")) return;
              await api.stopSharing(code);
              setMsg("Sharing stopped. Old links no longer work.");
              await load();
            }}>Stop sharing everything</button>
          </div>
        </section>
      )}
    </Shell>
  );
}

/** The family share link: a read-only field and a Copy button, like the
 *  teacher's Walls tab (QA2-10). */
function ShareLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="pf-share-link">
      <label className="pf-teacher-k" htmlFor="pf-family-link">Share this link with family</label>
      <span className="pf-linkbox">
        <input id="pf-family-link" readOnly className="chat-input pf-link-input" value={link} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="sd-btn" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setCopied(true); } catch { /* the field is selectable */ }
        }}>{copied ? "Copied" : "Copy"}</button>
        <a className="sd-btn" href={link} target="_blank" rel="noreferrer">Open</a>
      </span>
    </div>
  );
}

function App() {
  if (familyCode) return <FamilyPage code={familyCode} />;
  const l = params.get("l");
  if (l) return <PublicPage linkId={l} projectId={params.get("p")} />;
  return <Nothing />;
}

createRoot(document.getElementById("root")!).render(<App />);
