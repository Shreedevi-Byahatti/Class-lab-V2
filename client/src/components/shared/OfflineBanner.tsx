import { useEffect, useState } from "react";

/**
 * A non-fatal "you're offline" banner. On flaky classroom wifi a drop otherwise
 * shows nothing until something fails — this reassures the teacher the app is
 * fine and reconnecting, instead of a silent hang that makes them poke browser
 * menus (which is how a teacher once landed in Chrome Reading Mode mid-lesson).
 * Purely reactive to navigator.onLine + the online/offline events.
 */
export function OfflineBanner() {
  const [offline, setOffline] = useState(typeof navigator !== "undefined" && navigator.onLine === false);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed top-0 inset-x-0 z-[9999] flex items-center justify-center gap-2 py-1.5 px-3 text-[13px] font-semibold text-white"
      style={{ background: "#b45309" }}
    >
      <span aria-hidden>📡</span>
      You&rsquo;re offline &mdash; reconnecting&hellip;
    </div>
  );
}
