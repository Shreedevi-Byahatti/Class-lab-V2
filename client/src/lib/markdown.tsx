// Tiny, dependency-free inline markdown renderer for concept bodies and
// theory popups. Intentionally minimal — only the patterns that appear
// in our content:
//
//   • paragraph breaks   — blank lines (\n\n+) OR a new block-type line
//   • ## heading         — section heading on its own line
//   • ## In <Project>    — RECOGNIZED as a project chip (icon + title)
//                          instead of a plain heading. Forward-compatible:
//                          new projects just need an entry in PROJECT_CHIPS.
//   • **bold**           — strong emphasis inline
//   • `code`             — monospace inline
//   • bullet lines       — lines starting with •, *, or - become a <ul>
//   • image paragraph    — a lone ![alt](url) renders a <figure>
//
// Renderer is line-oriented (not paragraph-oriented) so a heading followed
// directly by body text (single \n between) still emits a real heading +
// a separate body paragraph. Previously this rendered as the literal text
// "## In Robo In Step 9…" because the whole thing was one paragraph.
//
// Project chips: today they're presentational (small pill with the icon +
// title). Future scope: make them clickable to deep-link straight to the
// project. The data shape (icon + title + id) is already in place.
import type { ReactNode } from "react";

type ProjectChip = { id: string; icon: string; title: string };

// Known project chips, keyed by the trailing word of a "## In <X>" heading.
// "## In Robo" → matches "robo" → renders the Robo chip. Add an entry per
// new project; the heading-detection is case-insensitive.
const PROJECT_CHIPS: Record<string, ProjectChip> = {
  robo: { id: "robo-big-day-out", icon: "🚀", title: "Robo's Big Day Out" },
};

/** Block types we recognize while walking lines. */
type Block =
  | { kind: "heading"; text: string }
  | { kind: "project-chip"; project: ProjectChip }
  | { kind: "bullets"; items: string[] }
  | { kind: "image"; alt: string; url: string }
  | { kind: "para"; lines: string[] };

function tokenize(body: string): Block[] {
  // Guard: 182/214 concepts have no body; an alwaysOpen/in-workspace render of
  // a bodyless concept would otherwise crash on `.split`.
  if (!body) return [];
  const blocks: Block[] = [];
  const lines = body.split("\n");
  let buf: string[] = []; // current paragraph buffer
  let bullets: string[] | null = null;

  const flushPara = () => {
    if (buf.length > 0) {
      blocks.push({ kind: "para", lines: buf });
      buf = [];
    }
  };
  const flushBullets = () => {
    if (bullets) {
      blocks.push({ kind: "bullets", items: bullets });
      bullets = null;
    }
  };
  const flushAll = () => { flushBullets(); flushPara(); };

  for (const raw of lines) {
    const line = raw.trim();
    // Blank line → close any open block.
    if (line === "") { flushAll(); continue; }

    // Standalone image: ![alt](url) on its own line.
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (img) {
      flushAll();
      blocks.push({ kind: "image", alt: img[1], url: img[2] });
      continue;
    }

    // Heading line.
    const h = line.match(/^##\s+(.+)$/);
    if (h) {
      flushAll();
      const headingText = h[1].trim();
      // "## In <Project>" → recognized project chip.
      const inProj = headingText.match(/^In\s+(.+)$/i);
      const projKey = inProj?.[1].trim().toLowerCase();
      const proj = projKey ? PROJECT_CHIPS[projKey] : undefined;
      if (proj) blocks.push({ kind: "project-chip", project: proj });
      else      blocks.push({ kind: "heading", text: headingText });
      continue;
    }

    // Bullet line.
    const b = line.match(/^[•*\-]\s+(.+)$/);
    if (b) {
      flushPara();
      (bullets ??= []).push(b[1]);
      continue;
    }

    // Plain line → append to current paragraph; close an open bullet list.
    flushBullets();
    buf.push(line);
  }
  flushAll();
  return blocks;
}

export function Markdown({
  body,
  className = "text-[14px] leading-relaxed mb-3 last:mb-0",
}: {
  body: string;
  className?: string;
}) {
  const blocks = tokenize(body);
  return (
    <>
      {blocks.map((blk, i) => {
        switch (blk.kind) {
          case "image":
            return (
              <figure key={i} className="my-4 flex justify-center">
                <img src={blk.url} alt={blk.alt} className="max-w-[260px] w-full h-auto" />
              </figure>
            );
          case "heading":
            return (
              <h3
                key={i}
                className="text-[11px] uppercase tracking-[0.18em] font-extrabold mt-5 mb-2 first:mt-0"
                style={{ color: "var(--snap-pink)" }}
              >
                {renderInline(blk.text)}
              </h3>
            );
          case "project-chip":
            // Presentational only today. Backlog item: make this clickable
            // to deep-link to the project page (the chip already carries
            // the project id, so it's a one-line change later).
            return (
              <div
                key={i}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mt-5 mb-2 first:mt-0"
                style={{
                  background: "var(--ctp-surface0)",
                  border: "1px solid var(--ctp-surface1)",
                }}
              >
                <span className="text-[13px]" aria-hidden>{blk.project.icon}</span>
                <span
                  className="text-[10px] uppercase tracking-[0.18em] font-extrabold"
                  style={{ color: "var(--ctp-subtext0)" }}
                >
                  In
                </span>
                <span
                  className="text-[12px] font-bold"
                  style={{ color: "var(--ctp-text)" }}
                >
                  {blk.project.title}
                </span>
              </div>
            );
          case "bullets":
            return (
              <ul key={i} className={`${className} list-none pl-1 space-y-1`}>
                {blk.items.map((l, j) => (
                  <li key={j} className="flex gap-2">
                    <span className="shrink-0">•</span>
                    <span>{renderInline(l)}</span>
                  </li>
                ))}
              </ul>
            );
          case "para":
            return (
              <p key={i} className={className}>
                {renderInline(blk.lines.join(" "))}
              </p>
            );
        }
      })}
    </>
  );
}

/** Inline pass: **bold**, *italic*, and `code`. Plain text otherwise.
 *  Alternation order matters — bold MUST come before italic so `**foo**`
 *  is consumed by the bold rule, not as two adjacent italic delimiters.
 *  Italic requires a non-space, non-* character right after the opener so
 *  a stray `*` in prose (e.g. "2 * 3") doesn't accidentally start a span. */
const INLINE_RE = /(\*\*[^*\n]+\*\*|\*[^\s*][^*\n]*?\*|`[^`\n]+`)/g;

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  // Reset lastIndex — INLINE_RE is module-scoped and used across calls.
  INLINE_RE.lastIndex = 0;
  while ((m = INLINE_RE.exec(text)) !== null) {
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
    } else {
      // Single-* italic
      out.push(
        <em key={++key} style={{ fontStyle: "italic" }}>
          {tok.slice(1, -1)}
        </em>,
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
