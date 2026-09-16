import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null; isChunkError: boolean };

/** A failed lazy-chunk fetch surfaces with these messages across browsers. */
function isChunkLoadError(e: unknown): boolean {
  const msg = (e instanceof Error ? e.message : String(e)) || "";
  return /dynamically imported module|Loading chunk|ChunkLoadError|error loading dynamically|importing a module script failed/i.test(msg);
}

/**
 * App-level error boundary. Catches render errors AND failed lazy-chunk loads
 * (a dynamic import() whose chunk 404s after a redeploy, or fails to fetch on a
 * flaky classroom network) so the app shows a friendly prompt instead of a white
 * screen. Must be a class component — React error boundaries have no hook
 * equivalent. Paired with the <Suspense> boundaries + lazyRetry() in App so that
 * lazy route-splitting can never strand a visitor: retries first, then this
 * boundary, which now AUTO-RELOADS the moment the connection returns (React.lazy
 * caches the rejected import, so a re-render alone can't recover — a reload can).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, isChunkError: false };

  static getDerivedStateFromError(error: Error): State {
    return { error, isChunkError: isChunkLoadError(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  componentDidMount() {
    window.addEventListener("online", this.handleOnline);
  }

  componentWillUnmount() {
    window.removeEventListener("online", this.handleOnline);
  }

  // When wifi returns after a chunk failed to load, refresh so the teacher
  // doesn't have to know to do it themselves.
  handleOnline = () => {
    if (!this.state.isChunkError) return;
    // Share main.tsx's one-reload-per-minute stamp so flapping wifi can't loop
    // reloads. Without this, this path reloaded on EVERY `online` event, bypassing
    // that cap and re-introducing the very loop the stamp exists to prevent.
    const KEY = "classlab:chunk-reload-at";
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 60_000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch { /* storage blocked: fall through and reload once */ }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    if (this.state.isChunkError && offline) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="text-4xl" aria-hidden>📡</div>
          <div className="font-bold text-lg">You're offline</div>
          <p className="opacity-70 text-sm max-w-xs">Reconnecting… this screen refreshes itself the moment your internet is back.</p>
        </div>
      );
    }

    return (
      <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="text-4xl" aria-hidden>🧩</div>
        <div className="font-bold text-lg">Something didn't load</div>
        <p className="opacity-70 text-sm max-w-xs">A part of the app failed to load. A refresh usually fixes it.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 px-4 py-2 rounded-full font-bold bg-black text-white hover:opacity-90"
        >
          Refresh
        </button>
      </div>
    );
  }
}
