// Magic-link auth restricted to @brightchamps.com — mirrors the BAD project pattern.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/store";

const ALLOWED_DOMAIN = "@brightchamps.com";

// Auth bypass — three triggers, in this order of precedence:
//   1. URL ?bypass=on  → set localStorage flag, persist, reload clean
//   2. URL ?bypass=off → clear flag, persist, reload clean
//   3. localStorage classlab_bypass="1" → bypass auth on this device
//   4. Dev mode (import.meta.env.DEV) → bypass unless explicitly opted out
//
// Bypass is per-device (localStorage), so toggling it in your browser doesn't
// open the app for everyone — only for you.
function computeBypass(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  const flag = params.get("bypass");
  if (flag === "on") {
    window.localStorage.setItem("classlab_bypass", "1");
    // Strip the param + reload so we don't keep re-running this branch
    const url = new URL(window.location.href);
    url.searchParams.delete("bypass");
    window.location.replace(url.toString());
    return true;
  }
  if (flag === "off") {
    window.localStorage.removeItem("classlab_bypass");
    const url = new URL(window.location.href);
    url.searchParams.delete("bypass");
    window.location.replace(url.toString());
    return false;
  }
  if (window.localStorage.getItem("classlab_bypass") === "1") return true;
  if (import.meta.env.DEV && window.localStorage.getItem("classlab_dev_bypass_off") !== "1") return true;
  return false;
}
const DEV_BYPASS = computeBypass();

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(DEV_BYPASS);
  const [authed, setAuthed] = useState(DEV_BYPASS);
  const setUser = useStore((s) => s.setUser);

  useEffect(() => {
    if (DEV_BYPASS) {
      setUser("dev-bypass-user", "Dev Bypass");
      return;
    }
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        applySession(session.user.id, session.user.email);
      }
      setReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (session?.user) {
        applySession(session.user.id, session.user.email);
      } else {
        setUser(null);
        setAuthed(false);
      }
    });
    return () => sub.subscription.unsubscribe();
    function applySession(userId: string, email: string | undefined) {
      // Defense-in-depth — if a non-allowed email somehow got a session, sign them out.
      if (!email?.endsWith(ALLOWED_DOMAIN)) {
        supabase.auth.signOut();
        return;
      }
      const name = email.split("@")[0].replace(/[._]/g, " ");
      setUser(userId, name);
      setAuthed(true);
    }
  }, [setUser]);

  if (!ready) {
    return (
      <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
        <div className="text-sm animate-pulse" style={{ color: "var(--ctp-subtext0)" }}>Loading ClassLab…</div>
      </div>
    );
  }

  if (!authed) return <LoginScreen />;
  return <>{children}</>;
}

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.endsWith(ALLOWED_DOMAIN)) {
      setError(`Only ${ALLOWED_DOMAIN} email addresses can sign in.`);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setSent(true);
    } catch (e: any) {
      setError(e?.message ?? "Failed to send magic link");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="h-full flex items-center justify-center px-4 relative overflow-hidden"
      style={{ backgroundColor: "var(--ctp-base)" }}
    >
      {/* AI-generated backdrop (fal.ai nano-banana-pro, Catppuccin palette) */}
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
      {/* Vignette to ground the centered card */}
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
        <div className="text-center mb-6">
          <div
            className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-4"
            style={{ backgroundColor: "var(--ctp-mauve)" }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 2h6v6l4 4v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8l4-4V2z" />
              <path d="M10 6h4" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--ctp-text)" }}>
            {sent ? "Check your email" : "Welcome back!"}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--ctp-subtext0)" }}>
            {sent ? "We sent you a magic link." : "We're so excited to see you again!"}
          </p>
        </div>

        {sent ? (
          <div className="text-center space-y-4">
            <p className="text-sm" style={{ color: "var(--ctp-subtext0)" }}>
              We sent a magic link to{" "}
              <strong style={{ color: "var(--ctp-text)" }}>{email}</strong>. Click the link to sign in.
            </p>
            <button
              onClick={() => { setSent(false); setEmail(""); }}
              className="text-sm font-medium hover:underline"
              style={{ color: "var(--ctp-blue)" }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-[12px] font-bold uppercase tracking-wider mb-2"
                style={{ color: "var(--ctp-subtext0)" }}
              >
                Email <span style={{ color: "var(--ctp-red)" }}>*</span>
              </label>
              <input
                id="auth-email"
                type="email"
                autoFocus
                required
                className="input"
                placeholder={`you${ALLOWED_DOMAIN}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && (
              <div className="text-sm" style={{ color: "var(--ctp-red)" }}>{error}</div>
            )}
            <button
              type="submit"
              className="btn-primary w-full"
              disabled={loading || !email}
            >
              {loading ? "Sending…" : "Log In"}
            </button>
            <p className="text-xs" style={{ color: "var(--ctp-overlay0)" }}>
              Only <span className="font-mono" style={{ color: "var(--ctp-subtext0)" }}>{ALLOWED_DOMAIN}</span> accounts can sign in.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
