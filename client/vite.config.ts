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
        "/api": `http://localhost:${env.SERVER_PORT ?? 3001}`,
      },
    },
    build: { sourcemap: true, outDir: "dist" },
    // Pyodide loads via CDN, no bundler magic needed
    optimizeDeps: { exclude: ["pyodide"] },
  };
});
