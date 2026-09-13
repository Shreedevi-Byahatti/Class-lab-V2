import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { AVATARS, AvatarId, avatarStyle, sanitizeHandle } from "@/lib/profile";
import { getStudentInfo, isStudentSession } from "@/lib/studentSession";

/**
 * First-run identity. The blocking avatar/name picker is RETIRED (product
 * call, 2026-09-10: "skip character selection, get straight to the lesson" —
 * the picker cost a screen before any learning). A first-time visitor is now
 * onboarded silently: a random avatar, the roster name when a teacher set
 * one (play-link kids must stay in sync with the roster), else the default
 * handle. The picker UI below is kept for an explicit future re-entry point
 * (e.g. a profile page "change avatar"), mounted via `force`.
 */
export function OnboardingModal({ force }: { force?: boolean } = {}) {
  const handle = useStore((s) => s.profile.handle);
  const tag = useStore((s) => s.profile.tag);
  const onboarded = useStore((s) => s.profile.onboarded);
  const setHandle = useStore((s) => s.setHandle);
  const setAvatar = useStore((s) => s.setAvatar);
  const finishOnboarding = useStore((s) => s.finishOnboarding);

  const studentName = isStudentSession() ? getStudentInfo()?.name ?? null : null;

  const [selected, setSelected] = useState<AvatarId | null>(null);
  const [name, setName] = useState(handle || "coder");
  const [step, setStep] = useState<"avatar" | "name">("avatar");

  /* silent onboarding: no gate between the child and the lesson */
  useEffect(() => {
    if (onboarded || force) return;
    const pick = AVATARS[Math.floor(Math.random() * AVATARS.length)];
    setAvatar(pick.id);
    if (studentName) setHandle(studentName);
    finishOnboarding();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboarded, force]);

  if (!force) return null;
  if (onboarded) return null;

  function next() {
    if (selected === null) return;
    setAvatar(selected);
    if (studentName) {
      // Roster kid: name comes from the teacher, no name step.
      setHandle(studentName);
      finishOnboarding();
      return;
    }
    setStep("name");
  }

  function done() {
    setHandle(name);
    finishOnboarding();
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      style={{
        background: "radial-gradient(ellipse at center, rgba(30,30,46,0.95), rgba(17,17,27,0.98))",
      }}
    >
      <div
        className="w-full max-w-[520px] max-h-[92vh] rounded-xl overflow-hidden flex flex-col animate-scale-in"
        style={{
          backgroundColor: "var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 24px 64px rgba(0,0,0,0.6)",
        }}
      >
        {/* Header (sticky) */}
        <div
          className="px-5 pt-4 pb-3 text-center shrink-0"
          style={{
            background: "linear-gradient(180deg, rgba(203,166,247,0.12), transparent)",
          }}
        >
          <div className="text-[10px] uppercase tracking-wider font-bold mb-0.5" style={{ color: "var(--ctp-mauve)" }}>
            Welcome to ClassLab
          </div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ctp-text)" }}>
            {step === "avatar"
              ? studentName ? `Hi ${studentName}! Pick your avatar` : "Pick your avatar"
              : "Pick your name"}
          </h1>
          <p className="text-[12px] mt-0.5" style={{ color: "var(--ctp-subtext0)" }}>
            {step === "avatar" ? "Made by AI just for ClassLab." : "How your class will see you."}
          </p>
        </div>

        {/* Body (scrollable) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {step === "avatar" ? (
            <div className="grid grid-cols-3 gap-2">
              {AVATARS.map((a) => {
                const isSelected = selected === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setSelected(a.id)}
                    className="group rounded-lg p-2 transition-all"
                    style={{
                      backgroundColor: isSelected ? "var(--ctp-surface1)" : "var(--ctp-mantle)",
                      border: isSelected ? "2px solid var(--ctp-mauve)" : "2px solid transparent",
                    }}
                  >
                    <div
                      className="w-full aspect-square rounded-full mx-auto mb-1.5 transition-transform group-hover:scale-105"
                      style={{
                        ...avatarStyle(a.id),
                        boxShadow: isSelected
                          ? "0 0 0 2px var(--ctp-mauve), 0 4px 12px rgba(0,0,0,0.4)"
                          : "0 2px 8px rgba(0,0,0,0.3)",
                      }}
                    />
                    <div className="text-[11px] font-semibold text-center truncate" style={{ color: "var(--ctp-text)" }}>
                      {a.name}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className="rounded-lg p-3 flex items-center gap-3"
                style={{ backgroundColor: "var(--ctp-mantle)" }}
              >
                {selected !== null && (
                  <div
                    className="w-14 h-14 rounded-full shrink-0"
                    style={{ ...avatarStyle(selected), boxShadow: "0 0 0 2px var(--ctp-mauve)" }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold truncate" style={{ color: "var(--ctp-text)" }}>
                      {sanitizeHandle(name) || "coder"}
                    </span>
                    <span className="text-[13px] font-mono shrink-0" style={{ color: "var(--ctp-overlay0)" }}>
                      #{tag}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--ctp-green)" }} />
                    <span className="text-[11px]" style={{ color: "var(--ctp-subtext0)" }}>Online</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--ctp-subtext0)" }}>
                  Your handle
                </div>
                <input
                  className="input"
                  autoFocus
                  value={name}
                  maxLength={16}
                  onChange={(e) => setName(e.target.value)}
                />
                <div className="text-[11px] mt-1" style={{ color: "var(--ctp-overlay0)" }}>
                  Lowercase letters, numbers, underscores. We add <span className="font-mono" style={{ color: "var(--ctp-subtext0)" }}>#{tag}</span> so each student is unique.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer (sticky) */}
        <div
          className="px-5 py-3 shrink-0 flex items-center justify-between gap-2"
          style={{ borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
        >
          {step === "name" ? (
            <button className="btn-ghost text-[12px]" onClick={() => setStep("avatar")}>
              ← Change avatar
            </button>
          ) : (
            <div className="text-[11px]" style={{ color: "var(--ctp-overlay0)" }}>
              {selected !== null ? `Picked: ${AVATARS[selected].name}` : "Tap one to pick"}
            </div>
          )}
          {step === "avatar" ? (
            <button className="btn-primary" onClick={next} disabled={selected === null}>
              {studentName ? "Let's go!" : "Next →"}
            </button>
          ) : (
            <button className="btn-primary" onClick={done} disabled={!sanitizeHandle(name)}>
              Let's go!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
