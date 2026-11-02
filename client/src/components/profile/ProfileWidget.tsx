import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";
import { supabase } from "@/lib/supabase";
import { clearStudentSession, isStudentSession } from "@/lib/studentSession";
import {
  AVATARS,
  BADGES,
  BadgeId,
  STATUS_META,
  Status,
  avatarStyle,
  xpProgress,
} from "@/lib/profile";

/**
 * Discord-style avatar + username in the top-right that opens a profile
 * card popover (avatar, username#tag, status, XP bar, badges, change
 * status, change avatar, sign out).
 */
export function ProfileWidget({ onOpenSettings }: { onOpenSettings?: () => void } = {}) {
  const profile = useStore((s) => s.profile);
  const [open, setOpen] = useState(false);
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (profile.avatarId === null) return null;
  const status = STATUS_META[profile.status];
  const prog = xpProgress(profile.xp);

  return (
    <div className="relative" ref={ref}>
      {/* Pill */}
      {/* Sheet: a 32px avatar with a white ring and the status dot, then the
       *  handle (13/800) over the dim "#tag" in the bar's sans, not mono
       *  (index.css .cl-profile, on the white top bar). The child's real
       *  avatar, handle and tag. */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="cl-profile"
        aria-expanded={open}
        aria-label={`${profile.handle || "Profile"}, open profile`}
      >
        <Avatar id={profile.avatarId} size={32} status={profile.status} onBar />
        <div className="cl-profile-name flex flex-col items-start">
          <span className="cl-handle">{profile.handle}</span>
          <span className="cl-tag">#{profile.tag}</span>
        </div>
      </button>

      {/* Popover card */}
      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-80 rounded-lg overflow-hidden z-50 animate-scale-in"
          style={{
            backgroundColor: "var(--ctp-base)",
            border: "1px solid var(--ctp-surface0)",
            boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 12px 32px rgba(0,0,0,0.6)",
          }}
        >
          {/* Banner */}
          <div
            className="h-16 relative"
            style={{
              background:
                "linear-gradient(135deg, var(--ctp-mauve), var(--ctp-blue))",
            }}
          />
          {/* Header overlap */}
          <div className="px-4 -mt-8">
            <div className="flex items-end justify-between mb-3">
              <Avatar id={profile.avatarId} size={64} status={profile.status} ring />
              <button
                onClick={() => setPickingAvatar((v) => !v)}
                className="text-[11px] font-medium px-2 py-1 rounded transition-colors"
                style={{ color: "var(--ctp-subtext0)", backgroundColor: "var(--ctp-surface0)" }}
              >
                Change avatar
              </button>
            </div>

            {/* Avatar picker (inline expand) */}
            {pickingAvatar && <AvatarPicker onClose={() => setPickingAvatar(false)} />}

            {/* Name */}
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold" style={{ color: "var(--ctp-text)" }}>
                  {profile.handle}
                </span>
                <span className="text-[13px] font-mono" style={{ color: "var(--ctp-overlay0)" }}>
                  #{profile.tag}
                </span>
              </div>
              <StatusDropdown />
            </div>
          </div>

          {/* Divider */}
          <div className="my-3 h-px mx-4" style={{ backgroundColor: "var(--ctp-surface0)" }} />

          {/* XP */}
          <div className="px-4 mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold"
                  style={{
                    background: "linear-gradient(135deg, var(--ctp-yellow), var(--ctp-peach))",
                    color: "var(--ctp-crust)",
                  }}
                >
                  {prog.level}
                </span>
                <span className="text-[13px] font-semibold" style={{ color: "var(--ctp-text)" }}>
                  Level {prog.level}
                </span>
              </div>
              <span className="text-[11px] font-mono" style={{ color: "var(--ctp-subtext0)" }}>
                {prog.into} / {prog.next} XP
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--ctp-surface0)" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, prog.pct * 100)}%`,
                  background: "linear-gradient(90deg, var(--ctp-mauve), var(--ctp-blue))",
                }}
              />
            </div>
            {profile.streakDays > 0 && (
              <div
                className="inline-flex items-center gap-1.5 mt-2 px-2 py-1 rounded-full text-[11px] font-bold"
                style={{
                  background: "linear-gradient(135deg, var(--snap-flame), var(--snap-pink))",
                  color: "#11111b",
                }}
              >
                <span className="fire-wiggle">🔥</span>
                {profile.streakDays}-day streak
              </div>
            )}
          </div>

          {/* Badges */}
          <div className="px-4 mb-3">
            <div className="text-[10px] uppercase tracking-wider font-bold mb-2" style={{ color: "var(--ctp-subtext0)" }}>
              Badges ({profile.badges.length}/{Object.keys(BADGES).length})
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {(Object.keys(BADGES) as BadgeId[]).map((id) => {
                const earned = profile.badges.includes(id);
                const b = BADGES[id];
                return (
                  <div
                    key={id}
                    className="aspect-square rounded overflow-hidden flex items-center justify-center transition-transform hover:scale-110"
                    style={{
                      backgroundColor: earned ? "transparent" : "var(--ctp-mantle)",
                      opacity: earned ? 1 : 0.25,
                      filter: earned ? "none" : "grayscale(100%)",
                    }}
                    title={`${b.name}, ${b.description}`}
                  >
                    <img
                      src={`/badges/${id}.png`}
                      alt={b.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // fall back to emoji if PNG missing
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                        (e.currentTarget.parentElement as HTMLElement).textContent = b.emoji;
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Account actions */}
          <div
            className="px-2 py-2 space-y-0.5"
            style={{ borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
          >
            <button
              onClick={() => {
                useStore.getState().restartOnboarding();
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 rounded text-[13px] font-medium transition-colors flex items-center gap-2"
              style={{ color: "var(--ctp-subtext1)" }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext1)"; }}
            >
              <span className="text-base">🎬</span>
              Start onboarding
            </button>
            {onOpenSettings && (
              <button
                onClick={() => { onOpenSettings(); setOpen(false); }}
                className="w-full text-left px-3 py-2 rounded text-[13px] font-medium transition-colors flex items-center gap-2"
                style={{ color: "var(--ctp-subtext1)" }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext1)"; }}
              >
                <span className="text-base">⚙️</span>
                Settings
              </button>
            )}
            {/* Sign out is TEACHER-ONLY. A real student has no login to return
                to, so showing it would strand them on /auth/welcome with no way
                back. Their permanent play link IS their session; "Start
                onboarding" above still lets them re-pick an avatar. A teacher
                previewing a student link uses "Exit student view" in the nav. */}
            {!isStudentSession() && (
              <button
                onClick={async () => {
                  // A plain signOut() left the teacher "logged in": it didn't
                  // clear the device bypass flag (so AuthGate kept treating
                  // them as authed), wasn't awaited, and never redirected. Do
                  // the full teardown, then hard-navigate to the login screen
                  // so AuthGate re-resolves from a clean slate.
                  try {
                    window.localStorage.removeItem("classlab_bypass");
                    window.localStorage.setItem("classlab_dev_bypass_off", "1");
                    clearStudentSession();
                    await supabase.auth.signOut();
                  } catch {
                    /* ignore, we redirect regardless */
                  }
                  // The sign-in screen (AuthGate at "/"), not /auth/welcome,
                  // which is the link landing page and showed "link expired".
                  window.location.href = "/";
                }}
                className="w-full text-left px-3 py-2 rounded text-[13px] font-medium transition-colors"
                style={{ color: "var(--ctp-red)" }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(243,139,168,0.12)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Avatar({
  id,
  size,
  status,
  ring,
  onBar,
}: {
  id: number;
  size: number;
  status: Status;
  ring?: boolean;
  /** On the white top bar: the sheet's white ring around the disc and the
   *  dot, and the bar's fixed online green (the themed green is a pale
   *  Mocha mint in dark, which vanishes on white). */
  onBar?: boolean;
}) {
  const dot = onBar ? 10 : Math.max(10, Math.round(size * 0.3));
  const dotColor = onBar && status === "online" ? "var(--bar-online)" : STATUS_META[status].color;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="w-full h-full rounded-full"
        style={{
          ...avatarStyle(id as any),
          boxShadow: ring
            ? "0 0 0 4px var(--ctp-base)"
            : onBar
              ? "0 0 0 2px var(--bar-bg), 0 2px 8px rgba(124,58,237,0.22)"
              : undefined,
        }}
      />
      <span
        className="absolute rounded-full"
        style={{
          right: onBar ? -1 : 0,
          bottom: onBar ? -1 : 0,
          width: dot,
          height: dot,
          backgroundColor: dotColor,
          boxShadow: onBar ? "0 0 0 2px var(--bar-bg)" : "0 0 0 3px var(--ctp-mantle)",
        }}
      />
    </div>
  );
}

function StatusDropdown() {
  const status = useStore((s) => s.profile.status);
  const setStatus = useStore((s) => s.setStatus);
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block mt-1">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors"
        style={{ color: "var(--ctp-subtext0)" }}
      >
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_META[status].color }} />
        {STATUS_META[status].label}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute left-0 top-full mt-1 w-44 rounded overflow-hidden z-50 animate-scale-in"
          style={{
            backgroundColor: "var(--ctp-base)",
            border: "1px solid var(--ctp-surface0)",
            boxShadow: "0 8px 16px rgba(0,0,0,0.4)",
          }}
        >
          {(Object.keys(STATUS_META) as Status[]).map((s) => (
            <button
              key={s}
              onClick={() => { setStatus(s); setOpen(false); }}
              className="w-full text-left px-3 py-2 flex items-center gap-2 transition-colors"
              style={{ color: "var(--ctp-text)" }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_META[s].color }} />
              <span className="text-[13px]">{STATUS_META[s].label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AvatarPicker({ onClose }: { onClose: () => void }) {
  const setAvatar = useStore((s) => s.setAvatar);
  const current = useStore((s) => s.profile.avatarId);
  return (
    <div
      className="rounded-lg p-2 mb-3"
      style={{ backgroundColor: "var(--ctp-mantle)" }}
    >
      <div className="grid grid-cols-3 gap-1.5">
        {AVATARS.map((a) => {
          const isCurrent = a.id === current;
          return (
            <button
              key={a.id}
              onClick={() => { setAvatar(a.id); onClose(); }}
              className="aspect-square rounded-full transition-transform hover:scale-105"
              style={{
                ...avatarStyle(a.id),
                boxShadow: isCurrent ? "0 0 0 2px var(--ctp-mauve)" : "none",
              }}
              title={a.name}
            />
          );
        })}
      </div>
    </div>
  );
}
