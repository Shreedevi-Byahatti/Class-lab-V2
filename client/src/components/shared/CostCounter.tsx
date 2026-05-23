import { useStore } from "@/store";

export function CostCounter() {
  const c = useStore((s) => s.costCents);
  return (
    <span
      className="px-2.5 py-1 rounded-lg text-[11px] font-mono text-dt-secondary border border-white/[0.06]"
      style={{ background: "rgba(255,255,255,0.04)" }}
      title="Session cost so far"
    >
      ${(c / 100).toFixed(2)}
    </span>
  );
}
