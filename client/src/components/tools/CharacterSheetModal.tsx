import { useState } from "react";
import { useStore } from "@/store";

/**
 * CharacterSheetModal — captures the student's persistent "Character Sheet" for
 * a project (e.g. the comic hero's NAME / a real detail about them / POWER /
 * COLOR). Values are saved to the per-project `characterSheet` store slot and
 * later reused VERBATIM into the AI image prompts (hero + strip) and the Python
 * starter code (draw.text hero name) — so the artifact is genuinely THEIRS.
 *
 * Opened by a task whose `cta.action === "character-sheet"`; the fields come
 * from `cta.fields`. On save it writes every field then calls `onSaved` (which
 * the parent uses to complete the step + advance).
 */
export type CharacterField = { key: string; label: string; placeholder?: string; maxLength?: number; choices?: string[]; default?: string };

export function CharacterSheetModal({
  projectId,
  fields,
  title,
  kicker,
  saveLabel,
  onSaved,
  onClose,
}: {
  projectId: string;
  fields: CharacterField[];
  title?: string;
  /** Small uppercase eyebrow above the title. Defaults to "Character Sheet"
   *  (the comic hero flow); non-hero lessons pass their own (e.g. "Make it yours"). */
  kicker?: string;
  saveLabel?: string;
  onSaved: () => void;
  onClose: () => void;
}) {
  const saved = useStore((s) => s.projects[projectId]?.characterSheet ?? {});
  const setCharacterField = useStore((s) => s.setCharacterField);
  const [vals, setVals] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of fields) init[f.key] = saved[f.key] ?? "";
    return init;
  });

  // Values are injected into AI prompts AND Python string literals
  // (hero_name = "{hero_name}") — strip quotes/backslashes/braces so a playful
  // entry can't break the code or the template. A free-text field must be
  // non-empty AFTER sanitising: otherwise an all-quotes/braces entry passes as
  // "filled" but saves "", leaving a literal {placeholder} in the code that
  // dead-ends Run. Choice/chip fields have a fixed value → check raw.
  const clean = (s: string) => s.replace(/["'\\{}]/g, "").trim();
  const finalValue = (f: { key: string; choices?: unknown[] }) =>
    f.choices?.length ? (vals[f.key] ?? "").trim() : clean(vals[f.key] ?? "");
  const allFilled = fields.every((f) => finalValue(f).length > 0);
  const save = () => {
    if (!allFilled) return;
    for (const f of fields) setCharacterField(projectId, f.key, finalValue(f));
    onSaved();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(8,6,16,0.66)", backdropFilter: "blur(3px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-2xl overflow-hidden"
        style={{ background: "#fffdf8", border: "3px solid #191320", boxShadow: "0 24px 60px rgba(0,0,0,0.5)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-5 pb-4 text-center" style={{ background: "linear-gradient(135deg,#7c3aed,#ec2d6b)" }}>
          <div className="text-[11px] font-mono font-bold tracking-[0.16em] uppercase" style={{ color: "rgba(255,255,255,0.85)" }}>
            {kicker ?? "Character Sheet"}
          </div>
          <div className="text-[22px] font-black leading-tight mt-0.5" style={{ color: "#fff" }}>
            {title ?? "Who is your hero? 🦸"}
          </div>
        </div>

        <div className="px-6 py-5 flex flex-col gap-3.5">
          {fields.map((f) => (
            <label key={f.key} className="block">
              <span className="text-[12px] font-extrabold uppercase tracking-wide" style={{ color: "#6b6476" }}>{f.label}</span>
              {f.choices && f.choices.length > 0 ? (
                /* Tap-to-pick chips (e.g. signature colours) — one tap, no typing. */
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {f.choices.map((c) => {
                    const picked = (vals[f.key] ?? "") === c;
                    // A hex value (e.g. "#E8590C") renders as a colour swatch chip
                    // so a colour pick is visual, not a cryptic code.
                    const isHex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setVals((v) => ({ ...v, [f.key]: c }))}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-bold transition-transform active:scale-95"
                        style={{
                          background: picked ? "linear-gradient(135deg,#7c3aed,#ec2d6b)" : "#f4f1ea",
                          color: picked ? "#fff" : "#191320",
                          border: picked ? "2px solid #7c3aed" : "2px solid #e5ddce",
                        }}
                      >
                        {isHex && (
                          <span
                            aria-hidden
                            className="w-3.5 h-3.5 rounded-full"
                            style={{ background: c, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.15)" }}
                          />
                        )}
                        {c}
                      </button>
                    );
                  })}
                </div>
              ) : (
              <input
                type="text"
                value={vals[f.key] ?? ""}
                maxLength={f.maxLength ?? 40}
                placeholder={f.placeholder}
                autoFocus={f === fields[0]}
                onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
                onKeyDown={(e) => { if (e.key === "Enter" && allFilled) save(); }}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl text-[15px] font-semibold outline-none"
                style={{ background: "#f4f1ea", border: "2px solid #e5ddce", color: "#191320" }}
                onFocus={(e) => (e.currentTarget.style.borderColor = "#7c3aed")}
                onBlur={(e) => (e.currentTarget.style.borderColor = "#e5ddce")}
              />
              )}
            </label>
          ))}
        </div>

        <div className="px-6 pb-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-[13px] font-bold px-3 py-2 rounded-lg"
            style={{ color: "#6b6476" }}
          >
            ← Back
          </button>
          <button
            type="button"
            disabled={!allFilled}
            onClick={save}
            className="text-[15px] font-black px-6 py-3 rounded-full transition-transform active:scale-95"
            style={{
              background: allFilled ? "linear-gradient(135deg,#7c3aed,#ec2d6b)" : "#d8d2c4",
              color: "#fff",
              boxShadow: allFilled ? "0 8px 22px rgba(124,58,237,0.4)" : "none",
              cursor: allFilled ? "pointer" : "not-allowed",
            }}
          >
            {saveLabel ?? "Create my hero →"}
          </button>
        </div>
      </div>
    </div>
  );
}
