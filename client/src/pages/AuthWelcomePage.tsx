// Landing page for teacher auth links: INVITES and PASSWORD RESETS.
//
// New links (api/_utils/authLinks.ts) arrive as ?token_hash=…&type=…. Opening
// the page spends nothing: the token is redeemed (verifyOtp) only when the
// teacher submits the password form, so a mail scanner that opens the link
// first can no longer "expire" it. Older links (and Supabase's fallback reset
// email) still arrive with tokens or an error in the URL hash; supabase-js
// (detectSessionInUrl) turns those tokens into a session.
// An expired or used link offers "Email me a new link" right here.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { clearStudentSession } from "@/lib/studentSession";
import { getRoomContext } from "@/lib/roomContext";
import { requestNewLink } from "@/lib/requestNewLink";

/** What the URL carried, read once on arrival. */
function readLink(): { tokenHash: string | null; type: EmailOtpType | null; hashError: string | null } {
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const t = q.get("type");
  return {
    tokenHash: q.get("token_hash"),
    type: t === "invite" || t === "recovery" ? t : null,
    hashError: h.get("error_code") || h.get("error"),
  };
}

type Phase = "resolving" | "form" | "saving" | "done" | "invalid";

const LINK = typeof window !== "undefined" ? readLink() : { tokenHash: null, type: null, hashError: null };

export function AuthWelcomePage() {
  const [phase, setPhase] = useState<Phase>("resolving");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  // A token_hash link not yet redeemed: the form shows first, verifyOtp runs on submit.
  const [pendingToken, setPendingToken] = useState(!!(LINK.tokenHash && LINK.type));
  const [resendEmail, setResendEmail] = useState("");
  const [resend, setResend] = useState<"idle" | "sending" | "sent">("idle");
  const [resendError, setResendError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Anyone landing on /auth/welcome is by definition a teacher claiming
  // an invite, never a student. Wipe any leftover play-link state from
  // earlier testing in the same browser so AuthGate doesn't short-circuit
  // them into student mode and hide the teacher UI (My Rooms, Create
  // room, Settings/Admin). Same for any stale room-context flag.
  useEffect(() => {
    clearStudentSession();
    if (getRoomContext()) {
      // Remove just the localStorage flag (leaveRoom() would reload).
      window.localStorage.removeItem("classlab_room_id");
    }
  }, []);

  // Decide what this link is. token_hash links go straight to the form (nothing
  // is spent until submit). A hash error (otp_expired, access_denied) is final:
  // show it at once. Otherwise an old-style hash link: give supabase-js a
  // moment to turn its tokens into a session before calling it dead.
  useEffect(() => {
    if (LINK.tokenHash && LINK.type) { setPhase("form"); return; }
    if (LINK.hashError) { setPhase("invalid"); return; }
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
      if (tries >= 15) {
        setPhase("invalid");
        return;
      }
      setTimeout(tick, 400);
    };
    void tick();
    return () => { cancelled = true; };
  }, []);

  async function sendNewLink(e: React.FormEvent) {
    e.preventDefault();
    setResendError(null);
    setResend("sending");
    try {
      await requestNewLink(resendEmail);
      setResend("sent");
    } catch (err) {
      setResendError(err instanceof Error ? err.message : "Could not send a new link. Try again in a minute.");
      setResend("idle");
    }
  }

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
    if (pendingToken && LINK.tokenHash && LINK.type) {
      const { data, error: vErr } = await supabase.auth.verifyOtp({ token_hash: LINK.tokenHash, type: LINK.type });
      if (vErr || !data.session) {
        setPhase("invalid");
        return;
      }
      setPendingToken(false);
      setEmail(data.session.user.email ?? "");
      // The token is spent: drop it from the address so a refresh can't retry it.
      window.history.replaceState(null, "", window.location.pathname);
    }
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
              Each link works once, and only the newest ClassLab email works.
              Get a fresh one here:
            </p>
            {resend === "sent" ? (
              <p className="text-sm" style={{ color: "var(--ctp-text)" }}>
                If <strong>{resendEmail}</strong> has a ClassLab invite, a new link is on
                its way. Open the newest ClassLab email and use that link.
              </p>
            ) : (
              <form onSubmit={sendNewLink} className="space-y-3 text-left">
                <input
                  type="email"
                  required
                  autoFocus
                  className="input"
                  placeholder="you@school.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                />
                {resendError && <div className="text-sm" style={{ color: "var(--ctp-red)" }}>{resendError}</div>}
                <button type="submit" className="btn-primary w-full" disabled={resend === "sending" || !resendEmail}>
                  {resend === "sending" ? "Sending…" : "Email me a new link"}
                </button>
              </form>
            )}
            <button
              onClick={() => navigate("/")}
              className="text-sm font-medium hover:underline"
              style={{ color: "var(--ctp-blue)" }}
            >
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
