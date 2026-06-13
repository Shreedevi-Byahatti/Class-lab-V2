import { useEffect, useState } from "react";
import type { LessonTaskTheory } from "./LessonSidebar";
import { categoryMeta, completedTaskIdSet, conceptProgress, getConcept } from "@/lib/concepts";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";
import { useStore } from "@/store";

/**
 * "📚 Learn the concept" popover. Big Gen-Z gradient header, prose body,
 * optional references. Dismiss via X, backdrop click, or Escape key.
 */
export function TheoryPopup({
  theory,
  conceptIds,
  projectId,
  taskId,
  onClose,
}: {
  theory: LessonTaskTheory;
  /** Concept IDs the host task is mapped to. Rendered at the TOP as clickable
   *  cards; clicking one opens its detail drawer in place (no navigation). */
  conceptIds?: string[];
  /** Project + task that own this theory popup. When provided, opening the
   *  popup auto-unlocks the linked concepts at the "introduced" tier — so
   *  the student gets mastery credit for reading. */
  projectId?: string;
  taskId?: string;
  onClose: () => void;
}) {
  // With the simpler concept model (project-level, no per-step gating),
  // opening the theory popup no longer needs to mutate any store — every
  // concept this project teaches is already readable, and the NEW badge
  // falls off naturally when the kid completes a teaching task. The
  // projectId / taskId props stay in the signature for compatibility but
  // are now used only to derive the read-state from completed tasks.
  const projects = useStore((s) => s.projects);
  const completedTaskIds = completedTaskIdSet(projects);

  const [openConceptId, setOpenConceptId] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (openConceptId) setOpenConceptId(null);
        else onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, openConceptId]);

  return (
    <div
      className="fixed inset-0 z-[180] flex items-center justify-center p-4 animate-fade-in"
      style={{
        background:
          "radial-gradient(ellipse at center, rgba(30,30,46,0.92) 0%, rgba(17,17,27,0.98) 80%)",
      }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-[640px] max-h-[88vh] rounded-3xl overflow-hidden animate-scale-in"
        style={{
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.12) 0%, rgba(255,45,135,0.10) 60%, rgba(255,252,0,0.08) 100%), var(--ctp-base)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 80px rgba(203,166,247,0.25)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Top stripe */}
        <div
          className="h-1.5"
          style={{
            background:
              "linear-gradient(90deg, var(--ctp-mauve), var(--snap-pink), var(--snap-yellow))",
          }}
        />

        {/* Header */}
        <div className="px-6 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-extrabold mb-1" style={{ color: "var(--snap-pink)" }}>
              <span>📚</span>
              <span>Quick theory</span>
            </div>
            <h2 className="hero-text text-2xl sm:text-3xl leading-tight">
              {theory.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-5 overflow-y-auto max-h-[60vh]" style={{ color: "var(--ctp-subtext1)" }}>
          {conceptIds && conceptIds.length > 0 && (
            <RelatedConcepts ids={conceptIds} onPick={setOpenConceptId} />
          )}

          <Markdown body={theory.body} />

          {theory.references && theory.references.length > 0 && (
            <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--ctp-surface0)" }}>
              <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--ctp-mauve)" }}>
                Dig deeper
              </div>
              <ul className="space-y-1.5">
                {theory.references.map((r, i) => (
                  <li key={i}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-semibold hover:underline"
                      style={{ color: "var(--ctp-blue)" }}
                    >
                      → {r.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-3 flex items-center justify-between gap-3 shrink-0"
          style={{ borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
        >
          <span className="text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
            ⌘ Tip: press <kbd className="px-1 py-0.5 rounded font-mono text-[10px]" style={{ background: "var(--ctp-surface0)" }}>Esc</kbd> to close
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full text-[13px] font-extrabold press-bounce"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 8px 24px rgba(255,45,135,0.4)",
            }}
          >
            Got it ✨
          </button>
        </div>
      </div>

      {/* Local concept detail overlay — opens on top of this theory popup
       *  instead of navigating to /concepts. */}
      {openConceptId && (() => {
        const c = getConcept(openConceptId);
        if (!c) return null;
        return (
          <ConceptDetail
            concept={c}
            progress={conceptProgress(completedTaskIds, c.id)}
            meta={categoryMeta(c.category)}
            onClose={() => setOpenConceptId(null)}
            // In-workspace theory popup — read-ahead allowed; suppress lock.
            alwaysOpen
          />
        );
      })()}
    </div>
  );
}

function RelatedConcepts({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  const resolved = ids.map((id) => getConcept(id)).filter((c): c is NonNullable<ReturnType<typeof getConcept>> => !!c);
  if (resolved.length === 0) return null;
  return (
    <div className="mb-5 pb-4 border-b" style={{ borderColor: "var(--ctp-surface0)" }}>
      <div className="text-[11px] uppercase tracking-wider font-extrabold mb-2" style={{ color: "var(--snap-pink)" }}>
        ✨ Concept cards you just unlocked
      </div>
      <div className="space-y-1.5">
        {resolved.map((c) => {
          const meta = categoryMeta(c.category);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id)}
              className="w-full text-left flex items-center gap-3 rounded-lg px-3 py-2 transition-colors"
              style={{
                background: "var(--ctp-mantle)",
                border: "1px solid var(--ctp-surface0)",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = meta.tint; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface0)"; }}
            >
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                style={{ background: `linear-gradient(135deg, ${meta.tint}, var(--ctp-surface1))` }}
                aria-hidden
              >
                {c.icon}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[9px] uppercase tracking-[0.18em] font-extrabold" style={{ color: meta.tint }}>
                  {meta.label} · {c.level}
                </span>
                <span className="block text-[13px] font-bold leading-tight" style={{ color: "var(--ctp-text)" }}>
                  {c.title}
                </span>
                <span className="block text-[11px] leading-snug truncate" style={{ color: "var(--ctp-subtext0)" }}>
                  {c.summary}
                </span>
              </span>
              <span className="text-[14px] shrink-0" style={{ color: "var(--ctp-overlay1)" }}>→</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* Tiny inline markdown: paragraphs (\n\n) + **bold** + `inline code`,
 *  plus standalone image paragraphs `![alt](url)`. */
function Markdown({ body }: { body: string }) {
  const paragraphs = body.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <>
      {paragraphs.map((p, i) => {
        const img = p.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (img) {
          return (
            <figure key={i} className="my-4 flex justify-center">
              <img src={img[2]} alt={img[1]} className="max-w-[260px] w-full h-auto" />
            </figure>
          );
        }
        return (
          <p key={i} className="text-[14px] leading-relaxed mb-3 last:mb-0">
            {renderInline(p)}
          </p>
        );
      })}
    </>
  );
}

function renderInline(text: string): React.ReactNode[] {
  // Tokenize **bold** and `code`. Everything else is plain text.
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(
        <strong key={++key} style={{ color: "var(--ctp-text)" }}>{tok.slice(2, -2)}</strong>
      );
    } else if (tok.startsWith("`")) {
      out.push(
        <code
          key={++key}
          className="font-mono text-[12px] px-1 py-0.5 rounded"
          style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
