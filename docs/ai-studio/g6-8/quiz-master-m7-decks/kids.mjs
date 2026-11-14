// The kids' visual system for the Quiz Master M7 learning decks (Suneet, 14 Nov: "make them kids learning slides,
// beautify, remove emojis"). One drawn style for the whole module: flat vector, 5px navy outline, rounded joins, a
// warm palette. No emoji. Look-only things never get a card, pill, ring or tint; the only frame is a dashed
// "a real one goes here" placeholder. Code looks like the student's own editor.
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { PATH } from "./lib.mjs";

export const K = {
  cream: "#FFF6EA", sand: "#FCE9D2", sky: "#E3F0FF", mint: "#DDF4EE",
  ink: "#1B2340", body: "#46506B", muted: "#7C849A",
  coral: "#F2643D", sun: "#FFC145", teal: "#16A394", blue: "#3D7EF0", red: "#D9412E", green: "#1E9A58",
  paper: "#FFFDF8", line: "#1B2340",
};
export const F2 = {
  head: "'Bricolage Grotesque', 'Nunito', Verdana, sans-serif",
  body: "'Nunito', Verdana, sans-serif",
  mono: "'JetBrains Mono', Menlo, monospace",
  hand: "'Caveat', 'Comic Sans MS', cursive",
};
export const FACES2 = {
  bricolage: { family: "Bricolage Grotesque", href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&display=swap" },
  nunito: { family: "Nunito", href: "https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800&display=swap" },
  mono: { family: "JetBrains Mono", href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap" },
  hand: { family: "Caveat", href: "https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap" },
};

const SW = 5; // outline width for every icon
const svgWrap = (size, body, label) =>
  `<svg aria-label="${label}" width="${size}" height="${size}" viewBox="0 0 100 100" style="flex:none" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="${K.line}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

/** The drawn icon set. Each takes a pixel size. */
export const ICON = {
  laptop: (s = 160) => svgWrap(s, `<rect x="18" y="20" width="64" height="44" rx="6" fill="${K.blue}"/><rect x="25" y="27" width="50" height="30" rx="3" fill="${K.sky}" stroke-width="3"/><path d="M10 72 H90 L84 82 H16 Z" fill="${K.paper}"/><path d="M32 37 h14 M32 46 h24" stroke-width="4"/>`, "a laptop: your code"),
  chip: (s = 160) => svgWrap(s, `<path d="M30 12 v10 M50 12 v10 M70 12 v10 M30 78 v10 M50 78 v10 M70 78 v10 M12 30 h10 M12 50 h10 M12 70 h10 M78 30 h10 M78 50 h10 M78 70 h10"/><rect x="22" y="22" width="56" height="56" rx="10" fill="${K.coral}"/><rect x="35" y="35" width="30" height="30" rx="5" fill="${K.sun}" stroke-width="4"/>`, "a chip: the AI"),
  server: (s = 160) => svgWrap(s, `<rect x="20" y="16" width="60" height="22" rx="5" fill="${K.teal}"/><rect x="20" y="42" width="60" height="22" rx="5" fill="${K.teal}"/><rect x="20" y="68" width="60" height="18" rx="5" fill="${K.mint}"/><circle cx="32" cy="27" r="3" fill="${K.paper}" stroke-width="3"/><circle cx="32" cy="53" r="3" fill="${K.paper}" stroke-width="3"/><path d="M46 27 h22 M46 53 h22" stroke-width="4"/>`, "a server: an API"),
  plane: (s = 120) => svgWrap(s, `<path d="M10 48 L90 14 L66 86 L48 58 Z" fill="${K.paper}"/><path d="M48 58 L90 14" stroke-width="4"/><path d="M48 58 L50 78 L60 68" fill="${K.sand}" stroke-width="4"/>`, "a paper plane: a message going out"),
  data: (s = 120) => svgWrap(s, `<path d="M24 12 H64 L80 28 V88 H24 Z" fill="${K.paper}"/><path d="M64 12 V28 H80" stroke-width="4"/><path d="M34 44 h34 M34 58 h34 M34 72 h22" stroke-width="4"/>`, "a page of data: a response"),
  bubble: (s = 140, fill = K.paper) => svgWrap(s, `<path d="M14 22 Q14 12 24 12 H76 Q86 12 86 22 V58 Q86 68 76 68 H44 L26 86 L30 68 H24 Q14 68 14 58 Z" fill="${fill}"/><path d="M28 32 h44 M28 48 h30" stroke-width="4"/>`, "a speech bubble: a reply"),
  book: (s = 160) => svgWrap(s, `<path d="M50 24 Q34 14 12 18 V80 Q34 76 50 86 Q66 76 88 80 V18 Q66 14 50 24 Z" fill="${K.paper}"/><path d="M50 24 V86"/><path d="M22 34 q12 -2 20 3 M22 48 q12 -2 20 3 M58 37 q8 -5 20 -3 M58 51 q8 -5 20 -3" stroke-width="3.5"/>`, "an open textbook: a real source"),
  notebook: (s = 160) => svgWrap(s, `<rect x="22" y="12" width="60" height="78" rx="6" fill="${K.sun}"/><path d="M22 26 h-8 M22 42 h-8 M22 58 h-8 M22 74 h-8"/><rect x="34" y="26" width="38" height="16" rx="3" fill="${K.paper}" stroke-width="4"/>`, "a notebook: the Mistake Log"),
  bellLoud: (s = 140) => svgWrap(s, `<path d="M30 66 V44 Q30 24 50 24 Q70 24 70 44 V66 L78 74 H22 Z" fill="${K.red}"/><path d="M44 80 Q50 88 56 80"/><path d="M14 30 Q10 44 16 56 M86 30 Q90 44 84 56" stroke-width="4"/>`, "a ringing alarm: an error"),
  bellQuiet: (s = 140) => svgWrap(s, `<path d="M30 66 V44 Q30 24 50 24 Q70 24 70 44 V66 L78 74 H22 Z" fill="${K.mint}"/><path d="M44 80 Q50 88 56 80"/><path d="M14 14 L86 86" stroke="${K.paper}" stroke-width="13"/><path d="M14 14 L86 86" stroke-width="6"/>`, "a silenced alarm: no error went off"),
  sure: (s = 140) => svgWrap(s, `<path d="M14 22 Q14 12 24 12 H76 Q86 12 86 22 V58 Q86 68 76 68 H44 L26 86 L30 68 H24 Q14 68 14 58 Z" fill="${K.sun}"/><path d="M50 22 V44" stroke-width="10"/><circle cx="50" cy="56" r="3" fill="${K.line}" stroke-width="6"/>`, "a reply stated firmly: sounds sure"),
  megaphone: (s = 140) => svgWrap(s, `<path d="M18 40 H34 L72 18 V82 L34 60 H18 Z" fill="${K.sun}"/><path d="M34 60 L40 82 H50 L46 62" fill="${K.paper}" stroke-width="4"/><path d="M82 38 Q88 50 82 62" stroke-width="4"/>`, "a megaphone: sounding sure"),
  magnifier: (s = 140) => svgWrap(s, `<circle cx="42" cy="42" r="26" fill="${K.sky}"/><path d="M61 61 L86 86" stroke-width="10"/>`, "a magnifying glass: checking"),
  person: (s = 160, shirt = K.teal) => svgWrap(s, `<circle cx="50" cy="32" r="18" fill="${K.sand}"/><path d="M18 90 Q18 58 50 58 Q82 58 82 90 Z" fill="${shirt}"/>`, "a person"),
  tick: (s = 64, col = K.green) => svgWrap(s, `<path d="M18 52 L40 74 L84 26" stroke="${col}" stroke-width="12"/>`, "a tick"),
  cross: (s = 64, col = K.red) => svgWrap(s, `<path d="M24 24 L76 76 M76 24 L24 76" stroke="${col}" stroke-width="12"/>`, "a cross"),
  question: (s = 100) => svgWrap(s, `<path d="M36 34 Q36 18 52 18 Q68 18 68 33 Q68 44 55 50 Q50 53 50 62" stroke="${K.coral}" stroke-width="10"/><circle cx="50" cy="80" r="4" fill="${K.coral}" stroke="${K.coral}" stroke-width="6"/>`, "a question mark"),
  // Added for Lessons 5-7 (same style).
  wrench: (s = 160, fill = K.sun, ghost = false) => svgWrap(s, `<g transform="rotate(35 50 50)"><path d="M34 6 L43 24 H57 L66 6 Q80 16 76 34 Q72 46 58 48 V84 Q58 93 50 93 Q42 93 42 84 V48 Q28 46 24 34 Q20 16 34 6 Z" fill="${ghost ? "none" : fill}"${ghost ? ' stroke-dasharray="7 6" stroke="' + K.muted + '"' : ""}/></g>`, ghost ? "a tool that does not exist" : "a wrench: a tool"),
  trace: (s = 160) => svgWrap(s, `<rect x="14" y="10" width="72" height="80" rx="8" fill="${K.paper}"/><path d="M30 28 V70" stroke-width="4"/><circle cx="30" cy="28" r="7" fill="${K.coral}"/><circle cx="30" cy="49" r="7" fill="${K.sun}"/><circle cx="30" cy="70" r="7" fill="${K.teal}"/><path d="M45 28 h28 M45 49 h20 M45 70 h26" stroke-width="4"/>`, "a trace: each step the AI took, in order"),
  chain: (s = 160) => svgWrap(s, `<rect x="3" y="34" width="20" height="32" rx="6" fill="${K.coral}"/><rect x="40" y="34" width="20" height="32" rx="6" fill="${K.sun}"/><rect x="77" y="34" width="20" height="32" rx="6" fill="${K.teal}"/><path d="M27 50 H36 M64 50 H73" stroke-width="4"/><path d="M31 45 L36 50 L31 55 M68 45 L73 50 L68 55" stroke-width="4"/>`, "a chain: steps where each answer feeds the next"),
  noEntry: (s = 140) => svgWrap(s, `<circle cx="50" cy="50" r="36" fill="${K.red}"/><path d="M30 50 H70" stroke="${K.paper}" stroke-width="12"/>`, "a no-entry sign: refused"),
  branches: (s = 160) => svgWrap(s, `<circle cx="14" cy="50" r="7" fill="${K.coral}"/><path d="M20 47 L78 16 M20 49 L80 38 M20 51 L80 62 M20 53 L78 84" stroke-width="5"/><path d="M68 12 L80 15 L74 26 M70 33 L82 38 L72 46 M70 54 L82 62 L70 68 M68 88 L80 85 L74 74" stroke-width="4"/>`, "four ways it could go: it chooses"),
};

/** A drawn arrow (no text inside SVG). */
export const kArrow = (w = 140, col = K.ink) =>
  `<svg aria-label="arrow" width="${w}" height="44" viewBox="0 0 140 44" preserveAspectRatio="none" style="flex:none" xmlns="http://www.w3.org/2000/svg"><path d="M6 22 H122 M104 6 L126 22 L104 38" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0"/></svg>`;

/** A puzzle piece (Quiz Master is assembled piece by piece). state: done | today | later. */
export function puzzle(size, state) {
  const fill = state === "today" ? K.coral : state === "done" ? K.teal : "none";
  const stroke = state === "later" ? K.muted : K.line;
  return `<svg aria-label="a puzzle piece" width="${size}" height="${size}" viewBox="0 0 104 104" style="flex:none" xmlns="http://www.w3.org/2000/svg"><path d="M14 30 H38 Q36 14 50 14 Q64 14 62 30 H86 V48 Q100 46 100 60 Q100 74 86 72 V90 H14 Z" fill="${fill}" stroke="${stroke}" stroke-width="${state === "later" ? 4 : 5}" stroke-linejoin="round" ${state === "later" ? 'stroke-dasharray="8 7"' : ""}/></svg>`;
}

/** The ten pieces of Quiz Master as a row of puzzle pieces: done teal, today coral, later dashed outline. */
export function puzzlePath(today, { size = 88, label = 24 } = {}) {
  const cells = PATH.map((name, i) => {
    const n = i + 1, st = n === today ? "today" : n < today ? "done" : "later";
    const col = st === "today" ? K.coral : st === "done" ? K.ink : K.muted;
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">${puzzle(size, st)}<p style="font-family:${F2.head};font-size:${label + 6}px;font-weight:800;color:${col}">${n}</p><p style="font-size:${label}px;font-weight:${st === "today" ? 800 : 700};color:${col};text-align:center;line-height:1.15">${name}</p></div>`;
  }).join("\n");
  return `<div style="display:flex;flex-direction:row;gap:6px;width:100%">\n${cells}\n</div>`;
}

/** Code as it looks in the student's own editor (CodeMirror One Dark, CodeEditorPane.tsx:13). A flat window: no shadow. */
const OD = { bg: "#282C34", bar: "#21252B", fg: "#ABB2BF", gutter: "#5C6370", kw: "#C678DD", str: "#98C379", fn: "#61AFEF", num: "#D19A66", com: "#7F848E" };
export const ed = {
  k: (t) => `<span style="color:${OD.kw}">${t}</span>`, s: (t) => `<span style="color:${OD.str}">${t}</span>`,
  f: (t) => `<span style="color:${OD.fn}">${t}</span>`, n: (t) => `<span style="color:${OD.num}">${t}</span>`,
  c: (t) => `<span style="color:${OD.com}">${t}</span>`,
};
export function editor(lines, { file = "quiz_master.py", size = 34, width = 860 } = {}) {
  const rows = lines.map((l, i) => `<div style="display:flex;flex-direction:row;gap:28px"><p style="font-family:${F2.mono};font-size:${size}px;line-height:1.6;color:${OD.gutter};width:${Math.round(size * 0.9)}px;text-align:right">${i + 1}</p><p style="font-family:${F2.mono};font-size:${size}px;line-height:1.6;color:${OD.fg};white-space:pre">${l}</p></div>`).join("\n");
  return `<div style="width:${width}px;display:flex;flex-direction:column;background:${OD.bg};border-radius:14px;overflow:hidden">
<div style="display:flex;flex-direction:row;align-items:center;gap:12px;background:${OD.bar};padding:14px 24px"><div style="width:16px;height:16px;border-radius:8px;background:#E06C75"></div><div style="width:16px;height:16px;border-radius:8px;background:#E5C07B"></div><div style="width:16px;height:16px;border-radius:8px;background:#98C379"></div><p style="font-family:${F2.mono};font-size:24px;color:${OD.fg};padding-left:12px">${file}</p></div>
<div style="display:flex;flex-direction:column;padding:24px 32px">${rows}</div>
</div>`;
}

/** A dashed speech-bubble-shaped placeholder: "a real reply goes here" (the one allowed frame). */
export const bubbleSlot = (label, { w = 600, h = 150, size = 28 } = {}) =>
  `<div style="width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;border:4px dashed ${K.muted};border-radius:40px 40px 40px 8px;padding:20px 32px"><p style="font-size:${size}px;font-weight:700;color:${K.muted};text-align:center;line-height:1.3">${label}</p></div>`;

/** Pinned footer naming what the examples pass supplies. Needs bottom padding ≥ 150px on the slide. */
export const kFooter = (t) => `<p style="position:absolute;left:120px;bottom:48px;width:1680px;font-size:24px;font-weight:600;color:${K.muted}">Placeholder: ${t} Chosen in the examples pass.</p>`;
/** Small on-slide note that a picture is a teaching picture. */
export const kNote = (t = "A teaching picture, not a real AI result.") => `<p style="font-size:26px;font-weight:600;color:${K.muted}">${t}</p>`;

export const kSlide = (id, { bg = K.cream, pad = "96px 120px", gap = 32, extra = "" } = {}, inner, notes) =>
  `<section id="${id}" data-transition="fade" style="background:${bg};color:${K.ink};font-family:${F2.body};padding:${pad};display:flex;flex-direction:column;gap:${gap}px${extra ? ";" + extra : ""}">
${inner.trim()}
<aside>${notes.trim()}</aside>
</section>
`;
export const kTitle = (t, size = 76, col = K.ink) => `<h2 style="font-family:${F2.head};font-size:${size}px;font-weight:800;line-height:1.08;color:${col}">${t}</h2>`;
export const kEyebrow = (t, col = K.coral) => `<p style="font-family:${F2.head};font-size:30px;font-weight:700;color:${col};letter-spacing:1px">${t}</p>`;
export const kText = (t, { size = 44, weight = 600, color = K.body, align = "left", extra = "" } = {}) =>
  `<p style="font-size:${size}px;font-weight:${weight};line-height:1.32;color:${color};text-align:${align}${extra ? ";" + extra : ""}">${t}</p>`;
export const kLabel = (t, { size = 34, color = K.ink, weight = 800 } = {}) =>
  `<p style="font-family:${F2.head};font-size:${size}px;font-weight:${weight};color:${color};text-align:center;line-height:1.15">${t}</p>`;
/** An icon with a label under it, sitting bare. */
export const fig = (icon, label, sub = "", w = 280) =>
  `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:${w}px">${icon}${kLabel(label)}${sub ? `<p style="font-size:28px;font-weight:600;color:${K.muted};text-align:center;line-height:1.2">${sub}</p>` : ""}</div>`;

/** Like lib.writeDeck, with the kids' fonts. */
export function writeKidsDeck(dir, title, slides, sections) {
  const proj = join(dir, "project");
  rmSync(join(proj, "slides"), { recursive: true, force: true });
  mkdirSync(join(proj, "slides"), { recursive: true });
  for (const sl of slides) writeFileSync(join(proj, "slides", `${sl.id}.html`), sl.html);
  const deck = { v: 4, createdOnFiles: { v: 1, at: "2026-11-14T12:00:00Z" }, lists: "css", title, order: slides.map((x) => x.id), sections, faces: FACES2, designSystems: [] };
  writeFileSync(join(proj, "deck.json"), JSON.stringify(deck));
  console.log(`${title}: ${slides.length} slides`);
}

/**
 * A real notebook page, drawn: spiral holes, a red margin, ruled lines. Pinned to the slide at (left, top).
 * `lines` = [{ label, text }]: each entry is written in handwriting on its own ruled line. Things the student
 * writes or keeps are drawn as the object itself (Suneet, 14 Nov), never as form fields beside an icon.
 */
export function notebookPage({ left = 340, top = 230, w = 1240, h = 640, title = "Mistake Log", lines = [] } = {}) {
  const gap = 64, first = 190;
  const rules = Array.from({ length: Math.floor((h - first - 24) / gap) + 1 }, (_, i) => `<path d="M60 ${first + i * gap} H${w - 30}" stroke="#BFD3EE" stroke-width="2.5"/>`).join("");
  const holes = Array.from({ length: Math.floor((h - 60) / 70) }, (_, i) => `<circle cx="30" cy="${60 + i * 70}" r="11" fill="${K.cream}" stroke="${K.line}" stroke-width="4"/>`).join("");
  const svg = `<svg aria-label="a notebook page" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:${left}px;top:${top}px" xmlns="http://www.w3.org/2000/svg"><path d="M8 6 H${w - 8} V${h - 8} H8 Z" fill="${K.paper}" stroke="${K.line}" stroke-width="5" stroke-linejoin="round"/>${rules}<path d="M150 6 V${h - 8}" stroke="#F1A3A3" stroke-width="3"/>${holes}</svg>`;
  const head = `<p style="position:absolute;left:${left + 175}px;top:${top + 40}px;font-family:${F2.hand};font-size:64px;font-weight:700;color:${K.ink}">${title}</p>`;
  const entries = lines.map((l, i) => `<p style="position:absolute;left:${left + 175}px;top:${top + first + i * gap * 2 - 54}px;width:${w - 220}px;font-family:${F2.hand};font-size:46px;font-weight:500;line-height:1.1;color:${l.color ?? "#2A3F7A"}"><b style="color:${K.muted};font-weight:700">${l.label}</b>  ${l.text}</p>`).join("\n");
  return `${svg}\n${head}\n${entries}`;
}

// Icons added for Lessons 2-4 (same style: 5px outline, flat fills from K, viewBox 100, no text).
const cardBars = (opt = {}) => `<rect x="24" y="24" width="52" height="12" rx="3" fill="${K.sky}" stroke-width="3"/>` +
  (opt.noOptions
    ? `<rect x="24" y="46" width="24" height="12" rx="3" stroke-width="3" stroke-dasharray="5 4"/><rect x="52" y="46" width="24" height="12" rx="3" stroke-width="3" stroke-dasharray="5 4"/><rect x="24" y="62" width="24" height="12" rx="3" stroke-width="3" stroke-dasharray="5 4"/><rect x="52" y="62" width="24" height="12" rx="3" stroke-width="3" stroke-dasharray="5 4"/>`
    : `<rect x="24" y="46" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="52" y="46" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="24" y="62" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="52" y="62" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/>`);
Object.assign(ICON, {
  clock: (s = 160) => svgWrap(s, `<circle cx="50" cy="50" r="36" fill="${K.sky}"/><path d="M50 26 V50 L67 60"/><path d="M50 16 v5 M50 79 v5 M16 50 h5 M79 50 h5" stroke-width="4"/>`, "a clock: time"),
  calendar: (s = 160) => svgWrap(s, `<rect x="14" y="20" width="72" height="66" rx="8" fill="${K.paper}"/><path d="M14 38 H86" /><path d="M14 28 Q14 20 22 20 H78 Q86 20 86 28 V38 H14 Z" fill="${K.coral}"/><path d="M32 12 V28 M68 12 V28"/><rect x="24" y="48" width="12" height="10" rx="2" fill="${K.sun}" stroke-width="3"/><rect x="44" y="48" width="12" height="10" rx="2" fill="${K.sun}" stroke-width="3"/><rect x="64" y="48" width="12" height="10" rx="2" fill="${K.sun}" stroke-width="3"/><rect x="24" y="66" width="12" height="10" rx="2" stroke-width="3"/><rect x="44" y="66" width="12" height="10" rx="2" stroke-width="3"/><rect x="64" y="66" width="12" height="10" rx="2" stroke-width="3"/>`, "a calendar: every week"),
  quiz: (s = 160, ticked = true) => svgWrap(s, `<path d="M22 10 H66 L80 24 V90 H22 Z" fill="${K.paper}"/><path d="M66 10 V24 H80" stroke-width="4"/><path d="M32 30 h26" stroke-width="4"/><rect x="32" y="42" width="10" height="10" rx="2" stroke-width="4"/><path d="M50 47 h20" stroke-width="4"/><rect x="32" y="58" width="10" height="10" rx="2" stroke-width="4"/><path d="M50 63 h20" stroke-width="4"/><rect x="32" y="74" width="10" height="10" rx="2" stroke-width="4"/><path d="M50 79 h20" stroke-width="4"/>${ticked ? `<path d="M31 62 L36 68 L48 54" stroke="${K.green}" stroke-width="7"/>` : ""}`, "a quiz sheet"),
  stop: (s = 160) => svgWrap(s, `<path d="M34 12 H66 L88 34 V66 L66 88 H34 L12 66 V34 Z" fill="${K.red}"/><path d="M30 50 H70" stroke="${K.paper}" stroke-width="12"/>`, "a stop sign: it will not do this"),
  card: (s = 200, tick = true) => svgWrap(s, `<rect x="14" y="14" width="72" height="72" rx="8" fill="${K.paper}"/>${cardBars()}${tick ? `<path d="M26 68 L31 73 L38 65" stroke="${K.green}" stroke-width="4"/>` : ""}`, "a quiz card: a question, four options, one answer"),
  cardMissing: (s = 200) => svgWrap(s, `<rect x="14" y="14" width="72" height="72" rx="8" fill="${K.paper}"/>${cardBars({ noOptions: true })}`, "a quiz card with its options missing"),
  cardWrapped: (s = 200) => svgWrap(s, `<path d="M12 8 q7 -6 14 0 t14 0 t14 0 t14 0 t14 0" stroke="${K.coral}" stroke-width="4"/><path d="M12 94 q7 -6 14 0 t14 0 t14 0 t14 0 t14 0" stroke="${K.coral}" stroke-width="4"/><rect x="14" y="16" width="72" height="68" rx="8" fill="${K.paper}"/><rect x="24" y="24" width="52" height="11" rx="3" fill="${K.sky}" stroke-width="3"/><rect x="24" y="42" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="52" y="42" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="24" y="60" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="52" y="60" width="24" height="12" rx="3" fill="${K.mint}" stroke-width="3"/>`, "a quiz card with extra words around it"),
  cardOneBlock: (s = 200) => svgWrap(s, `<rect x="14" y="14" width="72" height="72" rx="8" fill="${K.paper}"/><rect x="24" y="24" width="52" height="12" rx="3" fill="${K.sky}" stroke-width="3"/><rect x="24" y="46" width="52" height="28" rx="3" fill="${K.sun}" stroke-width="3"/><path d="M30 55 h38 M30 65 h26" stroke-width="3"/>`, "a quiz card whose options came as one block of text"),
  cardStray: (s = 200) => svgWrap(s, `<rect x="14" y="10" width="72" height="62" rx="8" fill="${K.paper}"/><rect x="24" y="18" width="52" height="10" rx="3" fill="${K.sky}" stroke-width="3"/><rect x="24" y="34" width="24" height="10" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="52" y="34" width="24" height="10" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="24" y="50" width="24" height="10" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="52" y="50" width="24" height="10" rx="3" fill="${K.mint}" stroke-width="3"/><rect x="30" y="80" width="40" height="12" rx="3" fill="${K.sun}" stroke-width="3"/><path d="M50 72 V80" stroke-dasharray="3 4" stroke-width="3"/><path d="M74 78 L88 94 M88 78 L74 94" stroke="${K.red}" stroke-width="7"/>`, "a quiz card whose answer is not one of the options"),
  bug: (s = 160) => svgWrap(s, `<path d="M44 20 L38 8 M56 20 L62 8 M30 48 L14 40 M30 62 L12 64 M32 76 L18 88 M70 48 L86 40 M70 62 L88 64 M68 76 L82 88"/><ellipse cx="50" cy="60" rx="20" ry="26" fill="${K.red}"/><circle cx="50" cy="30" r="11" fill="${K.red}"/><path d="M50 40 V84" stroke-width="3"/>`, "a bug: a mistake in the code"),
  dial: (s = 160, angle = 0, col = K.ink) => svgWrap(s, `<circle cx="50" cy="50" r="34" fill="${K.paper}"/><path d="M50 12 v7 M12 50 h7 M88 50 h-7 M23 23 l5 5 M77 23 l-5 5" stroke-width="4"/><path d="M50 50 V24" stroke="${col}" stroke-width="8" transform="rotate(${angle} 50 50)"/><circle cx="50" cy="50" r="7" fill="${col}" stroke-width="3"/>`, "a dial: one setting"),
  lock: (s = 160) => svgWrap(s, `<path d="M34 46 V32 Q34 14 50 14 Q66 14 66 32 V46"/><rect x="22" y="44" width="56" height="44" rx="9" fill="${K.sun}"/><circle cx="50" cy="63" r="6" fill="${K.line}" stroke-width="3"/><path d="M50 68 V78" stroke-width="6"/>`, "a lock: held until a person says OK"),
});

// Icons added for Lessons 8-10 (same style: 5px outline, flat fills from K, viewBox 100, no text).
Object.assign(ICON, {
  envelope: (s = 160) => svgWrap(s, `<rect x="12" y="24" width="76" height="54" rx="7" fill="${K.paper}"/><path d="M12 30 L50 58 L88 30" fill="${K.sun}"/>`, "an envelope: sent to people"),
  undo: (s = 160) => svgWrap(s, `<path d="M32 40 H60 Q80 40 80 60 Q80 80 60 80 H34" stroke-width="15"/><path d="M32 40 H60 Q80 40 80 60 Q80 80 60 80 H34" stroke="${K.teal}" stroke-width="7"/><path d="M46 20 L26 40 L46 60" stroke-width="15"/><path d="M46 20 L26 40 L46 60" stroke="${K.teal}" stroke-width="7"/>`, "an undo arrow: can be taken back"),
  hammer: (s = 160) => svgWrap(s, `<g transform="rotate(45 50 50)"><rect x="43" y="36" width="14" height="56" rx="5" fill="${K.sand}"/><rect x="22" y="12" width="56" height="30" rx="7" fill="${K.coral}"/></g>`, "a hammer: a break attempt"),
  shield: (s = 160) => svgWrap(s, `<path d="M50 10 L84 22 V50 Q84 76 50 90 Q16 76 16 50 V22 Z" fill="${K.teal}"/><path d="M34 50 L46 62 L68 38" stroke="${K.paper}" stroke-width="9"/>`, "a shield: a check that holds"),
  list: (s = 160) => svgWrap(s, `<rect x="16" y="10" width="68" height="80" rx="8" fill="${K.paper}"/><path d="M26 30 L32 36 L42 24 M26 52 L32 58 L42 46 M26 74 L32 80 L42 68" stroke="${K.teal}" stroke-width="6"/><path d="M52 30 h20 M52 52 h20 M52 74 h20" stroke-width="4"/>`, "a checklist: the safe list"),
  okStamp: (s = 160) => svgWrap(s, `<circle cx="50" cy="50" r="38" fill="${K.coral}"/><circle cx="50" cy="50" r="30" stroke="${K.paper}" stroke-width="3"/><path d="M32 52 L45 65 L70 36" stroke="${K.paper}" stroke-width="10"/>`, "an approval stamp: a person's OK"),
  folder: (s = 160) => svgWrap(s, `<path d="M10 28 Q10 20 18 20 H38 L46 30 H82 Q90 30 90 38 V76 Q90 84 82 84 H18 Q10 84 10 76 Z" fill="${K.sun}"/><path d="M10 44 H90"/>`, "a folder: the portfolio"),
  eye: (s = 160) => svgWrap(s, `<path d="M8 50 Q50 12 92 50 Q50 88 8 50 Z" fill="${K.paper}"/><circle cx="50" cy="50" r="17" fill="${K.blue}"/><circle cx="50" cy="50" r="6" fill="${K.line}" stroke-width="3"/>`, "an eye: watching"),
  keyboardOff: (s = 160) => svgWrap(s, `<rect x="8" y="30" width="84" height="44" rx="8" fill="${K.paper}"/><path d="M22 42 h6 M36 42 h6 M50 42 h6 M64 42 h6 M78 42 h6 M22 54 h6 M36 54 h6 M50 54 h6 M64 54 h6 M78 54 h6 M30 65 H70" stroke-width="4"/><path d="M12 12 L88 88" stroke="${K.cream}" stroke-width="14"/><path d="M12 12 L88 88" stroke-width="6"/>`, "a crossed-out keyboard: hands off"),
  braces: (s = 160) => svgWrap(s, `<path d="M40 14 Q26 14 26 28 V40 Q26 50 14 50 Q26 50 26 60 V72 Q26 86 40 86 M60 14 Q74 14 74 28 V40 Q74 50 86 50 Q74 50 74 60 V72 Q74 86 60 86" stroke-width="8"/>`, "curly braces: a shape"),
  pause: (s = 160) => svgWrap(s, `<circle cx="50" cy="50" r="38" fill="${K.sky}"/><path d="M40 34 V66 M60 34 V66" stroke-width="10"/>`, "a pause symbol: they stopped"),
  cursor: (s = 160) => svgWrap(s, `<path d="M26 12 L26 76 L42 62 L54 88 L66 82 L54 58 L76 56 Z" fill="${K.paper}"/>`, "a mouse pointer: a click"),
});

// One icon, one meaning: the notebook is ONLY the Mistake Log. A guess or idea is a thought cloud; the prompt
// recipe is a recipe card.
Object.assign(ICON, {
  thought: (s = 160) => svgWrap(s, `<path d="M28 62 Q12 62 12 48 Q12 36 25 34 Q26 18 44 18 Q56 12 66 22 Q86 20 88 40 Q96 54 82 62 Z" fill="${K.paper}"/><circle cx="26" cy="76" r="6" fill="${K.paper}"/><circle cx="14" cy="88" r="3.5" fill="${K.paper}" stroke-width="4"/>`, "a thought: a guess or an idea"),
  recipe: (s = 160) => svgWrap(s, `<rect x="14" y="16" width="72" height="68" rx="6" fill="${K.paper}"/><path d="M14 32 H86" stroke-width="4"/><circle cx="28" cy="48" r="3" fill="${K.coral}" stroke="${K.coral}" stroke-width="4"/><circle cx="28" cy="62" r="3" fill="${K.coral}" stroke="${K.coral}" stroke-width="4"/><circle cx="28" cy="76" r="3" fill="${K.coral}" stroke="${K.coral}" stroke-width="4"/><path d="M40 48 h34 M40 62 h28 M40 76 h22" stroke-width="4"/>`, "a recipe card: the prompt and its prompt rules"),
});

// ── G1-5 critique fixes (14 Nov): one icon, one meaning. The dictionary is in BRIEF.md "Icon dictionary". ──
Object.assign(ICON, {
  // A person's OK: a hand-signed coral "OK" with an underline. No box, no tick (a box with a tick read as a checkbox).
  okStamp: (s = 160) => svgWrap(s, `<ellipse cx="32" cy="44" rx="16" ry="20" stroke="${K.coral}" stroke-width="8"/><path d="M58 22 V66 M84 24 L60 46 L86 68" stroke="${K.coral}" stroke-width="8"/><path d="M10 82 Q40 72 60 80 T92 76" stroke-width="5"/>`, "a hand-signed OK: a person's OK"),
  // They paused: an hourglass (the pause disc read as a media button).
  pause: (s = 160) => svgWrap(s, `<path d="M28 12 H72 M28 88 H72"/><path d="M32 12 Q32 40 50 50 Q32 60 32 88 H68 Q68 60 50 50 Q68 40 68 12 Z" fill="${K.paper}"/><path d="M40 80 Q50 66 60 80 Z" fill="${K.sun}" stroke-width="3"/><path d="M41 24 H59 Q56 36 50 42 Q44 36 41 24 Z" fill="${K.sun}" stroke-width="3"/>`, "an hourglass: they paused"),
  // What the AI learned before: a deep stack of pages (never "pages sent to the AI").
  stack: (s = 160) => svgWrap(s, `<path d="M30 70 H80 V84 H30 Z" fill="${K.sand}"/><path d="M24 56 H74 V70 H24 Z" fill="${K.paper}"/><path d="M18 42 H68 V56 H18 Z" fill="${K.sand}"/><path d="M12 28 H62 V42 H12 Z" fill="${K.paper}"/><path d="M20 35 h30 M26 49 h30 M32 63 h30 M38 77 h30" stroke-width="3"/>`, "a stack of pages: what it learned before"),
  // A tool's description: a luggage tag.
  tag: (s = 160) => svgWrap(s, `<path d="M38 14 H86 V86 H38 L14 50 Z" fill="${K.paper}"/><circle cx="32" cy="50" r="6" fill="${K.cream}"/><path d="M50 36 h26 M50 50 h26 M50 64 h18" stroke-width="4"/>`, "a tag: a tool's description"),
});
ICON.hourglass = ICON.pause;

// Added for Lessons 8-10: the small form of filePage (the needs file, the safe list, the about): a page with a folded corner.
if (!ICON.file) Object.assign(ICON, {
  file: (s = 160) => svgWrap(s, `<path d="M20 10 H62 L82 30 V90 H20 Z" fill="${K.paper}"/><path d="M62 10 V30 H82" fill="${K.sand}" stroke-width="4"/><path d="M30 42 h40 M30 56 h40 M30 70 h26" stroke-width="4"/><path d="M30 30 h16" stroke="${K.coral}" stroke-width="6"/>`, "a named file"),
});

/** A named file, drawn: folded corner, its name at the top, lines handwritten. Used for needs.json and the about. */
export function filePage({ left = 300, top = 220, w = 1100, h = 620, name = "needs.json", lines = [], size = 44 } = {}) {
  const svg = `<svg aria-label="a file named ${name}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:${left}px;top:${top}px" xmlns="http://www.w3.org/2000/svg"><path d="M6 6 H${w - 96} L${w - 6} 96 V${h - 6} H6 Z" fill="${K.paper}" stroke="${K.line}" stroke-width="5" stroke-linejoin="round"/><path d="M${w - 96} 6 V96 H${w - 6}" fill="${K.sand}" stroke="${K.line}" stroke-width="5" stroke-linejoin="round"/><path d="M6 96 H${w - 120}" stroke="${K.sand}" stroke-width="4"/></svg>`;
  const head = `<p style="position:absolute;left:${left + 40}px;top:${top + 26}px;font-family:${F2.mono};font-size:40px;font-weight:600;color:${K.ink}">${name}</p>`;
  const rows = lines.map((l, i) => `<p style="position:absolute;left:${left + 48}px;top:${top + 130 + i * Math.round(size * 1.5)}px;width:${w - 110}px;font-family:${F2.hand};font-size:${size}px;font-weight:500;line-height:1.1;color:${l.color ?? "#2A3F7A"}"><b style="color:${K.muted};font-weight:700">${l.label ?? ""}</b> ${l.text}</p>`).join("\n");
  return `${svg}\n${head}\n${rows}`;
}

/** The prompt, drawn as a recipe card: a coral header band, then the job and each prompt rule handwritten. */
export function recipeCard({ left = 300, top = 220, w = 1100, h = 560, title = "My prompt", lines = [], size = 42 } = {}) {
  const svg = `<svg aria-label="a recipe card: the prompt" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:${left}px;top:${top}px" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="18" fill="${K.paper}" stroke="${K.line}" stroke-width="5"/><path d="M8 24 Q8 8 24 8 H${w - 24} Q${w - 8} 8 ${w - 8} 24 V94 H8 Z" fill="${K.coral}"/><path d="M6 96 H${w - 6}" stroke="${K.line}" stroke-width="4"/></svg>`;
  const head = `<p style="position:absolute;left:${left + 40}px;top:${top + 22}px;font-family:${F2.head};font-size:44px;font-weight:800;color:${K.paper}">${title}</p>`;
  const rows = lines.map((l, i) => `<p style="position:absolute;left:${left + 48}px;top:${top + 126 + i * Math.round(size * 1.6)}px;width:${w - 110}px;font-family:${F2.hand};font-size:${size}px;font-weight:500;line-height:1.1;color:${l.color ?? "#2A3F7A"}"><b style="color:${K.muted};font-weight:700">${l.label ?? ""}</b> ${l.text}</p>`).join("\n");
  return `${svg}\n${head}\n${rows}`;
}
