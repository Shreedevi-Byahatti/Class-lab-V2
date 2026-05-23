// Magic-link auth restricted to @brightchamps.com — mirrors the BAD project pattern.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/store";

const ALLOWED_DOMAIN = "@brightchamps.com";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const setUser = useStore((s) => s.setUser);

  useEffect(() => {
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
      <div className="min-h-screen bg-surface-0 flex items-center justify-center">
        <div className="text-dt-tertiary text-sm animate-pulse">Loading ClassLab…</div>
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
      setError(`Only ${ALLOWED_DOMAIN} email addresses are allowed.`);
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
    <div className="min-h-screen bg-surface-0 flex items-center justify-center px-4">
      <div className="w-full max-w-md animate-slide-up">
        {/* Logo + title */}
        <div className="text-center mb-8">
          <div
            className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center shadow-glow"
            style={{ background: "linear-gradient(135deg, #818cf8, #6366f1)" }}
          >
            <span className="text-2xl">🧪</span>
          </div>
          <h1 className="text-xl font-semibold text-dt-primary mt-3 tracking-tight font-display">
            ClassLab
          </h1>
          <p className="text-dt-muted text-sm mt-1">Sign in with your BrightChamps email</p>
        </div>

        {/* Card */}
        <div className="bg-surface-100/80 backdrop-blur-xl rounded-2xl shadow-card border border-white/[0.08] p-8">
          {sent ? (
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-6 h-6 text-emerald-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-dt-primary mb-2">Check your email</h2>
              <p className="text-dt-tertiary text-sm mb-4">
                We sent a magic link to <strong className="text-dt-primary">{email}</strong>.
                Click the link to sign in.
              </p>
              <button
                onClick={() => {
                  setSent(false);
                  setEmail("");
                }}
                className="text-brand-400 hover:text-brand-300 text-sm font-medium"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-dt-primary mb-2"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`you${ALLOWED_DOMAIN}`}
                required
                autoFocus
                className="w-full px-4 py-3 bg-surface-50 border border-white/[0.1] rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-sm text-dt-primary placeholder:text-dt-muted"
              />

              {error && <p className="mt-2 text-sm text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={loading || !email}
                className="w-full mt-4 px-4 py-3 bg-brand-600 text-white rounded-full font-medium text-sm hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Sending…" : "Send Magic Link"}
              </button>

              <p className="mt-4 text-xs text-dt-muted text-center">
                Only <span className="font-mono">{ALLOWED_DOMAIN}</span> verified accounts can
                access ClassLab.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
