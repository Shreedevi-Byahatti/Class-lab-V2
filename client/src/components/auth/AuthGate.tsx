import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/store";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setUser = useStore((s) => s.setUser);
  const studentName = useStore((s) => s.studentName);
  const [name, setName] = useState(studentName);

  // Establish a session on first mount (anonymous if no auth yet)
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user.id);
        setReady(true);
        return;
      }
      // Anonymous sign-in (must be enabled in Supabase dashboard)
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) {
        setError(error.message);
        return;
      }
      if (data.user) setUser(data.user.id);
      setReady(true);
    })();
  }, [setUser]);

  // Track auth changes
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setUser(session?.user?.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [setUser]);

  if (error) {
    return (
      <div className="h-full grid place-items-center p-8">
        <div className="panel p-6 max-w-md">
          <div className="text-danger font-semibold mb-2">Authentication failed</div>
          <div className="text-sm text-muted mb-4">{error}</div>
          <div className="text-xs text-muted">
            Enable <span className="font-mono">Anonymous Sign-Ins</span> in the Supabase dashboard:
            Authentication → Providers.
          </div>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="h-full grid place-items-center">
        <div className="text-muted text-sm animate-pulse">Loading ClassLab…</div>
      </div>
    );
  }

  // Once authenticated, ask for student name once (stored locally; no DB).
  if (!studentName) {
    return (
      <div className="h-full grid place-items-center p-8">
        <div className="panel p-6 max-w-md w-full">
          <div className="text-xl font-semibold mb-1">Welcome to ClassLab 👋</div>
          <div className="text-sm text-muted mb-4">What should we call you?</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) {
                useStore.getState().setUser(useStore.getState().userId, name.trim());
              }
            }}
            className="flex gap-2"
          >
            <input
              autoFocus
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
            <button type="submit" className="btn-primary" disabled={!name.trim()}>
              Start
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
