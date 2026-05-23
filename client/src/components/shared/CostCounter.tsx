import { useStore } from "@/store";

export function CostCounter() {
  const c = useStore((s) => s.costCents);
  return (
    <span
      className="px-2 py-1 rounded text-[11px] font-mono font-medium"
      style={{ backgroundColor: "var(--ctp-base)", color: "var(--ctp-subtext0)" }}
      title="Session cost so far"
    >
      ${(c / 100).toFixed(2)}
    </span>
  );
}
