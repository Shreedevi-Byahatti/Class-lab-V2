// The wall as the public sees it. Used by the public page, and by "See it as
// others will" previews for the child, the parent and the teacher (SPEC §3.8).
// Props only. Never shows a real name, grade, teacher or room (SPEC §6 row 5).
//
// Picture-first cards, as the design's visitor wall (screenshot 20): each
// piece's picture and moving moment, then the module (or lesson), the title,
// the child's line and the teacher's note. The child's favourite comes first,
// full width, tagged.

import type { PublicWall } from "@/lib/portfolio/types";
import { avatarStyle, type AvatarId } from "@/lib/profile";
import { PieceView } from "./PieceView";
import "./portfolio.css";

export interface WallViewProps {
  wall: PublicWall;
  mode: "public" | "preview";
  /** Preview banner, e.g. "Preview: not public yet". */
  banner?: string;
  pieceHref?(projectId: string): string;
  /** The src of a piece's frozen image, per piece (see PieceView.loadImage). */
  loadImage?(projectId: string, ref: string): Promise<string>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const madeIn = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return m >= 1 && m <= 12 ? `Made in ${MONTHS[m - 1]} ${y}` : "";
};

/** The child's avatar from their look, else the wall name's first letter. */
export function WallAvatar({ avatarId, wallName }: { avatarId: number | null; wallName: string }) {
  const id = avatarId !== null && Number.isInteger(avatarId) && avatarId >= 0 && avatarId <= 8 ? (avatarId as AvatarId) : null;
  return id !== null
    ? <div className="pf-avatar is-picture" style={avatarStyle(id)} aria-hidden />
    : <div className="pf-avatar" aria-hidden>{wallName.slice(0, 1)}</div>;
}

export function WallView({ wall, mode, banner, pieceHref, loadImage }: WallViewProps) {
  return (
    <div className="pf-wall">
      {mode === "preview" && banner && <div className="pf-banner" role="status">{banner}</div>}
      <header className="pf-wall-h">
        <WallAvatar avatarId={wall.avatarId} wallName={wall.wallName} />
        <div>
          <h1 className="pf-wall-name">Hi, I'm {wall.wallName}!</h1>
          <p className="pf-wall-line">Here's what I've built with code so far. Come and take a look!</p>
        </div>
      </header>
      <div className="pf-wall-grid">
        {wall.pieces.map((p) => (
          <article className={`pf-card pf-wcard${p.favourite ? " is-fav" : ""}`} key={p.projectId}>
            <div className="pf-wcard-pic">
              {p.favourite && <span className="pf-fav-tag">My favourite</span>}
              <PieceView
                piece={p.frozen}
                audience="public"
                variant="hero"
                loadImage={loadImage ? (ref) => loadImage(p.projectId, ref) : undefined}
              />
            </div>
            {p.eyebrow && <div className="pf-eyebrow">{p.eyebrow}</div>}
            <h2 className="pf-wcard-title">{p.title}</h2>
            <p className="pf-caption">{p.caption}</p>
            {p.wallNote && (
              <div className="pf-teacher">
                <div className="pf-teacher-k">From my teacher</div>
                <p className="pf-teacher-v">{p.wallNote}</p>
              </div>
            )}
            <div className="pf-foot">
              <span>{madeIn(p.madeIn)}</span>
              {pieceHref && <a href={pieceHref(p.projectId)}>See all of it</a>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
