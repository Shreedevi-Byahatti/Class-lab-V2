import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, ".."), "");
  return {
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "src") } },
    envDir: path.resolve(__dirname, ".."),
    server: {
      port: Number(env.CLIENT_PORT ?? 5173),
      proxy: {
        // Target 127.0.0.1 (not "localhost") on purpose. On macOS "localhost"
        // resolves to IPv6 ::1 first; when the API server is down, a proxied
        // request to ::1 doesn't refuse fast — it hangs ~30s on ETIMEDOUT.
        // Those stuck requests clog the browser's small per-origin connection
        // pool, and since Vite serves the App Lab Web Worker over that same
        // pool, pressing Play could stall for ~30s waiting for a slot. Forcing
        // IPv4 makes a down API refuse instantly so the worker loads right away.
        "/api": {
          target: `http://127.0.0.1:${env.SERVER_PORT ?? 3001}`,
          changeOrigin: true,
          // Don't let a slow/unreachable API hold a proxy socket open for long.
          timeout: 5000,
          proxyTimeout: 5000,
        },
      },
    },
    build: { sourcemap: true, outDir: "dist" },
    // Pyodide loads via CDN, no bundler magic needed
    optimizeDeps: { exclude: ["pyodide"] },
  };
});
