/**
 * Central capture for "Report a problem". Two jobs:
 *  1. Keep a rolling buffer of recent runtime errors (window errors,
 *     unhandled rejections, console.error), the gold for pinpointing tech bugs.
 *  2. Track the currently-open concept BEAT so a content report says exactly
 *     which slide is wrong.
 * `getReportContext()` snapshots these + the display environment (viewport,
 * zoom, build) so every report is reproducible.
 */

type ErrEntry = { t: number; msg: string };
const ERRORS: ErrEntry[] = [];
const MAX = 12;

function pushErr(msg: string) {
  const m = String(msg).slice(0, 400);
  if (!m.trim()) return;
  ERRORS.push({ t: Date.now(), msg: m });
  if (ERRORS.length > MAX) ERRORS.shift();
}

let installed = false;
export function installErrorBuffer() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (e) => pushErr(e.message || String((e as ErrorEvent).error ?? "")));
  window.addEventListener("unhandledrejection", (e) => {
    const r = (e as PromiseRejectionEvent).reason;
    pushErr("unhandledrejection: " + (r?.message ?? String(r)));
  });
  const orig = console.error;
  console.error = (...args: unknown[]) => {
    try {
      pushErr(args.map((a) => (a instanceof Error ? a.message : typeof a === "string" ? a : JSON.stringify(a))).join(" "));
    } catch { /* never let logging break logging */ }
    orig.apply(console, args as []);
  };
}

let beat: { index: number; id?: string | null } | null = null;
export function setCurrentBeat(index: number, id?: string | null) { beat = { index, id: id ?? null }; }
export function clearCurrentBeat() { beat = null; }

/** Parsed device/browser facts so triage doesn't have to decode a UA string:
 *  which OS, which browser, phone vs tablet vs desktop, touch, screen size. */
function getDevice() {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent || "";
  const os =
    /iPhone|iPad|iPod/i.test(ua) ? "iOS" :
    /Android/i.test(ua) ? "Android" :
    /Mac OS X|Macintosh/i.test(ua) ? "macOS" :
    /Windows/i.test(ua) ? "Windows" :
    /CrOS/i.test(ua) ? "ChromeOS" :
    /Linux/i.test(ua) ? "Linux" : "Unknown";
  const browser =
    /Edg\//i.test(ua) ? "Edge" :
    /OPR\/|Opera/i.test(ua) ? "Opera" :
    /Chrome\//i.test(ua) ? "Chrome" :
    /Firefox\//i.test(ua) ? "Firefox" :
    /Safari\//i.test(ua) ? "Safari" : "Unknown";
  const touch = typeof navigator !== "undefined" && (navigator.maxTouchPoints ?? 0) > 0;
  const form =
    /iPad|Tablet/i.test(ua) || (os === "Android" && !/Mobile/i.test(ua)) ? "tablet" :
    /Mobi|iPhone|Android.*Mobile/i.test(ua) ? "phone" :
    touch ? "touch-laptop" : "desktop";
  return {
    os,
    browser,
    form,
    touch,
    screen: typeof screen !== "undefined" ? { w: screen.width, h: screen.height } : null,
    language: typeof navigator !== "undefined" ? navigator.language ?? null : null,
    online: typeof navigator !== "undefined" ? navigator.onLine : null,
  };
}

/* ── What the program printed ────────────────────────────────────────────────
 * The source says what the child wrote; the run output says what happened when
 * they ran it. A report carried the verdict (`run_result`: won / completed /
 * not-solved) but never the output, so triage could see that a step failed and
 * not what it printed while failing.
 *
 * SANITISED, not copied. An `image` or `pdf` console entry carries a base64
 * `dataUrl` that runs to megabytes — exactly the payload class that has broken
 * this product before — so those become a one-line marker and the bytes never
 * leave the browser. A `traceback` keeps its message and drops its `code`,
 * which the code snapshot already carries. */
const RUN_MAX_LINES = 40;
const RUN_MAX_LINE_CHARS = 600;
const RUN_MAX_TOTAL_CHARS = 8_000;

export type RunLine = { kind: string; text: string };

let runOutput: RunLine[] = [];

/** Mirror the console entries for the open project. Called with whatever the
 *  workspace currently shows; the capping happens here, once, so no caller has
 *  to remember it. Pass an empty array to clear. */
export function setRunOutput(entries: readonly unknown[] | null | undefined): void {
  const rows = Array.isArray(entries) ? entries : [];
  const lines: RunLine[] = [];
  // Newest lines matter most for a failure, so keep the TAIL.
  for (const raw of rows.slice(-RUN_MAX_LINES)) {
    const e = (raw ?? {}) as Record<string, unknown>;
    const kind = typeof e.kind === "string" ? e.kind : "unknown";
    let text: string;
    if (kind === "image" || kind === "pdf") {
      // Never the dataUrl. Its SIZE is the useful diagnostic anyway.
      const bytes = typeof e.dataUrl === "string" ? e.dataUrl.length : 0;
      text = `<${kind} ${typeof e.name === "string" ? e.name : "unnamed"}${bytes ? `, ${bytes} base64 chars` : ""}>`;
    } else {
      text = typeof e.text === "string" ? e.text : "";
    }
    if (!text) continue;
    lines.push({ kind, text: text.length > RUN_MAX_LINE_CHARS ? `${text.slice(0, RUN_MAX_LINE_CHARS)}…` : text });
  }
  // Trim from the FRONT until the whole thing fits, so the last thing that
  // happened before they reported is always the thing that survives.
  let total = lines.reduce((n, l) => n + l.text.length, 0);
  while (lines.length > 1 && total > RUN_MAX_TOTAL_CHARS) {
    total -= lines[0].text.length;
    lines.shift();
  }
  runOutput = lines;
}

/* ── The child's code ────────────────────────────────────────────────────────
 * A report used to carry the Blockly `program` and nothing else, so on a
 * code lesson the one artifact triage actually needs — what the child typed —
 * was the one thing missing. Every step of Build an AI Agent is Python, and
 * so are the comic and planner lessons, and each of their reports arrived with
 * `program: null`.
 *
 * Bounded on purpose. The server sheds an oversized context blob
 * (api/_utils/bugReport.ts), and a dropped blob helps nobody; lesson files run
 * 0.5-2 KB, so these caps keep every real case whole. */
const CODE_MAX_FILES = 12;
const CODE_MAX_FILE_CHARS = 4_000;
const CODE_MAX_TOTAL_CHARS = 20_000;
const CODE_NOTE = "\n# … truncated for this report";

export type CodeSnapshot = {
  /** The file the reporter was looking at, named as the tab strip names it. */
  active: string | null;
  files: Record<string, string>;
  /** Present only when a cap actually bit, so triage knows the list is partial. */
  omitted?: { files: number };
};

/**
 * Snapshot the code buffers for a report. `buffers` is keyed by editor tab id
 * (store.ts `setCode`) — the task id for a lesson step, the filename for a file
 * the child made — and `tabs` turns those ids back into the names on screen.
 */
export function buildCodeSnapshot(
  buffers: Record<string, string> | undefined,
  tabs: { id: string; filename: string }[] = [],
  activeId?: string | null,
): CodeSnapshot | null {
  const entries = Object.entries(buffers ?? {}).filter(
    ([, src]) => typeof src === "string" && src.trim() !== "",
  );
  if (entries.length === 0) return null;
  const nameOf = (id: string) => tabs.find((t) => t.id === id)?.filename ?? id;

  // The file they were on goes first, so a cap can never drop the one file the
  // report is most likely about.
  entries.sort((a, b) => (a[0] === activeId ? -1 : b[0] === activeId ? 1 : 0));

  const files: Record<string, string> = {};
  let total = 0;
  let omitted = 0;
  for (const [id, src] of entries) {
    const room = Math.min(CODE_MAX_FILE_CHARS, CODE_MAX_TOTAL_CHARS - total);
    if (Object.keys(files).length >= CODE_MAX_FILES || room <= 0) { omitted++; continue; }
    // The note has to fit INSIDE the room, not be added after it, or a run of
    // truncated files walks the total past the cap it was meant to respect.
    const clipped =
      src.length > room ? src.slice(0, Math.max(0, room - CODE_NOTE.length)) + CODE_NOTE : src;
    files[nameOf(id)] = clipped;
    total += clipped.length;
  }
  return {
    // A pseudo-tab (LabChat, LabConcepts…) has no buffer, so it names no file.
    active: activeId && buffers?.[activeId] !== undefined ? nameOf(activeId) : null,
    files,
    ...(omitted ? { omitted: { files: omitted } } : {}),
  };
}

export function getReportContext() {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return {
    beat_index: beat?.index ?? null,
    beat_id: beat?.id ?? null,
    console_errors: ERRORS.slice(-8),
    // What their program printed on the last run (sanitised, see setRunOutput).
    run_output: runOutput.length ? runOutput : null,
    viewport: typeof window !== "undefined" ? { w: window.innerWidth, h: window.innerHeight } : null,
    zoom: typeof window !== "undefined" ? Math.round((window.devicePixelRatio ?? 1) * 100) / 100 : null,
    build_sha: env.VITE_BUILD_SHA ?? null,
    user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    device: getDevice(),
  };
}
