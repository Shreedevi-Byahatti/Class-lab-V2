import { useStore } from "@/store";

export function PyodideBadge() {
  const ready = useStore((s) => s.pyodideReady);
  return (
    <span
      className={`px-2 py-1 rounded-md text-xs font-mono ${
        ready ? "bg-success/15 text-success" : "bg-panel2 text-muted animate-pulse"
      }`}
      title={ready ? "Python runtime ready" : "Loading Python runtime…"}
    >
      Py {ready ? "✓" : "…"}
    </span>
  );
}
