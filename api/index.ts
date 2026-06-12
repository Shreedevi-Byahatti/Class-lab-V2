import "dotenv/config";
import express from "express";
import cors from "cors";
import toolsRoutes from "./routes/tools.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import stateRoutes from "./routes/state.routes.js";
import libraryRoutes from "./routes/library.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import applabRoutes from "./routes/applab.routes.js";
import authRoutes from "./routes/auth.routes.js";
import playRoutes from "./routes/play.routes.js";
import classesRoutes from "./routes/classes.routes.js";

const app = express();
const PORT = Number(process.env.SERVER_PORT ?? 3001);

app.use(cors());
app.use(express.json({ limit: "20mb" }));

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
app.use("/api/classes", classesRoutes);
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
