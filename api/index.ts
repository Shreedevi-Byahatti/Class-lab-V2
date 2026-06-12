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

const app = express();
const PORT = Number(process.env.SERVER_PORT ?? 3001);

// Trust the immediate proxy (Vercel) so req.ip and req.ips reflect the
// real client X-Forwarded-For chain set by Vercel, NOT whatever the
// caller spoofs. Required for the PLAY_HELLO_PER_IP_PER_HOUR brake to
// actually pin to client IPs.
app.set("trust proxy", 1);

app.use(cors());
// Default body limit is small; the progress endpoint legitimately needs
// more for the blocks_json blob and overrides locally.
app.use(express.json({ limit: "256kb" }));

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

app.use("/api/auth", authRoutes);
app.use("/api/play", playRoutes);
app.use("/api/rooms", roomsRoutes);
app.use("/api/tools", toolsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/state", stateRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/applab", applabRoutes);

app.use((err: any, _req: any, res: any, _next: any) => {
  console.error("[server] error:", err);
  res.status(500).json({ error: err?.message ?? "internal error" });
});

if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => {
    console.log(`✓ class-lab server listening on http://localhost:${PORT}`);
  });
}

export default app;
