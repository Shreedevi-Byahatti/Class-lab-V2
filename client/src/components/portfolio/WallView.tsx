// The wall as the public sees it. Used by the public page, and by "See it as
// others will" previews for the child, the parent and the teacher (SPEC §3.8).
// Props only. Never shows a real name, grade, teacher or room (SPEC §6 row 5).

import type { PublicWall } from "@/lib/portfolio/types";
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

export function WallView({ wall, mode, banner, pieceHref, loadImage }: WallViewProps) {
  return (
    <div className="pf-wall">
      {mode === "preview" && banner && <div className="pf-banner" role="status">{banner}</div>}
      <header className="pf-wall-h">
        <div className="pf-avatar" aria-hidden>{wall.wallName.slice(0, 1)}</div>
        <div>
          <h1 className="pf-wall-name">Hi, I'm {wall.wallName}!</h1>
          <p className="pf-wall-line">Here's what I've built with code so far. Come and take a look!</p>
        </div>
      </header>
      {wall.pieces.map((p) => (
        <article className="pf-card" key={p.projectId}>
          <p className="pf-caption">{p.caption}</p>
          {p.wallNote && (
            <div className="pf-teacher">
              <div className="pf-teacher-k">From my teacher</div>
              <p className="pf-teacher-v">{p.wallNote}</p>
            </div>
          )}
          <PieceView piece={p.frozen} audience="public" loadImage={loadImage ? (ref) => loadImage(p.projectId, ref) : undefined} />
          <div className="pf-foot">
            <span>{madeIn(p.madeIn)}</span>
            {pieceHref && <a href={pieceHref(p.projectId)}>See it</a>}
          </div>
        </article>
      ))}
    </div>
  );
}
