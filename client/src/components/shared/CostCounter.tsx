import { useStore } from "@/store";

export function CostCounter() {
  const c = useStore((s) => s.costCents);
  return (
    <span className="px-2 py-1 rounded-md bg-panel2 text-xs font-mono text-muted">
      ${(c / 100).toFixed(2)}
    </span>
  );
}
