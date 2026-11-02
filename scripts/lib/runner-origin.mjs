/**
 * Where a Doodle reference runner may play, decided BEFORE any browser,
 * context, STATE file or token is touched (Codex QA of the F0 staging gate).
 *
 *   ORIGIN unset                         → the local dev server on defaultPort
 *   ORIGIN=http://localhost:<port>       → a local dev server on that port
 *   ORIGIN=https://class-lab-staging.vercel.app → STAGING, exactly; nothing else remote
 *
 * Local runs keep the preview-server preflight. `?bypass=on` is used only on
 * a local run WITHOUT a student session (STATE); never on staging.
 */
import { requirePreviewServer } from "./preflight-preview.mjs";

export const STAGING_ORIGIN = "https://class-lab-staging.vercel.app";

export async function runnerOrigin(defaultPort) {
  const asked = process.env.ORIGIN;
  if (asked === STAGING_ORIGIN) return { origin: STAGING_ORIGIN, bypass: "", staging: true };
  const local = asked ? /^http:\/\/localhost:(\d+)$/.exec(asked) : null;
  if (asked && !local) {
    console.error(`ORIGIN must be exactly ${STAGING_ORIGIN} or http://localhost:<port>; got ${asked}. Nothing was run.`);
    process.exit(2);
  }
  const port = local ? local[1] : String(defaultPort);
  await requirePreviewServer(port);
  return { origin: `http://localhost:${port}`, bypass: process.env.STATE ? "" : "?bypass=on", staging: false };
}
