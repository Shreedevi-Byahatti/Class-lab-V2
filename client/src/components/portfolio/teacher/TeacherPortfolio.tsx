// The teacher's two portfolio jobs for one room (SPEC §3.5-§3.6, reset model):
//   Work to check: one piece at a time, oldest first; the required tick; a note
//     for the wall or a note back to the child; never a bulk approve.
//   Walls: one row per child: what's on the wall, what waits for the parent,
//     the parent link to share, reports.
// Mounted in RoomDetailPage's tab hunk once WP3b hands that file over; until
// then reachable through the dev preview entry and the route layout adds.

import { useCallback, useEffect, useMemo, useState } from "react";
import "@/styles/studio-tokens.css";
import "@/styles/studio-kit.css";
import "../portfolio.css";
import { PieceView } from "../PieceView";
import { Modal } from "@/components/shared/Modal";
import { WallView } from "../WallView";
import { projectSheetForPublic } from "@/lib/portfolio/freeze";
import {
  teacherFrozenImage, getRoomQueue, getRoomWalls, makeParentLink, newPublicLink, parentLinkUrl, resolveReport, reviewVersion, PortfolioApiError,
} from "@/lib/portfolioApi";
import { checkPublicText, namesIn } from "@/lib/portfolio/text";
import { refreshPortfolioSummary } from "@/lib/portfolioSummary";
import type { QueueItem, RoomWallRow } from "@/lib/portfolio/types";

export function TeacherPortfolio({
  roomId,
  initialTab = "check",
  onTabChange,
}: {
  roomId: string;
  initialTab?: "check" | "walls";
  /** The room page keeps the sub-tab in its URL (?tab=check|walls). */
  onTabChange?: (tab: "check" | "walls") => void;
}) {
  const [tab, setTabState] = useState<"check" | "walls">(initialTab);
  const setTab = (t: "check" | "walls") => { setTabState(t); onTabChange?.(t); };
  // A short note after an approve: where the piece went and what is next (QA1-04).
  const [approved, setApproved] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[] | null>(null);
  const [walls, setWalls] = useState<RoomWallRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [q, w] = await Promise.all([getRoomQueue(roomId), getRoomWalls(roomId)]);
      setQueue(q);
      setWalls(w);
      setFailed(false);
      // The room card pill and the Rooms badge follow every action taken here.
      void refreshPortfolioSummary();
    } catch {
      setFailed(true);
    }
  }, [roomId]);
  useEffect(() => void load(), [load]);

  if (failed) return <p className="pf-banner" role="alert">The portfolio didn't load. <button className="pf-toggle" onClick={load}>Try again</button></p>;
  if (!queue || !walls) return <p className="pf-piece-sub">Loading…</p>;

  // Its own .sd-root scope (embedded: no page height, scroll or ground), so the
  // role tokens resolve inside the room page, which is not a studio page.
  return (
    <div className="sd-root pf-embed pf-page">
      <div role="tablist" aria-label="Portfolio" className="pf-tabs">
        <button role="tab" aria-selected={tab === "check"} className="pf-tab" onClick={() => setTab("check")}>
          Work to check{queue.length ? ` · ${queue.length}` : ""}
        </button>
        <button role="tab" aria-selected={tab === "walls"} className="pf-tab" onClick={() => setTab("walls")}>
          Walls{walls.some((w) => w.openReports.length) ? ` · ${walls.reduce((n, w) => n + w.openReports.length, 0)} reported` : ""}
        </button>
      </div>
      {approved && (
        <p className="pf-banner" role="status">
          Approved {approved}. It goes to the parent next: the parent link is in{" "}
          <button type="button" className="pf-toggle" onClick={() => setTab("walls")}>Walls</button>.
        </p>
      )}
      {tab === "check" ? (
        <WorkToCheck roomId={roomId} queue={queue} roster={walls.map((w) => w.studentName)}
          onDone={(what) => { setApproved(what); void load(); }} />
      ) : (
        <Walls roomId={roomId} walls={walls} onChange={load} />
      )}
    </div>
  );
}

// ── Work to check ───────────────────────────────────────────────────────────

function WorkToCheck({ roomId, queue, roster, onDone }: { roomId: string; queue: QueueItem[]; roster: string[]; onDone(approved: string | null): void }) {
  const item = queue[0];
  const [tick, setTick] = useState(false);
  const [wallNote, setWallNote] = useState("");
  const [returnNote, setReturnNote] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  const [confirmNames, setConfirmNames] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asPublic, setAsPublic] = useState(false);

  // Every card starts clean (S3: the tick resets per piece).
  useEffect(() => {
    // An update keeps the note already on the wall unless the teacher changes
    // it (QA3-03): the new version replaces the old one, note included.
    setTick(false); setWallNote(item?.live?.wallNote ?? ""); setReturnNote(""); setHidden([]); setConfirmNames(null); setError(null); setAsPublic(false);
  }, [item?.version.id]);

  const classmates = useMemo(() => roster.filter((n) => n !== item?.studentName), [roster, item]);
  if (!item) return <p className="pf-banner">Nothing to check right now.</p>;
  const v = item.version;
  const flagged = namesIn(`${v.caption} ${wallNote}`, classmates);
  const noteCheck = wallNote ? checkPublicText(wallNote, { ownNames: [item.studentName], writer: "teacher" }) : null;

  async function act(kind: "approve" | "send_back", namesSeen?: string[]) {
    setBusy(true);
    setError(null);
    try {
      if (kind === "approve") {
        await reviewVersion(roomId, v.id, {
          action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha, hiddenFields: hidden,
          ...(wallNote ? { wallNote } : {}), ...(namesSeen ? { namesSeen } : {}),
        });
      } else {
        await reviewVersion(roomId, v.id, { action: "send_back", returnNote, frozenSha: v.frozenSha });
      }
      onDone(kind === "approve" ? `"${v.frozen.title}" from ${item.studentName}` : null);
    } catch (e) {
      if (e instanceof PortfolioApiError && e.code === "names_unconfirmed") {
        setConfirmNames((e.details?.names as string[]) ?? []);
      } else {
        setError(e instanceof PortfolioApiError ? e.message : "That didn't work. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="pf-card" aria-label={`${item.studentName}: ${item.version.frozen.title}`}>
      <div className="pf-piece-h">
        <div>
          <h2 className="pf-piece-title">{item.studentName}{item.grade != null ? ` · Grade ${item.grade}` : ""}</h2>
          <span className="pf-piece-sub">
            Wall name {item.wallName ?? "not picked"} · {item.role === "demo" ? "demo lesson" : "module project"} · version {v.n}
          </span>
        </div>
        <span className="pf-piece-sub">{queue.length > 1 ? `${queue.length - 1} more after this` : "Last one"}</span>
      </div>
      {item.live && <p className="pf-banner">Replaces what's on the wall now (version {item.live.n}). That one stays up until the parent says yes to this one.</p>}
      <p className="pf-caption">{v.caption}</p>
      {flagged.length > 0 && <p className="pf-banner" role="alert">This mentions a classmate's name: {flagged.join(", ")}.</p>}
      <PieceView piece={v.frozen} audience="teacher" hiddenFields={hidden} loadImage={(ref) => teacherFrozenImage(roomId, ref)}
        onToggleHide={(l) => setHidden((h) => (h.includes(l) ? h.filter((x) => x !== l) : [...h, l]))} />
      <div>
        <button type="button" className="pf-toggle" aria-expanded={asPublic} onClick={() => setAsPublic((x) => !x)}>
          {asPublic ? "Hide the public view" : "See it as the public will"}
        </button>
      </div>
      {asPublic && (
        // Exactly the public card: the same projection the server applies,
        // with the lines left off right now and the note as typed.
        <div className="pf-public-preview">
          <WallView mode="preview" loadImage={(_pid, ref) => teacherFrozenImage(roomId, ref)} banner="Preview: this is what anyone with the link will see once the parent says yes."
            wall={{ wallName: item.wallName ?? "Their wall name", avatarId: null, theme: null, pieces: [{
              projectId: v.projectId, title: v.frozen.title, lessonTitle: v.frozen.lessonTitle, kind: v.frozen.kind,
              caption: v.caption, madeIn: v.frozen.frozenAt.slice(0, 7), wallNote: wallNote.trim() || null,
              frozen: v.frozen.kind === "sheet" ? projectSheetForPublic(v.frozen, hidden) : v.frozen,
            }] }} />
        </div>
      )}

      <label className="pf-check">
        <input type="checkbox" checked={tick} onChange={(e) => setTick(e.target.checked)} />
        No real names, faces, schools or contact details of anyone, including this child, in the piece, the line or my note.
      </label>
      <label className="pf-label" htmlFor="pf-wallnote">A note for the wall (optional) <span className="pf-piece-sub">Anyone with the link can read it. No names, including yours.</span></label>
      <div className="pf-input"><textarea id="pf-wallnote" className="chat-input" rows={2} maxLength={140} value={wallNote} onChange={(e) => setWallNote(e.target.value)} /></div>
      {item.live?.wallNote && <p className="pf-piece-sub">Kept from the version on the wall now. Change it or clear it if it no longer fits.</p>}
      {noteCheck && !noteCheck.ok && <p className="pf-piece-sub" role="alert">{noteCheck.message}</p>}
      <label className="pf-label" htmlFor="pf-returnnote">Or what to fix <span className="pf-piece-sub">Only the child sees this.</span></label>
      <div className="pf-input"><textarea id="pf-returnnote" className="chat-input" rows={2} maxLength={500} value={returnNote} onChange={(e) => setReturnNote(e.target.value)} /></div>

      {confirmNames && (
        <p className="pf-banner" role="alert">
          This mentions a real name: {confirmNames.join(", ")}.{" "}
          <button type="button" className="pf-toggle" onClick={() => act("approve", confirmNames)}>These aren't real people / I've checked</button>
        </p>
      )}
      {error && <p className="pf-banner" role="alert">{error}</p>}
      <div className="pf-actions">
        <button type="button" className="sd-btn" disabled={busy || !returnNote.trim()} onClick={() => act("send_back")}>Send back with a note</button>
        <button type="button" className="sd-btn primary" disabled={busy || !tick || (noteCheck !== null && !noteCheck.ok)} onClick={() => act("approve")}
          aria-describedby={!tick ? "pf-tick-why" : undefined}>
          Approve · goes to the parent
        </button>
      </div>
      {!tick && <p id="pf-tick-why" className="pf-piece-sub">Tick the check above to approve.</p>}
    </article>
  );
}

// ── Walls ───────────────────────────────────────────────────────────────────

function Walls({ roomId, walls, onChange }: { roomId: string; walls: RoomWallRow[]; onChange(): void }) {
  const [links, setLinks] = useState<Record<string, string>>({});
  // The app's own modal, not window.confirm (QA2-16).
  const [ask, setAsk] = useState<{ title: string; body: string; yes: string; run: () => Promise<void> } | null>(null);
  const mintParent = async (studentId: string) => {
    const { code } = await makeParentLink(roomId, studentId);
    setLinks((l) => ({ ...l, [studentId]: parentLinkUrl(code) }));
    onChange();
  };
  return (
    <div className="pf-card">
      <table className="pf-table">
        <thead>
          <tr><th>Child</th><th>Wall name</th><th>On the wall</th><th>Waiting for the parent</th><th>With you</th><th>Parent link</th></tr>
        </thead>
        <tbody>
          {walls.map((w) => (
            <tr key={w.studentId}>
              <td>{w.studentName}</td>
              <td>{w.wallName ?? "—"}</td>
              <td>{w.published || "—"}</td>
              <td>{w.awaitingParent || "—"}</td>
              <td>{w.withTeacher || "—"}</td>
              <td>
                {links[w.studentId] ? (
                  <span className="pf-linkbox">
                    <input readOnly className="chat-input" value={links[w.studentId]} onFocus={(e) => e.currentTarget.select()} aria-label={`Parent link for ${w.studentName}`} />
                    <button type="button" className="pf-toggle" onClick={() => navigator.clipboard?.writeText(links[w.studentId])}>Copy</button>
                  </span>
                ) : (
                  <button type="button" className="pf-toggle" onClick={() => {
                    if (!w.hasParentLink) return void mintParent(w.studentId);
                    setAsk({
                      title: "Make a new parent link?",
                      body: `The link you gave ${w.studentName}'s grown-up stops working. Send them the new one.`,
                      yes: "Make a new link",
                      run: () => mintParent(w.studentId),
                    });
                  }}>{w.hasParentLink ? "Make a new one" : "Make parent link"}</button>
                )}
                {w.published > 0 && (
                  <button type="button" className="pf-toggle" onClick={() => setAsk({
                    title: "Make a new public link?",
                    body: `Links to ${w.studentName}'s wall that were already shared stop working.`,
                    yes: "Make a new link",
                    run: async () => { await newPublicLink(roomId, w.studentId); onChange(); },
                  })}>New public link</button>
                )}
                {w.openReports.map((r) => (
                  <span key={r.id} className="pf-report">
                    Reported: {r.reason === "grown_up_stop" ? "a grown-up asked to stop sharing" : r.reason.replace("_", " ")}
                    <button type="button" className="pf-toggle" onClick={async () => { await resolveReport(roomId, r.id, "restore"); onChange(); }}>Restore</button>
                    <button type="button" className="pf-toggle" onClick={async () => { await resolveReport(roomId, r.id, "take_down"); onChange(); }}>Take down</button>
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pf-piece-sub">The parent link opens {"the child's"} wall for a grown-up at home, who approves each piece before anyone else can see it. Only people you give this link to can approve.</p>
      {ask && (
        <Modal
          title={ask.title}
          size="sm"
          onClose={() => setAsk(null)}
          footer={
            <>
              <button type="button" className="pf-toggle" onClick={() => setAsk(null)}>Cancel</button>
              <button type="button" className="sd-btn primary" onClick={async () => { const a = ask; setAsk(null); await a.run(); }}>{ask.yes}</button>
            </>
          }
        >
          <p>{ask.body}</p>
        </Modal>
      )}
    </div>
  );
}
