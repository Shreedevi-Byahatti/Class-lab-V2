// Freeze a child's saved work for one offered lesson, on the server (SPEC
// §4.3): the same freezers as the demo server, fed from student_progress and
// the lesson's saved outputs. Never invented: a missing save is a refusal the
// child can act on.
import { createHash } from "node:crypto";
import { freezeComic, freezeMazeRun, freezePythonOutput, freezeSheet, freezeWebApp } from "./core/freeze.js";
import type { FrozenPiece } from "./core/types.js";
import { conceptTitle, lessonOf } from "./catalog.js";
import type { PortfolioDb, StudentRef } from "./db.js";

export type Frozen = FrozenPiece | { refused: string; message: string };

type AppLab = { appLabProjects?: Record<string, { blocksByTask?: Record<string, unknown>; solvedByTask?: Record<string, unknown> }> };

/** `store: false` only checks whether the piece could be frozen (the "not
 *  ready yet" line on My wall): it never writes a frozen image. */
export async function freezeFor(
  db: PortfolioDb, s: StudentRef, projectId: string, opts: { store: boolean },
): Promise<Frozen> {
  const lesson = lessonOf(projectId);
  const marker = lesson?.portfolio;
  if (!lesson || !marker) return { refused: "not_a_piece", message: "This lesson isn't a wall piece." };
  const row = await db.progress(s.id, projectId);
  const completed = row?.completed_task_ids ?? [];
  const extra = row?.extra ?? null;
  const now = new Date().toISOString();

  if (marker.piece === "maze-run" || marker.piece === "game-run") {
    // The client's own per-step map wins over the server's derived
    // blocks_by_task; the program that WON each level wins over both
    // (SYNC "solve-time program contract").
    const app = (extra as AppLab | null)?.appLabProjects?.[projectId];
    const programs = { ...(row?.blocks_by_task ?? {}), ...(app?.blocksByTask ?? {}) };
    return freezeMazeRun(lesson, marker, completed, programs, now, conceptTitle, app?.solvedByTask ?? {});
  }
  if (marker.piece === "comic") {
    const out = await db.readOutput(s.id, projectId, marker.source?.output ?? "comic_page.png");
    let page: { ref: string; mime: string } | null = null;
    if (out && out.mime.startsWith("image/")) {
      const ref = createHash("sha256").update(out.data).digest("hex");
      if (opts.store) await db.putFrozen(s.id, ref, out);
      page = { ref, mime: out.mime };
    }
    const sheet = (extra as { characterSheet?: Record<string, string> } | null)?.characterSheet;
    return freezeComic(lesson, marker, completed, { page, heroName: sheet?.hero_name ?? null, ownNames: [s.name] }, now, conceptTitle);
  }
  if (marker.piece === "python-output") {
    return freezePythonOutput(lesson, marker, completed, extra as never, now, conceptTitle);
  }
  if (marker.piece === "web-app") {
    return freezeWebApp(lesson, marker, completed, extra as never, [s.name], now, conceptTitle);
  }
  if (marker.piece === "sheet") {
    const out = await db.readOutput(s.id, projectId, marker.source?.output ?? "");
    let copy: unknown = null;
    if (out) {
      try {
        copy = JSON.parse(out.data.toString("utf8"));
      } catch {
        copy = []; // unreadable: freezeSheet answers "bad_wall_copy"
      }
    }
    return freezeSheet(lesson, marker, completed, copy, now, conceptTitle);
  }
  return { refused: "not_a_piece", message: "This piece can't go on the wall yet." };
}
