import type { ArtAssetRef, ArtCard, ArtTask, FailedGen } from "@/lib/artReview";

/**
 * The rail's card for an AI picture: a failure that WAITS for the learner, or a
 * fresh picture to check before the step counts. Which card, and when, is
 * decided in lib/artReview.ts; this only draws it. Light-rail palette to match
 * CodeLabSidebar's pinned Output band.
 */
export function ArtCheckCard({
  card,
  onRetry,
  onChangeWords,
  onUseSample,
  onDismiss,
  onAccept,
  onRegenerate,
  onKeepMine,
}: {
  card: ArtCard;
  onRetry: (gen: FailedGen) => void;
  onChangeWords: (task: ArtTask, gen?: FailedGen) => void;
  onUseSample: (task: ArtTask) => void;
  onDismiss: (gen: FailedGen) => void;
  onAccept: (task: ArtTask, asset: ArtAssetRef) => void;
  onRegenerate: (task: ArtTask, asset: ArtAssetRef) => void;
  onKeepMine: (task: ArtTask, asset: ArtAssetRef) => void;
}) {
  return (
    <div
      className="mx-1 mb-2 rounded-xl p-3 shrink-0"
      style={{ background: "#ffffff", border: "1px solid #e6e3f0", color: "#1f2937" }}
      role="status"
      aria-live="polite"
      data-art-card={card.kind}
    >
      {card.kind === "failed" ? <Failed card={card} onRetry={onRetry} onChangeWords={onChangeWords} onUseSample={onUseSample} onDismiss={onDismiss} />
        : <Review card={card} onAccept={onAccept} onRegenerate={onRegenerate} onUseSample={onUseSample} onKeepMine={onKeepMine} />}
    </div>
  );
}

function Failed({ card, onRetry, onChangeWords, onUseSample, onDismiss }: {
  card: Extract<ArtCard, { kind: "failed" }>;
  onRetry: (gen: FailedGen) => void;
  onChangeWords: (task: ArtTask, gen?: FailedGen) => void;
  onUseSample: (task: ArtTask) => void;
  onDismiss: (gen: FailedGen) => void;
}) {
  const { task, gen } = card;
  return (
    <>
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-extrabold">😕 {gen.filename} didn't come out</div>
          <div className="text-[11px] mt-0.5 break-words" style={{ color: "#6b7280" }}>{gen.error}</div>
        </div>
        <button
          type="button"
          onClick={() => onDismiss(gen)}
          aria-label="Dismiss"
          className="w-6 h-6 rounded-md flex items-center justify-center text-[12px]"
          style={{ color: "#6b7280", background: "#f3f2f8" }}
        >
          ✕
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {gen.canRetry && <Btn tone="primary" onClick={() => onRetry(gen)}>Try again</Btn>}
        <Btn onClick={() => onChangeWords(task, gen)}>Change the words</Btn>
        {task.hasSample && <Btn onClick={() => onUseSample(task)}>Use the sample picture</Btn>}
      </div>
    </>
  );
}

function Review({ card, onAccept, onRegenerate, onUseSample, onKeepMine }: {
  card: Extract<ArtCard, { kind: "review" }>;
  onAccept: (task: ArtTask, asset: ArtAssetRef) => void;
  onRegenerate: (task: ArtTask, asset: ArtAssetRef) => void;
  onUseSample: (task: ArtTask) => void;
  onKeepMine: (task: ArtTask, asset: ArtAssetRef) => void;
}) {
  const { task, asset, late } = card;
  const grid = task.check?.grid === "2x2";
  return (
    <>
      <div className="text-[12px] font-extrabold">
        {late ? `🆕 New ${asset.filename}` : `🔍 ${task.check?.title ?? "Check the AI's work"}`}
      </div>
      {/* The wrapper shrinks to the picture, so the grid lines sit on the
          picture itself, not on letterboxing around it. */}
      <div className="mt-2 flex justify-center">
        <div className="relative inline-block rounded-lg overflow-hidden" style={{ border: "1px solid #e6e3f0" }}>
          <img src={asset.url} alt={asset.filename} className="block" style={{ maxHeight: 170, maxWidth: "100%" }} />
          {grid && (
            <>
              <div aria-hidden className="absolute" style={{ left: "50%", top: 0, bottom: 0, width: 2, marginLeft: -1, background: "rgba(124,58,237,0.85)" }} />
              <div aria-hidden className="absolute" style={{ top: "50%", left: 0, right: 0, height: 2, marginTop: -1, background: "rgba(124,58,237,0.85)" }} />
            </>
          )}
        </div>
      </div>
      {late && (
        <div className="text-[11px] mt-1.5" style={{ color: "#4b5563" }}>
          You already kept a {asset.filename}, and your code still uses that one. Check this new one, then decide.
        </div>
      )}
      <ul className="mt-1.5 pl-4 list-disc text-[11px] space-y-0.5" style={{ color: "#4b5563" }}>
        {task.check?.checks.map((c, i) => <li key={i}>{c}</li>)}
      </ul>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {late ? (
          <>
            <Btn tone="primary" onClick={() => onAccept(task, asset)}>Use this one ✓</Btn>
            <Btn onClick={() => onKeepMine(task, asset)}>Keep mine</Btn>
          </>
        ) : (
          <>
            <Btn tone="primary" onClick={() => onAccept(task, asset)}>Looks right ✓</Btn>
            <Btn onClick={() => onRegenerate(task, asset)}>Make it again</Btn>
            {task.hasSample && <Btn onClick={() => onUseSample(task)}>Use the sample picture</Btn>}
          </>
        )}
      </div>
    </>
  );
}

function Btn({ tone = "quiet", onClick, children }: { tone?: "primary" | "quiet"; onClick: () => void; children: React.ReactNode }) {
  const primary = tone === "primary";
  return (
    <button
      type="button"
      onClick={onClick}
      className="px-2.5 py-1 rounded-md text-[11px] font-extrabold"
      style={{
        background: primary ? "#16a34a" : "#ffffff",
        color: primary ? "#ffffff" : "#1f2937",
        border: `1px solid ${primary ? "#16a34a" : "#d9d6e4"}`,
      }}
    >
      {children}
    </button>
  );
}
