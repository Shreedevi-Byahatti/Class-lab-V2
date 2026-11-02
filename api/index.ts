import "dotenv/config";
import express from "express";
import cors from "cors";
import toolsRoutes from "./_routes/tools.routes.js";
import aiRoutes from "./_routes/ai.routes.js";
import stateRoutes from "./_routes/state.routes.js";
import libraryRoutes from "./_routes/library.routes.js";
import settingsRoutes from "./_routes/settings.routes.js";
import applabRoutes from "./_routes/applab.routes.js";
import authRoutes from "./_routes/auth.routes.js";
import playRoutes from "./_routes/play.routes.js";
import roomsRoutes from "./_routes/rooms.routes.js";
import reportRoutes from "./_routes/report.routes.js";
import whatsNewRoutes from "./_routes/whatsnew.routes.js";
import portfolioRoutes from "./_portfolio/index.js";
import { safeRouter } from "./_utils/asyncRoute.js";

const app = express();
const PORT = Number(process.env.SERVER_PORT ?? 3001);

// Trust the immediate proxy (Vercel) so req.ip and req.ips reflect the
// real client X-Forwarded-For chain set by Vercel, NOT whatever the
// caller spoofs. Required for the PLAY_HELLO_PER_IP_PER_HOUR brake to
// actually pin to client IPs.
app.set("trust proxy", 1);

app.use(cors());
// 4MB body limit. Above blocks_json (~50KB) yet under Vercel's 4.5MB
// serverless request-body ceiling. Raised from 1MB because a saved
// codeLab output (a full 1024x1024 PNG cover) base64-encodes to ~2.3MB
// — the 1MB cap 413'd every cover save, silently losing it, so bind
// steps threw FileNotFoundError after a reload. Per-route overrides
// don't work for express.json() (the global parser runs first), so the
// limit is enforced uniformly here.
app.use(express.json({ limit: "4mb" }));

app.get("/api/health", (_req: express.Request, res: express.Response) => {
  res.json({
    ok: true,
    ts: Date.now(),
    env: {
      supabase: !!process.env.SUPABASE_URL,
      fal: !!process.env.FAL_KEY,
      openai: !!process.env.OPENAI_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
    },
  });
});

// Portfolio (PR-6, docs/portfolio/SPEC-v3-portfolio-delta.md): OFF unless
// PORTFOLIO_API=1, which requires the NNN_portfolio migration applied first.
// Mounted before /api/play and /api/rooms, whose routers it shares paths with
// (/api/play/portfolio..., /api/rooms/:id/portfolio...). With the flag off
// these paths answer exactly as before (404).
if (process.env.PORTFOLIO_API === "1") app.use(safeRouter(portfolioRoutes));

app.use("/api/auth", safeRouter(authRoutes));
app.use("/api/play", safeRouter(playRoutes));
app.use("/api/rooms", safeRouter(roomsRoutes));
app.use("/api/tools", safeRouter(toolsRoutes));
app.use("/api/ai", safeRouter(aiRoutes));
app.use("/api/state", safeRouter(stateRoutes));
app.use("/api/library", safeRouter(libraryRoutes));
app.use("/api/settings", safeRouter(settingsRoutes));
app.use("/api/applab", safeRouter(applabRoutes));
app.use("/api/report", safeRouter(reportRoutes));
app.use("/api/whats-new", safeRouter(whatsNewRoutes));

app.use((err: any, _req: any, res: any, _next: any) => {
  // Body-parser throws PayloadTooLargeError (type: entity.too.large) when
  // the request body exceeds express.json's limit. Surface that as 413
  // so clients can react cleanly instead of treating it as a 500.
  if (err?.type === "entity.too.large" || err?.statusCode === 413) {
    return res.status(413).json({ error: "request body too large" });
  }
  // A ZodError reaching here is a bad REQUEST, not a server fault. Routes should
  // use safeParse and answer 400 themselves; this is the floor for any that is
  // missed, so a validation failure never masquerades as a 500. Matches the
  // existing idiom at state.routes.ts:84 (`e?.issues ? 400 : 500`).
  if (err?.issues || err?.name === "ZodError") {
    console.warn("[server] invalid request body:", err?.message);
    return res.status(400).json({ error: "invalid request body" });
  }
  console.error("[server] error:", err);
  res.status(500).json({ error: err?.message ?? "internal error" });
});

if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => {
    console.log(`✓ class-lab server listening on http://localhost:${PORT}`);
  });
}

export default app;
