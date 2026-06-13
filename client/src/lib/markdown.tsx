// Tiny, dependency-free inline markdown renderer for concept bodies and
// theory popups. Intentionally minimal — we only need the patterns that
// appear in our content (registry concepts, theory beats):
//
//   • paragraph breaks   — split on blank lines (\n\n+)
//   • **bold**           — strong emphasis inline
//   • `code`             — monospace inline
//   • bullet lines       — lines starting with •, *, or - become a <ul>
//   • image paragraph    — a lone ![alt](url) paragraph renders a <figure>
//
// Anything else (em-dash —, arrow →, ellipsis …) is unicode and renders as
// itself. No HTML escaping needed: React handles it.
import type { ReactNode } from "react";

/** Render the full body. Paragraphs are wrapped in <p>; consecutive
 *  bullet-line paragraphs collapse to a single <ul>. */
export function Markdown({
  body,
  className = "text-[14px] leading-relaxed mb-3 last:mb-0",
}: {
  body: string;
  className?: string;
}) {
  const paragraphs = body.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <>
      {paragraphs.map((p, i) => {
        // Standalone image: ![alt](url) on its own line.
        const img = p.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (img) {
          return (
            <figure key={i} className="my-4 flex justify-center">
              <img src={img[2]} alt={img[1]} className="max-w-[260px] w-full h-auto" />
            </figure>
          );
        }
        // Section heading: a single line starting with "## ". Rendered as a
        // styled <h3> with the snap-pink uppercase chip look used elsewhere
        // for "Where you'll see it" / "Try this in your head" labels.
        const headingMatch = p.trim().match(/^##\s+(.+)$/);
        if (headingMatch) {
          return (
            <h3
              key={i}
              className="text-[11px] uppercase tracking-[0.18em] font-extrabold mt-5 mb-2 first:mt-0"
              style={{ color: "var(--snap-pink)" }}
            >
              {renderInline(headingMatch[1])}
            </h3>
          );
        }
        // Bulleted block — every line starts with •, *, or - (with optional
        // whitespace). Render as a <ul> so spacing + indent are consistent
        // regardless of where the bullet character was in the source.
        const lines = p.split("\n").map((l) => l.trim()).filter(Boolean);
        const allBullets = lines.length > 0 && lines.every((l) => /^[•*\-]\s+/.test(l));
        if (allBullets) {
          return (
            <ul key={i} className={`${className} list-none pl-1 space-y-1`}>
              {lines.map((l, j) => (
                <li key={j} className="flex gap-2">
                  <span className="shrink-0">•</span>
                  <span>{renderInline(l.replace(/^[•*\-]\s+/, ""))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className={className}>
            {renderInline(p)}
          </p>
        );
      })}
    </>
  );
}

/** Inline pass: **bold** and `code`. Plain text otherwise. Newlines inside
 *  a paragraph are preserved with whitespace-pre-line on the parent (if the
 *  caller wants it). */
export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  // Match **bold** OR `code`. Order: longest-match first.
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(
        <strong key={++key} style={{ color: "var(--ctp-text)", fontWeight: 700 }}>
          {tok.slice(2, -2)}
        </strong>,
      );
    } else if (tok.startsWith("`")) {
      out.push(
        <code
          key={++key}
          className="font-mono text-[12px] px-1 py-0.5 rounded"
          style={{ background: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}
        >
          {tok.slice(1, -1)}
        </code>,
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
