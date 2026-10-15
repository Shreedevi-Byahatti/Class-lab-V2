// Which screen a failed /play/:token handshake shows. Pure, so it is tested
// headless (playHelloError.test.ts).
//
// "busy": POST /api/play/hello answered 429 (the per-IP / global brake in
// api/_routes/play.routes.ts). The link is fine; the child only has to wait.
// A whole school behind one NAT IP can hit this, and telling those children
// their link is dead sends the teacher off re-issuing links that cannot help.
//
// "invalid": every other refusal, including a real 400/404 token failure.
// Network errors, timeouts and 5xx also land here today (unchanged behaviour).
export type PlayHelloFailure = "busy" | "invalid";

/** Seconds the "Try again" button stays asleep after a 429. Every retry is one
 *  more hello on the server's global bucket, so a class of children tapping it
 *  over and over would use up the allowance for every other school. */
export const BUSY_RETRY_COOLDOWN_SEC = 20;

export function classifyPlayHelloError(err: unknown): PlayHelloFailure {
  const status = (err as { status?: unknown } | null)?.status;
  return status === 429 ? "busy" : "invalid";
}
