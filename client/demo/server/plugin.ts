// LOCAL DEMO ONLY. Vite plugin that answers /api/* (and /demo-files/*) from
// the in-memory fake server, before Vite's own middleware runs. `apply:
// "serve"` keeps it out of every build.
import type { Plugin } from "vite";
import { createDemoServer, type DemoServerOptions } from "./index";

/** Any resolved env value that points at a real backend stops the demo. */
export function assertDemoEnv(env: Record<string, string | undefined>, where: string): void {
  const bad = Object.entries(env).filter(
    ([k, v]) => k.startsWith("VITE_") && typeof v === "string" && /supabase\.co|openai\.com|fal\.(ai|run)|anthropic\.com/i.test(v),
  );
  if (bad.length) {
    throw new Error(
      `[demo] REFUSING TO START (${where}): ${bad.map(([k]) => k).join(", ")} point at a real service. ` +
        "The local demo must only ever use client/demo/env/.env.development.",
    );
  }
  if (env.VITE_CLASSLAB_DEMO !== "1") {
    throw new Error(`[demo] REFUSING TO START (${where}): VITE_CLASSLAB_DEMO is not "1", so the demo env file was not loaded.`);
  }
  if (/^eyJ/.test(env.VITE_SUPABASE_ANON_KEY ?? "")) {
    throw new Error(`[demo] REFUSING TO START (${where}): VITE_SUPABASE_ANON_KEY looks like a real JWT.`);
  }
}

export function demoApiPlugin(opts: DemoServerOptions): Plugin {
  let server: ReturnType<typeof createDemoServer> | null = null;
  return {
    name: "classlab-demo-api",
    apply: "serve",
    configResolved(config) {
      // Second check, on the env Vite actually resolved for the client bundle.
      assertDemoEnv(config.env as Record<string, string>, "resolved config");
    },
    configureServer(vite) {
      server = createDemoServer(opts);
      // Registered directly (not in a returned post-hook), so it runs before
      // Vite's SPA fallback would answer /api/* with index.html.
      vite.middlewares.use(server.middleware);
      vite.httpServer?.once("close", () => server?.flush());
      const routes = server.router.list();
      vite.config.logger.info(
        `\n  ClassLab LOCAL DEMO: fake API with ${routes.length} routes, no network, no real data.\n` +
          `  Launcher: ${opts.teacherOrigin}/demo.html\n` +
          `  Teacher:  ${opts.teacherOrigin}/rooms\n` +
          `  Children: ${opts.childOrigin}/play/<token> (see the launcher)\n`,
      );
    },
  };
}
