// Small helpers for the Quiz Master M7 learning decks. They write the Slides-artifact subset the Teach the
// Machine decks use (one <section> per file, inline styles, notes in a trailing <aside>), so build-viewer.mjs
// and shoot.mjs work unchanged. Helpers are primitives only: every slide's layout is designed on its own.
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

export const FONT = {
  head: "'Lexend', Verdana, sans-serif",
  body: "'Inter', Verdana, sans-serif",
  mono: "'JetBrains Mono', Menlo, monospace",
};
export const C = {
  ink: "#16213A", body: "#3B4760", muted: "#6B7385", eyebrow: "#B4540A",
  accent: "#2457C5", good: "#1F7A4D", bad: "#B42318", warn: "#9A5B00",
  bgA: "#FBF8F2", bgB: "#EEF3FA", line: "#9AA3B5",
  // code colours (on the light slide, no panel behind)
  kw: "#7A3EB1", str: "#1F7A4D", fn: "#2457C5", com: "#6B7385",
};

/** One slide. `inner` is the slide body; `notes` becomes the trailing <aside>. */
export function slide(id, { bg = C.bgA, pad = "112px 128px", gap = 36, extra = "" } = {}, inner, notes) {
  return `<section id="${id}" data-transition="fade" style="background:${bg};color:${C.ink};font-family:${FONT.body};padding:${pad};display:flex;flex-direction:column;gap:${gap}px${extra ? ";" + extra : ""}">
${inner.trim()}
<aside>${notes.trim()}</aside>
</section>
`;
}

export const eyebrow = (t) => `<p style="font-size:30px;font-weight:700;color:${C.eyebrow};letter-spacing:2px;text-transform:uppercase">${t}</p>`;
export const h1 = (t, size = 104) => `<h1 style="font-family:${FONT.head};font-size:${size}px;font-weight:600;line-height:1.08;color:${C.ink}">${t}</h1>`;
export const h2 = (t, size = 72) => `<h2 style="font-family:${FONT.head};font-size:${size}px;font-weight:600;line-height:1.12;color:${C.ink}">${t}</h2>`;
export const p = (t, { size = 44, weight = 500, color = C.body, align = "left", extra = "" } = {}) =>
  `<p style="font-size:${size}px;font-weight:${weight};line-height:1.35;color:${color};text-align:${align}${extra ? ";" + extra : ""}">${t}</p>`;

/** A code listing sitting bare on the slide (no panel: look-only things never get a box). */
export function code(lines, { size = 40, extra = "" } = {}) {
  const body = lines.map((l) => `<p style="font-family:${FONT.mono};font-size:${size}px;line-height:1.5;color:${C.ink};white-space:pre">${l}</p>`).join("\n");
  return `<div style="display:flex;flex-direction:column;gap:0px${extra ? ";" + extra : ""}">\n${body}\n</div>`;
}
export const k = (t) => `<span style="color:${C.kw}">${t}</span>`;
export const s = (t) => `<span style="color:${C.str}">${t}</span>`;
export const f = (t) => `<span style="color:${C.fn}">${t}</span>`;
export const cm = (t) => `<span style="color:${C.com}">${t}</span>`;

/** The one allowed frame: a dashed "a real one goes here" place, filled in the examples pass. */
export const placeholder = (label, { w = 640, h = 220, size = 32 } = {}) =>
  `<div style="width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;border:3px dashed ${C.line};border-radius:20px;padding:24px"><p style="font-size:${size}px;font-weight:600;color:${C.muted};text-align:center;line-height:1.3">${label}</p></div>`;

/** Pinned footer naming what the examples pass supplies. Needs bottom padding ≥ 150px on the slide. */
export const footer = (t) => `<p style="position:absolute;left:128px;bottom:56px;width:1664px;font-size:24px;color:${C.muted}">Placeholder: ${t} Chosen in the examples pass.</p>`;

/** An arrow drawn in SVG (no text inside SVG). */
export const arrow = (w = 120, color = C.line) =>
  `<svg width="${w}" height="40" viewBox="0 0 120 40" preserveAspectRatio="none" style="flex:none"><path d="M0 20 H100 M88 6 L108 20 L88 34" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** The path to the build (outline, "The path to the build"): what Quiz Master gains in each lesson. */
export const PATH = ["First call", "Needs file", "Shape", "Prompt recipe", "Tool", "Every reply", "Chain", "Safe list", "Quiz Master", "Shipped"];

/** A bare row of the ten lessons: done ones in ink, today in accent with a thin bar under it, later ones muted. */
export function pathStrip(today, { size = 26 } = {}) {
  const cells = PATH.map((name, i) => {
    const n = i + 1;
    const col = n === today ? C.accent : n < today ? C.ink : C.muted;
    const bar = n === today ? `<div style="width:100%;height:6px;background:${C.accent};border-radius:3px"></div>` : `<div style="width:100%;height:6px"></div>`;
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px"><p style="font-family:${FONT.head};font-size:${size + 10}px;font-weight:600;color:${col}">${n}</p><p style="font-size:${size}px;font-weight:${n === today ? 700 : 500};color:${col};text-align:center;line-height:1.2">${name}</p>${bar}</div>`;
  }).join("\n");
  return `<div style="display:flex;flex-direction:row;gap:12px;width:100%">\n${cells}\n</div>`;
}

export const FACES = {
  lexend: { family: "Lexend", href: "https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700&display=swap" },
  inter: { family: "Inter", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
  mono: { family: "JetBrains Mono", href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap" },
};

/** Writes lesson-NN/project/deck.json and slides/<id>.html. `slides` = [{ id, html }], `sections` = { s1: {...} }. */
export function writeDeck(dir, title, slides, sections) {
  const proj = join(dir, "project");
  rmSync(join(proj, "slides"), { recursive: true, force: true });
  mkdirSync(join(proj, "slides"), { recursive: true });
  for (const sl of slides) writeFileSync(join(proj, "slides", `${sl.id}.html`), sl.html);
  const deck = { v: 4, createdOnFiles: { v: 1, at: "2026-11-14T12:00:00Z" }, lists: "css", title, order: slides.map((x) => x.id), sections, faces: FACES, designSystems: [] };
  writeFileSync(join(proj, "deck.json"), JSON.stringify(deck));
  console.log(`${title}: ${slides.length} slides`);
}
