// Invite-only auth. Teachers sign in with email + password (accounts are
// created via admin invite → /auth/welcome sets the password). After a
// session exists, /api/auth/whoami is the real gate: it only answers for
// accounts with a teacher invite, so a random signup can hold a Supabase
// session yet never get past the "invite only" screen.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { apiWhoami } from "@/lib/api";
import { requestNewLink } from "@/lib/requestNewLink";
import { useStore } from "@/store";
import { sanitizeHandle } from "@/lib/profile";
import { getStudentInfo, clearStudentSession } from "@/lib/studentSession";

// Auth bypass, three triggers, in this order of precedence:
//   1. URL ?bypass=on  → set localStorage flag, persist, reload clean
//   2. URL ?bypass=off → clear flag, persist, reload clean
//   3. localStorage classlab_bypass="1" → bypass auth on this device
//   4. Dev mode (import.meta.env.DEV) → bypass unless explicitly opted out
//
// Bypass is per-device (localStorage), so toggling it in your browser doesn't
// open the app for everyone, only for you. Production builds only honor it
// if the server also has CLASSLAB_BYPASS_USER_ID set (it must not).
export function computeBypass(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  const flag = params.get("bypass");
  if (flag === "on") {
    window.localStorage.setItem("classlab_bypass", "1");
    window.localStorage.removeItem("classlab_dev_bypass_off");
    const url = new URL(window.location.href);
    url.searchParams.delete("bypass");
    window.location.replace(url.toString());
    return true;
  }
  if (flag === "off") {
    // Clear BOTH triggers: the explicit flag AND dev-mode auto-bypass ,
    // otherwise the reload below re-engages rule 4 and ?bypass=off is a
    // no-op in dev, making the real login screen unreachable.
    window.localStorage.removeItem("classlab_bypass");
    window.localStorage.setItem("classlab_dev_bypass_off", "1");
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

// Student sessions (set by /play/<token>) take precedence over teacher
// auth: the play link IS the kid's credential, so no login screen ever.
//
// Caveat: when a teacher just activated her account in a browser that
// previously held a play-link student token, the student token would
// otherwise hijack the gate and hide all teacher UI (My Rooms, Create
// room, Admin). The hardening on /auth/welcome clears the student
// session before redirecting, so this case is already handled, but
// we ALSO check for a live Supabase session below and force-clear if
// both exist, as a belt-and-suspenders against any other leak path.
const STUDENT_RAW = getStudentInfo();
if (STUDENT_RAW && typeof window !== "undefined") {
  // Fire-and-forget: if there's also a Supabase session, the teacher
  // just signed in, wipe the stale student token. This is async but
  // doesn't need to await, the next AuthGate render after a navigation
  // will pick up the cleared state.
  void supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) {
      clearStudentSession();
      // Force a reload so the module-level STUDENT capture is fresh.
      window.location.reload();
    }
  });
}
const STUDENT = STUDENT_RAW;

type GateState = "loading" | "login" | "checking" | "denied" | "ok";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [gate, setGate] = useState<GateState>(STUDENT || DEV_BYPASS ? "ok" : "loading");
  const [deniedEmail, setDeniedEmail] = useState<string>("");
  const setUser = useStore((s) => s.setUser);
  // Once a user passes the whoami gate, remember who: Supabase re-emits
  // auth events on every tab refocus (token refresh), and re-running the
  // gate would unmount the whole app, losing in-flight workspace state.
  const verifiedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (STUDENT) {
      setUser(`student:${STUDENT.id}`, STUDENT.name);
      return;
    }
    if (DEV_BYPASS) {
      setUser("dev-bypass-user", "Dev Bypass");
      // `pnpm demo` only (VITE_CLASSLAB_DEMO is statically "" in every other
      // build, so this branch is dead code in production): the fake server's
      // whoami knows the demo teacher's display name ("Ms. Rao"), so show it
      // instead of "Dev Bypass". The auto-seeded "devbypass" handle is
      // replaced too; a handle the person chose is never touched.
      if (import.meta.env.VITE_CLASSLAB_DEMO === "1") {
        void apiWhoami()
          .then((who) => {
            if (!who.allowed || !who.me.displayName) return;
            setUser("dev-bypass-user", who.me.displayName);
            const st = useStore.getState();
            if (st.profile.handle === sanitizeHandle("Dev Bypass")) st.setHandle(who.me.displayName);
          })
          .catch(() => { /* keep "Dev Bypass" */ });
      }
      return;
    }
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await applySession(session.user.id, session.user.email);
        } else {
          setGate("login");
        }
      } catch (err) {
        // Network down at boot, Supabase unreachable, don't hang on
        // 'Loading…' forever. Drop the user at the login screen so they
        // can retry instead of being stuck behind a non-interactive spinner.
        console.error("[auth] initial session fetch failed:", err);
        setGate("login");
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (session?.user) {
        void applySession(session.user.id, session.user.email);
      } else {
        verifiedUserId.current = null;
        setUser(null);
        setGate("login");
      }
    });
    return () => sub.subscription.unsubscribe();

    async function applySession(userId: string, email: string | undefined) {
      // Token refresh / tab refocus for an already-verified user: no-op.
      if (verifiedUserId.current === userId) return;
      setGate("checking");
      try {
        const who = await apiWhoami();
        if (!who.allowed) {
          setDeniedEmail(email ?? "");
          setGate("denied");
          return;
        }
        const name =
          who.me.displayName ||
          (email ? email.split("@")[0].replace(/[._]/g, " ") : "Teacher");
        verifiedUserId.current = userId;
        setUser(userId, name);
        setGate("ok");
      } catch (err) {
        // whoami threw (network error, not a clean 401/403). Same logic:
        // don't get stuck on 'Checking…'. Fall back to login so the user
        // can retry; their Supabase session is still valid so the next
        // attempt will pick up cleanly.
        console.error("[auth] whoami failed:", err);
        setGate("login");
      }
    }
  }, [setUser]);

  if (gate === "loading" || gate === "checking") {
    return (
      <div className="h-full grid place-items-center" style={{ backgroundColor: "var(--ctp-base)" }}>
        <div className="text-sm animate-pulse" style={{ color: "var(--ctp-subtext0)" }}>Loading ClassLab…</div>
      </div>
    );
  }
  if (gate === "denied") return <NotInvitedScreen email={deniedEmail} />;
  if (gate === "login") return <LoginScreen />;
  return <>{children}</>;
}

function AuthShell({ children }: { children: React.ReactNode }) {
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
        {children}
      </div>
    </div>
  );
}

function NotInvitedScreen({ email }: { email: string }) {
  return (
    <AuthShell>
      <div className="text-center space-y-4">
        <div className="text-4xl">🔒</div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--ctp-text)" }}>
          ClassLab is invite-only
        </h1>
        <p className="text-sm" style={{ color: "var(--ctp-subtext0)" }}>
          <strong style={{ color: "var(--ctp-text)" }}>{email}</strong> doesn't have
          teacher access yet. Ask your ClassLab admin for an invite, then sign in again.
        </p>
        <button
          onClick={() => supabase.auth.signOut()}
          className="btn-primary w-full"
        >
          Use a different account
        </button>
      </div>
    </AuthShell>
  );
}

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      // onAuthStateChange in AuthGate takes it from here (whoami check).
    } catch (e: any) {
      setError(e?.message ?? "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  async function forgotPassword() {
    setError(null);
    if (!email) {
      setError("Enter your email first, then tap “Forgot password”.");
      return;
    }
    try {
      await requestNewLink(email);
      setResetSent(true);
    } catch (e: any) {
      setError(e?.message ?? "Could not send reset email");
    }
  }

  return (
    <AuthShell>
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
          Welcome back!
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--ctp-subtext0)" }}>
          Sign in with your teacher account.
        </p>
      </div>

      {resetSent ? (
        <div className="text-center space-y-4">
          <p className="text-sm" style={{ color: "var(--ctp-subtext0)" }}>
            If <strong style={{ color: "var(--ctp-text)" }}>{email}</strong> has a
            ClassLab account, a link to set a new password is on its way. Use the
            newest ClassLab email: older links stop working.
          </p>
          <button
            onClick={() => setResetSent(false)}
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--ctp-blue)" }}
          >
            Back to sign in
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
              placeholder="you@school.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="auth-password"
              className="block text-[12px] font-bold uppercase tracking-wider mb-2"
              style={{ color: "var(--ctp-subtext0)" }}
            >
              Password <span style={{ color: "var(--ctp-red)" }}>*</span>
            </label>
            <input
              id="auth-password"
              type="password"
              required
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <div className="text-sm" style={{ color: "var(--ctp-red)" }}>{error}</div>
          )}
          <button
            type="submit"
            className="btn-primary w-full"
            disabled={loading || !email || !password}
          >
            {loading ? "Signing in…" : "Log In"}
          </button>
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={forgotPassword}
              className="font-medium hover:underline"
              style={{ color: "var(--ctp-blue)" }}
            >
              Forgot password?
            </button>
            <span style={{ color: "var(--ctp-overlay0)" }}>
              Access is invite-only.
            </span>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
