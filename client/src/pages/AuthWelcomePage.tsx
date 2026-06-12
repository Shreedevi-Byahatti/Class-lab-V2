// Landing page for Supabase auth-action links — teacher INVITES and
// PASSWORD RESETS both redirect here. The link carries tokens in the URL
// hash; supabase-js (detectSessionInUrl) turns them into a session
// automatically, after which this page lets the teacher set a password
// and continue into the app.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { clearStudentSession } from "@/lib/studentSession";
import { leaveRoom, getRoomContext } from "@/lib/roomContext";

type Phase = "resolving" | "form" | "saving" | "done" | "invalid";

export function AuthWelcomePage() {
  const [phase, setPhase] = useState<Phase>("resolving");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const navigate = useNavigate();

  // Anyone landing on /auth/welcome is by definition a teacher claiming
  // an invite — never a student. Wipe any leftover play-link state from
  // earlier testing in the same browser so AuthGate doesn't short-circuit
  // them into student mode and hide the teacher UI (My Rooms, Create
  // room, Settings/Admin). Same for any stale room-context flag.
  useEffect(() => {
    clearStudentSession();
    if (getRoomContext()) {
      // leaveRoom() also reloads — but we're about to redirect anyway,
      // so just remove the localStorage flag without the assign.
      window.localStorage.removeItem("classlab_room_id");
    }
  }, []);

  // The hash tokens can take a moment to be exchanged for a session —
  // poll briefly before declaring the link dead.
  useEffect(() => {
    let cancelled = false;
    let tries = 0;
    const tick = async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session?.user) {
        setEmail(data.session.user.email ?? "");
        setPhase("form");
        return;
      }
      tries += 1;
      if (tries >= 10) {
        setPhase("invalid");
        return;
      }
      setTimeout(tick, 400);
    };
    void tick();
    return () => { cancelled = true; };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setPhase("saving");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(error.message);
      setPhase("form");
      return;
    }
    setPhase("done");
    setTimeout(() => navigate("/"), 1200);
  }

  return (
    <div
      className="h-full flex items-center justify-center px-4 relative overflow-hidden"
      style={{ backgroundColor: "var(--ctp-base)" }}
    >
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "url(/login-backdrop.png)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.85,
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 0%, rgba(17,17,27,0.55) 55%, rgba(17,17,27,0.85) 100%)",
        }}
      />
      <div
        className="relative w-full max-w-[480px] rounded-md p-8 animate-slide-up"
        style={{
          backgroundColor: "rgba(24,24,37,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid rgba(203,166,247,0.15)",
          boxShadow: "0 16px 48px rgba(17,17,27,0.6)",
        }}
      >
        {phase === "resolving" && (
          <div className="text-center text-sm animate-pulse" style={{ color: "var(--ctp-subtext0)" }}>
            Checking your link…
          </div>
        )}

        {phase === "invalid" && (
          <div className="text-center space-y-4">
            <div className="text-4xl">⏳</div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--ctp-text)" }}>
              This link has expired
            </h1>
            <p className="text-sm" style={{ color: "var(--ctp-subtext0)" }}>
              Invite and reset links only work once. Ask your admin to send a
              new invite, or use “Forgot password” on the sign-in page.
            </p>
            <button onClick={() => navigate("/")} className="btn-primary w-full">
              Go to sign in
            </button>
          </div>
        )}

        {(phase === "form" || phase === "saving") && (
          <>
            <div className="text-center mb-6">
              <div className="text-4xl mb-2">👋</div>
              <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--ctp-text)" }}>
                Welcome to ClassLab
              </h1>
              <p className="text-sm mt-1" style={{ color: "var(--ctp-subtext0)" }}>
                {email ? <>Set a password for <strong style={{ color: "var(--ctp-text)" }}>{email}</strong></> : "Set your password"}
              </p>
            </div>
            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="block text-[12px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ctp-subtext0)" }}>
                  New password <span style={{ color: "var(--ctp-red)" }}>*</span>
                </label>
                <input
                  type="password"
                  autoFocus
                  required
                  minLength={8}
                  className="input"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ctp-subtext0)" }}>
                  Confirm password <span style={{ color: "var(--ctp-red)" }}>*</span>
                </label>
                <input
                  type="password"
                  required
                  className="input"
                  placeholder="Same password again"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              {error && <div className="text-sm" style={{ color: "var(--ctp-red)" }}>{error}</div>}
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={phase === "saving" || !password || !confirm}
              >
                {phase === "saving" ? "Saving…" : "Set password & continue"}
              </button>
            </form>
          </>
        )}

        {phase === "done" && (
          <div className="text-center space-y-3">
            <div className="text-4xl">🎉</div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--ctp-text)" }}>
              You're all set!
            </h1>
            <p className="text-sm" style={{ color: "var(--ctp-subtext0)" }}>
              Taking you to ClassLab…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
