/**
 * Retry a dynamic import() a few times before giving up.
 *
 * Every route in this app is React.lazy (App.tsx). On flaky classroom wifi (or a
 * redeploy mid-session) the lazy route chunk can fail to fetch — and without a
 * retry that failure throws straight to the app ErrorBoundary, stranding a
 * teacher mid-lesson on "Something didn't load." This gives each chunk a few
 * attempts with backoff so a transient network blip self-heals instead of
 * breaking the session. Exhausted retries still fall through to the
 * ErrorBoundary, which now auto-reloads once the connection returns.
 */
export function lazyRetry<T>(factory: () => Promise<T>, attempts = 3, backoffMs = 400): Promise<T> {
  return factory().catch((err: unknown) => {
    if (attempts <= 1) throw err;
    return new Promise<T>((resolve, reject) => {
      setTimeout(() => {
        lazyRetry(factory, attempts - 1, backoffMs * 2).then(resolve, reject);
      }, backoffMs);
    });
  });
}
