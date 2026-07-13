/**
 * Public, no-auth "shared creation" card for the L10 capstone.
 *
 * Reads a self-contained drawing token from `/share#d=<token>` (see
 * lib/share/drawingShare.ts), re-renders the child's draw-with-code creation on
 * a canvas, and frames it as a warm "welcome home" card a parent can open from
 * a shared link. No network, no auth, no backend — everything is in the URL.
 */
import { useEffect, useMemo, useRef } from "react";
import { decodeDrawing, readShareToken, type SharedDrawing } from "@/lib/share/drawingShare";

const WARM_BG = "radial-gradient(120% 100% at 50% 0%, #3a2a12 0%, #241708 45%, #160f06 100%)";

function DrawingCanvas({ drawing }: { drawing: SharedDrawing }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { cols, rows, tiles } = drawing;
    const cell = Math.max(18, Math.floor(Math.min(440 / cols, 440 / rows)));
    const w = cols * cell, h = rows * cell;
    cv.width = w * dpr;
    cv.height = h * dpr;
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    // faint grid so the drawing reads as "on a canvas"
    ctx.strokeStyle = "rgba(255,220,150,0.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, h); ctx.stroke(); }
    for (let y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(w, y * cell); ctx.stroke(); }
    // the lit tiles — a warm golden glow, like Tiny's tail-trail
    const lit = new Set(tiles.map(([x, y]) => `${x},${y}`));
    for (const key of lit) {
      const [x, y] = key.split(",").map(Number);
      const cx = x * cell, cy = y * cell;
      const pad = Math.max(2, cell * 0.12);
      const grd = ctx.createLinearGradient(cx, cy, cx, cy + cell);
      grd.addColorStop(0, "#ffe08a");
      grd.addColorStop(1, "#f5a623");
      ctx.save();
      ctx.shadowColor = "rgba(255,190,90,0.9)";
      ctx.shadowBlur = cell * 0.5;
      ctx.fillStyle = grd;
      const r = Math.max(3, cell * 0.22);
      roundRect(ctx, cx + pad, cy + pad, cell - pad * 2, cell - pad * 2, r);
      ctx.fill();
      ctx.restore();
    }
  }, [drawing]);
  return <canvas ref={ref} aria-label="A drawing made with code" style={{ display: "block", borderRadius: 14 }} />;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function SharePage() {
  const drawing = useMemo(() => {
    if (typeof window === "undefined") return null;
    const token = readShareToken(window.location.hash) ?? readShareToken(window.location.search);
    return token ? decodeDrawing(token) : null;
  }, []);

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: WARM_BG,
        color: "#fff7e6",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        textAlign: "center",
        gap: 18,
      }}
    >
      <div style={{ fontSize: 13, letterSpacing: "0.14em", textTransform: "uppercase", color: "#f5c471", fontWeight: 700 }}>
        Tiny&apos;s Coding Adventure
      </div>

      {drawing ? (
        <>
          <h1 style={{ fontSize: "clamp(24px, 5vw, 34px)", fontWeight: 800, margin: 0, textWrap: "balance" as any }}>
            {drawing.title || "My Welcome Home"} <span aria-hidden>🏠</span>
          </h1>
          {drawing.name && (
            <div style={{ fontSize: 16, color: "#ffdca8" }}>
              made by <strong style={{ color: "#fff" }}>{drawing.name}</strong>
            </div>
          )}
          <div
            style={{
              padding: 16,
              borderRadius: 20,
              background: "rgba(0,0,0,0.28)",
              boxShadow: "0 10px 40px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,210,140,0.18)",
            }}
          >
            <DrawingCanvas drawing={drawing} />
          </div>
          <div style={{ fontSize: 15, color: "#ffdca8", maxWidth: 420 }}>
            A picture drawn with <strong>code</strong>, one loop at a time. 🎨🔁
          </div>
        </>
      ) : (
        <>
          <h1 style={{ fontSize: "clamp(22px, 5vw, 30px)", fontWeight: 800, margin: 0 }}>
            This creation link looks empty <span aria-hidden>🐭</span>
          </h1>
          <p style={{ fontSize: 16, color: "#ffdca8", maxWidth: 440 }}>
            The share link may be incomplete. Ask your young coder to make a new one from the last lesson, Home at Last.
          </p>
        </>
      )}

      <a
        href="/"
        style={{
          marginTop: 6,
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          background: "linear-gradient(180deg, #ffcf5c, #f59e0b)",
          color: "#3a2408",
          fontWeight: 800,
          fontSize: 16,
          padding: "12px 22px",
          borderRadius: 999,
          textDecoration: "none",
          boxShadow: "0 6px 18px rgba(245,158,11,0.4)",
        }}
      >
        ▶ Play the adventure
      </a>
    </div>
  );
}
