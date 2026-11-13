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
