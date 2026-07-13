/**
 * Self-contained "share your creation" encoding for the L10 capstone.
 *
 * The child's draw-with-code creation is just a small set of lit tiles on a
 * grid, so we pack {grid, tiles, name, title} into the SHARE URL itself
 * (`/share#d=<base64url>`). The public `/share` page decodes it and re-renders
 * the drawing client-side, so a share link needs ZERO backend: no upload, no
 * Storage, no auth, no per-creation token, and nothing written to production.
 * The link works locally (same-machine demo) and fully externally once the app
 * is deployed. Small grids (<=7x7) keep the URL short.
 */

export type SharedDrawing = {
  /** grid width / height (cells). */
  cols: number;
  rows: number;
  /** the lit tiles the child drew, as [x, y] pairs (origin top-left). */
  tiles: [number, number][];
  /** the young coder's name / handle (optional). */
  name?: string;
  /** the creation's title (default "My Welcome Home"). */
  title?: string;
};

const MAX_TILES = 400; // a 7x7 grid is 49; generous ceiling guards a bad decode.

/** base64 → URL-safe base64 (strip padding, +/ → -_). */
function toUrlSafe(b64: string): string {
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromUrlSafe(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  return b64 + "===".slice((b64.length + 3) % 4);
}

/** Encode a drawing to a compact URL-safe token (unicode-safe). */
export function encodeDrawing(d: SharedDrawing): string {
  const compact = {
    c: d.cols,
    r: d.rows,
    t: d.tiles,
    ...(d.name ? { n: d.name.slice(0, 40) } : {}),
    ...(d.title ? { h: d.title.slice(0, 60) } : {}),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return toUrlSafe(btoa(bin));
}

/** Decode a share token back to a drawing, or null if malformed. */
export function decodeDrawing(token: string): SharedDrawing | null {
  try {
    const bin = atob(fromUrlSafe(token));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    const cols = Number(o.c), rows = Number(o.r);
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1 || cols > 32 || rows > 32) return null;
    if (!Array.isArray(o.t) || o.t.length > MAX_TILES) return null;
    const tiles: [number, number][] = [];
    for (const p of o.t) {
      if (!Array.isArray(p) || p.length !== 2) return null;
      const x = Number(p[0]), y = Number(p[1]);
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= cols || y >= rows) continue;
      tiles.push([x, y]);
    }
    return {
      cols,
      rows,
      tiles,
      name: typeof o.n === "string" ? o.n.slice(0, 40) : undefined,
      title: typeof o.h === "string" ? o.h.slice(0, 60) : undefined,
    };
  } catch {
    return null;
  }
}

/** Build the full shareable URL for a drawing. `origin` defaults to the
 *  current page origin (so it works on localhost and on the deployed host). */
export function buildShareUrl(d: SharedDrawing, origin?: string): string {
  const base = (origin ?? (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");
  return `${base}/share#d=${encodeDrawing(d)}`;
}

/** Read the drawing token from a `/share#d=...` hash (or search), if present. */
export function readShareToken(hashOrSearch: string): string | null {
  const m = hashOrSearch.match(/[#&?]d=([^&]+)/);
  return m ? m[1] : null;
}
