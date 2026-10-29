// LOCAL DEMO MODE: `pnpm demo` (see client/demo/README.md).
//
// The real app, served by Vite, with every /api/* call answered by an
// in-memory fake server (client/demo/server). No production Supabase, no AI
// provider, no money.
//
// Why this does NOT import ./vite.config.ts: that config calls
// loadEnv(mode, <repo root>) to read CLIENT_PORT / SERVER_PORT, which reads the
// repo-root .env, and that file targets PRODUCTION (CLAUDE.md §4). The demo
// must never read it, so the three things it shares with the normal config
// (the React plugin, the "@" alias, the pyodide optimizeDeps exclude) are
// repeated here. Keep them in step with vite.config.ts.
//
// Env: only client/demo/env/.env.development (committed dummies). Any VITE_*
// variable inherited from the shell is dropped first, and the config throws if
// anything resolved still points at a real service.
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { demoApiPlugin, assertDemoEnv } from "./demo/server/plugin";

const PORT = 5174;
const DEMO_ENV_DIR = path.resolve(__dirname, "demo/env");

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    throw new Error("[demo] vite.demo.config.ts is for `pnpm demo` (serve) only. Never build with it.");
  }
  // Shell-exported VITE_* would override the dummy file (Vite gives
  // process.env priority). Drop them so the file is the only source.
  const dropped = Object.keys(process.env).filter((k) => k.startsWith("VITE_"));
  for (const k of dropped) delete process.env[k];
  if (dropped.length) console.warn(`[demo] ignoring VITE_* from your shell: ${dropped.join(", ")}`);

  const env = loadEnv(mode, DEMO_ENV_DIR, "VITE_");
  assertDemoEnv(env, `client/demo/env (mode ${mode})`);

  return {
    mode: "development",
    plugins: [
      react(),
      demoApiPlugin({
        stateFile: path.resolve(__dirname, "demo/.state.json"),
        filesDir: path.resolve(__dirname, "demo/.files"),
        dataDir: path.resolve(__dirname, "src/data"),
        teacherOrigin: `http://localhost:${PORT}`,
        childOrigin: `http://127.0.0.1:${PORT}`,
      }),
    ],
    resolve: { alias: { "@": path.resolve(__dirname, "src") } },
    envDir: DEMO_ENV_DIR,
    // Own cache: a second Vite sharing node_modules/.vite pre-bundles React
    // twice and the app dies with "null useState".
    cacheDir: path.resolve(__dirname, "node_modules/.vite-demo"),
    server: {
      // 127.0.0.1 only (not the LAN). http://localhost:5174 reaches it too:
      // browsers fall back from ::1 to 127.0.0.1 for "localhost".
      host: "127.0.0.1",
      port: PORT,
      strictPort: true,
      // No proxy: /api/* is answered by the demo plugin, never forwarded.
    },
    optimizeDeps: { exclude: ["pyodide"] },
  };
});
