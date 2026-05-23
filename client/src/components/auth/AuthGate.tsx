// Magic-link auth restricted to @brightchamps.com — mirrors the BAD project pattern.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/store";

const ALLOWED_DOMAIN = "@brightchamps.com";

// Dev-only auth bypass — set `localStorage.classlab_dev_bypass = "1"` in browser
// console. No effect in production (import.meta.env.DEV is false).
const DEV_BYPASS =
  typeof window !== "undefined" &&
  import.meta.env.DEV &&
  window.localStorage.getItem("classlab_dev_bypass") === "1";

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
      <div className="h-full grid place-items-center">
        <div className="text-muted text-sm animate-pulse">Loading ClassLab…</div>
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
    <div className="h-full grid place-items-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-3xl mb-2">🟢</div>
          <h1 className="text-2xl font-bold tracking-tight">ClassLab</h1>
          <p className="text-muted text-sm mt-1">Sign in with your BrightChamps email</p>
        </div>

        <div className="panel p-6">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="text-4xl">📬</div>
              <h2 className="text-lg font-semibold">Check your email</h2>
              <p className="text-sm text-muted">
                We sent a magic link to <strong className="text-text">{email}</strong>. Click the link to sign in.
              </p>
              <button
                onClick={() => { setSent(false); setEmail(""); }}
                className="text-accent2 hover:underline text-sm"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <div className="label mb-1.5">Email</div>
                <input
                  type="email"
                  autoFocus
                  required
                  className="input"
                  placeholder={`you${ALLOWED_DOMAIN}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {error && <div className="text-danger text-sm">{error}</div>}
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={loading || !email}
              >
                {loading ? "Sending…" : "Send magic link"}
              </button>
              <p className="text-xs text-muted text-center">
                Only <span className="font-mono">{ALLOWED_DOMAIN}</span> accounts can sign in.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
