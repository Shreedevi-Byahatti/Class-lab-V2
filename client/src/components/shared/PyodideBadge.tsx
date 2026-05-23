import { useStore } from "@/store";

export function PyodideBadge() {
  const ready = useStore((s) => s.pyodideReady);
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-medium"
      style={{
        backgroundColor: "var(--ctp-base)",
        color: ready ? "var(--ctp-green)" : "var(--ctp-subtext0)",
      }}
      title={ready ? "Python runtime ready" : "Loading Python runtime…"}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${ready ? "" : "animate-pulse"}`}
        style={{ backgroundColor: ready ? "var(--ctp-green)" : "var(--ctp-overlay0)" }}
      />
      Py {ready ? "ready" : "loading"}
    </span>
  );
}
