/**
 * Central capture for "Report a problem". Two jobs:
 *  1. Keep a rolling buffer of recent runtime errors (window errors,
 *     unhandled rejections, console.error) — the gold for pinpointing tech bugs.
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

export function getReportContext() {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return {
    beat_index: beat?.index ?? null,
    beat_id: beat?.id ?? null,
    console_errors: ERRORS.slice(-8),
    viewport: typeof window !== "undefined" ? { w: window.innerWidth, h: window.innerHeight } : null,
    zoom: typeof window !== "undefined" ? Math.round((window.devicePixelRatio ?? 1) * 100) / 100 : null,
    build_sha: env.VITE_BUILD_SHA ?? null,
    user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    device: getDevice(),
  };
}
