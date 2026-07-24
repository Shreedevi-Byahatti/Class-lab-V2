import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * App-level error boundary. Catches render errors AND failed lazy-chunk loads
 * (e.g. a dynamic import() whose chunk 404s because the user is on a stale
 * index.html after a redeploy) so the app shows a friendly refresh prompt
 * instead of a white screen. Must be a class component — React error boundaries
 * have no hook equivalent. Paired with the <Suspense> boundaries in App so that
 * lazy route-splitting can never strand a visitor on a blank page.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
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
