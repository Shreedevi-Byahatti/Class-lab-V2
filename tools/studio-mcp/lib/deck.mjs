// Learning decks: one folder per lesson, the same format as the benchmark decks
// (docs/ai-studio/g1-2/teach-the-machine-decks/BRIEF.md, "Format"), so they also open as claude.ai slides.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { join, relative } from "node:path";
import { BENCHMARK_DECKS, SLIDE_ID, inside, lessonKey, moduleDir } from "./paths.mjs";
import { bandOf } from "./curriculum.mjs";

export const deckDir = (moduleId, lesson) => join(moduleDir(moduleId), "decks", lessonKey(lesson));
const projectDir = (moduleId, lesson) => join(deckDir(moduleId, lesson), "project");
const slidesDir = (moduleId, lesson) => join(projectDir(moduleId, lesson), "slides");

/** Words a slide may not show a Grades 1-2 child (deck BRIEF, "Words"; LESSON-RULES section 7). The notes may use them.
 *  Older bands (JC, SC) keep only the last two rows: they are taught words like "data" and "model" on purpose. */
export const BANNED = [
  [/\blearners?\b/i, "learner"], [/\bmodels?\b/i, "model"], [/\btrain(ed|ing|s)?\b/i, "train"], [/\bdata\b/i, "data"],
  [/\blabels?\b/i, "label"], [/\bclassifiers?\b/i, "classifier"], [/\bconfidence\b/i, "confidence"], [/\balgorithms?\b/i, "algorithm"],
  [/\bmatched\b/i, "matched"], [/\bevidence\b/i, "evidence"], [/\bversions?\b/i, "version (say before / after)"],
  [/\bthe AI (thinks|knows|understands|wants|feels|likes)\b/i, "the AI thinks / knows / understands / wants"],
  [/\bClassLab\b/, "ClassLab (never on a child's screen)"],
];
export const UK_WORDS = [[/\bcolour/i, "color"], [/\bfavourite/i, "favorite"], [/\bcentre\b/i, "center"], [/\brecognis/i, "recogniz-"], [/\borganis/i, "organiz-"], [/\bbehaviour/i, "behavior"], [/\bpractis(e|ed|es|ing)\b/i, "practice / practiced"], [/\blearnt\b/i, "learned"], [/\bgrey\b/i, "gray"], [/\bfavour/i, "favor"], [/\bneighbour/i, "neighbor"], [/\bmetres?\b/i, "meter"]];

// Slide text, one line per block element, so a heading and the line under it are not read as one sentence.
const lines = (html) => html.replace(/<aside>[\s\S]*?<\/aside>/, "\n").replace(/<svg[\s\S]*?<\/svg>/g, "\n")
  .replace(/<\/?(h[1-6]|p|li|div|section|ul|ol|br)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, " ")
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const text = (html) => lines(html).join(" ");
const notesOf = (html) => (html.match(/<aside>([\s\S]*?)<\/aside>/) ?? [, ""])[1].trim();

/** What a slide is for, declared on the section as data-kind="...". The rules differ: a teaching slide carries the
 *  learning itself (term, short definition, example, figure, bold key words: LESSON-RULES section 3); a check slide
 *  carries the question and the act; the frame slides (cover, today, bridge, recap, next) stay light. */
export const KINDS = ["cover", "today", "bridge", "teach", "check", "recap", "next"];
export const NOTES_MAX = 700;

/** Check one slide. errors block the write; warnings are reported. */
export function validateSlide(id, html, { band = "LC" } = {}) {
  const errors = [], warnings = [];
  if (!SLIDE_ID.test(id)) errors.push(`slide id "${id}" must be lowercase letters, digits and dashes`);
  const t = html.trim();
  const open = t.match(/^<section\s+id="([^"]+)"[^>]*>/);
  if (!open) errors.push("the file must start with <section id=\"...\">, with nothing before it");
  else if (open[1] !== id) errors.push(`<section id="${open[1]}"> does not match the slide id "${id}"`);
  if (!t.endsWith("</section>")) errors.push("the file must end with </section>, with nothing after it");
  if ((t.match(/<section[\s>]/g) ?? []).length !== 1) errors.push("exactly one <section> per slide");
  if (!/<aside>[\s\S]*?<\/aside>\s*<\/section>$/.test(t)) errors.push("the teacher notes <aside> must be the last child of the section");
  const kind = (t.match(/^<section\s[^>]*\bdata-kind="([^"]*)"/) ?? [, ""])[1];
  if (!KINDS.includes(kind)) errors.push(`the section needs data-kind, one of: ${KINDS.join(", ")} (got "${kind}")`);
  // The notes hold the teacher's moves, not the teaching (Suneet, 2026-12-05): the teacher teaches from the slide.
  const notes = notesOf(t);
  if (notes && !/^KEY:/.test(notes)) errors.push("the notes must start with \"KEY: ...\" (the one thing to land, readable in 8 seconds)");
  if (/(^|\n)\s*SAY\b/.test(notes)) errors.push("no SAY lines in the notes: what the teacher says to teach the idea goes ON the slide, so the teacher can read it from there. The notes keep ASK, DO, WATCH FOR, STRETCH, MINUTES");
  if (notes.length > NOTES_MAX) errors.push(`notes are ${notes.length} characters; the limit is ${NOTES_MAX}. Move the explanation onto the slide; keep only the teacher's moves`);
  const key = (notes.match(/^KEY:\s*(.*)$/m) ?? [, ""])[1];
  if (key.split(/\s+/).length > 20) warnings.push(`the KEY line has ${key.split(/\s+/).length} words; keep it to 20`);
  for (const [re, why] of [[/<style[\s>]/i, "<style>"], [/\sclass=/i, "class="], [/<script/i, "<script>"], [/margin\s*:/i, "margin"], [/\bz-index\s*:/i, "z-index"], [/var\(/i, "var()"], [/:\s*[\d.]+em\b/i, "em units"]]) if (re.test(t)) errors.push(`${why} is not allowed (inline px styles only)`);
  if (/—/.test(t)) errors.push("em dash found: use a comma, colon or full stop");
  const small = [...t.matchAll(/font-size:\s*(\d+)px/g)].map((m) => +m[1]).filter((n) => n < 24);
  if (small.length) errors.push(`font sizes under 24px: ${[...new Set(small)].join(", ")}px`);
  const tags = (t.match(/<[a-z][a-z0-9-]*[\s>]/gi) ?? []).length;
  if (tags > 200) errors.push(`${tags} elements; the limit is 200`);
  for (const m of t.matchAll(/<img[^>]+src="([^"]+)"/g)) if (!m[1].startsWith("/_blob/")) errors.push(`image ${m[1]}: only /_blob/ pictures render in the slides format`);
  for (const svg of t.match(/<svg[\s\S]*?<\/svg>/g) ?? []) if (/<text[\s>]/.test(svg)) errors.push("<text> inside <svg> does not render: put labels in a <p> outside the svg");
  for (const m of t.matchAll(/<x-icon\s+name="([^"]*)"/g)) if (!(m[1] in ICONS)) errors.push(`x-icon "${m[1]}" is not one of the known icons`);
  const shown = text(t);
  for (const [re, word] of band === "LC" ? BANNED : BANNED.slice(-2)) if (re.test(shown)) errors.push(`banned word on the slide: ${word}`);
  for (const [re, us] of UK_WORDS) if (re.test(shown) || re.test(notes)) warnings.push(`UK spelling: use ${us} (US English on slides and in notes)`);
  // Never name another module's lesson or project on a slide (Suneet, 2026-12-08): a child may not have taken it.
  const modId = shown.match(/\b(?:SAFE|CT|AI|DATA|PY|CAP|SCI|SPC|PROD)\d{2}\b/);
  if (modId) errors.push(`the slide names a module (${modId[0]}): a child may not have taken it. Say the idea in general words`);
  if (/\b(?:your|the|our) maze\b|\bin the last module\b|\bremember (?:your|the) (?:maze|project|comic|game)\b/i.test(shown)) errors.push("the slide names a lesson or project from another module (for example the maze): a child may not have taken it. Say it in general words, like \"a computer does exactly what it is told: you click, it does that\"");
  // No he or she for a teacher, child or parent (Suneet, 2026-12-08: N01 said "does it fool her picture AI?")
  const pronoun = shown.match(/\b(?:she|he|her|hers|his|him)\b/i);
  if (pronoun) errors.push(`"${pronoun[0]}" on the slide: never he or she for a teacher, child or parent. Say "your teacher", "your teacher's picture AI"`);
  const said = lines(t).filter((l) => !/^Placeholder:/.test(l));
  const long = said.flatMap((l) => l.split(/(?<=[.!?])\s+/)).filter((s) => s.split(/\s+/).length > 14);
  if (long.length) warnings.push(`long sentence on the slide (a 6-year-old follows about 10 words): "${long[0].slice(0, 80)}"`);
  const words = said.join(" ").split(/\s+/).filter(Boolean).length;
  const visual = /<svg|<img|x-shape|x-icon/.test(t);
  if (kind === "teach") {
    if (words < 30) errors.push(`a teaching slide with ${words} words is too thin: show the term, a short definition and one example, in short lines the teacher can read aloud`);
    if (!/<b>/.test(t)) errors.push("a teaching slide bolds every key term (<b>)");
    if (!visual) errors.push("a teaching slide carries a figure (svg, drawing or shape) that shows the example");
  }
  if (kind === "check" && words < 15) errors.push(`a check slide with ${words} words is too thin: the question, the act and the options are all on the slide`);
  if (!visual && !/border-radius/.test(t)) warnings.push("no visual on this slide (svg, img, shape, card)");
  if (words > 90) warnings.push(`${words} words: too much for one slide, split the idea across two`);
  const noteWords = notes.split(/\s+/).filter(Boolean).length;
  if (["teach", "check"].includes(kind) && noteWords > Math.max(3 * words, 60)) warnings.push(`the notes (${noteWords} words) are more than three times the slide (${words}): the learning may still be in the notes`);
  // "MINUTES: 2.", "MINUTES: 1.5." and "MINUTES: about 3." all count (a sentence's full stop is not part of the number).
  const minutes = Number((notes.match(/MINUTES:\s*(?:about\s+)?(\d+(?:\.\d+)?)/i) ?? [, 0])[1]) || 0;
  return { kind, errors, warnings, words, noteWords, minutes, placeholder: /Placeholder:/.test(t) };
}

export function writeSlide(moduleId, lesson, id, html) {
  const v = validateSlide(id, html, { band: bandOf(moduleId) });
  if (v.errors.length) return { written: false, ...v };
  const dir = slidesDir(moduleId, lesson);
  mkdirSync(dir, { recursive: true });
  writeFileSync(inside(dir, `${id}.html`), html.trim() + "\n");
  return { written: true, path: relative(moduleDir(moduleId), join(dir, `${id}.html`)), ...v };
}

/** Write several slides in one call: far fewer round trips than one call per slide. Each is checked on its own. */
export function writeSlides(moduleId, lesson, slides) {
  if (!Array.isArray(slides) || !slides.length) throw new Error("slides: a list of {id, html}");
  const results = slides.map(({ id, html }) => ({ id, ...writeSlide(moduleId, lesson, id, String(html ?? "")) }));
  return { written: results.filter((r) => r.written).map((r) => r.id), refused: results.filter((r) => !r.written).map(({ id, errors }) => ({ id, errors })), warnings: results.flatMap((r) => r.warnings.map((w) => `${r.id}: ${w}`)) };
}

export function removeSlide(moduleId, lesson, id) {
  if (!SLIDE_ID.test(id)) throw new Error(`bad slide id ${id}`);
  const p = inside(slidesDir(moduleId, lesson), `${id}.html`);
  if (!existsSync(p)) return { removed: false };
  unlinkSync(p);
  return { removed: true };
}

/** deck.json: the benchmark's own shape (fonts, version), with this deck's title, order and sections. */
export function setDeck(moduleId, lesson, title, order, sections) {
  const template = JSON.parse(readFileSync(join(BENCHMARK_DECKS, "lesson-01/project/deck.json"), "utf8"));
  if (!Array.isArray(order) || !order.length) throw new Error("order must list the slide ids, in order");
  for (const id of order) if (!SLIDE_ID.test(id)) throw new Error(`bad slide id in order: ${id}`);
  const deck = { ...template, title: String(title), order, sections: sections ?? { s1: { description: "The whole lesson.", start: order[0] } } };
  mkdirSync(projectDir(moduleId, lesson), { recursive: true });
  writeFileSync(join(projectDir(moduleId, lesson), "deck.json"), JSON.stringify(deck) + "\n");
  return { written: true, slides: order.length };
}

export function readDeck(moduleId, lesson) {
  const p = join(projectDir(moduleId, lesson), "deck.json");
  const deck = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
  const dir = slidesDir(moduleId, lesson);
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)) : [];
  return { deck, files };
}

/** The whole-deck check: every slide, the order, and the shape the brief asks for. */
export function checkDeck(moduleId, lesson) {
  const { deck, files } = readDeck(moduleId, lesson);
  const errors = [], warnings = [], slides = [];
  if (!deck) errors.push("no deck.json yet: call studio_set_deck with the title, order and sections");
  const order = deck?.order ?? [];
  for (const id of order) if (!files.includes(id)) errors.push(`order lists "${id}", but there is no slides/${id}.html`);
  for (const f of files) if (!order.includes(f)) warnings.push(`slides/${f}.html is not in the order (remove it or add it)`);
  if (new Set(order).size !== order.length) errors.push("the order repeats a slide");
  for (const s of Object.values(deck?.sections ?? {})) if (!order.includes(s.start)) errors.push(`a section starts at "${s.start}", which is not in the order`);
  if (order.length && (order.length < 14 || order.length > 19)) warnings.push(`${order.length} slides; the brief asks for about 14-19`);
  for (const need of ["cover", "today", "learned", "next"]) if (order.length && !order.includes(need)) warnings.push(`no "${need}" slide (the brief's shape: cover, today, bridge, teaching and checks, learned, next)`);
  let placeholders = 0, slideWords = 0, notesWords = 0, talkMinutes = 0;
  for (const id of order.filter((x) => files.includes(x))) {
    const v = validateSlide(id, readFileSync(join(slidesDir(moduleId, lesson), `${id}.html`), "utf8"), { band: bandOf(moduleId) });
    if (v.placeholder) placeholders++;
    slideWords += v.words; notesWords += v.noteWords; talkMinutes += v.minutes;
    slides.push({ id, words: v.words, errors: v.errors, warnings: v.warnings });
    for (const e of v.errors) errors.push(`${id}: ${e}`);
    for (const w of v.warnings) warnings.push(`${id}: ${w}`);
  }
  if (slideWords && notesWords > 2 * slideWords) warnings.push(`the notes hold ${notesWords} words against ${slideWords} on the slides: move the teaching onto the slides`);
  // Teacher talk = the MINUTES lines summed. No budget is enforced until Suneet sets one (EVALS.md F2).
  return { ok: errors.length === 0, slides: order.length, placeholders, slideWords, notesWords, talkMinutes: Math.round(talkMinutes * 10) / 10, errors, warnings };
}

const ICONS = { Search: "🔍", Star: "⭐", Chat: "💬", Check: "✔️", CheckCircle: "✅", Users: "👥", Lightbulb: "💡", Lock: "🔒", Warning: "⚠️", Home: "🏠", Book: "📖", ThumbsUp: "👍", Tool: "🛠️", Wrench: "🔧", Clock: "⏰", Play: "▶️", Globe: "🌍", Key: "🔑", Verified: "✅", Trust: "🤝", Activity: "📈", Chart: "📊", Code: "💻", Cloud: "☁️", Database: "🗄️", GraduationCap: "🎓", Lightning: "⚡", Link: "🔗", PaperPlane: "✉️", Settings: "⚙️" };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** index.html: every slide on one page at 1920x1080, scaled, notes underneath (the benchmark's build-viewer). */
export function buildViewer(moduleId, lesson) {
  const { deck } = readDeck(moduleId, lesson);
  if (!deck) throw new Error("no deck.json yet");
  const dir = deckDir(moduleId, lesson);
  const assets = relative(dir, join(BENCHMARK_DECKS, "assets"));
  const fonts = Object.values(deck.faces ?? {}).map((f) => f.href && `<link rel="stylesheet" href="${f.href}">`).filter(Boolean).join("\n");
  const body = deck.order.map((id, i) => {
    const file = join(slidesDir(moduleId, lesson), `${id}.html`);
    if (!existsSync(file)) return `<p class="missing">Missing slide: ${id}</p>`;
    let html = readFileSync(file, "utf8");
    const notes = notesOf(html);
    html = html.replace(/<aside>[\s\S]*?<\/aside>/, "")
      .replace(/\/_blob\/c2c1a47548e50470938e4c045223c231/g, `${assets}/concy-wave.webp`)
      .replace(/\/_blob\/67062e1de6c1ab9f2894b7bf34183f4d/g, `${assets}/labchat-tabs.png`)
      .replace(/<x-icon name="(\w+)" style="([^"]*)"><\/x-icon>/g, (_, n, st) => { const w = (st.match(/width:(\d+)px/) ?? [, "80"])[1]; return `<span style="${st};display:inline-flex;align-items:center;justify-content:center;font-size:${Math.round(w * 0.8)}px;line-height:1">${ICONS[n] ?? "●"}</span>`; })
      .replace(/<x-shape kind="arrow-(right|up)" style="([^"]*)"><\/x-shape>/g, (_, d, st) => { const color = (st.match(/background:(#[0-9A-Fa-f]+)/) ?? [, "#E8731A"])[1]; const svg = d === "up" ? `viewBox="0 0 50 100" preserveAspectRatio="none"><path d="M15 100 V40 H0 L25 0 L50 40 H35 V100 Z" fill="${color}"/>` : `viewBox="0 0 100 50" preserveAspectRatio="none"><path d="M0 15 H60 V0 L100 25 L60 50 V35 H0 Z" fill="${color}"/>`; return `<svg style="${st.replace(/background:[^;]+;?/, "")};flex:none" ${svg}</svg>`; });
    return `<div class="slide-box"><div class="num">${i + 1} · ${id}</div><div class="frame"><div class="scaler">${html}</div></div><div class="notes">${esc(notes)}</div></div>`;
  }).join("\n");
  const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(deck.title)}</title>
${fonts}
<style>body{margin:0;background:#E9E5DD;font-family:system-ui,sans-serif;color:#1E2A44}header{padding:24px 32px}header h1{margin:0;font-size:28px}header p{margin:6px 0 0;color:#555}.slide-box{max-width:1280px;margin:0 auto 40px;padding:0 16px}.num{font-size:13px;color:#666;margin:0 0 6px}.frame{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.15);background:#fff}.scaler{position:absolute;top:0;left:0;width:1920px;height:1080px;transform-origin:top left}.scaler section{position:absolute;inset:0;width:1920px;height:1080px;box-sizing:border-box}.scaler section *{margin:0;box-sizing:border-box}.notes{white-space:pre-wrap;font-size:14px;line-height:1.5;background:#FFFDF8;border:1px solid #D8CCB6;border-top:none;border-radius:0 0 10px 10px;padding:12px 16px}.missing{color:#b00;max-width:1280px;margin:0 auto 40px}</style></head><body>
<header><h1>${esc(deck.title)}</h1><p>${deck.order.length} slides. Teacher notes are under each slide.</p></header>
${body}
<script>function fit(){document.querySelectorAll('.frame').forEach(f=>{f.firstElementChild.style.transform='scale('+(f.clientWidth/1920)+')'})}addEventListener('resize',fit);fit();</script></body></html>`;
  writeFileSync(join(dir, "index.html"), page);
  return { viewer: relative(moduleDir(moduleId), join(dir, "index.html")), slides: deck.order.length };
}

/** A benchmark deck as an outline (id, eyebrow, title, KEY line), or one full slide. */
export function benchmarkDeck(lesson, slide) {
  const n = Number(String(lesson).replace(/\D/g, ""));
  if (!(n >= 1 && n <= 10)) throw new Error("benchmark decks are lesson 1..10");
  const dir = join(BENCHMARK_DECKS, `lesson-${String(n).padStart(2, "0")}`, "project");
  const deck = JSON.parse(readFileSync(join(dir, "deck.json"), "utf8"));
  if (slide) {
    if (!SLIDE_ID.test(slide)) throw new Error("bad slide id");
    return { lesson: n, id: slide, html: readFileSync(inside(join(dir, "slides"), `${slide}.html`), "utf8") };
  }
  const outline = deck.order.map((id) => {
    const h = readFileSync(join(dir, "slides", `${id}.html`), "utf8");
    const title = text((h.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/) ?? [, ""])[1]);
    const eyebrow = text((h.match(/<p[^>]*letter-spacing[^>]*>([\s\S]*?)<\/p>/) ?? [, ""])[1]);
    const key = (notesOf(h).match(/^KEY:\s*(.*)$/m) ?? [, ""])[1];
    return { id, eyebrow, title, key };
  });
  return { lesson: n, title: deck.title, sections: deck.sections, outline, note: "Benchmark = the old module's deck (Module 8). AI02 lessons differ: use it for format, tone and pacing, never for content without checking the AI02 contract." };
}
