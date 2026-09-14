/**
 * Fail loudly with the REAL cause when the preview server isn't up.
 *
 * Both browser playtests navigate to a hand-started vite. With nothing
 * listening, every step throws ERR_CONNECTION_REFUSED and the run reports
 * "30 trainer steps played · 0 completable · 30 NOT" — a gate announcing that
 * the module is broken when the truth is that no server is running. A gate
 * that lies is worse than no gate, so check first and say what is wrong.
 */
export async function requirePreviewServer(port, host = process.env.HOST || "localhost") {
  try {
    await fetch(`http://${host}:${port}/`, { signal: AbortSignal.timeout(8000) });
  } catch {
    console.error(
      `\nNo preview server on port ${port}.\n` +
      `Nothing was played — this run says NOTHING about the lessons.\n\n` +
      `Start one first, in another terminal:\n` +
      `  cd client && npx vite --port ${port} --strictPort\n`,
    );
    process.exit(2);
  }
}
