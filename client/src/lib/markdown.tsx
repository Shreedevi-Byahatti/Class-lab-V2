// Tiny, dependency-free inline markdown renderer for concept bodies and
// theory popups. Intentionally minimal, only the patterns that appear
// in our content:
//
//   • paragraph breaks  , blank lines (\n\n+) OR a new block-type line
//   • ## heading        , section heading on its own line
//   • ## In <Project>   , RECOGNIZED as a project chip (icon + title)
//                          instead of a plain heading. Forward-compatible:
//                          new projects just need an entry in PROJECT_CHIPS.
//   • **bold**          , strong emphasis inline
//   • `code`            , monospace inline
//   • bullet lines      , lines starting with •, *, or - become a <ul>
//   • image paragraph   , a lone ![alt](url) renders a <figure>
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
  | { kind: "image"; alt: string; url: string; full: boolean }
  | { kind: "code"; lang: string; text: string }
  | { kind: "scene" }
  | { kind: "figure"; figKey: string }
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

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    // Fenced code block: ```lang … ``` — capture RAW lines verbatim (indentation
    // matters in code). The for-loop's i++ then skips the closing fence.
    const fence = line.match(/^```([a-z0-9]*)\s*$/i);
    if (fence) {
      flushAll();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({ kind: "code", lang: (fence[1] || "").toLowerCase(), text: codeLines.join("\n") });
      continue;
    }

    // Blank line → close any open block.
    if (line === "") { flushAll(); continue; }

    // Inline SCENE placeholder: a lone `[[scene]]` line marks where the page's
    // animated figure renders, in the reading flow (next to the idea it teaches).
    if (line === "[[scene]]") { flushAll(); blocks.push({ kind: "scene" }); continue; }

    // Inline CODED FIGURE: `[[figure:agent-spine-1]]` renders that diagram
    // component in the reading flow. The learning page is the elder-kid format
    // (schema.ts:1640), so its figures must be first-class here — before this,
    // coded diagrams were reachable ONLY from paged beats, which is why the G6-8
    // modules ended up half-beats: a step that wanted a picture had to become a
    // slide. This renderer stays dependency-free: the caller resolves the key.
    const fig = line.match(/^\[\[figure:([A-Za-z0-9_-]+)\]\]$/);
    if (fig) { flushAll(); blocks.push({ kind: "figure", figKey: fig[1] }); continue; }

    // Standalone image: ![alt](url) on its own line. Optional {full} suffix →
    // render as a full-width hero (e.g. the ship-it celebrate image).
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)(\{full\})?$/);
    if (img) {
      flushAll();
      blocks.push({ kind: "image", alt: img[1], url: img[2], full: !!img[3] });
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
  variant,
  scene,
  figure,
}: {
  body: string;
  className?: string;
  /** "doc" = scrollable elder-kid learning page: real section headings (bigger
   *  than body, not tiny eyebrows) + larger images. Default keeps the compact
   *  eyebrow style used by concept bodies / theory popups. */
  variant?: "doc";
  /** Node rendered in place of a `[[scene]]` line — the page's animated figure,
   *  dropped into the reading flow next to the idea it illustrates. */
  scene?: ReactNode;
  /** Resolver for `[[figure:KEY]]` lines. Kept as a callback so this module
   *  imports no diagram components: a concept popup that never uses figures
   *  must not pull the whole diagram registry into its chunk. An unknown key
   *  returns nothing and the line renders as nothing — the lesson gate is what
   *  catches a typo'd key, not a crash in a child's face. */
  figure?: (key: string) => ReactNode;
}) {
  const doc = variant === "doc";
  const blocks = tokenize(body);
  return (
    <>
      {blocks.map((blk, i) => {
        switch (blk.kind) {
          case "scene":
            return scene ? <div key={i}>{scene}</div> : null;
          case "figure": {
            const node = figure?.(blk.figKey);
            return node ? <figure key={i} className="my-7">{node}</figure> : null;
          }
          case "image":
            return (
              <figure key={i} className={blk.full ? "my-8 flex justify-center" : "my-5 flex justify-center"}>
                <img
                  src={blk.url}
                  alt={blk.alt}
                  className={`${blk.full ? "max-w-[720px]" : doc ? "max-w-[440px]" : "max-w-[260px]"} w-full h-auto ${blk.full ? "" : "rounded-xl"}`}
                />
              </figure>
            );
          case "heading":
            // Doc section heading: a clear step-DOWN from the H1 — ink text with
            // a short mauve accent bar, not a loud pink eyebrow. Ranks below the
            // page title and stops competing on colour.
            return doc ? (
              <h3
                key={i}
                className="flex items-center gap-2.5 text-[18px] font-extrabold leading-snug mt-8 mb-2.5 first:mt-0"
                style={{ color: "var(--ctp-text)" }}
              >
                <span className="inline-block w-[3px] h-[18px] rounded-full shrink-0" style={{ background: "var(--ctp-mauve)" }} aria-hidden />
                {renderInline(blk.text)}
              </h3>
            ) : (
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
          case "code":
            return (
              <div key={i} className={`my-6 rounded-lg overflow-hidden border ${doc ? "clear-both w-fit max-w-full min-w-[280px]" : ""}`} style={{ borderColor: "#313244" }}>
                {blk.lang && (
                  <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider" style={{ background: "#181825", color: "#89b4fa" }}>
                    {blk.lang}
                  </div>
                )}
                <pre className="overflow-x-auto px-3 py-2.5 text-[12.5px] leading-relaxed font-mono" style={{ background: "#1e1e2e", color: "#cdd6f4" }}>
                  <code className="whitespace-pre">{highlightCode(blk.text)}</code>
                </pre>
              </div>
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

/** Minimal, dependency-free code tinting for read-only example blocks. Tints
 *  the tokens a kid is actually being taught — HTML TAGS (blue), keywords /
 *  DOM+CSS words (mauve), strings (green), comments (grey) — leaving the rest
 *  plain. One ordered, non-overlapping alternation; group index → colour. Lang-
 *  agnostic (covers html/css/js) so a single pass works for every code block. */
function highlightCode(text: string): ReactNode[] {
  //            1=comment                              2=string                              3=tag/bracket        4=keyword
  const RE = /(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(<\/?[A-Za-z][\w-]*|\/?>)|\b(function|return|const|let|var|new|if|else|for|addEventListener|preventDefault|createElement|appendChild|textContent|classList|toggle|querySelector|background|color)\b/g;
  const COLORS = ["#6c7086", "#a6e3a1", "#89b4fa", "#cba6f1"]; // comment · string · tag · keyword
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  RE.lastIndex = 0;
  while ((m = RE.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const gi = m[1] ? 0 : m[2] ? 1 : m[3] ? 2 : 3;
    out.push(
      <span key={++key} style={{ color: COLORS[gi] }}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Inline pass: **bold**, *italic*, and `code`. Plain text otherwise.
 *  Alternation order matters, bold MUST come before italic so `**foo**`
 *  is consumed by the bold rule, not as two adjacent italic delimiters.
 *  Italic requires a non-space, non-* character right after the opener so
 *  a stray `*` in prose (e.g. "2 * 3") doesn't accidentally start a span. */
const INLINE_RE = /(\*\*[^*\n]+\*\*|\*[^\s*][^*\n]*?\*|`[^`\n]+`)/g;

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  // Reset lastIndex, INLINE_RE is module-scoped and used across calls.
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
