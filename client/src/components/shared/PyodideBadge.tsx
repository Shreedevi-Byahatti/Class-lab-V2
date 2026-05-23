import { useStore } from "@/store";

export function PyodideBadge() {
  const ready = useStore((s) => s.pyodideReady);
  return (
    <span
      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
        ready
          ? "text-emerald-400 border-emerald-500/20"
          : "text-dt-tertiary border-white/[0.06] animate-pulse"
      }`}
      style={{
        background: ready ? "rgba(16,185,129,0.08)" : "rgba(255,255,255,0.04)",
      }}
      title={ready ? "Python runtime ready" : "Loading Python runtime…"}
    >
      Py {ready ? "✓" : "…"}
    </span>
  );
}
